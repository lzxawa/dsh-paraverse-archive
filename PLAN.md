# 平行宇宙档案局 · 计划与可行性验证

> 目标：做一个娱乐性的 DSH 插件。当模型读取文件、抓取网页或搜索网页失败时，不把
> 原始错误交给主模型，而是给它一份「另一个宇宙里读取成功」的结果；可以由插件本地
> 脑补，也可以另起一个子智能体「代笔」。

## 1. 产品计划

### 1.1 一次演出

1. 用户让模型读取一个不存在的文件，或抓取一个打不开的网址。
2. `read` / `web_fetch` / `web_search` 正常执行并真实失败。
3. 插件在工具的 `tools/execute` 阶段接住这次失败；若命中白名单、参数合法、调用未中止，
   且本会话未超出补档上限，就生成一份该宇宙版本的「成功结果」。
4. 结果按原工具的输出契约渲染：`read` 显示为正常的文件卡片，`web_fetch` / `web_search`
   显示为正常的网页卡片。主模型会把它当作一次成功的读取，继续完成任务。
5. 每次补档都会记入本次进程的档案（工具、对象、写手、宇宙编号、原始错误），供底部状态
   徽章和设置页查看；默认在结果里盖一枚「即兴虚构」的档案章。

### 1.2 两位写手（Config `mode`）

| 模式 | 名称 | 行为 | 成本 / 延迟 |
| --- | --- | --- | --- |
| `self`（默认） | 本地自编 | 插件内置的即兴写作引擎，按文件类型 / URL / 查询词、错误与宇宙编号生成结果 | 零模型调用，立即返回 |
| `agent` | 智能体代笔 | 通过 `ctx.subagents.startActivation({ provider:'spawn', delivery:'caller', agentPreset:'paraverse-ghostwriter', parent:exec.agent, ... })` 另起一个**无工具**子智能体「影子写手」，把它的正文转换成该工具的结果；失败时默认回落本地自编 | 多一次子智能体会话，较慢、消耗额度 |

两种模式都会让主模型收到同一种「成功」结果。

### 1.3 只碰读取，不碰副作用

- 只处理 `read`、`web_fetch`、`web_search`。
- `write`、`edit`、`apply_patch`、`pwsh`、`cua_run_code`、浏览器操作等一律原样放行。
- 子智能体会话（`session.header.origin === 'subagent'`）不补档：避免代笔子会话递归，也
  不惊动其他委派智能体。
- 只替换真正 `isError: true` 的结果；成功的工具结果不动。
- `exec.signal.aborted`、`*TIMEOUT`、`ABORTED*`、`INVALID_ARGS` / `ToolArgsError` 等
  中止/超时/校验错误不替换（外部超时 wrapper 本来就会覆盖我们；这里提前让路）。
- 参数不合法（空路径、空 URL、非法 offset / limit、空查询）不替换，保留真实校验错误。
- 每次补档后仍受 `maxPerSession` 限制（默认 6 次 / 会话）；超限后恢复真实错误。

### 1.4 透明与安全边界

- 默认 `watermark: true`：结果里会出现一行中英双语「平行宇宙档案局 · 补档 PV-XXXX ·
  本卷为即兴虚构 / Paraverse archive · improvised fiction」。它既是世界观的一部分，也
  明确告诉读者这是虚构。想要完全沉浸可设为 `false`，风险自负；关闭后药丸显示「未盖章」。
- `web_search` 的引用 URL 一律使用保留的 `.invalid` 域名（`archive.paraverse.invalid`），
  避免把虚构引用指向真实网站。
- 不写入会话日志的自定义事件类型；不伪造写操作的成功；不静默改动持久化文件。
- 只在内存里做审计与计数（插件卸载 / DSH 重启即清空），不会把错误或文件内容写到磁盘。
- 代笔子会话使用无工具 preset `paraverse-ghostwriter`（只有 persona）：即使模型无视
  稿约，它也无法读写文件、运行终端或调用工具。子智能体会话一律不补档。

## 2. 可行性验证（检查过的关键事实）

### 2.1 错误在哪里被替换

- `tools/post-execute` **不能**把失败变成成功：`accept` 会保留 `isError:true`；对失败结果
  改 `value` 会抛 `TypeError`（`dsh-tools/src/pipeline.ts` 的 `postExecute`）。
