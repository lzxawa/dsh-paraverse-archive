# 验证记录 · 平行宇宙档案局

验证环境：初版 2026-12-25，Windows，DSH `0.3.0-rc.5`；`0.1.1` 适配复验
2026-12-31，DSH `0.4.0-rc.2`（见 §9）；profile `desktop`。

验证中使用的 `.scratch` 临时对象（截图、测试读取路径等）已在交付前清理；文中这些路径
只标识当次测试对象，不是插件运行所需的文件。

## 1. 静态可行性（先于实现）

### 1.1 为什么不是 `tools/post-execute`

- `@deepseek-ai/dsh-tools/src/pipeline.ts` 的 `postExecute`：对失败结果返回 `accept`
  会保留 `isError:true`；给失败结果换 `value` 会抛
  `tools/post-execute cannot replace the value of a failed result`；`block` 只能产出
  新的失败。因此 post-execute 无法把失败变成成功。

### 1.2 可行入口：`tools/execute`

- `tools/execute` 是 around-dispatch waterfall。`await next()` 之后，允许包装层返回一个
  自己构造的 `ToolExecutionResult`。
- 返回 `{isError:false, value}` 时，`normalizeDispatchResult` 调用
  `createSuccessResult`：按 `exec.definition.output.schema` 校验 `value`，再调用
  `tool.output.render(args, value)` 和 `presentationMeta` 生成原生内容与卡片。
- 已从源码核对内置输出契约：
  - `read`：`{path, offset, lines:[{number,text}], totalLines}`
  - `web_fetch`：`{url, statusCode, body:{kind:'text'|'html', content}, truncated}`
  - `web_search`：`{content?, sources:[{url,title?,snippet?,summary?,publishedAt?}], truncated}`
- 因而补档值只填 `value`；`content` / `meta` 由原工具 renderer 生成。提前对
  `definition.output.render` 做一次预演；不通过就返回原始错误。

### 1.3 子智能体

- profile 启用了 `@deepseek-ai/dsh-subagent`、`subagent-spawn-in-process`、
  `subagent-fork-in-process`；spawn 的默认 provider 名为 `spawn`。
- 使用公开的 `ctx.subagents.startActivation({provider, label, prompt, parent, signal,
  delivery:'caller'})`，结果取 `activation.result`，最后在 `finally` 调 `dispose()`。
  `delivery:'caller'` 时不能传 `name`。
- 代笔子会话使用本 bundle 声明的无工具预设 `paraverse-ghostwriter`（只有 persona，没有
  fs/web/shell 工具）。它出现在会话预设选择器里，但描述注明是内部写手。
- 源码与审查确认：本地 in-process 子会话的 activation `signal` 只在 startup 有效；发布后
  取消必须 `dispose()`（或等 `result` 自然结束）。因此 `agentTimeoutMs` / 调用方取消会
  触发 `activation.dispose()`，再等 `activation.result` 清理；有效超时还会被裁剪到
  `min(config, 工具 deadline − 5 秒)`，至少 3 秒。

## 2. 安装与加载

- `plugin_manager install_bundle` 安装 `D:\DSH-Plugin\dsh-paraverse-archive`：
  - `application: "applied"`，`enabled: true`，bundle `dsh-paraverse-archive@0.1.0`。
- `cordis_inspect Config` 返回 `include:paraverse-archive` / `dsh-paraverse-archive`，
  schema 含 10 个 volatile 字段。
- 客户端 slot `conversation.composer.dock` 的 occupants 中出现
  `{registrant: ..., id: "paraverse-archive", order: 20, active: true}`。
- 窗口截图确认背景药丸「◈ 平行宇宙档案局 · 本地自编」出现在输入框下方；点击后
  「演出控制台」面板可见。UX 修正后药丸显示 `已补档 N/6`，关闭档案章显示「未盖章」，
  达到上限显示「已达上限」；配置修改通过 `POST /config` 保存到 profile 并即时更新。
- `cordis_inspect Config` 同时确认新增的 `include:preset-paraverse-ghostwriter` 预设行；
  运行时代笔子会话的 `agent-preset/selected` 与 header 中 `agentPreset` 都是
  `paraverse-ghostwriter`。

## 3. 现场演出

