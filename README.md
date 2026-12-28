# dsh-wordbook · DSH 选词朗读与词汇库

在 DeepSeek Harness 里读英文时，选中一个不懂的单词或短语，按右键就能：

- **朗读**：调用 DSH 内置的 `ctx.textToSpeech`，沿用你在朗读设置里配置的 Provider 和音色；
- **翻译（结合原文）**：调用 DSH 已配置的默认模型，结合选中位置附近的原文，给出**此语境下的中文含义**；
- **入库（词汇库）**：把词条、语境释义、原文与来源保存到本机，之后可在左侧「词汇库」里搜索、朗读、人工修正或删除。

入口出现在 DSH 左侧导航、**工作区上方**的插件面板中，名字是「词汇库」。

> 状态：`0.2.1`，面向 DSH `^0.4.0-rc.1`。当前只在 Windows Desktop 的真实 DSH 中验证；不依赖任何第三方 npm 包，也不需要构建步骤。

## 更新记录

### 0.2.1 · 适配 DSH 0.4.0-rc.1

- `0.4.0-rc.1` 实际已接受 `0.2.0` 的 `engines.dsh: ^0.4.0-alpha.1`，`dsh-wordbook` 无需像 0.4.0-alpha.1 那样重新启用；0.2.1 按 `dsh-version` 规范把最低支持版本明确为运行版本 **`^0.4.0-rc.1`**。
- 查阅 `v0.4.0-alpha.2` 与 `v0.4.0-alpha.3` 升级项：涉及 timer 服务键、Agent 创建、Workspace Files、Forge、会话搜索等，不涉及本插件使用的 `connection.fetch.register`、`ctx.textToSpeech`、`ctx.llm.stream`、`ctx.agentDefaultModel` 与既有槽位；运行代码无需改动。
- 在 0.4.0-rc.1 真实界面打开词库并回归核心路径；详见[升级验证记录](docs/VERIFICATION.md)。
- 仍跟随主模型（`ctx.agentDefaultModel`），未绑定 `auxiliaryModel` 任务偏好。

### 0.2.0 · 适配 DSH 0.4.0-alpha.1

- DSH 升级到 `0.4.0-alpha.1` 后，旧的 `engines.dsh: ^0.3.0-rc.4` 使 `dsh-wordbook` 被判为 `incompatible-version` 并整包跳过；0.2.0 将要求更新为 `^0.4.0-alpha.1`。
- 按 0.4 升级说明逐项核对并查看运行时接口：本插件的 Host 路由、`ctx.textToSpeech`、`ctx.llm.stream`、`ctx.agentDefaultModel` 以及 Client 的 `sidebar.panellist` / `main` / `shell.overlay` 槽位无需改动运行逻辑。
- 在 0.4.0-alpha.1 真实界面重新启用并回归右键菜单、语境翻译、内置朗读、入库/修订与持久化；详见[升级验证记录](docs/VERIFICATION.md)。
- 翻译仍跟随主模型（`ctx.agentDefaultModel`）；0.4 新增的 `auxiliaryModel` 任务偏好（如独立辅助模型）暂未接入本插件。

## 为什么单独做

我检索了 DSH 内置能力、GitHub 以及公开插件目录。现成方案里，官方 `read-aloud` 只能朗读已完成的助手消息，不支持任意选词，也没有词汇库；社区里有划词翻译、离线词典、英语练习挂件、系统级取词工具等，但在检索时没有找到一个**同时**具备以下组合的方案：

1. 在 DSH 内任意可选中英文的文本上右键（对话、代码、侧边栏文件预览），不局限于对话正文；
2. 朗读直接复用 DSH 内置 `deepseek-tts` 与已保存音色，而不是额外接 Edge/网页 TTS；
3. 用当前配置的默认模型做“结合原文的语境释义”；
4. 在左侧工作区上方的独立面板里提供可修订的词汇库。

因此 `dsh-wordbook` 是从零编写的原创实现，没有复制或改造第三方插件代码。完整对比见 [现成方案调研](docs/ALTERNATIVES.md)。

## 使用

1. 用鼠标选中英文单词或短语（双击选词或拖动选择都可以）。
2. 在选区上按鼠标右键，出现「选词操作」菜单。
3. 选择：
   - **朗读**：合成并播放；顶部出现朗读状态条，可随时「停止」。再次点击同一文本也会停止/重新开始。
   - **翻译（结合原文）**：在光标附近打开翻译卡片，显示语境义、词性、常用释义与语境说明。卡片内可以直接「朗读原文」或「入库」。
   - **入库（词汇库）**：先检查是否已在库中；新词会生成释义再入库，并在顶部显示进度。已存在的词条不会再次调用模型，也不会覆盖你的人工修订，而是弹出「词汇库中已有」卡片，显示已有释义和「去词汇库修改」。
