import { CharEntry, Question, QType } from './Types';

export function shuffle<T>(arr: T[]): T[] {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
}

function pick<T>(arr: T[], n: number): T[] {
    return shuffle(arr).slice(0, n);
}

// 干扰字：与目标不同字、不同音（同音字会让听音题两个都算对，必须排除）
function charDistractors(target: CharEntry, pool: CharEntry[], n: number): string[] {
    let cands = pool.filter((e) => e.c !== target.c && e.py !== target.py);
    if (cands.length < n) cands = pool.filter((e) => e.c !== target.c);
    return pick(cands, n).map((e) => e.c);
}

function pinyinDistractors(target: CharEntry, pool: CharEntry[], n: number): string[] {
    const seen = new Set([target.py]);
    const out: string[] = [];
    for (const e of shuffle(pool)) {
        if (out.length >= n) break;
        if (!seen.has(e.py)) { seen.add(e.py); out.push(e.py); }
    }
    return out;
}

export function makeQuestion(type: QType, target: CharEntry, pool: CharEntry[]): Question {
    if (type === 'word' && target.w.length) {
        const word = target.w[Math.floor(Math.random() * target.w.length)];
        return {
            type, target, word,
            options: shuffle([target.c, ...charDistractors(target, pool, 3)]),
            answer: target.c,
        };
    }
    if (type === 'pinyin') {
        return {
            type, target,
            options: shuffle([target.py, ...pinyinDistractors(target, pool, 3)]),
            answer: target.py,
        };
    }
    if (type === 'read') {
        const word = target.w.length ? target.w[0] : undefined;
        return { type, target, word, options: [], answer: target.c };
    }
    // mole（听音选字）兜底
    return {
        type: 'mole', target,
        options: shuffle([target.c, ...charDistractors(target, pool, 3)]),
        answer: target.c,
    };
}

// 每关：从可用玩法抽 2 种，10 字每字 1 题
export function genStageQuiz(chars: CharEntry[], pool: CharEntry[], allowRead: boolean): Question[] {
    const types: QType[] = ['mole', 'pinyin', 'word'];
    if (allowRead) types.push('read');
    const chosen = pick(types, 2);
    const qs = chars.map((c, i) => {
        let t = chosen[i % 2];
        if (t === 'word' && !c.w.length) t = 'mole';
        return makeQuestion(t, c, pool);
    });
    return shuffle(qs);
}

// 自选字集（错字本/每日练习）：每字 1 题，类型混合
export function genCustomQuiz(chars: CharEntry[], pool: CharEntry[], allowRead: boolean): Question[] {
    const qs = chars.map((c, i) => {
        const types: QType[] = ['mole', 'pinyin'];
        if (c.w.length) types.push('word');
        if (allowRead && i % 4 === 3) types.push('read');
        const t = types[Math.floor(Math.random() * types.length)];
        return makeQuestion(t, c, pool);
    });
    return shuffle(qs);
}
