-- ============================================================================
-- SkillBridge LMS - Initial PostgreSQL / Supabase Schema
-- Migration: 0001_initial_schema.sql
-- Multi-school isolated schema for Career Development Skills (Classes 6-12)
-- ============================================================================

create extension if not exists "pgcrypto";

-- Custom enums
do $$ begin
  create type public.user_role as enum ('student', 'teacher', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.grade_band as enum ('6-8', '9-10', '11-12');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.question_type as enum ('mcq', 'true_false', 'fill_blank', 'short_answer', 'descriptive');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.attempt_status as enum ('in_progress', 'submitted', 'graded');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.submission_status as enum ('draft', 'submitted', 'graded', 'returned');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.consent_status as enum ('pending', 'verified', 'not_required');
exception when duplicate_object then null; end $$;

-- Shared updated_at trigger function
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. schools
create table if not exists public.schools (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text not null unique,
  address text,
  city text,
  state text,
  contact_email text,
  principal_name text,
  data_retention_days integer not null default 1095 check (data_retention_days >= 30),
  require_guardian_consent boolean not null default true,
  is_demo boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. classes
create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  grade_number integer not null check (grade_number between 6 and 12),
  name text not null,
  grade_band public.grade_band not null,
  academic_year text not null default '2026-2027',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (school_id, grade_number, academic_year)
);

-- 3. sections
create table if not exists public.sections (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  class_id uuid not null references public.classes(id) on delete cascade,
  name text not null,
  teacher_id uuid, -- FK added after profiles table exists
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (class_id, name)
);

-- 4. profiles (linked 1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  school_id uuid not null references public.schools(id) on delete cascade,
  role public.user_role not null default 'student',
  full_name text not null,
  email text not null unique,
  admission_or_staff_id text not null,
  class_id uuid references public.classes(id) on delete set null,
  section_id uuid references public.sections(id) on delete set null,
  grade_band public.grade_band,
  accommodation_extra_minutes integer not null default 0 check (accommodation_extra_minutes >= 0 and accommodation_extra_minutes <= 180),
  guardian_consent_status public.consent_status not null default 'pending',
  guardian_contact_masked text,
  guardian_consent_at timestamptz,
  preferred_theme text not null default 'system' check (preferred_theme in ('light', 'dark', 'system')),
  is_active boolean not null default true,
  deletion_requested_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (school_id, admission_or_staff_id)
);

alter table public.sections
  drop constraint if exists sections_teacher_id_fkey;
alter table public.sections
  add constraint sections_teacher_id_fkey
  foreign key (teacher_id) references public.profiles(id) on delete set null;

-- 5. courses
create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  code text not null,
  title text not null,
  subtitle text,
  description text not null,
  passing_percentage numeric(5,2) not null default 60.00 check (passing_percentage between 0 and 100),
  certificate_min_completion numeric(5,2) not null default 80.00 check (certificate_min_completion between 0 and 100),
  is_published boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (school_id, code)
);

-- 6. enrollments
create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  section_id uuid references public.sections(id) on delete set null,
  status text not null default 'active' check (status in ('active', 'completed', 'archived')),
  enrolled_at timestamptz not null default now(),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (course_id, student_id)
);

-- 7. modules (15 CDS modules, editable by admin)
create table if not exists public.modules (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  order_index integer not null check (order_index >= 1),
  title text not null,
  summary text not null,
  learning_objectives jsonb not null default '[]'::jsonb,
  real_life_examples jsonb not null default '{}'::jsonb, -- keyed by '6-8', '9-10', '11-12'
  practical_activities jsonb not null default '{}'::jsonb,
  study_notes jsonb not null default '{}'::jsonb,
  practice_questions jsonb not null default '[]'::jsonb,
  estimated_minutes integer not null default 45 check (estimated_minutes > 0),
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (course_id, order_index)
);

-- 8. lessons
create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  module_id uuid not null references public.modules(id) on delete cascade,
  order_index integer not null check (order_index >= 1),
  title text not null,
  content_6_8 text not null,
  content_9_10 text not null,
  content_11_12 text not null,
  video_url text,
  attachment_url text,
  attachment_name text,
  duration_minutes integer not null default 15 check (duration_minutes > 0),
  is_published boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (module_id, order_index)
);

