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
