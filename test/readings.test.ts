import { beforeAll, afterEach, describe, expect, it } from 'vitest';
import {
  loadDictionaryData,
  lookupWord,
  lookupReadings,
  textScript,
  toSimplified,
  type DictTuple,
} from '../src/dictionary';
import { segmentText, setWordCutter, getKnownWordStats } from '../src/segment';
import { normalizeHanzi } from '../src/hanzi';

// Definitions as CC-CEDICT words them: the rare reading often has the longer
// one, so "longest definition wins" alone picks it.
const DATA: DictTuple[] = [
  ['什', '什', 'shén', 'what'],
  ['什', '什', 'shí', 'ten (used in fractions, writing checks etc); assorted; miscellaneous'],
  ['么', '麼', 'me', 'suffix, used to form interrogative 什麼|什么'],
  ['么', '麼', 'ma', 'interrogative final particle'],
  ['么', '么', 'yāo', 'youngest; most junior; tiny; one (unambiguous spoken form when spelling out numbers)'],
  ['什么', '什麼', 'shén me', 'what?; something; anything'],
  ['为', '為', 'wéi', 'as (in the capacity of); to take sth as; to act as; to serve as; to behave as; to become'],
  ['为', '為', 'wèi', 'because of; for; to'],
  ['为什么', '為什麼', 'wèi shén me', 'why?; for what reason?'],
  ['着', '著', 'zhe', 'aspect particle indicating action in progress'],
  ['着', '著', 'zháo', 'to touch; to come in contact with; to feel; to be affected by; to catch fire'],
  ['著', '著', 'zhù', 'to make known; to show; to prove; to write; book; outstanding'],
  ['著名', '著名', 'zhù míng', 'famous; noted; well-known; celebrated'],
  ['干', '乾', 'gān', 'dry; clean; in vain; dried food'],
  ['乾', '乾', 'qián', 'surname Qian; one of the Eight Trigrams 八卦[ba1 gua4], symbolizing heaven'],
  ['衣服', '衣服', 'yī fu', 'clothes; CL:件[jian4],套[tao4]'],
  ['了', '了', 'le', '(completed action marker)'],
  ['了', '了', 'liǎo', 'to finish; to achieve; variant of 瞭'],
  ['我', '我', 'wǒ', 'I; me; my'],
  ['也', '也', 'yě', 'also; too'],
  ['不要', '不要', 'bù yào', "don't!; must not"],
  ['好吃', '好吃', 'hào chī', 'to be fond of eating; to be gluttonous'],
  ['好吃', '好吃', 'hǎo chī', 'tasty; delicious'],
  ['只', '只', 'zhǐ', 'only; merely; just'],
  ['只', '隻', 'zhī', 'classifier for birds and certain animals, one of a pair, some utensils, vessels etc'],
  ['一', '一', 'yī', 'one; single; a (article); as soon as; entire; whole; all; throughout'],
  ['猫', '貓', 'māo', 'cat'],
  ['还', '還', 'hái', 'still; still in progress; still more; yet; even more'],
  ['还', '還', 'huán', 'to pay back; to return'],
  ['钱', '錢', 'qián', 'coin; money'],
  ['要', '要', 'yào', 'to want; to need'],
  ['执', '執', 'zhí', 'to execute; to carry out; to grasp'],
  ['执着', '執著', 'zhí zhuó', 'to be strongly attached to; persistent'],
  ['笑', '笑', 'xiào', 'to laugh; to smile'],
  ['心', '心', 'xīn', 'heart; mind'],
  ['的', '的', 'de', 'of; ~\'s (possessive particle)'],
  ['脏', '臟', 'zàng', 'viscera; (anatomy) organ'],
  ['脏', '髒', 'zāng', 'dirty; filthy; to get (sth) dirty'],
];

beforeAll(() => {
  loadDictionaryData(DATA);
});

afterEach(() => {
  setWordCutter(null);
});