-- 9. lesson_progress
create table if not exists public.lesson_progress (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  module_id uuid not null references public.modules(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  is_completed boolean not null default false,
  time_spent_seconds integer not null default 0 check (time_spent_seconds >= 0),
  completed_at timestamptz,
  last_accessed_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, lesson_id)
);

-- 10. assessments
create table if not exists public.assessments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  module_id uuid references public.modules(id) on delete set null,
  title text not null,
  description text,
  target_grade_band public.grade_band, -- null means all bands
  duration_minutes integer not null default 20 check (duration_minutes > 0),
  max_attempts integer not null default 3 check (max_attempts >= 1 and max_attempts <= 20),
  passing_marks numeric(6,2) not null default 60.00,
  total_marks numeric(6,2) not null default 100.00,
  randomize_questions boolean not null default true,
  is_final_exam boolean not null default false,
  is_published boolean not null default true,
  available_from timestamptz,
  available_until timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 11. questions
create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  question_type public.question_type not null,
  prompt text not null,
  correct_answer_text text, -- for fill_blank / true_false / short_answer reference
  explanation text,
  marks numeric(5,2) not null default 1.00 check (marks > 0),
  order_index integer not null default 1,
  is_in_bank boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 12. question_options
create table if not exists public.question_options (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  option_text text not null,
  is_correct boolean not null default false,
  order_index integer not null default 1,
  created_at timestamptz not null default now()
);

-- 13. assessment_attempts
create table if not exists public.assessment_attempts (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  assessment_id uuid not null references public.assessments(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  attempt_number integer not null default 1 check (attempt_number >= 1),
  question_order jsonb not null default '[]'::jsonb,
  status public.attempt_status not null default 'in_progress',
  started_at timestamptz not null default now(),
  expires_at timestamptz not null,
  submitted_at timestamptz,
  objective_score numeric(6,2) not null default 0,
  descriptive_score numeric(6,2) not null default 0,
  total_score numeric(6,2) not null default 0,
  max_score numeric(6,2) not null default 0,
  percentage numeric(5,2) not null default 0,
  passed boolean not null default false,
  teacher_feedback text,
  graded_by uuid references public.profiles(id) on delete set null,
  graded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (assessment_id, student_id, attempt_number)
);

-- 14. student_answers
create table if not exists public.student_answers (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  attempt_id uuid not null references public.assessment_attempts(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  selected_option_id uuid references public.question_options(id) on delete set null,
  answer_text text,
  is_correct boolean,
  marks_awarded numeric(5,2) not null default 0,
  teacher_comment text,
  saved_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (attempt_id, question_id)
);

-- 15. assignments
create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  module_id uuid references public.modules(id) on delete set null,
  title text not null,
  instructions text not null,
  rubric text,
  target_grade_band public.grade_band,
  max_marks numeric(5,2) not null default 20.00 check (max_marks > 0),
  due_date timestamptz,
  is_published boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 16. submissions
create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  submission_text text,
  attachment_url text,
  attachment_name text,
  status public.submission_status not null default 'submitted',
  submitted_at timestamptz not null default now(),
  score numeric(5,2),
  teacher_feedback text,
  graded_by uuid references public.profiles(id) on delete set null,
  graded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (assignment_id, student_id)
);

-- 17. grades (unified gradebook ledger)
create table if not exists public.grades (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  module_id uuid references public.modules(id) on delete set null,
  source_type text not null check (source_type in ('assessment', 'assignment')),
  source_id uuid not null,
  title text not null,
  score numeric(6,2) not null,
  max_score numeric(6,2) not null,
  percentage numeric(5,2) not null,
  feedback text,
  graded_by uuid references public.profiles(id) on delete set null,
  graded_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, source_type, source_id)
);

-- 18. announcements
create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  title text not null,
  body text not null,
  audience_role public.user_role, -- null means all roles in school
  section_id uuid references public.sections(id) on delete set null,
  is_pinned boolean not null default false,
  published_by uuid references public.profiles(id) on delete set null,
  published_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 19. certificates
create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  certificate_code text not null unique,
  student_name_snapshot text not null,
  school_name_snapshot text not null,
  course_title_snapshot text not null,
  completion_percentage numeric(5,2) not null,
  issued_at timestamptz not null default now(),
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (student_id, course_id)
);

-- 20. achievements (milestone definitions + student unlocks)
create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  school_id uuid references public.schools(id) on delete cascade, -- null = global milestone template
  code text not null,
  title text not null,
  description text not null,
  badge_icon text not null default 'award',
  milestone_type text not null check (milestone_type in ('module_count', 'assessment_pass', 'assignment_count', 'course_complete')),
  threshold integer not null default 1,
  created_at timestamptz not null default now(),
  unique (school_id, code)
);

