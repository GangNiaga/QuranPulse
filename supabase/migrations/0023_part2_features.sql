-- ============================================================
-- 0023_part2_features.sql — PART2 Cloud-Sync Feature Tables
-- Idempotent migration for:
--   1. srs_records      (SM-2 Sabaq-Sabqi-Manzil hafazan)
--   2. halaqah_circles  (30-Juz Khatam reading circles)
--   3. halaqah_claims   (Per-user Juz claims within a circle)
--   4. arwah_entries    (Tahlil / Rumah Arwah names & milestones)
--   5. qadha_logs       (Qadha puasa daily completion logs)
--   6. kuliah_notes     (Kuliah / tazkirah study notes)
--
-- Security:
--   - RLS enabled on every table
--   - Strict owner-only policies: auth.uid() = user_id
--   - Explicit grants (authenticated only; PUBLIC/anon revoked)
--   - Indexes on user_id (and foreign keys) for RLS query speed
-- ============================================================

BEGIN;

-- Ensure UUID helpers & updated_at trigger function exist even if applied standalone
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- ─── 1. SRS Records (SM-2 Spaced Repetition Hafazan) ──────
CREATE TABLE IF NOT EXISTS public.srs_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  card_key TEXT NOT NULL,
  surah_id INTEGER NOT NULL CHECK (surah_id BETWEEN 1 AND 114),
  ayah_start INTEGER NOT NULL CHECK (ayah_start >= 1),
  ayah_end INTEGER NOT NULL CHECK (ayah_end >= ayah_start),
  category TEXT NOT NULL DEFAULT 'sabaq' CHECK (category IN ('sabaq', 'sabqi', 'manzil')),
  repetitions INTEGER NOT NULL DEFAULT 0 CHECK (repetitions >= 0),
  interval_days INTEGER NOT NULL DEFAULT 1 CHECK (interval_days >= 1),
  ease_factor NUMERIC(4,2) NOT NULL DEFAULT 2.50 CHECK (ease_factor >= 1.30),
  last_quality SMALLINT CHECK (last_quality BETWEEN 0 AND 5),
  next_review_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  last_reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, card_key)
);

CREATE INDEX IF NOT EXISTS idx_srs_records_user_id
  ON public.srs_records (user_id);
CREATE INDEX IF NOT EXISTS idx_srs_records_next_review
  ON public.srs_records (user_id, next_review_at);

-- ─── 2. Halaqah Circles (30-Juz Khatam Groups) ───────────
CREATE TABLE IF NOT EXISTS public.halaqah_circles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 120),
  invite_code TEXT NOT NULL UNIQUE CHECK (char_length(btrim(invite_code)) BETWEEN 4 AND 32),
  target_date DATE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed', 'archived')),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_halaqah_circles_user_id
  ON public.halaqah_circles (user_id);

-- ─── 3. Halaqah Claims (Juz 1–30 Assignments) ─────────────
CREATE TABLE IF NOT EXISTS public.halaqah_claims (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  circle_id UUID NOT NULL REFERENCES public.halaqah_circles(id) ON DELETE CASCADE,
  juz_number SMALLINT NOT NULL CHECK (juz_number BETWEEN 1 AND 30),
  participant_name TEXT CHECK (participant_name IS NULL OR char_length(btrim(participant_name)) <= 100),
  status TEXT NOT NULL DEFAULT 'claimed' CHECK (status IN ('claimed', 'in_progress', 'completed')),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (circle_id, juz_number)
);

CREATE INDEX IF NOT EXISTS idx_halaqah_claims_user_id
  ON public.halaqah_claims (user_id);
CREATE INDEX IF NOT EXISTS idx_halaqah_claims_circle_id
  ON public.halaqah_claims (circle_id);

