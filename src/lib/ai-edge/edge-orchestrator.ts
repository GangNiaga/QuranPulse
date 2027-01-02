/**
 * F5-B — Orkestrator AI Edge untuk jawapan Ustaz luar talian.
 *
 * Aliran (selalu jatuh kembali kepada RAG tempatan yang patuh — tidak pernah throw):
 *   1. Topik sensitiviti tinggi  -> RAG tempatan sahaja (model dilangkau, rujukan ASWJ).
 *   2. Tetapan edge dimatikan / tiada model cache / bukan Android native
 *      -> RAG tempatan (local-deterministic).
 *   3. Model LiteRT-LM Android tersedia -> Jana dengan `buildEdgeSystemPrompt` +
 *      `sanitizeAiOutput` + semak dasar Rumi (JAKIM 2024 Perkara 6(d)).
 *      Sebarang kegagalan / output kosong / pelanggaran Rumi -> RAG tempatan.
 *
 * Nota kejujuran: inferens native hanya aktif apabila AAR `com.google.ai.edge.litertlm`
 * di-bind dalam build Android. Sebelum itu, `generateText` native menolak dengan
 * ERR_RUNTIME_UNAVAILABLE dan laluan ini terus jatuh ke RAG tempatan — berkelakuan
 * betul, bukan senyap.
 */

import { sanitizeAiOutput } from '@/lib/ai-sanitize';
import { getLiteRtLmBridge } from './native-litert-bridge';
import { detectDeviceCapabilities } from './device-capabilities';
import { loadEdgePreferences, resolveEdgeRoute } from './edge-router';
import { listCachedModels } from './model-cache-manager';
import {
  buildEdgeSystemPrompt,
  classifySensitivity,
  generateOfflineUstazAnswer,
  type OfflineRagCitation,
  type OfflineRagMode,
  type OfflineRagSensitivity,
  type OfflineUstazRagResult,
} from './ustaz-offline-rag';
import { detectRumiViolations, RUMI_FILTER_NOTE } from './rumi-policy';

/** Enjin yang benar-benar boleh menjana melalui bridge native pada hari ini. */
const NATIVE_ANDROID_ENGINE = 'litert-lm-android';

export type EdgeUstazEngine = 'native' | 'local-rag' | 'referral-only';

export interface EdgeUstazAnswer {
  /** Jawapan akhir (sentiasa dalam Bahasa Melayu, patuh JAKIM). */
  answer: string;
  /** Rujukan daripada DB fatwa/MyHadith tempatan (selalu ada, termasuk untuk enjin native). */
  citations: OfflineRagCitation[];
  /** Enjin yang benar-benar menghasilkan jawapan. */
  engine: EdgeUstazEngine;
  /** Mode RAG untuk lencana UI: 'offline-rag' | 'referral-only'. */
  mode: OfflineRagMode;
  sensitivity: OfflineRagSensitivity;
  complianceNote: string;
  /** Reason manusia-boleh-baca untuk debug/UI (Bahasa Melayu). */
  reason: string;
  /** true jika output model ditapis kerana transliterasi Rumi ayat al-Quran. */
  rumiFiltered: boolean;
  /** true jika cuba inferens model native dibuat (walau gagal). */
  nativeAttempted: boolean;
}

const LAST_RESORT_ANSWER =
  'Maaf, saya tidak dapat menyiapkan jawapan luar talian sekarang. Sila semak sambungan atau cuba semula sebentar.';

function emptyRagResult(): OfflineUstazRagResult {
  return {
    answer: LAST_RESORT_ANSWER,
    citations: [],
    mode: 'referral-only',
    sensitivity: 'low',
    complianceNote:
      'Mod Luar Talian · Jawapan simpanan kerana enjin RAG tempatan tidak dapat dibaca.',
  };
}

