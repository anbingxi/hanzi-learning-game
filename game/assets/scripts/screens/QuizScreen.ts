import { Node, Graphics, Color, tween, Vec3 } from 'cc';
import { mkBg, mkNode, mkLabel, mkPanel, mkButton, mkCircle, C, W, H, floatText } from '../ui/UI';
import { ScreenManager } from '../ui/ScreenManager';
import { GameData } from '../core/GameData';
import { SaveGame } from '../core/SaveGame';
import { Speech } from '../core/Speech';
import { comparePinyin } from '../core/PinyinUtil';
import { Question } from '../core/Types';
import { Router } from './Router';

export interface QuizCtx {
    mode: 'stage' | 'daily' | 'wrong';
    level?: number;
    stage?: number;
}

const BALLOON_COLORS = () => [C.red, C.blue, C.green, C.purple];

export function buildQuiz(root: Node, questions: Question[], ctx: QuizCtx) {
    let qi = 0;
    let correct = 0;
    let locked = false;

    mkBg(root);

    mkButton(root, 90, 76, C.panel, '✕', 36, () => ScreenManager.pop(), -300, 580);
    const progress = mkLabel(root, '', 36, C.white, 0, 580, { bold: true });
    const scoreLabel = mkLabel(root, '', 32, C.yellow, 270, 580, { w: 170 });

    const qArea = mkNode('q-area', root, W, 1050, 0, -30);
    const fbArea = mkNode('fb-area', root, W, H, 0, 0);

    const finish = () => {
        const total = questions.length;
        const ratio = total ? correct / total : 0;
        const stars = ratio >= 0.9 ? 3 : ratio >= 0.7 ? 2 : ratio >= 0.5 ? 1 : 0;
        if (ctx.mode === 'stage') {
            SaveGame.finishStage(ctx.level!, ctx.stage!, stars);
        } else if (ctx.mode === 'daily') {
            SaveGame.grantStars(20 * stars);
            SaveGame.completeDaily();
        }
        SaveGame.save();
        ScreenManager.replaceTop('result', (n) => Router.buildResult!(n, ctx, correct, total, stars));
    };

    const next = () => {
        qi++;
        if (qi >= questions.length) finish();
        else render();
    };

    const feedback = (ok: boolean, q: Question, extra?: string) => {
        const msg = ok ? ['答对啦！', '真棒！', '好厉害！'][Math.floor(Math.random() * 3)] : extra || `正确答案：${q.answer}`;
        const panel = mkPanel(fbArea, 500, 120, ok ? C.green : C.red, 28, 0, -480);
        mkLabel(panel, (ok ? '✓ ' : '') + msg, 40, C.white, 0, 0, { bold: true, w: 480 });
        if (ok) floatText(fbArea, '+★', 60, C.yellow, 0, -380);
        else Speech.speak(q.type === 'word' && q.word ? q.word.t : q.target.c);
        setTimeout(() => { panel.destroy(); next(); }, ok ? 900 : 1600);
    };

    const answer = (q: Question, sel: string, weight = 1) => {
        if (locked) return;
        locked = true;
        const ok = sel === q.answer;
        if (ok) correct++;
        SaveGame.recordAnswer(q.target.c, ok, weight);
        scoreLabel.string = `✓ ${correct}`;
        feedback(ok, q);
    };

    const render = () => {
        locked = false;
        qArea.removeAllChildren();
        const q = questions[qi];
        progress.string = `第 ${qi + 1}/${questions.length} 题`;
        scoreLabel.string = `✓ ${correct}`;

        if (q.type === 'mole') renderMole(q);
        else if (q.type === 'pinyin') renderPinyin(q);
        else if (q.type === 'word') renderWord(q);
        else renderRead(q);
    };

    // 听音捉地鼠
    const renderMole = (q: Question) => {
        mkLabel(qArea, '听一听，捉住说话的地鼠！', 40, C.white, 0, 430, { bold: true });
        mkButton(qArea, 120, 84, C.blue, '🔊', 40, () => Speech.speak(q.target.c), 0, 320);
        Speech.speak(q.target.c);
        const pos = [[-165, 120], [165, 120], [-165, -190], [165, -190]];
        q.options.forEach((opt, i) => {
            const [x, y] = pos[i];
            const hole = mkNode('hole', qArea, 260, 300, x, y);
            const hg = hole.addComponent(Graphics);
            hg.fillColor = new Color(92, 64, 51);
            hg.ellipse(0, -95, 110, 38);
            hg.fill();
            const mole = mkCircle(hole, 82, new Color(222, 184, 135), 0, 10);
            mkCircle(mole, 12, new Color(60, 40, 30), -28, 40);
            mkCircle(mole, 12, new Color(60, 40, 30), 28, 40);
            mkLabel(mole, opt, 68, C.ink, 0, -20, { bold: true, w: 160 });
            mole.setScale(0, 0, 1);
            tween(mole).delay(0.15 + i * 0.13).to(0.25, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
            mole.on(Node.EventType.TOUCH_END, () => answer(q, opt));
        });
    };

    // 看字选拼音（气球）
    const renderPinyin = (q: Question) => {
        mkLabel(qArea, '这个字读什么？戳破正确的气球！', 38, C.white, 0, 430, { bold: true });
        const card = mkPanel(qArea, 260, 260, C.card, 28, 0, 240);
        mkLabel(card, q.target.c, 150, C.ink, 0, 0, { bold: true, w: 260 });
        const colors = BALLOON_COLORS();
        const pos = [[-165, -30], [165, -30], [-165, -280], [165, -280]];
        q.options.forEach((opt, i) => {
            const [x, y] = pos[i];
            const b = mkCircle(qArea, 88, colors[i], x, y);
            mkLabel(b, opt, 42, C.white, 0, 0, { bold: true, w: 176 });
            tween(b).repeatForever(
                tween(b).by(0.8 + i * 0.15, { position: new Vec3(0, 14, 0) }).by(0.8 + i * 0.15, { position: new Vec3(0, -14, 0) })
            ).start();
            b.on(Node.EventType.TOUCH_END, () => {
                if (!locked) Speech.speak(q.target.c);
                answer(q, opt);
            });
        });
    };

    // 组词补天
    const renderWord = (q: Question) => {
        const w = q.word!;
        mkLabel(qArea, '听一听，把词语补充完整！', 38, C.white, 0, 430, { bold: true });
        mkButton(qArea, 120, 84, C.blue, '🔊', 40, () => Speech.speak(w.t), 0, 320);
        Speech.speak(w.t);
        const shown = [...w.t].map((ch) => (ch === q.target.c ? '□' : ch)).join(' ');
        const card = mkPanel(qArea, 520, 220, C.card, 28, 0, 150);
        mkLabel(card, shown, 100, C.ink, 0, 0, { bold: true, w: 520 });
        q.options.forEach((opt, i) => {
            const tile = mkButton(qArea, 140, 140, C.primary, opt, 64, () => answer(q, opt), -240 + i * 160, -140);
            tile.setScale(0, 0, 1);
            tween(tile).delay(0.1 + i * 0.08).to(0.2, { scale: new Vec3(1, 1, 1) }, { easing: 'backOut' }).start();
        });
    };

    // 跟读挑战
    const renderRead = (q: Question) => {
        let tries = 0;
        mkLabel(qArea, '大声读出来！', 40, C.white, 0, 430, { bold: true });
        const card = mkPanel(qArea, 520, 460, C.card, 32, 0, 130);
        mkLabel(card, q.target.py, 52, C.primary, 0, 150, { bold: true });
        mkLabel(card, q.target.c, 190, C.ink, 0, 0, { bold: true });
        if (q.word) mkLabel(card, `${q.word.t}  ${q.word.py}`, 36, C.gray, 0, -170, { w: 500 });
        const state = mkLabel(qArea, '按住下面的话筒，读给团团听', 32, C.white, 0, -320, { w: 640 });
        mkButton(qArea, 170, 170, C.green, '🎤', 70, async () => {
            if (locked) return;
            state.string = '团团在认真听…';
            const cands = await Speech.listen();
            if (locked) return;
            if (cands.some((s) => s.includes(q.target.c) || (q.word && s.includes(q.word.t)))) {
                answer(q, q.answer, 2);
                return;
            }
            tries++;
            if (tries >= 3) {
                locked = true;
                SaveGame.recordAnswer(q.target.c, false, 1);
                scoreLabel.string = `✓ ${correct}`;
                const panel = mkPanel(fbArea, 560, 120, C.blue, 28, 0, -480);
                mkLabel(panel, '没关系，多听多读就会啦！', 36, C.white, 0, 0, { bold: true, w: 540 });
                Speech.speak(q.target.c);
                setTimeout(() => { panel.destroy(); next(); }, 1600);
                return;
            }
            const first = cands.length ? cands[0].trim() : '';
            const ent = first ? GameData.entry(first[0]) : undefined;
            if (ent && comparePinyin(q.target.py, ent.py) === 'tone') {
                state.string = '声调不太对哦，听一遍再试试～';
            } else if (!cands.length) {
                state.string = '没听清，大点声再试一次！';
            } else {
                state.string = '不太对，听老师读，再来一次！';
            }
            Speech.speak(q.target.c);
        }, 0, -160);
    };

    render();
}

export function showQuiz(qs: Question[], ctx: QuizCtx) {
    ScreenManager.push('quiz', (n) => buildQuiz(n, qs, ctx));
}
Router.showQuiz = showQuiz;
Router.buildQuiz = buildQuiz;
