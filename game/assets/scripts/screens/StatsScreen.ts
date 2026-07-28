import { Graphics, Color } from 'cc';
import { mkBg, mkNode, mkLabel, mkPanel, mkButton, C } from '../ui/UI';
import { ScreenManager } from '../ui/ScreenManager';
import { SaveGame } from '../core/SaveGame';
import { GameData, LEVEL_NAMES } from '../core/GameData';
import { Router } from './Router';

export function showStats() {
    ScreenManager.push('stats', (root) => {
        mkBg(root);

        mkButton(root, 90, 76, C.panel, '←', 40, () => ScreenManager.pop(), -300, 580);
        mkLabel(root, '我的成绩', 48, C.yellow, 0, 580, { bold: true });

        const d = SaveGame.data;

        // 总览
        const top = mkPanel(root, 640, 130, C.panel, 24, 0, 450);
        mkLabel(top, `★ ${d.stars}`, 44, C.yellow, -220, 0, { bold: true, w: 200 });
        mkLabel(top, `🏅 ${SaveGame.badgeCount()} 徽章`, 36, C.white, 0, 0, { w: 220 });
        mkLabel(top, `🔥 ${d.streak} 天`, 36, C.white, 220, 0, { w: 180 });

        // 各星球掌握度（熟练度>=4 算掌握）
        const colors = [C.green, C.purple, C.primary];
        for (let i = 0; i < 3; i++) {
            const total = GameData.levels[i].length;
            let mastered = 0;
            for (const e of GameData.levels[i]) if ((d.prof[e.c] || 0) >= 4) mastered++;
            const y = 300 - i * 150;
            const row = mkPanel(root, 640, 120, C.panel, 24, 0, y);
            mkLabel(row, LEVEL_NAMES[i], 34, C.white, -220, 24, { bold: true, w: 200 });
            mkLabel(row, `${mastered} / ${total}`, 30, C.white, 180, 24, { w: 240 });
            // 进度条
            const barBg = mkNode('bar', row, 560, 22, 0, -28);
            const bg2 = barBg.addComponent(Graphics);
            bg2.fillColor = new Color(20, 26, 48);
            bg2.roundRect(-280, -11, 560, 22, 11);
            bg2.fill();
            const ratio = total ? mastered / total : 0;
            if (ratio > 0.005) {
                bg2.fillColor = colors[i];
                bg2.roundRect(-280, -11, Math.max(22, 560 * ratio), 22, 11);
                bg2.fill();
            }
        }

        // 近 7 天正确率
        mkLabel(root, '最近 7 天答题', 34, C.white, 0, -180, { bold: true });
        const chart = mkPanel(root, 640, 260, C.panel, 24, 0, -340);
        const cg = mkNode('bars', chart, 640, 260).addComponent(Graphics);
        for (let i = 6; i >= 0; i--) {
            const dt = new Date(Date.now() - i * 86400000);
            const p = (n: number) => (n < 10 ? '0' + n : '' + n);
            const key = `${dt.getFullYear()}-${p(dt.getMonth() + 1)}-${p(dt.getDate())}`;
            const h = d.hist[key];
            const x = -270 + (6 - i) * 90;
            const acc = h && h.total ? h.ok / h.total : 0;
            if (h && h.total) {
                cg.fillColor = acc >= 0.7 ? C.green : C.primary;
                const bh = Math.max(10, 150 * acc);
                cg.roundRect(x - 25, -95, 50, bh, 8);
                cg.fill();
            }
            mkLabel(chart, `${dt.getMonth() + 1}/${dt.getDate()}`, 20, C.gray, x, -115, { w: 80 });
            if (h && h.total) mkLabel(chart, `${Math.round(acc * 100)}%`, 22, C.white, x, 80, { w: 80 });
        }

        const learned = Object.keys(d.prof).length;
        mkLabel(root, `已接触 ${learned} 个字 · 继续加油！`, 30, C.gray, 0, -520);
    });
}
Router.showStats = showStats;
