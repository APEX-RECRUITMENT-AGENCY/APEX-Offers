-- Academy system: courses, lessons, quiz questions, progress, submissions
-- Run in Supabase SQL editor after recruit.sql + owner_stats.sql

-- Create course levels / badges table
create table if not exists public.courses (
  id uuid default gen_random_uuid() primary key,
  title text not null,
  description text,
  level text not null default 'beginner', -- beginner, intermediate, advanced
  icon text,
  order_index int default 0,
  is_active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Create lessons within courses
create table if not exists public.lessons (
  id uuid default gen_random_uuid() primary key,
  course_id uuid references public.courses(id) on delete cascade,
  title text not null,
  content text, -- html or text content
  order_index int default 0,
  is_required boolean default true,
  estimated_minutes int default 30,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Create quiz questions linked to lessons
create table if not exists public.quiz_questions (
  id uuid default gen_random_uuid() primary key,
  lesson_id uuid references public.lessons(id) on delete cascade,
  question text not null,
  option_a text,
  option_b text,
  option_c text,
  option_d text,
  correct_answer text not null, -- a, b, c, or d
  explanation text,
  order_index int default 0,
  created_at timestamptz default now()
);

-- Track recruiter progress through lessons
create table if not exists public.lesson_progress (
  id uuid default gen_random_uuid() primary key,
  recruiter_id uuid references public.profiles(id) on delete cascade,
  lesson_id uuid references public.lessons(id) on delete cascade,
  status text not null default 'not_started', -- not_started, in_progress, completed
  score int, -- quiz score if completed
  completed_at timestamptz,
  started_at timestamptz default now(),
  unique(recruiter_id, lesson_id)
);

-- Submit quiz answers and track results
create table if not exists public.submit_quiz (
  id uuid default gen_random_uuid() primary key,
  recruiter_id uuid references public.profiles(id) on delete cascade,
  lesson_id uuid references public.lessons(id) on delete cascade,
  answers jsonb not null, -- {question_id: selected_option, ...}
  score int,
  passed boolean default false,
  submitted_at timestamptz default now(),
  unique(recruiter_id, lesson_id)
);

-- Public certificates upon course completion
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

-- Owner-only: grant access to authenticated role for these new tables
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

-- Notify schema reload
notify pgrst, 'reload schema';