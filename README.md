# 中文 zhongwen

Chinese-language toolkit for web and React Native apps: CC-CEDICT dictionary,
word segmentation, pinyin utilities, HSK levels, spaced repetition, and
text-to-speech.

## Install

Consumed as a git dependency — `dist/` is committed so installs need no build
step:

```jsonc
// package.json
"dependencies": {
  "@jqin/zhongwen": "github:jqin/zhongwen"
}
```

Pin to a commit for reproducible builds: `github:jqin/zhongwen#<sha>`.

## Modules

| Import | What's there |
|---|---|
| `@jqin/zhongwen` | Everything below except TTS |
| — `hanzi` | `isHanzi` / `hasHanzi` / `countHanzi` (CJK basic + ext-A/B+ + compat), `normalizeHanzi` (look-alike code points such as Kangxi radicals ⼼ → 心) |
| — `pinyin` | `numberedToMarks` (`ni3 hao3` → `nǐ hǎo`), `applyTone`, `stripTones`, `zipPinyin` |
| — `dictionary` | CC-CEDICT singleton: `loadDictionary()` / `loadDictionaryData()`, `lookupWord` / `lookupReadings` (customary reading first; see [Readings](#readings)), `textScript` / `isTraditionalText` / `toSimplified`, `searchDictionary` (Chinese + English), `searchPinyin` (tone marks, tone numbers or none), `getRelatedWords` |
| — `segment` | `greedySegment` (longest-match, dependency-free), `segmentText` with an injectable `setWordCutter` (plug in jieba; traditional text is handed to it in simplified), `getKnownWordStats` / `knownWordLevel` |
| — `hsk` | HSK 3.0 level index: `loadHsk()` / `loadHskData()`, `getHskLevel`, `HSK_COLORS` |
| — `srs/sm2` | Classic SM-2 (`sm2(quality, ease, interval, reps)`) |
| — `srs/anki` | Anki-style scheduler with learning steps (`newCard`, `applyRating`, `previewInterval`) |
| `@jqin/zhongwen/tts-web` | Web Speech API TTS: `speak(text, {voice, rate, onBoundary})` → Promise, `speakSlow`, `stop`, `isSpeaking`. SSR-safe. |
| `@jqin/zhongwen/tts-expo` | expo-speech TTS: `speak`, `speakSlow`, `stop`. Needs the `expo-speech` peer. |

## Data

Apps host their own dictionary/HSK JSON (it's ~10 MB); the package ships the
build scripts that produce it:

```bash
npx zhongwen-build-cedict public/cedict.json   # CC-CEDICT → [s, t, pinyin, def][] tuples
npx zhongwen-build-hsk    public/hsk.json      # HSK 3.0 → { word: level }
```

Load with `setDictionaryUrl('/cedict.json'); await loadDictionary()` (fetch),
or `loadDictionaryData(tuples)` / `loadHskData(map)` for bundled data.

## Readings

CC-CEDICT lists a word's readings in no particular order. `lookupWord` puts
the one most likely meant in running text first:

- **Characters and words** take the reading in `src/readings-data.ts`:
  Unihan's most customary reading for each polyphonic character (什 shén,
  為 wèi, 雨 yǔ), corrected where a character standing alone is mostly a
  particle or another everyday sense (得 de, 长 cháng, 著 zhe), plus a
  reviewed list of words whose dictionary order put a rare sense first
  (好吃 hǎo chī, 告诉 gào su, 妻子 qī zi). Everything else falls back to
  scoring the entries (surnames and variants last, then the fuller definition).
- **Traditional text** (`{ traditional: true }`, the default unless the word
  is clearly simplified) only considers what a character stands for there:
  乾 is 干 gān "dry", not qián.
- **`segmentText`** also reads a few characters from their neighbours:
  一只 zhī, 几行 háng, 一觉 jiào, 千载 zǎi, 还钱 huán, 重来 chóng. It cuts
  traditional text through its simplified form, cuts tokens the cutter gives
  that aren't words again against the dictionary instead of into single
  characters, and looks up mixed-script words (執着) in simplified.

Rebuild the table after changing `scripts/build-readings.mjs` or updating
CC-CEDICT (needs `unzip`):

```bash
node bin/build-cedict.mjs /tmp/cedict.json
pnpm build:readings /tmp/cedict.json
pnpm build
```

## Developing

```bash
pnpm install
pnpm test        # vitest
pnpm typecheck
pnpm build       # tsup → dist/ (ESM + CJS + d.ts)
```

**`dist/` is committed on purpose** — consumers install from git, so rebuild
and commit `dist/` in the same commit as any `src/` change:

```bash
pnpm build && git add -A && git commit
```

## License

MIT. Dictionary data built by the scripts comes from
[CC-CEDICT](https://cc-cedict.org/) (CC BY-SA 4.0) and the
[HSK 3.0 word list](https://github.com/andycburke/HSK-3.0-Word-List); the
character readings in `src/readings-data.ts` from the
[Unicode Han Database](https://www.unicode.org/reports/tr38/) (Unicode License).
