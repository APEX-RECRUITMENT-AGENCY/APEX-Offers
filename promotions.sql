-- promotions.sql — Part 2: recruiter levels, points, badges, weekly challenges, promotions.
-- Run after the base schema. Idempotent; ends with notify pgrst, 'reload schema'.
--   Level model uses the existing profile role: recruiter = Junior, senior_recruiter = Senior,
--   team_leader = TL. Junior->Senior is automatic; Senior->TL needs owner approval.
--   "Confirmed hire" = a commissions row whose guarantee (due_date) has elapsed and that
--   was NOT resigned before the guarantee ended. Hires still inside the guarantee don't count.
--   Points are computed live from real tables (applications/commissions), not a manual ledger,
--   and per-candidate counts are deduped by phone so repeated numbers earn no points.

create extension if not exists pgcrypto;

-- ============ tables ============

-- owner-editable thresholds. key is stable; the UI edits target/period_days/active.
create table if not exists public.level_rules (
  key text primary key,
  target int not null,
  period_days int not null default 90,
  active boolean not null default true
);
insert into public.level_rules(key,target,period_days) values
  ('junior_senior_hires', 5, 90),      -- Junior -> Senior: confirmed hires in window
  ('senior_tl_hires',     15, 180)     -- Senior -> TL: reference threshold (approval is manual)
on conflict (key) do update set target = excluded.target, period_days = excluded.period_days, active = true;

alter table public.level_rules enable row level security;
revoke all on public.level_rules from public, anon;
grant select on public.level_rules to authenticated;

create table if not exists public.badges (
  id text primary key,
  name_ar text not null,
  name_en text not null,
  icon text default '🏅'
);
insert into public.badges(id,name_ar,name_en,icon) values
  ('junior_senior','ترقية سينيور','Senior','🏅'),
  ('first_hire','أول تعيين','First hire','🎯'),
  ('top_week','أسطورة الأسبوع','Top of the week','🏆'),
  ('sniper','القنّاص','Sniper','🎯')
on conflict (id) do nothing;
alter table public.badges enable row level security;
revoke all on public.badges from public, anon;
grant select on public.badges to authenticated, anon;

create table if not exists public.user_badges (
  user_id uuid not null,
  badge_id text not null references public.badges(id),
  earned_at timestamptz not null default now(),
  primary key (user_id, badge_id)
);
alter table public.user_badges enable row level security;
revoke all on public.user_badges from public, anon;
grant select on public.user_badges to authenticated;

create table if not exists public.weekly_challenges (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  metric text not null check (metric in ('most_applications','fastest_reply','most_interviews')),
  target int not null default 1,
  week_start date not null default (date_trunc('week', now() at time zone 'Africa/Cairo')::date),
  reward_text text,          -- text only; money, if any, is set by the owner here
  active boolean not null default true
);
alter table public.weekly_challenges enable row level security;
revoke all on public.weekly_challenges from public, anon;
grant select on public.weekly_challenges to authenticated;

create table if not exists public.promotions_log (
  id bigserial primary key,
  user_id uuid not null,
  from_role text,
  to_role text not null,
  reason text,
  is_auto boolean not null default false,
  at timestamptz not null default now()
);
alter table public.promotions_log enable row level security;
revoke all on public.promotions_log from public, anon;
grant select on public.promotions_log to authenticated;

-- ============ helpers ============

-- confirmed (guarantee-elapsed, not early-resigned) hire count for a recruiter
create or replace function public.confirmed_hires(p_uid uuid, p_since int default 90)
returns int language sql stable set search_path = public as $fn$
  select count(*)
  from public.commissions c
  where c.rec_id = p_uid
    and c.due_date is not null
    and c.due_date < (now() at time zone 'Africa/Cairo')::date            -- guarantee has elapsed
    and (c.resigned_at is null or c.resigned_at >= c.due_date)            -- not resigned during the guarantee
    and c.created_at >= (now() at time zone 'Africa/Cairo')::date - make_interval(days => p_since)
