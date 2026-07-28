// 简化间隔重复：答对进下一档，答错回第 0 档
export const INTERVALS = [1, 3, 7, 15, 30];

export function nextItv(itv: number, ok: boolean): number {
    return ok ? Math.min(itv + 1, INTERVALS.length - 1) : 0;
}

export function dueDay(itv: number, day: number): number {
    return day + INTERVALS[itv];
}

// 本地日序号（按本地时区自然日）
export function dayNum(): number {
    const d = new Date();
    return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000);
}

export function todayStr(): string {
    const d = new Date();
    const p = (n: number) => (n < 10 ? '0' + n : '' + n);
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
