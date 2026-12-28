# 验证记录

当前验证环境：Windows Desktop，DeepSeek Harness `0.4.0-rc.1`，DSH Web GUI `http://127.0.0.1:52133`。

## 0.2.1 升级验证（DSH 0.4.0-rc.1，2026-12-28）

- **升级前状态**：`cordis_inspect` 确认运行时为 `0.4.0-rc.1`。`list_bundles` 显示 `dsh-wordbook@0.2.0` 已 `enabled: true` 且带活动行（无 `incompatible-version`），`list_plugins` 中 `include:dsh-wordbook` 为 `enabled: true, fiberPhase: active`——`^0.4.0-alpha.1` 已接受 rc.1，无需重新启用。
- **迁移判断**：查阅官方升级索引与 `v0.4.0-alpha.2`、`v0.4.0-alpha.3` 指南；涉及 timer 服务键、Agent 创建、Workspace Files、Forge、会话搜索、会话滚动标记等，不涉及本插件使用的 `connection.fetch.register`、`ctx.textToSpeech`、`ctx.llm.stream`、`ctx.agentDefaultModel.currentSelection()` 或既有 Client 槽位；运行代码无需改动。
- **改动**：版本 `0.2.0 → 0.2.1`；`engines.dsh` 从 `^0.4.0-alpha.1` 提高为 `^0.4.0-rc.1`（按 `dsh-version` 规范使用运行的精确预发布版本作为下界）；更新清单测试和文档。没有使用版本豁免。
- **确认生效**：`set_plugin('include:dsh-wordbook', true)` 返回 `application: applied`；随后 `list_bundles` 显示 `dsh-wordbook@0.2.1 / enabled: true / rows: [dsh-wordbook → include:dsh-wordbook]` 且无 error；`list_plugins` 仍显示该行为 `active`。
- **真实界面操作**：在 rc.1 中点击左侧「词汇库」，Host `list`/`status` 成功，面板显示「内置朗读就绪 · stella」「释义模型 · deepseek-v4.1-flash:1214」「仅本机保存」与空词库状态；词库数据文件保持 `items.length === 0`。
- **自动化回归**：`npm run check` 通过；`npm test` **18/18 通过**（清单断言已更新为 `0.2.1`、`^0.4.0-rc.1`）。

说明：rc.1 验证聚焦“bundle 被接纳 + Host 路由活跃 + 词库面板/状态可读”；右键翻译、内置朗读、入库/修订/删除的完整界面路径在此前 `0.4.0-alpha.1` 验证中全部通过，且本次运行代码零改动，相关逻辑由同一套 18 项自动化测试持续覆盖。

## 0.2.0 升级验证（DSH 0.4.0-alpha.1，2026-12-24）

- **升级前故障**：`plugin_manager.list_bundles` 显示 `dsh-wordbook@0.1.0` 虽 `enabled: true`，但 `error.code: incompatible-version`，要求 `engines.dsh: ^0.3.0-rc.4`，运行版本 `0.4.0-alpha.1`，整包无活动行。
- **迁移判断**：阅读了官方 `docs/upgrade-guide` 的 `v0.3.0-rc.4` 与 `v0.4.0-alpha.1` 相关指南并核对 0.4 运行时接口。`v0.3.0-rc.4` 的 13 项指南不涉及本插件使用的连接、语音、LLM、默认模型或槽位；`auxiliary-models`、`new-file-preview-removal`、`cordis-associate-colon` 所涉本插件均未使用旧式接口（插件只访问 `ctx.get('layout')`、`ctx.connection.fetch.register`、`ctx.textToSpeech.*`、`ctx.llm.stream`、`ctx.agentDefaultModel.currentSelection()`；0.4 这些方法及 Client 槽位均仍可用）。**运行代码无需改动**。
- **改动**：插件版本 `0.1.0 → 0.2.0`；`engines.dsh` 从 `^0.3.0-rc.4` 更新为 `^0.4.0-alpha.1`；更新清单测试与文档。未使用版本豁免。
- **重新启用后的状态**：`set_bundle('dsh-wordbook', true)` 返回 `application: applied`；随后 `list_bundles` 显示 `0.2.0 / enabled: true / rows: [dsh-wordbook → include:dsh-wordbook]` 且无 error；`list_plugins` 显示 `include:dsh-wordbook` 为 `enabled: true, fiberPhase: active`。

