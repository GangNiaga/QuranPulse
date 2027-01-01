-- ============================================================
-- 0021_remediation_v21.sql — TUGAS-04: XP/level integrity hardening
-- Baseline: f069a87 (branch fix/remediation-v21)
--
-- Jalankan di STAGING dahulu sebagai pemilik skema (postgres di Supabase),
-- selepas backup: SELECT * FROM profiles LIMIT 5;
--
-- Kontrak yang dipelihara:
--   POST /api/supabase/xp -> { profile, xpAdded, newLevel, leveledUp }
--   add_xp(integer, text) -> jsonb dengan keempat-empat kunci tersebut.
--
-- Fungsi SECURITY DEFINER mesti dimiliki oleh pemilik jadual (postgres)
-- supaya ia boleh mengemas kini xp/level walaupun GRANT UPDATE klien
-- dihadkan kepada (username, font_size) sahaja.
-- ============================================================

BEGIN;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.xp_log ENABLE ROW LEVEL SECURITY;

-- ------------------------------------------------------------
-- 1. Kunci kebenaran jadual: kolum server-managed tidak boleh
--    ditulis terus melalui PostgREST oleh klien authenticated.
-- ------------------------------------------------------------
REVOKE ALL ON public.profiles FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.xp_log FROM PUBLIC, anon, authenticated;

GRANT SELECT ON public.profiles TO authenticated;
GRANT INSERT (user_id, username, font_size) ON public.profiles TO authenticated;
GRANT UPDATE (username, font_size) ON public.profiles TO authenticated;

-- xp_log hanya dibaca klien; penulisan eksklusif melalui add_xp().
GRANT SELECT ON public.xp_log TO authenticated;

-- ------------------------------------------------------------
-- 2. Polisi RLS: hadkan INSERT/UPDATE profiles kepada nilai selamat.
-- ------------------------------------------------------------
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND COALESCE(xp, 0) = 0
    AND COALESCE(level, 1) = 1
    AND COALESCE(streak, 0) = 0
    AND last_streak_date IS NULL
  );

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own xp" ON public.xp_log;
DROP POLICY IF EXISTS "Users can update own xp" ON public.xp_log;
DROP POLICY IF EXISTS "Users can delete own xp" ON public.xp_log;

-- ------------------------------------------------------------
-- 3. RPC atomik add_xp: kunci baris, semak IF NOT FOUND, kemas
--    kini xp/level, tulis xp_log, pulangkan JSON penuh kontrak.
-- ------------------------------------------------------------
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

  -- C1: Deadlock selamat. FOR UPDATE tanpa NOWAIT boleh menyebabkan sesi
  -- menunggu kedudukan sama-sama (deadlock) apabila banyak permintaan XP
  -- serentak untuk user yang sama. SET LOCAL statement_timeout hanya
  -- bernilai dalam transaksi fungsi ini, jadi jika kunci baris tidak boleh
  -- didapati dalam 5 saat, statement dibatalkan dan transaksi dibelakangkan
  -- tanpa mengecil/menyahalang sesi pengguna lain. Ini lebih selamat dari
  -- FOR UPDATE NOWAIT yang akan terus memaparkan error lock kepada user
  -- apabila concurrent — sehingga pengalaman pengguna terjejas.
  SET LOCAL statement_timeout = '5s';

  -- Kunci baris profil sebelum kira supaya dua permintaan serentak
  -- tidak menghasilkan xp_log yatim atau kehilangan kenaikan xp.
  SELECT xp, level
    INTO v_old_xp, v_old_level
    FROM public.profiles
   WHERE user_id = v_user
   FOR UPDATE;

  IF NOT FOUND THEN
    -- Elak INSERT xp_log apabila profil tidak wujud (tiada baris yatim).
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

-- ------------------------------------------------------------
-- 4. Trigger signup: SECURITY DEFINER + search_path terkunci.
-- ------------------------------------------------------------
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

COMMIT;
