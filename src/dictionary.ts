import { getHskLevel, isHskLoaded } from './hsk';
import { isHanzi } from './hanzi';
import { READINGS } from './readings-data';

/**
 * CC-CEDICT dictionary: loading, primary-reading selection, search, and
 * related-word discovery. Data shape is the output of `zhongwen-build-cedict`:
 * an array of [simplified, traditional, pinyin, definition] tuples.
 *
 * Module-level singleton (one dictionary per app), so consuming apps can
 * re-export the call surface directly.
 */

export interface DictEntry {
  simplified: string;
  traditional: string;
  pinyin: string;
  definition: string;
}

export type DictTuple = [string, string, string, string];

// Module-level cache
let entries: DictEntry[] = [];
let lookupMap: Map<string, DictEntry[]> = new Map();
let wordSet: Set<string> = new Set();
let charIndex: Map<string, DictEntry[]> = new Map(); // character → entries containing it
let charIndexBuilt = false;
let loaded = false;
let loading: Promise<void> | null = null;

export function isDictionaryLoaded(): boolean {
  return loaded;
}

export function getWordSet(): Set<string> {
  return wordSet;
}

let _dictionaryUrl = '/cedict.json';

export function setDictionaryUrl(url: string) {
  _dictionaryUrl = url;
}

function ingest(tuples: DictTuple[]): void {
  entries = tuples.map(([simplified, traditional, pinyin, definition]) => ({
    simplified,
    traditional,
    pinyin,
    definition,
  }));

  lookupMap = new Map();
  wordSet = new Set();
  charIndex = new Map();
  charIndexBuilt = false;
  pinyinForms = [];
  pinyinFormsBuilt = false;
  lowerDefinitions = [];
  lowerDefinitionsBuilt = false;
  scriptTables = null;

  for (const entry of entries) {
    // Index by simplified
    const existing = lookupMap.get(entry.simplified);
    if (existing) {
      existing.push(entry);
    } else {
      lookupMap.set(entry.simplified, [entry]);
    }
    wordSet.add(entry.simplified);

    // Also index by traditional if different
    if (entry.traditional !== entry.simplified) {
      const existingTrad = lookupMap.get(entry.traditional);
      if (existingTrad) {
        existingTrad.push(entry);
      } else {
        lookupMap.set(entry.traditional, [entry]);
      }
      wordSet.add(entry.traditional);
    }
  }

  loaded = true;
}

/** Load from tuples directly (bundled or pre-fetched data) — no fetch. */
export function loadDictionaryData(tuples: DictTuple[]): void {
  ingest(tuples);
}

export async function loadDictionary(): Promise<void> {
  if (loaded) return;
  if (loading) return loading;

  loading = (async () => {
    const res = await fetch(_dictionaryUrl);
    const tuples: DictTuple[] = await res.json();
    ingest(tuples);
  })();

  return loading;
}

/**
 * Build the character → entries index on demand. Only the "related words"
 * feature needs it, so we skip it during the initial load to keep the main
 * thread free, and build it lazily on first use.
 */
function ensureCharIndex(): void {
  if (charIndexBuilt) return;
  charIndex = new Map();
  for (const entry of entries) {
    if (entry.simplified.length >= 2) {
      for (const char of entry.simplified) {
        const charEntries = charIndex.get(char);
        if (charEntries) {
          charEntries.push(entry);
        } else {
          charIndex.set(char, [entry]);
        }
      }
    }
  }
  charIndexBuilt = true;
}

export function getAllWords(): Set<string> {
  return wordSet;
}

// ── Scripts ──────────────────────────────────────────────────────────────────
//
// Traditional and simplified text need telling apart: a character can be a
// word of its own in one script and another word's form in the other (著 is
// zhù "to write" in simplified text and the particle 着 zhe in traditional;
// 乾 is qián in simplified, 干 gān "dry" in traditional). The tables come
// from the dictionary's own simplified/traditional pairs.

interface ScriptTables {
  /** Traditional character → the simplified one it most often stands for (著 → 着, 麽 → 么). */
  toSimplified: Map<string, string>;
  /** Characters only ever written in traditional text (為, 麼). */
  traditionalOnly: Set<string>;
  /** Characters only ever written in simplified text (为, 么). */
  simplifiedOnly: Set<string>;
}

let scriptTables: ScriptTables | null = null;