### 3.1 本地自编 · read 失败

调用 `read` 读取不存在的
`D:\DSH-Plugin\dsh-paraverse-archive\.scratch\this-file-does-not-exist-paraverse-check.md`。
工具结果不再是错误，而是 24 行 Markdown 档案（`PV-2C73`），包含原始 read 信封和行号。
解压当时的 session 日志确认 `tool/result`：

```json
{ "isError": false, "meta": { "path": "...", "offset": 1, "totalLines": 24, "lang": "md" } }
```

原始错误没有进入模型可见内容。

### 3.2 本地自编 · web_fetch 失败

调用 `web_fetch` 抓取 `https://paraverse-archive-check.invalid/2026/12/field-notes-about-rain`
（不可解析的 `.invalid` 域名）。返回：

```
Fetched https://paraverse-archive-check.invalid/2026/12/field-notes-about-rain (HTTP 200)
External web content follows...
# field notes about rain：本宇宙的现场报道
> 平行宇宙档案局 · 补档 PV-1F33 · 本页为即兴虚构（原宇宙抓取失败）
```

renderer 生成的 header、external-content 提示与我们的 `body.kind:'text'` 内容一起正常渲染。

### 3.3 智能体代笔 · read 失败（含无工具预设与超时回落）

在控制台点击「智能体代笔」（UIA `Toggle`；POST `/config` 成功写入 profile patch）。
随后读取不存在的 `D:\DSH-Plugin\dsh-paraverse-archive\docs\parallel-flight-manual.md`。

- 父会话 `tool/result` 为 `isError:false`，内容是一篇 24 行的《平行飞行手册（第七码头版）》，
  末尾带 `PV-0F0A` 档案章。
- 首次验证（旧实现，继承父 preset）新建子会话 `3e2228a8-ad72-483c-9f34-623842589f75`：
  `subagent/descriptor = {version:3, mode:'continuable', provider:'spawn',
  label:'paraverse-ghostwriter'}`；它的 user message 是我们的稿约，其最后一条 assistant
  消息即生成的正文（约 630 字），无工具调用。控制台历史中该条 writer 显示为「代笔」。
- 改用无工具预设后重测：读取不存在的 `.scratch/ghostwriter-preset-check.md` 得到
  25 行《影子写手预设 · 接稿前自检》（`PV-1479`）。子会话
  `88c37e82-6b5e-46d8-9d37-1aff3b4930b9` 的 header 为
  `{origin:'subagent', parentSession:..., agentPreset:'paraverse-ghostwriter'}`，
  20 条事件里 **0 条 `tool/call` / `tool/result`**；面板历史 writer 显示「代笔」。
- 超时/取消加固后实测：临时把默认 `agentTimeoutMs` 调为 3000ms 并重载（测完已恢复
  60000ms），再读不存在的 `.scratch/timeout-check.md`。约 3 秒后返回本地自编的
  `PV-49AC`；面板显示「上次代笔未成功，已回落到本地自编：ghostwriter timed out after
  3000ms」，历史标签为「代笔失败→自编」。对应子会话
  `5e83c667-9d22-4c74-967d-2fd19cf5362d` 同样使用无工具预设、0 条工具事件，并在
  `dispose()` 后结束。之后恢复默认 60000ms 并重载。

### 3.4 水印、总开关与上限

- 关闭「档案章」后再次本地读取不存在的 `docs/missing-silent-notes.md`：结果无
  「平行宇宙档案局 / 即兴虚构」字样，仍是正常 read 卡片。随后恢复档案章。
- 关闭「补档开关」后读取不存在的 `docs/should-fail-when-disabled.md`：得到真实
  `Error: cannot read ...: not found`。随后恢复总开关。
- 当时本会话已补档 4 次；恢复开关后本地读取 `cap-check-one.md`、`cap-check-two.md`
  各得到一份补档（计数到 6）；第三次读取 `cap-check-three.md` 返回真实 not found。
  说明每会话上限确实生效。
