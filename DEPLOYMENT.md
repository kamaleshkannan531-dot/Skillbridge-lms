# Deployment Guide — GitHub, Supabase & Vercel

Follow these steps to deploy **SkillBridge LMS** using free-tier services on **GitHub**, **Supabase**, and **Vercel**.

---

## Step 1: Push Source Code to GitHub

1. Initialize Git inside `skillbridge-lms` (if not already initialized):
   ```bash
   git init
   git add .
   git commit -m "feat: initial SkillBridge LMS implementation"
   ```
2. Create a **new private repository** on GitHub (e.g., `skillbridge-lms`).
3. Link and push:
   ```bash
   git remote add origin https://github.com/<your-username>/skillbridge-lms.git
   git branch -M main
   git push -u origin main
   ```

---

## Step 2: Configure Supabase (PostgreSQL, Auth, RLS & Storage)

1. Create a free project at [https://supabase.com](https://supabase.com).
2. Open **SQL Editor** in your Supabase Dashboard and either execute [supabase/full_setup.sql](./supabase/full_setup.sql) in a single run, or run the three migration files individually in order:
   - `supabase/migrations/0001_initial_schema.sql` (22 tables, indexes, triggers)
   - `supabase/migrations/0002_rls_policies.sql` (Row Level Security & `verify_certificate` RPC)
   - `supabase/migrations/0003_storage_and_triggers.sql` (private buckets: `study-materials`, `assignment-submissions`, `certificates`)
3. Go to **Authentication → Providers → Email** and verify Email/Password sign-in is enabled. Set Site URL under **Authentication → URL Configuration** to your Vercel domain (e.g., `https://skillbridge-lms.vercel.app`).
4. Copy your credentials from **Project Settings → API**:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `SUPABASE_SERVICE_ROLE_KEY` (keep strictly server-only!)
5. Optionally run the seed script once against your staging/demo Supabase database:
   ```bash
   NEXT_PUBLIC_SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... npm run seed
   ```

---

## Step 3: Deploy to Vercel

1. Log in to [https://vercel.com](https://vercel.com) and click **Add New → Project**.
2. Import your `skillbridge-lms` GitHub repository.
3. Configure **Environment Variables** in Vercel:
   - `NEXT_PUBLIC_APP_NAME` = `SkillBridge LMS`
   - `NEXT_PUBLIC_APP_URL` = `https://your-vercel-domain.vercel.app`
   - `NEXT_PUBLIC_SUPABASE_URL` = *(from Supabase)*
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = *(from Supabase)*
   - `SUPABASE_SERVICE_ROLE_KEY` = *(from Supabase — Encrypted Server Env)*
   - `SKILLBRIDGE_SESSION_SECRET` = *(generate with `openssl rand -hex 32`)*
   - `SKILLBRIDGE_DEMO_MODE` = `false` *(keep `false` in production)*
   - `NEXT_PUBLIC_ENABLE_DEMO_LOGIN` = `false` *(keep `false` in production)*
4. Click **Deploy**. Vercel runs `npm run build` and publishes your Next.js application globally.

---

## Production Security Checklist Before Live School Onboarding

- [ ] Confirm `SKILLBRIDGE_DEMO_MODE="false"` and `NEXT_PUBLIC_ENABLE_DEMO_LOGIN="false"` in production.
- [ ] Confirm `SUPABASE_SERVICE_ROLE_KEY` is never prefixed with `NEXT_PUBLIC_`.
- [ ] Rotate all demo passwords before onboarding real students.
- [ ] Review institutional privacy notice (`/privacy`) and guardian consent policies with school leadership to ensure compliance with applicable Indian student data protection laws.
