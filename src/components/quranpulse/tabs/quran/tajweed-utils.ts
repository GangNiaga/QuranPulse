// Inline heuristic Tajweed color-coding for Uthmani Arabic text.
// Preserves combining diacritics attached to base letters so Arabic shaping never breaks.

export type TajweedRuleKey = 'ghunnah' | 'idgham' | 'ikhfa' | 'iqlab' | 'qalqalah' | 'mad'

export interface TajweedRuleMeta {
  key: TajweedRuleKey
  label: string
  labelMs: string
  color: string
  description: string
}

export const TAJWID_RULE_LIST: TajweedRuleMeta[] = [
  { key: 'ghunnah', label: 'Ghunnah', labelMs: 'Ghunnah (Dengung)', color: '#f472b6', description: 'Nun/Mim bersabdu (نّ / مّ)' },
  { key: 'idgham', label: 'Idgham', labelMs: 'Idgham', color: '#60a5fa', description: 'Nun mati/tanwin + ي ر م ل و ن' },
  { key: 'ikhfa', label: 'Ikhfa', labelMs: 'Ikhfa', color: '#4ade80', description: 'Nun mati/tanwin + 15 huruf ikhfa' },
  { key: 'iqlab', label: 'Iqlab', labelMs: 'Iqlab', color: '#fb923c', description: 'Nun mati/tanwin + ب (mim kecil)' },
  { key: 'qalqalah', label: 'Qalqalah', labelMs: 'Qalqalah (Pantulan)', color: '#c084fc', description: 'ق ط ب ج د bersukun' },
  { key: 'mad', label: 'Mad', labelMs: 'Mad (Panjang)', color: '#facc15', description: 'Tanda mad (~ / ٰ / آ)' },
]

export const TAJWID_COLOR_MAP: Record<TajweedRuleKey, string> = {
  ghunnah: '#f472b6',
  idgham: '#60a5fa',
  ikhfa: '#4ade80',
  iqlab: '#fb923c',
  qalqalah: '#c084fc',
  mad: '#facc15',
}

export interface TajweedToken {
  text: string
  rule: TajweedRuleKey | null
}

const COMBINING_RE = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u06DF-\u06E8\u06EA-\u06ED]/
const SHADDA = '\u0651'
const SUKUN_RE = /[\u0652\u06E1]/
const TANWIN_RE = /[\u064B\u064C\u064D]/
const MAD_MARK_RE = /[\u0653\u0670\u06E4]/
const SMALL_MEEM_RE = /[\u06E2\u06ED]/

const IDGHAM_LETTERS = new Set(['ي', 'ر', 'م', 'ل', 'و', 'ن'])
const IKHFA_LETTERS = new Set(['ت', 'ث', 'ج', 'د', 'ذ', 'ز', 'س', 'ش', 'ص', 'ض', 'ط', 'ظ', 'ف', 'ق', 'ك'])
const QALQALAH_LETTERS = new Set(['ق', 'ط', 'ب', 'ج', 'د'])

interface Cluster {
  base: string
  marks: string
  full: string
}

function tokenizeClusters(text: string): Cluster[] {
  const clusters: Cluster[] = []
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (COMBINING_RE.test(ch) && clusters.length > 0) {
      clusters[clusters.length - 1].marks += ch
      clusters[clusters.length - 1].full += ch
    } else {
      clusters.push({ base: ch, marks: '', full: ch })
    }
  }
  return clusters
}

function nextLetterCluster(clusters: Cluster[], fromIndex: number): Cluster | null {
  for (let i = fromIndex + 1; i < clusters.length; i++) {
    const c = clusters[i]
    if (c.base !== ' ' && c.base !== '\u0640' && c.base !== 'ا' && c.base !== 'ٱ') {
      return c
    }
    // Skip whitespace & silent alif after tanwin? Only skip whitespace/tatweel
    if (c.base === 'ا' || c.base === 'ٱ') {
      if (clusters[fromIndex].marks.match(TANWIN_RE)) continue
      return c
    }
  }
  return null
}

/**
 * Segments an Arabic verse into runs with detected Tajweed rule highlights.
 * Note: Heuristic pattern detection based on Uthmani text marks.
 */
export function segmentTajweedText(arabicText: string): TajweedToken[] {
  if (!arabicText) return []
  const clusters = tokenizeClusters(arabicText)
  const rules: (TajweedRuleKey | null)[] = Array(clusters.length).fill(null)

  for (let i = 0; i < clusters.length; i++) {
    const c = clusters[i]
    if (!c.base || c.base === ' ') continue

    // 1. Maddah / Dagger Alif / Madd Alif (آ)
    if (c.base === 'آ' || MAD_MARK_RE.test(c.marks)) {
      rules[i] = 'mad'
      continue
    }

    // 2. Iqlab explicit small meem mark on nun/tanwin
    if (SMALL_MEEM_RE.test(c.marks)) {
      rules[i] = 'iqlab'
      continue
    }

    // 3. Ghunnah: Nun or Mim with Shadda
    if ((c.base === 'ن' || c.base === 'م') && c.marks.includes(SHADDA)) {
      rules[i] = 'ghunnah'
      continue
    }

    // 4. Nun Sakinah or Tanwin rules (Idgham / Iqlab / Ikhfa)
    const isNunSakinah = c.base === 'ن' && SUKUN_RE.test(c.marks)
    const hasTanwin = TANWIN_RE.test(c.marks)

    if (isNunSakinah || hasTanwin) {
      const next = nextLetterCluster(clusters, i)
      if (next) {
        if (next.base === 'ب') {
          rules[i] = 'iqlab'
          continue
        }
        if (IDGHAM_LETTERS.has(next.base)) {
          rules[i] = 'idgham'
          continue
        }
        if (IKHFA_LETTERS.has(next.base)) {
          rules[i] = 'ikhfa'
          continue
        }
      }
    }

    // 5. Qalqalah: ق ط ب ج د with sukun
    if (QALQALAH_LETTERS.has(c.base) && SUKUN_RE.test(c.marks)) {
      rules[i] = 'qalqalah'
      continue
    }
  }

  // Merge adjacent clusters with the same rule to keep DOM clean & preserve Arabic shaping
  const tokens: TajweedToken[] = []
  for (let i = 0; i < clusters.length; i++) {
    const rule = rules[i]
    const prev = tokens[tokens.length - 1]
    if (prev && prev.rule === rule) {
      prev.text += clusters[i].full
    } else {
      tokens.push({ text: clusters[i].full, rule })
    }
  }

  return tokens
}
