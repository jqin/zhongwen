import { isHanzi, normalizeHanzi } from './hanzi';
import { getWordSet, isDictionaryLoaded, lookupWord, textScript, toSimplified } from './dictionary';

/**
 * Segmentation: a dependency-free greedy longest-match tokenizer, a
 * dictionary-aware segmenter with pluggable word-splitting (so an app can
 * inject jieba or any other cutter), and known-word statistics.
 */

// ── Greedy longest-match ─────────────────────────────────────────────────────

export interface GreedyToken<T> {
  text: string;
  /** The dictionary value matched, or null when no word matched. */
  value: T | null;
  /** punctuation / digits / latin — grouped into one token, ignored for stats */
  neutral: boolean;
}

/**
 * Greedy longest-match segmentation against a word → value map. Consecutive
 * non-Han characters group into a single neutral token; unmatched Han
 * characters come back one per token with `value: null`.
 */
export function greedySegment<T>(
  text: string,
  dict: Map<string, T>,
  maxWordLen = 6,
): GreedyToken<T>[] {
  const chars = Array.from(text);
  const tokens: GreedyToken<T>[] = [];
  let i = 0;
  while (i < chars.length) {
    if (!isHanzi(chars[i])) {
      let j = i;
      while (j < chars.length && !isHanzi(chars[j])) j++;
      tokens.push({ text: chars.slice(i, j).join(''), value: null, neutral: true });
      i = j;
      continue;
    }
    let matched = false;
    for (let len = Math.min(maxWordLen, chars.length - i); len >= 1; len--) {
      const cand = chars.slice(i, i + len).join('');
      const value = dict.get(cand);
      if (value !== undefined) {
        tokens.push({ text: cand, value, neutral: false });
        i += len;
        matched = true;
        break;
      }
    }
    if (!matched) {
      tokens.push({ text: chars[i], value: null, neutral: false });
      i += 1;
    }
  }
  return tokens;
}

// ── Dictionary-backed segmenter ──────────────────────────────────────────────
//
// The cutter (jieba, or the built-in longest match) finds word boundaries,
// the dictionary supplies the words, and lookupWord picks each word's
// reading. Traditional text needs handling at every step:
//
// - jieba's dictionary is simplified Chinese. On traditional text it glues
//   words to their neighbours (我什麼, 有什麼) and splits words it would know
//   in simplified (為 | 什麼, 吞 | 沒), so traditional text is cut in its
//   simplified form and the cuts laid back over the original characters.
// - Text mixes the scripts (執着: traditional 執, simplified 着), so a word is
//   looked up as written and then in simplified.
// - Look-alike code points (Kangxi radicals ⼀ ⼼, radical forms ⻓) are
//   looked up as the characters they stand for; see normalizeHanzi.

export interface WordSegment {
  id: string;
  word: string;
  traditional?: string;
  pinyin: string;
  definition: string;
  isKnown: boolean; // has dictionary entry
}

/** A word cutter: splits raw text into candidate tokens (e.g. jieba's cut). */
export type WordCutter = (text: string) => string[];

let _cutter: WordCutter | null = null;

/**
 * Install the word cutter used by segmentText/getKnownWordStats — e.g.
 * inject jieba-wasm here. Without one, a greedy longest-match against the
 * loaded CEDICT dictionary is used.
 */
export function setWordCutter(cutter: WordCutter | null): void {
  _cutter = cutter;
  cache.clear();
  dictWordCache.clear();
}

const MAX_WORD_LENGTH = 6;

/**
 * Dictionary words a cutter finds where running text nearly always means
 * two: 穿着 "wearing" (chuān zhe), not the noun "attire" (chuān zhuó, the
 * only reading CC-CEDICT gives); 也更深 "deeper still" (gèng shēn), not 更深
 * "late at night" (gēng shēn); 美的 "beautiful", not the Midea brand.
 */
const SPLIT = new Set(['穿着', '穿著', '更深', '美的']);

function isWord(text: string, words: Set<string>): boolean {
  return words.has(text) || words.has(toSimplified(text));
}

/**
 * The text's words, as runs of its original characters: dictionary words
 * (as written or in simplified) or single characters. A token the cutter
 * gives that isn't a dictionary word is cut again against the dictionary,
 * longest word first, rather than read a character at a time: 一个男孩
 * reads 一个 | 男孩, 我什麼 reads 我 | 什麼.
 */
function cutText(text: string, traditional: boolean): string[] {
  const chars = Array.from(text);
  let spans: string[] = [text];
  if (_cutter) {
    const source = normalizeHanzi(text);
    spans = [];
    let at = 0;
    for (const token of _cutter(traditional ? toSimplified(source) : source)) {
      const n = Array.from(token).length;
      spans.push(chars.slice(at, at + n).join(''));
      at += n;
    }
    // The cutter's tokens should cover the text exactly; if not, keep its own cuts.
    if (at !== chars.length) spans = _cutter(text);
  }

  const words = getWordSet();
  const out: string[] = [];
  for (const span of spans) {
    const sc = Array.from(span);
    const key = normalizeHanzi(span);
    if (SPLIT.has(key)) {
      out.push(...sc);
      continue;
    }
    if (sc.length < 2 || isWord(key, words)) {
      out.push(span);
      continue;
    }
    for (let i = 0; i < sc.length;) {
      let len = Math.min(MAX_WORD_LENGTH, sc.length - i);
      while (len > 1 && !isWord(normalizeHanzi(sc.slice(i, i + len).join('')), words)) len--;
      out.push(sc.slice(i, i + len).join(''));
      i += len;
    }
  }
  return out;
}

