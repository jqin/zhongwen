"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/index.ts
var src_exports = {};
__export(src_exports, {
  HSK_COLORS: () => HSK_COLORS,
  MIN_EASE: () => MIN_EASE,
  START_EASE: () => START_EASE,
  applyRating: () => applyRating,
  applyTone: () => applyTone,
  countHanzi: () => countHanzi,
  getAllWords: () => getAllWords,
  getHskLevel: () => getHskLevel,
  getKnownWordStats: () => getKnownWordStats,
  getRelatedWords: () => getRelatedWords,
  getWordSet: () => getWordSet,
  greedySegment: () => greedySegment,
  hasHanzi: () => hasHanzi,
  invalidateCache: () => invalidateCache,
  isDictionaryLoaded: () => isDictionaryLoaded,
  isHanzi: () => isHanzi,
  isHskLoaded: () => isHskLoaded,
  isTraditionalText: () => isTraditionalText,
  knownWordLevel: () => knownWordLevel,
  loadDictionary: () => loadDictionary,
  loadDictionaryData: () => loadDictionaryData,
  loadHsk: () => loadHsk,
  loadHskData: () => loadHskData,
  lookupAll: () => lookupAll,
  lookupReadings: () => lookupReadings,
  lookupWord: () => lookupWord,
  newCard: () => newCard,
  normalizeHanzi: () => normalizeHanzi,
  normalizeHanziChar: () => normalizeHanziChar,
  numberedToMarks: () => numberedToMarks,
  previewInterval: () => previewInterval,
  searchDictionary: () => searchDictionary,
  searchPinyin: () => searchPinyin,
  segmentText: () => segmentText,
  setDictionaryUrl: () => setDictionaryUrl,
  setHskUrl: () => setHskUrl,
  setWordCutter: () => setWordCutter,
  sm2: () => sm2,
  stripTones: () => stripTones,
  textScript: () => textScript,
  toSimplified: () => toSimplified,
  zipPinyin: () => zipPinyin
});
module.exports = __toCommonJS(src_exports);

// src/hanzi.ts
function isHanzi(char) {
  const code = char.codePointAt(0);
  if (code === void 0) return false;
  return code >= 19968 && code <= 40959 || // CJK Unified Ideographs
  code >= 13312 && code <= 19903 || // Extension A
  code >= 63744 && code <= 64255 || // Compatibility Ideographs
  code >= 131072 && code <= 191471;
}
function hasHanzi(text) {
  for (const ch of text) if (isHanzi(ch)) return true;
  return false;
}
function countHanzi(text) {
  let n = 0;
  for (const ch of text) if (isHanzi(ch)) n++;
  return n;
}
var RADICAL_LOOKALIKES = {
  "\u2ED3": "\u957F",
  "\u2ED4": "\u95E8",
  "\u2EE2": "\u9A6C",
  "\u2EC5": "\u89C1",
  "\u2ECB": "\u8F66",
  "\u2EC9": "\u8D1D",
  "\u2EDB": "\u98CE",
  "\u2EDC": "\u98DE",
  "\u2EDA": "\u9875",
  "\u2EE5": "\u9C7C",
  "\u2EE6": "\u9E1F",
  "\u2EF0": "\u9F99",
  "\u2EE9": "\u9EC4",
  "\u2EE8": "\u9EA6",
  "\u2EEC": "\u9F50",
  "\u2EEE": "\u9F7F",
  "\u2ED8": "\u9752",
  "\u2EDD": "\u98DF",
  "\u2EE3": "\u9AA8",
  "\u2EE4": "\u9B3C",
  "\u2EC6": "\u89D2",
  "\u2EC1": "\u864E",
  "\u2EC4": "\u897F"
};
function normalizeHanziChar(char) {
  if ((char.codePointAt(0) ?? 0) < 11904) return char;
  const lookalike = RADICAL_LOOKALIKES[char];
  if (lookalike) return lookalike;
  const n = char.normalize("NFKC");
  return Array.from(n).length === 1 ? n : char;
}
function normalizeHanzi(text) {
  let out = "";
  for (const ch of text) out += normalizeHanziChar(ch);
  return out;
}

// src/pinyin.ts
var TONE_MARKS = {
  a: ["\u0101", "\xE1", "\u01CE", "\xE0", "a"],
  e: ["\u0113", "\xE9", "\u011B", "\xE8", "e"],
  i: ["\u012B", "\xED", "\u01D0", "\xEC", "i"],
  o: ["\u014D", "\xF3", "\u01D2", "\xF2", "o"],
  u: ["\u016B", "\xFA", "\u01D4", "\xF9", "u"],
  \u00FC: ["\u01D6", "\u01D8", "\u01DA", "\u01DC", "\xFC"]
};
function normalizeU(syllable) {
  return syllable.replace("u:", "\xFC").replace(/v(?=[aeiouü]|$)/g, "\xFC");
}
function applyTone(syllable, tone) {
  if (tone === 5) return normalizeU(syllable);
  const idx = tone - 1;
  const s = normalizeU(syllable);
  if (s.includes("a")) return s.replace("a", TONE_MARKS.a[idx]);
  if (s.includes("e")) return s.replace("e", TONE_MARKS.e[idx]);
  if (s.includes("ou")) return s.replace("o", TONE_MARKS.o[idx]);
  for (let i = s.length - 1; i >= 0; i--) {
    const c = s[i];
    if (TONE_MARKS[c]) {
      return s.slice(0, i) + TONE_MARKS[c][idx] + s.slice(i + 1);
    }
  }
  return s;
}
function numberedToMarks(raw) {
  return raw.split(" ").map((syl) => {
    const m = syl.match(/^([a-zA-Züü:]+)([1-5])$/);
    if (!m) return syl.toLowerCase();
    return applyTone(m[1].toLowerCase(), parseInt(m[2], 10));
  }).join(" ");
}
function stripTones(pinyin) {
  return pinyin.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}
function zipPinyin(text, pinyin) {
  const syl = pinyin.trim().split(/\s+/);
  let i = 0;
  return [...text].map((ch) => isHanzi(ch) ? { c: ch, py: syl[i++] ?? "" } : { c: ch, py: "" });
}

// src/hsk.ts
var hskMap = null;
var loading = null;
var _hskUrl = "/hsk.json";
function setHskUrl(url) {
  _hskUrl = url;
}
function isHskLoaded() {
  return hskMap !== null;
}
function loadHskData(data) {
  hskMap = new Map(Object.entries(data));
}
async function loadHsk() {
  if (hskMap) return;
  if (loading) return loading;
  loading = (async () => {
    try {
      const res = await fetch(_hskUrl);
      if (!res.ok) return;
      const data = await res.json();
      hskMap = new Map(Object.entries(data));
    } catch {
    }
  })();
  return loading;
}
function getHskLevel(word) {
  return hskMap?.get(word) ?? null;
}
var HSK_COLORS = {
  1: "bg-green-500",
  2: "bg-blue-500",
  3: "bg-indigo-500",
  4: "bg-purple-500",
  5: "bg-orange-500",
  6: "bg-red-500"
};

