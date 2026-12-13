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
  ('senior_tl_hires',     15, 180),    -- Senior -> TL: reference threshold (approval is manual)
  ('ach_h50',      50, 3650),          -- 50 hires badge
  ('ach_apps100',  100, 365),         -- 100 valid applications badge
  ('ach_apps1000', 1000, 365),        -- 1000 valid applications badge
  ('ach_express',  3, 0),            -- hire within 3 days of application
  ('ach_bolt',     1, 0),            -- hire within 1 day
  ('ach_w10',      10, 7),           -- hires recorded in a week
  ('ach_retention',80, 0),           -- % of elapsed hires still employed (min 3)
  ('ach_variety',  5, 0),           -- distinct companies with hires
  ('ach_week4',    4, 0),           -- consecutive active weeks
  ('ach_goal3',    3, 0),           -- consecutive months goal met
  ('ach_rescuer',  1, 0),           -- hired a candidate who had applied before
  ('ach_first100', 100, 0)          -- monthly points threshold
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
  ('sniper','القنّاص','Sniper','🎯'),
  ('tl_badge','ترقية تيم ليدر','Team Leader','🎖️'),
  ('um_badge','ترقية يونيت مانجر','Unit Manager','🎖️'),
  ('streak_7','استمرارية ٧ أيام','7-day streak','🔥'),
  ('top_month','أسطورة الشهر','Top of the month','🏆'),
  ('ach_h50','٥٠ تعيين','50 Hires','🏭'),
  ('ach_apps100','١٠٠ تقديم','100 Applications','📥'),
  ('ach_apps1000','١٠٠٠ تقديم','1000 Applications','📚'),
  ('ach_express','إكسبرس','Express (3-day hire)','⚡'),
  ('ach_bolt','برق','Bolt (1-day hire)','💥'),
  ('ach_w10','١٠ في أسبوع','10 in a Week','🗼'),
  ('ach_retention','الوفاء','Retention','💎'),
  ('ach_variety','التنويع','Variety','🌐'),
  ('ach_week4','الانتظام','Consistent','📆'),
  ('ach_goal3','على الهدف','On Goal','🎯'),
  ('ach_rescuer','المنقذ','Rescuer','🚑'),
  ('ach_first100','أول ١٠٠','First to 100','📊'),
  ('team_bond','الواحد','Team Bond','🤝'),
  ('season_team','أبطال الموسم','Team Champions','🎌')
on conflict (id) do nothing;

create table if not exists public.shoutouts (
  id uuid primary key default gen_random_uuid(),
  from_id uuid not null,
  to_id uuid not null,
  note text,
  at timestamptz not null default now(),
  check (from_id <> to_id),
  constraint shoutouts_from_fk foreign key (from_id) references public.profiles(id) on delete cascade,
  constraint shoutouts_to_fk foreign key (to_id) references public.profiles(id) on delete cascade
);
alter table public.shoutouts enable row level security;
revoke all on public.shoutouts from public, anon;
grant select on public.shoutouts to authenticated;

create table if not exists public.team_seasons (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  collective_target int not null,
  start_date date not null default (now() at time zone 'Africa/Cairo')::date,
  end_date date not null,
  active boolean not null default true,
  finished boolean not null default false
);
alter table public.team_seasons enable row level security;
revoke all on public.team_seasons from public, anon;
grant select on public.team_seasons to authenticated;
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

-- ---- achievements + live titles ----
-- Each check reads live rules from level_rules (owner-editable) and awards once (idempotent).
-- Data sources: applications, commissions, user_streak, user_points. No manual ledger.
create or replace function public.award_achievements()
returns int language plpgsql volatile security definer set search_path = public as $fn$
declare
  r record;
  g int;
  n int := 0;
