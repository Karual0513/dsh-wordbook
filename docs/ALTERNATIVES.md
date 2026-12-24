# 现成方案调研（2026-12-18）

目标不是“能发音”或“能翻译”其中一项，而是让专业英文词汇的学习形成一个小闭环：**在任意阅读位置选中 → 听内置音色 → 理解此语境中的中文含义 → 入库 → 日后修订与重听**。下面是检索到的相关方案及取舍。

## 1. DSH 内置 read-aloud（已安装）

- 包：`@deepseek-ai/dsh-read-aloud`、`@deepseek-ai/dsh-client-ui-read-aloud`、`@deepseek-ai/dsh-text-to-speech`、`@deepseek-ai/dsh-text-to-speech-deepseek`（调研时 DSH `0.3.0-rc.4` 自带；当前验证版本 `0.4.0-alpha.1` 仍自带同名模块）。
- 能力：在已完成的助手回复操作栏出现「朗读」；Host 将 Markdown 转成朗读文本、分段调用 `ctx.textToSpeech`；本机配置 `defaultProvider: deepseek-tts`、`voice: stella`。
- 限制（来自实际源码与 README）：只支持已完成的助手消息；`plan({sessionId,messageId})`、`synthesize(...)` 的输入绑定到该消息的段；没有任意选词入口、没有右键菜单、没有翻译、没有词汇库。`sample` 只朗读 Host 固定句子。
- 结论：**不重复实现语音引擎**。新插件 Host 直接调用同一个 `ctx.textToSpeech`，保证音色、凭据、计费口径与设置完全一致。

## 2. 社区候选（按相关度）

| 项目 | 许可（GitHub 元数据） | 公开描述中的能力 | 未直接采用的原因 |
| --- | --- | --- | --- |
| [light-cheng/DSH-Translate](https://github.com/light-cheng/DSH-Translate) | MIT | 划词即时翻译、内置离线词典、真人发音（文档列出的引擎非 DSH 内置 TTS）、生词本（位于设置页） | 覆盖面很广，但目标是翻译/英语学习套件；其划词与生词本位置、发音来源不是本需求指定的“全 DSH 右侧文本右键 + 内置 TTS + 顶部独立面板”。没有证据表明它能捕获侧边栏任意文件预览。 |
| [hulibuld/dsh-hover-dict](https://github.com/hulibuld/dsh-hover-dict) | MIT | 在 DSH 对话正文内点击/划选英文查离线词典；生词本；AI 语境解释 | 文档明确说范围只算**对话正文**；侧栏、输入框、设置页不响应。不满足文件预览/代码的全局右键需求，发音也不是 DSH 内置 Provider。 |
| [KYCOMING/dsh-english-gym](https://github.com/KYCOMING/dsh-english-gym) | MIT | 常驻 DSH 的英语练习挂件：句子批改、内置/自定义词库拼写、每日阅读报告 | 是练习/背词产品，不是任意选区的通用取词入口；需要导入到它自己的词库与练习流程。 |
| [9-bai/dsh-external-toolbox](https://github.com/9-bai/dsh-external-toolbox) | MIT | 在**任意 Windows 程序**里选中文字后浮出工具条：翻译、解释、引用、生词本等 | 系统级、Windows-only、浮窗取词，不是 DSH 内的右键菜单，也不使用 DSH 内置语音；与“在 DSH 里阅读并采集”不等价。 |
| [SHAN5246992ZHUI/dsh-select-translate](https://github.com/SHAN5246992ZHUI/dsh-select-translate) | GitHub 未识别（NOASSERTION） | 在任意 Windows 应用取词，置顶卡片只显示翻译 | 仅翻译、系统级、Windows-only；许可状态不明确，不适合改造复用。 |
| [JasperXXX/dsh-selection-translate-neural](https://github.com/JasperXXX/dsh-selection-translate-neural) | 未逐一确认 | 在 DSH 对话正文和右侧文件预览划词；有道/必应词典 + Edge 神经网络发音；基于 MIT 上游增强 | 功能上很接近“划词点读”，但文档描述其发音是独立接入的 Edge/网页 TTS，不是 DSH 当前配置的内置 TTS；也没有满足本需求的“工作区上方独立词汇库”及右键三动作。 |
| [dsh-wordloop](https://www.npmjs.com/package/dsh-wordloop) | 未逐一确认 | Chrome 划词扩展 + DSH 宿主：发音、释义、收卡、SM-2 复习 | 取词发生在浏览器扩展而不是 DSH 页面内；需要安装额外扩展与配对。 |

> 以上为公开仓库/NPM 文案与检索摘要所做的范围判断，不代表这些项目没有其他优秀功能；它们只是不满足本次明确的组合。检索使用 GitHub 搜索、`web_search` 及本机 DSH 安装包源码；未复制这些项目的代码。

## 3. 最终选择

编写 `dsh-wordbook`：

- 保留 DSH 的认证、主题、朗读配置、模型配置；
- 用 `Selection` 而不是按文件格式解析，因此对 Markdown、TXT、代码、渲染为可选文字的 PDF/Word/Excel 一视同仁；
- 把“朗读/翻译/入库”放进同一个右键菜单；
- 用 `sidebar.panellist` + `main` 提供独立的词汇库页面，用 `shell.overlay` 渲染选区菜单、翻译卡片、朗读状态与提示；
- 数据只写一个本地 JSON，保持实现可审计、可迁移、可人工备份。

如果未来社区项目补齐了同样的能力，或 DSH 官方在 `contextMenu.content` 提供稳定的原生右键入口，可考虑把本插件的能力迁移过去；当前版本不依赖任何未公开的内部 UI 类名或另一个插件的 DOM。
