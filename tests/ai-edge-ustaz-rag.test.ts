import { describe, expect, test } from 'bun:test'
import {
  generateOfflineUstazAnswer,
  buildEdgeSystemPrompt,
} from '@/lib/ai-edge/ustaz-offline-rag'

describe('ustaz-offline-rag (strict local RAG)', () => {
  test('matches a known fatwa query with official citation', () => {
    const res = generateOfflineUstazAnswer('Apakah hukum zakat pendapatan?')
    expect(res.mode).toBe('offline-rag')
    expect(res.citations.length).toBeGreaterThan(0)
    expect(res.answer).toContain('Rujukan Fatwa')
    expect(res.citations.some((c) => Boolean(c.url && c.url.startsWith('https://')))).toBe(true)
    expect(res.complianceNote).toContain('Mod Luar Talian')
  })

  test('matches a known hadith query from MyHadith collection', () => {
    const res = generateOfflineUstazAnswer('niat')
    expect(res.mode).toBe('offline-rag')
    expect(res.citations.length).toBeGreaterThan(0)
    expect(res.citations.some((c) => c.title.toLowerCase().includes('niat'))).toBe(true)
    expect(res.answer).toContain('MyHadith')
  })

  test('flags high-sensitivity talak and faraid queries with ASWJ Syafi\'i referral links', () => {
    const talakRes = generateOfflineUstazAnswer('Suami saya ada sebut lafaz talak masa marah')
    expect(talakRes.sensitivity).toBe('high')
    expect(talakRes.answer).toContain('ASWJ')
    expect(talakRes.answer).toContain('https://muftiwp.gov.my')
    expect(talakRes.answer).toContain('https://e-smaf.islam.gov.my')

    const faraidRes = generateOfflineUstazAnswer('Cara pembahagian faraid harta pusaka ayah')
    expect(faraidRes.sensitivity).toBe('high')
    expect(faraidRes.answer).toContain('https://muftiwp.gov.my')
    expect(faraidRes.answer).toContain('https://e-smaf.islam.gov.my')
  })

  test('returns honest referral-only for unknown query without inventing rulings', () => {
    const res = generateOfflineUstazAnswer('quantum teleportation nebula mars 9999')
    expect(res.mode).toBe('referral-only')
    expect(res.citations.length).toBe(0)
    expect(res.answer).toContain('Tiada padanan langsung')
    expect(res.answer).toContain('https://muftiwp.gov.my')
    expect(res.answer).toContain('https://e-smaf.islam.gov.my')
  })

  test('buildEdgeSystemPrompt enforces strict RAG grounding and zero Rumi rule', () => {
    const rag = generateOfflineUstazAnswer('talak')
    const prompt = buildEdgeSystemPrompt(rag)
    expect(prompt).toContain('STRICT RAG')
    expect(prompt).toContain('Gemma 4 E2B')
    expect(prompt).toContain('transliterasi Rumi')
    expect(prompt).toContain('https://muftiwp.gov.my')
    expect(prompt).toContain('https://e-smaf.islam.gov.my')
  })
})