function getScriptTables(): ScriptTables {
  if (scriptTables) return scriptTables;
  const counts = new Map<string, Map<string, number>>();
  const asSimplified = new Set<string>();
  const asTraditional = new Set<string>();
  const sameForm = new Set<string>();
  for (const e of entries) {
    const s = Array.from(e.simplified);
    const t = Array.from(e.traditional);
    if (s.length !== 1 || t.length !== 1) continue;
    if (e.simplified === e.traditional) {
      sameForm.add(e.simplified);
      continue;
    }
    asSimplified.add(e.simplified);
    asTraditional.add(e.traditional);
    const forms = counts.get(e.traditional) ?? new Map<string, number>();
    forms.set(e.simplified, (forms.get(e.simplified) ?? 0) + 1);
    counts.set(e.traditional, forms);
  }
  const toSimplified = new Map<string, string>();
  for (const [char, forms] of counts) {
    toSimplified.set(char, [...forms].sort((a, b) => b[1] - a[1])[0][0]);
  }
  scriptTables = {
    toSimplified,
    traditionalOnly: new Set([...asTraditional].filter(c => !asSimplified.has(c) && !sameForm.has(c))),
    simplifiedOnly: new Set([...asSimplified].filter(c => !asTraditional.has(c) && !sameForm.has(c))),
  };
  return scriptTables;
}

export type Script = 'traditional' | 'simplified' | 'unknown';

/**
 * Which script a text is in, by whether more of its characters are only
 * ever traditional or only ever simplified. A short line can hold neither
 * (握著你的手): 'unknown'.
 */
export function textScript(text: string): Script {
  const { traditionalOnly, simplifiedOnly } = getScriptTables();
  let score = 0;
  for (const c of text) {
    if (traditionalOnly.has(c)) score++;
    else if (simplifiedOnly.has(c)) score--;
  }
  return score > 0 ? 'traditional' : score < 0 ? 'simplified' : 'unknown';
}

export function isTraditionalText(text: string): boolean {
  return textScript(text) === 'traditional';
}

/**
 * Traditional text in simplified characters, one for one, so it keeps its
 * length: 為什麼 → 为什么. For finding words and readings, not for display:
 * a character with two simplified forms (乾 is 干 and 乾) takes its usual one.
 */
export function toSimplified(text: string): string {
  const { toSimplified: map } = getScriptTables();
  let out = '';
  for (const c of text) out += map.get(c) ?? c;
  return out;
}

// ── Readings ─────────────────────────────────────────────────────────────────

// Rank a dictionary entry as a reading of its word when READINGS has no
// say: penalize proper nouns (capitalized pinyin), surnames and variant
// cross-references, and break ties toward the richer definition.
function entryScore(entry: DictEntry): number {
  let score = 0;
  const plainPinyin = entry.pinyin.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  if (/^[A-Z]/.test(plainPinyin)) score -= 8;
  if (entry.definition.startsWith('surname ')) score -= 10;
  if (/^(old |archaic )?variant of/i.test(entry.definition)) score -= 5;
  if (/^used in /i.test(entry.definition)) score -= 3;
  score += Math.min(entry.definition.length, 100) / 100;
  return score;
}

/** One entry per distinct reading, by entryScore. Tone counts, case does not. */
function scoredReadings(word: string): DictEntry[] {
  const results = lookupMap.get(word);
  if (!results || results.length === 0) return [];
  const byReading = new Map<string, DictEntry>();
  for (const entry of results) {
    const key = entry.pinyin.toLowerCase();
    const existing = byReading.get(key);
    if (!existing || entryScore(entry) > entryScore(existing)) byReading.set(key, entry);
  }
  return [...byReading.values()].sort((a, b) => entryScore(b) - entryScore(a));
}

export interface ReadingContext {
  /**
   * The word may be from traditional text (it isn't known to be simplified):
   * 著 alone is then the particle 着 (zhe), not zhù, and 乾 is 干 "dry" (gān).
   * Defaults to the word's own script, by textScript.
   */
  traditional?: boolean;
  /** A reading the surrounding words call for (只 after a number is zhī), used if the word has it. */
  prefer?: string;
}

/**
 * A word's readings, the one to show first: the context's preference, else
 * the customary one from READINGS (什 shén, 為 wèi, 好吃 hǎo chī), else the
 * best by entryScore. In traditional text only the readings of what a
 * character stands for there are candidates.
 */
