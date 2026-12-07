-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. User Profiles (UK GDPR & County Segmentation)
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  county TEXT NOT NULL CHECK (county IN ('Hertfordshire', 'Buckinghamshire', 'Other')),
  primary_substance_focus TEXT DEFAULT 'Prefer not to say',
  recovery_start_date DATE,
  consent_anonymized_research BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Strict Role-Based Access Control (Separated from user-editable profile)
CREATE TABLE public.user_roles (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('service_user', 'health_professional')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Daily Recovery Check-Ins
CREATE TABLE public.recovery_checkins (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  mood_score INT NOT NULL CHECK (mood_score BETWEEN 1 AND 5),
  craving_level INT NOT NULL CHECK (craving_level BETWEEN 0 AND 10),
  sleep_quality INT NOT NULL CHECK (sleep_quality BETWEEN 1 AND 5),
  journal_note TEXT,
  ai_support_response TEXT,
  risk_flag BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Service & Appointment Tracking
CREATE TABLE public.service_appointments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  service_type TEXT NOT NULL,
  provider_name TEXT NOT NULL,
  appointment_date TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'attended', 'missed', 'rescheduled')),
  barrier_reason TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 5. Anonymized Regional Insights (Clinician & Policy Output)
CREATE TABLE public.aggregated_regional_insights (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  county TEXT NOT NULL,
  report_period TEXT NOT NULL,
  total_active_users INT NOT NULL,
  avg_craving_score NUMERIC(4,2),
  top_dropout_barriers JSONB,
  ai_policy_summary JSONB NOT NULL,
  generated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ==========================================
-- ROW-LEVEL SECURITY (RLS) POLICIES
-- ==========================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recovery_checkins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.aggregated_regional_insights ENABLE ROW LEVEL SECURITY;

-- Profiles: Users read/update only their own record
CREATE POLICY "Users manage own profile"
  ON public.profiles FOR ALL
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Roles: Users can read their own role; mutations handled via secure trigger/admin
CREATE POLICY "Users read own role"
  ON public.user_roles FOR SELECT
  USING (auth.uid() = user_id);

-- Check-ins: Service users manage only their own logs (Clinicians cannot read raw journals)
CREATE POLICY "Service users manage own checkins"
  ON public.recovery_checkins FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Appointments: Service users manage only their own appointments
CREATE POLICY "Service users manage own appointments"
  ON public.service_appointments FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Regional Insights: Readable only by verified health professionals
CREATE POLICY "Health professionals read regional insights"
  ON public.aggregated_regional_insights FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = auth.uid() AND role = 'health_professional'
    )
  );
