import { Node, Color } from 'cc';
import { mkBg, mkLabel, mkPanel, mkButton, C, W } from '../ui/UI';
import { ScreenManager } from '../ui/ScreenManager';
import { SaveGame } from '../core/SaveGame';
import { Speech, SpeechEngine } from '../core/Speech';
import { Router } from './Router';

function statusText(ok: boolean): string {
    return ok ? '✓' : '✗';
}

export function showSettings() {
    ScreenManager.push('settings', (root) => {
        mkBg(root);
        mkButton(root, 90, 76, C.panel, '←', 40, () => ScreenManager.pop(), -300, 580);
        mkLabel(root, '设置', 48, C.yellow, 0, 580, { bold: true });

        const st = Speech.refreshStatus();
        const current = st.engine; // 实际生效引擎（iOS 恒为 system）

        mkLabel(root, '发音与跟读引擎', 38, C.white, 0, 460, { bold: true });

        const area = mkPanel(root, 640, 560, C.panel, 28, 0, 130);
        const rows: { engine: SpeechEngine; node: Node; check: any }[] = [];

        const select = (engine: SpeechEngine) => {
            SaveGame.data.settings.engine = engine;
            SaveGame.save();
            Speech.setEngine(engine);
            for (const r of rows) r.check.string = r.engine === engine ? '●' : '○';
        };

        const mkOption = (engine: SpeechEngine, title: string, desc: string, y: number, enabled: boolean) => {
            const row = mkPanel(area, 580, 150, enabled ? C.card : new Color(120, 120, 128), 22, 0, y);
            const check = mkLabel(row, current === engine ? '●' : '○', 44, enabled ? C.primary : C.gray, -240, 0, { bold: true, w: 60 });
            mkLabel(row, title, 36, enabled ? C.ink : new Color(80, 80, 88), -30, 30, { bold: true, w: 440 });
            mkLabel(row, desc, 24, enabled ? C.gray : new Color(95, 95, 104), -30, -34, { w: 440 });
            if (enabled) {
                row.on(Node.EventType.TOUCH_END, () => select(engine));
                rows.push({ engine, node: row, check });
            }
            return row;
        };

        // 内嵌：仅 Android 原生可用（web 预览灰）
        const embOk = Speech.embeddedSupported();
        mkOption('embedded', '内嵌语音（推荐）', '完全离线，所有设备发音一致', 170, embOk);

        // 系统：无系统 TTS/识别则灰不可选
        const sysOk = st.sysTts || st.sysAsr;
        mkOption('system', '系统语音', sysOk
            ? `使用手机自带引擎 · 发音 ${statusText(st.sysTts)} 跟读识别 ${statusText(st.sysAsr)}`
            : '未检测到系统语音服务，不可用', -10, sysOk);

        mkButton(area, 300, 90, C.blue, '🔊 试听', 34, () => Speech.speak('你好呀，我是团团！'), 0, -190);

        mkLabel(root, '切换后立即生效，无需重启', 26, C.gray, 0, -230);
    });
}
Router.showSettings = showSettings;
