-- INTERVIEW BANK (questions candidates were asked, per company). Paste in Supabase SQL Editor, Run. Safe to re-run.
create table if not exists public.interview_questions(
  id bigint generated always as identity primary key,
  company text not null check (char_length(company) between 2 and 80),
  question text not null check (char_length(question) between 5 and 400),
  tip text check (char_length(tip) <= 600),
  approved boolean not null default false,
  created_at timestamptz not null default now());
alter table public.interview_questions enable row level security;
drop policy if exists iq_read on public.interview_questions;
create policy iq_read on public.interview_questions for select to anon, authenticated using (approved or public.is_boss());
drop policy if exists iq_write on public.interview_questions;
create policy iq_write on public.interview_questions for all to authenticated using (public.is_boss()) with check (public.is_boss());
grant select on public.interview_questions to anon;
grant select, insert, update, delete on public.interview_questions to authenticated;

-- public submit: lands as NOT approved until the owner approves it in the team page
create or replace function public.submit_interview_question(p_company text, p_question text, p_tip text default null)
returns boolean language plpgsql security definer set search_path = public as $fn$
begin
  if char_length(btrim(coalesce(p_company,''))) < 2 or char_length(btrim(coalesce(p_question,''))) < 5 then return false; end if;
  if (select count(*) from interview_questions where approved = false) >= 300 then return false; end if;
  insert into interview_questions(company, question, tip, approved)
  values (left(btrim(p_company),80), left(btrim(p_question),400), nullif(left(btrim(coalesce(p_tip,'')),600),''), false);
  return true;
end $fn$;
grant execute on function public.submit_interview_question(text,text,text) to anon, authenticated;
notify pgrst, 'reload schema';
