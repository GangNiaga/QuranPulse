import { describe, expect, test } from 'bun:test'
import { generateEdgeUstazAnswer } from '@/lib/ai-edge/edge-orchestrator'

/**
 * Nota determinism: dalam persekitaran bun/node tiada model cache dan
 * `detectDeviceCapabilities()` melaporkan platform 'node' (bukan Android
 * native), jadi router tidak pernah memilih enjin `litert-lm-android`.
 * Laluan native dengan itu tidak dapat diuji di sini tanpa mock — dan itu
 * berkelakuan betul: orkestrator mesti jatuh ke RAG tempatan secara senyap.
 */
describe('edge-orchestrator (F5-B — orkestrasi AI Edge Ustaz luar talian)', () => {
  test('high-sensitivity topic bypasses any model and returns referral-only', async () => {
    const res = await generateEdgeUstazAnswer('Suami saya ada sebut lafaz talak masa marah')
    expect(res.sensitivity).toBe('high')
    expect(res.engine).toBe('referral-only')
    expect(res.nativeAttempted).toBe(false)
    expect(res.rumiFiltered).toBe(false)
    expect(res.answer).toContain('ASWJ')
    expect(res.answer.length).toBeGreaterThan(0)
    expect(res.complianceNote.length).toBeGreaterThan(0)
    expect(res.reason.length).toBeGreaterThan(0)
  })

  test('normal query on non-Android device falls back to deterministic local RAG', async () => {
    const res = await generateEdgeUstazAnswer('Apakah hukum zakat pendapatan?')
    expect(res.engine).toBe('local-rag')
    expect(res.mode).toBe('offline-rag')
    expect(res.nativeAttempted).toBe(false)
    expect(res.rumiFiltered).toBe(false)
    expect(res.citations.length).toBeGreaterThan(0)
    expect(res.answer).toContain('Rujukan Fatwa')
    expect(res.sensitivity).not.toBe('high')
  })

  test('unknown query degrades honestly to referral-only without inventing rulings', async () => {
    const res = await generateEdgeUstazAnswer('quantum teleportation nebula mars 9999')
    expect(res.engine).toBe('referral-only')
    expect(res.mode).toBe('referral-only')
    expect(res.citations.length).toBe(0)
    expect(res.nativeAttempted).toBe(false)
    expect(res.answer).toContain('Tiada padanan langsung')
  })

  test('never throws and always returns a JAKIM-compliant shape', async () => {
    const res = await generateEdgeUstazAnswer('')
    expect(typeof res.answer).toBe('string')
    expect(res.answer.length).toBeGreaterThan(0)
    expect(Array.isArray(res.citations)).toBe(true)
    expect(['native', 'local-rag', 'referral-only']).toContain(res.engine)
    expect(['offline-rag', 'referral-only']).toContain(res.mode)
    expect(typeof res.complianceNote).toBe('string')
    expect(typeof res.reason).toBe('string')
  })
})