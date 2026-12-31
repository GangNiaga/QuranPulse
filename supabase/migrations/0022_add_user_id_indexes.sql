-- ============================================================
-- 0022_add_user_id_indexes.sql — H1: Missing user_id indexes
-- Baseline: f069a87 (branch fix/remediation-v21)
--
-- Tambah indeks pada kolum user_id untuk semua jadual yang
-- difilter/user-scoped oleh user_id. Guna CREATE INDEX IF NOT
-- EXISTS supaya idempotent (boleh diulang tanpa error).
--
-- Jadual yang diindex:
--   profiles, bookmarked_verses, bookmarked_surahs,
--   reading_progress, tasbih_sessions, iqra_progress,
--   chat_messages, xp_log
-- ============================================================

BEGIN;

CREATE INDEX IF NOT EXISTS idx_profiles_user_id
  ON public.profiles (user_id);

CREATE INDEX IF NOT EXISTS idx_bookmarked_verses_user_id
  ON public.bookmarked_verses (user_id);

CREATE INDEX IF NOT EXISTS idx_bookmarked_surahs_user_id
  ON public.bookmarked_surahs (user_id);

CREATE INDEX IF NOT EXISTS idx_reading_progress_user_id
  ON public.reading_progress (user_id);

CREATE INDEX IF NOT EXISTS idx_tasbih_sessions_user_id
  ON public.tasbih_sessions (user_id);

CREATE INDEX IF NOT EXISTS idx_iqra_progress_user_id
  ON public.iqra_progress (user_id);

CREATE INDEX IF NOT EXISTS idx_chat_messages_user_id
  ON public.chat_messages (user_id);

CREATE INDEX IF NOT EXISTS idx_xp_log_user_id
  ON public.xp_log (user_id);

COMMIT;

