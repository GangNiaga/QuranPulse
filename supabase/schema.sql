-- ============================================
-- QuranPulse Supabase Database Schema
-- ============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── User Profiles ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT DEFAULT 'Pengguna',
  xp INTEGER DEFAULT 0,
  level INTEGER DEFAULT 1,
  streak INTEGER DEFAULT 0,
  last_streak_date DATE,
  font_size TEXT DEFAULT 'medium' CHECK (font_size IN ('small', 'medium', 'large')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id)
);

CREATE INDEX IF NOT EXISTS idx_profiles_user_id ON public.profiles (user_id);

-- ─── Bookmarked Verses ────────────────────────────────────
CREATE TABLE IF NOT EXISTS bookmarked_verses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  surah_id INTEGER NOT NULL,
  verse_number INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, surah_id, verse_number)
);

CREATE INDEX IF NOT EXISTS idx_bookmarked_verses_user_id ON public.bookmarked_verses (user_id);

-- ─── Bookmarked Surahs ────────────────────────────────────
CREATE TABLE IF NOT EXISTS bookmarked_surahs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  surah_id INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, surah_id)
);

CREATE INDEX IF NOT EXISTS idx_bookmarked_surahs_user_id ON public.bookmarked_surahs (user_id);

-- ─── Reading Progress ─────────────────────────────────────
CREATE TABLE IF NOT EXISTS reading_progress (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  surah_id INTEGER NOT NULL,
  verse_number INTEGER NOT NULL,
  surah_name TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id)
);

CREATE INDEX IF NOT EXISTS idx_reading_progress_user_id ON public.reading_progress (user_id);

-- ─── Tasbih Sessions ──────────────────────────────────────
CREATE TABLE IF NOT EXISTS tasbih_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  count INTEGER DEFAULT 0,
  target INTEGER DEFAULT 33,
  total INTEGER DEFAULT 0,
  dhikr_text TEXT DEFAULT 'سُبْحَانَ اللّهِ',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tasbih_sessions_user_id ON public.tasbih_sessions (user_id);

-- ─── Iqra Progress ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS iqra_progress (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  book_number INTEGER DEFAULT 1,
  page_number INTEGER DEFAULT 1,
  completed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, book_number, page_number)
);

CREATE INDEX IF NOT EXISTS idx_iqra_progress_user_id ON public.iqra_progress (user_id);

-- ─── Chat History (Ustaz AI) ─────────────────────────────
CREATE TABLE IF NOT EXISTS chat_messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_messages_user_id ON public.chat_messages (user_id);

-- ─── XP Log ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS xp_log (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL,
  source TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_xp_log_user_id ON public.xp_log (user_id);

-- ─── Anonymous User Sessions (server/service-role only) ───
CREATE TABLE IF NOT EXISTS anonymous_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  session_id TEXT NOT NULL UNIQUE,
  data JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================
-- Row Level Security (RLS)
-- ============================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookmarked_verses ENABLE ROW LEVEL SECURITY;
ALTER TABLE bookmarked_surahs ENABLE ROW LEVEL SECURITY;
ALTER TABLE reading_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasbih_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE iqra_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE xp_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE anonymous_sessions ENABLE ROW LEVEL SECURITY;

-- Profiles: users can only access their own profile (column-level grants below)
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
CREATE POLICY "Users can view own profile" ON profiles FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
CREATE POLICY "Users can insert own profile" ON profiles FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND COALESCE(xp, 0) = 0
    AND COALESCE(level, 1) = 1
    AND COALESCE(streak, 0) = 0
    AND last_streak_date IS NULL
  );
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile" ON profiles FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Bookmarked Verses
DROP POLICY IF EXISTS "Users can view own bookmarks" ON bookmarked_verses;
CREATE POLICY "Users can view own bookmarks" ON bookmarked_verses FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert own bookmarks" ON bookmarked_verses;
CREATE POLICY "Users can insert own bookmarks" ON bookmarked_verses FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can delete own bookmarks" ON bookmarked_verses;
CREATE POLICY "Users can delete own bookmarks" ON bookmarked_verses FOR DELETE USING (auth.uid() = user_id);

-- Bookmarked Surahs
DROP POLICY IF EXISTS "Users can view own surah bookmarks" ON bookmarked_surahs;
CREATE POLICY "Users can view own surah bookmarks" ON bookmarked_surahs FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert own surah bookmarks" ON bookmarked_surahs;
CREATE POLICY "Users can insert own surah bookmarks" ON bookmarked_surahs FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can delete own surah bookmarks" ON bookmarked_surahs;
CREATE POLICY "Users can delete own surah bookmarks" ON bookmarked_surahs FOR DELETE USING (auth.uid() = user_id);

-- Reading Progress
DROP POLICY IF EXISTS "Users can view own reading progress" ON reading_progress;
CREATE POLICY "Users can view own reading progress" ON reading_progress FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert own reading progress" ON reading_progress;
CREATE POLICY "Users can insert own reading progress" ON reading_progress FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update own reading progress" ON reading_progress;
CREATE POLICY "Users can update own reading progress" ON reading_progress FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Tasbih Sessions
DROP POLICY IF EXISTS "Users can view own tasbih" ON tasbih_sessions;
CREATE POLICY "Users can view own tasbih" ON tasbih_sessions FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert own tasbih" ON tasbih_sessions;
CREATE POLICY "Users can insert own tasbih" ON tasbih_sessions FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update own tasbih" ON tasbih_sessions;
CREATE POLICY "Users can update own tasbih" ON tasbih_sessions FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Iqra Progress
DROP POLICY IF EXISTS "Users can view own iqra" ON iqra_progress;
CREATE POLICY "Users can view own iqra" ON iqra_progress FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert own iqra" ON iqra_progress;
CREATE POLICY "Users can insert own iqra" ON iqra_progress FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can update own iqra" ON iqra_progress;
CREATE POLICY "Users can update own iqra" ON iqra_progress FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Chat Messages
DROP POLICY IF EXISTS "Users can view own chats" ON chat_messages;
CREATE POLICY "Users can view own chats" ON chat_messages FOR SELECT USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can insert own chats" ON chat_messages;
CREATE POLICY "Users can insert own chats" ON chat_messages FOR INSERT WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Users can delete own chats" ON chat_messages;
CREATE POLICY "Users can delete own chats" ON chat_messages FOR DELETE USING (auth.uid() = user_id);

