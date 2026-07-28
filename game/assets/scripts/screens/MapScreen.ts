import { Node } from 'cc';
import { mkBg, mkNode, mkLabel, mkPanel, mkButton, mkStars, C, W } from '../ui/UI';
import { ScreenManager } from '../ui/ScreenManager';
import { SaveGame } from '../core/SaveGame';
import { GameData, LEVEL_NAMES } from '../core/GameData';
import { Router } from './Router';

const COLS = 4, ROWS = 6, PER_PAGE = COLS * ROWS;

export function showMap(level: number) {
    ScreenManager.push('map', (root) => {
        mkBg(root);

        mkButton(root, 90, 76, C.panel, '←', 40, () => ScreenManager.pop(), -300, 580);
        mkLabel(root, LEVEL_NAMES[level], 48, C.yellow, 0, 580, { bold: true });
        mkLabel(root, `★ ${SaveGame.data.stars}`, 32, C.yellow, 280, 580, { w: 160 });

        const total = GameData.stageCount(level);
        const pages = Math.ceil(total / PER_PAGE);
        const maxCleared = SaveGame.maxCleared(level);
        let page = Math.min(pages - 1, Math.max(0, Math.floor((maxCleared + 1) / PER_PAGE)));

        const grid = mkNode('grid', root, W, 900, 0, 0);
        const pageLabel = mkLabel(root, '', 30, C.white, 0, -560, { w: 300 });

        const render = () => {
            grid.removeAllChildren();
            pageLabel.string = `${page + 1} / ${pages} 页`;
            const start = page * PER_PAGE;
            for (let i = start; i < Math.min(total, start + PER_PAGE); i++) {
                const idx = i - start;
                const col = idx % COLS, row = Math.floor(idx / COLS);
                const x = -255 + col * 170;
                const y = 380 - row * 155;
                const unlocked = i <= maxCleared + 1;
                const stars = SaveGame.data.stageStars[`${level}-${i}`] || 0;
                const color = !unlocked ? C.gray : stars > 0 ? C.blue : C.primary;
                const cell = mkPanel(grid, 150, 135, color, 20, x, y);
                mkLabel(cell, unlocked ? `${i + 1}` : '🔒', 44, C.white, 0, 18, { bold: true, w: 150 });
                if (unlocked) mkStars(cell, stars, 3, 26, 0, -34);
                if (unlocked) {
                    cell.on(Node.EventType.TOUCH_END, () => Router.showLearn!(level, i));
                }
            }
        };
        render();

        mkButton(root, 130, 80, C.panel, '‹ 上页', 30, () => { if (page > 0) { page--; render(); } }, -220, -560);
        mkButton(root, 130, 80, C.panel, '下页 ›', 30, () => { if (page < pages - 1) { page++; render(); } }, 220, -560);
    });
}
Router.showMap = showMap;