create table if not exists public.student_achievements (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  achievement_id uuid not null references public.achievements(id) on delete cascade,
  unlocked_at timestamptz not null default now(),
  unique (student_id, achievement_id)
);

-- 21. audit_logs
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  school_id uuid references public.schools(id) on delete set null,
  actor_id uuid references public.profiles(id) on delete set null,
  actor_role public.user_role,
  action text not null,
  entity_type text not null,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  ip_address text,
  created_at timestamptz not null default now()
);

-- Indexes for performance and multi-tenant isolation
create index if not exists idx_profiles_school_role on public.profiles(school_id, role);
create index if not exists idx_profiles_section on public.profiles(section_id);
create index if not exists idx_classes_school on public.classes(school_id);
create index if not exists idx_sections_school_teacher on public.sections(school_id, teacher_id);
create index if not exists idx_enrollments_student on public.enrollments(student_id);
create index if not exists idx_modules_course_order on public.modules(course_id, order_index);
create index if not exists idx_lessons_module_order on public.lessons(module_id, order_index);
create index if not exists idx_lesson_progress_student on public.lesson_progress(student_id, module_id);
create index if not exists idx_assessments_course_module on public.assessments(course_id, module_id);
create index if not exists idx_questions_assessment on public.questions(assessment_id);
create index if not exists idx_question_options_question on public.question_options(question_id);
create index if not exists idx_attempts_student_assessment on public.assessment_attempts(student_id, assessment_id);
create index if not exists idx_student_answers_attempt on public.student_answers(attempt_id);
create index if not exists idx_assignments_course_module on public.assignments(course_id, module_id);
create index if not exists idx_submissions_assignment_student on public.submissions(assignment_id, student_id);
create index if not exists idx_grades_student on public.grades(student_id, graded_at desc);
create index if not exists idx_announcements_school_published on public.announcements(school_id, published_at desc);
create index if not exists idx_certificates_code on public.certificates(certificate_code);
create index if not exists idx_audit_logs_school_created on public.audit_logs(school_id, created_at desc);

-- Updated_at triggers
do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'schools', 'classes', 'sections', 'profiles', 'courses', 'enrollments',
    'modules', 'lessons', 'lesson_progress', 'assessments', 'questions',
    'assessment_attempts', 'student_answers', 'assignments', 'submissions',
    'grades', 'announcements', 'certificates'
  ] loop
    execute format('drop trigger if exists trg_%I_updated_at on public.%I', tbl, tbl);
    execute format('create trigger trg_%I_updated_at before update on public.%I for each row execute function public.set_updated_at()', tbl, tbl);
  end loop;
end $$;
-- ============================================================================
-- SkillBridge LMS - Row Level Security (RLS) & Privacy Isolation Policies
-- Migration: 0002_rls_policies.sql
-- ============================================================================

-- Helper functions using SECURITY DEFINER to avoid recursive RLS lookups
create or replace function public.current_user_school_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select school_id from public.profiles where id = auth.uid() limit 1;
$$;

create or replace function public.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid() limit 1;
$$;

create or replace function public.is_teacher_of_student(target_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles p
    join public.sections s on s.id = p.section_id
    where p.id = target_student_id
      and p.school_id = public.current_user_school_id()
      and s.teacher_id = auth.uid()
  );
$$;

-- Enable RLS on every table
alter table public.schools enable row level security;
alter table public.classes enable row level security;
alter table public.sections enable row level security;
alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.enrollments enable row level security;
alter table public.modules enable row level security;
alter table public.lessons enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.assessments enable row level security;
alter table public.questions enable row level security;
alter table public.question_options enable row level security;
alter table public.assessment_attempts enable row level security;
alter table public.student_answers enable row level security;
alter table public.assignments enable row level security;
alter table public.submissions enable row level security;
alter table public.grades enable row level security;
alter table public.announcements enable row level security;
alter table public.certificates enable row level security;
alter table public.achievements enable row level security;
alter table public.student_achievements enable row level security;
alter table public.audit_logs enable row level security;

-- 1. schools
create policy "Users can view their own school"
  on public.schools for select
  using (id = public.current_user_school_id());