/** Counting words: 只 after them is zhī (一只, 这只), 行 háng (几行字), 觉 jiào (一觉), 载 zǎi (千载). */
const COUNTED = /[一二两兩三四五六七八九十百千万萬几幾这這那哪每半]$/;
/** 还 before money or a debt is huán "to pay back" (还钱); elsewhere it is hái "still". */
const REPAID = /^[钱錢债債账賬书書]/;
/** 重 before coming or going back is chóng "again" (重来, 重回); elsewhere it is zhòng "heavy". */
const AGAIN = /^[来來回]/;

/** A reading the neighbouring words call for, where a character's usual one would be wrong. */
function contextReading(word: string, previous = '', next = ''): string | undefined {
  if (word === '只' && COUNTED.test(previous)) return 'zhī';
  if (word === '行' && COUNTED.test(previous)) return 'háng';
  if ((word === '觉' || word === '覺') && COUNTED.test(previous)) return 'jiào';
  if ((word === '载' || word === '載') && COUNTED.test(previous)) return 'zǎi';
  if ((word === '还' || word === '還') && REPAID.test(next)) return 'huán';
  if (word === '重' && AGAIN.test(next)) return 'chóng';
  return undefined;
}

const HAN = /\p{Script=Han}/u;

function segment(text: string): WordSegment[] {
  // Unless the text is known to be simplified, read characters the
  // traditional way: a lyric line often has nothing that gives it away.
  const script = textScript(normalizeHanzi(text));
  const traditional = script !== 'simplified';
  const tokens = cutText(text, script === 'traditional');
  const keys = tokens.map(normalizeHanzi);

  const segments: WordSegment[] = [];
  keys.forEach((key, t) => {
    const token = tokens[t];
    const context = { traditional, prefer: contextReading(key, keys[t - 1], keys[t + 1]) };
    // Words with Latin letters in them (T恤, K歌) are words too.
    const entry = HAN.test(key) ? lookupWord(key, context) ?? lookupWord(toSimplified(key), context) : null;
    if (!entry && !isHanzi(key)) {
      // Punctuation, digits and Latin text: one segment per character.
      for (const c of token) {
        segments.push({ id: `seg-${segments.length}`, word: c, pinyin: '', definition: '', isKnown: false });
      }
      return;
    }
    segments.push({
      id: `seg-${segments.length}`,
      word: token,
      traditional: entry && entry.traditional !== token ? entry.traditional : undefined,
      pinyin: entry?.pinyin ?? '',
      definition: entry?.definition ?? '',
      isKnown: !!entry,
    });
  });
  return segments;
}

// Cache for segmentation results
const cache = new Map<string, WordSegment[]>();

/** A text's words with their readings and definitions. */
export function segmentText(text: string): WordSegment[] {
  let segments = cache.get(text);
  if (!segments) {
    segments = segment(text);
    cache.set(text, segments);
  }
  return segments;
}

/**
 * Difficulty band for a text, from the reader's side:
 * - `low`    — under half the words known: heavy going, expect to look a lot up
 * - `medium` — most words known, enough gaps to still be work
 * - `high`   — reads comfortably, unknown words are the exception
 *
 * Web and mobile both colour the percentage from this, so the thresholds
 * live here and the two stay in step.
 */
export type KnownWordLevel = 'low' | 'medium' | 'high';

export function knownWordLevel(percent: number): KnownWordLevel {
  if (percent >= 80) return 'high';
  if (percent >= 50) return 'medium';
  return 'low';
}

export interface KnownWordStats {
  known: number;
  total: number;
  percent: number; // 0–100, rounded
  level: KnownWordLevel;
}

// Dictionary words of a text, in order: the segments segmentText would show
// that have an entry. Derived from the text alone, so it stays valid as the
// reader's known set changes — only the counting pass in getKnownWordStats
// re-runs. Kept apart from the segment cache, and bounded, because a library
// view scores every text in it.
const dictWordCache = new Map<string, string[]>();
const DICT_WORD_CACHE_MAX = 500;

function dictionaryWords(text: string): string[] {
  const cached = dictWordCache.get(text);
  if (cached) return cached;

  const words = (cache.get(text) ?? segment(text)).filter(s => s.isKnown).map(s => s.word);
  if (dictWordCache.size >= DICT_WORD_CACHE_MAX) {
    // Oldest insertion first — enough to keep a large library from growing
    // this cache without bound while scrolling.
    const oldest = dictWordCache.keys().next().value;
    if (oldest !== undefined) dictWordCache.delete(oldest);
  }
  dictWordCache.set(text, words);
  return words;
}

/**
 * How much of a text the reader already knows, counted the way the lesson
 * screen counts it: over dictionary words only (punctuation, digits and Latin
 * text don't count), per token, so a word weighs as often as it appears.
 *
 * Returns null until the dictionary is loaded — before that every lookup
 * misses and any text would score a misleading 0%.
 */
export function getKnownWordStats(text: string, knownWords: Set<string>): KnownWordStats | null {
  if (!isDictionaryLoaded()) return null;

  const words = dictionaryWords(text);
  if (words.length === 0) return { known: 0, total: 0, percent: 0, level: 'low' };

  let known = 0;
  for (const word of words) {
    if (knownWords.has(word)) known++;
  }
  const percent = Math.round((known / words.length) * 100);
  return { known, total: words.length, percent, level: knownWordLevel(percent) };
}

export function invalidateCache(text: string): void {
  cache.delete(text);
  dictWordCache.delete(text);
}
