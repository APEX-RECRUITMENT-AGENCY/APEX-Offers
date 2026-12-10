-- Automated daily digest. Run once in Supabase > SQL Editor.
-- Builds the day's numbers from the existing daily_report RPC and sends them to the
-- Telegram chat configured in join_1.sql (notify_hook: paste bot token + chat id there once).
-- Requires: pg_net extension, ops_1.sql (daily_report, audit_log), join_1.sql (notify_hook).
create or replace function public.send_daily_report(p_day text default null)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  me_role text;
  h record;
  day date;
  d jsonb;
  txt text;
begin
  day := coalesce(nullif(trim(coalesce(p_day,'')),'')::date, (now() at time zone 'Africa/Cairo')::date);
  select role into me_role from public.profiles where id = auth.uid() and active;
  if me_role is not null and me_role not in ('owner','admin') then
    raise exception 'not allowed';
  end if;
  -- pg_cron and service_role run without a logged-in user; allow that path only.
  if me_role is null and current_user not in ('postgres','supabase_admin','pg_cron','service_role') then
    raise exception 'not allowed';
  end if;

  select public.daily_report(day::text) into d;
  if d is null then
    raise exception 'daily_report() not installed — run ops_1.sql first';
  end if;

  txt := '📊 Apex — ' || day::text || E'\n'
    || 'جدد: '        || coalesce(d->>'new_apps','0')   || E'\n'
    || 'اتكلّموا: '    || coalesce(d->>'to_contacted','0')  || E'\n'
    || 'إنترفيو: '     || coalesce(d->>'to_interview','0')  || E'\n'
    || 'مقبولين: '    || coalesce(d->>'to_accepted','0')   || E'\n'
    || 'Hired: '       || coalesce(d->>'to_hired','0')      || E'\n'
    || 'مرفوضين: '     || coalesce(d->>'to_rejected','0')   || E'\n'
    || 'متابعات متأخرة: ' || coalesce(d->>'pending_followups','0');

  if coalesce(d->'inactive','[]'::jsonb) <> '[]'::jsonb then
    txt := txt || E'\n' || 'ساكتين: ' || (
      select string_agg(v, E'، ') from jsonb_array_elements_text(d->'inactive') v
    );
  else
    txt := txt || E'\n' || 'ساكتين: لا أحد 🎉';
  end if;

  begin
    select * into h from public.notify_hook where id = 1;
  exception when others then h := null; end;
  if h is not null and h.tg_token is not null and h.tg_token not like 'PASTE%' then
    begin
      perform net.http_post(url := 'https://api.telegram.org/bot' || h.tg_token || '/sendMessage',
        headers := jsonb_build_object('Content-Type','application/json'),
        body := jsonb_build_object('chat_id', h.tg_chat, 'text', txt));
    exception when others then null;
    end;
  end if;
  return txt;
end
$$;

revoke all on function public.send_daily_report(text) from public, anon;
grant execute on function public.send_daily_report(text) to authenticated;

-- OPTIONAL fully-automatic delivery without GitHub Actions (enable the pg_cron extension first, then run this):
-- select cron.schedule('daily-report', '35 7 * * *', 'select public.send_daily_report()');
-- (pg_cron times are server-local; adjust to taste)