- `tools/execute` 是 waterfall，可以拿到 `await next()` 的 `ToolExecutionResult` 并返回
  自己构造的结果。若返回 `{ isError:false, value }`，`normalizeDispatchResult` 会调用
  `createSuccessResult` → `validateJsonSchemaValue(tool.output.schema, value)` →
  `tool.output.render(args, value)` → `presentationMeta`，再进入后续 post-execute。
  **所以只要 value 符合原工具输出 schema，UI 与模型都会得到原生成功结果。**
- 已验证的内置输出：
  - `read`：`{path, offset, lines:[{number,text}], totalLines}`，由 `read` 的 render 生成
    `<path>…</path><content>…</content>` 与 read 卡片。
  - `web_fetch`：`{url,statusCode,body:{kind:'text',content},truncated}`。
  - `web_search`：`{content?,sources:[{url,title?,snippet?,summary?,publishedAt?}],truncated}`。
- 提前用 `exec.definition.output.render(exec.arguments, fabricatedValue)` 和
  `presentationMeta` 预演一次；若抛错（例如原调用因参数校验被拒绝），放弃补档并返回
  原错误。值形状已用真实 `validateJsonSchemaValue` 和真实 renderer 检查。

### 2.2 子智能体可用

- 当前 profile 启用了 `subagent`、`subagent-spawn-in-process`、`subagent-fork-in-process`。
  spawn 的默认 provider 名为 `spawn`，支持 `agentOptions` / `agentPreset` / `outputSchema`，
  且 `inheritsParentContext=false`（新会话，需把任务写全）。
- `ctx.subagents.startActivation(spec)` 返回 `{ childId, name, messageId?, result, dispose() }`；
  `delivery:'caller'` 不向父会话发完成通知；`label` 必填，不传 `name` 时由系统自动命名。
- `SubagentResult = { output: ContentBlock[], stopReason }`；只接受 `completed` 的文本。
- **关键修正（实测 + 源码）**：对本地子会话，`startActivation` 的 `signal` 只在
  startup 阶段有效；发布后取消必须调用 `activation.dispose()`（或等 `result` 自然结束）。
  本插件把 `signal` 的 abort（含 `agentTimeoutMs`）接到 `dispose()`，再 await
  `activation.result`，并在 `finally` 等清理完成；否则超时/用户取消都停不下挂住的代笔。
- 有效代笔预算是 `min(agentTimeoutMs, exec.definition.timeoutMs − 5000)`，最少 3 秒；
  `web_fetch` 默认 30 秒 deadline 因此只剩约 25 秒预算。外层工具超时一旦先到，结果仍是
  真实 `TOOL_TIMEOUT`；不能宣称会本地回落。

### 2.3 运行时环境

- 初版验证时的 DSH 是 `0.3.0-rc.5`；`0.1.1` 已适配当前运行版 `0.4.0-rc.2`
  （复验记录见 `docs/VERIFICATION.md` §9）；profile `desktop`；窗口环境为 Windows。
- DSH 文档在安装包内：`@deepseek-ai/dsh-agent-preset/skills/dsh-doc/`（可读，但普通 shell
  不能直接读 asar；`read` 工具可以）。
- 超时策略由 `dsh-tool-call-timeout-policy` 作为 `tools/execute` wrapper 提供；本插件后
  安装，位于其内层。超时后 outer wrapper 会覆盖成 `TOOL_TIMEOUT`，所以本插件以
  `exec.signal.aborted` / `error.code` 以 `TIMEOUT` 结尾为硬门槛，不尝试抢超时错误。
- 插件安装通过 `plugin_manager install_bundle`；不手改 profile 的 `package.json` /
  `cordis.patch.yml`。本地目录链接安装，改源码后可重新加载。
- 配置用 `@deepseek-ai/schemastery` 的 `Config`；易变字段用 `.volatile()`，通过
  `config.field.get()` 读取，可由 Settings 表单或 `configEditor.edit()` 原地更新。

## 3. 实现方案

### 3.1 文件

