#!/usr/bin/env node
/**
 * Builds src/readings-data.ts: the reading to show for a word
 * the dictionary gives several (多音字 and 多音词).
 *
 * CC-CEDICT lists readings in no particular order, and breaking the tie
 * toward the longest definition picks rare ones: 什 shí
 * ("ten"), 為 wéi, 雨 yù, 好吃 hào chī ("gluttonous"), 告诉 gào sù ("to press
 * charges"), 金子 jīn zǐ (a Japanese surname).
 *
 * Single characters: Unihan's kMandarin field, each character's most
 * customary reading, corrected by CHAR_OVERRIDES where a character standing
 * alone in a sentence is mostly a particle or another everyday sense.
 * Words: WORD_READINGS, reviewed by hand against pinyin-pro and the HSK lists
 * for every multi-character word whose current pick looked wrong.
 *
 * Reads a dictionary built by bin/build-cedict.mjs; needs `unzip` on the PATH:
 *   node bin/build-cedict.mjs /tmp/cedict.json
 *   node scripts/build-readings.mjs /tmp/cedict.json
 * then rebuild dist/ (pnpm build) and commit both.
 */

import https from 'node:https';
import path from 'node:path';
import fs from 'node:fs';
import os from 'node:os';
import { execFileSync } from 'node:child_process';

const DICT_PATH = path.resolve(process.argv[2] ?? 'cedict.json');
const OUT_PATH = new URL('../src/readings-data.ts', import.meta.url).pathname;
const UNIHAN_URL = 'https://www.unicode.org/Public/UCD/latest/ucd/Unihan.zip';

/**
 * Readings to use instead of Unihan's. Unihan cites a character on its own
 * (得 dé, 啊 ā, 长 zhǎng); in a sentence the same character alone is mostly
 * the particle or the everyday sense.
 */
const CHAR_OVERRIDES = {
  // Particles and interjections: neutral tone in running text.
  的: 'de', 地: 'de', 得: 'de', 了: 'le', 着: 'zhe',
  吗: 'ma', 嗎: 'ma', 吧: 'ba', 呢: 'ne', 嘛: 'ma',
  啊: 'a', 呀: 'ya', 啦: 'la', 哇: 'wa', 喔: 'o', 哦: 'o', 耶: 'ye',
  哟: 'yo', 喲: 'yo', 唷: 'yo', 啰: 'luo', 囉: 'luo', 喽: 'lou', 嘍: 'lou',
  咯: 'lo', 呐: 'na', 吶: 'na', 哩: 'li',
  么: 'me', 麼: 'me', 麽: 'me',
  // The everyday sense over the one Unihan cites.
  长: 'cháng', 長: 'cháng', // long (长大 zhǎng dà is a word of its own)
  妳: 'nǐ', //  you (Taiwan, to a woman), not nǎi "breast"
  弹: 'tán', 彈: 'tán', // to play (an instrument), not dàn "bullet"
  晃: 'huàng', // to sway
  // A simplified character standing for two traditional ones: Unihan cites
  // the reading that lives in compounds, which have entries of their own.
  脏: 'zāng', // dirty (髒); zàng "organ" (臟) is in 心脏, 内脏
  划: 'huá', 劃: 'huá', // to scratch, to row; huà is in 计划, 规划
  尽: 'jìn', // to use up (盡); jǐn (儘) is in 尽管, 尽量
  藉: 'jiè', // by means of (藉著); jí is in 狼藉
  漂: 'piāo', // to float
  泊: 'bó', // to moor
  削: 'xiāo', // to peel
  拓: 'tuò', // to open up
  裳: 'cháng', // skirt (衣裳 yī shang is a word of its own)
  著: 'zhe', // the particle 着, as Taiwan writes it and as many simplified lyrics do (著名 zhù míng is a word)
  曲: 'qǔ', // song, tune (曲：作曲者 in song credits; 弯曲 wān qū is a word)
  刹: 'chà', 剎: 'chà', // an instant (一刹; 刹车 shā chē is a word)
  哄: 'hǒng', // to coax (哄我; 起哄 qǐ hòng is a word)
  铺: 'pū', 鋪: 'pū', // to spread (铺开; 店铺 diàn pù is a word)
};

