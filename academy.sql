-- Academy system: courses, lessons, quiz_questions, lesson_progress, submit_quiz, certificates
-- Run once in Supabase > SQL Editor.

-- Use if not exists pattern for idempotency
create table if not exists public.courses (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  description text,
  level text not null default 'beginner',
  icon text default '📘',
  order_index int default 0,
  is_active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.lessons (
  id uuid default gen_random_uuid() primary key,
  course_id uuid references public.courses(id) on delete cascade,
  title text not null,
  content text,
  order_index int default 0,
  is_required boolean default true,
  estimated_minutes int default 30,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.quiz_questions (
  id uuid default gen_random_uuid() primary key,
  lesson_id uuid references public.lessons(id) on delete cascade,
  question text not null,
  option_a text,
  option_b text,
  option_c text,
  option_d text,
  correct_answer text not null,
  explanation text,
  order_index int default 0,
  created_at timestamptz default now()
);

create table if not exists public.lesson_progress (
  id uuid default gen_random_uuid() primary key,
  recruiter_id uuid references public.profiles(id) on delete cascade,
  lesson_id uuid references public.lessons(id) on delete cascade,
  status text not null default 'not_started',
  score int,
  completed_at timestamptz,
  started_at timestamptz default now(),
  unique(recruiter_id, lesson_id)
);

create table if not exists public.submit_quiz (
  id uuid default gen_random_uuid() primary key,
  recruiter_id uuid references public.profiles(id) on delete cascade,
  lesson_id uuid references public.lessons(id) on delete cascade,
  answers jsonb not null,
  score int,
  passed boolean default false,
  submitted_at timestamptz default now(),
  unique(recruiter_id, lesson_id)
);

create table if not exists public.certificates (
  id uuid default gen_random_uuid() primary key,
  recruiter_id uuid references public.profiles(id) on delete cascade,
  course_id uuid references public.courses(id) on delete cascade,
  certificate_code text unique not null,
  issued_at timestamptz default now(),
  valid_until timestamptz,
  used boolean default false,
  unique(recruiter_id, course_id)
);

-- Apply RLS grants
revoke all on public.courses from public, anon;
grant select, insert, update on public.courses to authenticated;

revoke all on public.lessons from public, anon;
grant select, insert, update on public.lessons to authenticated;

revoke all on public.quiz_questions from public, anon;
grant select, insert, update on public.quiz_questions to authenticated;

revoke all on public.lesson_progress from public, anon;
grant select, insert, update on public.lesson_progress to authenticated;

revoke all on public.submit_quiz from public, anon;
grant select, insert, update on public.submit_quiz to authenticated;

revoke all on public.certificates from public, anon;
grant select, insert, update on public.certificates to authenticated;

notify pgrst, 'reload schema';
select 'academy ok' as result;