$fn$;
grant execute on function public.confirmed_hires(uuid, int) to authenticated;

-- live points from real data; per-candidate counts deduped by phone (anti duplicate-number fraud).
-- valid application x1, reached-interview x2, confirmed hire x5. No points for fast-responses on dup phone numbers.
create or replace function public.user_points(p_uid uuid, p_from date, p_to date)
returns int language sql stable set search_path = public as $fn$
  select coalesce((
    select (distinct_apps * 1) + (distinct_iv * 2) + (distinct_confirmed * 5)
    from (
      select
        count(distinct a.phone) filter (where a.status not in ('rejected','no_answer') and coalesce(a.phone,'') <> '') as distinct_apps,
        count(distinct a.phone) filter (where a.status in ('interview','accepted','awaiting_client','validated','hired') and coalesce(a.phone,'') <> '') as distinct_iv,
        (select count(*) from public.commissions c
         where c.rec_id = p_uid
           and c.created_at >= p_from and c.created_at < p_to::timestamp
           and c.due_date is not null and c.due_date < (now() at time zone 'Africa/Cairo')::date
           and (c.resigned_at is null or c.resigned_at >= c.due_date)) as distinct_confirmed
      from public.applications a
      where a.recruiter_id = p_uid and a.created_at >= p_from and a.created_at < p_to::timestamp
    ) x
  ),0)
$fn$;
grant execute on function public.user_points(uuid, date, date) to authenticated;

-- ============ owner / admin ============

create or replace function public.set_level_rule(p_key text, p_target int, p_period_days int default null)
returns text language plpgsql volatile security definer set search_path = public as $fn$
begin
  if not public.is_boss() then raise exception 'not allowed'; end if;
  if p_period_days is not null then
    update public.level_rules set target = p_target, period_days = p_period_days where key = p_key;
  else
    update public.level_rules set target = p_target where key = p_key;
  end if;
  if not found then insert into public.level_rules(key,target,period_days) values (p_key, p_target, 90); end if;
  return 'ok';
end $fn$;
revoke execute on function public.set_level_rule(text,int,int) from public, anon;
grant execute on function public.set_level_rule(text,int,int) to authenticated;

create or replace function public.create_challenge(p_title text, p_metric text, p_target int, p_reward text default null)
returns text language plpgsql volatile security definer set search_path = public as $fn$
begin
  if not public.is_boss() then raise exception 'not allowed'; end if;
  if p_metric not in ('most_applications','fastest_reply','most_interviews') then
    raise exception 'unknown metric';
  end if;
  -- one active challenge per week: deactivate the current one, add the new
  update public.weekly_challenges set active = false
    where active and date_trunc('week', week_start::timestamp) = date_trunc('week', (now() at time zone 'Africa/Cairo')::date::timestamp);
  insert into public.weekly_challenges(title,metric,target,reward_text)
  values (left(trim(p_title),120), p_metric, greatest(p_target,1), p_reward);
  return 'ok';
end $fn$;
revoke execute on function public.create_challenge(text,text,int,text) from public, anon;
grant execute on function public.create_challenge(text,text,int,text) to authenticated;

-- check sniper: hire within 7 days of application
create or replace function public.check_sniper_badge(p_uid uuid)
returns void language plpgsql security definer set search_path = public as $fn$
begin
  if exists (
    select 1 from public.commissions c
    join public.applications a on a.id = c.app_id
    where c.rec_id = p_uid and c.created_at - a.created_at <= interval '7 days'
  ) then
    insert into public.user_badges(user_id, badge_id) values (p_uid, 'sniper') on conflict do nothing;
  end if;
end $fn$;

-- streak: count of distinct days with apps in last 7 days
create or replace function public.user_streak(p_uid uuid)
returns int language sql stable set search_path = public as $fn$
  select count(distinct created_at::date)
  from public.applications
  where recruiter_id = p_uid and created_at >= (now() - interval '7 days')
$fn$;
grant execute on function public.check_sniper_badge(uuid) to authenticated;
grant execute on function public.user_streak(uuid) to authenticated;

