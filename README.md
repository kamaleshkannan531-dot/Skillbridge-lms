# SkillBridge LMS

**Building Skills. Shaping Futures.**

SkillBridge LMS is a production-ready, privacy-first Learning Management System built exclusively for **Career Development Skills (CDS)** for **Class 6 to Class 12** school students.

---

## Core Capabilities

- **15-Module Career Development Skills Curriculum**: Self-Introduction, Communication Skills, Public Speaking, Picture Perception, Cognitive Thinking, Group Discussion, Debate Skills, Leadership and Teamwork, Time Management, Logical Reasoning and Aptitude, Digital Literacy and AI Awareness, Career Guidance and Goal Setting, Presentation Skills, Interview Skills, and Final Assessment.
- **Age-Differentiated Content**: Tailored lessons, real-life examples, practical activities, and study notes for **Classes 6–8**, **Classes 9–10**, and **Classes 11–12**, editable by school administrators directly in the UI without modifying source code.
- **Three Role-Based Portals**:
  - **Student**: Collapsible LMS sidebar, real-time progress dashboard, Recharts weekly learning activity chart, downloadable study notes, timed assessments, assignment submissions, grades, personal milestones (non-ranking), and QR-verified PDF certificates.
  - **Teacher**: Assigned class monitoring, lesson & study material authoring, quiz & assignment creation, evaluation queue for assignment submissions and descriptive quiz responses, individual feedback, and CSV report export.
  - **Administrator**: School analytics, individual & CSV bulk student provisioning, accommodation extra-time settings, guardian consent verification, curriculum management, announcements, privacy/retention governance, and audit logs.
- **Server-Validated Assessment Engine**: Supports MCQ, True/False, Fill-in-the-Blank, Short Answer, and Descriptive questions with randomized question order, auto-save, attempt limits, accommodation extra minutes, objective auto-grading, and strict answer-key stripping prior to submission.
- **QR-Verified PDF Certificates**: Generated with `pdf-lib` and `qrcode`, paired with a minimal-disclosure `/verify/[certificateId]` verification page.

---

## Tech Stack

- **Frontend**: Next.js (App Router), React, TypeScript
- **Styling**: Tailwind CSS & custom shadcn/ui primitives (Light & Dark mode)
- **Backend**: Next.js Server-Side API Routes & Middleware
- **Database, Auth & Storage**: Supabase PostgreSQL (with Row Level Security), Supabase Auth, Supabase Storage
- **Charts & Icons**: Recharts, Lucide React
- **PDF & QR**: `pdf-lib`, `qrcode`
- **Testing**: Vitest (`tests/`), TypeScript (`tsc --noEmit`), ESLint (`next lint`)

---

## Local Development Setup

### 1. Prerequisites
- Node.js 20+ (or 22 LTS)
- npm 10+

### 2. Install & Configure
```bash
npm install
cp .env.example .env.local
```

### 3. Run Locally (Demo Sandbox Mode)
By default, `.env.example` sets `SKILLBRIDGE_DEMO_MODE="true"` so you can evaluate the entire LMS locally without external credentials.

Initialize or reset the local demo database:
```bash
npm run seed
```
Start the development server:
```bash
npm run dev
```
Open `http://localhost:3000`.

### 4. Demo Login Accounts (Horizon Valley Public School — Fictional Demo Only)
> **Security Note:** Never enable `SKILLBRIDGE_DEMO_MODE="true"` or `NEXT_PUBLIC_ENABLE_DEMO_LOGIN="true"` in a public production deployment.

| Role | Email | Password | Notes |
| --- | --- | --- | --- |
| **Student (Class 9A)** | `aarav.menon@skillbridge.demo` | `DemoPass@2026` | Active progress & grades |
| **Student (Class 7A, +10m accommodation)** | `kabir.verma@skillbridge.demo` | `DemoPass@2026` | Accommodation timer demo |
| **Student (Class 12A, Certified)** | `aditya.deshmukh@skillbridge.demo` | `DemoPass@2026` | Includes issued PDF certificate |
| **Teacher** | `teacher1@skillbridge.demo` | `DemoPass@2026` | Pending evaluation queue items |
| **Administrator** | `admin@skillbridge.demo` | `DemoPass@2026` | Full school governance console |

---

## Verification & Quality Checks

```bash
npm run typecheck   # TypeScript strict validation
npm run lint        # ESLint checks
npm test            # Unit, security, RBAC, PDF & seed tests
npm run build       # Production Next.js build
```

---

## Connecting Supabase & Deploying to Vercel

See [DEPLOYMENT.md](./DEPLOYMENT.md) for step-by-step instructions covering GitHub, Supabase migrations/RLS/Storage, and Vercel environment variables.