begin
  -- 50 hires
  g := coalesce((select target from public.level_rules where key='ach_h50' and active),50);
  for r in select p.id from public.profiles p
    where public.confirmed_hires(p.id,3650) >= g
      and not exists (select 1 from public.user_badges ub where ub.user_id=p.id and ub.badge_id='ach_h50')
  loop insert into public.user_badges(user_id,badge_id) values (r.id,'ach_h50') on conflict do nothing; n:=n+1; end loop;

  -- 100 / 1000 applications (valid = not rejected/no_answer, deduped by phone)
  g := coalesce((select target from public.level_rules where key='ach_apps100' and active),100);
  for r in select p.id from public.profiles p
    where (select count(distinct phone) from public.applications a where a.recruiter_id=p.id and a.status not in ('rejected','no_answer') and coalesce(a.phone,'')<>'') >= g
      and not exists (select 1 from public.user_badges ub where ub.user_id=p.id and ub.badge_id='ach_apps100')
  loop insert into public.user_badges(user_id,badge_id) values (r.id,'ach_apps100') on conflict do nothing; n:=n+1; end loop;

  g := coalesce((select target from public.level_rules where key='ach_apps1000' and active),1000);
  for r in select p.id from public.profiles p
    where (select count(distinct phone) from public.applications a where a.recruiter_id=p.id and a.status not in ('rejected','no_answer') and coalesce(a.phone,'')<>'') >= g
      and not exists (select 1 from public.user_badges ub where ub.user_id=p.id and ub.badge_id='ach_apps1000')
  loop insert into public.user_badges(user_id,badge_id) values (r.id,'ach_apps1000') on conflict do nothing; n:=n+1; end loop;

  -- express (3-day hire) & bolt (1-day hire)
  g := coalesce((select target from public.level_rules where key='ach_express' and active),3);
  for r in select distinct c.rec_id as id from public.commissions c
    join public.applications a on a.id=c.app_id
    where c.rec_id is not null and c.created_at - a.created_at <= make_interval(days => g)
      and not exists (select 1 from public.user_badges ub where ub.user_id=c.rec_id and ub.badge_id='ach_express')
  loop insert into public.user_badges(user_id,badge_id) values (r.id,'ach_express') on conflict do nothing; n:=n+1; end loop;

  g := coalesce((select target from public.level_rules where key='ach_bolt' and active),1);
  for r in select distinct c.rec_id as id from public.commissions c
    join public.applications a on a.id=c.app_id
    where c.rec_id is not null and c.created_at - a.created_at <= make_interval(days => g)
      and not exists (select 1 from public.user_badges ub where ub.user_id=c.rec_id and ub.badge_id='ach_bolt')
  loop insert into public.user_badges(user_id,badge_id) values (r.id,'ach_bolt') on conflict do nothing; n:=n+1; end loop;

  -- 10 hires in 7 days
  g := coalesce((select target from public.level_rules where key='ach_w10' and active),10);
  for r in select distinct c.rec_id as id from public.commissions c
    where c.rec_id is not null and c.created_at >= (now() - interval '7 days')
      and (select count(*) from public.commissions c2 where c2.rec_id=c.rec_id and c2.created_at >= (now()-interval '7 days')) >= g
      and not exists (select 1 from public.user_badges ub where ub.user_id=c.rec_id and ub.badge_id='ach_w10')
  loop insert into public.user_badges(user_id,badge_id) values (r.id,'ach_w10') on conflict do nothing; n:=n+1; end loop;

  -- retention % (min 80% of elapsed hires still employed, min 3 elapsed)
  g := coalesce((select target from public.level_rules where key='ach_retention' and active),80);
  for r in select c.rec_id, round(100.0*(count(*) filter (where resigned_at is null or resigned_at >= due_date))/count(*)) as ret
    from public.commissions c
    where c.rec_id is not null and c.due_date < (now() at time zone 'Africa/Cairo')::date
    group by c.rec_id having count(*) >= 3 and
      round(100.0*(count(*) filter (where resigned_at is null or resigned_at >= due_date))/count(*)) >= g
      and not exists (select 1 from public.user_badges ub where ub.user_id=c.rec_id and ub.badge_id='ach_retention')
  loop insert into public.user_badges(user_id,badge_id) values (r.rec_id,'ach_retention') on conflict do nothing; n:=n+1; end loop;

  -- variety (5+ distinct companies)
  g := coalesce((select target from public.level_rules where key='ach_variety' and active),5);
  for r in select a.recruiter_id from public.applications a
    where a.status='hired' group by a.recruiter_id having count(distinct coalesce(job_company,'')) >= g
      and not exists (select 1 from public.user_badges ub where ub.user_id=a.recruiter_id and ub.badge_id='ach_variety')
  loop insert into public.user_badges(user_id,badge_id) values (r.recruiter_id,'ach_variety') on conflict do nothing; n:=n+1; end loop;

  -- consistency (4 active weeks in a row)
  g := coalesce((select target from public.level_rules where key='ach_week4' and active),4);
  for r in select p.id from public.profiles p
    where (select count(distinct date_trunc('week', created_at::timestamp)) from public.applications a
           where a.recruiter_id=p.id and a.created_at >= now() - make_interval(days => g*7)) >= g
      and not exists (select 1 from public.user_badges ub where ub.user_id=p.id and ub.badge_id='ach_week4')
  loop insert into public.user_badges(user_id,badge_id) values (r.id,'ach_week4') on conflict do nothing; n:=n+1; end loop;

  -- rescuer: hired a candidate who previously applied and got rejected/no_answer (audit_log-based is too heavy; use applications status history)
  g := coalesce((select target from public.level_rules where key='ach_rescuer' and active),1);
  for r in select distinct c.rec_id as id from public.commissions c
    join public.applications a on a.id=c.app_id
    where c.rec_id is not null
      and exists (select 1 from public.applications a2 where a2.recruiter_id=c.rec_id and a2.id=c.app_id
        and a2.created_at < c.created_at - interval '1 day' and a2.status in ('rejected','no_answer'))
      and not exists (select 1 from public.user_badges ub where ub.user_id=c.rec_id and ub.badge_id='ach_rescuer')
  loop insert into public.user_badges(user_id,badge_id) values (r.id,'ach_rescuer') on conflict do nothing; n:=n+1; end loop;

  -- goal met 3 months: requires goals table (best-effort; if missing, skip)
  g := coalesce((select target from public.level_rules where key='ach_goal3' and active),3);
  begin
    for r in select p.id from public.profiles p
      where (select count(distinct month) from (
        select date_trunc('month', created_at) as month
        from public.applications a where a.recruiter_id=p.id and a.status='hired'
        group by 1 order by 1 desc limit g) mm) >= g
        and not exists (select 1 from public.user_badges ub where ub.user_id=p.id and ub.badge_id='ach_goal3')
    loop insert into public.user_badges(user_id,badge_id) values (r.id,'ach_goal3') on conflict do nothing; n:=n+1; end loop;
  exception when undefined_table then null;
  end;

  -- first to 100 monthly points
  g := coalesce((select target from public.level_rules where key='ach_first100' and active),100);
  for r in select p.id from public.profiles p
    cross join lateral (select public.user_points(p.id, date_trunc('month', (now() at time zone 'Africa/Cairo')::date::timestamp)::date, ((now() at time zone 'Africa/Cairo')+interval '1 day')::date) as pts) x
    where x.pts >= g and p.role in ('recruiter','senior_recruiter','team_leader','unit_manager')
      and not exists (select 1 from public.user_badges ub where ub.user_id=p.id and ub.badge_id='ach_first100')
  loop insert into public.user_badges(user_id,badge_id) values (r.id,'ach_first100') on conflict do nothing; n:=n+1; end loop;

  return n;