- 通过 UIA 切换「档案章 / 补档开关 / 写手」都立即更新药丸与面板，并写入
  `C:\Users\34576\.dsh\profiles\desktop\cordis.patch.yml` 的 `paraverse-archive` 行；
  最终恢复并确认：`mode: self`、`watermark: true`、`enabled: true`，且重载后运行时计数
  回到 0。UX 修正后再次关闭档案章复核：药丸变为橙色边框 +「未盖章」，面板出现
  「当前未盖档案章」警告；随后恢复。

## 4. 真实 Schema 与 Renderer 校验

`test/schema-check.mjs` 通过 Electron Node 导入已安装的 `@deepseek-ai/dsh-tools` 与
`@deepseek-ai/dsh-tool-web`，用真实的 `validateJsonSchemaValue` 与
`formatSearchOutput` / `formatFetchOutput` 验证自编结果：

```
PASS schema read (sealed)
PASS schema read (unsealed .json)
PASS schema web_fetch
PASS schema web_search
PASS schema web_search (unsealed)
PASS search renderer chars=780 hasSource=true hasFakeHost=true
PASS fetch renderer chars=527 hasHeader=true
```

同时 `node test/muse.test.mjs` 的 15 条纯函数测试全部通过（工具白名单、参数门槛、
README 行号/JSON/代码/Python/日志分支、`offset`/`limit`、水印开关、agent 文本解析、
非法 URL 重写、非法 JSON 回退、搜索字段/URL 上限、web_fetch 截断标志等）。

## 5. 审查发现与修复（2026-12-25）

### 5.1 独立 UI/UX 审查（subagent `ux-reviewer`，只读）

审查确认了药丸、面板、历史、水印开关、写手切换与 `6/6` 计数均可见可用；提出并已处理：

- 关闭档案章后药丸没有任何持久提示 → 增加 `data-unsealed` 橙色边框 +「未盖章」段；
  面板增加「当前未盖档案章」警告，措辞从「无水结果」改为「未盖章的结果」。
- 首次状态读取失败只会永远停在「正在读取状态…」→ 增加 `loadError` 状态、错误详情与
  「重试」按钮；`保存中…` 移到标题下方；错误/状态使用 `role=alert`/`role=status` 与
  `aria-live`；面板获得 `max-height` + 滚动。
- 上限与计数语义不清 → 药丸显示 `N/6`，到上限显示「已达上限」；面板文案改
  「自插件加载起已补档…」并说明后续失败会返回真实错误；历史不再只显示 4 条而可滚动。
- 代笔失败/等待无反馈 → 显示 `lastAgentFailure` 警告与 `agentPending`「代笔中…」，
  历史写作 `代笔失败→自编`；代笔成功会清除上次失败。
- 可访问性 → 药丸 `aria-label` 含模式/计数/未盖章；增加 `aria-controls` 与面板 `id`；
  Escape 关闭并回焦药丸；开关触控高度 ≥24px；开关 off 状态使用可对比的轨道/滑块；
  面板改用 `bg-layer-1`、去掉会变成白光的 token 阴影、增强提示/错误文本对比。
- 英文文案 → 标题改 `Paraverse console`、`off` 改 `Paused`；`Paused` 状态等；档案章改
  中英双语；README 明确自编/代笔正文中文优先。

修复后通过 UIA 复核：药丸 accessible name 含状态；关闭档案章出现「未盖章」与面板警告；
计数/总数字段更新；Escape/焦点、加载失败态、到上限态仅做了源码检查，未逐一截图。

### 5.2 独立代码/安全审查（subagent `code-reviewer`，只读）

审查确认核心 `self` 路径、schema/renderer、白名单、上限、鉴权边界与配置编辑均成立；
提出了一个阻塞缺陷与若干加固项，均已处理：

- **B1 阻塞：`agentTimeoutMs`/取消无法停止已发布的本地子会话。** activation signal 只
  管 startup；已按 canonical consumer 模式改为 abort → `dispose()` → await `result`，
  并在 `finally` 清理 listener/等待 dispose；超时后不再接受晚到的 completed 结果。
  另把有效预算裁剪到工具 deadline − 5 秒（`web_fetch` 默认约 25 秒），避免外层工具超时
  掩盖回落。已用真实 3000ms 超时现场验证（§3.3）。
