import { EDGE_MODEL_REGISTRY, getEdgeModelSpec } from './model-registry';
import type { EdgeModelId, ModelCacheState } from './types';

export const EDGE_CACHE_NAME = 'quranpulse-ai-edge-models-v1';
export const EDGE_CACHE_META_KEY = 'quranpulse_ai_edge_cache_meta_v1';

const memoryMeta = new Map<EdgeModelId, ModelCacheState>();

function hasLocalStorage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

function hasCacheApi(): boolean {
  try {
    return typeof caches !== 'undefined' && typeof caches.open === 'function';
  } catch {
    return false;
  }
}

function defaultState(modelId: EdgeModelId): ModelCacheState {
  return {
    modelId,
    status: 'not-downloaded',
    cachedBytes: 0,
    sourceUrl: null,
    storageBackend: hasCacheApi() ? 'cache-api' : 'none',
    updatedAt: null,
  };
}

function readMetaMap(): Record<string, ModelCacheState> {
  if (hasLocalStorage()) {
    try {
      const raw = window.localStorage.getItem(EDGE_CACHE_META_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, ModelCacheState>;
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {
      // Ignore corrupt storage and fall back to memory map.
    }
  }
  const obj: Record<string, ModelCacheState> = {};
  for (const [k, v] of memoryMeta.entries()) {
    obj[k] = v;
  }
  return obj;
}

function writeMetaState(state: ModelCacheState): void {
  memoryMeta.set(state.modelId, state);
  if (hasLocalStorage()) {
    try {
      const map = readMetaMap();
      map[state.modelId] = state;
      window.localStorage.setItem(EDGE_CACHE_META_KEY, JSON.stringify(map));
    } catch {
      // Ignore quota/security errors.
    }
  }
}

export async function getModelCacheState(modelId: EdgeModelId): Promise<ModelCacheState> {
  const map = readMetaMap();
  return map[modelId] ?? defaultState(modelId);
}

export async function listCachedModels(): Promise<ModelCacheState[]> {
  const map = readMetaMap();
  return EDGE_MODEL_REGISTRY.map((spec) => map[spec.id] ?? defaultState(spec.id));
}

export async function getTotalCachedBytes(): Promise<number> {
  const states = await listCachedModels();
  return states.reduce(
    (sum, s) => sum + (s.status === 'cached' && s.cachedBytes > 0 ? s.cachedBytes : 0),
    0
  );
}

export async function deleteCachedModel(modelId: EdgeModelId): Promise<boolean> {
  const existing = await getModelCacheState(modelId);
  if (hasCacheApi() && existing.sourceUrl) {
    try {
      const cache = await caches.open(EDGE_CACHE_NAME);
      await cache.delete(existing.sourceUrl);
    } catch {
      // Proceed to clear metadata even if Cache API deletion fails.
    }
  }
  const cleared = defaultState(modelId);
  writeMetaState(cleared);
  return true;
}

export interface DownloadModelOptions {
  baseUrl?: string;
  signal?: AbortSignal;
  onProgress?: (loadedBytes: number, totalBytes: number | null) => void;
}

export async function downloadOptInModel(
  modelId: EdgeModelId,
  options: DownloadModelOptions = {}
): Promise<{ ok: boolean; state: ModelCacheState; error?: string }> {
  const spec = getEdgeModelSpec(modelId);
  if (!spec) {
    const error = `Model tidak dikenali: ${modelId}`;
    const state: ModelCacheState = {
      ...defaultState(modelId),
      status: 'error',
      updatedAt: new Date().toISOString(),
      error,
    };
    return { ok: false, state, error };
  }

  const rawBaseUrl =
    options.baseUrl ??
    (typeof process !== 'undefined' ? process.env.NEXT_PUBLIC_EDGE_MODEL_BASE_URL : undefined) ??
    '';
  const baseUrl = rawBaseUrl.trim().replace(/\/+$/, '');

  if (!baseUrl) {
    const error =
      'NEXT_PUBLIC_EDGE_MODEL_BASE_URL belum dikonfigurasi. Tiada muat turun palsu dijalankan.';
    const state: ModelCacheState = {
      ...defaultState(modelId),
      status: 'error',
      updatedAt: new Date().toISOString(),
      error,
    };
    writeMetaState(state);
    return { ok: false, state, error };
  }

  const sourceUrl = `${baseUrl}/${spec.relativePath}`;
  const downloadingState: ModelCacheState = {
    modelId,
    status: 'downloading',
    cachedBytes: 0,
    sourceUrl,
    storageBackend: hasCacheApi() ? 'cache-api' : 'metadata-only',
    updatedAt: new Date().toISOString(),
  };
  writeMetaState(downloadingState);

  try {
    const response = await fetch(sourceUrl, { signal: options.signal });
    if (!response.ok) {
      const error = `Muat turun gagal (HTTP ${response.status}) dari ${sourceUrl}`;
      const failedState: ModelCacheState = {
        ...downloadingState,
        status: 'error',
        updatedAt: new Date().toISOString(),
        error,
      };
      writeMetaState(failedState);
      return { ok: false, state: failedState, error };
    }

    const contentLengthHeader = response.headers.get('content-length');
    const totalBytes = contentLengthHeader ? Number.parseInt(contentLengthHeader, 10) : null;
    let cachedBytes = 0;

    if (hasCacheApi()) {
      const cache = await caches.open(EDGE_CACHE_NAME);
      const cloneForSize = response.clone();
      await cache.put(sourceUrl, response);
      const blob = await cloneForSize.blob();
      cachedBytes = blob.size;
      options.onProgress?.(cachedBytes, Number.isFinite(totalBytes) ? totalBytes : cachedBytes);
    } else {
      const buffer = await response.arrayBuffer();
      cachedBytes = buffer.byteLength;
      options.onProgress?.(cachedBytes, Number.isFinite(totalBytes) ? totalBytes : cachedBytes);
    }

    const cachedState: ModelCacheState = {
      modelId,
      status: 'cached',
      cachedBytes,
      sourceUrl,
      storageBackend: hasCacheApi() ? 'cache-api' : 'metadata-only',
      updatedAt: new Date().toISOString(),
    };
    writeMetaState(cachedState);
    return { ok: true, state: cachedState };
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    const error = `Ralat muat turun model: ${message}`;
    const failedState: ModelCacheState = {
      ...downloadingState,
      status: 'error',
      updatedAt: new Date().toISOString(),
      error,
    };
    writeMetaState(failedState);
    return { ok: false, state: failedState, error };
  }
}