end $fn$;
revoke execute on function public.award_achievements() from public, anon;
grant execute on function public.award_achievements() to authenticated;

-- live titles: computed per user, not stored. Owner can see team-wide ranking.
create or replace function public.user_titles(p_uid uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $fn$
declare
  me public.profiles%rowtype;
  ret numeric;
  avg_days numeric;
  streak int;
  my_week int;
  my_month int;
  top_week uuid;
  top_month uuid;
  top_90 uuid;
  result jsonb := '{}';
  wk_from date := date_trunc('week',(now() at time zone 'Africa/Cairo')::date::timestamp)::date;
  mo_from date := date_trunc('month',(now() at time zone 'Africa/Cairo')::date::timestamp)::date;
  d90_from date := (now() - interval '90 days')::date;
  d_to date := ((now() at time zone 'Africa/Cairo')+interval '1 day')::date;
begin
  select * into me from public.profiles where id = p_uid and active;
  if me.id is null then return result; end if;

  -- I am the top of the team this week?
  select p.id into top_week from public.profiles p
  cross join lateral (select public.user_points(p.id, wk_from, d_to) as pts) x
  where p.role in ('recruiter','senior_recruiter','team_leader','unit_manager') and coalesce(p.active,true)
  order by x.pts desc, p.full_name limit 1;
  if me.id = top_week then result := jsonb_set(result, '{week_star}', 'true'); end if;

  -- I am the top of the team this month?
  select p.id into top_month from public.profiles p
  cross join lateral (select public.user_points(p.id, mo_from, d_to) as pts) x
  where p.role in ('recruiter','senior_recruiter','team_leader','unit_manager') and coalesce(p.active,true)
  order by x.pts desc, p.full_name limit 1;
  if me.id = top_month then result := jsonb_set(result, '{month_legend}', 'true'); end if;

  -- I am the top of the team in last 90 days?
  select p.id into top_90 from public.profiles p
  cross join lateral (select public.user_points(p.id, d90_from, d_to) as pts) x
  where p.role in ('recruiter','senior_recruiter','team_leader','unit_manager') and coalesce(p.active,true)
  order by x.pts desc, p.full_name limit 1;
  if me.id = top_90 then result := jsonb_set(result, '{legend_90d}', 'true'); end if;

  -- fastest avg hire (<=3 days application->hire)
  select round(avg((c.created_at::date - a.created_at::date))::numeric,1) into avg_days
  from public.commissions c join public.applications a on a.id=c.app_id
  where c.rec_id=me.id and c.due_date < (now() at time zone 'Africa/Cairo')::date;
  if avg_days is not null and avg_days <= 3 then result := jsonb_set(result, '{fastest}', 'true'); end if;

  -- strongest retention (>=80% of elapsed hires still employed)
  select round(100.0*(count(*) filter (where resigned_at is null or resigned_at >= due_date))/nullif(count(*),0)) into ret
  from public.commissions where rec_id=me.id and due_date < (now() at time zone 'Africa/Cairo')::date;
  if ret is not null and ret >= 80 then result := jsonb_set(result, '{fortress}', 'true'); end if;

  -- streak king (>=7 active days in last 7)
  select public.user_streak(me.id) into streak;
  if coalesce(streak,0) >= 7 then result := jsonb_set(result, '{streak_king}', 'true'); end if;

  return result;
end $fn$;
revoke execute on function public.user_titles(uuid) from public, anon;
grant execute on function public.user_titles(uuid) to authenticated;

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
                'مبارك! تم ترقية مستواك إلى سينيور تلقائياً بناءً على ' || r.ch || ' تعيين. 🏅');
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

  -- streak-7 badge: 7 active days in last 7
  for r in
    select p.id
    from public.profiles p
    where p.role in ('recruiter','senior_recruiter','team_leader','unit_manager') and coalesce(p.active,true)
      and public.user_streak(p.id) >= 7
      and not exists (select 1 from public.user_badges ub where ub.user_id = p.id and ub.badge_id = 'streak_7')
  loop
    insert into public.user_badges(user_id, badge_id) values (r.id,'streak_7') on conflict do nothing;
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