-- XP Log: read-only for clients; writes go exclusively through atomic add_xp() RPC
DROP POLICY IF EXISTS "Users can view own xp" ON xp_log;
CREATE POLICY "Users can view own xp" ON xp_log FOR SELECT USING (auth.uid() = user_id);

-- Column-level privileges (consolidated from 0021_remediation_v21.sql)
REVOKE ALL ON public.profiles FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.xp_log FROM PUBLIC, anon, authenticated;

GRANT SELECT ON public.profiles TO authenticated;
GRANT INSERT (user_id, username, font_size) ON public.profiles TO authenticated;
GRANT UPDATE (username, font_size) ON public.profiles TO authenticated;
GRANT SELECT ON public.xp_log TO authenticated;

-- Anonymous Sessions: deny direct client/anon cross-row access.
-- Access must go through a verified server route matching a signed session header/token or service role.
DROP POLICY IF EXISTS "Anonymous sessions accessible by session_id" ON anonymous_sessions;
DROP POLICY IF EXISTS "Anonymous sessions insertable" ON anonymous_sessions;
DROP POLICY IF EXISTS "Anonymous sessions updatable" ON anonymous_sessions;

DROP POLICY IF EXISTS "Deny direct anonymous session reads" ON anonymous_sessions;
CREATE POLICY "Deny direct anonymous session reads" ON anonymous_sessions FOR SELECT USING (false);
DROP POLICY IF EXISTS "Deny direct anonymous session inserts" ON anonymous_sessions;
CREATE POLICY "Deny direct anonymous session inserts" ON anonymous_sessions FOR INSERT WITH CHECK (false);
DROP POLICY IF EXISTS "Deny direct anonymous session updates" ON anonymous_sessions;
CREATE POLICY "Deny direct anonymous session updates" ON anonymous_sessions FOR UPDATE USING (false);

-- ============================================
-- Functions & Triggers
-- ============================================

-- Auto-update updated_at timestamp (locked search_path)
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

DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
DROP TRIGGER IF EXISTS update_reading_progress_updated_at ON reading_progress;
CREATE TRIGGER update_reading_progress_updated_at BEFORE UPDATE ON reading_progress FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
DROP TRIGGER IF EXISTS update_tasbih_sessions_updated_at ON tasbih_sessions;
CREATE TRIGGER update_tasbih_sessions_updated_at BEFORE UPDATE ON tasbih_sessions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
DROP TRIGGER IF EXISTS update_iqra_progress_updated_at ON iqra_progress;
CREATE TRIGGER update_iqra_progress_updated_at BEFORE UPDATE ON iqra_progress FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
DROP TRIGGER IF EXISTS update_anonymous_sessions_updated_at ON anonymous_sessions;
CREATE TRIGGER update_anonymous_sessions_updated_at BEFORE UPDATE ON anonymous_sessions FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Atomic XP increment RPC (consolidated from 0021_remediation_v21.sql)
CREATE OR REPLACE FUNCTION public.add_xp(p_amount INTEGER, p_source TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user      UUID := auth.uid();
  v_old_xp    INTEGER;
  v_old_level INTEGER;
  v_new_xp    INTEGER;
  v_new_level INTEGER;
  v_profile   JSONB;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'not authenticated' USING ERRCODE = '42501';
  END IF;

  IF p_amount IS NULL OR p_amount < 1 OR p_amount > 100 THEN
    RAISE EXCEPTION 'invalid xp amount' USING ERRCODE = '22023';
  END IF;

  IF p_source IS NULL OR LENGTH(BTRIM(p_source)) < 1 OR LENGTH(BTRIM(p_source)) > 100 THEN
    RAISE EXCEPTION 'invalid source' USING ERRCODE = '22023';
  END IF;

  SET LOCAL statement_timeout = '5s';

  SELECT xp, level
    INTO v_old_xp, v_old_level
    FROM public.profiles
   WHERE user_id = v_user
   FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'profile not found' USING ERRCODE = 'P0002';
  END IF;

  v_new_xp := COALESCE(v_old_xp, 0) + p_amount;
  v_new_level := FLOOR(v_new_xp::NUMERIC / 500)::INTEGER + 1;

  UPDATE public.profiles
     SET xp = v_new_xp,
         level = v_new_level,
         updated_at = NOW()
   WHERE user_id = v_user
  RETURNING to_jsonb(public.profiles.*) INTO v_profile;

  INSERT INTO public.xp_log (user_id, amount, source)
  VALUES (v_user, p_amount, BTRIM(p_source));

  RETURN jsonb_build_object(
    'profile', v_profile,
    'xpAdded', p_amount,
    'newLevel', v_new_level,
    'leveledUp', v_new_level > COALESCE(v_old_level, 1)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.add_xp(INTEGER, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.add_xp(INTEGER, TEXT) TO authenticated;

-- Auto-create profile on user signup (SECURITY DEFINER with locked search_path)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, username)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'username', 'Pengguna'));
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