0.4.0-alpha.1 真实界面回归（使用开发会话与真实默认模型，不改动其他会话）：

1. 点击左侧「词汇库」，面板显示「内置朗读就绪 · stella」「释义模型 · deepseek-v4.1-flash:1214」「仅本机保存」，空词库正常渲染。
2. 在对话回复中选中行内代码 `ctx.textToSpeech` 并右键，菜单正常显示「朗读」「翻译（结合原文）」「入库（词汇库）」。
3. 选择「翻译（结合原文）」，真实默认模型返回语境义「文本转语音（朗读接口）」、词性 `noun`、常用释义与语境说明；展开「查看原文语境」可见含选中词及前后文的完整段落。
4. 点击「朗读原文」后立即观察到「正在合成朗读：textToSpeech」状态，随后回到「朗读原文」且无错误提示，说明 0.4 下 `ctx.textToSpeech` 合成与浏览器播放完成；未做声学测量。
5. 点击「入库」：按钮变为「已入库」，提示「已入库：textToSpeech — 文本转语音（朗读接口）」，本机 JSON 新增 1 条（`2026-12-24T05:32:16.681Z`）；打开词汇库可见词条、释义与入库时间。
6. 点击「人工修正」，把中文释义改为「文本转语音（0.4 人工修订）」并保存；提示「已保存人工修订」，卡片标记「已修订」。随后点击「删除」→「确认删除」，提示「已从词汇库中删除该词条」，计数归零，JSON 最终 `items.length === 0`。
7. 自动化回归：`npm run check` 通过；`npm test` **18/18 通过**（含清单要求 `^0.4.0-alpha.1` 与 `0.2.0`）。GitHub Actions 同工作流在 Node 22/24 运行。

本次仍只验证 Windows Desktop 深色主题；0.4 中的重复入库保护、键盘操作等由同一份未改动的 Client 逻辑与自动化测试覆盖，未在 0.4 界面逐一重放。旧版 0.1.0 的详细记录保留如下作为历史基线。

## 自动化

在本机执行：

```text
npm run check   # 5 个 JS 文件语法通过
npm test        # 18/18 通过
```

覆盖 Host 核心函数、存储层、HTTP 路由（含 `lookup`）、Client 选区上下文/时间格式/重复入库控制器逻辑、插件清单和图标约束。GitHub Actions 在 Ubuntu 上以 Node 22 与 24 运行同一组检查；本文件所在提交的 CI 结果以仓库 Actions 页面为准。

## 真实界面历史基线（0.1.0 / DSH 0.3.0-rc.4 / Windows Desktop）

运行时事实：

- 词汇库面板顶部显示「内置朗读就绪 · stella」与「释义模型 · deepseek-v4.1-flash:1214」；
- 安装使用 `plugin_manager.install_bundle`（`application: applied`，无 warnings）；在插件页重载后仍为 `enabled: true`；
- 界面文案为简体中文；测试会话、截图与测试词条未提交到仓库，测试词条已全部删除（本机词条文件最终 `items.length === 0`）。

已实际点验的路径：