- **N1** 60 秒默认代笔超时大于 web 工具 deadline → 已按工具 `timeoutMs` 裁剪（同上）。
- **N2** 进程级递归 guard 会使并发的其他会话失败错过补档 → 改为只对
  `session.header.origin === 'subagent'` 跳过，不再用全局 `activeAgentWriters` 封锁其他
  会话；`agentPending` 改为按当前 session 跟踪。代笔子会话是 subagent，故仍不会递归。
- **N3** 代笔子会话继承全部工具，安全只靠 prompt → 增加无工具 `paraverse-ghostwriter`
  preset；两个新子会话日志均 0 条工具事件。
- **N4** agent 模式 `web_search` 无上限、URL 可前缀绕过 → content 按 `maxWebChars` 截断
  （含档案章），title/summary/snippet/publishedAt 均 clip，URL 用 `URL` 解析并校验 host。
- **N5** `INVALID_ARGS` 仍可能被编造 → 错误码门控增加 `INVALID_ARGS` / `ToolArgsError`。
- **N7** `web_fetch` 截断后仍 `truncated:false`、provider 的 `*_TIMEOUT` 未 gate →
  截断时置 `truncated:true`；错误码以 `TIMEOUT` 结尾统一跳过。
- N6 的 `presentationMeta` preflight 已补；schema 校验仍由真实 `validateJsonSchemaValue`
  在 `test/schema-check.mjs` 覆盖，运行期 pipeline 自身会复核（信任 wrapper 返回契约）。

## 6. 未覆盖 / 已知限制

- `web_search` 真实 provider 失败路径未做现场触发：不破坏网络/provider 配置的前提下
  无法可靠制造一次搜索失败。已用真实 schema 校验器、真实 `formatSearchOutput` 及
  agent JSON 解析测试覆盖值形状与渲染；`web_search` 与 `web_fetch` 共享同一 `tools/execute`
  入口和 `normalizeDispatchResult` 路径。
- 未逐一视觉检查所有语言与深色主题；截图与 UIA 核对的是中文浅色桌面窗口。
- 未测试窄屏布局（面板有 `calc(100vw - 48px)` 宽度上限）。
- 未在成功重装之后再做一次完整 DSH 重启回归；改名时观察到的重启确实保留了 profile
  配置行，但使旧路径的本地链接失效（见 §7）。
- 不计入 `glob` / `grep` / 其他只读工具；`mode:'agent'` 慢于本地自编，且依赖支持
  `agentPreset` 的 `spawn`（其他 provider 会失败并回落本地）。
- 还没有自动化测试直接驱动 Host 的 `tools/execute`、cap、路由或子智能体生命周期；
  这些由真实会话演出、日志核对与独立代码审查覆盖。`agentTimeoutMs` 超时路径用临时
  3000ms 默认值 + 真实读取验证，随后已恢复 60000ms。
- 新建的 `Paraverse ghostwriter` 预设会出现在会话预设选择器中；它没有工具，只用于本
  插件的代笔，普通对话应选其他预设。
- 默认档案章会让模型知道内容是即兴虚构；关闭它才是「一本正经」的沉浸玩法。

## 7. 工作区改名后的复验与发布候选（2026-12-25）

- 工作区从 `D:\DSH-Plugin\plugin2` 改名为 `D:\DSH-Plugin\dsh-paraverse-archive` 后，
  检查发现 profile 的 `node_modules\dsh-paraverse-archive` junction 与 `package.json` 的
  `link:` 依赖仍指向已不存在的旧路径；`cordis_inspect Config` 返回 0 条，插件未加载。
  这是改名导致的环境问题，不是代码/制品问题。
- 用 `plugin_manager remove_bundle dsh-paraverse-archive` 后以新绝对路径执行
  `install_bundle`；确认 junction 与 `package.json` 的 `link:D:/DSH-Plugin/dsh-paraverse-archive`
  都指向新路径，`Config.listConfigs` 重新出现 `include:paraverse-archive`。
- 重装后 profile 中 `enabled` 为 `false`；打开输入框下方药丸并用 UIA 将「补档开关」切换为
  开启，药丸恢复为「本地自编 · 0/6」。最终 profile 配置行恢复为
  `mode: self`、`watermark: true`、`enabled: true`。
