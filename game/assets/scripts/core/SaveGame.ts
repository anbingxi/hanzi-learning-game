import { nextItv, dueDay, dayNum, todayStr } from './Srs';

export interface WrongRec { n: number; streak: number; }
export interface SaveData {
    v: 1;
    stars: number;                          // 星星货币
    petFood: number;
    petLevel: number;                       // 1-10
    prof: Record<string, number>;           // 熟练度 0-5，>=4 已掌握
    wrong: Record<string, WrongRec>;        // 错字本
    stageStars: Record<string, number>;     // "level-stage" -> 1..3
    srs: Record<string, { itv: number; due: number }>;
    sign: string[];                         // 签到日期，保留 60 天
    streak: number;                         // 连续签到天数
    lastSign: string;
    daily: { date: string; done: boolean };
    hist: Record<string, { ok: number; total: number }>; // 近 14 天答题
    settings: { engine: 'embedded' | 'system' };
}

const KEY = 'hanzi-planet-save';

interface StorageLike { getItem(k: string): string | null; setItem(k: string, v: string): void; }
let storage: StorageLike = (globalThis as any).localStorage || (() => {
    const m: Record<string, string> = {};
    return { getItem: (k: string) => (k in m ? m[k] : null), setItem: (k: string, v: string) => { m[k] = v; } };
})();
export function setStorage(s: StorageLike) { storage = s; }

function fresh(): SaveData {
    return {
        v: 1, stars: 0, petFood: 0, petLevel: 1,
        prof: {}, wrong: {}, stageStars: {}, srs: {},
        sign: [], streak: 0, lastSign: '',
        daily: { date: '', done: false }, hist: {},
        settings: { engine: 'embedded' },
    };
}

export class SaveGame {
    static data: SaveData = fresh();

    static load() {
        try {
            const raw = storage.getItem(KEY);
            if (raw) this.data = { ...fresh(), ...JSON.parse(raw) };
        } catch (e) { this.data = fresh(); }
    }

    static save() {
        try { storage.setItem(KEY, JSON.stringify(this.data)); } catch (e) { /* 存储满则忽略 */ }
    }

    // weight: 普通 1，跟读对 2
    static recordAnswer(c: string, ok: boolean, weight = 1) {
        const d = this.data;
        const p = d.prof[c] || 0;
        d.prof[c] = Math.max(0, Math.min(5, ok ? p + weight : p - 2));

        const w = d.wrong[c];
        if (ok) {
            if (w) {
                w.streak++;
                if (w.streak >= 3) delete d.wrong[c];
            }
        } else {
            if (w) { w.n++; w.streak = 0; }
            else d.wrong[c] = { n: 1, streak: 0 };
        }

        const day = dayNum();
        const s = d.srs[c] || { itv: -1, due: 0 };
        const itv = nextItv(s.itv < 0 ? -1 : s.itv, ok);
        d.srs[c] = { itv, due: dueDay(itv, day) };

        const t = todayStr();
        const h = d.hist[t] || { ok: 0, total: 0 };
        h.total++; if (ok) h.ok++;
        d.hist[t] = h;
        const keys = Object.keys(d.hist).sort();
        while (keys.length > 14) delete d.hist[keys.shift()!];
        this.save();
    }

    static finishStage(level: number, stage: number, starsGot: number) {
        const d = this.data;
        const k = `${level}-${stage}`;
        d.stageStars[k] = Math.max(d.stageStars[k] || 0, starsGot);
        this.grantStars(10 * starsGot);
        this.save();
    }

    static grantStars(n: number) {
        const d = this.data;
        d.stars += n;
        d.petFood += n;
        while (d.petLevel < 10 && d.petFood >= d.petLevel * 30) {
            d.petFood -= d.petLevel * 30;
            d.petLevel++;
        }
    }

    // 已解锁的最大关卡下标（0 起）；-1 表示尚未通任何关
    static maxCleared(level: number): number {
        const d = this.data;
        let max = -1;
        for (const k of Object.keys(d.stageStars)) {
            const [l, s] = k.split('-').map(Number);
            if (l === level && d.stageStars[k] >= 1 && s > max) max = s;
        }
        return max;
    }

    static clearedCount(level: number): number {
        let n = 0;
        for (const k of Object.keys(this.data.stageStars)) {
            if (k.startsWith(level + '-') && this.data.stageStars[k] >= 1) n++;
        }
        return n;
    }

    static badgeCount(): number {
        let cleared = 0;
        for (const k of Object.keys(this.data.stageStars)) if (this.data.stageStars[k] >= 1) cleared++;
        return Math.floor(cleared / 10);
    }

    static signToday() {
        const d = this.data;
        const t = todayStr();
        if (d.lastSign === t) return;
        const y = new Date(Date.now() - 86400000);
        const p = (n: number) => (n < 10 ? '0' + n : '' + n);
        const yStr = `${y.getFullYear()}-${p(y.getMonth() + 1)}-${p(y.getDate())}`;
        d.streak = d.lastSign === yStr ? d.streak + 1 : 1;
        d.lastSign = t;
        d.sign.push(t);
        while (d.sign.length > 60) d.sign.shift();
        this.save();
    }

    static dailyDone(): boolean {
        return this.data.daily.date === todayStr() && this.data.daily.done;
    }

    static completeDaily() {
        this.data.daily = { date: todayStr(), done: true };
        this.signToday();
        this.save();
    }

    static dueChars(day: number): string[] {
        const d = this.data;
        return Object.keys(d.srs).filter((c) => d.srs[c].due <= day)
            .sort((a, b) => d.srs[a].due - d.srs[b].due);
    }
}
