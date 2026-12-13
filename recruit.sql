-- RECRUIT: "أحضر عشرة" — recruiter referral rewards. Run once in Supabase > SQL Editor.
-- Depends on: join_2.sql (recruiter_leads, lead_set_stage, lead_visible), profiles, applications, commissions.
create extension if not exists pgcrypto;

-- ============ tables ============

-- Owner-editable reward settings. amount = EGP per earned recruit (text-only promise shown on site).
create table if not exists public.reward_settings(
  id int primary key default 1 check (id = 1),
  amount int not null default 0,
  max_monthly_recruits int not null default 0,   -- 0 = no cap
  note text,
  updated_at timestamptz not null default now()
);
alter table public.reward_settings enable row level security;
revoke all on public.reward_settings from public, anon;
grant select on public.reward_settings to authenticated;
create policy reward_settings_read on public.reward_settings for select to authenticated using (true);
drop policy if exists reward_settings_read on public.reward_settings;
create policy reward_settings_read on public.reward_settings for select to authenticated using (true);
insert into public.reward_settings(id, amount, max_monthly_recruits, note) values
  (1, 0, 0, 'المبلغ يحدده المالك من جوه النظام. لا تظهر أرقام دخل على أي صفحة عامة.')
on conflict (id) do nothing;

-- One row per sponsored recruit.
create table if not exists public.recruit_rewards(
  id uuid primary key default gen_random_uuid(),
  sponsor_id uuid not null references public.profiles(id) on delete cascade,
  recruit_id uuid not null references public.profiles(id) on delete cascade,
  recruit_name text,
  status text not null default 'pending' check (status in ('pending','earned','paid','cancelled')),
  amount int not null default 0,
  earned_at timestamptz,
  paid_at timestamptz,
  note text,
  created_at timestamptz not null default now(),
  constraint recruit_rewards_one_per_recruit unique (recruit_id)
);
alter table public.recruit_rewards enable row level security;
create index if not exists recruit_rewards_sponsor on public.recruit_rewards(sponsor_id);
create index if not exists recruit_rewards_recruit on public.recruit_rewards(recruit_id);

-- Audit log for every reward change (anti-fraud trace).
create table if not exists public.recruit_audit(
  id uuid primary key default gen_random_uuid(),
  sponsor_id uuid,
  recruit_id uuid,
  action text not null,
  note text,
  at timestamptz not null default now()
);
alter table public.recruit_audit enable row level security;
create index if not exists recruit_audit_at on public.recruit_audit(at desc);

-- ============ functions ============

-- Earn pending rewards whose recruit's first confirmed hire passed the guarantee period.
-- Called lazily from the recruiter rewards panel on page load (no cron on your plan).
create or replace function public.earn_recruit_rewards() returns void
language plpgsql security definer set search_path=public as $fn$
declare r record;
begin
  for r in
    select rr.id, rr.sponsor_id, rr.recruit_id, rr.amount
    from public.recruit_rewards rr
    where rr.status = 'pending'
      and exists (
        select 1 from public.commissions c
        where c.rec_id = rr.recruit_id
          and c.due_date <= (now() at time zone 'Africa/Cairo')::date
          and c.resigned_at is null
        limit 1
      )
  loop
    update public.recruit_rewards set status = 'earned', earned_at = now() where id = r.id;
    insert into public.recruit_audit(sponsor_id, recruit_id, action, note)
    values (r.sponsor_id, r.recruit_id, 'earned', 'تم التحويل إلى مستحقة بعد انتهاء فترة الضمان للتعيين الأول');
  end loop;
end $fn$;
revoke execute on function public.earn_recruit_rewards() from public, anon;
grant execute on function public.earn_recruit_rewards() to authenticated;

-- Owner sets the reward amount and monthly cap.
create or replace function public.save_reward_settings(p_amount int, p_max_monthly int default 0, p_note text default null) returns void
language plpgsql security definer set search_path=public as $fn$
begin
  if not public.is_boss() then raise exception 'not allowed'; end if;
  if p_amount < 0 then raise exception 'invalid amount'; end if;
  if p_max_monthly < 0 then raise exception 'invalid cap'; end if;
  update public.reward_settings
  set amount = p_amount, max_monthly_recruits = p_max_monthly,
      note = coalesce(left(trim(p_note),300), note), updated_at = now()
  where id = 1;
  insert into public.recruit_audit(sponsor_id, recruit_id, action, note)
  values (null, null, 'settings', coalesce(p_note, 'تم تعديل إعدادات المكافآت من قبل المالك'));
end $fn$;
revoke execute on function public.save_reward_settings(int,int,text) from public, anon;
grant execute on function public.save_reward_settings(int,int,text) to authenticated;

