export type EdgeEngineId =
  | 'litert-lm-android'
  | 'litert-lm-webgpu'
  | 'litert-wasm'
  | 'local-deterministic'
  | 'cloud-fallback';

export type EdgeModelId =
  | 'function-gemma-270m'
  | 'embedding-gemma-2-740m'
  | 'gemma-4-e2b-it'
  | 'gemma-4-e2b-multimodal';

export type EdgeTaskKind =
  | 'mobile-actions'
  | 'semantic-rag'
  | 'ustaz-offline'
  | 'multimodal-scribe'
  | 'ask-image'
  | 'general';

export type EdgeRoutingMode = 'edge-first' | 'local-only' | 'cloud-first';

export interface EdgeModelSpec {
  id: EdgeModelId;
  displayName: string;
  approxSizeMb: number;
  approxSizeBytes: number;
  minRamGb: number;
  recommendedBackend: EdgeEngineId;
  supportedTasks: EdgeTaskKind[];
  bundled: false;
  optInRequired: true;
  licenseNote: string;
  downloadStatusNote: string;
  relativePath: string;
}

export interface DeviceCapabilities {
  isBrowser: boolean;
  isNativeCapacitor: boolean;
  platform: 'android' | 'ios' | 'web' | 'node';
  webgpu: boolean;
  webnn: boolean;
  wasm: boolean;
  deviceMemoryGb: number | null;
  hardwareConcurrency: number | null;
  online: boolean;
  storageQuotaBytes: number | null;
  storageUsageBytes: number | null;
  detectedAt: string;
}

export type ModelCacheStatus = 'not-downloaded' | 'downloading' | 'cached' | 'error';

export interface ModelCacheState {
  modelId: EdgeModelId;
  status: ModelCacheStatus;
  cachedBytes: number;
  sourceUrl: string | null;
  storageBackend: 'cache-api' | 'metadata-only' | 'none';
  updatedAt: string | null;
  error?: string;
}

export interface EdgePreferenceState {
  enabled: boolean;
  mode: EdgeRoutingMode;
  allowCloudFallback: boolean;
  preferredModelId: EdgeModelId | null;
  wifiOnlyDownloads: boolean;
}

export interface BenchmarkResult {
  durationMs: number;
  iterations: number;
  matrixSize: number;
  opsPerSec: number;
  checksum: number;
  webgpuAvailable: boolean;
  tier: 'high' | 'mid' | 'low';
  measuredAt: string;
}

export interface EdgeRouteDecision {
  task: EdgeTaskKind;
  engine: EdgeEngineId;
  modelId: EdgeModelId | null;
  reason: string;
  offlineCapable: boolean;
  fallbackUsed: boolean;
}
