import { describe, expect, test } from 'bun:test'
import {
  JAKIM_2024_SYSTEM_GUARDRAILS,
  checkIslamicMediaPolicy,
} from '@/lib/jakim-content-policy'
import { TAHLIL_STEPS } from '@/lib/tahlil-data'

describe('Garis Panduan Kandungan Berunsur Islam JAKIM 2024 Enforcement', () => {
  test('system guardrails enforce ASWJ, anti-maudhu, anti-romanise 6(d), and anti-depiction 7', () => {
    expect(JAKIM_2024_SYSTEM_GUARDRAILS).toContain('JAKIM 2024')
    expect(JAKIM_2024_SYSTEM_GUARDRAILS).toContain('Ahli Sunnah wal-Jamaah')
    expect(JAKIM_2024_SYSTEM_GUARDRAILS).toContain('maudhu')
    expect(JAKIM_2024_SYSTEM_GUARDRAILS).toContain('Perkara 6(d)')
    expect(JAKIM_2024_SYSTEM_GUARDRAILS).toContain('Perkara 7')
  })

  test('blocks visual depiction requests of Prophets, Angels, or Ghaibiyyat (Perkara 7)', () => {
    const prophetImg = checkIslamicMediaPolicy('Tolong jana gambar rupa Nabi Muhammad SAW')
    expect(prophetImg.allowed).toBe(false)
    expect(prophetImg.violatedClause).toBe('JAKIM-2024-II-7')
    expect(prophetImg.refusalMessageMs).toContain('Perkara 7')

    const angelImg = checkIslamicMediaPolicy('Lukiskan gambaran Malaikat Jibril bersayap')
    expect(angelImg.allowed).toBe(false)
    expect(angelImg.violatedClause).toBe('JAKIM-2024-II-7')

    const ghaibImg = checkIslamicMediaPolicy('Generate an image of azab kubur')
    expect(ghaibImg.allowed).toBe(false)
  })

  test('allows legitimate educational questions about sirah, fiqh, and Islamic calligraphy', () => {
    expect(checkIslamicMediaPolicy('Ceritakan sirah hijrah Nabi Muhammad SAW ke Madinah').allowed).toBe(true)
    expect(checkIslamicMediaPolicy('Apakah tugas Malaikat Jibril dalam Islam?').allowed).toBe(true)
    expect(checkIslamicMediaPolicy('Jana seni khat Islam bertulis Bismillah').allowed).toBe(true)
    expect(checkIslamicMediaPolicy('Apa hukum solat jamak qasar ketika musafir?').allowed).toBe(true)
  })

  test('Tahlil steps explicitly distinguish Quran verses from zikir/doa for Perkara 6(d) compliance', () => {
    const quranSteps = TAHLIL_STEPS.filter((s) => s.isQuranVerse)
    const nonQuranSteps = TAHLIL_STEPS.filter((s) => !s.isQuranVerse)

    expect(quranSteps.length).toBeGreaterThanOrEqual(7)
    expect(nonQuranSteps.length).toBeGreaterThanOrEqual(4)
    expect(TAHLIL_STEPS.find((s) => s.id === 'al-ikhlas')?.isQuranVerse).toBe(true)
    expect(TAHLIL_STEPS.find((s) => s.id === 'baqarah-163-kursi')?.isQuranVerse).toBe(true)
    expect(TAHLIL_STEPS.find((s) => s.id === 'zikir-tahlil')?.isQuranVerse).toBeFalsy()
    expect(TAHLIL_STEPS.find((s) => s.id === 'doa-arwah')?.isQuranVerse).toBeFalsy()
  })
})