describe('readings', () => {
  it('gives a character standing alone its customary reading, not the longest-defined one', () => {
    expect(lookupWord('什')!.pinyin).toBe('shén');
    expect(lookupWord('为')!.pinyin).toBe('wèi');
    expect(lookupWord('為')!.pinyin).toBe('wèi');
    expect(lookupWord('么')!.pinyin).toBe('me');
  });

  it('reads a merged simplified character by its standalone sense', () => {
    expect(lookupWord('脏')!.pinyin).toBe('zāng');
  });

  it('gives words their everyday reading', () => {
    expect(lookupWord('好吃')!.pinyin).toBe('hǎo chī');
  });

  it('puts the chosen reading first in lookupReadings and keeps the rest', () => {
    expect(lookupReadings('什').map(e => e.pinyin)).toEqual(['shén', 'shí']);
  });

  it('reads 著 as the particle 着 alone, but keeps the word 著名', () => {
    expect(lookupWord('著')!.pinyin).toBe('zhe');
    expect(lookupWord('著名')!.pinyin).toBe('zhù míng');
  });

  it('takes a reading the context asks for', () => {
    expect(lookupWord('只')!.pinyin).toBe('zhǐ');
    expect(lookupWord('只', { prefer: 'zhī' })!.pinyin).toBe('zhī');
  });

  it('reads a character as what it stands for in traditional text', () => {
    expect(lookupWord('乾', { traditional: true })!.pinyin).toBe('gān');
    expect(lookupWord('乾', { traditional: false })!.pinyin).toBe('qián');
  });
});

describe('scripts', () => {
  it('tells traditional from simplified text, and says when it cannot', () => {
    expect(textScript('為什麼')).toBe('traditional');
    expect(textScript('为什么')).toBe('simplified');
    expect(textScript('我也')).toBe('unknown');
  });

  it('converts traditional characters one for one', () => {
    expect(toSimplified('為什麼')).toBe('为什么');
    expect(toSimplified('我')).toBe('我');
  });

  it('normalizes look-alike code points', () => {
    expect(normalizeHanzi('⼼⻓')).toBe('心长');
  });
});

describe('segmentText', () => {
  it('cuts traditional text in simplified and lays the cuts over the original', () => {
    const seen: string[] = [];
    // A jieba-like cutter that knows only simplified text.
    setWordCutter(text => {
      seen.push(text);
      return text === '为什么' ? ['为什么'] : Array.from(text);
    });
    const segs = segmentText('為什麼');
    expect(seen).toEqual(['为什么']);
    expect(segs.map(s => [s.word, s.pinyin])).toEqual([['為什麼', 'wèi shén me']]);
  });

  it('cuts a token that is not a word against the dictionary instead of into characters', () => {
    setWordCutter(() => ['我什么', '也', '不要']);
    expect(segmentText('我什么也不要').map(s => s.word)).toEqual(['我', '什么', '也', '不要']);
  });

  it('reads 著 in traditional text as zhe, 乾 as gān', () => {
    expect(segmentText('衣服乾了').map(s => s.pinyin)).toEqual(['yī fu', 'gān', 'le']);
  });

  it('looks up mixed-script words in simplified', () => {
    const segs = segmentText('笑我的執着');
    expect(segs.map(s => s.word)).toEqual(['笑', '我', '的', '執着']);
    expect(segs[3].pinyin).toBe('zhí zhuó');
  });

  it('reads look-alike code points as the characters they stand for', () => {
    expect(segmentText('我的⼼').map(s => s.pinyin)).toEqual(['wǒ', 'de', 'xīn']);
  });

  it('chooses readings from the neighbouring words', () => {
    expect(segmentText('一只猫').map(s => s.pinyin)).toEqual(['yī', 'zhī', 'māo']);
    expect(segmentText('还要还钱').map(s => s.pinyin)).toEqual(['hái', 'yào', 'huán', 'qián']);
  });

  it('counts known words over the same segments it shows', () => {
    const stats = getKnownWordStats('笑我的執着', new Set(['執着', '我']));
    expect(stats).toMatchObject({ known: 2, total: 4 });
  });
});
