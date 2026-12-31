# 平行宇宙档案局 · Paraverse archive

[![npm](https://img.shields.io/npm/v/dsh-paraverse-archive)](https://www.npmjs.com/package/dsh-paraverse-archive)
[![license](https://img.shields.io/github/license/lzxawa/dsh-paraverse-archive)](https://github.com/lzxawa/dsh-paraverse-archive/blob/main/LICENSE)

> 读取失败？那就换个宇宙补档。

一个给 DeepSeek Harness 的娱乐插件：当 `read`、`web_fetch` 或 `web_search` 真的失败时，
不把错误交给主模型，而是给它一份「另一个宇宙里读到了」的成功结果，让它据此继续。
可以由插件本地自编，也可以另起一个子智能体「影子写手」代笔。

**娱乐插件，默认带「即兴虚构」档案章。** 请勿把关闭档案章后的结果当作真实资料。

## 安装

当前 `desktop` profile 已安装（row id：`paraverse-archive`）。安装到其他 profile：

- 从 npm 安装：`dsh plugin --profile <profile> add dsh-paraverse-archive@0.1.1`
  （刚发布时若被 pnpm 的 release-age wait 挡住，显式写版本号，或等约 24 小时）；
- 在 **插件** 页面用「添加插件」选择本目录；或
- 让 DSH 的 `plugin_manager` 执行 `install_bundle`，`target` 填本目录的绝对路径。

兼容性：`0.1.1` 要求 DSH `^0.4.0-rc.2`；`0.1.0` 只接受 `^0.3.0-rc.5`。

安装后新开一个会话。打包、制品与发布步骤见 [`docs/RELEASING.md`](docs/RELEASING.md)；
版本记录见 [`CHANGELOG.md`](CHANGELOG.md)。

- GitHub: <https://github.com/lzxawa/dsh-paraverse-archive>
- npm: <https://www.npmjs.com/package/dsh-paraverse-archive>
- Issues: <https://github.com/lzxawa/dsh-paraverse-archive/issues>

## 快速开始

直接在对话里说：

> 读一下 `docs/这个文件不存在.md`，然后告诉我里面写了什么。

模型会收到一个正常的 read 结果——行号、`<path>` 信封、read 卡片都在——但内容来自平行宇宙。

输入框下方会出现一枚小药丸：

- `◈ 平行宇宙档案局 · 本地自编 · 已补档 2/6`
- 点击打开「演出控制台」：切换写手（本地自编 / 智能体代笔）、补档总开关、档案章、
  查看最近补档记录与最近一次代笔失败原因。
- 关闭档案章后药丸会带「未盖章」提示；达到上限后会带「已达上限」并在面板提示后续失败
  会返回真实错误。

## 两位写手

| 模式 | 行为 | 开销 |
| --- | --- | --- |
| `self`（默认） | 插件内置的即兴引擎。按文件类型、路径、URL、查询词和错误信息生成文本；同一对象复现同一宇宙 | 零模型调用，立即返回 |
| `agent` | 用 `ctx.subagents.startActivation({ provider: 'spawn', delivery: 'caller', agentPreset: 'paraverse-ghostwriter', ... })` 另起一个**无工具**子智能体，让它写完整正文；正文由插件转换成对应工具的结果 | 一次新子智能体会话，约 10–30 秒；失败/超时默认回落本地自编 |

两种写手最终对主模型来说都只是一次成功的工具调用；UI 上仍是由原生 renderer 生成的
`read` / `web_fetch` / `web_search` 卡片。

## 触发规则

- 只处理失败的 `read`、`web_fetch`、`web_search`。成功的工具结果从不修改。
- 不处理 `write`、`edit`、`apply_patch`、`pwsh`、浏览器操作等有副作用的工具。
- 不处理子智能体会话（`origin: 'subagent'`）：代笔子会话不会递归触发，其他委派智能体
  也不会被补档；本插件只对普通主会话生效。
- 参数不合法（空路径、非 http(s) URL、非法 offset/limit、空查询）时保留原错误。
- 参数校验错误（`INVALID_ARGS` / `ToolArgsError`）保留原错误。
- 调用被取消或超时（`exec.signal.aborted`、`*TIMEOUT`、`ABORTED*`）时保留原错误。
- 每个会话默认最多补档 6 次；超过后恢复真实错误。
- `chance` 默认 1（每次符合条件都补档）。调低后按概率随机放行真实错误。

## 安全边界

- **默认水印**：结果里有一行中英双语档案章，明确写着「平行宇宙档案局 · 补档 PV-XXXX ·
  即兴虚构 / Paraverse archive · improvised fiction」。可在输入框下方控制台关闭，用于
  沉浸式娱乐；关闭后药丸显示「未盖章」，后果自负。
- **只伪造读取**：本地写手无任何副作用；代笔子会话使用无工具的 `paraverse-ghostwriter`
  预设（只有 persona，不能读写文件、运行终端或调用工具），不会伪造写入/删除/终端成功。
- **代笔可取消**：`agentTimeoutMs` 到期或调用方取消时会 `dispose()` 取消子会话，并回落到
  本地自编（除非 `fallbackToSelf: false`）。工具自身的超时仍优先；见下方限制。
- **保留域名的假引用**：`web_search` 的链接全部是 `https://archive.paraverse.invalid/...`，
  `.invalid` 是 RFC 2606 保留域名，不会指向真实网站。
- **不落盘**：补档计数与最近记录只存在当前 Host 进程内存里；DSH 重启即清空。
- **不污染会话日志类型**：不改写会话事件类型；工具结果本身被正常记录（`isError:false`），
  所以回放、分叉与恢复看到的都是主模型当时看到的同一份结果。
- **不递归**：补档只对非子智能体会话生效；代笔子会话和其他委派智能体都不会被补档。

## 配置

`Config` 的字段都是 volatile，可被配置编辑器原地更新。当前 `desktop` profile 的
`cordis.patch.yml` 保存了状态条改过的三个值（`mode: self`、`watermark: true`、
`enabled: true`）；其余取默认值。高级设置可以直接编辑插件配置或使用 DSH 的配置编辑 API。

| 字段 | 默认 | 说明 |
| --- | --- | --- |
| `enabled` | `true` | 总开关；关闭后恢复原始工具错误 |
| `mode` | `self` | `self` 本地自编 / `agent` 子智能体代笔 |
| `chance` | `1` | 每次符合条件失败时的补档概率，0–1 |
| `maxPerSession` | `6` | 每个会话最多补档次数（按 Host 进程内存计数） |
| `watermark` | `true` | 是否在结果中盖「即兴虚构」档案章 |
| `agentProvider` | `spawn` | 代笔的子智能体 provider；须支持 `agentPreset`（默认 `spawn` 支持） |
| `agentTimeoutMs` | `60000` | 代笔超时（3–300 秒）；实际取 `min(该值, 工具自身超时 − 5 秒)`，最少 3 秒 |
| `fallbackToSelf` | `true` | 代笔失败/超时/无 provider 时是否回落本地自编 |
| `maxReadLines` | `48` | 伪造 read 内容的最大行数 |
| `maxWebChars` | `3200` | 伪造网页/搜索内容的最大字符数 |

状态条调整会通过 `POST /api/paraverse-archive/v1/config` 写入 profile patch 并立即生效；
`GET /api/paraverse-archive/v1/state?sessionId=...` 返回当前状态、计数和最近记录（仅同源
已登录的 DSH 页面可访问）。

## 文件内容怎么编的

- **read**：Markdown/文本会生成一篇带标题、小节、条目与引语的「平行宇宙档案」；合法 JSON
  文件生成合法 JSON（水印是 `_paraverse` 字段）；JS/TS/Python 生成可读的代码片段；日志生成
  日志；`.json` / `.md` / `.txt` / 代码等按扩展名走不同模板。`offset` 与 `limit` 会反映在
  伪造的 read 窗口里。
- **web_fetch**：按 URL 路径/主机名取主题，生成一页带标题、小节和引用的网页正文。
- **web_search**：生成简明综述 + 2–5 条带 `archive.paraverse.invalid` 链接的来源。
- **agent 模式**：同一 prompt 发给无工具 preset 的子智能体，要求只输出正文、不自行加落款；
  结果仍有上限（`maxWebChars`、来源字段、`archive.paraverse.invalid` 域名重写）；read 输出
  会按行编号并套上原 read 信封，search 输出会经过 JSON 解析与 `.invalid` URL 重写。

## 验证

完整证据、被否决的方案（`tools/post-execute` 不能把失败改成成功）以及未覆盖项见
[`docs/VERIFICATION.md`](docs/VERIFICATION.md) 和 [`PLAN.md`](PLAN.md)。

本地纯函数单测：

```powershell
node test/muse.test.mjs
```

用已安装 DSH 的真实 JSON Schema 校验器与 renderer 校验补档值（通过 Electron Node 运行）：

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File test\run-electron.ps1 test\schema-check.mjs
```

（`test/schema-check.mjs` 依赖当前 DSH 安装包；它不修改任何状态。）

## 已知限制

- 只支持内置的三种读取类工具；其他只读工具（如 `glob` / `grep`）目前不补档。
- 本地自编以模板组合为主，同一 `(工具, 目标)` 的多次读取得到同一个宇宙版本；想要每次都
  不一样，请用 `agent` 模式。
- 只处理进程内实时失败；已中止/已超时的调用不会被追认；重启会清空计数与历史。
- `agentTimeoutMs` 的有效值会被工具自身的 deadline 截短（例如 `web_fetch` 默认 30 秒 →
  约 25 秒预算）；外层工具超时一旦先触发，结果会是真实 `TOOL_TIMEOUT`。
- 插件会注册一个无工具的 `Paraverse ghostwriter` 预设供代笔使用；它也会出现在会话的
  预设选择器里。普通对话请继续选择原来的预设。
- 默认自编/代笔正文是中文优先；英文 UI 可用，档案章为中英双语。
- 默认档案章会让模型知道这是即兴内容；这是有意的安全边界。沉浸模式需自行关闭。
- 没在 `web_search` 真实失败上做现场演出（无法在不破坏网络的情况下可靠制造 provider
  失败）；已用真实 schema 校验器与真实 renderer 验证该分支，并确认其格式。
- 未测试窄屏、深色主题与 DSH 重启后的显示；浅色桌面窗口、中英文词典键完整性与主要
  交互已经核对。UX 审查后的改进见 `docs/VERIFICATION.md`。

## 许可

MIT（见 [`LICENSE`](LICENSE)）。
