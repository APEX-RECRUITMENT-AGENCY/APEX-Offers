-- Quality protection: role transition validation and audit
-- Run once in Supabase > SQL Editor after academy.sql

-- Audit table for role changes
create table if not exists public.role_audit (
  id uuid primary key default gen_random_uuid(),
  recruiter_id uuid references public.profiles(id) on delete cascade,
  old_role text,
  new_role text,
  changed_at timestamptz default now(),
  note text
);
alter table public.role_audit enable row level security;
revoke all on public.role_audit from public, anon;
grant select on public.role_audit to authenticated;

-- Function: validate role transition
create or replace function public.validate_role_transition(p_old_role text, p_new_role text)
returns text language plpgsql stable set search_path=public as $$
begin
  if p_old_role is null or p_new_role is null then
    return 'ok';
  end if;
  case
    when p_old_role = 'recruiter' and p_new_role in ('senior_recruiter','team_leader','unit_manager','owner') then return 'ok';
    when p_old_role = 'senior_recruiter' and p_new_role in ('team_leader','unit_manager','owner') then return 'ok';
    when p_old_role = 'team_leader' and p_new_role in ('unit_manager','owner') then return 'ok';
    when p_old_role = 'unit_manager' and p_new_role = 'owner' then return 'ok';
    when p_old_role = p_new_role then return 'ok';
    else return 'not allowed';
  end case;
end;
$$;
revoke execute on function public.validate_role_transition(text, text) from public, anon;
grant execute on function public.validate_role_transition(text, text) to authenticated;

-- Function: log role change (trigger)
create or replace function public.log_role_change()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  insert into public.role_audit (recruiter_id, old_role, new_role, changed_at, note)
  values (new.id, old.role, new.role, now(), 'Role transition recorded via quality.sql');
  return new;
end;
$$;
revoke all on function public.log_role_change() from public, anon;
grant execute on function public.log_role_change() to authenticated;

-- Trigger: audit any role change on profiles
drop trigger if exists trg_profile_role_audit on public.profiles;
create trigger trg_profile_role_audit
  after update of role on public.profiles
  for each row
  when (old.role is distinct from new.role)
execute function public.log_role_change();

-- Quality summary for Team Leader dashboard
create or replace function public.quality_summary()
returns jsonb language plpgsql security definer set search_path=public as $$
declare
  unauthorized_changes int;
  pending_rewards int;
  avg_response text;
begin
  select count(*) into unauthorized_changes
  from public.role_audit
  where changed_at >= (now() - interval '30 days');

  select coalesce(count(*),0) into pending_rewards
  from public.recruit_rewards
  where status = 'pending';

  select round(avg(extract(epoch from (now() - changed_at)) / 86400)::numeric, 1)::text || ' days'
  into avg_response
  from public.role_audit
  where changed_at >= (now() - interval '30 days');

  return jsonb_build_object(
    'unauthorized_role_changes', unauthorized_changes,
    'pending_rewards', pending_rewards,
    'avg_response_time', coalesce(avg_response, '-')
  );
end;
$$;
revoke all on function public.quality_summary() from public, anon;
grant execute on function public.quality_summary() to authenticated;

notify pgrst, 'reload schema';
select 'quality ok' as result;