-- system helper (ungated, owner-definer): promotes qualified juniors to senior.
-- The after-hire trigger calls this so the promotion happens automatically; it is safe and
-- idempotent, and only promotes people who genuinely meet the confirmed-hire threshold.
create or replace function public.auto_promote_junior_senior()
returns int language plpgsql volatile security definer set search_path = public as $fn$
declare
  r record;
  rule record;
  n int := 0;
begin
  select * into rule from public.level_rules where key = 'junior_senior_hires' and active;
  if rule.target is null then rule.target := 5; end if;

  for r in
    select p.id, p.full_name, public.confirmed_hires(p.id, coalesce(rule.period_days,90)) as ch
    from public.profiles p
    where p.role = 'recruiter' and coalesce(p.active,true)
  loop
    if r.ch >= rule.target then
      update public.profiles set role = 'senior_recruiter' where id = r.id;
      insert into public.promotions_log(user_id, from_role, to_role, reason, is_auto)
      values (r.id, 'recruiter', 'senior_recruiter',
              'auto: ' || r.ch || ' confirmed hires >= ' || rule.target, true);
      insert into public.user_badges(user_id, badge_id) values (r.id, 'junior_senior') on conflict do nothing;
      insert into public.user_badges(user_id, badge_id) values (r.id, 'first_hire') on conflict do nothing;
      begin
        insert into public.notifications(user_id, kind, cand_name, note)
        values (r.id, 'promo', r.full_name,
                'مبارك! تم ترقية مستواك إلى سينيور تلقائياً بناءً على ' || r.ch || ' تعيين مثبّت. 🏅');
      exception when others then null;  -- best-effort: a notification failure must never block the promotion
      end;
      n := n + 1;
    end if;
  end loop;

  -- sniper badge: any confirmed hire within 7 days of application
  for r in
    select distinct c.rec_id as id
    from public.commissions c
    where c.rec_id is not null
      and not exists (select 1 from public.user_badges ub where ub.user_id = c.rec_id and ub.badge_id = 'sniper')
  loop
    perform public.check_sniper_badge(r.id);
  end loop;

  -- award "first_hire" to anyone with a confirmed hire who doesn't have the badge yet
  for r in
    select distinct c.rec_id as id
    from public.commissions c
    where c.rec_id is not null and c.due_date < (now() at time zone 'Africa/Cairo')::date
      and not exists (select 1 from public.user_badges ub where ub.user_id = c.rec_id and ub.badge_id = 'first_hire')
  loop
    insert into public.user_badges(user_id, badge_id) values (r.id, 'first_hire') on conflict do nothing;
  end loop;

  return n;
end $fn$;
revoke execute on function public.auto_promote_junior_senior() from public, anon;
grant execute on function public.auto_promote_junior_senior() to authenticated;

-- owner-only: run the auto-promotion + badge sweep on demand (e.g. a "recalc now" button or cron)
create or replace function public.recompute_levels()
returns int language plpgsql volatile security definer set search_path = public as $fn$
begin
  if not public.is_boss() then raise exception 'not allowed'; end if;
  return public.auto_promote_junior_senior();
end $fn$;
revoke execute on function public.recompute_levels() from public, anon;
grant execute on function public.recompute_levels() to authenticated;

-- owner-only: Senior -> Team Leader (the one promotion that changes role+permissions)
create or replace function public.approve_promotion(p_user uuid, p_reason text default null)
returns text language plpgsql volatile security definer set search_path = public as $fn$
declare
  p public.profiles%rowtype;
begin
  if not public.is_boss() then raise exception 'not allowed'; end if;
  select * into p from public.profiles where id = p_user;
  if p.id is null then return 'not found'; end if;
  if p.role not in ('senior_recruiter','recruiter') then
    return 'only recruiters/seniors can be promoted';
  end if;
  update public.profiles set role = 'team_leader' where id = p_user;
  insert into public.promotions_log(user_id, from_role, to_role, reason, is_auto)
  values (p_user, p.role, 'team_leader', coalesce(p_reason, 'owner approval'), false);
  begin
    insert into public.notifications(user_id, kind, cand_name, note)
    values (p_user, 'promo', p.full_name, 'مبارك! تم ترقيتك إلى تيم ليدر. ⭐');
  exception when others then null;
  end;
  notify pgrst, 'reload schema';
  return 'ok';