1. **入口与展示**：安装后左侧导航在「插件」下方、工作区上方出现「词汇库」原创图标入口；点击打开主面板，深色主题下显示空状态、朗读/模型状态、搜索、排序与刷新。
2. **右键菜单**：在已完成回复中用系统鼠标双击选中 `textToSpeech`，在选区上右键，出现「选词操作」浮层：`朗读`、`翻译（结合原文）`、`入库（词汇库）`。菜单可用鼠标选择；`aria-label` 与角色可被 UI Automation 识别。
3. **语境翻译**：选择「翻译（结合原文）」后，真实调用默认模型 `deepseek-v4.1-flash:1214`，返回中文语境义「文本转语音（朗读接口）」、词性 `noun`、常用释义和语境说明。卡片内展开「查看原文语境」可见**整句**（含 `ctx.textToSpeech` 前后的 `插件主体已经写好并通过 Host 侧测试…`），确认行内代码的上下文修复生效。
4. **入库/重复保护**：从翻译卡片点击「入库」后，按钮变为「已入库」，顶部出现「已入库：textToSpeech — 文本转语音（朗读接口）」，本机 JSON 写入词条。再次在相同选区右键选择「入库（词汇库）」时，没有新增或覆盖，而是打开标题为「词汇库中已有」的卡片，显示已有释义与「去词汇库修改」；点击后者关闭卡片并切到词汇库，列表仍只有 1 条。
5. **词汇库 CRUD 与修订**：用两条合成测试词条（`throughput`、`attention mechanism`）验证卡片列表，能看到词条、词性、语境释义、常用释义、语境说明、入库时间和按钮。点击 `throughput` 的「人工修正」，编辑表单打开且首字段自动聚焦；将中文释义改为「吞吐量（人工修订）」并保存后，顶部提示「已保存人工修订」，卡片显示新释义与「已修订」，`updatedAt` 更新而 `createdAt` 保持；关闭再打开面板以及禁用/启用插件后修订仍在。删除需先点「删除」再点「确认删除」，删除后计数、列表与 JSON 文件同步。
6. **内置朗读**：在词汇库点击 `throughput` 的「朗读」，观察状态由「正在合成朗读：throughput」进入「正在朗读：throughput」，按钮变为「停止朗读 throughput」，约 3 秒后自动回到「朗读」；说明 Host 用 `ctx.textToSpeech` 合成并返回了可被浏览器 `<audio>` 播放到 `ended` 的音频。另在右侧边栏 Markdown 文件预览中选中一段中英混合文字并触发朗读时，观察到「正在合成朗读：BPE 是早期分词算法…SentencePiece…」状态条，说明选区捕获不仅限于对话正文。
7. **上下文修复前后**：修复前对行内 `ctx.textToSpeech` 的语境仅为 token 本身；修复后卡片说明为「文中指通过 ctx.textToSpeech 调用 DSH 的朗读能力，把文本转换为语音」，展开语境为完整段落。
8. **键盘/焦点与高度**：焦点在浮层关闭按钮；右键菜单支持 `ArrowUp/Down/Home/End`（代码审查）；卡片 `maxHeight` 按浮层顶部位置限制在视口内，展开长语境时内部滚动，底部按钮可见。

## 未能实测的部分

- 没有对扬声器输出做声学测量；第 6 项验证的是实际 TTS 请求完成、音频元素进入播放状态并正常结束，而不是用耳朵/录音确认音质。朗读使用本机已配置的 `deepseek-tts` / `stella`，未改动该配置。
- 侧边栏文件预览只实测了 Markdown 文本区；PDF、Word、Excel 是否能选中文字取决于 DSH 自带预览器是否提供可选文字层，本次未逐格式造样本验证，插件不自行解析这些文件格式。
- 浅色主题仅做 Token 审查，未在真实浅色页面逐项截图。
- macOS、Linux、移动端、其他 DSH 版本未测试。

## UX 评审与处理

交付前由一个独立子代理根据 `client.js`、文档与四张运行截图进行了 UX 审查。处理结果：

| 评审问题 | 处理 |
| --- | --- |
| 行内 `<code>` 语境只取标识符 | 已修复：只有 `<pre>` 视为隔离代码块；行内代码改用所在段落/列表项/表格单元格的句子，并重新实测通过 |
| 重复入库时翻译卡片仍显示「已入库」、可能浪费模型调用或误导 | 已修复：Host 新增 `lookup`；菜单入库先查重，重复时不再调用翻译；卡片入库前也查重，重复时不写入；两者都显示「词汇库中已有」及已有释义/去修改入口；新增控制器测试，并在真实 UI 复测 |
| 首次加载失败仍显示“词汇库为空” | 已修复：无已知词条时只显示错误与重试；刷新失败但保留旧数据时明确标为“显示上次读取的数据” |
| 浮层卡片底部可能超出视口 | 已修复：按视口与浮层顶部动态设置 `maxHeight`，内部滚动 |
| 键盘/焦点不完整 | 已补：键盘触发右键菜单时以选区首行定位；菜单支持方向键/Home/End 与 Esc 焦点归还；翻译卡片打开聚焦关闭按钮；编辑表单首字段自动聚焦 |
| 文案过度承诺、文档称验证未完成 | 已收敛空状态文案与 README（仅称“可被选中的文字”）；本文件补全；说明运行时仅中文、英文 locale 只覆盖 Plugin Manager 元数据 |

评审中未要求的高阶功能（完整多语言 UI、一词多语境卡片、菜单原生 Electron 集成）未在 0.1.0 实现，已在 README 的限制中说明。