function toEngineResult(
  rag: OfflineUstazRagResult,
  engine: EdgeUstazEngine,
  reason: string,
  overrides?: Partial<EdgeUstazAnswer>
): EdgeUstazAnswer {
  return {
    answer: rag.answer,
    citations: rag.citations,
    engine: rag.mode === 'referral-only' && engine === 'local-rag' ? 'referral-only' : engine,
    mode: rag.mode,
    sensitivity: rag.sensitivity,
    complianceNote: rag.complianceNote,
    reason,
    rumiFiltered: false,
    nativeAttempted: false,
    ...overrides,
  };
}

/**
 * Jana jawapan Ustaz luar talian melalui orkestrasi AI Edge.
 * Tidak pernah reject/throw — sentiasa mengembalikan jawapan patuh JAKIM.
 */
export async function generateEdgeUstazAnswer(
  query: string
): Promise<EdgeUstazAnswer> {
  // 1) RAG tempatan sentiasa dikira dahulu: sumber sitasi + fallback patuh.
  let rag: OfflineUstazRagResult;
  try {
    rag = generateOfflineUstazAnswer(query);
  } catch {
    rag = emptyRagResult();
  }

  // 2) Topik sensitiviti tinggi: model tempatan DILANGKAUI sepenuhnya.
  const sensitivity = classifySensitivity(query);
  if (sensitivity.level === 'high') {
    return toEngineResult(
      rag,
      'referral-only',
      'Topik sensitiviti tinggi — penjanaan model tempatan dilangkau; jawapan hanya daripada rujukan tempatan + nota ASWJ.'
    );
  }

  // 3) Tentukan laluan enjin melalui router sedia ada.
  let route;
  try {
    const [prefs, caps, cachedStates] = await Promise.all([
      Promise.resolve(loadEdgePreferences()),
      detectDeviceCapabilities(),
      listCachedModels(),
    ]);
    const cachedModelIds = cachedStates
      .filter((s) => s.status === 'cached')
      .map((s) => s.modelId);
    route = resolveEdgeRoute('ustaz-offline', caps, prefs, cachedModelIds);
  } catch {
    return toEngineResult(rag, 'local-rag', 'Pengesahan keupayaan peranti gagal; menggunakan RAG tempatan.');
  }

  // 4) Cuba inferens native HANYA pada enjin Android LiteRT-LM.
  if (route.engine !== NATIVE_ANDROID_ENGINE || !route.modelId) {
    return toEngineResult(rag, 'local-rag', route.reason);
  }

  try {
    const bridge = getLiteRtLmBridge();
    const prompt = `${buildEdgeSystemPrompt(rag)}\n\nSoalan pengguna: ${query}`;
    const inference = await bridge.generateText({ prompt, model: route.modelId });
    const raw = typeof inference.text === 'string' ? inference.text : '';
    const cleaned = sanitizeAiOutput(raw);

    if (!cleaned.trim()) {
      return toEngineResult(
        rag,
        'local-rag',
        'Model tempatan mengembalikan jawapan kosong; jatuh kembali kepada RAG tempatan.',
        { nativeAttempted: true }
      );
    }

    const violations = detectRumiViolations(cleaned);
    if (violations.length > 0) {
      return toEngineResult(
        rag,
        'local-rag',
        `Output model mengandungi transliterasi Rumi ayat al-Quran (${violations
          .map((v) => v.markerId)
          .join(', ')}); ditapis mengikut JAKIM 2024 Perkara 6(d) — jatuh kembali kepada RAG tempatan. ${RUMI_FILTER_NOTE}`,
        { nativeAttempted: true, rumiFiltered: true }
      );
    }

    return {
      answer: cleaned,
      citations: rag.citations,
      engine: 'native',
      mode: 'offline-rag',
      sensitivity: rag.sensitivity,
      complianceNote: `${rag.complianceNote} Jawapan dijana oleh model LiteRT-LM pada peranti (luar talian); sitasi daripada DB tempatan.`,
      reason: route.reason,
      rumiFiltered: false,
      nativeAttempted: true,
    };
  } catch (err) {
    const detail = err instanceof Error ? err.message : String(err);
    return toEngineResult(
      rag,
      'local-rag',
      `Inferens model tempatan gagal (${detail}); jatuh kembali kepada RAG tempatan.`,
      { nativeAttempted: true }
    );
  }
}

