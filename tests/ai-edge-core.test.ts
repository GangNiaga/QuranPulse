import { describe, expect, it } from 'bun:test';
import {
  DEFAULT_EDGE_PREFERENCES,
  EDGE_MODEL_REGISTRY,
  deleteCachedModel,
  detectDeviceCapabilities,
  downloadOptInModel,
  getEdgeModelSpec,
  getModelCacheState,
  getModelsForTask,
  getTotalCachedBytes,
  listCachedModels,
  resolveEdgeRoute,
  runHardwareBenchmark,
  type DeviceCapabilities,
} from '../src/lib/ai-edge';

const baseCaps: DeviceCapabilities = {
  isBrowser: true,
  isNativeCapacitor: false,
  platform: 'web',
  webgpu: false,
  webnn: false,
  wasm: true,
  deviceMemoryGb: 8,
  hardwareConcurrency: 8,
  online: true,
  storageQuotaBytes: null,
  storageUsageBytes: null,
  detectedAt: new Date().toISOString(),
};

describe('device-capabilities', () => {
  it('returns safe honest defaults outside browser', async () => {
    const caps = await detectDeviceCapabilities();
    expect(typeof caps.isBrowser).toBe('boolean');
    expect(typeof caps.wasm).toBe('boolean');
    expect(caps.platform).toBe('node');
    expect(caps.webgpu).toBe(false);
    expect(caps.detectedAt.length).toBeGreaterThan(0);
  });
});

describe('model-registry', () => {
  it('contains exactly 4 opt-in unbundled models with valid sizes', () => {
    expect(EDGE_MODEL_REGISTRY.length).toBe(4);
    for (const model of EDGE_MODEL_REGISTRY) {
      expect(model.bundled).toBe(false);
      expect(model.optInRequired).toBe(true);
      expect(model.approxSizeMb).toBeGreaterThan(0);
      expect(model.approxSizeBytes).toBeGreaterThan(0);
      expect(model.minRamGb).toBeGreaterThan(0);
      expect(model.downloadStatusNote).toContain('NEXT_PUBLIC_EDGE_MODEL_BASE_URL');
    }
  });

  it('looks up specs by id and task', () => {
    expect(getEdgeModelSpec('function-gemma-270m')?.approxSizeMb).toBe(180);
    expect(getModelsForTask('semantic-rag').map((m) => m.id)).toContain('embedding-gemma-2-740m');
    expect(getModelsForTask('multimodal-scribe').map((m) => m.id)).toContain(
      'gemma-4-e2b-multimodal'
    );
  });
});

describe('model-cache-manager', () => {
  it('lists all models honestly as not-downloaded by default', async () => {
    const models = await listCachedModels();
    expect(models.length).toBe(4);
    for (const m of models) {
      expect(m.status).toBe('not-downloaded');
      expect(m.cachedBytes).toBe(0);
    }
    expect(await getTotalCachedBytes()).toBe(0);
  });

  it('returns honest error without fake progress when base URL is unset', async () => {
    const result = await downloadOptInModel('function-gemma-270m', { baseUrl: '' });
    expect(result.ok).toBe(false);
    expect(result.state.status).toBe('error');
    expect(result.error).toContain('NEXT_PUBLIC_EDGE_MODEL_BASE_URL');
    expect((await getModelCacheState('function-gemma-270m')).status).toBe('error');

    await deleteCachedModel('function-gemma-270m');
    expect((await getModelCacheState('function-gemma-270m')).status).toBe('not-downloaded');
  });
});

describe('hardware-benchmark', () => {
  it('runs real deterministic TypedArray benchmark and returns expected shape', async () => {
    const result = await runHardwareBenchmark(100);
    expect(result.iterations).toBe(100);
    expect(result.matrixSize).toBe(64);
    expect(result.durationMs).toBeGreaterThan(0);
    expect(result.opsPerSec).toBeGreaterThan(0);
    expect(typeof result.webgpuAvailable).toBe('boolean');
    expect(['high', 'mid', 'low']).toContain(result.tier);
  });
});

describe('edge-router', () => {
  it('selects litert-lm-android when native android and model cached', () => {
    const route = resolveEdgeRoute(
      'ustaz-offline',
      { ...baseCaps, isNativeCapacitor: true, platform: 'android', webgpu: false },
      DEFAULT_EDGE_PREFERENCES,
      ['gemma-4-e2b-it']
    );
    expect(route.engine).toBe('litert-lm-android');
    expect(route.modelId).toBe('gemma-4-e2b-it');
    expect(route.offlineCapable).toBe(true);
  });

  it('selects litert-lm-webgpu when webgpu available and model cached', () => {
    const route = resolveEdgeRoute(
      'semantic-rag',
      { ...baseCaps, webgpu: true },
      DEFAULT_EDGE_PREFERENCES,
      ['embedding-gemma-2-740m']
    );
    expect(route.engine).toBe('litert-lm-webgpu');
    expect(route.modelId).toBe('embedding-gemma-2-740m');
  });

  it('selects litert-wasm when no webgpu but wasm and model cached', () => {
    const route = resolveEdgeRoute(
      'mobile-actions',
      { ...baseCaps, webgpu: false, wasm: true },
      DEFAULT_EDGE_PREFERENCES,
      ['function-gemma-270m']
    );
    expect(route.engine).toBe('litert-wasm');
    expect(route.modelId).toBe('function-gemma-270m');
    expect(route.fallbackUsed).toBe(true);
  });

  it('falls back to local-deterministic when offline and no model cached', () => {
    const route = resolveEdgeRoute(
      'ustaz-offline',
      { ...baseCaps, online: false },
      DEFAULT_EDGE_PREFERENCES,
      []
    );
    expect(route.engine).toBe('local-deterministic');
    expect(route.offlineCapable).toBe(true);
  });

  it('falls back to cloud-fallback when online and no model cached', () => {
    const route = resolveEdgeRoute(
      'ustaz-offline',
      { ...baseCaps, online: true },
      DEFAULT_EDGE_PREFERENCES,
      []
    );
    expect(route.engine).toBe('cloud-fallback');
    expect(route.fallbackUsed).toBe(true);
  });

  it('respects cloud-first preference when online', () => {
    const route = resolveEdgeRoute(
      'ustaz-offline',
      { ...baseCaps, online: true, webgpu: true },
      { ...DEFAULT_EDGE_PREFERENCES, mode: 'cloud-first' },
      ['gemma-4-e2b-it']
    );
    expect(route.engine).toBe('cloud-fallback');
    expect(route.fallbackUsed).toBe(false);
  });
});