4. 点击左侧导航的 **词汇库**。面板显示：
   - 英文词条、词性标签和**入库时间**；
   - 中文语境释义、常用释义、语境说明和可展开的原文语境；
   - **朗读** 按钮（显示实时播放/停止状态）；
   - **人工修正**：可改拼写、词性、中文释义、常用释义、语境说明；
   - 搜索、按最新/最早/字母排序、刷新、删除（需二次确认）。

### 支持的文本来源

插件通过浏览器的 `Selection` 捕获选中的文字和附近上下文，**不解析具体文件格式**。所以只要内容在 DSH 界面里能像普通网页文字一样被选中，就能使用，包括：

- 对话回复（Markdown 正文、行内代码、代码块）；
- 侧边栏工作区中的 Markdown、TXT、代码文件；
- 侧边栏右侧文档预览中，由渲染器提供**可选文字层**的 PDF、Word、Excel 等内容。

限制：

- 纯扫描图片 PDF、Canvas 绘制的文字、图片里的文字无法通过 `Selection` 读取（本插件不做 OCR）；
- 输入框、文本域和 `contenteditable` 编辑区域保留系统原生右键菜单，不会拦截；
- 右键菜单是插件在页面中绘制的浮层菜单，不是 Electron/系统原生菜单；它提供朗读、翻译、入库三个动作；
- 每次只处理当前选区。翻译/入库的文本上限是 600 字符；朗读上限由当前语音 Provider 决定（DeepSeek TTS 为 5000 字符），插件本身最多接受 5000 字符。

## 安装

### 从 GitHub（源码安装）

