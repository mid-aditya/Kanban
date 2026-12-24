-- Skema PostgreSQL + Row Level Security (RLS) untuk migrasi ke Supabase Free Tier
-- atau server PostgreSQL kantor (18-20 karyawan).
-- Selaras 1:1 dengan skema SQLite lokal pada src/db/sqlite.rs.

CREATE TYPE app_role AS ENUM ('boss', 'management', 'hrd', 'pm_support', 'programmer');
CREATE TYPE task_priority AS ENUM ('none', 'low', 'medium', 'high', 'urgent');
CREATE TYPE work_mode AS ENUM ('wfo', 'wfh', 'client');
CREATE TYPE leave_type AS ENUM ('cuti', 'wfh', 'sakit');
CREATE TYPE approval_status AS ENUM ('pending', 'approved', 'rejected', 'paid');
CREATE TYPE reimburse_category AS ENUM ('transport', 'meals', 'equipment', 'software', 'client_meeting', 'other');

CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_uid UUID UNIQUE,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  role app_role NOT NULL DEFAULT 'programmer',
  annual_leave_quota INTEGER NOT NULL DEFAULT 12 CHECK (annual_leave_quota BETWEEN 0 AND 30),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  -- Penanggung jawab project dapat dijabat oleh Bos, Manajemen, atau PM/Support
  pic_user_id UUID NOT NULL REFERENCES public.users(id),
  accent_hex VARCHAR(16) NOT NULL DEFAULT '#2C3E35',
  is_archived BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.project_members (
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  PRIMARY KEY (project_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.task_lists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  position INTEGER NOT NULL,
  wip_limit INTEGER CHECK (wip_limit IS NULL OR (wip_limit >= 1 AND wip_limit <= 100))
);

CREATE TABLE IF NOT EXISTS public.task_cards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  list_id UUID NOT NULL REFERENCES public.task_lists(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  priority task_priority NOT NULL DEFAULT 'none',
  assignee_id UUID REFERENCES public.users(id) ON DELETE SET NULL,
  due_date DATE,
  is_completed BOOLEAN NOT NULL DEFAULT false,
  completed_at TIMESTAMPTZ,
  label TEXT NOT NULL DEFAULT '',
  -- Lampiran disimpan di Google Drive, database cukup menyimpan tautan/ID file
  attachment_url TEXT NOT NULL DEFAULT '',
  position INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.checklist_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  card_id UUID NOT NULL REFERENCES public.task_cards(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  is_done BOOLEAN NOT NULL DEFAULT false
);

CREATE TABLE IF NOT EXISTS public.card_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  card_id UUID NOT NULL REFERENCES public.task_cards(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.attendance_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  work_mode work_mode NOT NULL DEFAULT 'wfo',
  check_in TIME NOT NULL,
  check_out TIME,
  note TEXT NOT NULL DEFAULT '',
  UNIQUE (user_id, date)
);

CREATE TABLE IF NOT EXISTS public.leave_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  leave_type leave_type NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL CHECK (end_date >= start_date),
  working_days INTEGER NOT NULL CHECK (working_days > 0),
  reason TEXT NOT NULL,
  status approval_status NOT NULL DEFAULT 'pending',
  decided_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  decision_note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.reimburse_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  category reimburse_category NOT NULL,
  amount_idr BIGINT NOT NULL CHECK (amount_idr > 0),
  expense_date DATE NOT NULL,
  description TEXT NOT NULL,
  receipt_url TEXT NOT NULL DEFAULT '',
  status approval_status NOT NULL DEFAULT 'pending',
  decided_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Helper fungsi RLS untuk mengambil user aktif dari auth.uid()
CREATE OR REPLACE FUNCTION public.current_app_user_id()
RETURNS UUID LANGUAGE SQL STABLE AS $$
  SELECT id FROM public.users WHERE auth_uid = auth.uid() LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.current_app_role()
RETURNS app_role LANGUAGE SQL STABLE AS $$
  SELECT role FROM public.users WHERE auth_uid = auth.uid() LIMIT 1;
$$;

-- Aktifkan RLS pada semua tabel
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_lists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.task_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leave_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reimburse_requests ENABLE ROW LEVEL SECURITY;

-- Kebijakan contoh inti (Bos & Manajemen setara Bos; HRD baca rekap; PIC project dapat menyetujui cuti)
CREATE POLICY users_read_all ON public.users FOR SELECT USING (auth.uid() IS NOT NULL);

CREATE POLICY projects_read ON public.projects FOR SELECT USING (
  public.current_app_role() IN ('boss', 'management', 'hrd')
  OR pic_user_id = public.current_app_user_id()
  OR EXISTS (
    SELECT 1 FROM public.project_members pm
    WHERE pm.project_id = projects.id AND pm.user_id = public.current_app_user_id()
  )
);

CREATE POLICY leave_read ON public.leave_requests FOR SELECT USING (
  user_id = public.current_app_user_id()
  OR public.current_app_role() IN ('boss', 'management', 'hrd')
  OR EXISTS (
    SELECT 1 FROM public.projects p
    WHERE p.pic_user_id = public.current_app_user_id()
      AND (
        p.id = leave_requests.project_id
        OR EXISTS (
          SELECT 1 FROM public.project_members pm
          WHERE pm.project_id = p.id AND pm.user_id = leave_requests.user_id
        )
      )
  )
);

CREATE POLICY leave_approve ON public.leave_requests FOR UPDATE USING (
  user_id <> public.current_app_user_id()
  AND (
    public.current_app_role() IN ('boss', 'management')
    OR EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.pic_user_id = public.current_app_user_id()
        AND (
          p.id = leave_requests.project_id
          OR EXISTS (
            SELECT 1 FROM public.project_members pm
            WHERE pm.project_id = p.id AND pm.user_id = leave_requests.user_id
          )
        )
    )
  )
);

-- Seed 16 karyawan awal perusahaan
INSERT INTO public.users (name, email, role, annual_leave_quota) VALUES
  ('Restu', 'restu@company.local', 'boss', 12),
  ('Rizal', 'rizal@company.local', 'management', 12),
  ('Chandra', 'chandra@company.local', 'management', 12),
  ('Yoan', 'yoan@company.local', 'management', 12),
  ('Dini', 'dini@company.local', 'hrd', 12),
  ('Faizal', 'faizal@company.local', 'pm_support', 12),
  ('Qiqi', 'qiqi@company.local', 'pm_support', 12),
  ('Wanda', 'wanda@company.local', 'pm_support', 12),
  ('Galih', 'galih@company.local', 'programmer', 12),
  ('Fatur', 'fatur@company.local', 'programmer', 12),
  ('Raihan', 'raihan@company.local', 'programmer', 12),
  ('Sandy', 'sandy@company.local', 'programmer', 12),
  ('Arya', 'arya@company.local', 'programmer', 12),
  ('Elang', 'elang@company.local', 'programmer', 12),
  ('Aji', 'aji@company.local', 'programmer', 12),
  ('Dadan', 'dadan@company.local', 'programmer', 12)
ON CONFLICT (email) DO NOTHING;
