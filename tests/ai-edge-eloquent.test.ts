import { describe, expect, test } from 'bun:test'
import {
  polishMalayDictation,
  loadPersonalDictionary,
  savePersonalDictionary,
} from '../src/lib/ai-edge/eloquent-polish'

describe('polishMalayDictation', () => {
  test('handles empty and whitespace-only input', () => {
    expect(polishMalayDictation('', 'ringkas')).toBe('')
    expect(polishMalayDictation('   \n  ', 'formal')).toBe('')
    expect(polishMalayDictation('   ', 'poin')).toBe('')
  })

  test('strips filler words and immediate stutters', () => {
    const raw = 'err umm saya saya nak kirim doa untuk emm allahyarham bin bin ali aaa'
    const result = polishMalayDictation(raw, 'ringkas')
    expect(result).toBe('Saya nak kirim doa untuk Allahyarham bin Ali.')
  })

  test('capitalizes Malay honorifics and sentences', () => {
    const raw = 'haji ahmad bin muhammad dan hajah aminah binti musa serta ustaz farid'
    const result = polishMalayDictation(raw, 'ringkas')
    expect(result).toBe('Haji Ahmad bin Muhammad dan Hajah Aminah binti Musa serta Ustaz Farid.')
  })

  test('applies personal dictionary replacements', () => {
    const raw = 'err allahyarham hj dol bin salleh dan makcik minah'
    const result = polishMalayDictation(raw, 'ringkas', {
      'hj dol': 'Haji Abdul',
      'makcik minah': 'Hajah Aminah',
    })
    expect(result).toBe('Allahyarham Haji Abdul bin Salleh dan Hajah Aminah.')
  })

  test('formats output for all three styles', () => {
    const raw = 'allahyarham haji ahmad bin ali. hajah aminah binti musa'
    expect(polishMalayDictation(raw, 'ringkas')).toBe(
      'Allahyarham Haji Ahmad bin Ali. Hajah Aminah binti Musa.',
    )
    expect(polishMalayDictation(raw, 'formal')).toBe(
      'Dengan penuh hormat, allahyarham Haji Ahmad bin Ali. Hajah Aminah binti Musa.',
    )
    expect(polishMalayDictation(raw, 'poin')).toBe(
      '- Allahyarham Haji Ahmad bin Ali\n- Hajah Aminah binti Musa',
    )
  })

  test('SSR-safe local dictionary helpers do not throw when window is absent', () => {
    expect(loadPersonalDictionary()).toEqual({})
    expect(() => savePersonalDictionary({ 'hj dol': 'Haji Abdul' })).not.toThrow()
  })
})