function rankReadings(word: string, context?: ReadingContext): DictEntry[] {
  const readings = scoredReadings(word);
  if (readings.length < 2) return readings;
  const traditional = context?.traditional ?? textScript(word) !== 'simplified';
  const simplified = traditional ? toSimplified(word) : word;
  const narrowed = traditional ? readings.filter(e => e.simplified === simplified) : [];
  const candidates = narrowed.length ? narrowed : readings;
  let pick = candidates[0];
  for (const reading of [context?.prefer, READINGS[word], READINGS[simplified]]) {
    const hit = reading ? candidates.find(e => e.pinyin.toLowerCase() === reading) : undefined;
    if (hit) {
      pick = hit;
      break;
    }
  }
  return [pick, ...readings.filter(e => e !== pick)];
}

/**
 * Look up a word's primary entry: the reading most likely meant in running
 * text. For polyphonic words the other readings are available via
 * lookupReadings(); `context` says what the surrounding text implies.
 */
export function lookupWord(word: string, context?: ReadingContext): DictEntry | null {
  return rankReadings(word, context)[0] ?? null;
}

/**
 * All distinct pronunciations of a word, lookupWord's first, one entry per
 * reading. Tone differences count as distinct readings (好 hǎo/hào); case
 * does not (张 zhāng/Zhāng collapse to one).
 */
export function lookupReadings(word: string, context?: ReadingContext): DictEntry[] {
  return rankReadings(word, context);
}

/**
 * Look up all entries for a word.
 */
export function lookupAll(word: string): DictEntry[] {
  return lookupMap.get(word) || [];
}

/**
 * Frequency score for ranking search results (higher = more common).
 * Uses multiple heuristics since CC-CEDICT has no frequency data:
 *  - Number of definition senses (more meanings → more common)
 *  - Word length (shorter → more common)
 *  - Surname/variant/archaic penalties
 *  - Definition detail (longer definitions → better documented → more common)
 */
function computeFrequencyScore(entry: DictEntry): number {
  const def = entry.definition;
  const senses = def.split(/[;/]/).length;
  let score = senses * 10;

  // HSK words are known to be common — big boost, lower levels more common
  const hsk = getHskLevel(entry.simplified);
  if (hsk) score += (7 - hsk) * 15;

  // Shorter words are generally more common
  score += Math.max(0, 5 - entry.simplified.length) * 8;

  // Longer definitions = better documented = likely more common
  score += Math.min(def.length, 200) * 0.05;

  // Penalties for less common entries
  if (def.startsWith('surname ')) score -= 50;
  if (def.startsWith('variant of ') || def.startsWith('old variant of ')) score -= 40;
  if (def.includes('archaic') || def.includes('literary')) score -= 20;
  if (def.includes('dialect') || def.includes('slang')) score -= 10;
  if (def.startsWith('see ') && senses === 1) score -= 30; // cross-references

  return score;
}

// Sorts call the score O(n log n) times, and a broad query ranks tens of
// thousands of entries (English "a" matches ~50k), so recomputing it in the
// comparator froze search for a second. Cache it per entry instead. The score
// includes an HSK boost, so the cache starts over if the HSK data arrives
// after scores were taken.
let scoreCache = new WeakMap<DictEntry, number>();
let scoreCacheHasHsk = false;

function frequencyScore(entry: DictEntry): number {
  const hskLoaded = isHskLoaded();
  if (hskLoaded !== scoreCacheHasHsk) {
    scoreCache = new WeakMap();
    scoreCacheHasHsk = hskLoaded;
  }
  let score = scoreCache.get(entry);
  if (score === undefined) {
    score = computeFrequencyScore(entry);
    scoreCache.set(entry, score);
  }
  return score;
}

function byFrequency(a: DictEntry, b: DictEntry): number {
  return frequencyScore(b) - frequencyScore(a);
}

/**
 * Concatenate match buckets best-first, each ranked by frequency, up to
 * `limit`. A bucket is only sorted if results are still needed from it, so a
 * query whose exact matches already fill the page skips sorting the rest.
 */
function takeRanked(buckets: DictEntry[][], limit: number): DictEntry[] {
  const results: DictEntry[] = [];
  for (const bucket of buckets) {
    if (results.length >= limit) break;
    bucket.sort(byFrequency);
    for (let i = 0; i < bucket.length && results.length < limit; i++) {
      results.push(bucket[i]);
    }
  }
  return results;
}