// src/readings-data.ts
var READINGS = {
  "\u3437": "m\u01CE",
  "\u3565": "sh\u0113n",
  "\u3775": "d\xE9",
  "\u3C88": "sh\xE1o",
  "\u456D": "qi\xE1n",
  "\u4800": "t\u0101ng",
  "\u4E01": "d\u012Bng",
  "\u4E07": "w\xE0n",
  "\u4E0A": "sh\xE0ng",
  "\u4E0C": "j\u012B",
  "\u4E0D\u5DEE": "b\xF9 ch\xE0",
  "\u4E0E": "y\u01D4",
  "\u4E24\u76F8": "li\u01CEng xi\u0101ng",
  "\u4E27": "s\xE0ng",
  "\u4E28": "g\u01D4n",
  "\u4E2A": "g\xE8",
  "\u4E2A\u5934": "g\xE8 t\xF3u",
  "\u4E2D": "zh\u014Dng",
  "\u4E2D\u5F0F": "zh\u014Dng sh\xEC",
  "\u4E31": "gu\xE0n",
  "\u4E32\u884C": "chu\xE0n x\xEDng",
  "\u4E3A": "w\xE8i",
  "\u4E3C": "j\u01D0ng",
  "\u4E3D": "l\xEC",
  "\u4E40": "f\xFA",
  "\u4E47": "tu\u014D",
  "\u4E48": "me",
  "\u4E4C": "w\u016B",
  "\u4E50": "l\xE8",
  "\u4E58": "ch\xE9ng",
  "\u4E59": "y\u01D0",
  "\u4E5C": "mi\u0113",
  "\u4E79": "g\u0101n",
  "\u4E7E": "qi\xE1n",
  "\u4E7F": "zh\xEC",
  "\u4E81": "g\u0101n",
  "\u4E86": "le",
  "\u4E88": "y\u01D4",
  "\u4E9D": "q\xED",
  "\u4E9F": "j\xED",
  "\u4EB2": "q\u012Bn",
  "\u4EB9": "w\u011Bi",
  "\u4EBA\u5BB6": "r\xE9n jia",
  "\u4EC0": "sh\xE9n",
  "\u4EC6": "p\u016B",
  "\u4EC7": "ch\xF3u",
  "\u4ED4": "z\u01D0",
  "\u4EE1": "g\u0113",
  "\u4EE4": "l\xECng",
  "\u4EF7": "ji\xE0",
  "\u4EFB": "r\xE8n",
  "\u4F1A": "hu\xEC",
  "\u4F20": "chu\xE1n",
  "\u4F2D": "xi\xE1n",
  "\u4F2F": "b\xF3",
  "\u4F30": "g\u016B",
  "\u4F3A": "c\xEC",
  "\u4F3C": "s\xEC",
  "\u4F3D": "ji\u0101",
  "\u4F43": "di\xE0n",
  "\u4F53": "t\u01D0",
  "\u4F5A": "y\xEC",
  "\u4F5B": "f\xFA",
  "\u4F5C": "zu\xF2",
  "\u4F5D": "g\u014Du",
  "\u4F63": "y\u014Dng",
  "\u4F97": "d\xF2ng",
  "\u4F9B": "g\u014Dng",
  "\u4FA5": "ji\u01CEo",
  "\u4FA7": "c\xE8",
  "\u4FAF": "h\xF3u",
  "\u4FBF": "bi\xE0n",
  "\u4FCA": "j\xF9n",
  "\u4FDB": "f\u01D4",
  "\u4FDE": "y\xFA",
  "\u4FDF": "q\xED",
  "\u4FE9": "li\u01CE",
  "\u5006": "li\u01CE",
  "\u500B": "g\xE8",
  "\u500B\u982D": "g\xE8 t\xF3u",
  "\u5012": "d\xE0o",
  "\u5014": "ju\xE9",
  "\u5018": "t\u01CEng",
  "\u501E": "j\xECng",
  "\u5025": "k\u01D2ng",
  "\u5047": "ji\u01CE",
  "\u5048": "j\xEC",
  "\u5072": "c\u0101i",
  "\u5074": "c\xE8",
  "\u507B": "l\xF3u",
  "\u5080": "ku\u01D0",
  "\u508C": "m\xE0",
  "\u50B3": "chu\xE1n",
  "\u50BF": "y\xE0n",
  "\u50C2": "l\xF3u",
  "\u50E5": "ji\u01CEo",
  "\u50EE": "t\xF3ng",
  "\u50F9": "ji\xE0",
  "\u513F": "\xE9r",
  "\u514D": "mi\u01CEn",
  "\u5152": "\xE9r",
  "\u5169\u76F8": "li\u01CEng xi\u0101ng",
  "\u516D": "li\xF9",
  "\u5174": "x\xECng",
  "\u5179": "z\u012B",
  "\u5198": "y\xEDn",
  "\u5199": "xi\u011B",
  "\u51A0": "gu\u0101n",
  "\u51A3": "j\xF9",
  "\u51AF": "f\xE9ng",
  "\u51B2": "ch\u014Dng",
  "\u51C6\u5934": "zh\u01D4n tou",
  "\u51C9": "li\xE1ng",
  "\u51E0": "j\u01D0",
  "\u51F9": "\u0101o",
  "\u51FA\u4F86": "ch\u016B l\xE1i",
  "\u51FA\u606F": "ch\u016B xi",
  "\u51FA\u6765": "ch\u016B l\xE1i",
  "\u5206": "f\u0113n",
  "\u5206\u5B50": "f\u0113n z\u01D0",
  "\u5207": "qi\xE8",
  "\u5212": "hu\xE1",
  "\u521B": "chu\xE0ng",
  "\u5228": "p\xE1o",
  "\u522B": "bi\xE9",
  "\u5231": "chu\xE0ng",
  "\u5237": "shu\u0101",
  "\u5239": "ch\xE0",
  "\u523A": "c\xEC",
  "\u524A": "xi\u0101o",
  "\u524B": "k\u0113i",
  "\u524C": "l\xE0",
  "\u524E": "ch\xE0",
  "\u525D": "b\u014D",
  "\u5261": "sh\xE0n",
  "\u5265": "b\u014D",
  "\u5273": "d\xE1",
  "\u5275": "chu\xE0ng",
  "\u527F": "ji\u01CEo",
  "\u5283": "hu\xE1",
  "\u5284": "zh\xE1",
  "\u5288": "p\u012B",
  "\u5290": "hu\u014D",
  "\u52A6": "xi\xE9",
  "\u52B2": "j\xECn",
  "\u52B5": "ju\xE0n",
  "\u52C1": "j\xECn",
  "\u52D2": "l\u0113i",
  "\u52E6": "ch\u0101o",
  "\u52FE": "g\u014Du",
  "\u5316": "hu\xE0",
  "\u5319": "ch\xED",
  "\u532E": "ku\xEC",
  "\u5331": "gu\xEC",
  "\u533A": "q\u016B",
  "\u5340": "q\u016B",
  "\u534E": "hu\xE1",
  "\u5352": "z\xFA",
  "\u5355": "d\u0101n",
  "\u5355\u5B50": "d\u0101n zi",
  "\u5357": "n\xE1n",
  "\u535B": "shu\xE0i",
  "\u535D": "ku\xE0ng",
  "\u5360": "zh\xE0n",
  "\u5361": "k\u01CE",
  "\u5375\u5B50": "lu\u01CEn z\u01D0",
  "\u5377": "ju\u01CEn",
  "\u5382": "ch\u01CEng",
  "\u5386\u6570": "l\xEC sh\u01D4",
  "\u538B": "y\u0101",
  "\u5395": "c\xE8",
  "\u539A\u8584": "h\xF2u b\xE1o",
  "\u53A6": "sh\xE0",
  "\u53AA": "j\u01D0n",
  "\u53B6": "s\u012B",
  "\u53B7": "g\u014Dng",
  "\u53B9": "r\xF3u",
  "\u53C2": "c\u0101n",
  "\u53C3": "c\u0101n",
  "\u53C9": "ch\u0101",
  "\u53D1": "f\u0101",
  "\u53D1\u5361": "f\xE0 qi\u01CE",
  "\u53D6\u6A21": "q\u01D4 m\xF3",
  "\u53D7\u7D2F": "sh\xF2u l\xE8i",
  "\u53E5": "j\xF9",
  "\u53E8": "d\u0101o",
  "\u53EA": "zh\u01D0",
  "\u53EC": "zh\xE0o",
  "\u53EF": "k\u011B",
  "\u53F0": "t\xE1i",
  "\u53F6": "y\xE8",
  "\u53F7": "h\xE0o",
  "\u5401": "x\u016B",
  "\u5405": "xu\u0101n",
  "\u5408": "h\xE9",
  "\u540C": "t\xF3ng",
  "\u540C\u884C": "t\xF3ng x\xEDng",
  "\u5410": "t\u01D4",
  "\u5412": "zh\u0101",
  "\u5413": "xi\xE0",
  "\u5417": "ma",
  "\u5426": "f\u01D2u",
  "\u5427": "ba",
  "\u542C": "t\u012Bng",
  "\u542D": "k\u0113ng",
  "\u5431": "zh\u012B",
  "\u5436": "na",
  "\u543D": "h\u014Dng",
  "\u5440": "ya",
  "\u544A\u8A34": "g\xE0o su",
  "\u544A\u8BC9": "g\xE0o su",
  "\u5450": "na",
  "\u5454": "d\u0101i",
  "\u5457": "bei",
  "\u5459": "gu\u014D",
  "\u545B": "qi\u0101ng",
  "\u5462": "ne",
  "\u5464": "l\xECng",
  "\u546B": "ti\xE8",
  "\u5471": "g\u016B",
  "\u5472": "c\u012B",
  "\u5475": "h\u0113",
  "\u5476": "n\xE1o",
  "\u5480": "j\u01D4",
  "\u548B": "z\u01CE",
  "\u548C": "h\xE9",
  "\u5496": "k\u0101",
  "\u549A\u549A": "d\u014Dng d\u014Dng",
  "\u54A5": "x\xEC",
  "\u54A7": "li\u011B",
  "\u54AF": "lo",
  "\u54B1": "z\xE1n",
  "\u54B1\u5BB6": "z\xE1n ji\u0101",
  "\u54B3": "h\u0101i",
  "\u54BC": "gu\u014D",
  "\u54BD": "y\xE0n",
  "\u54C4": "h\u01D2ng",
  "\u54C7": "wa",
  "\u54C8": "h\u0101",
  "\u54CF": "g\xE9n",
  "\u54D1": "y\u01CE",
  "\u54D5": "hu\xEC",
  "\u54D7": "hu\u0101",
  "\u54D9": "ku\xE0i",
  "\u54DF": "yo",
  "\u54E6": "o",
  "\u54E9": "li",
  "\u54EA": "n\u01CE",
  "\u54FA": "b\u01D4",
  "\u54FC": "h\u0113ng",
  "\u5504": "bei",
  "\u5509": "\u0101i",
  "\u550E": "l\xEC",
  "\u551D": "h\u01D2ng",
  "\u5520": "l\xE1o",
  "\u552B": "j\xECn",
  "\u552F": "w\xE9i",
  "\u5531\u558F": "ch\xE0ng nu\xF2",
  "\u5537": "yo",
  "\u5541": "zh\u0101o",
  "\u554A": "a",
  "\u555E": "y\u01CE",
  "\u5566": "la",
  "\u5570": "luo",
  "\u5574": "ch\u01CEn",
  "\u5575": "bo",
  "\u5581": "y\xF3ng",
  "\u5582": "w\xE8i",
  "\u5587": "l\u01CE",
  "\u558F": "nu\xF2",
  "\u5594": "o",
  "\u559D": "h\u0113",
  "\u55AA": "s\xE0ng",
  "\u55AE": "d\u0101n",
  "\u55AE\u5B50": "d\u0101n zi",
  "\u55B2": "yo",
  "\u55B3": "zh\u0101",
  "\u55B7": "p\u0113n",
  "\u55BD": "lou",
  "\u55C4": "sh\xE0",
  "\u55C6": "qi\u0101ng",
  "\u55CA": "h\u01D2ng",
  "\u55CC": "\xE0i",
  "\u55CE": "ma",
  "\u55D2": "d\u0101",
  "\u55F3": "\u01CEi",
  "\u5600": "d\xED",
  "\u5605": "k\u01CEi",
  "\u560D": "lou",
  "\u560E": "g\u0101",
  "\u560F": "g\u01D4",
  "\u561A": "d\u0113",
  "\u561B": "ma",
  "\u5629": "hu\u0101",
  "\u562C": "zu\u014D",
  "\u562E": "l\xE1o",
  "\u5632": "ch\xE1o",
  "\u5638": "f\u01D4",
  "\u563D": "ch\u01CEn",
  "\u564C": "c\u0113ng",
  "\u5666": "hu\xEC",
  "\u5672": "ku\xE0i",
  "\u5674": "p\u0113n",
  "\u5687": "xi\xE0",
  "\u5693": "c\u0101",
  "\u56B5": "ch\xE1n",
  "\u56C9": "luo",
  "\u56CA": "n\xE1ng",
  "\u56DD": "ji\u01CEn",
  "\u56DE\u56DE": "hu\xED hu\xED",
  "\u56E4": "d\xF9n",
  "\u56EA": "c\u014Dng",
  "\u56F1": "c\u014Dng",
  "\u5708": "qu\u0101n",
  "\u571C": "hu\xE1n",
  "\u5723": "sh\xE8ng",
  "\u5729": "w\xE9i",
  "\u572B": "tu\u014D",
  "\u5730": "de",
  "\u5731": "qi\u0101n",
  "\u573A": "ch\u01CEng",
  "\u5746": "m\xE9i",
  "\u574A": "f\u0101ng",
  "\u5777": "k\u011B",
  "\u577B": "d\u01D0",
  "\u579B": "du\u01D2",
  "\u57AB\u5708": "di\xE0n qu\u0101n",
  "\u57C4": "b\u011Bng",
  "\u57CB": "m\xE1i",
  "\u57CF": "sh\u0101n",
  "\u57D4": "b\xF9",
  "\u57EB": "t\u01CEng",
  "\u5821": "b\u01CEo",
  "\u5834": "ch\u01CEng",
  "\u585E": "s\u0101i",
  "\u5872": "ch\xE1ng",
  "\u588A\u5708": "di\xE0n qu\u0101n",
  "\u58AB": "z\u016Bn",
  "\u58D3": "y\u0101",
  "\u58F3": "k\xE9",
  "\u5904": "ch\xF9",
  "\u5905": "ji\xE0ng",
  "\u5916\u4F20": "w\xE0i zhu\xE0n",
  "\u5916\u50B3": "w\xE0i zhu\xE0n",
  "\u5927": "d\xE0",
  "\u5927\u592B": "d\xE0i fu",
  "\u5927\u90FD": "d\xE0 d\u014Du",
  "\u5929\u53F0": "ti\u0101n t\xE1i",
  "\u5929\u81FA": "ti\u0101n t\xE1i",
  "\u592B": "f\u016B",
  "\u592F": "h\u0101ng",
  "\u5934": "t\xF3u",
  "\u5939": "ji\u0101",
  "\u593E": "ji\u0101",
  "\u5944": "y\u01CEn",
  "\u5947": "q\xED",
  "\u5954": "b\u0113n",
  "\u5958": "z\xE0ng",
  "\u5973": "n\u01DA",
  "\u597D": "h\u01CEo",
  "\u597D\u5403": "h\u01CEo ch\u012B",
  "\u597D\u73A9": "h\u01CEo w\xE1n",
  "\u59B3": "n\u01D0",
  "\u59BB": "q\u012B",
  "\u59BB\u5B50": "q\u012B zi",
  "\u59C6": "m\u01D4",
  "\u59D4": "w\u011Bi",
  "\u59E5": "l\u01CEo",
  "\u5A12": "m\xE9i",
  "\u5A1C": "n\xE0",
  "\u5A29": "mi\u01CEn",
  "\u5A81": "w\xE9i",
  "\u5A9B": "yu\xE0n",
  "\u5AB3\u5987": "x\xED fu",
  "\u5AB3\u5987\u513F": "x\xED fu r",
  "\u5AB3\u5A66": "x\xED fu",
  "\u5AB3\u5A66\u5152": "x\xED fu r",
  "\u5ADA": "m\u0101n",
  "\u5B1B": "hu\xE1n",
  "\u5B50": "z\u01D0",
  "\u5B57\u5E16": "z\xEC ti\xE8",
  "\u5B59\u5B50": "s\u016Bn zi",
  "\u5B6B\u5B50": "s\u016Bn zi",
  "\u5B71": "ch\xE1n",
  "\u5B81": "n\xEDng",
  "\u5B93": "m\xEC",
  "\u5B95": "d\xE0ng",
  "\u5B9A\u5F53": "d\xECng d\u0101ng",
  "\u5B9A\u7576": "d\xECng d\u0101ng",
  "\u5BBF": "s\xF9",
  "\u5BE7": "n\xEDng",
  "\u5BEB": "xi\u011B",
  "\u5C06": "ji\u0101ng",
  "\u5C07": "ji\u0101ng",
  "\u5C09": "w\xE8i",
  "\u5C0F\u513F": "xi\u01CEo \xE9r",
  "\u5C0F\u5152": "xi\u01CEo \xE9r",
  "\u5C0F\u5B50": "xi\u01CEo zi",
  "\u5C11": "sh\u01CEo",
  "\u5C28": "m\xE1ng",
  "\u5C3A": "ch\u01D0",
  "\u5C3D": "j\xECn",
  "\u5C3D\u6570": "j\xECn sh\xF9",
  "\u5C3E": "w\u011Bi",
  "\u5C3F": "ni\xE0o",
  "\u5C45": "j\u016B",
  "\u5C4F": "p\xEDng",
  "\u5C5E": "sh\u01D4",
  "\u5C6C": "sh\u01D4",
  "\u5C6F": "t\xFAn",
  "\u5C82": "q\u01D0",
  "\u5C97": "g\u01CEng",
  "\u5CAD": "l\u01D0ng",
  "\u5CC7": "b\u0101",
  "\u5CD2": "d\xF2ng",
  "\u5CD9": "zh\xEC",
  "\u5D12": "z\xFA",
  "\u5D17": "g\u01CEng",
  "\u5D2D": "zh\u01CEn",
  "\u5D34": "w\u01CEi",
  "\u5D4C": "qi\xE0n",
  "\u5D83": "zh\u01CEn",
  "\u5D84": "zh\u01CEn",
  "\u5DA1": "gu\xEC",
  "\u5DC2": "gu\u012B",
  "\u5DEE": "ch\xE0",
  "\u5E16": "ti\u0113",
  "\u5E31": "ch\xF3u",
  "\u5E39": "sh\xE0",
  "\u5E62": "chu\xE1ng",
  "\u5E6C": "ch\xF3u",
  "\u5E72": "g\xE0n",
  "\u5E76": "b\xECng",
  "\u5E7E": "j\u01D0",
  "\u5E7F": "gu\u01CEng",
  "\u5E85": "m\xF3",
  "\u5E91": "w\u01D4",
  "\u5E94": "y\u012Bng",
  "\u5E95": "d\u01D0",
  "\u5EA6": "d\xF9",
  "\u5EC1": "c\xE8",
  "\u5EC6": "w\u011Bi",
  "\u5EC8": "sh\xE0",
  "\u5ED1": "j\u01D0n",
  "\u5EE1": "w\u01D4",
  "\u5F04": "n\xF2ng",
  "\u5F1F": "d\xEC",
  "\u5F2E": "qu\u0101n",
  "\u5F37": "qi\xE1ng",
  "\u5F39": "t\xE1n",
  "\u5F3A": "qi\xE1ng",
  "\u5F48": "t\xE1n",
  "\u5F4A": "ji\xE0ng",
  "\u5F53": "d\u0101ng",
  "\u5F53\u591C": "d\u0101ng y\xE8",
  "\u5F53\u5929": "d\u0101ng ti\u0101n",
  "\u5F53\u65E5": "d\u0101ng r\xEC",
  "\u5F53\u65F6": "d\u0101ng sh\xED",
  "\u5F53\u665A": "d\u0101ng w\u01CEn",
  "\u5F53\u6708": "d\u0101ng yu\xE8",
  "\u5F77": "p\xE1ng",
  "\u5F85": "d\xE0i",
  "\u5F97": "de",
  "\u5F97\u4E2D": "d\xE9 zh\u014Dng",
  "\u5F97\u4E86": "d\xE9 le",
  "\u5FB5": "zh\u01D0",
  "\u5FBC": "ji\xE0o",
  "\u5FD2": "t\xE8",
  "\u5FD5": "sh\xEC",
  "\u5FDE": "m\xEDn",
  "\u5FEA": "s\u014Dng",
  "\u5FEC": "y\xF9",
  "\u6002": "s\u01D2ng",
  "\u6014": "zh\u0113ng",
  "\u602B": "f\xFA",
  "\u603C": "du\xEC",
  "\u6041": "n\xE8n",
  "\u6076": "\xE8",
  "\u6084": "qi\u0101o",
  "\u6089\u6570": "x\u012B sh\xF9",
  "\u6089\u6578": "x\u012B sh\xF9",
  "\u609D": "ku\u012B",
  "\u60B6": "m\xE8n",
  "\u60CF": "l\xE1n",
  "\u60E1": "\xE8",
  "\u614A": "qi\xE0n",
  "\u616B": "s\u01D2ng",
  "\u61C9": "y\u012Bng",
  "\u61DF": "du\xEC",
  "\u6206": "g\xE0ng",
  "\u6207": "zhu\xE0ng",
  "\u620C": "x\u016B",
  "\u621B": "ji\xE1",
  "\u6241": "bi\u01CEn",
  "\u6247": "sh\xE0n",
  "\u624B\u5377": "sh\u01D2u ju\xE0n",
  "\u624E": "zh\u0101",
  "\u6252": "b\u0101",
  "\u6253": "d\u01CE",
  "\u625B": "k\xE1ng",
  "\u6262": "g\u01D4",
  "\u626B": "s\u01CEo",
  "\u6273": "b\u0101n",
  "\u628A": "b\u01CE",
  "\u6298": "zh\xE9",
  "\u62A1": "l\u016Bn",
  "\u62A2": "qi\u01CEng",
  "\u62B9": "m\u01D2",
  "\u62C2": "f\xFA",
  "\u62C5": "d\u0101n",
  "\u62C9": "l\u0101",
  "\u62D3": "tu\xF2",
  "\u62D7": "\xE0o",
  "\u62DA": "p\xE0n",
  "\u62E7": "n\xEDng",
  "\u62F6": "z\u0101",
  "\u62FD": "zhu\xE0i",
  "\u62FE": "sh\xED",
  "\u6311": "ti\u0101o",
  "\u631D": "w\u014D",
  "\u631F": "xi\xE9",
  "\u6321": "d\u01CEng",
  "\u6323": "zh\u0113ng",
  "\u6328": "\u0101i",
  "\u6332": "s\u0101",
  "\u633C": "ru\xE1",
  "\u633E": "xi\xE9",
  "\u634B": "l\u01DA",
  "\u636D": "b\u01CEi",
  "\u636E": "j\xF9",
  "\u6383": "s\u01CEo",
  "\u6384": "l\u016Bn",
  "\u638A": "p\xF3u",
  "\u6396": "y\u0113",
  "\u6399": "zh\u0113ng",
  "\u63A4": "b\u012Bng",
  "\u63B1": "p\xE1",
  "\u63BA": "ch\u0101n",
  "\u63D0": "t\xED",
  "\u63E3": "chu\u0101i",
  "\u63FE": "w\xE8n",
  "\u6401": "g\u0113",
  "\u6402": "l\u01D2u",
  "\u6412": "b\xE0ng",
  "\u6432": "w\u0101",
  "\u6435": "w\xE8n",
  "\u6436": "qi\u01CEng",
  "\u645F": "l\u01D2u",
  "\u6469": "m\xF3",
  "\u6469\u6332": "m\xF3 su\u014D",
  "\u6478": "m\u014D",
  "\u647D": "bi\xE0o",
  "\u6487": "pi\u0113",
  "\u6492": "s\u0101",
  "\u64A9": "li\u0101o",
  "\u64AD\u79CD": "b\u014D zh\u01D2ng",
  "\u64AD\u7A2E": "b\u014D zh\u01D2ng",
  "\u64AE": "cu\u014D",
  "\u64BE": "w\u014D",
  "\u64C2": "l\xE9i",
  "\u64CB": "d\u01CEng",
  "\u64CD": "c\u0101o",
  "\u64D4": "d\u0101n",
  "\u64DE": "s\u01D2u",
  "\u64F0": "n\xEDng",
  "\u64F1": "g\u0113",
  "\u64FB": "s\u01D2u",
  "\u64FF": "t\u012B",
  "\u6512": "z\u01CEn",
  "\u6522": "z\u01CEn",
  "\u6559": "ji\xE0o",
  "\u655B": "li\u01CEn",
  "\u6563": "s\xE0n",
  "\u6563\u5149": "s\u01CEn gu\u0101ng",
  "\u6563\u843D": "s\xE0n lu\xF2",
  "\u6563\u9322": "s\xE0n qi\xE1n",
  "\u6563\u94B1": "s\xE0n qi\xE1n",
  "\u6570": "sh\xF9",
  "\u6578": "sh\xF9",
  "\u6582": "li\u01CEn",
  "\u6597": "d\xF2u",
  "\u6597\u725B": "d\xF2u ni\xFA",
  "\u65A2": "ti\u01CEo",
  "\u65BC": "y\xFA",
  "\u65C4": "m\xE1o",
  "\u65CB": "xu\xE1n",
  "\u65E0": "w\xFA",
  "\u660E\u671D": "m\xEDng ch\xE1o",
  "\u6643": "hu\xE0ng",
  "\u6655": "y\u016Bn",
  "\u665F": "ch\xE9ng",
  "\u6688": "y\u016Bn",
  "\u668B": "m\u01D0n",
  "\u66A0": "g\u01CEo",
  "\u66B4": "b\xE0o",
  "\u66DD": "p\xF9",
  "\u66F2": "q\u01D4",
  "\u66F4": "g\xE8ng",
  "\u66FE": "c\xE9ng",
  "\u6703": "hu\xEC",
  "\u670D": "f\xFA",
  "\u6718": "zu\u012B",
  "\u671D": "ch\xE1o",
  "\u671D\u9633": "zh\u0101o y\xE1ng",
  "\u671D\u967D": "zh\u0101o y\xE1ng",
  "\u672B": "m\xF2",
  "\u672C\u4E8B": "b\u011Bn shi",
  "\u672E": "sh\xF9",
  "\u672F": "sh\xF9",
  "\u6734": "p\u01D4",
  "\u6746": "g\u0101n",
  "\u6746\u5B50": "g\u0101n zi",
  "\u6748": "ch\u0101",
  "\u6753": "bi\u0101o",
  "\u6760": "g\xE0ng",
  "\u6777": "p\xE1",
  "\u677B": "ch\u01D2u",
  "\u677F": "b\u01CEn",
  "\u679E": "c\u014Dng",
  "\u67B8": "g\u01D2u",
  "\u67CF": "b\u01CEi",
  "\u67DC": "gu\xEC",
  "\u67DE": "zh\xE0",
  "\u67E5": "ch\xE1",
  "\u6816": "q\u012B",
  "\u6821": "xi\xE0o",
  "\u683C": "g\xE9",
  "\u6841": "h\xE9ng",
  "\u6844": "gu\u0101ng",
  "\u6854": "ji\xE9",
  "\u6861": "r\xE1o",
  "\u6863": "d\xE0ng",
  "\u6867": "gu\xEC",
  "\u6872": "b\xF3",
  "\u68F1": "l\xE9ng",
  "\u68F2": "q\u012B",
  "\u68F9": "zh\xE0o",
  "\u690E": "zhu\u012B",
  "\u6942": "zh\u0101",
  "\u695B": "h\xF9",
  "\u695E": "l\xE9ng",
  "\u6977": "k\u01CEi",
  "\u699C": "b\u01CEng",
  "\u69D1": "m\xE9i",
  "\u69DB": "k\u01CEn",
  "\u69DF": "b\u012Bn",
  "\u6A02": "l\xE8",
  "\u6A05": "c\u014Dng",
  "\u6A06": "l\xED",
  "\u6A0F": "l\u011Bi",
  "\u6A18": "t\xE1ng",
  "\u6A21": "m\xF3",
  "\u6A2A": "h\xE9ng",
  "\u6A48": "r\xE1o",
  "\u6A6B": "h\xE9ng",
  "\u6A7E": "sh\u016B",
  "\u6A94": "d\xE0ng",
  "\u6A9C": "gu\xEC",
  "\u6AB3": "b\u012Bn",
  "\u6AB5": "j\xEC",
  "\u6ABB": "k\u01CEn",
  "\u6B38": "\u01CEi",
  "\u6B3B": "x\u016B",
  "\u6B5B": "h\u0101n",
  "\u6B63": "zh\xE8ng",
  "\u6B63\u5F53": "zh\xE8ng d\u0101ng",
  "\u6B63\u7576": "zh\xE8ng d\u0101ng",
  "\u6B63\u89D2": "zh\xE8ng ji\u01CEo",
  "\u6B6A": "w\u0101i",
  "\u6B77\u6578": "l\xEC sh\u01D4",
  "\u6BB7": "y\u012Bn",
  "\u6BBC": "k\xE9",
  "\u6BBD": "xi\xE1o",
  "\u6BC2": "g\u01D4",
  "\u6BD4": "b\u01D0",
  "\u6C0F": "sh\xEC",
  "\u6C10": "d\u012B",
  "\u6C13": "m\xE1ng",
  "\u6C1C": "y\xE1ng",
  "\u6C3E": "f\xE1n",
  "\u6C57": "h\xE0n",
  "\u6C64": "t\u0101ng",
  "\u6C88": "sh\u011Bn",
  "\u6C92": "m\xE9i",
  "\u6C93": "d\xE1",
  "\u6C99": "sh\u0101",
  "\u6CA1": "m\xE9i",
  "\u6CA4": "\xF2u",
  "\u6CCA": "b\xF3",
  "\u6CCC": "m\xEC",
  "\u6CE1": "p\xE0o",
  "\u6CE5": "n\xED",
  "\u6CF7": "l\xF3ng",
  "\u6D07": "y\u012Bn",
  "\u6D17": "x\u01D0",
  "\u6D1E": "d\xF2ng",
  "\u6D3E": "p\xE0i",
  "\u6D45": "qi\u01CEn",
  "\u6D46": "ji\u0101ng",
  "\u6D4B\u5EA6": "c\xE8 d\xF9",
  "\u6D4E": "j\xEC",
  "\u6D5A": "j\xF9n",
  "\u6D8C": "y\u01D2ng",
  "\u6DA1": "w\u014D",
  "\u6DA8": "zh\u01CEng",
  "\u6DBC": "li\xE1ng",
  "\u6DCB": "l\xEDn",
  "\u6DF7": "h\xF9n",
  "\u6DFA": "qi\u01CEn",
  "\u6E10": "ji\xE0n",
  "\u6E11": "mi\u01CEn",
  "\u6E20": "q\xFA",
  "\u6E26": "w\u014D",
  "\u6E2C\u5EA6": "c\xE8 d\xF9",
  "\u6E6E": "y\u0101n",
  "\u6E6F": "t\u0101ng",
  "\u6E74": "b\xE0n",
  "\u6E83": "ku\xEC",
  "\u6E87": "l\xF3u",
  "\u6E96\u982D": "zh\u01D4n tou",
  "\u6E9C": "li\u016B",
  "\u6EBA": "n\xEC",
  "\u6ECA": "x\xEC",
  "\u6ECE": "x\xEDng",
  "\u6F02": "pi\u0101o",
  "\u6F0A": "l\xF3u",
  "\u6F1A": "\u014Du",
  "\u6F2F": "lu\xF2",
  "\u6F32": "zh\u01CEng",
  "\u6F38": "ji\xE0n",
  "\u6F3F": "ji\u0101ng",
  "\u6F66": "li\xE1o",
  "\u6F70": "ku\xEC",
  "\u6F75": "s\u01CE",
  "\u6F84": "ch\xE9ng",
  "\u6F84\u6E05": "ch\xE9ng q\u012Bng",
  "\u6FA0": "mi\u01CEn",
  "\u6FB9": "d\xE0n",
  "\u6FDF": "j\xEC",
  "\u6FEF": "zhu\xF3",
  "\u7011": "p\xF9",
  "\u7027": "l\xF3ng",
  "\u7060": "l\u01CEn",
  "\u7085": "ji\u01D2ng",
  "\u7094": "qu\u0113",
  "\u70AE": "p\xE0o",
  "\u70B8": "zh\xE0",
  "\u70BA": "w\xE8i",
  "\u70CF": "w\u016B",
  "\u70D9": "l\xE0o",
  "\u710C": "j\xF9n",
  "\u7118": "t\u0101o",
  "\u7121": "w\xFA",
  "\u7122": "h\u014Dng",
  "\u7146": "xi\u0101",
  "\u715E": "sh\u0101",
  "\u719C": "c\u014Dng",
  "\u71A8": "y\xF9n",
  "\u71AC": "\xE1o",
  "\u71B0": "\u014Du",
  "\u71CE": "li\xE1o",
  "\u71D5": "y\xE0n",
  "\u71FE": "d\xE0o",
  "\u7207": "ru\xF2",
  "\u720C": "ku\xE0ng",
  "\u722A": "zh\u01CEo",
  "\u722F": "ch\u0113ng",
  "\u7232": "w\xE8i",
  "\u723F": "p\xE1n",
  "\u7247": "pi\xE0n",
  "\u7247\u5934": "pi\xE0n t\xF3u",
  "\u7247\u982D": "pi\xE0n t\xF3u",
  "\u725F": "m\xF3u",
  "\u728D": "ji\u0101n",
  "\u72EE\u5B50": "sh\u012B zi",
  "\u732B": "m\u0101o",
  "\u7332": "xi\u0113",
  "\u7335": "bi\u0101n",
  "\u7345\u5B50": "sh\u012B zi",
  "\u735E": "t\xF3ng",
  "\u7387": "l\u01DC",
  "\u738B": "w\xE1ng",
  "\u739F": "w\xE9n",
  "\u73A2": "b\u012Bn",
  "\u7422": "zu\xF3",
  "\u7471": "ti\xE0n",
  "\u749A": "qi\xF3ng",
  "\u751A": "sh\xE8n",
  "\u752C": "y\u01D2ng",
  "\u752D": "b\xE9ng",
  "\u752E": "f\xE8ng",
  "\u753A": "t\u01D0ng",
  "\u755C": "ch\xF9",
  "\u756A": "f\u0101n",
  "\u756C": "sh\u0113",
  "\u7576": "d\u0101ng",
  "\u7576\u591C": "d\u0101ng y\xE8",
  "\u7576\u5929": "d\u0101ng ti\u0101n",
  "\u7576\u65E5": "d\u0101ng r\xEC",
  "\u7576\u6642": "d\u0101ng sh\xED",
  "\u7576\u665A": "d\u0101ng w\u01CEn",
  "\u7576\u6708": "d\u0101ng yu\xE8",
  "\u758B": "p\u01D0",
  "\u759F": "n\xFC\xE8",
  "\u75B8": "d\u01CEn",
  "\u75C7": "zh\xE8ng",
  "\u7605": "d\u0101n",
  "\u7625": "ch\xE0i",
  "\u7627": "n\xFC\xE8",
  "\u7629": "da",
  "\u7649": "d\u0101n",
  "\u7684": "de",
  "\u76BB": "zh\u0101",
  "\u76D1": "ji\u0101n",
  "\u76D6": "g\xE0i",
  "\u76DB": "sh\xE8ng",
  "\u76E1\u6578": "j\xECn sh\xF9",
  "\u76E3": "ji\u0101n",
  "\u76EA": "d\xE0ng",
  "\u76F8": "xi\u0101ng",
  "\u7701": "sh\u011Bng",
  "\u7701\u4E8B": "sh\u011Bng sh\xEC",
  "\u7704": "mi\xE0n",
  "\u770B": "k\xE0n",
  "\u772F": "m\u012B",
  "\u7740": "zhe",
  "\u7744": "sh\xE0o",
  "\u77A4": "r\xFAn",
  "\u77AD": "li\xE0o",
  "\u77C7": "m\xE9ng",
  "\u77EB": "ji\u01CEo",
  "\u77EF": "ji\u01CEo",
  "\u77F3": "sh\xED",
  "\u7809": "hu\u0101",
  "\u780C": "q\xEC",
  "\u7822": "k\u0113",
  "\u7829": "f\xFA",
  "\u7850": "d\xF2ng",
  "\u7859": "w\xE8i",
  "\u788C": "l\xF9",
  "\u78C5": "b\xE0ng",
  "\u78D1": "w\xE9i",
  "\u78D5": "k\u0113",
  "\u78E8": "m\xF3",
  "\u7910": "qu\xE8",
  "\u7947": "q\xED",
  "\u795E\u66F2": "sh\xE9n q\u01D4",
  "\u7962": "m\xED",
  "\u796D": "j\xEC",
  "\u7981": "j\xECn",
  "\u7985": "ch\xE1n",
  "\u79AA": "ch\xE1n",
  "\u79BA": "y\xFA",
  "\u79BB": "l\xED",
  "\u79CD": "zh\u01D2ng",
  "\u79D8": "m\xEC",
  "\u79DC": "n\xED",
  "\u79E4": "ch\xE8ng",
  "\u79F0": "ch\u0113ng",
  "\u7A0D": "sh\u0101o",
  "\u7A1C": "l\xE9ng",
  "\u7A2E": "zh\u01D2ng",
  "\u7A31": "ch\u0113ng",
  "\u7A3D": "j\u012B",
  "\u7A7A": "k\u014Dng",
  "\u7A7A\u5730": "k\xF2ng d\xEC",
  "\u7AA8": "y\xECn",
  "\u7ABE": "ku\u01CEn",
  "\u7AFA": "zh\xFA",
  "\u7B3C": "l\xF3ng",
  "\u7B54": "d\xE1",
  "\u7B60": "y\xFAn",
  "\u7BA1\u5B50": "gu\u01CEn zi",
  "\u7BC0": "ji\xE9",
  "\u7BF9": "zhu\xE0n",
  "\u7C38": "b\u01D2",
  "\u7C60": "l\xF3ng",
  "\u7C98": "zh\u0101n",
  "\u7C98\u8FDE": "ni\xE1n li\xE1n",
  "\u7C98\u9023": "ni\xE1n li\xE1n",
  "\u7CA5": "zh\u014Du",
  "\u7CCA": "h\xFA",
  "\u7CDC": "m\xED",
  "\u7CFA": "ji\u016B",
  "\u7CFB": "x\xEC",
  "\u7D00": "j\xEC",
  "\u7D04": "yu\u0113",
  "\u7D05": "h\xF3ng",
  "\u7D07": "h\xE9",
  "\u7D25": "z\u0101",
  "\u7D2E": "z\u0101",
  "\u7D2F": "l\xE8i",
  "\u7D50": "ji\xE9",
  "\u7D53": "gu\xE0",
  "\u7D5B": "t\u0101o",
  "\u7D5C": "ji\xE9",
  "\u7D61": "lu\xF2",
  "\u7D66": "g\u011Bi",
  "\u7D7B": "mi\u01CEn",
  "\u7D9C": "z\u014Dng",
  "\u7DA0": "l\u01DC",
  "\u7DB4": "zhu\xEC",
  "\u7DBD": "chu\xF2",
  "\u7DDD": "j\u012B",
  "\u7E15": "y\xF9n",
  "\u7E2B": "f\xE8ng",
  "\u7E39": "pi\u01CEo",
  "\u7E41": "f\xE1n",
  "\u7E43": "b\u011Bng",
  "\u7E46": "m\xF3u",
  "\u7E47": "y\xE1o",
  "\u7E52": "z\u0113ng",
  "\u7E6B": "x\xEC",
  "\u7E9A": "l\xED",
  "\u7EA2": "h\xF3ng",
  "\u7EA4": "xi\u0101n",
  "\u7EA5": "h\xE9",
  "\u7EA6": "yu\u0113",
  "\u7EAA": "j\xEC",
  "\u7ED3": "ji\xE9",
  "\u7ED9": "g\u011Bi",
  "\u7EDC": "lu\xF2",
  "\u7EE6": "t\u0101o",
  "\u7EF0": "chu\xF2",
  "\u7EF7": "b\u0113ng",
  "\u7EFC": "z\u014Dng",
  "\u7EFF": "l\u01DC",
  "\u7F00": "zhu\xEC",
  "\u7F09": "j\u012B",
  "\u7F0A": "y\xF9n",
  "\u7F1D": "f\xE8ng",
  "\u7F25": "pi\u0101o",
  "\u7F2A": "m\xF3u",
  "\u7F2F": "z\u0113ng",
  "\u7F32": "qi\u0101o",
  "\u7F62": "b\xE0",
  "\u7F77": "b\xE0",
  "\u7FD8": "qi\xE0o",
  "\u7FDF": "d\xED",
  "\u7FF9": "qi\xE0o",
  "\u8001\u5B50": "l\u01CEo zi",
  "\u8011": "du\u0101n",
  "\u8019": "b\xE0",
  "\u8036": "ye",
  "\u8096": "xi\xE0o",
  "\u809A": "d\xF9",
  "\u80CC": "b\xE8i",
  "\u80D6": "p\xE0ng",
  "\u80F3": "g\u0113",
  "\u8108": "m\xE0i",
  "\u8109": "m\xE0i",
  "\u810F": "z\u0101ng",
  "\u811A": "ji\u01CEo",
  "\u8127": "ju\u0101n",
  "\u812F": "p\xFA",
  "\u814A": "l\xE0",
  "\u814C": "y\u0101n",
  "\u8173": "ji\u01CEo",
  "\u8180": "b\u01CEng",
  "\u8188": "g\xE9",
  "\u818F": "g\u0101o",
  "\u8194": "l\xF9",
  "\u81BB": "sh\u0101n",
  "\u81CA": "s\u0101o",
  "\u81E7": "z\u0101ng",
  "\u81ED": "ch\xF2u",
  "\u8207": "y\u01D4",
  "\u8208": "x\xECng",
  "\u820C": "sh\xE9",
  "\u820D": "sh\u011B",
  "\u822C": "b\u0101n",
  "\u826E": "g\u011Bn",
  "\u8272": "s\xE8",
  "\u827E": "\xE0i",
  "\u8282": "ji\xE9",
  "\u828D": "sh\xE1o",
  "\u82A5": "ji\xE8",
  "\u82AB": "y\xE1n",
  "\u82AF": "x\u012Bn",
  "\u82B1\u513F": "hu\u0101 r",
  "\u82B1\u5152": "hu\u0101 r",
  "\u82B2": "hu\u0101",
  "\u82B4": "w\xF9",
  "\u82BE": "f\xE8i",
  "\u82D4": "t\xE1i",
  "\u82D5": "sh\xE1o",
  "\u82E3": "j\xF9",
  "\u82E5": "ru\xF2",
  "\u82E7": "n\xEDng",
  "\u8304": "ji\u0101",
  "\u8306": "m\xE1o",
  "\u8308": "c\xED",
  "\u831C": "qi\xE0n",
  "\u8332": "z\u012B",
  "\u8345": "d\u0101",
  "\u8349": "c\u01CEo",
  "\u8351": "t\xED",
  "\u8360": "j\xEC",
  "\u8361": "d\xE0ng",
  "\u8364": "h\u016Bn",
  "\u8365": "x\xEDng",
  "\u836B": "y\u012Bn",
  "\u8377": "h\xE9",
  "\u838E": "sh\u0101",
  "\u8398": "sh\u0113n",
  "\u839E": "gu\u01CEn",
  "\u83A9": "f\xFA",
  "\u83B3": "sh\xED",
  "\u83B6": "xi\u0101n",
  "\u83C0": "w\u01CEn",
  "\u83CC": "j\u016Bn",
  "\u83D1": "z\u0101i",
  "\u83EF": "hu\xE1",
  "\u83F2": "f\u0113i",
  "\u83F8": "y\u0101n",
  "\u8439": "bi\u0101n",
  "\u843D": "lu\xF2",
  "\u843D\u7A7A": "lu\xF2 k\u014Dng",
  "\u8457": "zhe",
  "\u845B": "g\xE9",
  "\u8477": "h\u016Bn",
  "\u8494": "sh\xED",
  "\u8499": "m\xE9ng",
  "\u8499\u836F": "m\xE9ng y\xE0o",
  "\u8499\u85E5": "m\xE9ng y\xE0o",
  "\u84C2": "m\xEDng",
  "\u84CB": "g\xE0i",
  "\u84D4": "y\u01CEo",
  "\u84FC": "li\u01CEo",
  "\u8513": "m\xE0n",
  "\u851A": "w\xE8i",
  "\u852D": "y\u012Bn",
  "\u8543": "b\u014D",
  "\u8549": "ji\u0101o",
  "\u857B": "h\xF3ng",
  "\u8584": "b\xE1o",
  "\u859F": "xi\u0101n",
  "\u85B6": "m\xE1i",
  "\u85BA": "j\xEC",
  "\u85C9": "ji\xE8",
  "\u85CF": "c\xE1ng",
  "\u85E8": "bi\u0101o",
  "\u860B": "p\xEDng",
  "\u8655": "ch\xF9",
  "\u865F": "h\xE0o",
  "\u867A": "hu\u01D0",
  "\u867E": "xi\u0101",
  "\u867E\u5B50": "xi\u0101 zi",
  "\u8682": "m\u01CE",
  "\u868C": "b\xE0ng",
  "\u86C4": "g\u016B",
  "\u86C7": "sh\xE9",
  "\u86E4": "h\xE1",
  "\u86F8": "sh\u0101o",
  "\u8707": "zh\u0113",
  "\u8743": "d\xEC",
  "\u8766": "xi\u0101",
  "\u8766\u5B50": "xi\u0101 zi",
  "\u879E": "m\u01CE",
  "\u87AB": "sh\xEC",
  "\u8821": "l\xED",
  "\u8840": "xu\xE8",
  "\u884C": "x\xEDng",
  "\u884C\u4F1A": "h\xE1ng hu\xEC",
  "\u884C\u6703": "h\xE1ng hu\xEC",
  "\u8853": "sh\xF9",
  "\u8856": "xi\xE0ng",
  "\u885D": "ch\u014Dng",
  "\u8863": "y\u012B",
  "\u8869": "ch\u01CE",
  "\u8870": "shu\u0101i",
  "\u8879": "zh\u01D0",
  "\u88B7": "qi\u0101",
  "\u88C1\u7E2B": "c\xE1i feng",
  "\u88C1\u7F1D": "c\xE1i feng",
  "\u88CE": "ch\xE9ng",
  "\u88E8": "b\xEC",
  "\u88F3": "ch\xE1ng",
  "\u88FC": "t\xEC",
  "\u891A": "ch\u01D4",
  "\u892A": "tu\xEC",
  "\u8936": "zh\u011B",
  "\u8962": "t\u01CEn",
  "\u8981": "y\xE0o",
  "\u8983": "t\xE1n",
  "\u898B": "ji\xE0n",
  "\u8990": "ju\xE9",
  "\u89AA": "q\u012Bn",
  "\u89BA": "ju\xE9",
  "\u89C0": "gu\u0101n",
  "\u89C1": "ji\xE0n",
  "\u89C2": "gu\u0101n",
  "\u89C9": "ju\xE9",
  "\u89D2": "ji\u01CEo",
  "\u89DC": "z\u012B",
  "\u89E3": "ji\u011B",
  "\u89E7": "ji\u011B",
  "\u8A3E": "z\u01D0",
  "\u8A92": "\xE9i",
  "\u8A9E": "y\u01D4",
  "\u8AAA": "shu\u014D",
  "\u8ABF": "di\xE0o",
  "\u8AD6": "l\xF9n",
  "\u8B0E": "m\xED",
  "\u8B0F": "xi\u01CEo",
  "\u8B3E": "m\xE1n",
  "\u8B58": "sh\xED",
  "\u8B59": "qi\xE0o",
  "\u8B80": "d\xFA",
  "\u8BBA": "l\xF9n",
  "\u8BC6": "sh\xED",
  "\u8BED": "y\u01D4",
  "\u8BF4": "shu\u014D",
  "\u8BF6": "\xE9i",
  "\u8BFB": "d\xFA",
  "\u8C03": "di\xE0o",
  "\u8C1C": "m\xED",
  "\u8C29": "m\xE0n",
  "\u8C2F": "qi\xE1o",
  "\u8C41": "hu\u014D",
  "\u8C48": "q\u01D0",
  "\u8C4A": "l\u01D0",
  "\u8C7B": "\xE0n",
  "\u8C93": "m\u0101o",
  "\u8CA0\u7D2F": "f\xF9 l\xE8i",
  "\u8CC1": "b\xEC",
  "\u8CC8": "ji\u01CE",
  "\u8CFA": "zhu\xE0n",
  "\u8D1F\u7D2F": "f\xF9 l\xE8i",
  "\u8D32": "b\u0113n",
  "\u8D3E": "ji\u01CE",
  "\u8D5A": "zhu\xE0n",
  "\u8D77\u4F86": "q\u01D0 lai",
  "\u8D77\u6765": "q\u01D0 lai",
  "\u8D84": "j\u016B",
  "\u8D9F": "t\xE0ng",
  "\u8DAF": "t\xEC",
  "\u8DB3": "z\xFA",
  "\u8DC2": "q\xED",
  "\u8DC4": "qi\xE0ng",
  "\u8DD1": "p\u01CEo",
  "\u8E05": "xu\xE9",
  "\u8E09": "li\xE0ng",
  "\u8E0F": "t\xE0",
  "\u8E4A": "q\u012B",
  "\u8E4C": "qi\u0101ng",
  "\u8E61": "qi\u0101ng",
  "\u8E6C": "d\u0113ng",
  "\u8E72": "d\u016Bn",
  "\u8E76": "ju\xE9",
  "\u8ECA": "ch\u0113",
  "\u8ECA\u884C": "ch\u0113 h\xE1ng",
  "\u8ECB": "y\xE0",
  "\u8EF8": "zh\xF3u",
  "\u8EFB": "k\u0113",
  "\u8F03\u5DEE": "ji\xE0o ch\xE0",
  "\u8F09": "z\xE0i",
  "\u8F3E": "zh\u01CEn",
  "\u8F42": "g\u01D4",
  "\u8F49": "zhu\u01CEn",
  "\u8F49\u6587": "zhu\u01CEn w\xE9n",
  "\u8F66": "ch\u0113",
  "\u8F66\u884C": "ch\u0113 h\xE1ng",
  "\u8F67": "y\xE0",
  "\u8F6C": "zhu\u01CEn",
  "\u8F6C\u6587": "zhu\u01CEn w\xE9n",
  "\u8F72": "k\u0113",
  "\u8F74": "zh\xF3u",
  "\u8F7D": "z\xE0i",
  "\u8F83\u5DEE": "ji\xE0o ch\xE0",
  "\u8F97": "zh\u01CEn",
  "\u8F9F": "p\xEC",
  "\u8FB9": "bi\u0101n",
  "\u8FC6": "y\xED",
  "\u8FC7": "gu\xF2",
  "\u8FD8": "h\xE1i",
  "\u8FD9": "zh\xE8",
  "\u8FDC": "yu\u01CEn",
  "\u8FE4": "y\xED",
  "\u8FEB": "p\xF2",
  "\u8FFD": "zhu\u012B",
  "\u9002": "sh\xEC",
  "\u9019": "zh\xE8",
  "\u901A": "t\u014Dng",
  "\u902E": "d\u01CEi",
  "\u9042": "su\xEC",
  "\u904E": "gu\xF2",
  "\u905B": "li\xF9",
  "\u9060": "yu\u01CEn",
  "\u9084": "h\xE1i",
  "\u908A": "bi\u0101n",
  "\u90A3": "n\xE0",
  "\u90C4": "qi\xE8",
  "\u90FD": "d\u014Du",
  "\u914A": "d\u012Bng",
  "\u9156": "zh\xE8n",
  "\u9162": "zu\xF2",
  "\u9166": "p\u014D",
  "\u91B1": "f\u0101",
  "\u91C7": "c\u01CEi",
  "\u91CD": "zh\xF2ng",
  "\u91CF": "li\xE0ng",
  "\u91D1\u5B50": "j\u012Bn zi",
  "\u91D5": "li\u01CEo",
  "\u91D8": "d\u012Bng",
  "\u91E4": "sh\xE0n",
  "\u9200": "b\u01CE",
  "\u9206": "qi\u0101n",
  "\u9212": "s\xE0",
  "\u923D": "b\u016B",
  "\u923F": "ti\xE1n",
  "\u9244": "ti\u011B",
  "\u925B": "qi\u0101n",
  "\u9268": "x\u01D0",
  "\u9291": "xi\u01CEn",
  "\u929A": "y\xE1o",
  "\u92BE": "h\xF2ng",
  "\u92CC": "d\xECng",
  "\u92E6": "j\u016B",
  "\u92EA": "p\u016B",
  "\u92F8": "j\xF9",
  "\u931A": "zh\u0113ng",
  "\u93A6": "li\xFA",
  "\u93AC": "h\xE0o",
  "\u93D1": "d\xED",
  "\u93F9": "qi\u01CEng",
  "\u9414": "x\xEDn",
  "\u943A": "d\u0101ng",
  "\u947D": "zu\u0101n",
  "\u9489": "d\u012Bng",
  "\u948C": "li\u01CEo",
  "\u9490": "sh\u0101n",
  "\u9491": "s\xE0",
  "\u94AF": "b\u01CE",
  "\u94B8": "b\u016B",
  "\u94BB": "zu\u0101n",
  "\u94BF": "di\xE0n",
  "\u94C5": "qi\u0101n",
  "\u94DB": "d\u0101ng",
  "\u94E3": "x\u01D0",
  "\u94E4": "t\u01D0ng",
  "\u94EB": "di\xE0o",
  "\u94EE": "zh\u0113ng",
  "\u94FA": "p\u016B",
  "\u9514": "j\u016B",
  "\u952F": "j\xF9",
  "\u954F": "li\xFA",
  "\u9550": "g\u01CEo",
  "\u955D": "d\u012B",
  "\u956A": "qi\u0101ng",
  "\u9577": "ch\xE1ng",
  "\u957F": "ch\xE1ng",
  "\u9592": "xi\xE1n",
  "\u9593": "ji\u0101n",
  "\u95A4": "g\xE9",
  "\u95AC": "l\xE0ng",
  "\u95BC": "\xE8",
  "\u95C6": "b\u01CEn",
  "\u95CC\u6ABB": "l\xE1n k\u01CEn",
  "\u95CD": "d\u016B",
  "\u95D5": "qu\xE8",
  "\u95F4": "ji\u0101n",
  "\u95F7": "m\xE8n",
  "\u9606": "l\xE0ng",
  "\u9607": "d\u016B",
  "\u960F": "y\u0101n",
  "\u9611\u69DB": "l\xE1n k\u01CEn",
  "\u9619": "qu\u0113",
  "\u963F": "\u0101",
  "\u9642": "p\xED",
  "\u9646": "l\xF9",
  "\u964D": "ji\xE0ng",
  "\u9678": "l\xF9",
  "\u9686": "l\xF3ng",
  "\u9690": "y\u01D0n",
  "\u9697": "w\u011Bi",
  "\u96B1": "y\u01D0n",
  "\u96BD": "ju\xE0n",
  "\u96BE": "n\xE1n",
  "\u96BE\u5144\u96BE\u5F1F": "n\xE0n xi\u014Dng n\xE0n d\xEC",
  "\u96C0": "qu\xE8",
  "\u96CB": "ju\xE0n",
  "\u96DA": "gu\xE0n",
  "\u96E3": "n\xE1n",
  "\u96E3\u5144\u96E3\u5F1F": "n\xE0n xi\u014Dng n\xE0n d\xEC",
  "\u96E8": "y\u01D4",
  "\u9732": "l\xF9",
  "\u9732\u70B9": "l\xF9 di\u01CEn",
  "\u9732\u9EDE": "l\xF9 di\u01CEn",
  "\u9753": "j\xECng",
  "\u975A": "j\xECng",
  "\u9761": "m\xED",
  "\u9785": "y\u0101ng",
  "\u979D": "sh\xE0ng",
  "\u9801": "y\xE8",
  "\u9803": "q\u01D0ng",
  "\u9821": "xi\xE9",
  "\u982D": "t\xF3u",
  "\u9838": "j\u01D0ng",
  "\u983B\u6578": "p\xEDn sh\xF9",
  "\u9875": "y\xE8",
  "\u9877": "q\u01D0ng",
  "\u9888": "j\u01D0ng",
  "\u9889": "ji\xE9",
  "\u988F": "k\u0113",
  "\u9891\u6570": "p\xEDn sh\xF9",
  "\u98DF": "sh\xED",
  "\u98EC": "ju\xE0n",
  "\u98F2": "y\u01D0n",
  "\u990E": "g\u0113",
  "\u9914": "b\xF9",
  "\u9932": "\xE0i",
  "\u9937": "ch\u0101",
  "\u993E": "li\xF9",
  "\u9962": "n\xE1ng",
  "\u996E": "y\u01D0n",
  "\u9979": "g\u0113",
  "\u9987": "ch\u0101",
  "\u998F": "li\xFA",
  "\u9995": "n\xE1ng",
  "\u99AE": "f\xE9ng",
  "\u99B1": "tu\xF3",
  "\u99C3": "ju\xE9",
  "\u9A0E": "q\xED",
  "\u9A6E": "tu\xF3",
  "\u9A91": "q\xED",
  "\u9AA8": "g\u01D4",
  "\u9AD4": "t\u01D0",
  "\u9AEE\u5361": "f\xE0 qi\u01CE",
  "\u9B04": "d\xED",
  "\u9B25\u725B": "d\xF2u ni\xFA",
  "\u9B32": "g\xE9",
  "\u9BAE": "xi\u0101n",
  "\u9BD6": "zh\u0113ng",
  "\u9C63": "zh\u0101n",
  "\u9C7B": "xi\u0101n",
  "\u9C9C": "xi\u0101n",
  "\u9CAD": "q\u012Bng",
  "\u9CE3": "zh\u0101n",
  "\u9CE5": "ni\u01CEo",
  "\u9D60": "h\xFA",
  "\u9E1F": "ni\u01CEo",
  "\u9E44": "g\u01D4",
  "\u9E58": "g\u01D4",
  "\u9E83": "p\xE1o",
  "\u9E87": "j\u016Bn",
  "\u9E97": "l\xEC",
  "\u9EBC": "me",
  "\u9EBD": "me",
  "\u9EFE": "m\u01D0n",
  "\u9F66": "k\u011Bn",
  "\u9F88": "y\xEDn",
  "\u9F9C": "gu\u012B",
  "\u9F9F": "gu\u012B",
  "\u{251A7}": "r\xFAn",
  "\u{2B372}": "xi\u01CEo",
  "\u{2B61D}": "ju\xE9",
  "\u{2BD95}": "y\xEDng",
  "\u{2C27C}": "\u01D2u",
  "\u{2C488}": "qu\xE8",
  "\u{2CBA4}": "g\xE9"
};