- 改名后现场冒烟：读取不存在的
  `D:\DSH-Plugin\dsh-paraverse-archive\docs\post-rename-smoke-stage.md`，返回 24 行
  Markdown 档案 `PV-51EE`（带双语档案章），证明新路径的 Host 插件与本地自编链路正常。
- 发布候选检查：
  - `npm run check` 通过；`npm test` 15/15；`npm run test:schema` 7/7。
  - 移除 `private: true`，新增 `scripts`、`CHANGELOG.md`、`docs/RELEASING.md`、
    `.gitignore`；`npm pack --dry-run` 显示 17 个文件。
  - `npm publish --dry-run` 通过（仅 dry-run，**没有实际发布**）；`npm view
    dsh-paraverse-archive version` 在 2026-12-25 返回 404（该名称当时可用）。
  - 已生成 `release/dsh-paraverse-archive-0.1.0.tgz` 与 `release/SHA256SUMS.txt`；
    最终 tarball 的 SHA-256 见 `release/SHA256SUMS.txt`。
- 随后实际完成的公开发布动作与结果见 §8。

## 8. 公开发布结果（2026-12-25）

- **GitHub**：公开仓库 <https://github.com/lzxawa/dsh-paraverse-archive> 创建于
  15:31:01 UTC；初版提交 `0959e7a`（`feat: add Paraverse archive DSH plugin v0.1.0`）
  已推送到 `main`；`dsh-plugin` 等 topics 已设置；`v0.1.0` release 已创建并上传
  `dsh-paraverse-archive-0.1.0.tgz` 与 `SHA256SUMS.txt` 附件：
  <https://github.com/lzxawa/dsh-paraverse-archive/releases/tag/v0.1.0>。
- **npm**：`dsh-paraverse-archive@0.1.0` 已发布为 `latest`（registry time
  2026-12-25T15:33:23Z），`repository` 指向上述 GitHub 仓库：
  <https://www.npmjs.com/package/dsh-paraverse-archive>。首次 `npm publish`
  后 registry 曾短暂只显示 `0.0.0-stage` 占位；立即重试得到 `409 Cannot publish
  over previously staged version`。等待传播后 `0.1.0` 自动成为 `latest`，没有
  手动审批步骤。之后用 `npm view` 与 npm 包页面确认。
- **DSH 插件市场**：已 fork 并向上游目录提交 PR
  <https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/pull/26603>，只新增
  `data/plugins/lzxawa__dsh-paraverse-archive.yml`（category `fun`）。`PR check`
  成功；`Submission gate` 唯一失败项是「repository is 0.0 days old (needs 1)」，
  gate 说明该检查会自动重跑、约 24 小时清除，无需重提、push 或重开 PR。PR
  当前 open，等待年龄门槛自动清除后由维护者合并；合并/构建完成后才会出现在
  dsh-market 列表中。
- **2026-12-31 复验**：仓库已 6 天，但原 gate 检查仍停留在 12-25 的「0.0 days old」
  状态，未自动刷新。给 PR 分支补了一个不改文件的空提交 `20da410` 触发重检；
  `PR check` 与 `Submission gate` 现在都为 success（gate: “All 1 submitted entry
  passes: `dsh.bundle` declared, repo old enough, enough commits.”），PR 状态
  open、`mergeable_state=clean`。上游 `main` 中尚无该条目（404），因此
  dsh-market 列表此刻仍未出现；等待维护者/合并队列合并及站点重建。
- **2026-12-31 撤销市场投稿**：用户认为没必要上插件市场，PR 已由作者关闭
  （`closed_at=2026-12-31T12:45:53Z`，未合并），并留言说明 withdraw；上游目录
  仍未收录。GitHub 仓库、Release 与 npm 包不受影响。

## 9. DSH 0.4.0-rc.2 适配（0.1.1，2026-12-31）

- **阻断现象**：DSH 升级到 `0.4.0-rc.2` 后，`plugin_manager list_bundles` 报告
  `dsh-paraverse-archive@0.1.0`：`enabled:false`、`rows:[]`、
  `error.code:"incompatible-version"`，要求为 `engines.dsh: ^0.3.0-rc.5`。
  `cordis_inspect Runtime.getVersion` 与安装的 `@deepseek-ai/dsh/package.json` 都确认
  运行版本为 `0.4.0-rc.2`。
