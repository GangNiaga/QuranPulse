import type { BenchmarkResult } from './types';

function nowMs(): number {
  if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
    return performance.now();
  }
  return Date.now();
}

async function checkWebGpuPresence(): Promise<boolean> {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as Navigator & {
    gpu?: { requestAdapter?: () => Promise<unknown> };
  };
  if (!nav.gpu || typeof nav.gpu.requestAdapter !== 'function') return false;
  try {
    const adapter = await nav.gpu.requestAdapter();
    return Boolean(adapter);
  } catch {
    return false;
  }
}

export async function runHardwareBenchmark(iterations = 250): Promise<BenchmarkResult> {
  const safeIterations = Math.max(10, Math.min(2000, Math.floor(iterations)));
  const matrixSize = 64;
  const a = new Float32Array(matrixSize);
  const b = new Float32Array(matrixSize);

  for (let i = 0; i < matrixSize; i += 1) {
    a[i] = (i + 1) * 0.03125;
    b[i] = (matrixSize - i) * 0.015625;
  }

  const start = nowMs();
  let checksum = 0;

  for (let iter = 0; iter < safeIterations; iter += 1) {
    let dot = 0;
    for (let i = 0; i < matrixSize; i += 1) {
      dot += a[i] * b[i];
    }
    checksum += dot;
  }

  const rawDuration = nowMs() - start;
  const durationMs = Math.max(rawDuration, 0.01);
  const opsPerSec = Math.round((safeIterations * matrixSize * 2) / (durationMs / 1000));
  const webgpuAvailable = await checkWebGpuPresence();

  let tier: BenchmarkResult['tier'] = 'low';
  if (webgpuAvailable && opsPerSec >= 5_000_000) {
    tier = 'high';
  } else if (opsPerSec >= 2_000_000) {
    tier = 'mid';
  }

  return {
    durationMs: Number(durationMs.toFixed(3)),
    iterations: safeIterations,
    matrixSize,
    opsPerSec,
    checksum: Number(checksum.toFixed(4)),
    webgpuAvailable,
    tier,
    measuredAt: new Date().toISOString(),
  };
}