仓库地址：[Karual0513/dsh-wordbook](https://github.com/Karual0513/dsh-wordbook)

在 DSH 的 **插件（Plugins）→ 添加插件（Add plugin）** 中填入：

```text
github:Karual0513/dsh-wordbook
```

安装后启用 `dsh-wordbook`。新增 bundle 若没有自动出现在当前页面，重新打开页面或重启 DSH 即可。不需要执行 `npm install`：本插件没有运行时依赖。

### 本地目录（开发）

把本仓库放到任意目录，然后：

- 在 **插件 → 添加插件** 中选择该本地目录；或
- 使用会调用 `plugin_manager.install_bundle` 的环境，把本目录作为 target 安装。

在本机当前 DSH 中，已用 `plugin_manager install_bundle` 安装为链接目录，因此后续修改文件后会通过 DSH 的插件热更新生效。

## 前置条件与配置

不需要给 `dsh-wordbook` 单独填写 API Key 或模型名。它使用 DSH 已有配置：

| 能力 | 实际调用 | 来源 |
| --- | --- | --- |
| 朗读 | `ctx.textToSpeech.resolve()` / `synthesize()` | DSH 的 `text-to-speech` 行；本机为 `deepseek-tts`，保存的音色为 `stella` |
| 翻译 | `ctx.llm.stream()` 的一次性请求 | `ctx.agentDefaultModel.currentSelection()`，即当前配置的默认 provider / model / reasoning effort |
| 持久化 | `$DSH_HOME/wordbook/vocabulary.json` | 本机；默认 `~/.dsh/wordbook/vocabulary.json` |

对应要求：

- DSH `0.4.0-rc.1` 或同系列兼容版本（`engines.dsh: ^0.4.0-rc.1`）；
- 已启用内置朗读能力（`@deepseek-ai/dsh-read-aloud-bundle` 或其等效组合），且 DeepSeek TTS 凭据可用；
- `agentDefaultModel` 已指向一个可用模型，并且该模型凭据正常。

词汇库面板顶部会显示「内置朗读就绪 · 音色」与「释义模型 · 模型名」；不可用时会显示原因。朗读和翻译失败时，顶部状态条或翻译卡片会给出可执行的错误提示（例如需要登录 DeepSeek、Key 无效、被限流、超时等）。

可选环境变量：`DSH_WORDBOOK_HOME` 可以覆盖词条文件所在目录（用于测试或便携部署）；不设置时使用 `$DSH_HOME/wordbook`。

## 数据与隐私

- **词条只保存在本机**。文件是可读的 JSON，包含词条、释义、语境原文、来源页面标题、入库/修订时间；重启 DSH 后仍在。当前不提供云同步。
- **朗读**时，选中的文字会交给当前配置的语音 Provider；**翻译**时，选中的文字和提取到的附近原文会交给当前默认模型。这是功能本身所需的请求，不经过额外服务器。
- 不写入会话事件、不修改聊天记录、不注册 Agent 工具、不增加模型上下文；不会把 API Key 发送到浏览器。
- Host 路由是 `/api/dsh-wordbook`，运行在 DSH 已认证的同源 `/api` 通道上，只接受 owner Peer 的 `POST`；请求体有长度与字段校验，错误信息不回显密钥。
- 词库文件损坏或版本不兼容时，插件拒绝覆盖原文件并返回明确错误；只有用户主动确认删除词条时才会移除内容。

## 架构

```text
浏览器（DSH Web Client）
  client.js
    ├─ document contextmenu（捕获阶段）→ 读取 Selection 与附近原文
    ├─ slots: sidebar.panellist「词汇库」/ main key=wordbook
    ├─ slots: shell.overlay（右键菜单、翻译卡片、朗读状态、toast）
    └─ POST /api/dsh-wordbook（同源 cookie 认证）
             │
Host（DSH 进程）
  index.js → ctx.inject(['connection','textToSpeech','llm','agentDefaultModel'])
  lib/handler.js
    ├─ action=translate → ctx.llm.stream（当前默认模型）→ 解析 JSON 释义
    ├─ action=speak     → ctx.textToSpeech（当前 Provider/音色）→ PCM → WAV
    ├─ action=list/status
    └─ action=add/update/delete → lib/store.js（按顺序原子写 JSON）
```

目录：

| 路径 | 用途 |
| --- | --- |
| [index.js](index.js) | Host 入口：注入 DSH 服务并注册认证路由 |
| [lib/handler.js](lib/handler.js) | 路由动作、模型翻译、语音合成、错误分类 |
| [lib/store.js](lib/store.js) | 词条校验、去重、修订、原子 JSON 持久化 |
| [lib/core.js](lib/core.js) | 提示词、模型回复解析、WAV 封装等纯函数 |
| [client.js](client.js) | 无 JSX、无构建的浏览器模块（React 由 DSH 模块加载器提供） |
| [cordis.patch.yml](cordis.patch.yml) | 安装时插入的 Host 行 |
| [locale/](locale/) | Plugin Manager 中英文标题/说明 |
| [icon.svg](icon.svg) | 原创图标：书页 + 声波 |
| [test/](test/) | Host 单元/集成测试（Node 内置测试运行器） |

设计取舍：

- 不使用 `window.speechSynthesis` 或浏览器 TTS：需求明确要求使用 DSH 配置好的内置语音。Host 端直接消费 `ctx.textToSpeech` 返回的 16 位单声道 PCM，并包成 WAV 交给 `<audio>` 播放。
- 不直接读取 `cordis.patch.yml` 或环境变量里的模型 Key：翻译统一走 `ctx.llm`，所以换模型、换 Provider、换凭据后无需改插件。
- 不对模型输出做“只信 JSON”的假设：支持 JSON、Markdown fenced JSON、同义字段和纯文本回退；模型失败时不会写入半成品词条。
- 右侧预览内容只读取用户当前选区附近的文本，最多 2400 字符；不抓取整份文件，不落盘原文全文。
- 上下文提取：围栏代码块取整个代码块并截取选区附近；行内代码（如 `ctx.textToSpeech`）取所在段落、列表项或表格单元格的句子，不会只把标识符本身交给模型。

## 测试

```bash
npm run check   # node --check，检查 Host 与 Client 语法
npm test        # Node built-in test runner；18 项自动化测试
```

测试覆盖：词条规范化/长度校验、模型回复解析（JSON/fenced/同义键/纯文本）、WAV 封装、按 Provider/音色合成、用 `ctx.llm` 生成翻译、CRUD、去重查询不覆盖人工修订、重复入库在翻译前被拦截且不会误报已覆盖、错误分类、并发写入、损坏文件保护、重载持久化；另有 Client 选区上下文/时间格式、清单/语言资源/图标/README 约束测试。

真实界面验证记录见 [VERIFICATION.md](docs/VERIFICATION.md)。

## 已知限制

- 只对**当前页面里可选择**的文本生效；Canvas/扫描件文字需要 DSH 预览器先提供文字层。
- 译文由模型生成，可能有误；词汇库允许人工修正。正式材料请以专业词典或作者原文为准。
- 朗读会等整个选区合成完 WAV 后再播放，不是逐 token 流式朗读；长段落首次出声较慢。单词/短语场景通常很短。
- 朗读和播放依赖浏览器允许页面音频输出；若系统拒绝自动播放，状态条会提示再次点击。
- 翻译是一次性的模型调用，不经 Agent loop 重试/回退；失败时保留错误信息，不消耗已保存的词条。
- 相同词条（忽略大小写与首尾空白）只保留一条；再次入库会显示已有释义与「去词汇库修改」，不会覆盖已有内容。当前一个拼写只对应一个词条；如需记录另一语境义，请直接修订该词条，或选择更长的短语作为新词条。
- `0.2.1` 的界面文案、时间和错误提示均为简体中文；`locale/en.json` 只用于 Plugin Manager 中显示的英文标题和说明，运行时界面尚未国际化。
- 界面在深色主题下实测；浅色主题只做了 Token 审查，未在真实浅色页面中逐项点验。
- 目前只验证了 Windows Desktop DSH；未在 macOS、Linux、移动端或更早的 DSH 版本上测试。

## 许可

[MIT](LICENSE)。图标与全部源码为本项目原创；未使用第三方词典数据或第三方 TTS 服务。