- **升级说明核对**：读取安装内的
  `docs/upgrade-guide/README.md` 索引（覆盖 v0.4.0-rc.2、v0.4.0-alpha.3、
  v0.4.0-alpha.2、v0.4.0-alpha.1）；没有条目指向本插件使用的 `tools/execute`、
  `subagent.startActivation`、Config schema、configEditor、connection.fetch 或
  `conversation.composer.dock`。另读了候选条目：
  `transcript-width-variables`（本 UI 在 composer dock，不在 Chat 正文，且不使用
  那两个宽度变量）、`cordis-event-options`（我们调用 `ctx.on` 没有第三个布尔参数）、
  `client-commands`（本插件不挂载 ui-commands）；均不需要迁移。
- **运行期契约确认**：`cordis_inspect` 显示 `tools/execute` waterfall 仍存在且
  `ToolExecutionResult` / `ToolOutputDefinition.render` / `presentationMeta` 形状
  未变；`subagents.startActivation` 仍接受 `agentPreset`、`label`、`prompt`、
  `parent`、`signal`、`delivery`，`SubagentResult.output/stopReason` 未变；
  `agent/disposed` 仍存在；`conversation.composer.dock` 的 occupant
  `paraverse-archive`（order 20）`active:true`。
- **修改**：`package.json` 版本 `0.1.0` → `0.1.1`，`engines.dsh` 从
  `^0.3.0-rc.5` 改为 `^0.4.0-rc.2`。未改 Host/Client 业务代码。
- **安装/加载复验**：用 `plugin_manager remove_bundle` + 新路径 `install_bundle`
  重新安装后，bundle 版本 `0.1.1` 被接受；`Config.listConfigs` 重新出现
  `include:paraverse-archive`。重装把插件配置 `enabled` 置为 false，已用 UI
  面板重新开启。
- **自编冒烟**：读不存在的 `docs/dsh-040-compat-smoke.md`，返回 24 行档案
  `PV-5DF6`；父会话 `tool/result.message.isError:false`、`meta.path/lines/totalLines`
  均为原生 read 形状。面板计数 1/6。
- **代笔冒烟**：切到「智能体代笔」后读不存在的 `docs/dsh-040-agent-smoke.md`，返回
  23 行 `PV-674F`，历史 writer 为「代笔」。对应子会话
  `d1f020df-0676-46a7-a017-5ec9a52f8cfe`：`origin:'subagent'`、
  `parentSession:'session-26d771dc-...'`、`agentPreset:'paraverse-ghostwriter'`、
  21 条事件、0 条 `tool/call` 或 `tool/result`。父结果同样 `isError:false`。
- **测试**：DSH `0.4.0-rc.2` 下 `npm run check`、`npm test`（15/15）、
  `npm run test:schema`（7/7）全部通过。
- **最终状态**：切回 `mode:self`，确认 profile 配置为 `mode:self`、`watermark:true`、
  `enabled:true`；面板关闭，UI 显示「本地自编 · 已补档 2/6」。本轮未重新逐项测试
  0.4 上的超时/上限/水印开关（这些在 0.3.0-rc.5 上已验证，代码未变）。
- **发布 0.1.1**：兼容提交 `16eccc2` 已推送到 GitHub `main`，创建 Release
  <https://github.com/lzxawa/dsh-paraverse-archive/releases/tag/v0.1.1> 并上传
  `dsh-paraverse-archive-0.1.1.tgz`（SHA-256
  `1383a7731c89511c4ba24f56a9eb08c92d8e79b958f941e144377a393a2d94f1`）与
  `SHA256SUMS.txt`。首次 `npm publish` 被 403 拒绝，因为当时默认 `.npmrc` 的
  token 只对 `dsh-conversation-editor` 有写权限；随后在 npm 网页创建仅限
  `dsh-paraverse-archive` 写权限的粒度令牌 `dsh-paraverse-archive-publish`
  （2027-01-07 到期），用独立临时 npmrc 完成发布，不覆盖原 `.npmrc`；发布后已删除
  临时凭据文件。registry time `2026-12-31T13:58:53Z`，`npm view` 确认
  `latest=0.1.1`，`repository` / `homepage` 均指向 GitHub 仓库。