create policy "Admins can update their own school"
  on public.schools for update
  using (id = public.current_user_school_id() and public.current_user_role() = 'admin');

-- 2. classes & sections (school isolated)
create policy "School members view classes"
  on public.classes for select
  using (school_id = public.current_user_school_id());

create policy "Admins manage classes"
  on public.classes for all
  using (school_id = public.current_user_school_id() and public.current_user_role() = 'admin')
  with check (school_id = public.current_user_school_id() and public.current_user_role() = 'admin');

create policy "School members view sections"
  on public.sections for select
  using (school_id = public.current_user_school_id());

create policy "Admins manage sections"
  on public.sections for all
  using (school_id = public.current_user_school_id() and public.current_user_role() = 'admin')
  with check (school_id = public.current_user_school_id() and public.current_user_role() = 'admin');

-- 3. profiles (No public student profiles! Strict school + role boundaries)
create policy "Users view own profile"
  on public.profiles for select
  using (id = auth.uid());

create policy "Admins view all profiles in own school"
  on public.profiles for select
  using (school_id = public.current_user_school_id() and public.current_user_role() = 'admin');

create policy "Teachers view assigned students and colleagues in own school"
  on public.profiles for select
  using (
    school_id = public.current_user_school_id()
    and public.current_user_role() = 'teacher'
    and (
      role in ('teacher', 'admin')
      or public.is_teacher_of_student(id)
    )
  );

create policy "Users update own safe preferences"
  on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid() and school_id = public.current_user_school_id());

create policy "Admins manage profiles in own school"
  on public.profiles for all
  using (school_id = public.current_user_school_id() and public.current_user_role() = 'admin')
  with check (school_id = public.current_user_school_id() and public.current_user_role() = 'admin');

-- 4. courses, modules, lessons (school isolated; teachers & admins can author)
create policy "School members view published courses"
  on public.courses for select
  using (
    school_id = public.current_user_school_id()
    and (is_published = true or public.current_user_role() in ('teacher', 'admin'))
  );

create policy "Admins manage courses"
  on public.courses for all
  using (school_id = public.current_user_school_id() and public.current_user_role() = 'admin')
  with check (school_id = public.current_user_school_id() and public.current_user_role() = 'admin');

create policy "School members view published modules"
  on public.modules for select
  using (
    school_id = public.current_user_school_id()
    and (is_published = true or public.current_user_role() in ('teacher', 'admin'))
  );

create policy "Admins and teachers manage modules"
  on public.modules for all
  using (school_id = public.current_user_school_id() and public.current_user_role() in ('admin', 'teacher'))
  with check (school_id = public.current_user_school_id() and public.current_user_role() in ('admin', 'teacher'));

create policy "School members view published lessons"
  on public.lessons for select
  using (
    school_id = public.current_user_school_id()
    and (is_published = true or public.current_user_role() in ('teacher', 'admin'))
  );

create policy "Teachers and admins manage lessons"
  on public.lessons for all
  using (school_id = public.current_user_school_id() and public.current_user_role() in ('admin', 'teacher'))
  with check (school_id = public.current_user_school_id() and public.current_user_role() in ('admin', 'teacher'));

-- 5. enrollments & lesson_progress
create policy "Students view own enrollments"
  on public.enrollments for select
  using (student_id = auth.uid() and school_id = public.current_user_school_id());

create policy "Teachers and admins view school enrollments"
  on public.enrollments for select
  using (school_id = public.current_user_school_id() and public.current_user_role() in ('teacher', 'admin'));

create policy "Admins manage enrollments"
  on public.enrollments for all
  using (school_id = public.current_user_school_id() and public.current_user_role() = 'admin')
  with check (school_id = public.current_user_school_id() and public.current_user_role() = 'admin');

create policy "Students manage own lesson progress"
  on public.lesson_progress for all
  using (student_id = auth.uid() and school_id = public.current_user_school_id())
  with check (student_id = auth.uid() and school_id = public.current_user_school_id());

create policy "Teachers and admins view school lesson progress"
  on public.lesson_progress for select
  using (school_id = public.current_user_school_id() and public.current_user_role() in ('teacher', 'admin'));

-- 6. assessments, questions, question_options
-- CRITICAL SECURITY: Students cannot query question_options.is_correct or questions.correct_answer_text directly via anon client.
-- Student assessment fetching goes through server-side Next.js API routes that strip answer keys until submission.
create policy "School members view published assessments"
  on public.assessments for select
  using (
    school_id = public.current_user_school_id()
    and (is_published = true or public.current_user_role() in ('teacher', 'admin'))
  );