// src/dictionary.ts
var entries = [];
var lookupMap = /* @__PURE__ */ new Map();
var wordSet = /* @__PURE__ */ new Set();
var charIndex = /* @__PURE__ */ new Map();
var charIndexBuilt = false;
var loaded = false;
var loading2 = null;
function isDictionaryLoaded() {
  return loaded;
}
function getWordSet() {
  return wordSet;
}
var _dictionaryUrl = "/cedict.json";
function setDictionaryUrl(url) {
  _dictionaryUrl = url;
}
function ingest(tuples) {
  entries = tuples.map(([simplified, traditional, pinyin, definition]) => ({
    simplified,
    traditional,
    pinyin,
    definition
  }));
  lookupMap = /* @__PURE__ */ new Map();
  wordSet = /* @__PURE__ */ new Set();
  charIndex = /* @__PURE__ */ new Map();
  charIndexBuilt = false;
  pinyinForms = [];
  pinyinFormsBuilt = false;
  lowerDefinitions = [];
  lowerDefinitionsBuilt = false;
  scriptTables = null;
  for (const entry of entries) {
    const existing = lookupMap.get(entry.simplified);
    if (existing) {
      existing.push(entry);
    } else {
      lookupMap.set(entry.simplified, [entry]);
    }
    wordSet.add(entry.simplified);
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
function loadDictionaryData(tuples) {
  ingest(tuples);
}
async function loadDictionary() {
  if (loaded) return;
  if (loading2) return loading2;
  loading2 = (async () => {
    const res = await fetch(_dictionaryUrl);
    const tuples = await res.json();
    ingest(tuples);
  })();
  return loading2;
}
function ensureCharIndex() {
  if (charIndexBuilt) return;
  charIndex = /* @__PURE__ */ new Map();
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
function getAllWords() {
  return wordSet;
}
var scriptTables = null;
function getScriptTables() {
  if (scriptTables) return scriptTables;
  const counts = /* @__PURE__ */ new Map();
  const asSimplified = /* @__PURE__ */ new Set();
  const asTraditional = /* @__PURE__ */ new Set();
  const sameForm = /* @__PURE__ */ new Set();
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
    const forms = counts.get(e.traditional) ?? /* @__PURE__ */ new Map();
    forms.set(e.simplified, (forms.get(e.simplified) ?? 0) + 1);
    counts.set(e.traditional, forms);
  }
  const toSimplified2 = /* @__PURE__ */ new Map();
  for (const [char, forms] of counts) {
    toSimplified2.set(char, [...forms].sort((a, b) => b[1] - a[1])[0][0]);
  }
  scriptTables = {
    toSimplified: toSimplified2,
    traditionalOnly: new Set([...asTraditional].filter((c) => !asSimplified.has(c) && !sameForm.has(c))),
    simplifiedOnly: new Set([...asSimplified].filter((c) => !asTraditional.has(c) && !sameForm.has(c)))
  };
  return scriptTables;
}
function textScript(text) {
  const { traditionalOnly, simplifiedOnly } = getScriptTables();
  let score = 0;
  for (const c of text) {
    if (traditionalOnly.has(c)) score++;
    else if (simplifiedOnly.has(c)) score--;
  }
  return score > 0 ? "traditional" : score < 0 ? "simplified" : "unknown";
}
function isTraditionalText(text) {
  return textScript(text) === "traditional";
}
function toSimplified(text) {
  const { toSimplified: map } = getScriptTables();
  let out = "";
  for (const c of text) out += map.get(c) ?? c;
  return out;
}
function entryScore(entry) {
  let score = 0;
  const plainPinyin = entry.pinyin.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (/^[A-Z]/.test(plainPinyin)) score -= 8;
  if (entry.definition.startsWith("surname ")) score -= 10;
  if (/^(old |archaic )?variant of/i.test(entry.definition)) score -= 5;
  if (/^used in /i.test(entry.definition)) score -= 3;
  score += Math.min(entry.definition.length, 100) / 100;
  return score;
}
function scoredReadings(word) {
  const results = lookupMap.get(word);
  if (!results || results.length === 0) return [];
  const byReading = /* @__PURE__ */ new Map();
  for (const entry of results) {
    const key = entry.pinyin.toLowerCase();
    const existing = byReading.get(key);
    if (!existing || entryScore(entry) > entryScore(existing)) byReading.set(key, entry);
  }
  return [...byReading.values()].sort((a, b) => entryScore(b) - entryScore(a));
}
function rankReadings(word, context) {
  const readings = scoredReadings(word);
  if (readings.length < 2) return readings;
  const traditional = context?.traditional ?? textScript(word) !== "simplified";
  const simplified = traditional ? toSimplified(word) : word;
  const narrowed = traditional ? readings.filter((e) => e.simplified === simplified) : [];
  const candidates = narrowed.length ? narrowed : readings;
  let pick = candidates[0];
  for (const reading of [context?.prefer, READINGS[word], READINGS[simplified]]) {
    const hit = reading ? candidates.find((e) => e.pinyin.toLowerCase() === reading) : void 0;
    if (hit) {
      pick = hit;
      break;
    }
  }
  return [pick, ...readings.filter((e) => e !== pick)];
}
function lookupWord(word, context) {
  return rankReadings(word, context)[0] ?? null;
}
function lookupReadings(word, context) {
  return rankReadings(word, context);
}
function lookupAll(word) {
  return lookupMap.get(word) || [];
}
function computeFrequencyScore(entry) {
  const def = entry.definition;
  const senses = def.split(/[;/]/).length;
  let score = senses * 10;
  const hsk = getHskLevel(entry.simplified);
  if (hsk) score += (7 - hsk) * 15;
  score += Math.max(0, 5 - entry.simplified.length) * 8;
  score += Math.min(def.length, 200) * 0.05;
  if (def.startsWith("surname ")) score -= 50;
  if (def.startsWith("variant of ") || def.startsWith("old variant of ")) score -= 40;
  if (def.includes("archaic") || def.includes("literary")) score -= 20;
  if (def.includes("dialect") || def.includes("slang")) score -= 10;
  if (def.startsWith("see ") && senses === 1) score -= 30;
  return score;
}
var scoreCache = /* @__PURE__ */ new WeakMap();
var scoreCacheHasHsk = false;
function frequencyScore(entry) {
  const hskLoaded = isHskLoaded();
  if (hskLoaded !== scoreCacheHasHsk) {
    scoreCache = /* @__PURE__ */ new WeakMap();
    scoreCacheHasHsk = hskLoaded;
  }
  let score = scoreCache.get(entry);
  if (score === void 0) {
    score = computeFrequencyScore(entry);
    scoreCache.set(entry, score);
  }
  return score;
}
function byFrequency(a, b) {
  return frequencyScore(b) - frequencyScore(a);
}
function takeRanked(buckets, limit) {
  const results = [];
  for (const bucket of buckets) {
    if (results.length >= limit) break;
    bucket.sort(byFrequency);
    for (let i = 0; i < bucket.length && results.length < limit; i++) {
      results.push(bucket[i]);
    }
  }
  return results;
}
function getRelatedWords(word, limit = 12) {
  if (!word || word.length < 1) return [];
  ensureCharIndex();
  const seen = /* @__PURE__ */ new Set();
  seen.add(word);
  const candidates = [];
  for (const char of word) {
    const charEntries = charIndex.get(char);
    if (!charEntries) continue;
    for (const entry of charEntries) {
      if (seen.has(entry.simplified)) continue;
      seen.add(entry.simplified);
      let shared = 0;
      for (const c of entry.simplified) if (word.includes(c)) shared++;
      candidates.push({ entry, shared });
    }
  }
  candidates.sort((a, b) => b.shared - a.shared || byFrequency(a.entry, b.entry));
  return candidates.slice(0, limit).map((c) => c.entry);
}
function searchDictionary(query, limit = 50) {
  if (!query.trim()) return [];
  const q = query.trim().toLowerCase();
  const isChineseQuery = isHanzi(q[0]);
  if (isChineseQuery) {
    return searchChinese(q, limit);
  } else {
    return searchEnglish(q, limit);
  }
}
function searchChinese(query, limit) {
  const exact = [];
  const prefix = [];
  const contains = [];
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
var TONE_MARKS2 = {
  \u0101: ["a", 1],
  \u00E1: ["a", 2],
  \u01CE: ["a", 3],
  \u00E0: ["a", 4],
  \u0113: ["e", 1],
  \u00E9: ["e", 2],
  \u011B: ["e", 3],
  \u00E8: ["e", 4],
  \u012B: ["i", 1],
  \u00ED: ["i", 2],
  \u01D0: ["i", 3],
  \u00EC: ["i", 4],
  \u014D: ["o", 1],
  \u00F3: ["o", 2],
  \u01D2: ["o", 3],
  \u00F2: ["o", 4],
  \u016B: ["u", 1],
  \u00FA: ["u", 2],
  \u01D4: ["u", 3],
  \u00F9: ["u", 4],
  \u01D6: ["\xFC", 1],
  \u01D8: ["\xFC", 2],
  \u01DA: ["\xFC", 3],
  \u01DC: ["\xFC", 4],
  \u0144: ["n", 2],
  \u0148: ["n", 3],
  \u01F9: ["n", 4],
  \u1E3F: ["m", 2]
};
var pinyinForms = [];
var pinyinFormsBuilt = false;
function ensurePinyinForms() {
  if (pinyinFormsBuilt) return;
  pinyinForms = entries.map((entry) => {
    const syllables = entry.pinyin.toLowerCase().normalize("NFC").split(/\s+/);
    let marked = "";
    let numbered = "";
    for (const syllable of syllables) {
      let tone = 5;
      let plain = "";
      for (const ch of syllable) {
        const mark = TONE_MARKS2[ch];
        if (mark) {
          tone = mark[1];
          plain += mark[0];
          marked += ch;
        } else if (/[a-zü]/.test(ch)) {
          plain += ch;
          marked += ch;
        }
      }
      if (plain) numbered += plain + tone;
    }
    return { marked, numbered };
  });
  pinyinFormsBuilt = true;
}
var EXACT = 2;
var PREFIX = 1;
var NO_MATCH = 0;
function matchNumbered(query, target) {
  let j = 0;
  for (let i = 0; i < query.length; i++) {
    const q = query[i];
    for (; ; ) {
      if (j >= target.length) return NO_MATCH;
      const t = target[j];
      if (q === t || q === "u" && t === "\xFC") {
        j++;
        break;
      }
      if (t >= "0" && t <= "9") {
        j++;
        continue;
      }
      return NO_MATCH;
    }
  }
  return /^\d*$/.test(target.slice(j)) ? EXACT : PREFIX;
}
function matchMarked(query, target) {
  if (query.length > target.length) return NO_MATCH;
  for (let i = 0; i < query.length; i++) {
    const q = query[i];
    const t = target[i];
    if (q === t) continue;
    const [qBase, qTone] = TONE_MARKS2[q] ?? [q, 0];
    const [tBase] = TONE_MARKS2[t] ?? [t, 0];
    if (qTone) return NO_MATCH;
    if (qBase !== tBase && !(qBase === "u" && tBase === "\xFC")) return NO_MATCH;
  }
  return query.length === target.length ? EXACT : PREFIX;
}
function searchPinyin(query, limit = 50) {
  const raw = query.trim().toLowerCase().normalize("NFC").replace(/u:/g, "\xFC").replace(/v/g, "\xFC");
  const hasMarks = [...raw].some((ch) => ch in TONE_MARKS2);
  const q = hasMarks ? raw.replace(/[^a-zü\u00c0-\u024f\u1e00-\u1eff]/g, "") : raw.replace(/0/g, "5").replace(/[^a-zü1-5]/g, "");
  if (!q || /^\d/.test(q)) return [];
  ensurePinyinForms();
  const exact = [];
  const prefix = [];
  for (let i = 0; i < entries.length; i++) {
    const form = pinyinForms[i];
    const result = hasMarks ? matchMarked(q, form.marked) : matchNumbered(q, form.numbered);
    if (result === EXACT) exact.push(entries[i]);
    else if (result === PREFIX) prefix.push(entries[i]);
  }
  const sortFn = (a, b) => frequencyScore(b) - frequencyScore(a);
  exact.sort(sortFn);
  prefix.sort((a, b) => a.simplified.length - b.simplified.length || sortFn(a, b));
  return [...exact, ...prefix].slice(0, limit);
}
var lowerDefinitions = [];
var lowerDefinitionsBuilt = false;
function ensureLowerDefinitions() {
  if (lowerDefinitionsBuilt) return;
  lowerDefinitions = entries.map((entry) => entry.definition.toLowerCase());
  lowerDefinitionsBuilt = true;
}
function searchEnglish(query, limit) {
  ensureLowerDefinitions();
  const exactMatch = [];
  const startsWith = [];
  const contains = [];
  for (let i = 0; i < entries.length; i++) {
    const defLower = lowerDefinitions[i];
    if (!defLower.includes(query)) continue;
    const entry = entries[i];
    const segments = defLower.split(/[;/]/).map((s) => s.trim());
    if (segments.some((s) => s === query)) {
      exactMatch.push(entry);
    } else if (segments.some((s) => s.startsWith(query))) {
      startsWith.push(entry);
    } else {
      contains.push(entry);
    }
  }
  return takeRanked([exactMatch, startsWith, contains], limit);
}

// src/segment.ts
function greedySegment(text, dict, maxWordLen = 6) {
  const chars = Array.from(text);
  const tokens = [];
  let i = 0;
  while (i < chars.length) {
    if (!isHanzi(chars[i])) {
      let j = i;
      while (j < chars.length && !isHanzi(chars[j])) j++;
      tokens.push({ text: chars.slice(i, j).join(""), value: null, neutral: true });
      i = j;
      continue;
    }
    let matched = false;
    for (let len = Math.min(maxWordLen, chars.length - i); len >= 1; len--) {
      const cand = chars.slice(i, i + len).join("");
      const value = dict.get(cand);
      if (value !== void 0) {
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
var _cutter = null;
function setWordCutter(cutter) {
  _cutter = cutter;
  cache.clear();
  dictWordCache.clear();
}
var MAX_WORD_LENGTH = 6;
var SPLIT = /* @__PURE__ */ new Set(["\u7A7F\u7740", "\u7A7F\u8457", "\u66F4\u6DF1", "\u7F8E\u7684"]);
function isWord(text, words) {
  return words.has(text) || words.has(toSimplified(text));
}
function cutText(text, traditional) {
  const chars = Array.from(text);
  let spans = [text];
  if (_cutter) {
    const source = normalizeHanzi(text);
    spans = [];
    let at = 0;
    for (const token of _cutter(traditional ? toSimplified(source) : source)) {
      const n = Array.from(token).length;
      spans.push(chars.slice(at, at + n).join(""));
      at += n;
    }
    if (at !== chars.length) spans = _cutter(text);
  }
  const words = getWordSet();
  const out = [];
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
    for (let i = 0; i < sc.length; ) {
      let len = Math.min(MAX_WORD_LENGTH, sc.length - i);
      while (len > 1 && !isWord(normalizeHanzi(sc.slice(i, i + len).join("")), words)) len--;
      out.push(sc.slice(i, i + len).join(""));
      i += len;
    }
  }
  return out;
}
var COUNTED = /[一二两兩三四五六七八九十百千万萬几幾这這那哪每半]$/;
var REPAID = /^[钱錢债債账賬书書]/;
var AGAIN = /^[来來回]/;
function contextReading(word, previous = "", next = "") {
  if (word === "\u53EA" && COUNTED.test(previous)) return "zh\u012B";
  if (word === "\u884C" && COUNTED.test(previous)) return "h\xE1ng";
  if ((word === "\u89C9" || word === "\u89BA") && COUNTED.test(previous)) return "ji\xE0o";
  if ((word === "\u8F7D" || word === "\u8F09") && COUNTED.test(previous)) return "z\u01CEi";
  if ((word === "\u8FD8" || word === "\u9084") && REPAID.test(next)) return "hu\xE1n";
  if (word === "\u91CD" && AGAIN.test(next)) return "ch\xF3ng";
  return void 0;
}
var HAN = /\p{Script=Han}/u;
function segment(text) {
  const script = textScript(normalizeHanzi(text));
  const traditional = script !== "simplified";
  const tokens = cutText(text, script === "traditional");
  const keys = tokens.map(normalizeHanzi);
  const segments = [];
  keys.forEach((key, t) => {
    const token = tokens[t];
    const context = { traditional, prefer: contextReading(key, keys[t - 1], keys[t + 1]) };
    const entry = HAN.test(key) ? lookupWord(key, context) ?? lookupWord(toSimplified(key), context) : null;
    if (!entry && !isHanzi(key)) {
      for (const c of token) {
        segments.push({ id: `seg-${segments.length}`, word: c, pinyin: "", definition: "", isKnown: false });
      }
      return;
    }
    segments.push({
      id: `seg-${segments.length}`,
      word: token,
      traditional: entry && entry.traditional !== token ? entry.traditional : void 0,
      pinyin: entry?.pinyin ?? "",
      definition: entry?.definition ?? "",
      isKnown: !!entry
    });
  });
  return segments;
}
var cache = /* @__PURE__ */ new Map();
function segmentText(text) {
  let segments = cache.get(text);
  if (!segments) {
    segments = segment(text);
    cache.set(text, segments);
  }
  return segments;
}
function knownWordLevel(percent) {
  if (percent >= 80) return "high";
  if (percent >= 50) return "medium";
  return "low";
}
var dictWordCache = /* @__PURE__ */ new Map();
var DICT_WORD_CACHE_MAX = 500;
function dictionaryWords(text) {
  const cached = dictWordCache.get(text);
  if (cached) return cached;
  const words = (cache.get(text) ?? segment(text)).filter((s) => s.isKnown).map((s) => s.word);
  if (dictWordCache.size >= DICT_WORD_CACHE_MAX) {
    const oldest = dictWordCache.keys().next().value;
    if (oldest !== void 0) dictWordCache.delete(oldest);
  }
  dictWordCache.set(text, words);
  return words;
}
function getKnownWordStats(text, knownWords) {
  if (!isDictionaryLoaded()) return null;
  const words = dictionaryWords(text);
  if (words.length === 0) return { known: 0, total: 0, percent: 0, level: "low" };
  let known = 0;
  for (const word of words) {
    if (knownWords.has(word)) known++;
  }
  const percent = Math.round(known / words.length * 100);
  return { known, total: words.length, percent, level: knownWordLevel(percent) };
}
function invalidateCache(text) {
  cache.delete(text);
  dictWordCache.delete(text);
}

// src/srs/sm2.ts
function sm2(quality, easeFactor, interval, repetitions) {
  let newEF = easeFactor;
  let newInterval = interval;
  let newReps = repetitions;
  if (quality >= 3) {
    if (newReps === 0) {
      newInterval = 1;
    } else if (newReps === 1) {
      newInterval = 6;
    } else {
      newInterval = Math.round(newInterval * newEF);
    }
    newReps++;
  } else {
    newReps = 0;
    newInterval = 1;
  }
  newEF = newEF + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  newEF = Math.max(1.3, newEF);
  const nextReview = Math.floor(Date.now() / 1e3) + newInterval * 86400;
  return {
    easeFactor: newEF,
    interval: newInterval,
    repetitions: newReps,
    nextReview
  };
}

// src/srs/anki.ts
var MIN_EASE = 1.3;
var START_EASE = 2.5;
var MIN = 60 * 1e3;
var DAY = 24 * 60 * 60 * 1e3;
var LEARNING_STEPS = [1, 10];
var GRADUATE_IVL = 1;
var EASY_IVL = 4;
function newCard(key, now = Date.now()) {
  return { key, due: now, ivl: 0, ease: START_EASE, reps: 0, lapses: 0, state: "learning" };
}
function fuzz(days) {
  if (days < 2) return days;
  const spread = Math.max(1, days * 0.05);
  return days + (Math.random() * 2 - 1) * spread;
}
function applyRating(card, rating, now = Date.now()) {
  const next = { ...card, reps: card.reps + 1 };
  if (card.state === "learning" || card.state === "relearning") {
    const step = Math.min(Math.floor(card.ivl), LEARNING_STEPS.length - 1);
    if (rating === 1) {
      next.ivl = 0;
      next.due = now + LEARNING_STEPS[0] * MIN;
    } else if (rating === 4) {
      next.state = "review";
      next.ivl = EASY_IVL;
      next.due = now + fuzz(EASY_IVL) * DAY;
    } else if (step + 1 < LEARNING_STEPS.length && rating === 2) {
      next.ivl = step;
      next.due = now + LEARNING_STEPS[step] * MIN;
    } else if (step + 1 < LEARNING_STEPS.length) {
      next.ivl = step + 1;
      next.due = now + LEARNING_STEPS[step + 1] * MIN;
    } else {
      next.state = "review";
      next.ivl = GRADUATE_IVL;
      next.due = now + fuzz(GRADUATE_IVL) * DAY;
    }
    return next;
  }
  if (rating === 1) {
    next.state = "relearning";
    next.lapses = card.lapses + 1;
    next.ease = Math.max(MIN_EASE, card.ease - 0.2);
    next.ivl = 0;
    next.due = now + LEARNING_STEPS[1] * MIN;
    return next;
  }
  let ivl;
  if (rating === 2) {
    ivl = Math.max(card.ivl + 1, card.ivl * 1.2);
    next.ease = Math.max(MIN_EASE, card.ease - 0.15);
  } else if (rating === 3) {
    ivl = Math.max(card.ivl + 1, card.ivl * card.ease);
  } else {
    ivl = Math.max(card.ivl + 1, card.ivl * card.ease * 1.3);
    next.ease = card.ease + 0.15;
  }
  next.ivl = Math.min(ivl, 365 * 10);
  next.due = now + fuzz(next.ivl) * DAY;
  return next;
}
function previewInterval(card, rating) {
  const next = applyRating({ ...card }, rating, Date.now());
  const ms = next.due - Date.now();
  if (ms < 60 * MIN) return `${Math.max(1, Math.round(ms / MIN))}m`;
  if (ms < DAY) return `${Math.round(ms / (60 * MIN))}h`;
  const days = Math.round(ms / DAY);
  if (days < 30) return `${days}d`;
  if (days < 365) return `${(days / 30.4).toFixed(1)}mo`;
  return `${(days / 365).toFixed(1)}y`;
}
// Annotate the CommonJS export names for ESM import in node:
0 && (module.exports = {
  HSK_COLORS,
  MIN_EASE,
  START_EASE,
  applyRating,
  applyTone,
  countHanzi,
  getAllWords,
  getHskLevel,
  getKnownWordStats,
  getRelatedWords,
  getWordSet,
  greedySegment,
  hasHanzi,
  invalidateCache,
  isDictionaryLoaded,
  isHanzi,
  isHskLoaded,
  isTraditionalText,
  knownWordLevel,
  loadDictionary,
  loadDictionaryData,
  loadHsk,
  loadHskData,
  lookupAll,
  lookupReadings,
  lookupWord,
  newCard,
  normalizeHanzi,
  normalizeHanziChar,
  numberedToMarks,
  previewInterval,
  searchDictionary,
  searchPinyin,
  segmentText,
  setDictionaryUrl,
  setHskUrl,
  setWordCutter,
  sm2,
  stripTones,
  textScript,
  toSimplified,
  zipPinyin
});