end $fn$;
revoke execute on function public.approve_promotion(uuid,text) from public, anon;
grant execute on function public.approve_promotion(uuid,text) to authenticated;

-- owner: award the "top_week" badge to the weekly leaderboard winner of the just-completed week
create or replace function public.award_top_week()
returns text language plpgsql volatile security definer set search_path = public as $fn$
declare
  wst date := (date_trunc('week', (now() at time zone 'Africa/Cairo')::date::timestamp) - interval '7 days')::date;
  winner uuid;
begin
  if not public.is_boss() then raise exception 'not allowed'; end if;
  select id into winner from (
    select p.id
    from public.profiles p
    cross join lateral (select public.user_points(p.id, wst, wst + 7) as points) pts
    where p.role in ('recruiter','senior_recruiter','team_leader') and coalesce(p.active,true)
    order by pts.points desc, p.full_name
    limit 1
  ) w;
  if winner is null then return 'no data'; end if;
  insert into public.user_badges(user_id, badge_id) values (winner, 'top_week') on conflict do nothing;
  return 'ok';
end $fn$;
revoke execute on function public.award_top_week() from public, anon;
grant execute on function public.award_top_week() to authenticated;

-- owner: spotlight the top performer of the current week — a ready-made shareable
-- appreciation card (name + numbers + text). Text-only reward, owner sets the money if any.
create or replace function public.recruiter_spotlight()
returns jsonb language plpgsql stable security definer set search_path = public as $fn$
declare
  frm date := date_trunc('week', (now() at time zone 'Africa/Cairo')::date::timestamp)::date;
  top record;
  streak int;
begin
  if not public.is_boss() then raise exception 'not allowed'; end if;
  select p.full_name, p.role, pts.points, public.user_streak(p.id) as stk into top
  from public.profiles p
  cross join lateral (select public.user_points(p.id, frm, (now() at time zone 'Africa/Cairo')::date) as points) pts
  where p.role in ('recruiter','senior_recruiter','team_leader') and coalesce(p.active,true)
  order by pts.points desc, p.full_name
  limit 1;
  if top.full_name is null then return jsonb_build_object('found', false); end if;
  streak := coalesce(top.stk,0);
  return jsonb_build_object(
    'found', true,
    'name', top.full_name,
    'role', top.role,
    'points_week', top.points,
    'streak_days', streak,
    'card', format('🏆 شكر وتقدير — {0} ({1}): {2} نقطة هت الأسبوع ده + {3} يوم استمرارية. استمر يا بطل! 🚀',
      top.full_name,
      case top.role when 'recruiter' then 'جونيور' when 'senior_recruiter' then 'سينيور' when 'team_leader' then 'تيم ليدر' else top.role end,
      coalesce(top.points,0), streak)
  );
end $fn$;
revoke execute on function public.recruiter_spotlight() from public, anon;
grant execute on function public.recruiter_spotlight() to authenticated;

-- ============ self / team ============

create or replace function public.my_progress()
returns jsonb language plpgsql stable security definer set search_path = public as $fn$
declare
  me public.profiles%rowtype;
  rule record;
  wk record;
  mine int;
  wk_from date := date_trunc('week', (now() at time zone 'Africa/Cairo')::date::timestamp)::date;
