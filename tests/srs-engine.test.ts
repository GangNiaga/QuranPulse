import { describe, expect, test } from 'bun:test'
import {
  createInitialSRSRecord,
  calculateNextReview,
  groupHafazanBySSM,
  type HafazanSRSItem,
} from '../src/lib/srs-engine'

describe('SRS Engine (SM-2)', () => {
  const baseDate = new Date('2026-12-26T00:00:00.000Z')

  test('createInitialSRSRecord initializes standard SM-2 defaults', () => {
    const rec = createInitialSRSRecord()
    expect(rec.repetition).toBe(0)
    expect(rec.interval).toBe(0)
    expect(rec.easinessFactor).toBe(2.5)
  })

  test('successful reviews advance intervals (1 -> 6 -> rounded EF multiple)', () => {
    const r0 = createInitialSRSRecord()

    const r1 = calculateNextReview(4, r0, baseDate)
    expect(r1.repetition).toBe(1)
    expect(r1.interval).toBe(1)
    expect(r1.easinessFactor).toBeCloseTo(2.5, 5)
    expect(r1.nextReviewDate.toISOString()).toBe('2026-12-27T00:00:00.000Z')

    const r2 = calculateNextReview(5, r1, baseDate)
    expect(r2.repetition).toBe(2)
    expect(r2.interval).toBe(6)
    expect(r2.easinessFactor).toBeCloseTo(2.6, 5)
    expect(r2.nextReviewDate.toISOString()).toBe('2027-01-01T00:00:00.000Z')

    const r3 = calculateNextReview(5, r2, baseDate)
    expect(r3.repetition).toBe(3)
    expect(r3.interval).toBe(Math.round(6 * r2.easinessFactor)) // 16
    expect(r3.easinessFactor).toBeCloseTo(2.7, 5)
  })

  test('lapse (quality < 3) resets repetition to 0 and interval to 1 day', () => {
    const learned = { repetition: 4, interval: 21, easinessFactor: 2.5 }
    const lapsed = calculateNextReview(2, learned, baseDate)

    expect(lapsed.repetition).toBe(0)
    expect(lapsed.interval).toBe(1)
    expect(lapsed.easinessFactor).toBeLessThan(2.5)
    expect(lapsed.nextReviewDate.toISOString()).toBe('2026-12-27T00:00:00.000Z')
  })

  test('easinessFactor never drops below 1.3 minimum floor', () => {
    let rec = createInitialSRSRecord()
    for (let i = 0; i < 20; i++) {
      rec = calculateNextReview(1, rec, baseDate)
    }
    expect(rec.easinessFactor).toBe(1.3)
    expect(rec.repetition).toBe(0)
    expect(rec.interval).toBe(1)
  })

  test('clamps out-of-range and fractional quality scores to [1, 5]', () => {
    const r0 = createInitialSRSRecord()
    const low = calculateNextReview(-10, r0, baseDate)
    const one = calculateNextReview(1, r0, baseDate)
    expect(low.easinessFactor).toBeCloseTo(one.easinessFactor, 6)
    expect(low.repetition).toBe(one.repetition)

    const high = calculateNextReview(99, r0, baseDate)
    const five = calculateNextReview(5, r0, baseDate)
    expect(high.easinessFactor).toBeCloseTo(five.easinessFactor, 6)
    expect(high.repetition).toBe(five.repetition)

    const rounded = calculateNextReview(3.6, r0, baseDate)
    const four = calculateNextReview(4, r0, baseDate)
    expect(rounded.easinessFactor).toBeCloseTo(four.easinessFactor, 6)
  })

  test('does not mutate input record or currentDate', () => {
    const input = createInitialSRSRecord()
    const dateCopy = baseDate.getTime()
    calculateNextReview(5, input, baseDate)
    expect(input).toEqual({ repetition: 0, interval: 0, easinessFactor: 2.5 })
    expect(baseDate.getTime()).toBe(dateCopy)
  })

  test('groupHafazanBySSM classifies items into sabaq, sabqi, and manzil', () => {
    const items: HafazanSRSItem[] = [
      { key: '1:1', surahId: 1, ayahNumber: 1, repetition: 0, interval: 0, easinessFactor: 2.5 },
      { key: '1:2', surahId: 1, ayahNumber: 2, repetition: 1, interval: 1, easinessFactor: 2.5 },
      { key: '1:3', surahId: 1, ayahNumber: 3, repetition: 2, interval: 6, easinessFactor: 2.6 },
      { key: '1:4', surahId: 1, ayahNumber: 4, repetition: 3, interval: 16, easinessFactor: 2.7 },
    ]
    const grouped = groupHafazanBySSM(items)
    expect(grouped.sabaq.map(i => i.key)).toEqual(['1:1', '1:2'])
    expect(grouped.sabqi.map(i => i.key)).toEqual(['1:3'])
    expect(grouped.manzil.map(i => i.key)).toEqual(['1:4'])
  })
})