/**
 * Find words related to the given word by shared characters.
 * Returns words that share at least one character, sorted by relevance.
 */
export function getRelatedWords(word: string, limit = 12): DictEntry[] {
  if (!word || word.length < 1) return [];

  ensureCharIndex();

  const seen = new Set<string>();
  seen.add(word); // exclude the word itself
  const candidates: { entry: DictEntry; shared: number }[] = [];

  for (const char of word) {
    const charEntries = charIndex.get(char);
    if (!charEntries) continue;
    for (const entry of charEntries) {
      if (seen.has(entry.simplified)) continue;
      seen.add(entry.simplified);
      // Counted once here rather than inside the sort comparator.
      let shared = 0;
      for (const c of entry.simplified) if (word.includes(c)) shared++;
      candidates.push({ entry, shared });
    }
  }

  // Score: shared characters + frequency
  candidates.sort((a, b) => b.shared - a.shared || byFrequency(a.entry, b.entry));

  return candidates.slice(0, limit).map(c => c.entry);
}

/**
 * Search dictionary by Chinese or English query.
 */
export function searchDictionary(query: string, limit = 50): DictEntry[] {
  if (!query.trim()) return [];

  const q = query.trim().toLowerCase();
  const isChineseQuery = isHanzi(q[0]);

  if (isChineseQuery) {
    return searchChinese(q, limit);
  } else {
    return searchEnglish(q, limit);
  }
}

function searchChinese(query: string, limit: number): DictEntry[] {
  const exact: DictEntry[] = [];
  const prefix: DictEntry[] = [];
  const contains: DictEntry[] = [];

  for (const entry of entries) {
    if (entry.simplified === query || entry.traditional === query) {
      exact.push(entry);
    } else if (entry.simplified.startsWith(query) || entry.traditional.startsWith(query)) {
      prefix.push(entry);
    } else if (entry.simplified.includes(query) || entry.traditional.includes(query)) {
      contains.push(entry);
    }
  }

  return takeRanked([exact, prefix, contains], limit);
}

// ── Pinyin search ────────────────────────────────────────────────────────────
//
// Accepts the three ways people type pinyin: tone marks (nǐhǎo, nǐ hǎo),
// tone numbers (ni3hao3, pin1yin1), and no tones at all (nihao, ni hao).
// Spaces are optional and tones may be given for only some syllables
// (ni3hao). u: and v both stand for ü, and a bare u also matches ü so that
// "lu" finds 绿 lǜ.

const TONE_MARKS: Record<string, [string, number]> = {
  ā: ['a', 1], á: ['a', 2], ǎ: ['a', 3], à: ['a', 4],
  ē: ['e', 1], é: ['e', 2], ě: ['e', 3], è: ['e', 4],
  ī: ['i', 1], í: ['i', 2], ǐ: ['i', 3], ì: ['i', 4],
  ō: ['o', 1], ó: ['o', 2], ǒ: ['o', 3], ò: ['o', 4],
  ū: ['u', 1], ú: ['u', 2], ǔ: ['u', 3], ù: ['u', 4],
  ǖ: ['ü', 1], ǘ: ['ü', 2], ǚ: ['ü', 3], ǜ: ['ü', 4],
  ń: ['n', 2], ň: ['n', 3], ǹ: ['n', 4], ḿ: ['m', 2],
};

// Per entry: pinyin with tone marks and no separators ("nǐhǎo"), and with a
// tone digit closing each syllable ("ni3hao3", neutral tone = 5). Built on
// the first pinyin search rather than at load, like the char index.
let pinyinForms: { marked: string; numbered: string }[] = [];
let pinyinFormsBuilt = false;

function ensurePinyinForms(): void {
  if (pinyinFormsBuilt) return;
  pinyinForms = entries.map(entry => {
    const syllables = entry.pinyin.toLowerCase().normalize('NFC').split(/\s+/);
    let marked = '';
    let numbered = '';
    for (const syllable of syllables) {
      let tone = 5;
      let plain = '';
      for (const ch of syllable) {
        const mark = TONE_MARKS[ch];
        if (mark) {
          tone = mark[1];
          plain += mark[0];
          marked += ch;
        } else if (/[a-zü]/.test(ch)) {
          plain += ch;
          marked += ch;
        }
      }
      // Skip punctuation-only "syllables" (·, commas in phrases).
      if (plain) numbered += plain + tone;
    }
    return { marked, numbered };
  });
  pinyinFormsBuilt = true;
}

