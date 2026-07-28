// 纯逻辑单测（tsx 直跑 TS）：PinyinUtil / Srs / QuizGen / SaveGame
import { comparePinyin, parseSyllable } from '../game/assets/scripts/core/PinyinUtil.ts';
import { nextItv, dueDay, INTERVALS } from '../game/assets/scripts/core/Srs.ts';
import { genStageQuiz, genCustomQuiz, makeQuestion } from '../game/assets/scripts/core/QuizGen.ts';
import { SaveGame, setStorage } from '../game/assets/scripts/core/SaveGame.ts';

let pass = 0, fail = 0;
const eq = (name, a, b) => {
    if (JSON.stringify(a) === JSON.stringify(b)) { pass++; }
    else { fail++; console.error(`FAIL ${name}: got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`); }
};

// PinyinUtil
eq('parse tài', parseSyllable('tài'), { base: 'tai', tone: 4 });
eq('parse lǜ', parseSyllable('lǜ'), { base: 'lv', tone: 4 });
eq('cmp ok', comparePinyin('tài', 'tài'), 'ok');
eq('cmp tone', comparePinyin('tài', 'tāi'), 'tone');
eq('cmp no', comparePinyin('tài', 'mǎ'), 'no');

// Srs
eq('itv up', nextItv(0, true), 1);
eq('itv reset', nextItv(3, false), 0);
eq('itv cap', nextItv(9, true), INTERVALS.length - 1);
eq('due', dueDay(1, 100), 103);

// QuizGen
const mk = (c, py, w = []) => ({ c, py, w });
const pool = 'abcdefghijklmnop'.split('').map((x, i) => mk('字' + i, 'py' + i, [{ t: '字' + i + '词', py: 'w' + i }]));
const chars = pool.slice(0, 10);
const qs = genStageQuiz(chars, pool, false);
eq('quiz count', qs.length, 10);
eq('quiz no read (asr off)', qs.every((q) => q.type !== 'read'), true);
eq('quiz options valid', qs.every((q) => q.type === 'read' || (q.options.length === 4 && q.options.includes(q.answer))), true);
eq('quiz covers all chars', new Set(qs.map((q) => q.target.c)).size, 10);
const wq = makeQuestion('word', mk('太', 'tài', [{ t: '太阳', py: 'tài yáng' }]), pool);
eq('word question has word', !!wq.word, true);
eq('word fallback no words', makeQuestion('word', mk('鑫', 'xīn'), pool).type, 'mole');

// SaveGame
const mem = {};
setStorage({ getItem: (k) => mem[k] ?? null, setItem: (k, v) => { mem[k] = v; } });
SaveGame.load();
SaveGame.recordAnswer('太', false);
eq('wrong added', SaveGame.data.wrong['太'].n, 1);
SaveGame.recordAnswer('太', true);
SaveGame.recordAnswer('太', true);
SaveGame.recordAnswer('太', true);
eq('wrong removed after 3 streak', SaveGame.data.wrong['太'], undefined);
eq('prof clamp', SaveGame.data.prof['太'] <= 5, true);
SaveGame.finishStage(0, 0, 3);
eq('stage stars', SaveGame.data.stageStars['0-0'], 3);
eq('stars granted', SaveGame.data.stars, 30);
SaveGame.finishStage(0, 0, 1);
eq('stage stars keep max', SaveGame.data.stageStars['0-0'], 3);
eq('maxCleared', SaveGame.maxCleared(0), 0);
eq('badge 0', SaveGame.badgeCount(), 0);
SaveGame.signToday();
eq('streak 1', SaveGame.data.streak, 1);
SaveGame.signToday();
eq('streak same day no dup', SaveGame.data.streak, 1);
SaveGame.completeDaily();
eq('daily done', SaveGame.dailyDone(), true);
// 重载持久化
SaveGame.load();
eq('persist stars', SaveGame.data.stars, 40); // 重玩也给星：30 + 10

// 宠物升级：30 食物 -> 2 级
eq('pet level', SaveGame.data.petLevel, 2);

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
