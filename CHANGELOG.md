# Changelog

## [0.1.1] — 2026-12-31

DSH 0.4 compatibility update.

### Changed

- `engines.dsh` is now `^0.4.0-rc.2` (was `^0.3.0-rc.5`), matching the running
  DSH release. The previous range made DSH 0.4.0-rc.2 reject the bundle with
  `incompatible-version`.
- Re-verified on DSH 0.4.0-rc.2 against the installed upgrade-guide index; no
  API migrations were required for the plugin's Host or Client surfaces.

## [0.1.0] — 2026-12-25

Initial public release.

### Added

- `tools/execute` interception for genuine failures of `read`, `web_fetch`, and
  `web_search`; fabricated values are validated and rendered by the original tool
  contract, so they appear as native read/web cards.
- Local "self" writer with type-aware generation (Markdown, JSON, JS/TS, Python,
  logs, URLs, search sources), deterministic archive ids, off-grid range support,
  and an in-world/bilingual archive seal.
- "Agent" writer: a fresh, tool-free `paraverse-ghostwriter` subagent preset,
  bounded by `agentTimeoutMs` and the host tool deadline; abort/timeout calls
  `activation.dispose()` and falls back to the local writer by default.
- Per-session cap, configurable chance, master switch, archive-seal toggle,
  reserved `.invalid` citation URLs, and subagent-session exclusion.
- Composer-dock status pill and "演出控制台 / Paraverse console" panel with
  writer selection, switches, history, "未盖章" / "已达上限" cues, load errors
  and retry, save feedback, and keyboard/Escape/focus handling.
- Same-origin state/config routes backed by the DSH config editor; volatile
  Config schema; bilingual locale metadata and icon.
- Verification assets: 15 pure-function tests, real-schema/renderer checks,
  `PLAN.md`, `docs/VERIFICATION.md`, and release notes.

### Security / safety

- Only failed reads are replaced; writes, edits, shell, and browser tools are
  untouched. Successful results and aborted/timeout/invalid-argument failures
  keep their real outcome.
- Subagents are never fabricated. The ghostwriter runs with a no-tool preset.
- Default archive seal is clearly fictional; search citations stay on
  `archive.paraverse.invalid`; audit state is in-memory only.

### Known limitations

- Only the three built-in read tools are supported.
- Ghostwriter latency/capability depends on the configured subagent provider;
  web tools' own deadlines can win over the fallback budget.
- Dark theme, narrow viewports, DSH restart display, and a live `web_search`
  provider failure were not exercised in the automated checks.
- Generated prose is Chinese-first; UI and safety seals are bilingual.
