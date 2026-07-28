// 界面跳转注册表：各 screen 文件在模块加载时注册自己，避免互相 import 成环
export const Router: {
    showHome?: () => void;
    showMap?: (level: number) => void;
    showLearn?: (level: number, stage: number) => void;
    showQuiz?: (qs: any[], ctx: any) => void;
    buildQuiz?: (node: any, qs: any[], ctx: any) => void;
    showResult?: (ctx: any, correct: number, total: number) => void;
    buildResult?: (node: any, ctx: any, correct: number, total: number, stars: number) => void;
    showWrongbook?: () => void;
    showDaily?: () => void;
    showStats?: () => void;
    showSettings?: () => void;
} = {};
