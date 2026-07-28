import { Node } from 'cc';
import { mkBg, mkLabel, mkPanel, mkButton, C } from '../ui/UI';
import { mkPet, petWiggle } from '../ui/Pet';
import { ScreenManager } from '../ui/ScreenManager';
import { SaveGame } from '../core/SaveGame';
import { GameData, LEVEL_NAMES } from '../core/GameData';
import { Speech } from '../core/Speech';
import { Router } from './Router';

const GREETINGS = ['你好呀，我是团团！', '今天也一起学汉字吧！', '你真棒！', '摸摸头，嘻嘻！'];

export function showHome() {
    ScreenManager.reset('home', (root) => {
        mkBg(root);
        const d = SaveGame.data;

        mkLabel(root, '汉字星球', 72, C.yellow, 0, 520, { bold: true });
        mkLabel(root, `★ ${d.stars}`, 40, C.yellow, -260, 600, { bold: true, w: 200 });
        if (d.streak > 0) mkLabel(root, `🔥连续 ${d.streak} 天`, 30, C.white, 200, 600, { w: 240 });
        mkButton(root, 76, 70, C.panel, '⚙', 36, () => Router.showSettings!(), 320, 520);

        // 宠物
        const pet = mkPet(root, 1.15, 0, 260);
        mkLabel(root, `团团 Lv.${d.petLevel}`, 36, C.white, 0, 100, { bold: true });
        pet.on(Node.EventType.TOUCH_END, () => {
            petWiggle(pet);
            Speech.speak(GREETINGS[Math.floor(Math.random() * GREETINGS.length)], 0.9);
        });

        // 错字气泡提醒
        const wrongCount = Object.keys(d.wrong).length;
        if (wrongCount > 0) {
            const bub = mkPanel(root, 60, 60, C.red, 30, 110, 360);
            mkLabel(bub, '!', 40, C.white, 0, 0, { bold: true, w: 60 });
        }

        // 三个星球入口
        const colors = [C.green, C.purple, C.primary];
        for (let i = 0; i < 3; i++) {
            const btn = mkButton(root, 210, 170, colors[i], '', 30, () => Router.showMap!(i), -235 + i * 235, -60);
            mkLabel(btn, LEVEL_NAMES[i], 36, C.white, 0, 34, { bold: true, w: 210 });
            mkLabel(btn, `${SaveGame.clearedCount(i)}/${GameData.stageCount(i)} 关`, 26, C.white, 0, -30, { w: 210 });
        }

        const dailyDone = SaveGame.dailyDone();
        mkButton(root, 620, 96, dailyDone ? C.gray : C.green, dailyDone ? '每日练习 ✓ 已完成' : '每日练习（双倍星星）', 38, () => Router.showDaily!(), 0, -270);
        mkButton(root, 300, 96, C.red, wrongCount ? `错字本 (${wrongCount})` : '错字本', 36, () => Router.showWrongbook!(), -163, -400);
        mkButton(root, 300, 96, C.blue, '我的成绩', 36, () => Router.showStats!(), 163, -400);
    });
}
Router.showHome = showHome;