-- shoutout function
create or replace function public.send_shoutout(p_to uuid, p_note text)
returns text language plpgsql volatile security definer set search_path = public as $fn$
declare
  me uuid := auth.uid();
  cnt int;
begin
  if me is null or me = p_to then return 'invalid'; end if;
  -- limit 3 shoutouts per day per sender
  select count(*) into cnt from public.shoutouts
    where from_id = me and at >= (now() at time zone 'Africa/Cairo')::date::timestamptz;
  if cnt >= 3 then return 'daily limit reached'; end if;

  insert into public.shoutouts(from_id, to_id, note)
  values (me, p_to, left(trim(p_note), 140));

  -- check if recipient got 5 shoutouts this week -> award "team_bond"
  select count(*) into cnt from public.shoutouts
    where to_id = p_to and at >= date_trunc('week', (now() at time zone 'Africa/Cairo')::date::timestamp);
  if cnt >= 5 then
    insert into public.user_badges(user_id, badge_id) values (p_to, 'team_bond') on conflict do nothing;
  end if;

  return 'ok';
end $fn$;
revoke execute on function public.send_shoutout(uuid,text) from public, anon;
grant execute on function public.send_shoutout(uuid,text) to authenticated;

-- season status / collective progress
create or replace function public.team_season_status()
returns jsonb language plpgsql volatile security definer set search_path = public as $fn$
declare
  se record;
  cur_hires int;