const EXACT = 2;
const PREFIX = 1;
const NO_MATCH = 0;

function matchNumbered(query: string, target: string): number {
  let j = 0;
  for (let i = 0; i < query.length; i++) {
    const q = query[i];
    for (;;) {
      if (j >= target.length) return NO_MATCH;
      const t = target[j];
      if (q === t || (q === 'u' && t === 'ü')) { j++; break; }
      // The query left this syllable's tone out: skip over it.
      if (t >= '0' && t <= '9') { j++; continue; }
      return NO_MATCH;
    }
  }
  return /^\d*$/.test(target.slice(j)) ? EXACT : PREFIX;
}

function matchMarked(query: string, target: string): number {
  // Both are NFC letters only; every pinyin letter is a single UTF-16 unit.
  if (query.length > target.length) return NO_MATCH;
  for (let i = 0; i < query.length; i++) {
    const q = query[i];
    const t = target[i];
    if (q === t) continue;
    const [qBase, qTone] = TONE_MARKS[q] ?? [q, 0];
    const [tBase] = TONE_MARKS[t] ?? [t, 0];
    // An unmarked vowel in the query matches any tone; a marked one only its own.
    if (qTone) return NO_MATCH;
    if (qBase !== tBase && !(qBase === 'u' && tBase === 'ü')) return NO_MATCH;
  }
  return query.length === target.length ? EXACT : PREFIX;
}

/**
 * Search by pinyin, in any of the forms described above. Whole-word matches
 * come first, then words the query is the start of ("zhongg" → 中国).
 */
export function searchPinyin(query: string, limit = 50): DictEntry[] {
  const raw = query.trim().toLowerCase().normalize('NFC').replace(/u:/g, 'ü').replace(/v/g, 'ü');
  const hasMarks = [...raw].some(ch => ch in TONE_MARKS);
  const q = hasMarks
    ? raw.replace(/[^a-zü\u00c0-\u024f\u1e00-\u1eff]/g, '')
    : raw.replace(/0/g, '5').replace(/[^a-zü1-5]/g, '');
  if (!q || /^\d/.test(q)) return [];

  ensurePinyinForms();
  const exact: DictEntry[] = [];
  const prefix: DictEntry[] = [];
  for (let i = 0; i < entries.length; i++) {
    const form = pinyinForms[i];
    const result = hasMarks ? matchMarked(q, form.marked) : matchNumbered(q, form.numbered);
    if (result === EXACT) exact.push(entries[i]);
    else if (result === PREFIX) prefix.push(entries[i]);
  }

  const sortFn = (a: DictEntry, b: DictEntry) => frequencyScore(b) - frequencyScore(a);
  exact.sort(sortFn);
  // Shorter words first among prefixes, so "zhong" offers 中国 before 中华人民共和国.
  prefix.sort((a, b) => a.simplified.length - b.simplified.length || sortFn(a, b));
  return [...exact, ...prefix].slice(0, limit);
}

// Lowercased definitions, built on the first English search (like the pinyin
// forms) instead of lowercasing all 125k definitions on every search.
let lowerDefinitions: string[] = [];
let lowerDefinitionsBuilt = false;

function ensureLowerDefinitions(): void {
  if (lowerDefinitionsBuilt) return;
  lowerDefinitions = entries.map(entry => entry.definition.toLowerCase());
  lowerDefinitionsBuilt = true;
}

function searchEnglish(query: string, limit: number): DictEntry[] {
  ensureLowerDefinitions();
  const exactMatch: DictEntry[] = [];
  const startsWith: DictEntry[] = [];
  const contains: DictEntry[] = [];

  for (let i = 0; i < entries.length; i++) {
    const defLower = lowerDefinitions[i];
    // Every bucket below needs the query somewhere in the definition. Most
    // entries fail this cheap check, so only real candidates get split.
    if (!defLower.includes(query)) continue;
    const entry = entries[i];
    const segments = defLower.split(/[;/]/).map(s => s.trim());
    // Exact sense match (a definition segment is exactly the query)
    if (segments.some(s => s === query)) {
      exactMatch.push(entry);
    } else if (segments.some(s => s.startsWith(query))) {
      startsWith.push(entry);
    } else {
      contains.push(entry);
    }
  }

  return takeRanked([exactMatch, startsWith, contains], limit);
}
