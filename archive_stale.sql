-- Auto-archive dead candidates. Run once in Supabase > SQL Editor.
-- Copies rejected/no_answer applications older than p_days into deleted_applications
-- (the 30-day trash shown in ops.html, restorable like any manual delete), then removes
-- them from applications. Runs as owner/admin or via pg_cron (see bottom).
create or replace function public.archive_stale_candidates(p_days integer default 30)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  me_role text;
  n int := 0;
begin
  select role into me_role from public.profiles where id = auth.uid() and active;
  -- pg_cron runs unauthenticated as a database role; only that path may bypass the role check.
  if me_role is null and current_user not in ('postgres','supabase_admin','pg_cron') then
    raise exception 'not allowed';
  end if;
  if me_role is not null and me_role not in ('owner','admin') then
    raise exception 'not allowed';
  end if;
  insert into public.deleted_applications (id, deleted_at, deleted_by_name, full_name, phone)
  select id, now(), 'auto-archive', full_name, phone
  from public.applications
  where status in ('rejected','no_answer')
    and created_at <= now() - make_interval(days => greatest(coalesce(p_days,30),7))
  on conflict (id) do nothing;
  get diagnostics n = row_count;
  delete from public.applications
  where status in ('rejected','no_answer')
    and created_at <= now() - make_interval(days => greatest(coalesce(p_days,30),7));
  return coalesce(n,0);
end
$$;

revoke all on function public.archive_stale_candidates(integer) from public, anon;
grant execute on function public.archive_stale_candidates(integer) to authenticated;

-- OPTIONAL fully-automatic archiving (enable the pg_cron extension once, then run this):
-- select cron.schedule('archive-stale', '17 6 * * *', 'select public.archive_stale_candidates()');
-- (runs ~9:30am Cairo; adjust to taste)
