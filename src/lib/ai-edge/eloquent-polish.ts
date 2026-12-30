export type PolishStyle = 'ringkas' | 'formal' | 'poin'

export const ELOQUENT_DICT_STORAGE_KEY = 'qp_eloquent_dict_v1'

const FILLER_WORDS = new Set(['err', 'umm', 'uhm', 'emm', 'aaa', 'anu', 'er', 'um', 'uh', 'eh'])

const HONORIFIC_MAP: Record<string, string> = {
  haji: 'Haji',
  hj: 'Haji',
  hajah: 'Hajah',
  hjh: 'Hajah',
  allahyarham: 'Allahyarham',
  allahyarhamah: 'Allahyarhamah',
  almarhum: 'Almarhum',
  almarhumah: 'Almarhumah',
  ustaz: 'Ustaz',
  ustazah: 'Ustazah',
  tok: 'Tok',
  tuan: 'Tuan',
  puan: 'Puan',
  encik: 'Encik',
  datuk: 'Datuk',
  dato: "Dato'",
  bin: 'bin',
  binti: 'binti',
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function normalizeSpacing(text: string): string {
  return text
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/([,.;:!?])([^\s\d.,;:!?])/g, '$1 $2')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

function stripFillersAndStutters(text: string): string {
  const tokens = text.split(/\s+/).filter(Boolean)
  const cleaned: string[] = []

  for (const token of tokens) {
    const bare = token.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '').toLowerCase()
    if (!bare) {
      if (cleaned.length > 0 && /^[,.;:!?]+$/.test(token)) {
        cleaned[cleaned.length - 1] += token
      }
      continue
    }
    if (FILLER_WORDS.has(bare)) {
      continue
    }

    const prevToken = cleaned[cleaned.length - 1]
    const prevBare = prevToken
      ? prevToken.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '').toLowerCase()
      : ''

    // Remove immediate stutter repeats such as "saya saya" or "bin bin"
    if (prevBare && prevBare === bare && !/\d/.test(bare)) {
      if (/[.,;:!?]$/.test(token) && !/[.,;:!?]$/.test(prevToken)) {
        cleaned[cleaned.length - 1] = prevToken + token.slice(-1)
      }
      continue
    }

    cleaned.push(token)
  }

  return cleaned.join(' ')
}

function applyPersonalDictionary(text: string, personalDict?: Record<string, string>): string {
  if (!personalDict) return text
  let out = text
  const entries = Object.entries(personalDict)
    .map(([k, v]) => [k.trim(), v.trim()] as const)
    .filter(([k, v]) => k.length > 0 && v.length > 0)
    .sort((a, b) => b[0].length - a[0].length)

  for (const [key, replacement] of entries) {
    const pattern = new RegExp(`\\b${escapeRegExp(key)}\\b`, 'gi')
    out = out.replace(pattern, replacement)
  }
  return out
}

function applyHonorifics(text: string): string {
  return text.replace(/\b([a-zA-Z]+)\.?(?=\s|$|[,.;:!?])/g, (match, word: string) => {
    const lower = word.toLowerCase()
    const mapped = HONORIFIC_MAP[lower]
    if (!mapped) return match
    return mapped
  })
}

function capitalizeSentences(text: string): string {
  if (!text) return ''
  let out = text.replace(/(^|[.!?]\s+)(\p{L})/gu, (_m, prefix: string, ch: string) => {
    return `${prefix}${ch.toUpperCase()}`
  })
  // Capitalize proper name immediately following honorifics or bin/binti
  const nonNameWords = new Set(['bin', 'binti', 'dan', 'serta', 'atau', 'untuk', 'yang', 'di', 'ke', 'dari', 'pada', 'dengan', 'kepada', 'bagi'])
  out = out.replace(
    /(?<=\b(?:Haji|Hajah|Allahyarham|Allahyarhamah|Almarhum|Almarhumah|Ustaz|Ustazah|Tok|Tuan|Puan|Encik|Datuk|bin|binti)\s+)(\p{L})(\p{L}*)/gu,
    (full, first: string, rest: string) => {
      const nextWord = `${first}${rest}`.toLowerCase()
      if (nonNameWords.has(nextWord)) return full
      return `${first.toUpperCase()}${rest}`
    },
  )
  // Keep "bin"/"binti" lowercase unless at start of sentence
  out = out.replace(/(?<=\S\s)(Bin|Binti)(?=\s)/g, (m) => m.toLowerCase())
  return out
}

function ensureTerminalPunctuation(text: string): string {
  if (!text) return ''
  return /[.!?]$/.test(text) ? text : `${text}.`
}

export function polishMalayDictation(
  raw: string,
  style: PolishStyle = 'ringkas',
  personalDict?: Record<string, string>,
): string {
  if (!raw || !raw.trim()) return ''

  let text = raw.replace(/[\r\n]+/g, '. ').trim()
  text = applyPersonalDictionary(text, personalDict)
  text = stripFillersAndStutters(text)
  text = applyPersonalDictionary(text, personalDict)
  text = applyHonorifics(text)
  text = normalizeSpacing(text)
  text = capitalizeSentences(text)

  if (!text) return ''

  if (style === 'poin') {
    const parts = text
      .split(/(?:[.!?]+|\s*;\s*|\s*,\s*(?=dan\s+|serta\s+|allahyarham|allahyarhamah|haji|hajah|ustaz|ustazah))/i)
      .map((part) => capitalizeSentences(normalizeSpacing(part.replace(/^\s*[-•*]\s*/, ''))))
      .filter(Boolean)

    if (parts.length === 0) return ''
    return parts.map((part) => `- ${part}`).join('\n')
  }

  if (style === 'formal') {
    const sentence = ensureTerminalPunctuation(text)
    if (/^(semoga|ya allah|al-fatihah|dengan penuh)/i.test(sentence)) {
      return sentence
    }
    return `Dengan penuh hormat, ${sentence.charAt(0).toLowerCase()}${sentence.slice(1)}`
  }

  // 'ringkas'
  return ensureTerminalPunctuation(text)
}

export function loadPersonalDictionary(): Record<string, string> {
  if (typeof window === 'undefined') return {}
  try {
    const raw = window.localStorage.getItem(ELOQUENT_DICT_STORAGE_KEY)
    if (!raw) return {}
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {}
    const result: Record<string, string> = {}
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof k === 'string' && typeof v === 'string' && k.trim() && v.trim()) {
        result[k.trim()] = v.trim()
      }
    }
    return result
  } catch {
    return {}
  }
}

export function savePersonalDictionary(dict: Record<string, string>): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(ELOQUENT_DICT_STORAGE_KEY, JSON.stringify(dict))
  } catch {
    // Ignore storage quota errors
  }
}
