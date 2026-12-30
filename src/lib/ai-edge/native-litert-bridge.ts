import { Capacitor, registerPlugin } from '@capacitor/core';

export interface LiteRtLmCapabilities {
  available: boolean;
  runtimeAvailable: boolean;
  reason?: string;
  deviceModel?: string;
  sdkInt?: number;
  totalRamBytes?: number;
  availableRamBytes?: number;
  freeStorageBytes?: number;
  modelDir?: string;
}

export interface LiteRtLmModelInfo {
  filename: string;
  sizeBytes: number;
  path: string;
}

export interface LiteRtLmListModelsResult {
  modelDir: string;
  models: LiteRtLmModelInfo[];
}

export interface LiteRtLmDeleteModelResult {
  deleted: boolean;
  filename: string;
}

export interface LiteRtLmInferenceRequest {
  prompt?: string;
  text?: string;
  audioPath?: string;
  imagePath?: string;
  model?: string;
}

export interface LiteRtLmInferenceResult {
  text?: string;
  embedding?: number[];
}

export interface LiteRtLmNativePlugin {
  getCapabilities(): Promise<LiteRtLmCapabilities>;
  listModels(): Promise<LiteRtLmListModelsResult>;
  deleteModel(options: { filename: string }): Promise<LiteRtLmDeleteModelResult>;
  generateText(options: LiteRtLmInferenceRequest): Promise<LiteRtLmInferenceResult>;
  embedText(options: LiteRtLmInferenceRequest): Promise<LiteRtLmInferenceResult>;
  transcribeAudio(options: LiteRtLmInferenceRequest): Promise<LiteRtLmInferenceResult>;
  analyzeImage(options: LiteRtLmInferenceRequest): Promise<LiteRtLmInferenceResult>;
}

const isNativeAndroid = (): boolean => {
  if (typeof window === 'undefined') {
    return false;
  }
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
};

const webFallback: LiteRtLmNativePlugin = {
  async getCapabilities() {
    return {
      available: false,
      runtimeAvailable: false,
      reason: 'web-platform',
    };
  },
  async listModels() {
    return {
      modelDir: '',
      models: [],
    };
  },
  async deleteModel({ filename }) {
    return {
      deleted: false,
      filename,
    };
  },
  async generateText() {
    throw Object.assign(new Error('LiteRT-LM native runtime is unavailable on web.'), {
      code: 'RUNTIME_UNAVAILABLE',
    });
  },
  async embedText() {
    throw Object.assign(new Error('LiteRT-LM native runtime is unavailable on web.'), {
      code: 'RUNTIME_UNAVAILABLE',
    });
  },
  async transcribeAudio() {
    throw Object.assign(new Error('LiteRT-LM native runtime is unavailable on web.'), {
      code: 'RUNTIME_UNAVAILABLE',
    });
  },
  async analyzeImage() {
    throw Object.assign(new Error('LiteRT-LM native runtime is unavailable on web.'), {
      code: 'RUNTIME_UNAVAILABLE',
    });
  },
};

export const LiteRtLm = registerPlugin<LiteRtLmNativePlugin>('LiteRtLm', {
  web: () => Promise.resolve(webFallback),
});

export function getLiteRtLmBridge(): LiteRtLmNativePlugin {
  if (!isNativeAndroid()) {
    return webFallback;
  }
  return LiteRtLm;
}
