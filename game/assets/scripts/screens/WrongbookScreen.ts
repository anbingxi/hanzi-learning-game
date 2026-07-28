import { Node } from 'cc';
import { mkBg, mkNode, mkLabel, mkPanel, mkButton, C, W } from '../ui/UI';
import { ScreenManager } from '../ui/ScreenManager';
import { SaveGame } from '../core/SaveGame';
import { GameData } from '../core/GameData';
import { Speech } from '../core/Speech';
import { genCustomQuiz, shuffle } from '../core/QuizGen';
import { CharEntry } from '../core/Types';
import { Router } from './Router';

const PER_PAGE = 6;

export function showWrongbook() {
    ScreenManager.push('wrongbook', (root) => {
        mkBg(root);

        mkButton(root, 90, 76, C.panel, '←', 40, () => ScreenManager.pop(), -300, 580);
        mkLabel(root, '错字本', 48, C.yellow, 0, 580, { bold: true });

        const wrong = SaveGame.data.wrong;
        const chars = Object.keys(wrong).filter((c) => GameData.entry(c));

        if (!chars.length) {
            mkLabel(root, '错字本是空的\n太棒啦！🎉', 52, C.white, 0, 100, { bold: true });
            mkLabel(root, '答错的字会自动收进这里\n连对 3 次就会消掉', 32, C.gray, 0, -100);
            return;
        }

        mkLabel(root, `还有 ${chars.length} 个字要消灭，连对 3 次就消掉！`, 30, C.white, 0, 500, { w: 680 });

        let page = 0;
        const pages = Math.ceil(chars.length / PER_PAGE);
        const listArea = mkNode('list', root, W, 820, 0, 40);
        const pageLabel = mkLabel(root, '', 28, C.white, 0, -420, { w: 200 });

        const render = () => {
            listArea.removeAllChildren();
            pageLabel.string = pages > 1 ? `${page + 1}/${pages}` : '';
            chars.slice(page * PER_PAGE, (page + 1) * PER_PAGE).forEach((c, i) => {
                const e = GameData.entry(c)!;
                const rec = wrong[c];
                const row = mkPanel(listArea, 640, 110, C.panel, 20, 0, 340 - i * 128);
                mkLabel(row, e.c, 60, C.white, -250, 0, { bold: true, w: 100 });
                mkLabel(row, e.py, 34, C.primary, -110, 0, { w: 160 });
                mkLabel(row, `错${rec.n}次`, 26, C.gray, 40, 0, { w: 110 });
                const dots = '●'.repeat(rec.streak) + '○'.repeat(Math.max(0, 3 - rec.streak));
                mkLabel(row, dots, 30, C.green, 170, 0, { w: 130 });
                row.on(Node.EventType.TOUCH_END, () => Speech.speak(e.c));
            });
        };
        render();

        if (pages > 1) {
            mkButton(root, 120, 76, C.panel, '‹', 36, () => { if (page > 0) { page--; render(); } }, -200, -420);
            mkButton(root, 120, 76, C.panel, '›', 36, () => { if (page < pages - 1) { page++; render(); } }, 200, -420);
        }

        mkButton(root, 380, 100, C.red, '开始消灭错字！', 38, () => {
            const targets = shuffle(chars).slice(0, 8).map((c) => GameData.entry(c)!) as CharEntry[];
            const levels = new Set(targets.map((e) => GameData.levelOf.get(e.c) || 0));
            let pool: CharEntry[] = [];
            for (const l of levels) pool = pool.concat(GameData.levels[l]);
            Router.showQuiz!(genCustomQuiz(targets, pool, Speech.asrOk), { mode: 'wrong' });
        }, 0, -540);
    });
}
Router.showWrongbook = showWrongbook;