-- ─── 4. Arwah Entries (Tahlil & Milestone Tracker) ────────
CREATE TABLE IF NOT EXISTS public.arwah_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL CHECK (char_length(btrim(full_name)) BETWEEN 1 AND 150),
  gender TEXT NOT NULL DEFAULT 'male' CHECK (gender IN ('male', 'female')),
  relationship TEXT CHECK (relationship IS NULL OR char_length(btrim(relationship)) <= 80),
  passed_away_date DATE,
  hijri_passed_away TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_arwah_entries_user_id
  ON public.arwah_entries (user_id);

-- ─── 5. Qadha Logs (Qadha Puasa Tracking) ──────────────────
CREATE TABLE IF NOT EXISTS public.qadha_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  log_date DATE NOT NULL,
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('planned', 'completed', 'skipped')),
  hijri_year SMALLINT,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, log_date)
);

CREATE INDEX IF NOT EXISTS idx_qadha_logs_user_id
  ON public.qadha_logs (user_id);

-- ─── 6. Kuliah Notes (Study & Tazkirah Notes) ─────────────
CREATE TABLE IF NOT EXISTS public.kuliah_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 200),
  speaker TEXT,
  location TEXT,
  session_date DATE,
  content_md TEXT NOT NULL DEFAULT '',
  tags TEXT[] NOT NULL DEFAULT '{}'::text[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_kuliah_notes_user_id
  ON public.kuliah_notes (user_id);

-- ============================================================
-- Row Level Security (RLS) & Privileges
-- Strict owner isolation: auth.uid() = user_id on all tables.
-- Note: Cross-user shared Halaqah invite lookup should go via
-- a dedicated scoped SECURITY DEFINER RPC when enabled later.
-- ============================================================

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'srs_records',
    'halaqah_circles',
    'halaqah_claims',
    'arwah_entries',
    'qadha_logs',
    'kuliah_notes'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
    EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC, anon, authenticated', tbl);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', tbl);

    EXECUTE format('DROP POLICY IF EXISTS "Users can select own %s" ON public.%I', tbl, tbl);
    EXECUTE format('DROP POLICY IF EXISTS "Users can insert own %s" ON public.%I', tbl, tbl);
    EXECUTE format('DROP POLICY IF EXISTS "Users can update own %s" ON public.%I', tbl, tbl);
    EXECUTE format('DROP POLICY IF EXISTS "Users can delete own %s" ON public.%I', tbl, tbl);

    EXECUTE format(
      'CREATE POLICY "Users can select own %s" ON public.%I FOR SELECT USING (auth.uid() = user_id)',
      tbl, tbl
    );
    IF tbl = 'halaqah_claims' THEN
      -- Prevent cross-owner claim injection: caller must also own the referenced circle
      EXECUTE format(
        'CREATE POLICY "Users can insert own %s" ON public.%I FOR INSERT WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.halaqah_circles c WHERE c.id = halaqah_claims.circle_id AND c.user_id = auth.uid()))',
        tbl, tbl
      );
      EXECUTE format(
        'CREATE POLICY "Users can update own %s" ON public.%I FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id AND EXISTS (SELECT 1 FROM public.halaqah_circles c WHERE c.id = halaqah_claims.circle_id AND c.user_id = auth.uid()))',
        tbl, tbl
      );
    ELSE
      EXECUTE format(
        'CREATE POLICY "Users can insert own %s" ON public.%I FOR INSERT WITH CHECK (auth.uid() = user_id)',
        tbl, tbl
      );
      EXECUTE format(
        'CREATE POLICY "Users can update own %s" ON public.%I FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id)',
        tbl, tbl
      );
    END IF;
    EXECUTE format(
      'CREATE POLICY "Users can delete own %s" ON public.%I FOR DELETE USING (auth.uid() = user_id)',
      tbl, tbl
    );

    EXECUTE format('DROP TRIGGER IF EXISTS update_%s_updated_at ON public.%I', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER update_%s_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.update_updated_at()',
      tbl, tbl
    );
  END LOOP;
END;
$$;

COMMIT;
