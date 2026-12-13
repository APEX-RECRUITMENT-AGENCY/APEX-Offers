-- Quality protection: role transition validation and audit triggers
-- Run in Supabase SQL editor after academy.sql

-- Function: validate_role_transition(old_role text, new_role text) returns text
-- Checks that role transitions follow the allowed path
create or replace function public.validate_role_transition(old_role text, new_role text)
returns text language plpgsql stable set search_path=public as $$
begin
  -- Allowed transitions: junior -> senior -> team_leader -> unit_manager -> owner
  -- No regressions allowed
  if old_role is null or new_role is null then
    return 'ok'; -- null means system-initiated
  end if;

  -- Define allowed paths
  case
    when old_role = 'junior' and new_role in ('senior', 'team_leader', 'unit_manager', 'owner') then
      return 'ok';
    when old_role = 'senior' and new_role in ('team_leader', 'unit_manager', 'owner') then
      return 'ok';
    when old_role = 'team_leader' and new_role in ('unit_manager', 'owner') then
      return 'ok';
    when old_role = 'unit_manager' and new_role = 'owner' then
      return 'ok';
    -- No backwards or sideways moves without owner approval
    when old_role = new_role then
      return 'ok'; -- same role, no change
    else
      return 'transition from ' || old_role || ' to ' || new_role || ' is not allowed';
  end case;
end;
$$;

-- Audit trigger for profile role changes
drop trigger if exists trg_profile_role_audit on public.profiles;
create trigger trg_profile_role_audit
  after update of role on public.profiles
  for each row
  when (old.role is distinct from new.role)
execute function public.log_role_change();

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

-- Function to log role changes
create or replace function public.log_role_change()
returns trigger language plpgsql security definer set search_path=public as $$
begin
  insert into public.role_audit
    (recruiter_id, old_role, new_role, changed_at, note)
  values
    (new.id, old.role, new.role, now(), 'Role transition recorded via quality.sql');
  return new;
end;
$$;

-- Grant to authenticated only (project pattern)
revoke all on function public.validate_role_transition from public, anon;
grant execute on function public.validate_role_transition to authenticated;

revoke all on function public.log_role_change from public, anon;
grant execute on function public.log_role_change to authenticated;

-- Notify schema reload
notify pgrst, 'reload schema';