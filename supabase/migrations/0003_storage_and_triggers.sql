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