/** Words, by simplified form: the everyday reading where the dictionary's first pick is a rare one. */
const WORD_READINGS = {
  // Common words whose pick was a rare sense.
  好吃: 'hǎo chī', 好玩: 'hǎo wán', 告诉: 'gào su', 大夫: 'dài fu', 妻子: 'qī zi',
  本事: 'běn shi', 金子: 'jīn zi', 管子: 'guǎn zi', 虾子: 'xiā zi', 孙子: 'sūn zi',
  小子: 'xiǎo zi', 狮子: 'shī zi', 单子: 'dān zi', 老子: 'lǎo zi', 个头: 'gè tóu',
  人家: 'rén jia', 出息: 'chū xi', 媳妇: 'xí fu', 媳妇儿: 'xí fu r', 花儿: 'huā r',
  同行: 'tóng xíng', 朝阳: 'zhāo yáng', 天台: 'tiān tái', 起来: 'qǐ lai', 出来: 'chū lái',
  当时: 'dāng shí', 当天: 'dāng tiān', 当日: 'dāng rì', 当晚: 'dāng wǎn', 当夜: 'dāng yè',
  当月: 'dāng yuè', 正当: 'zhèng dāng', 得了: 'dé le', 回回: 'huí huí', 咚咚: 'dōng dōng',
  咱家: 'zán jiā', 不差: 'bù chà', 较差: 'jiào chà', 中式: 'zhōng shì', 分子: 'fēn zǐ',
  卵子: 'luǎn zǐ', 受累: 'shòu lèi', 负累: 'fù lèi', 落空: 'luò kōng', 空地: 'kòng dì',
  省事: 'shěng shì', 澄清: 'chéng qīng', 裁缝: 'cái feng', 粘连: 'nián lián', 散落: 'sàn luò',
  播种: 'bō zhǒng', 斗牛: 'dòu niú', 神曲: 'shén qǔ', 明朝: 'míng cháo', 大都: 'dà dōu',
  厚薄: 'hòu báo', 尽数: 'jìn shù', 悉数: 'xī shù', 两相: 'liǎng xiāng', 小儿: 'xiǎo ér',
  摩挲: 'mó suō', 字帖: 'zì tiè', 片头: 'piàn tóu', 发卡: 'fà qiǎ', 行会: 'háng huì',
  车行: 'chē háng', 历数: 'lì shǔ', 频数: 'pín shù', 杆子: 'gān zi', 准头: 'zhǔn tou',
  垫圈: 'diàn quān', 难兄难弟: 'nàn xiōng nàn dì', 露点: 'lù diǎn', 外传: 'wài zhuàn',
  串行: 'chuàn xíng', 散光: 'sǎn guāng', 散钱: 'sàn qián', 手卷: 'shǒu juàn',
  定当: 'dìng dāng', 得中: 'dé zhōng', 取模: 'qǔ mó', 测度: 'cè dù', 正角: 'zhèng jiǎo',
  唱喏: 'chàng nuò', 蒙药: 'méng yào', 阑槛: 'lán kǎn', 转文: 'zhuǎn wén',
};

function download(url) {
  return new Promise((resolve, reject) => {
    https.get(url, res => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        download(res.headers.location).then(resolve, reject);
        return;
      }
      if (res.statusCode !== 200) return reject(new Error(`HTTP ${res.statusCode} for ${url}`));
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => resolve(Buffer.concat(chunks)));
      res.on('error', reject);
    }).on('error', reject);
  });
}

async function main() {
  if (!fs.existsSync(DICT_PATH)) throw new Error(`${DICT_PATH} is missing: build it with bin/build-cedict.mjs`);
  const dict = JSON.parse(fs.readFileSync(DICT_PATH, 'utf8'));

  console.log('Downloading Unihan…');
  const zip = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'unihan-')), 'Unihan.zip');
  fs.writeFileSync(zip, await download(UNIHAN_URL));
  const readingsTxt = execFileSync('unzip', ['-p', zip, 'Unihan_Readings.txt'], { maxBuffer: 64 << 20 }).toString('utf8');

  const customary = new Map();
  for (const line of readingsTxt.split('\n')) {
    const m = line.match(/^U\+([0-9A-F]+)\tkMandarin\t(.+)$/);
    // Two values are the mainland and the Taiwan reading: take the first.
    if (m) customary.set(String.fromCodePoint(parseInt(m[1], 16)), m[2].split(' ')[0].normalize('NFC'));
  }

  // Every reading the dictionary gives each single character, under both its forms.
  const readings = new Map();
  for (const [simplified, traditional, pinyin] of dict) {
    for (const form of new Set([simplified, traditional])) {
      if (Array.from(form).length !== 1) continue;
      if (!readings.has(form)) readings.set(form, new Set());
      readings.get(form).add(pinyin.toLowerCase().normalize('NFC'));
    }
  }

  const table = {};
  for (const [char, set] of readings) {
    if (set.size < 2) continue;
    const pick = CHAR_OVERRIDES[char] ?? customary.get(char);
    if (pick && set.has(pick)) table[char] = pick;
  }
  for (const [char, reading] of Object.entries(CHAR_OVERRIDES)) {
    if (!readings.get(char)?.has(reading)) console.warn(`Override ${char} ${reading} is not one of its dictionary readings`);
  }

  // Words go in under both their forms, for traditional text.
  const found = new Set();
  for (const [simplified, traditional, pinyin] of dict) {
    const reading = WORD_READINGS[simplified];
    if (!reading || pinyin.toLowerCase().normalize('NFC') !== reading) continue;
    table[simplified] = reading;
    table[traditional] = reading;
    found.add(simplified);
  }
  for (const [word, reading] of Object.entries(WORD_READINGS)) {
    if (!found.has(word)) console.warn(`Word ${word} ${reading} is not one of its dictionary readings`);
  }

  const entries = Object.entries(table).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const lines = entries.map(([c, r]) => `  '${c}': '${r}',`);
  fs.writeFileSync(OUT_PATH, `// Generated by scripts/build-readings.mjs — do not edit by hand.
// The reading to show for a word the dictionary gives several: for single
// characters Unihan's most customary reading with that script's overrides,
// for words the script's reviewed list. Keys in both scripts.
export const READINGS: Record<string, string> = {
${lines.join('\n')}
};
`);
  console.log(`Wrote ${entries.length} readings to ${path.relative(process.cwd(), OUT_PATH)}`);
}

await main();
