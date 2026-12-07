-- Apex: error tracking. Pages report their JavaScript errors here; owners/admins read them in errors.html.
-- Safe to run more than once.

create table if not exists public.client_errors (
  id bigserial primary key,
  at timestamptz not null default now(),
  page text,
  message text,
  source text,
  line int,
  col int,
  stack text,
  ua text,
  user_id uuid
);
create index if not exists client_errors_at_idx on public.client_errors (at desc);

alter table public.client_errors enable row level security;
drop policy if exists "boss reads errors" on public.client_errors;
create policy "boss reads errors" on public.client_errors for select to authenticated using (public.is_boss());
drop policy if exists "boss deletes errors" on public.client_errors;
create policy "boss deletes errors" on public.client_errors for delete to authenticated using (public.is_boss());
revoke all on public.client_errors from anon, authenticated, public;
grant select, delete on public.client_errors to authenticated;

-- Pages call this. Anyone can report, but it is capped: at most 60 reports per minute overall,
-- text is trimmed, and nothing else in the database can be touched.
create or replace function public.log_client_error(p_page text, p_message text, p_source text, p_line int, p_col int, p_stack text, p_ua text)
returns void language plpgsql security definer set search_path = public as $fn$
begin
  if (select count(*) from client_errors where at > now() - interval '1 minute') >= 60 then return; end if;
  if coalesce(p_message, '') = '' then return; end if;
  insert into client_errors (page, message, source, line, col, stack, ua, user_id)
  values (left(p_page, 200), left(p_message, 500), left(p_source, 200), p_line, p_col, left(p_stack, 1500), left(p_ua, 200), auth.uid());
  delete from client_errors where at < now() - interval '30 days';
end $fn$;
revoke all on function public.log_client_error(text, text, text, int, int, text, text) from public;
grant execute on function public.log_client_error(text, text, text, int, int, text, text) to anon, authenticated;

notify pgrst, 'reload schema';
select 'error_log ok' as result;
