import { describe, expect, test } from 'bun:test';
import {
  DUA_CATEGORIES,
  DUA_ENTRIES,
  getCategoriesByGroup,
  getDuasByCategory,
  getEmotionSearchQuery,
  searchDuasLocal,
  type DuaTabGroup,
} from '../src/lib/dua-collection-data';

describe('dua-collection-data', () => {
  test('populates all 3 tab groups with expected category counts', () => {
    const expected: Record<DuaTabGroup, number> = {
      harian: 6,
      situasi: 6,
      perasaan: 8,
    };

    for (const [group, count] of Object.entries(expected) as [DuaTabGroup, number][]) {
      expect(getCategoriesByGroup(group).length).toBe(count);
    }

    expect(DUA_CATEGORIES.length).toBe(20);
  });

  test('all 20 categories have unique IDs and non-empty metadata', () => {
    const ids = new Set<string>();
    for (const category of DUA_CATEGORIES) {
      expect(ids.has(category.id)).toBe(false);
      ids.add(category.id);
      expect(category.titleMs.trim().length).toBeGreaterThan(0);
      expect(category.accentKey.trim().length).toBeGreaterThan(0);
    }
  });

  test('contains at least 40 authentic entries and every category has at least 2 duas', () => {
    expect(DUA_ENTRIES.length).toBeGreaterThanOrEqual(40);

    for (const category of DUA_CATEGORIES) {
      expect(getDuasByCategory(category.id).length).toBeGreaterThanOrEqual(2);
    }
  });

  test('every dua entry has unique ID and non-empty Arabic, Malay translation and source', () => {
    const ids = new Set<string>();
    for (const entry of DUA_ENTRIES) {
      expect(ids.has(entry.id)).toBe(false);
      ids.add(entry.id);
      expect(entry.titleMs.trim().length).toBeGreaterThan(0);
      expect(entry.arabic.trim().length).toBeGreaterThan(0);
      expect(entry.translationMs.trim().length).toBeGreaterThan(0);
      expect(entry.source.trim().length).toBeGreaterThan(0);
    }
  });

  test('has zero Rumi transliteration markers on isQuran entries (KDN Akta 326)', () => {
    const quranEntries = DUA_ENTRIES.filter((entry) => entry.isQuran);
    expect(quranEntries.length).toBeGreaterThan(0);

    for (const entry of quranEntries) {
      // Teks Arab tidak boleh mengandungi huruf Latin (Rumi).
      expect(/[A-Za-z]/.test(entry.arabic)).toBe(false);
      // Tiada kunci transliterasi / rumi dibenarkan pada objek entri.
      expect('rumi' in entry).toBe(false);
      expect('transliteration' in entry).toBe(false);
    }
  });

  test('searchDuasLocal matches title, translation, source and Arabic text', () => {
    expect(searchDuasLocal('Istikharah').length).toBeGreaterThan(0);
    expect(searchDuasLocal('hutang').length).toBeGreaterThan(0);
    expect(searchDuasLocal('Al-Quran').length).toBeGreaterThan(0);
    expect(searchDuasLocal('حَسْبُنَا').length).toBe(1);
    expect(searchDuasLocal('   ').length).toBe(DUA_ENTRIES.length);
  });

  test('getEmotionSearchQuery returns semantic BM query for perasaan categories only', () => {
    const perasaan = getCategoriesByGroup('perasaan');
    for (const category of perasaan) {
      const query = getEmotionSearchQuery(category.id);
      expect(typeof query).toBe('string');
      expect((query ?? '').trim().length).toBeGreaterThan(5);
    }

    expect(getEmotionSearchQuery('makan-minum')).toBeNull();
    expect(getEmotionSearchQuery('tidak-wujud')).toBeNull();
  });
});
