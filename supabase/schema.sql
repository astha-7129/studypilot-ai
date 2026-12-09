-- StudyPilot AI Supabase PostgreSQL Schema Reference

create table if not exists public.subjects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  code text not null,
  name text not null,
  exam_date text not null,
  weightage integer not null default 25,
  difficulty text not null default 'Medium',
  created_at timestamptz not null default now()
);

create table if not exists public.study_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject_id uuid references public.subjects(id) on delete set null,
  subject_name text not null,
  title text not null,
  day_name text not null,
  start_time text not null,
  duration_mins integer not null default 45,
  priority_score double precision,
  priority_reason text,
  is_break boolean not null default false,
  completed boolean not null default false,
  xp_reward integer not null default 50,
  created_at timestamptz not null default now()
);

create table if not exists public.student_stats (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  xp integer not null default 150,
  streak_days integer not null default 5,
  updated_at timestamptz not null default now()
);

alter table public.subjects enable row level security;
alter table public.study_tasks enable row level security;
alter table public.student_stats enable row level security;

create policy "Users manage their own subjects"
  on public.subjects for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage their own study tasks"
  on public.study_tasks for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage their own student stats"
  on public.student_stats for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
