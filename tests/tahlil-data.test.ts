import { describe, expect, test } from 'bun:test'
import {
  getTahlilStepsForMode,
  getStepTargetRepeat,
  buildDoaArwahArabic,
  buildDoaArwahRumi,
  buildDoaArwahTranslation,
  buildArwahPosterPayload,
} from '@/lib/tahlil-data'

describe('Tahlil & Doa Arwah Malaysia Data Engine', () => {
  test('Tahlil Ringkas is a clean subset of Tahlil Lengkap with Malaysian standard counts', () => {
    const ringkas = getTahlilStepsForMode('ringkas')
    const lengkap = getTahlilStepsForMode('lengkap')

    expect(ringkas.length).toBeGreaterThanOrEqual(8)
    expect(lengkap.length).toBeGreaterThan(ringkas.length)

    const ikhlas = ringkas.find((s) => s.id === 'al-ikhlas')
    const zikir = ringkas.find((s) => s.id === 'zikir-tahlil')
    expect(ikhlas).toBeDefined()
    expect(zikir).toBeDefined()
    expect(getStepTargetRepeat(ikhlas!, 'ringkas')).toBe(3)
    expect(getStepTargetRepeat(zikir!, 'ringkas')).toBe(10)
    expect(getStepTargetRepeat(zikir!, 'lengkap')).toBe(33)
  })

  test('adapts Arabic & Rumi Doa Arwah pronouns accurately for male, female, and plural', () => {
    expect(buildDoaArwahArabic('male')).toContain('اغْفِرْ لَهُ وَارْحَمْهُ')
    expect(buildDoaArwahArabic('female')).toContain('اغْفِرْ لَهَا وَارْحَمْهَا')
    expect(buildDoaArwahArabic('plural')).toContain('اغْفِرْ لَهُمْ وَارْحَمْهُمْ')

    expect(buildDoaArwahRumi('male')).toContain('lahu warhamhu')
    expect(buildDoaArwahRumi('female')).toContain('laha warhamha')
    expect(buildDoaArwahRumi('plural')).toContain('lahum warhamhum')
  })

  test('personalizes Doa Arwah translation and poster payload with saved arwah names', () => {
    const names = ['Allahyarham Ab Shukor bin Nawi']
    const tr = buildDoaArwahTranslation('male', names)
    expect(tr).toContain('Allahyarham Ab Shukor bin Nawi')

    const payload = buildArwahPosterPayload([{ id: '1', name: 'Allahyarham Ab Shukor bin Nawi' }], 'male')
    expect(payload.eyebrow).toBe('TAHLIL & DOA ARWAH')
    expect(payload.arabic).toContain('اغْفِرْ لَهُ')
    expect(payload.dedication).toContain('Allahyarham Ab Shukor bin Nawi')
  })
})
