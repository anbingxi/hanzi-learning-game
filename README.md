# 汉字星球 🐼

给 6-8 岁儿童的中文识字游戏：跟着熊猫「团团」探索三颗汉字星球，在小游戏里学会《通用规范汉字表》8105 个汉字的读音与组词。

Cocos Creator 3.8 + TypeScript，支持 Android（APK）与 iOS（自签侧载）。

## 玩法与功能

- **811 关**：一级 3500 字 / 二级 3000 字 / 三级 1605 字，每关 10 个生字（认字卡 → 闯关小游戏 → 星级结算）
- **四种小游戏**：听音捉地鼠、拼音气球、组词补天、跟读挑战（语音识别纠正发音，声调错会单独提示）
- **错字本**：答错自动收录，连对 3 次消除
- **每日练习**：错字 + 间隔复习 + 新字预习，双倍星星 + 签到连击
- **激励系统**：星星货币、宠物养成（团团升级）、徽章、成绩页
- **语音双引擎**：内嵌 sherpa-onnx（完全离线，安卓默认）/ 系统语音（设置页可切；iOS 用系统 Siri 语音）

## 构建

- Android：`tools\build-apk.ps1 device|emulator`，详见 [game/BUILD.md](game/BUILD.md)
- iOS：GitHub Actions 云构建未签名 ipa + Sideloadly 侧载，详见 [game/IOS-BUILD.md](game/IOS-BUILD.md)

## 许可

本仓库代码以 [MIT](LICENSE) 许可发布。项目为个人学习项目。

所包含/引用的第三方数据、模型与工具遵循其各自的原始许可（见下表，均为 MIT / Apache-2.0 等宽松许可）；
再分发时请保留对应的版权与许可声明。美术图片为 AI 生成。

## 素材与数据来源

| 内容 | 来源 | 许可 |
|---|---|---|
| 字表 | 《通用规范汉字表》（中华人民共和国教育部，2013） | 政府公开文件 |
| 组词词频 | [fxsjy/jieba](https://github.com/fxsjy/jieba) 词频表 | MIT |
| 组词兜底词库 | [pwxcoo/chinese-xinhua](https://github.com/pwxcoo/chinese-xinhua) | MIT |
| 拼音标注 | [pinyin-pro](https://github.com/zh-lx/pinyin-pro) | MIT |
| 游戏引擎 | [Cocos Creator](https://www.cocos.com/) 3.8.8 | Cocos 免费许可 |
| 离线语音引擎 | [k2-fsa/sherpa-onnx](https://github.com/k2-fsa/sherpa-onnx) | Apache-2.0 |
| 离线 TTS 模型 | vits-icefall-zh-aishell3（基于 [AISHELL-3](https://www.openslr.org/93/) 数据集训练） | Apache-2.0 |
| 离线识别模型 | sherpa-onnx streaming-zipformer-small-ctc-zh | Apache-2.0 |
| 美术素材 | AI 生成（OpenAI 图像模型，经 Codex CLI） | 项目内使用 |
| iOS 语音 | 系统 AVSpeechSynthesizer / SFSpeechRecognizer | 系统能力 |

各第三方内容版权归原作者所有，遵循其原始许可；如有侵权请提 issue 告知删除。
