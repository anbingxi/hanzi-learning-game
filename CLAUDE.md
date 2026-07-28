# CLAUDE.md — 汉字星球（中文识字游戏）

6-8 岁儿童识字游戏。Cocos Creator 3.8.x + TypeScript，目标产物 Android APK。

## 目录约定

```
D:\work\test\chinese\
├── CLAUDE.md          # 本文件：项目规范
├── DESIGN.md          # 游戏设计文档（玩法/系统/数据结构的唯一权威来源）
├── level-1.txt        # 原始字表（通用规范汉字表一级 3500 字）——只读，不改不删
├── level-2.txt        # 二级 3000 字——只读
├── level-3.txt        # 三级 1605 字——只读
├── tools/             # 数据管线脚本（Node.js, .mjs），本地 npm 依赖装在 tools/
│   └── raw/           # 下载的第三方原始数据（词频表等），可随时删除重建
├── art/               # codex-image 生成的原图（PNG），按用途子目录：ui/ mascot/ badge/
└── game/              # Cocos Creator 3.8 工程根目录
    ├── assets/
    │   ├── scenes/    # 场景（仅 main.scene 一个，UI 全部代码构建）
    │   ├── scripts/   # TypeScript 源码，入口 Main.ts
    │   │   ├── core/      # 数据加载、存档、TTS/ASR 桥、音效
    │   │   ├── ui/        # 通用 UI 工厂（按钮/面板/字卡，代码生成）
    │   │   └── screens/   # 各界面：Home/LevelMap/Learn/Quiz/Wrongbook/Daily/Result
    │   └── resources/
    │       ├── data/      # 生成的 JSON 数据（level1.json 等）——由 tools/ 生成，勿手改
    │       └── textures/  # 从 art/ 精选压缩后的入包图片
    ├── native-src/    # Android 原生桥源码（SpeechBridge.java），构建后复制入 native/engine/android
    └── native/        # Creator 构建生成目录
```

## 命名

- 文件/目录：kebab-case（数据、art），PascalCase（TS 类文件），camelCase（TS 变量）
- 数据 JSON 字段用短英文名：`c`(char) `py`(pinyin) `w`(words) —— 8105 字条目，字段名影响体积
- git commit 用中文，格式 `类型: 描述`（feat/fix/data/art/docs）

## 数据流（单向）

level-*.txt + tools/raw/* → tools/build-data.mjs → game/assets/resources/data/*.json

改数据只改管线脚本后重新生成，禁止手改生成的 JSON。

## 验证

- 数据管线：`node tools/build-data.mjs` 后跑 `node tools/verify-data.mjs`（字数齐全、拼音无缺、每字≥1词）
- 游戏逻辑：Cocos Creator 浏览器预览（web-mobile），核心流程手测清单见 DESIGN.md「验收」节
- APK：`powershell -File tools\build-apk.ps1 device|emulator`（分支配置 buildConfig_device/emulator.json，详见 game/BUILD.md）

## 红线（继承全局 CLAUDE.md）

- 不删 level-*.txt 原始字表
- 装 Cocos Creator / Android SDK / 全局依赖前必须先问
- tools/ 内 npm 本地依赖不受限
