/**
 * Han-character utilities shared by every consumer.
 *
 * Detection covers the CJK Unified Ideographs block plus Extension A and the
 * compatibility block — a superset of the ad-hoc checks this replaced
 * (0x4E00–0x9FFF alone, or the 㐀-鿿 range).
 */

export function isHanzi(char: string): boolean {
  const code = char.codePointAt(0);
  if (code === undefined) return false;
  return (
    (code >= 0x4e00 && code <= 0x9fff) || // CJK Unified Ideographs
    (code >= 0x3400 && code <= 0x4dbf) || // Extension A
    (code >= 0xf900 && code <= 0xfaff) || // Compatibility Ideographs
    (code >= 0x20000 && code <= 0x2ebef) // Extensions B–F
  );
}

export function hasHanzi(text: string): boolean {
  for (const ch of text) if (isHanzi(ch)) return true;
  return false;
}

/** Number of Han characters in a string (code-point aware). */
export function countHanzi(text: string): number {
  let n = 0;
  for (const ch of text) if (isHanzi(ch)) n++;
  return n;
}

/**
 * CJK Radicals Supplement forms with no Unicode decomposition that turn up
 * in pasted text in place of the characters they look like.
 */
const RADICAL_LOOKALIKES: Record<string, string> = {
  '⻓': '长', '⻔': '门', '⻢': '马', '⻅': '见', '⻋': '车', '⻉': '贝', '⻛': '风', '⻜': '飞',
  '⻚': '页', '⻥': '鱼', '⻦': '鸟', '⻰': '龙', '⻩': '黄', '⻨': '麦', '⻬': '齐', '⻮': '齿',
  '⻘': '青', '⻝': '食', '⻣': '骨', '⻤': '鬼', '⻆': '角', '⻁': '虎', '⻄': '西',
};

/**
 * The character a look-alike code point stands for: Kangxi radicals and
 * compatibility ideographs by their Unicode decomposition (⼀ → 一, ⼼ → 心),
 * radical-supplement forms by look (⻓ → 长). Anything else comes back as it is.
 */
export function normalizeHanziChar(char: string): string {
  if ((char.codePointAt(0) ?? 0) < 0x2e80) return char;
  const lookalike = RADICAL_LOOKALIKES[char];
  if (lookalike) return lookalike;
  const n = char.normalize('NFKC');
  return Array.from(n).length === 1 ? n : char;
}

/** normalizeHanziChar over a string; same length in code points. */
export function normalizeHanzi(text: string): string {
  let out = '';
  for (const ch of text) out += normalizeHanziChar(ch);
  return out;
}
