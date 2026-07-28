import { _decorator, Component, sys } from 'cc';
import { GameData } from './core/GameData';
import { SaveGame, setStorage } from './core/SaveGame';
import { Speech } from './core/Speech';
import { ScreenManager } from './ui/ScreenManager';
import { mkLabel, C } from './ui/UI';
// 导入即注册到 Router
import './screens/HomeScreen';
import './screens/MapScreen';
import './screens/LearnScreen';
import './screens/QuizScreen';
import './screens/ResultScreen';
import './screens/WrongbookScreen';
import './screens/DailyScreen';
import './screens/StatsScreen';
import './screens/SettingsScreen';
import { Router } from './screens/Router';

const { ccclass } = _decorator;

@ccclass('Main')
export class Main extends Component {
    async onLoad() {
        setStorage(sys.localStorage);
        SaveGame.load();
        Speech.init(SaveGame.data.settings.engine);
        ScreenManager.init(this.node);
        const loading = mkLabel(this.node, '汉字星球 启动中…', 44, C.yellow, 0, 0, { bold: true });
        try {
            await GameData.load();
        } catch (e) {
            loading.string = '数据加载失败，请重启游戏';
            console.error('GameData.load failed', e);
            return;
        }
        loading.node.destroy();
        Router.showHome!();
    }
}