create policy "Teachers and admins manage assessments"
  on public.assessments for all
  using (school_id = public.current_user_school_id() and public.current_user_role() in ('teacher', 'admin'))
  with check (school_id = public.current_user_school_id() and public.current_user_role() in ('teacher', 'admin'));

create policy "Teachers and admins access full questions"
  on public.questions for all
  using (school_id = public.current_user_school_id() and public.current_user_role() in ('teacher', 'admin'))
  with check (school_id = public.current_user_school_id() and public.current_user_role() in ('teacher', 'admin'));

create policy "Teachers and admins access full question options"
  on public.question_options for all
  using (school_id = public.current_user_school_id() and public.current_user_role() in ('teacher', 'admin'))
  with check (school_id = public.current_user_school_id() and public.current_user_role() in ('teacher', 'admin'));

-- 7. assessment_attempts & student_answers
create policy "Students view own attempts"
  on public.assessment_attempts for select
  using (student_id = auth.uid() and school_id = public.current_user_school_id());

create policy "Students create own attempts"
  on public.assessment_attempts for insert
  with check (student_id = auth.uid() and school_id = public.current_user_school_id());

create policy "Teachers and admins manage school attempts"
  on public.assessment_attempts for all
  using (school_id = public.current_user_school_id() and public.current_user_role() in ('teacher', 'admin'))
  with check (school_id = public.current_user_school_id() and public.current_user_role() in ('teacher', 'admin'));

create policy "Students manage own answers while in progress"
  on public.student_answers for all
  using (
    school_id = public.current_user_school_id()
    and exists (
      select 1 from public.assessment_attempts a
      where a.id = attempt_id and a.student_id = auth.uid()
    )
  )
  with check (
    school_id = public.current_user_school_id()
    and exists (
      select 1 from public.assessment_attempts a
      where a.id = attempt_id and a.student_id = auth.uid() and a.status = 'in_progress'
    )
  );

create policy "Teachers and admins grade student answers"
  on public.student_answers for all
  using (school_id = public.current_user_school_id() and public.current_user_role() in ('teacher', 'admin'))
  with check (school_id = public.current_user_school_id() and public.current_user_role() in ('teacher', 'admin'));

-- 8. assignments & submissions
create policy "School members view published assignments"
  on public.assignments for select
  using (
    school_id = public.current_user_school_id()
    and (is_published = true or public.current_user_role() in ('teacher', 'admin'))
  );

create policy "Teachers and admins manage assignments"
  on public.assignments for all
  using (school_id = public.current_user_school_id() and public.current_user_role() in ('teacher', 'admin'))
  with check (school_id = public.current_user_school_id() and public.current_user_role() in ('teacher', 'admin'));

create policy "Students manage own submissions"
  on public.submissions for all
  using (student_id = auth.uid() and school_id = public.current_user_school_id())
  with check (student_id = auth.uid() and school_id = public.current_user_school_id());

create policy "Teachers and admins evaluate school submissions"
  on public.submissions for all
  using (school_id = public.current_user_school_id() and public.current_user_role() in ('teacher', 'admin'))
  with check (school_id = public.current_user_school_id() and public.current_user_role() in ('teacher', 'admin'));

-- 9. grades, announcements, certificates, achievements, audit_logs
create policy "Students view own grades"
  on public.grades for select
  using (student_id = auth.uid() and school_id = public.current_user_school_id());

create policy "Teachers and admins manage school grades"
  on public.grades for all
  using (school_id = public.current_user_school_id() and public.current_user_role() in ('teacher', 'admin'))
  with check (school_id = public.current_user_school_id() and public.current_user_role() in ('teacher', 'admin'));

create policy "School members view relevant announcements"
  on public.announcements for select
  using (
    school_id = public.current_user_school_id()
    and (audience_role is null or audience_role = public.current_user_role() or public.current_user_role() = 'admin')
  );

create policy "Teachers and admins manage announcements"
  on public.announcements for all
  using (school_id = public.current_user_school_id() and public.current_user_role() in ('teacher', 'admin'))
  with check (school_id = public.current_user_school_id() and public.current_user_role() in ('teacher', 'admin'));

create policy "Students view own certificates"
  on public.certificates for select
  using (student_id = auth.uid() and school_id = public.current_user_school_id());