begin
  select * into se from public.team_seasons where active limit 1;
  if se.id is null then return null; end if;

  select count(*) into cur_hires from public.commissions c
  where c.created_at >= se.start_date::timestamp and c.created_at <= se.end_date::timestamp + interval '1 day';

  if cur_hires >= se.collective_target then
    se.finished := true;
    update public.team_seasons set finished = true where id = se.id;
    -- award team_bond/season_team badge to all active team members
    insert into public.user_badges(user_id, badge_id)
    select p.id, 'season_team' from public.profiles p where p.role in ('recruiter','senior_recruiter','team_leader','unit_manager') and coalesce(p.active,true)
    on conflict do nothing;
  end if;

  return jsonb_build_object(
    'name', se.name,
    'target', se.collective_target,
    'hires', cur_hires,
    'start', se.start_date,
    'end', se.end_date,
    'finished', se.finished
  );
end $fn$;
revoke execute on function public.team_season_status() from public, anon;
grant execute on function public.team_season_status() to authenticated;

-- owner: create new season
create or replace function public.create_season(p_name text, p_target int, p_end_date date)
returns text language plpgsql volatile security definer set search_path = public as $fn$
begin
  if not public.is_boss() then raise exception 'not allowed'; end if;
  update public.team_seasons set active = false;
  insert into public.team_seasons(name, collective_target, end_date, active, finished)
  values (left(trim(p_name), 100), greatest(p_target, 1), p_end_date, true, false);
  return 'ok';
end $fn$;
revoke execute on function public.create_season(text,int,date) from public, anon;
grant execute on function public.create_season(text,int,date) to authenticated;

-- Hall of Fame: top recruiters by points (last 90 days)
create or replace function public.hall_of_fame(p_limit int default 10)
returns jsonb language plpgsql stable security definer set search_path = public as $fn$
declare
  result jsonb := '{}';
  d90_from date := (now() - interval '90 days')::date;
  p_to date := ((now() at time zone 'Africa/Cairo')+interval '1 day')::date;
  ranked jsonb;
begin
  if p_limit is null then p_limit := 10; end if;

  select jsonb_agg(jsonb_build_object('rank', x.rank, 'name', x.full_name, 'role', x.role,
    'points_90d', x.points, 'badges', x.badges, 'titles', x.titles, 'streak', x.streak))
    into ranked
  from (
    select dense_rank() over (order by p.points desc) as rank,
           p.id, p.full_name, p.role,
           coalesce(public.user_points(p.id, d90_from, p_to), 0) as points,
           (select jsonb_agg(jsonb_build_object('id',b.id,'ar',b.name_ar,'en',b.name_en,'icon',b.icon))
            from public.badges b join public.user_badges ub on ub.badge_id = b.id
            where ub.user_id = p.id) as badges,
           public.user_titles(p.id) as titles,
           public.user_streak(p.id) as streak
    from public.profiles p
    where p.role in ('recruiter','senior_recruiter','team_leader','unit_manager') and coalesce(p.active,true)
    order by points desc, p.full_name
    limit p_limit
  ) x;
  result := jsonb_set(result, '{recruiters}', coalesce(ranked,'[]'::jsonb));
  return result;
end $fn$;
revoke execute on function public.hall_of_fame(int) from public, anon;
grant execute on function public.hall_of_fame(int) to authenticated;

-- records hall
create or replace function public.get_team_records()
returns jsonb language plpgsql stable security definer set search_path = public as $fn$
declare
  best_month record;
  fastest_rec record;
  max_streak record;
  res jsonb := '{}';
