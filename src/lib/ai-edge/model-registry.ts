import type { EdgeModelId, EdgeModelSpec, EdgeTaskKind } from './types';

const MB = 1024 * 1024;
const DOWNLOAD_STATUS_NOTE =
  'Opt-in download; URL model diurus melalui konfigurasi NEXT_PUBLIC_EDGE_MODEL_BASE_URL';

export const EDGE_MODEL_REGISTRY: readonly EdgeModelSpec[] = [
  {
    id: 'function-gemma-270m',
    displayName: 'FunctionGemma 270M (Mobile Actions)',
    approxSizeMb: 180,
    approxSizeBytes: 180 * MB,
    minRamGb: 2,
    recommendedBackend: 'litert-lm-android',
    supportedTasks: ['mobile-actions', 'general'],
    bundled: false,
    optInRequired: true,
    licenseNote: 'Tertakluk kepada lesen model Gemma; tidak disertakan dalam APK/JS.',
    downloadStatusNote: DOWNLOAD_STATUS_NOTE,
    relativePath: 'function-gemma-270m/model.bin',
  },
  {
    id: 'embedding-gemma-2-740m',
    displayName: 'EmbeddingGemma 2 740M (Semantic RAG)',
    approxSizeMb: 420,
    approxSizeBytes: 420 * MB,
    minRamGb: 3,
    recommendedBackend: 'litert-lm-webgpu',
    supportedTasks: ['semantic-rag'],
    bundled: false,
    optInRequired: true,
    licenseNote: 'Tertakluk kepada lesen model Gemma; muat turun opt-in sahaja.',
    downloadStatusNote: DOWNLOAD_STATUS_NOTE,
    relativePath: 'embedding-gemma-2-740m/model.bin',
  },
  {
    id: 'gemma-4-e2b-it',
    displayName: 'Gemma 4 E2B IT (Ustaz AI Offline RAG)',
    approxSizeMb: 1350,
    approxSizeBytes: 1350 * MB,
    minRamGb: 6,
    recommendedBackend: 'litert-lm-android',
    supportedTasks: ['ustaz-offline', 'general'],
    bundled: false,
    optInRequired: true,
    licenseNote: 'Tertakluk kepada lesen model Gemma; muat turun opt-in sahaja.',
    downloadStatusNote: DOWNLOAD_STATUS_NOTE,
    relativePath: 'gemma-4-e2b-it/model.bin',
  },
  {
    id: 'gemma-4-e2b-multimodal',
    displayName: 'Gemma 4 E2B Multimodal (Audio Scribe + Ask Image)',
    approxSizeMb: 1650,
    approxSizeBytes: 1650 * MB,
    minRamGb: 8,
    recommendedBackend: 'litert-lm-android',
    supportedTasks: ['multimodal-scribe', 'ask-image'],
    bundled: false,
    optInRequired: true,
    licenseNote: 'Tertakluk kepada lesen model Gemma; muat turun opt-in sahaja.',
    downloadStatusNote: DOWNLOAD_STATUS_NOTE,
    relativePath: 'gemma-4-e2b-multimodal/model.bin',
  },
] as const;

export function getEdgeModelSpec(modelId: EdgeModelId): EdgeModelSpec | undefined {
  return EDGE_MODEL_REGISTRY.find((m) => m.id === modelId);
}

export function getModelsForTask(task: EdgeTaskKind): EdgeModelSpec[] {
  return EDGE_MODEL_REGISTRY.filter((m) => m.supportedTasks.includes(task));
}
