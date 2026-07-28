import { Node, tween, Vec3 } from 'cc';
import { mkBg, mkLabel, mkButton, C } from '../ui/UI';
import { mkPet, petCheer } from '../ui/Pet';
import { ScreenManager } from '../ui/ScreenManager';
import { GameData } from '../core/GameData';
import { Speech } from '../core/Speech';
import { Router } from './Router';
import { QuizCtx } from './QuizScreen';

export function buildResult(root: Node, ctx: QuizCtx, correct: number, total: number, stars: number) {
    mkBg(root);

    const title = stars >= 2 ? '太棒了！' : stars >= 1 ? '通关啦！' : '再试一次吧！';
    mkLabel(root, title, 72, C.yellow, 0, 480, { bold: true });

    const pet = mkPet(root, 1.0, 0, 250);
    if (stars >= 1) { petCheer(pet); Speech.speak(stars >= 2 ? '你真棒！' : '通关啦！'); }
    else Speech.speak('加油，你可以的！');

    // 三颗星依次弹出
    for (let i = 0; i < 3; i++) {
        const lit = i < stars;
        const s = mkLabel(root, lit ? '★' : '☆', 100, lit ? C.yellow : C.gray, (i - 1) * 140, 60, { bold: true, w: 150 });
        s.node.setScale(0, 0, 1);
        tween(s.node).delay(0.3 + i * 0.25).to(0.3, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
    }

    mkLabel(root, `答对 ${correct} / ${total} 题`, 44, C.white, 0, -80);
    const reward = ctx.mode === 'daily' ? 20 * stars : ctx.mode === 'stage' ? 10 * stars : 0;
    if (reward > 0) mkLabel(root, `获得 +${reward} ★${ctx.mode === 'daily' ? '（双倍！）' : ''}`, 40, C.yellow, 0, -160, { bold: true });

    if (ctx.mode === 'stage') {
        const level = ctx.level!, stage = ctx.stage!;
        mkButton(root, 280, 96, C.panel, '再玩一次', 36, () => {
            ScreenManager.pop();
            Router.showLearn!(level, stage);
        }, -160, -300);
        if (stars >= 1 && stage + 1 < GameData.stageCount(level)) {
            mkButton(root, 280, 96, C.green, '下一关 →', 36, () => {
                ScreenManager.pop();
                Router.showLearn!(level, stage + 1);
            }, 160, -300);
        }
        mkButton(root, 280, 96, C.blue, '回地图', 36, () => ScreenManager.pop(), 0, -430);
    } else if (ctx.mode === 'daily') {
        mkButton(root, 320, 96, C.green, '回首页', 38, () => Router.showHome!(), 0, -330);
    } else {
        mkButton(root, 320, 96, C.green, '完成', 38, () => {
            Router.showHome!();
            Router.showWrongbook!();
        }, 0, -330);
    }
}
Router.buildResult = buildResult;
