import { getEdgeModelSpec, getModelsForTask } from './model-registry';
import type {
  DeviceCapabilities,
  EdgeModelId,
  EdgePreferenceState,
  EdgeRouteDecision,
  EdgeTaskKind,
} from './types';

export const EDGE_PREFS_STORAGE_KEY = 'quranpulse_ai_edge_prefs_v1';

export const DEFAULT_EDGE_PREFERENCES: EdgePreferenceState = {
  enabled: true,
  mode: 'edge-first',
  allowCloudFallback: true,
  preferredModelId: null,
  wifiOnlyDownloads: true,
};

function hasLocalStorage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

export function loadEdgePreferences(): EdgePreferenceState {
  if (!hasLocalStorage()) {
    return { ...DEFAULT_EDGE_PREFERENCES };
  }
  try {
    const raw = window.localStorage.getItem(EDGE_PREFS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_EDGE_PREFERENCES };
    const parsed = JSON.parse(raw) as Partial<EdgePreferenceState>;
    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : DEFAULT_EDGE_PREFERENCES.enabled,
      mode:
        parsed.mode === 'edge-first' ||
        parsed.mode === 'local-only' ||
        parsed.mode === 'cloud-first'
          ? parsed.mode
          : DEFAULT_EDGE_PREFERENCES.mode,
      allowCloudFallback:
        typeof parsed.allowCloudFallback === 'boolean'
          ? parsed.allowCloudFallback
          : DEFAULT_EDGE_PREFERENCES.allowCloudFallback,
      preferredModelId:
        typeof parsed.preferredModelId === 'string'
          ? (parsed.preferredModelId as EdgeModelId)
          : null,
      wifiOnlyDownloads:
        typeof parsed.wifiOnlyDownloads === 'boolean'
          ? parsed.wifiOnlyDownloads
          : DEFAULT_EDGE_PREFERENCES.wifiOnlyDownloads,
    };
  } catch {
    return { ...DEFAULT_EDGE_PREFERENCES };
  }
}

export function saveEdgePreferences(prefs: EdgePreferenceState): void {
  if (!hasLocalStorage()) return;
  try {
    window.localStorage.setItem(EDGE_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors.
  }
}

function pickCandidateModel(
  task: EdgeTaskKind,
  caps: DeviceCapabilities,
  prefs: EdgePreferenceState,
  cachedModelIds: EdgeModelId[]
): EdgeModelId | null {
  const cachedSet = new Set(cachedModelIds);
  const ramAvailable = caps.deviceMemoryGb;

  if (prefs.preferredModelId && cachedSet.has(prefs.preferredModelId)) {
    const prefSpec = getEdgeModelSpec(prefs.preferredModelId);
    if (
      prefSpec &&
      prefSpec.supportedTasks.includes(task) &&
      (ramAvailable === null || ramAvailable >= prefSpec.minRamGb)
    ) {
      return prefSpec.id;
    }
  }

  const candidates = getModelsForTask(task);
  for (const spec of candidates) {
    if (!cachedSet.has(spec.id)) continue;
    if (ramAvailable !== null && ramAvailable < spec.minRamGb) continue;
    return spec.id;
  }

  return null;
}

export function resolveEdgeRoute(
  task: EdgeTaskKind,
  caps: DeviceCapabilities,
  prefs: EdgePreferenceState,
  cachedModelIds: EdgeModelId[]
): EdgeRouteDecision {
  if (!prefs.enabled) {
    if (caps.online && prefs.allowCloudFallback) {
      return {
        task,
        engine: 'cloud-fallback',
        modelId: null,
        reason: 'AI Edge dimatikan dalam tetapan pengguna; menggunakan cloud-fallback.',
        offlineCapable: false,
        fallbackUsed: true,
      };
    }
    return {
      task,
      engine: 'local-deterministic',
      modelId: null,
      reason: 'AI Edge dimatikan dan tiada sambungan cloud; menggunakan local-deterministic.',
      offlineCapable: true,
      fallbackUsed: true,
    };
  }

  if (prefs.mode === 'cloud-first' && caps.online && prefs.allowCloudFallback) {
    return {
      task,
      engine: 'cloud-fallback',
      modelId: null,
      reason: 'Mod cloud-first aktif dan peranti dalam talian.',
      offlineCapable: false,
      fallbackUsed: false,
    };
  }

  const modelId = pickCandidateModel(task, caps, prefs, cachedModelIds);

  if (modelId) {
    if (caps.isNativeCapacitor && caps.platform === 'android') {
      return {
        task,
        engine: 'litert-lm-android',
        modelId,
        reason: `Model ${modelId} tersedia dalam cache; menggunakan LiteRT-LM Android.`,
        offlineCapable: true,
        fallbackUsed: false,
      };
    }
    if (caps.webgpu) {
      return {
        task,
        engine: 'litert-lm-webgpu',
        modelId,
        reason: `Model ${modelId} tersedia dalam cache dan WebGPU disokong.`,
        offlineCapable: true,
        fallbackUsed: false,
      };
    }
    if (caps.wasm) {
      return {
        task,
        engine: 'litert-wasm',
        modelId,
        reason: `Model ${modelId} tersedia dalam cache; menggunakan sandaran WASM.`,
        offlineCapable: true,
        fallbackUsed: true,
      };
    }
  }

  if (prefs.mode === 'local-only' || !caps.online || !prefs.allowCloudFallback) {
    return {
      task,
      engine: 'local-deterministic',
      modelId: null,
      reason: modelId
        ? 'Tiada enjin inferens serasi; jatuh ke local-deterministic.'
        : 'Tiada model opt-in dalam cache untuk tugasan ini; menggunakan local-deterministic.',
      offlineCapable: true,
      fallbackUsed: true,
    };
  }

  return {
    task,
    engine: 'cloud-fallback',
    modelId: null,
    reason: 'Tiada model opt-in dalam cache; menggunakan cloud-fallback yang tersedia.',
    offlineCapable: false,
    fallbackUsed: true,
  };
}