-- List rewards for a sponsor (respects visibility: boss sees all, recruiter sees own).
create or replace function public.recruit_rewards_for_sponsor(p_sponsor uuid default null) returns setof public.recruit_rewards
language plpgsql stable security definer set search_path=public as $fn$
declare me uuid;
begin
  select auth.uid() into me;
  if public.is_boss() then
    return query select * from public.recruit_rewards
      where p_sponsor is null or sponsor_id = p_sponsor
      order by created_at desc limit 500;
  end if;
  return query select * from public.recruit_rewards
    where sponsor_id = coalesce(p_sponsor, me)
    order by created_at desc limit 500;
end $fn$;
revoke execute on function public.recruit_rewards_for_sponsor(uuid) from public, anon;
grant execute on function public.recruit_rewards_for_sponsor(uuid) to authenticated;

-- Stats per sponsor: total recruits, first-hires, pending/earned/paid amounts.
create or replace function public.recruit_stats(p_sponsor uuid default null) returns jsonb
language plpgsql stable security definer set search_path=public as $fn$
declare me uuid; t int; p int; e int; pa int; ea int; paamt int;
begin
  select auth.uid() into me;
  if p_sponsor is null and not public.is_boss() then p_sponsor := me; end if;

  select count(*) into t from public.recruit_rewards rr
    where (public.is_boss() or rr.sponsor_id = coalesce(p_sponsor, me))
      and (p_sponsor is null or rr.sponsor_id = p_sponsor);

  select count(*) into p from public.recruit_rewards rr
    where rr.status = 'pending' and rr.sponsor_id = coalesce(p_sponsor, me)
      and (public.is_boss() or rr.sponsor_id = coalesce(p_sponsor, me));

  select count(*) into e from public.recruit_rewards rr
    where rr.status = 'earned' and rr.sponsor_id = coalesce(p_sponsor, me)
      and (public.is_boss() or rr.sponsor_id = coalesce(p_sponsor, me));

  select count(*) into pa from public.recruit_rewards rr
    where rr.status = 'paid' and rr.sponsor_id = coalesce(p_sponsor, me)
      and (public.is_boss() or rr.sponsor_id = coalesce(p_sponsor, me));

  select coalesce(sum(rr.amount),0) into ea from public.recruit_rewards rr
    where rr.status = 'earned' and rr.sponsor_id = coalesce(p_sponsor, me)
      and (public.is_boss() or rr.sponsor_id = coalesce(p_sponsor, me));
  select coalesce(sum(rr.amount),0) into paamt from public.recruit_rewards rr
    where rr.status = 'paid' and rr.sponsor_id = coalesce(p_sponsor, me)
      and (public.is_boss() or rr.sponsor_id = coalesce(p_sponsor, me));

  return jsonb_build_object(
    'total', t, 'pending', p, 'earned', e, 'paid', pa,
    'first_hires', (e + pa),
    'pending_amount', ea, 'paid_amount', paamt
  );
end $fn$;
revoke execute on function public.recruit_stats(uuid) from public, anon;
grant execute on function public.recruit_stats(uuid) to authenticated;

-- Enrich rows with the recruit's display name at read time (name is read live from profiles).
create or replace function public.recruit_rewards_named(p_sponsor uuid default null)
returns table (id uuid, sponsor_id uuid, recruit_id uuid, status text, amount int, earned_at timestamptz, paid_at timestamptz, note text, created_at timestamptz, recruit_name text)
language plpgsql stable security definer set search_path=public as $fn$
declare me uuid;
begin
  select auth.uid() into me;
  if public.is_boss() then
    return query
      select rr.id, rr.sponsor_id, rr.recruit_id, rr.status, rr.amount, rr.earned_at, rr.paid_at, rr.note, rr.created_at, coalesce(p.full_name,'-') as recruit_name
      from public.recruit_rewards rr left join public.profiles p on p.id = rr.recruit_id
      where p_sponsor is null or rr.sponsor_id = p_sponsor
      order by rr.created_at desc limit 500;
  end if;
  return query
    select rr.id, rr.sponsor_id, rr.recruit_id, rr.status, rr.amount, rr.earned_at, rr.paid_at, rr.note, rr.created_at, coalesce(p.full_name,'-') as recruit_name
    from public.recruit_rewards rr left join public.profiles p on p.id = rr.recruit_id
    where rr.sponsor_id = coalesce(p_sponsor, me)
    order by rr.created_at desc limit 500;
end $fn$;
revoke execute on function public.recruit_rewards_named(uuid) from public, anon;
grant execute on function public.recruit_rewards_named(uuid) to authenticated;

