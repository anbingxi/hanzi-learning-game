import { Node } from 'cc';
import { mkBg, mkNode, mkLabel, mkPanel, mkButton, C, W } from '../ui/UI';
import { ScreenManager } from '../ui/ScreenManager';
import { GameData } from '../core/GameData';
import { Speech } from '../core/Speech';
import { comparePinyin } from '../core/PinyinUtil';
import { genStageQuiz } from '../core/QuizGen';
import { Router } from './Router';

export function showLearn(level: number, stage: number) {
    ScreenManager.push('learn', (root) => {
        const chars = GameData.stageChars(level, stage);
        let idx = 0;

        mkBg(root);

        mkButton(root, 90, 76, C.panel, '←', 40, () => ScreenManager.pop(), -300, 580);
        mkLabel(root, `第 ${stage + 1} 关 · 认字`, 42, C.yellow, 0, 580, { bold: true });
        const progress = mkLabel(root, '', 32, C.white, 285, 580, { w: 140 });

        const cardArea = mkNode('card-area', root, W, 900, 0, 40);
        const navArea = mkNode('nav', root, W, 120, 0, -540);

        const startQuiz = () => {
            const qs = genStageQuiz(chars, GameData.distractorPool(level, stage), Speech.asrOk);
            ScreenManager.replaceTop('quiz', (n) => Router.buildQuiz!(n, qs, { mode: 'stage', level, stage }));
        };

        const render = () => {
            cardArea.removeAllChildren();
            navArea.removeAllChildren();
            const e = chars[idx];
            progress.string = `${idx + 1}/${chars.length}`;

            const card = mkPanel(cardArea, 620, 760, C.card, 36, 0, 30);
            mkLabel(card, e.py, 60, C.primary, 0, 260, { bold: true });
            const big = mkLabel(card, e.c, 260, C.ink, 0, 90, { bold: true });
            big.node.on(Node.EventType.TOUCH_END, () => Speech.speak(e.c));

            mkButton(card, 130, 84, C.blue, '🔊', 40, () => Speech.speak(e.c), Speech.asrOk ? -90 : 0, -90);
            const readState = mkLabel(cardArea, '', 30, C.yellow, 0, -420, { bold: true, w: 640 });
            if (Speech.asrOk) {
                mkButton(card, 130, 84, C.green, '🎤', 40, async () => {
                    readState.string = '请大声读出来…';
                    const cands = await Speech.listen();
                    if (!cands.length) { readState.string = '没听清，再试一次吧'; return; }
                    if (cands.some((s) => s.includes(e.c))) {
                        readState.string = '读得真准！👍';
                        return;
                    }
                    const first = cands[0].trim();
                    const ent = first ? GameData.entry(first[0]) : undefined;
                    if (ent && comparePinyin(e.py, ent.py) === 'tone') {
                        readState.string = '声调不太对，听老师读一遍～';
                    } else {
                        readState.string = '再听一遍，跟着读～';
                    }
                    Speech.speak(e.c);
                }, 90, -90);
            }

            // 组词区
            e.w.slice(0, 3).forEach((w, i) => {
                const row = mkButton(card, 480, 66, C.yellow, `${w.t}  ${w.py}`, 34, () => Speech.speak(w.t), 0, -180 - i * 78, C.ink);
                row.name = 'word-' + w.t;
            });
            if (!e.w.length) mkLabel(card, '这个字比较少见，认识它就很棒！', 28, C.gray, 0, -200, { w: 560 });

            // 导航
            if (idx > 0) mkButton(navArea, 200, 90, C.panel, '上一个', 34, () => { idx--; render(); }, -240, 0);
            if (idx < chars.length - 1) {
                mkButton(navArea, 200, 90, C.primary, '下一个', 34, () => { idx++; render(); }, 240, 0);
                mkButton(navArea, 200, 90, C.green, '直接闯关', 30, startQuiz, 0, 0);
            } else {
                mkButton(navArea, 320, 96, C.green, '开始闯关 🚀', 38, startQuiz, 120, 0);
            }

            Speech.speak(e.c);
        };
        render();
    });
}
Router.showLearn = showLearn;