begin
  -- max monthly points holder
  select p.full_name, pts.points into best_month from public.profiles p
  cross join lateral (select public.user_points(p.id, date_trunc('month',(now() at time zone 'Africa/Cairo')::date::timestamp)::date, ((now() at time zone 'Africa/Cairo')+interval '1 day')::date) as points) pts
  where p.role in ('recruiter','senior_recruiter','team_leader','unit_manager') and coalesce(p.active,true)
  order by pts.points desc limit 1;
  if best_month.full_name is not null then
    res := jsonb_set(res, '{best_month}', jsonb_build_object('name', best_month.full_name, 'val', best_month.points));
  end if;

  -- max streak
  select p.full_name, public.user_streak(p.id) as stk into max_streak from public.profiles p
  where p.role in ('recruiter','senior_recruiter','team_leader','unit_manager') and coalesce(p.active,true)
  order by stk desc limit 1;
  if max_streak.full_name is not null and max_streak.stk > 0 then
    res := jsonb_set(res, '{max_streak}', jsonb_build_object('name', max_streak.full_name, 'val', max_streak.stk));
  end if;

  return res;
end $fn$;
revoke execute on function public.get_team_records() from public, anon;
grant execute on function public.get_team_records() to authenticated;

-- read access (RLS blocks direct table reads; spec: access via definer functions only)
create or replace function public.promo_read()
returns jsonb language sql stable security definer set search_path = public as $fn$
  select jsonb_build_object(
    'rules', (select coalesce(jsonb_agg(obj order by t.key),'[]'::jsonb) from (select row_to_json(x)::jsonb as obj, x.key from public.level_rules x) t),
    'log',   (select coalesce(jsonb_agg(obj order by t.at desc),'[]'::jsonb) from (select row_to_json(x)::jsonb as obj, x.at from public.promotions_log x order by at desc limit 50) t),
    'challs',(select coalesce(jsonb_agg(obj order by t.week_start desc),'[]'::jsonb) from (select row_to_json(x)::jsonb as obj, x.week_start from public.weekly_challenges x order by week_start desc limit 10) t),
    'team',  (select coalesce(jsonb_agg(jsonb_build_object('id',p.id,'full_name',p.full_name,'role',p.role,'active',coalesce(p.active,true)) order by p.full_name),'[]'::jsonb) from public.profiles p where coalesce(p.active,true))
  );
$fn$;
grant execute on function public.promo_read() to authenticated;

create or replace function public.recent_shoutouts()
returns jsonb language sql stable security definer set search_path = public as $fn$
  select coalesce(jsonb_agg(jsonb_build_object('from_id',s.from_id,'to_id',s.to_id,'note',s.note,'at',s.at)),'[]'::jsonb)
  from (select * from public.shoutouts order by at desc limit 20) s
$fn$;
grant execute on function public.recent_shoutouts() to authenticated;

-- owner-only: run the auto-promotion + badge sweep on demand (e.g. a "recalc now" button or cron)
create or replace function public.recompute_levels()
returns int language plpgsql volatile security definer set search_path = public as $fn$
declare
  a int;
  b int;
begin
  if not public.is_boss() then raise exception 'not allowed'; end if;
  a := public.auto_promote_junior_senior();
  b := public.award_achievements();
  return a + b;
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
  insert into public.user_badges(user_id, badge_id) values (p_user, 'tl_badge') on conflict do nothing;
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

-- owner-only: Team Leader -> Unit Manager (same manual pattern)
create or replace function public.approve_um_promotion(p_user uuid, p_reason text default null)
returns text language plpgsql volatile security definer set search_path = public as $fn$
declare
  p public.profiles%rowtype;
begin
  if not public.is_boss() then raise exception 'not allowed'; end if;
  select * into p from public.profiles where id = p_user;
  if p.id is null then return 'not found'; end if;
  if p.role <> 'team_leader' then return 'only team leaders can become unit managers'; end if;
  update public.profiles set role = 'unit_manager' where id = p_user;
  insert into public.promotions_log(user_id, from_role, to_role, reason, is_auto)
  values (p_user, p.role, 'unit_manager', coalesce(p_reason, 'owner approval'), false);
  insert into public.user_badges(user_id, badge_id) values (p_user, 'um_badge') on conflict do nothing;
  begin
    insert into public.notifications(user_id, kind, cand_name, note)
    values (p_user, 'promo', p.full_name, 'مبارك! تم ترقيتك إلى يونيت مانجر. 🎖️');
  exception when others then null;
  end;
  notify pgrst, 'reload schema';
  return 'ok';