create policy "Admins and teachers view school certificates"
  on public.certificates for select
  using (school_id = public.current_user_school_id() and public.current_user_role() in ('teacher', 'admin'));

create policy "Admins manage certificates"
  on public.certificates for all
  using (school_id = public.current_user_school_id() and public.current_user_role() = 'admin')
  with check (school_id = public.current_user_school_id() and public.current_user_role() = 'admin');

create policy "Authenticated users view achievement definitions"
  on public.achievements for select
  using (school_id is null or school_id = public.current_user_school_id());

create policy "Students view own unlocked achievements"
  on public.student_achievements for select
  using (student_id = auth.uid() and school_id = public.current_user_school_id());

create policy "Teachers and admins view student achievements"
  on public.student_achievements for select
  using (school_id = public.current_user_school_id() and public.current_user_role() in ('teacher', 'admin'));

create policy "Admins view school audit logs"
  on public.audit_logs for select
  using (school_id = public.current_user_school_id() and public.current_user_role() = 'admin');

-- Public minimal certificate verification RPC (exposes ONLY minimum required fields)
create or replace function public.verify_certificate(cert_code text)
returns table (
  certificate_code text,
  student_name text,
  school_name text,
  course_title text,
  issued_at timestamptz,
  is_valid boolean
)
language sql
stable
security definer
set search_path = public
as $$
  select
    c.certificate_code,
    c.student_name_snapshot as student_name,
    c.school_name_snapshot as school_name,
    c.course_title_snapshot as course_title,
    c.issued_at,
    (c.revoked_at is null) as is_valid
  from public.certificates c
  where c.certificate_code = cert_code
  limit 1;
$$;
-- ============================================================================
-- SkillBridge LMS - Supabase Storage Buckets & Policies
-- Migration: 0003_storage_and_triggers.sql
-- ============================================================================

-- Create private buckets for authorized study materials, student submissions, and generated certificates
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'study-materials',
    'study-materials',
    false,
    15728640, -- 15 MB
    array['application/pdf', 'image/png', 'image/jpeg', 'text/plain', 'application/vnd.openxmlformats-officedocument.presentationml.presentation', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
  ),
  (
    'assignment-submissions',
    'assignment-submissions',
    false,
    10485760, -- 10 MB
    array['application/pdf', 'image/png', 'image/jpeg', 'text/plain', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
  ),
  (
    'certificates',
    'certificates',
    false,
    5242880, -- 5 MB
    array['application/pdf']
  )
on conflict (id) do nothing;

-- Storage paths follow: <school_id>/<user_or_entity_id>/<filename>
-- Study Materials: school members can read; teachers/admins of that school can upload/delete
create policy "School members read study materials"
  on storage.objects for select
  using (
    bucket_id = 'study-materials'
    and (storage.foldername(name))[1] = public.current_user_school_id()::text
  );

create policy "Teachers and admins upload study materials"
  on storage.objects for insert
  with check (
    bucket_id = 'study-materials'
    and (storage.foldername(name))[1] = public.current_user_school_id()::text
    and public.current_user_role() in ('teacher', 'admin')
  );

create policy "Teachers and admins delete study materials"
  on storage.objects for delete
  using (
    bucket_id = 'study-materials'
    and (storage.foldername(name))[1] = public.current_user_school_id()::text
    and public.current_user_role() in ('teacher', 'admin')
  );

-- Assignment Submissions: students upload/read their own folder; teachers/admins of the same school can read
create policy "Students upload own assignment submissions"
  on storage.objects for insert
  with check (
    bucket_id = 'assignment-submissions'
    and (storage.foldername(name))[1] = public.current_user_school_id()::text
    and (storage.foldername(name))[2] = auth.uid()::text
  );

create policy "Students and school educators read assignment submissions"
  on storage.objects for select
  using (
    bucket_id = 'assignment-submissions'
    and (storage.foldername(name))[1] = public.current_user_school_id()::text
    and (
      (storage.foldername(name))[2] = auth.uid()::text
      or public.current_user_role() in ('teacher', 'admin')
    )
  );

-- Certificates: students read own; admins manage
create policy "Students and admins read certificates"
  on storage.objects for select
  using (
    bucket_id = 'certificates'
    and (storage.foldername(name))[1] = public.current_user_school_id()::text
    and (
      (storage.foldername(name))[2] = auth.uid()::text
      or public.current_user_role() in ('teacher', 'admin')
    )
  );
