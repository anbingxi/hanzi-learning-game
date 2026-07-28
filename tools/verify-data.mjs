// 验证生成数据：字数、无重复、拼音非空、组词覆盖率
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const expect = { 1: 3500, 2: 3000, 3: 1605 };
let fail = 0;

for (const n of [1, 2, 3]) {
  const data = JSON.parse(readFileSync(join(root, 'game', 'assets', 'resources', 'data', `level${n}.json`), 'utf8'));
  const src = readFileSync(join(root, `level-${n}.txt`), 'utf8').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  const seen = new Set(data.map((e) => e.c));
  const probs = [];
  if (data.length !== expect[n]) probs.push(`字数 ${data.length} != ${expect[n]}`);
  if (seen.size !== data.length) probs.push('有重复字');
  if (src.some((c) => !seen.has(c))) probs.push('缺原始字表中的字');
  const noPy = data.filter((e) => !e.py).length;
  if (noPy) probs.push(`${noPy} 字无拼音`);
  const noW = data.filter((e) => !e.w.length).length;
  const badWpy = data.reduce((s, e) => s + e.w.filter((w) => !w.py).length, 0);
  if (badWpy) probs.push(`${badWpy} 词无拼音`);
  console.log(`level${n}: ${data.length} 字, 无词 ${noW} (${(noW / data.length * 100).toFixed(1)}%)${probs.length ? ' | 问题: ' + probs.join('; ') : ' | OK'}`);
  fail += probs.length;
}
process.exit(fail ? 1 : 0);
