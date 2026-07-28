import { mkBg, mkLabel, mkPanel, mkButton, C } from '../ui/UI';
import { ScreenManager } from '../ui/ScreenManager';
import { SaveGame } from '../core/SaveGame';
import { GameData, STAGE_SIZE } from '../core/GameData';
import { Speech } from '../core/Speech';
import { dayNum, todayStr } from '../core/Srs';
import { genCustomQuiz, shuffle } from '../core/QuizGen';
import { CharEntry } from '../core/Types';
import { Router } from './Router';

// 每日 10 题：错字 4 + 到期复习 4 + 新字预习 2，不足互补
function buildDailySet(): CharEntry[] {
    const picked = new Set<string>();
    const out: CharEntry[] = [];
    const take = (cands: string[], n: number) => {
        for (const c of shuffle(cands)) {
            if (out.length >= 10 || n <= 0) break;
            const e = GameData.entry(c);
            if (e && !picked.has(c)) { picked.add(c); out.push(e); n--; }
        }
    };

    take(Object.keys(SaveGame.data.wrong), 4);
    take(SaveGame.dueChars(dayNum()), 4);

    // 新字：最远进度星球的下一关
    let level = 0;
    for (let i = 2; i >= 0; i--) if (SaveGame.clearedCount(i) > 0) { level = i; break; }
    const nextStage = Math.min(SaveGame.maxCleared(level) + 1, GameData.stageCount(level) - 1);
    const newChars = GameData.stageChars(level, nextStage).map((e) => e.c);
    take(newChars, 10 - out.length);

    // 仍不足（全新玩家）：从头补
    if (out.length < 10) take(GameData.levels[0].slice(0, 50).map((e) => e.c), 10 - out.length);
    return out;
}

export function showDaily() {
    ScreenManager.push('daily', (root) => {
        mkBg(root);

        mkButton(root, 90, 76, C.panel, '←', 40, () => ScreenManager.pop(), -300, 580);
        mkLabel(root, '每日练习', 48, C.yellow, 0, 580, { bold: true });

        const d = SaveGame.data;
        mkLabel(root, todayStr(), 34, C.white, 0, 480);
        mkLabel(root, d.streak > 0 ? `🔥 已连续打卡 ${d.streak} 天` : '今天开始打卡吧！', 36, C.primary, 0, 400, { bold: true });

        // 近 7 天签到点
        const cal = mkPanel(root, 620, 130, C.panel, 24, 0, 270);
        const signed = new Set(d.sign);
        for (let i = 6; i >= 0; i--) {
            const dt = new Date(Date.now() - i * 86400000);
            const p = (n: number) => (n < 10 ? '0' + n : '' + n);
            const key = `${dt.getFullYear()}-${p(dt.getMonth() + 1)}-${p(dt.getDate())}`;
            const x = -270 + (6 - i) * 90;
            mkLabel(cal, signed.has(key) ? '✅' : '⚪', 44, C.white, x, 12, { w: 80 });
            mkLabel(cal, `${dt.getMonth() + 1}/${dt.getDate()}`, 22, C.gray, x, -40, { w: 80 });
        }

        if (SaveGame.dailyDone()) {
            mkLabel(root, '今天的练习完成啦！\n明天再来哦 🌟', 46, C.green, 0, 0, { bold: true });
            return;
        }

        mkLabel(root, '今日菜单：\n🔴 消灭错字 ×4\n🔵 温故知新 ×4\n🟢 预习新字 ×2', 38, C.white, 0, -30);
        mkLabel(root, '完成可得双倍星星！', 32, C.yellow, 0, -260);
        mkButton(root, 380, 110, C.green, '开始练习 🚀', 42, () => {
            const set = buildDailySet();
            const pool = GameData.levels[0].concat(set);
            Router.showQuiz!(genCustomQuiz(set, pool, Speech.asrOk), { mode: 'daily' });
        }, 0, -420);
    });
}
Router.showDaily = showDaily;