-- original list function stays for API compat (no name column)
create or replace function public.recruit_rewards_for_sponsor(p_sponsor uuid default null) returns setof public.recruit_rewards
language plpgsql stable security definer set search_path=public as $fn$
declare me uuid;
begin
  select auth.uid() into me;
  if public.is_boss() then
    return query select * from public.recruit_rewards
      where p_sponsor is null or sponsor_id = p_sponsor
      order by created_at desc limit 500;
  end if;
  return query select * from public.recruit_rewards
    where sponsor_id = coalesce(p_sponsor, me)
    order by created_at desc limit 500;
end $fn$;
revoke execute on function public.recruit_rewards_for_sponsor(uuid) from public, anon;
grant execute on function public.recruit_rewards_for_sponsor(uuid) to authenticated;

-- Mark a pending/earned reward as paid (owner only).
create or replace function public.pay_recruit_reward(p_id uuid) returns void
language plpgsql security definer set search_path=public as $fn$
declare r public.recruit_rewards%rowtype;
begin
  if not public.is_boss() then raise exception 'not allowed'; end if;
  select * into r from public.recruit_rewards where id = p_id;
  if not found then raise exception 'reward not found'; end if;
  if r.status <> 'earned' then raise exception 'only earned rewards can be paid'; end if;
  update public.recruit_rewards set status = 'paid', paid_at = now() where id = p_id;
  insert into public.recruit_audit(sponsor_id, recruit_id, action, note)
  values (r.sponsor_id, r.recruit_id, 'paid', 'تم الدفع للريكروتر المجنّد');
end $fn$;
revoke execute on function public.pay_recruit_reward(uuid) from public, anon;
grant execute on function public.pay_recruit_reward(uuid) to authenticated;

-- Cancel a reward (owner only).
create or replace function public.cancel_recruit_reward(p_id uuid, p_note text default null) returns void
language plpgsql security definer set search_path=public as $fn$
declare r public.recruit_rewards%rowtype;
begin
  if not public.is_boss() then raise exception 'not allowed'; end if;
  select * into r from public.recruit_rewards where id = p_id;
  if not found then raise exception 'reward not found'; end if;
  if r.status in ('paid','cancelled') then raise exception 'cannot cancel paid or cancelled reward'; end if;
  update public.recruit_rewards set status = 'cancelled', note = coalesce(p_note, r.note) where id = p_id;
  insert into public.recruit_audit(sponsor_id, recruit_id, action, note)
  values (r.sponsor_id, r.recruit_id, 'cancelled', coalesce(p_note, 'تم الإلغاء من قبل المالك'));
end $fn$;
revoke execute on function public.cancel_recruit_reward(uuid,text) from public, anon;
grant execute on function public.cancel_recruit_reward(uuid,text) to authenticated;

-- ============ auto-create pending reward when a lead activates and links to a profile ============

create or replace function public.create_reward_on_activate() returns trigger
language plpgsql security definer set search_path=public as $fn$
declare amt int; cnt int; cap int;
begin
  -- only when this transition makes the lead active AND linked to a profile
  if new.stage <> 'active' or new.profile_id is null then return null; end if;
  -- skip if already active+linked before (avoid duplicate rewards/audit on later edits)
  if old.stage = 'active' and old.profile_id is not null then return null; end if;

  -- prevent self-recruitment (sponsor == recruit)
  if new.referred_by is not null and new.referred_by = new.profile_id then return null; end if;

  select amount, max_monthly_recruits into amt, cap from public.reward_settings where id = 1;
  if new.referred_by is not null then
    -- monthly cap check (pending recruits this month count toward cap)
    if cap > 0 then
      select count(*) into cnt from public.recruit_rewards rr
      where rr.sponsor_id = new.referred_by
        and rr.created_at >= date_trunc('month', now());
      if cnt >= cap then
        insert into public.recruit_audit(sponsor_id, recruit_id, action, note)
        values (new.referred_by, new.profile_id, 'cap_blocked', 'تجاوز الحد الشهري للمجنّدين');
        return null;
      end if;
    end if;
    insert into public.recruit_rewards(sponsor_id, recruit_id, recruit_name, status, amount, note)
    values (new.referred_by, new.profile_id,
            (select full_name from public.profiles where id = new.profile_id),
            'pending', amt, 'تم إنشاء مكافأة قيد الانتظار عند تفعيل المجنّد')
    on conflict (recruit_id) do nothing;
    insert into public.recruit_audit(sponsor_id, recruit_id, action, note)
    values (new.referred_by, new.profile_id, 'created', 'مكافأة قيد الانتظار أُنشئت عند التفعيل');
  end if;
  return null;
end $fn$;
drop trigger if exists trg_create_reward_on_activate on public.recruiter_leads;
create trigger trg_create_reward_on_activate
after update of stage, profile_id on public.recruiter_leads
for each row when (new.stage = 'active' and new.profile_id is not null)
execute function public.create_reward_on_activate();

notify pgrst, 'reload schema';
select 'recruit ok' as result;
