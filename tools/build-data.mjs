// level-*.txt + raw/dict.txt(jieba 词频) -> ../game/assets/resources/data/level{1,2,3}.json
// 条目: { c, py, w:[{t,py}] }  组词=含该字的2字词按频次前3，无2字词时补3字词
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { pinyin } from 'pinyin-pro';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const outDir = join(root, 'game', 'assets', 'resources', 'data');
mkdirSync(outDir, { recursive: true });

const isHan = (s) => /^[一-鿿]+$/.test(s);

// 全部字表字集合（组词的其他字尽量落在字表内，避免超纲怪词）
const levels = [1, 2, 3].map((n) =>
  readFileSync(join(root, `level-${n}.txt`), 'utf8')
    .split(/\r?\n/).map((s) => s.trim()).filter(Boolean)
);
const allChars = new Set(levels.flat());

// char -> [{t, f}] 候选词（jieba 词频）
const cand = new Map();
for (const line of readFileSync(join(root, 'tools', 'raw', 'dict.txt'), 'utf8').split('\n')) {
  const [word, freqStr] = line.trim().split(/\s+/);
  if (!word || word.length < 2 || word.length > 3 || !isHan(word)) continue;
  const f = Number(freqStr) || 0;
  if (![...word].every((ch) => allChars.has(ch))) continue;
  for (const ch of new Set(word)) {
    if (!cand.has(ch)) cand.set(ch, []);
    cand.get(ch).push({ t: word, f });
  }
}

// 兜底：新华词典词表（无频次，f=0，仅在 jieba 无词时用）
const backup = new Map();
for (const e of JSON.parse(readFileSync(join(root, 'tools', 'raw', 'ci.json'), 'utf8'))) {
  const word = e.ci;
  if (!word || word.length < 2 || word.length > 3 || !isHan(word)) continue;
  for (const ch of new Set(word)) {
    if (!backup.has(ch)) backup.set(ch, []);
    if (backup.get(ch).length < 6) backup.get(ch).push(word);
  }
}

let noWord = [];
levels.forEach((chars, i) => {
  const entries = chars.map((c) => {
    const list = (cand.get(c) || []).sort((a, b) => b.f - a.f);
    const two = list.filter((x) => x.t.length === 2).slice(0, 3);
    let picked = two.length ? two : list.slice(0, 2); // 无2字词退而取3字词
    if (!picked.length) {
      const bk = (backup.get(c) || []).sort((a, b) => a.length - b.length).slice(0, 3);
      picked = bk.map((t) => ({ t, f: 0 }));
    }
    if (!picked.length) noWord.push(c);
    return {
      c,
      py: pinyin(c, { toneType: 'symbol' }),
      w: picked.map((x) => ({ t: x.t, py: pinyin(x.t, { toneType: 'symbol' }) })),
    };
  });
  writeFileSync(join(outDir, `level${i + 1}.json`), JSON.stringify(entries), 'utf8');
  console.log(`level${i + 1}.json: ${entries.length} chars`);
});
console.log(`无组词字数: ${noWord.length}`);
writeFileSync(join(root, 'tools', 'no-word-chars.txt'), noWord.join('\n'), 'utf8');