end $fn$;
revoke execute on function public.approve_um_promotion(uuid,text) from public, anon;
grant execute on function public.approve_um_promotion(uuid,text) to authenticated;

-- streak 7 badge + award in auto_promote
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
  where p.role in ('recruiter','senior_recruiter','team_leader','unit_manager') and coalesce(p.active,true)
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
    'points', public.user_points(me.id, date_trunc('month',(now() at time zone 'Africa/Cairo')::date::timestamp)::date, ((now() at time zone 'Africa/Cairo')+interval '1 day')::date),
    'confirmed_90d', public.confirmed_hires(me.id, 90),
    'streak_days', public.user_streak(me.id),
    'senior_target', coalesce(rule.target,5),
    'badges', coalesce((select jsonb_agg(jsonb_build_object('id',b.id,'ar',b.name_ar,'en',b.name_en,'icon',b.icon))
                        from public.badges b join public.user_badges ub on ub.badge_id = b.id
                        where ub.user_id = me.id), '[]'::jsonb),
    'titles', public.user_titles(me.id),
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

-- ============ recruiter profile & Hall of Fame ============

-- get a recruiter's full profile data (level, points, badges, titles, progress, weekly challenge)
create or replace function public.recruiter_profile(p_uid uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $fn$
declare
  me public.profiles%rowtype;
  rule record;
  wk record;
  mine int;
  wk_from date := date_trunc('week', (now() at time zone 'Africa/Cairo')::date::timestamp)::date;
  mo_from date := date_trunc('month', (now() at time zone 'Africa/Cairo')::date::timestamp)::date;
  d90_from date := (now() - interval '90 days')::date;
  d_to date := ((now() at time zone 'Africa/Cairo')+interval '1 day')::date;
  my_pts int;
  result jsonb := '{}';
begin
  select * into me from public.profiles where id = p_uid and active;
  if me.id is null then return '{"found": false}'; end if;

  -- level & points for last 90 days
  my_pts := coalesce(public.user_points(me.id, d90_from, d_to), 0);

  -- badges earned by this user
  result := jsonb_set(result, '{badges}', coalesce(
    (select jsonb_agg(jsonb_build_object('id',b.id,'ar',b.name_ar,'en',b.name_en,'icon',b.icon))
     from public.badges b join public.user_badges ub on ub.badge_id = b.id
     where ub.user_id = me.id), '[]'::jsonb));

  -- titles (top of team this week/month/90d, fastest, fortress, streak king)
  result := jsonb_set(result, '{titles}', public.user_titles(p_uid));

  -- confirmed hires in 90d
  result := jsonb_set(result, '{confirmed_90d}', to_jsonb(coalesce(public.confirmed_hires(me.id, 90), 0)));

  -- streak days
  result := jsonb_set(result, '{streak_days}', to_jsonb(coalesce(public.user_streak(me.id), 0)));

  -- weekly challenge progress
  select * into wk from public.weekly_challenges
    where active and week_start = wk_from
    order by week_start desc limit 1;
  if wk.id is not null then
    result := jsonb_set(result, '{challenge}', jsonb_build_object(
      'title', wk.title, 'metric', wk.metric, 'target', wk.target, 'reward', wk.reward_text, 'mine', 0));
  end if;

  -- monthly points
  result := jsonb_set(result, '{points_month}', to_jsonb(my_pts));

  return result;
end $fn$;
revoke execute on function public.recruiter_profile(uuid) from public, anon;
grant execute on function public.recruiter_profile(uuid) to authenticated;

-- Hall of Fame: top recruiters by points (last 90 days), with their badges and titles
create or replace function public.hall_of_fame(p_limit int default 10)
returns jsonb language plpgsql stable security definer set search_path = public as $fn$
declare
  result jsonb := '{}';
  r record;
  ranked jsonb;
begin
  select jsonb_agg(jsonb_build_object('rank', x.rank, 'name', x.full_name, 'role', x.role,
    'points_90d', x.points, 'badges', x.badges, 'titles', x.titles, 'streak', x.streak))
    into ranked
  from (
    select dense_rank() over (order by p.points desc) as rank,
           p.id, p.full_name, p.role,
           coalesce(public.user_points(p.id, d90_from, d_to), 0) as points,
           (select jsonb_agg(jsonb_build_object('id',b.id,'ar',b.name_ar,'en',b.name_en,'icon',b.icon))
            from public.badges b join public.user_badges ub on ub.badge_id = b.id
            where ub.user_id = p.id) as badges,
           public.user_titles(p.id) as titles,
           public.user_streak(p.id) as streak
    from public.profiles p
    where p.role in ('recruiter','senior_recruiter','team_leader','unit_manager') and coalesce(p.active,true)
    order by points desc, p.full_name
    limit p_limit
  ) x;
  result := jsonb_set(result, '{recruiters}', coalesce(ranked,'[]'::jsonb));
  return result;
end $fn$;
revoke execute on function public.hall_of_fame(int) from public, anon;
grant execute on function public.hall_of_fame(int) to authenticated;

-- get a specific recruiter's Hall of Fame card (name + role + weekly points + streak + badge summary)
create or replace function public.recruiter_hall_card(p_uid uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $fn$
declare
  me public.profiles%rowtype;
  pts int;
  stk int;
  badges jsonb;
  titles jsonb;
  role_label text;
begin
  select * into me from public.profiles where id = p_uid and active;
  if me.id is null then return '{"found": false}'; end if;

  role_label := case me.role when 'recruiter' then 'جونيور' when 'senior_recruiter' then 'سينيور' when 'team_leader' then 'تيم ليدر' else me.role end;
  pts := coalesce(public.user_points(me.id, date_trunc('week', (now() at time zone 'Africa/Cairo')::date::timestamp)::date, ((now() at time zone 'Africa/Cairo')+interval '1 day')::date), 0);
  stk := coalesce(public.user_streak(me.id), 0);
  badges := (select jsonb_agg(jsonb_build_object('id',b.id,'ar',b.name_ar,'en',b.name_en,'icon',b.icon))
             from public.badges b join public.user_badges ub on ub.badge_id = b.id
             where ub.user_id = me.id);
  titles := public.user_titles(me.id);

  return jsonb_build_object(
    'found', true,
    'name', me.full_name,
    'role', role_label,
    'points_week', pts,
    'streak_days', stk,
    'badges', badges,
    'titles', titles,
    'level_icon', case me.role when 'recruiter' then '🥉' when 'senior_recruiter' then '🥈' when 'team_leader' then '🥇' else '🎖️' end
  );
end $fn$;
revoke execute on function public.recruiter_hall_card(uuid) from public, anon;
grant execute on function public.recruiter_hall_card(uuid) to authenticated;

-- helper: list badge names for a user
create or replace function public.user_profile_badges(p_uid uuid)
returns jsonb language sql stable security definer set search_path = public as $fn$
  select jsonb_agg(jsonb_build_object('id',b.id,'ar',b.name_ar,'en',b.name_en,'icon',b.icon))
  from public.badges b join public.user_badges ub on ub.badge_id = b.id
  where ub.user_id = p_uid
$fn$;
revoke execute on function public.user_profile_badges(uuid) from public, anon;
grant execute on function public.user_profile_badges(uuid) to authenticated;

-- ============ fire after every new hire (safe: a failure never blocks the commission insert) ============
create or replace function public.after_hire_recompute()
returns trigger language plpgsql security definer set search_path = public as $fn$
begin
  begin perform public.auto_promote_junior_senior(); exception when others then null; end;
  begin perform public.award_achievements(); exception when others then null; end;
  return new;
end $fn$;
drop trigger if exists trg_after_hire_recompute on public.commissions;
create trigger trg_after_hire_recompute after insert on public.commissions
for each row execute function public.after_hire_recompute();

notify pgrst, 'reload schema';
select 'promotions ok' as result;