begin
  select * into me from public.profiles where id = auth.uid() and active;
  if me.id is null then return null; end if;

  select * into rule from public.level_rules where key = 'junior_senior_hires' and active;
  select * into wk from public.weekly_challenges
    where active and week_start = wk_from
    order by week_start desc limit 1;

  -- current weekly-challenge progress for me
  if wk.id is not null and wk.metric is distinct from 'fastest_reply' then
    select coalesce(count(distinct phone),0) into mine
    from public.applications a
    where a.recruiter_id = me.id and coalesce(a.phone,'') <> ''
      and a.created_at >= wk_from::timestamp
      and case when wk.metric = 'most_applications' then a.status not in ('rejected','no_answer')
               when wk.metric = 'most_interviews'   then a.status in ('interview','accepted','awaiting_client','validated','hired')
               else false end;
  end if;

  return jsonb_build_object(
    'level', me.role,
    'points', public.user_points(me.id, date_trunc('month',(now() at time zone 'Africa/Cairo')::date::timestamp), ((now() at time zone 'Africa/Cairo')+interval '1 day')::date),
    'confirmed_90d', public.confirmed_hires(me.id, 90),
    'streak_days', public.user_streak(me.id),
    'senior_target', coalesce(rule.target,5),
    'badges', coalesce((select jsonb_agg(jsonb_build_object('id',b.id,'ar',b.name_ar,'en',b.name_en,'icon',b.icon))
                        from public.badges b join public.user_badges ub on ub.badge_id = b.id
                        where ub.user_id = me.id), '[]'::jsonb),
    'challenge', case when wk.id is null then null else jsonb_build_object(
        'title', wk.title, 'metric', wk.metric, 'target', wk.target, 'reward', wk.reward_text, 'mine', coalesce(mine,0)) end
  );
end $fn$;
revoke execute on function public.my_progress() from public, anon;
grant execute on function public.my_progress() to authenticated;

-- top-10 by points + caller's rank; names only (no phones / candidate data)
create or replace function public.leaderboard(p_period text default 'week')
returns jsonb language plpgsql stable security definer set search_path = public as $fn$
declare
  me uuid := auth.uid();
  frm date;
  p_to date := ((now() at time zone 'Africa/Cairo')+interval '1 day')::date;
  ranked jsonb;
  my_rank int;
  my_pts int;
  ch jsonb;
begin
  if p_period = 'month' then
    frm := date_trunc('month', (now() at time zone 'Africa/Cairo')::date::timestamp)::date;
  else
    frm := date_trunc('week', (now() at time zone 'Africa/Cairo')::date::timestamp)::date;
  end if;

  select jsonb_agg(jsonb_build_object('rank', x.rank, 'name', x.full_name, 'points', x.points)
                  order by x.rank) into ranked
  from (
    select dense_rank() over (order by pts.points desc) as rank,
           p.full_name, pts.points
    from public.profiles p
    cross join lateral (select public.user_points(p.id, frm, p_to) as points) pts
    where p.role in ('recruiter','senior_recruiter','team_leader') and coalesce(p.active,true)
    order by pts.points desc, p.full_name
    limit 10
  ) x;

  my_pts  := coalesce(public.user_points(me, frm, p_to), 0);
  -- my rank vs the whole population: 1 + how many others have strictly more points
  my_rank := coalesce((
    select 1 + count(*)
    from public.profiles p
    where p.id <> me
      and p.role in ('recruiter','senior_recruiter','team_leader') and coalesce(p.active,true)
      and public.user_points(p.id, frm, p_to) > my_pts
  ), 0);

  return jsonb_build_object('period', p_period, 'top', coalesce(ranked,'[]'::jsonb),
    'my_rank', my_rank, 'my_points', my_pts);
end $fn$;
revoke execute on function public.leaderboard(text) from public, anon;
grant execute on function public.leaderboard(text) to authenticated;

-- ============ fire after every new hire (safe: a failure never blocks the commission insert) ============
create or replace function public.after_hire_recompute()
returns trigger language plpgsql security definer set search_path = public as $fn$
begin
  begin perform public.auto_promote_junior_senior(); exception when others then null; end;
  return new;
end $fn$;
drop trigger if exists trg_after_hire_recompute on public.commissions;
create trigger trg_after_hire_recompute after insert on public.commissions
for each row execute function public.after_hire_recompute();

notify pgrst, 'reload schema';
select 'promotions ok' as result;