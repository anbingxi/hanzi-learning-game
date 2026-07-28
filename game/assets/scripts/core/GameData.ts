import { resources, JsonAsset } from 'cc';
import { CharEntry } from './Types';

export const STAGE_SIZE = 10;
export const LEVEL_NAMES = ['绿芽星', '彩虹星', '金字塔星'];

export class GameData {
    static levels: CharEntry[][] = [[], [], []];
    static charMap: Map<string, CharEntry> = new Map();
    static levelOf: Map<string, number> = new Map();

    static load(): Promise<void> {
        return new Promise((resolve, reject) => {
            let done = 0;
            [1, 2, 3].forEach((n) => {
                resources.load(`data/level${n}`, JsonAsset, (err, asset) => {
                    if (err) { reject(err); return; }
                    this.levels[n - 1] = asset.json as CharEntry[];
                    for (const e of this.levels[n - 1]) {
                        if (!this.charMap.has(e.c)) {
                            this.charMap.set(e.c, e);
                            this.levelOf.set(e.c, n - 1);
                        }
                    }
                    if (++done === 3) resolve();
                });
            });
        });
    }

    static stageCount(level: number): number {
        return Math.ceil(this.levels[level].length / STAGE_SIZE);
    }

    static stageChars(level: number, stage: number): CharEntry[] {
        return this.levels[level].slice(stage * STAGE_SIZE, (stage + 1) * STAGE_SIZE);
    }

    // 干扰项池：本关前后各 50 字
    static distractorPool(level: number, stage: number): CharEntry[] {
        const arr = this.levels[level];
        const s = Math.max(0, stage * STAGE_SIZE - 50);
        return arr.slice(s, Math.min(arr.length, (stage + 1) * STAGE_SIZE + 50));
    }

    static entry(c: string): CharEntry | undefined {
        return this.charMap.get(c);
    }
}
