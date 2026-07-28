import { sys, native } from 'cc';

// 双引擎语音：embedded = 内嵌 sherpa-onnx（Android 默认，离线），system = 系统 TTS/识别
// 浏览器预览只有 system（Web Speech API）
const BRIDGE = 'com/hanzi/SpeechBridge';

export type SpeechEngine = 'embedded' | 'system';

export interface SpeechStatus {
    engine: SpeechEngine;
    sysTts: boolean;
    sysAsr: boolean;
    embTts: boolean;
    embAsr: boolean;
}

function onAndroid(): boolean {
    return sys.isNative && sys.platform === sys.Platform.ANDROID;
}

function onIOS(): boolean {
    return sys.isNative && sys.platform === sys.Platform.IOS;
}

export class Speech {
    static ttsOk = false;
    static asrOk = false;
    static status: SpeechStatus = { engine: 'embedded', sysTts: false, sysAsr: false, embTts: false, embAsr: false };
    private static listenResolve: ((r: string[]) => void) | null = null;

    static init(engine: SpeechEngine) {
        if (onIOS()) {
            // iOS 系统自带中文 TTS/识别，只有 system 引擎；结果经 JsbBridge 回传
            (native as any).bridge.onNative = (cmd: string, arg: string) => {
                if (cmd !== 'asrResult' || !this.listenResolve) return;
                let r: string[] = [];
                try { r = JSON.parse(arg || '[]'); } catch (e) { }
                const cb = this.listenResolve;
                this.listenResolve = null;
                cb(r);
            };
            this.refreshStatus();
            return;
        }
        if (onAndroid()) {
            (globalThis as any).__onAsrResult = (json: string) => {
                if (!this.listenResolve) return;
                let r: string[] = [];
                try { r = JSON.parse(json); } catch (e) { }
                const cb = this.listenResolve;
                this.listenResolve = null;
                cb(r);
            };
            this.setEngine(engine);
        } else {
            const w = globalThis as any;
            this.status.engine = 'system';
            this.status.sysTts = typeof w.speechSynthesis !== 'undefined';
            this.status.sysAsr = typeof w.webkitSpeechRecognition !== 'undefined' || typeof w.SpeechRecognition !== 'undefined';
            this.ttsOk = this.status.sysTts;
            this.asrOk = this.status.sysAsr;
        }
    }

    // 内嵌引擎仅 Android 可用
    static embeddedSupported(): boolean {
        return onAndroid();
    }

    static setEngine(engine: SpeechEngine) {
        if (!onAndroid()) return;
        try {
            native.reflection.callStaticMethod(BRIDGE, 'setEngine', '(Ljava/lang/String;)V', engine);
        } catch (e) { }
        this.refreshStatus();
    }

    static refreshStatus(): SpeechStatus {
        if (onIOS()) {
            try {
                const json = native.reflection.callStaticMethod('SpeechBridge', 'getStatus') as string;
                this.status = { ...this.status, ...JSON.parse(json) };
            } catch (e) { }
            this.status.engine = 'system';
            this.ttsOk = this.status.sysTts;
            this.asrOk = this.status.sysAsr;
            return this.status;
        }
        if (!onAndroid()) return this.status;
        try {
            const json = native.reflection.callStaticMethod(BRIDGE, 'getStatus', '()Ljava/lang/String;') as string;
            this.status = { ...this.status, ...JSON.parse(json) };
        } catch (e) { }
        this.ttsOk = this.status.engine === 'embedded' ? true : this.status.sysTts;
        this.asrOk = this.status.engine === 'embedded' ? true : this.status.sysAsr;
        return this.status;
    }

    static speak(text: string, rate = 0.75) {
        if (!this.ttsOk) return;
        if (onIOS()) {
            try { native.reflection.callStaticMethod('SpeechBridge', 'speak:rate:', text, rate); } catch (e) { }
            return;
        }
        if (onAndroid()) {
            try { native.reflection.callStaticMethod(BRIDGE, 'speak', '(Ljava/lang/String;F)V', text, rate); } catch (e) { }
        } else {
            const w = globalThis as any;
            w.speechSynthesis.cancel();
            const u = new w.SpeechSynthesisUtterance(text);
            u.lang = 'zh-CN';
            u.rate = rate;
            w.speechSynthesis.speak(u);
        }
    }

    // 返回识别候选（最多 5 条）；超时/失败返回 []
    static listen(timeoutMs = 9000): Promise<string[]> {
        if (!this.asrOk) return Promise.resolve([]);
        if (onIOS()) {
            return new Promise((resolve) => {
                this.listenResolve = resolve;
                try { native.reflection.callStaticMethod('SpeechBridge', 'startListen'); } catch (e) { resolve([]); this.listenResolve = null; return; }
                setTimeout(() => {
                    if (this.listenResolve === resolve) {
                        this.listenResolve = null;
                        try { native.reflection.callStaticMethod('SpeechBridge', 'stopListen'); } catch (e) { }
                        resolve([]);
                    }
                }, timeoutMs);
            });
        }
        if (onAndroid()) {
            return new Promise((resolve) => {
                this.listenResolve = resolve;
                try { native.reflection.callStaticMethod(BRIDGE, 'startListen', '()V'); } catch (e) { resolve([]); this.listenResolve = null; return; }
                setTimeout(() => {
                    if (this.listenResolve === resolve) {
                        this.listenResolve = null;
                        try { native.reflection.callStaticMethod(BRIDGE, 'stopListen', '()V'); } catch (e) { }
                        resolve([]);
                    }
                }, timeoutMs);
            });
        }
        return new Promise((resolve) => {
            const w = globalThis as any;
            const Rec = w.webkitSpeechRecognition || w.SpeechRecognition;
            const rec = new Rec();
            rec.lang = 'zh-CN';
            rec.maxAlternatives = 5;
            let settled = false;
            const finish = (r: string[]) => { if (!settled) { settled = true; resolve(r); } };
            rec.onresult = (ev: any) => {
                const out: string[] = [];
                const res = ev.results[0];
                for (let i = 0; i < res.length; i++) out.push(res[i].transcript);
                finish(out);
            };
            rec.onerror = () => finish([]);
            rec.onend = () => finish([]);
            try { rec.start(); } catch (e) { finish([]); }
            setTimeout(() => { try { rec.stop(); } catch (e) { } finish([]); }, timeoutMs);
        });
    }
}