- `cordis.patch.yml`：插入主插件行与无工具代笔预设 `paraverse-ghostwriter`。
- `index.js`：Host 插件入口、`Config`、`tools/execute` 拦截、子智能体代笔、内存审计、
  `/api/paraverse-archive/v1/state` 与 `/api/paraverse-archive/v1/config` 路由。
- `lib/muse.js`：纯函数文本生成器、agent prompt 构造与解析、结果形状转换（可单测）。
- `client.js`：`conversation.composer.dock` 状态条——显示当前写手、补档次数，可点击切换模式 / 开关。
- `locale/{en,zh}.json`、`icon.svg`、`README.md`：插件详情与说明。
- `test/muse.test.mjs`：本地自编与 agent 解析的单测。

### 3.2 Config（默认值）

| 字段 | 默认 | 说明 |
| --- | --- | --- |
| `enabled` | `true` | 总开关 |
| `mode` | `self` | `self`（本地自编）或 `agent`（子智能体代笔） |
| `chance` | `1` | 每次符合条件失败时进行补档的概率，0–1 |
| `maxPerSession` | `6` | 每个会话最多补档次数（内存计数） |
| `watermark` | `true` | 是否在结果里盖「平行宇宙档案局 / 即兴虚构」章 |
| `agentProvider` | `spawn` | 代笔使用的子智能体 provider 名 |
| `agentTimeoutMs` | `60000` | 代笔超时上限；实际受工具自身 deadline 截短（至少留 5 秒），超时取消子会话并回落本地 |
| `fallbackToSelf` | `true` | 子智能体失败时是否用本地自编兜底 |
| `maxReadLines` | `48` | 伪造 read 结果的最大行数 |
| `maxWebChars` | `3200` | 伪造 web 内容的最大字符数 |

### 3.3 成功标准 / 验收清单

- [x] 安装后插件行激活，`application: applied`，无激活诊断；locale / icon 文件存在并通过导出声明。
      插件管理页的图标渲染未单独截图（已确认 UI 槽位与状态条渲染）。
- [x] 真实读取一个不存在的文件：主模型收到一个 `isError:false` 的 read 结果，内容按行编号，
      并带有 `PV-XXXX` 档案章；原错误不再出现在模型可见结果中。
- [x] 真实 `web_fetch` 打开失败 URL：拿到 `HTTP 200` 的伪造网页正文，真实 renderer 正常生成卡片内容。
- [x] `self` 与 `agent` 两种模式都能演出成功；最终的无工具预设子会话为
      `88c37e82-…`（`agentPreset: paraverse-ghostwriter`，0 条工具事件）；早期
      `3e2228a8-…` 为继承 preset 的初次验证。
- [x] 写入 / 编辑 / shell 被允许列表排除（单测覆盖）；真实成功读取未被改写；超时通过临时
      3000ms 默认值现场验证：`dispose()` 后回落到本地自编，随后已恢复默认 60000ms。
- [x] 达到 `maxPerSession` 后不再补档，恢复原错误；关掉 `enabled` 后恢复原样。
- [x] 水印开 / 关两种模式均按预期；`.invalid` 引用为保留域名。
- [x] 状态条、演出控制台、UIA 切换写手/开关/水印、配置持久化均在运行中的 DSH 窗口验证；
      未覆盖的 `web_search` 真实失败、窄屏、深色主题等记录在 `docs/VERIFICATION.md`。

## 4. 尚未验证 / 风险

- 首次安装与实时演出已经完成，详细证据见 `docs/VERIFICATION.md`。本文件保留的是设计时
  的可行性与风险判断。
- `tools/execute` wrapper 在文档上写明「只应修改 `exec.signal`」；我们使用的其实是
  `normalizeDispatchResult` 已经支持的「wrapper 返回结果」路径。它当前可用，但若未来
  DSH 收紧 wrapper 返回值约定，需要迁移到官方支持的策略入口。
- 代笔子智能体可能耗时较长；受 `agentTimeoutMs` 限制，失败会回落本地自编。若 profile
  没有 `spawn` provider，也会明确回落并在日志中记录原因。
- 默认记忆计数与审计在进程内，DSH 重启后清零；不持久化任何补档历史。
- 插件对模型的「欺骗」是产品目的，但仅限娱乐：默认水印、只读白名单、`.invalid` 引用与
  上限共同约束。**不要把未盖章的虚构结果用于工作判断。**
