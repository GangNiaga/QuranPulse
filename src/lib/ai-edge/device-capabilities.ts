import type { DeviceCapabilities } from './types';

type NavigatorWithExtras = Navigator & {
  gpu?: {
    requestAdapter?: () => Promise<unknown>;
  };
  ml?: unknown;
  deviceMemory?: number;
};

type WindowWithCapacitor = Window & {
  Capacitor?: {
    isNativePlatform?: () => boolean;
    getPlatform?: () => string;
  };
};

export async function detectDeviceCapabilities(): Promise<DeviceCapabilities> {
  const detectedAt = new Date().toISOString();
  const isBrowser = typeof window !== 'undefined' && typeof navigator !== 'undefined';

  if (!isBrowser) {
    return {
      isBrowser: false,
      isNativeCapacitor: false,
      platform: 'node',
      webgpu: false,
      webnn: false,
      wasm: typeof WebAssembly !== 'undefined',
      deviceMemoryGb: null,
      hardwareConcurrency: null,
      online: false,
      storageQuotaBytes: null,
      storageUsageBytes: null,
      detectedAt,
    };
  }

  const nav = navigator as NavigatorWithExtras;
  const win = window as WindowWithCapacitor;

  let isNativeCapacitor = false;
  let platform: DeviceCapabilities['platform'] = 'web';

  try {
    if (win.Capacitor && typeof win.Capacitor.isNativePlatform === 'function') {
      isNativeCapacitor = Boolean(win.Capacitor.isNativePlatform());
      const capPlatform =
        typeof win.Capacitor.getPlatform === 'function' ? win.Capacitor.getPlatform() : '';
      if (capPlatform === 'android') platform = 'android';
      else if (capPlatform === 'ios') platform = 'ios';
    }
  } catch {
    isNativeCapacitor = false;
  }

  let webgpu = false;
  if (nav.gpu && typeof nav.gpu.requestAdapter === 'function') {
    try {
      const adapter = await nav.gpu.requestAdapter();
      webgpu = Boolean(adapter);
    } catch {
      webgpu = false;
    }
  }

  const webnn = Boolean(nav.ml);
  const wasm = typeof WebAssembly !== 'undefined';
  const deviceMemoryGb =
    typeof nav.deviceMemory === 'number' && Number.isFinite(nav.deviceMemory)
      ? nav.deviceMemory
      : null;
  const hardwareConcurrency =
    typeof nav.hardwareConcurrency === 'number' && Number.isFinite(nav.hardwareConcurrency)
      ? nav.hardwareConcurrency
      : null;
  const online = typeof nav.onLine === 'boolean' ? nav.onLine : true;

  let storageQuotaBytes: number | null = null;
  let storageUsageBytes: number | null = null;
  if (nav.storage && typeof nav.storage.estimate === 'function') {
    try {
      const estimate = await nav.storage.estimate();
      storageQuotaBytes =
        typeof estimate.quota === 'number' && Number.isFinite(estimate.quota)
          ? estimate.quota
          : null;
      storageUsageBytes =
        typeof estimate.usage === 'number' && Number.isFinite(estimate.usage)
          ? estimate.usage
          : null;
    } catch {
      storageQuotaBytes = null;
      storageUsageBytes = null;
    }
  }

  return {
    isBrowser: true,
    isNativeCapacitor,
    platform,
    webgpu,
    webnn,
    wasm,
    deviceMemoryGb,
    hardwareConcurrency,
    online,
    storageQuotaBytes,
    storageUsageBytes,
    detectedAt,
  };
}
