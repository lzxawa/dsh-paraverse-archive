/**
 * Paraverse Archive — Client half.
 *
 * A small composer-dock status pill and an inline control panel. The Host owns
 * all fabrication; this UI only reads state and posts configuration changes to
 * the same-origin API. It deliberately uses plain React elements and theme
 * tokens instead of Harness client internals.
 */
window.__ModuleLoader__.load({
  id: 'dsh-paraverse-archive',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    const NS = 'dsh-paraverse-archive'
    const API = '/api/paraverse-archive/v1'

    const zh = {
      name: '平行宇宙档案局',
      'mode.self': '本地自编',
      'mode.agent': '智能体代笔',
      off: '已暂停',
      count: '已补档 {n}/{max}',
      open: '打开平行宇宙档案局控制台',
      closePill: '关闭平行宇宙档案局控制台',
      close: '关闭',
      'pill.unsealed': '未盖章',
      'pill.atCap': '已达上限',
      'status.unavailable': '状态不可用',
      'panel.title': '演出控制台',
      'panel.desc': '读取失败时，换一个宇宙补上结果。只影响失败的 read、web_fetch 与 web_search；写入、终端和浏览器操作不会被改动。',
      'panel.mode': '写手',
      'panel.modeHint': '本地自编即时返回；智能体代笔会另起一个子智能体，较慢但更会编。',
      'panel.enabled': '补档开关',
      'panel.watermark': '档案章',
      'panel.watermarkHint': '关闭后结果里不再提示“即兴虚构”，适合沉浸演出；请勿把它当成真实资料。',
      'panel.unsealedWarning': '当前未盖档案章：后续补档不会提示“即兴虚构”。',
      'panel.atCap': '已达上限：后续失败会返回真实错误；可在插件配置中调高 maxPerSession。',
      'panel.agentFallback': '上次代笔未成功，已回落到本地自编：{error}',
      'panel.agentFallbackHard': '上次代笔未成功，已保留真实错误：{error}',
      'panel.pending': '代笔中…',
      on: '开',
      offShort: '关',
      'panel.counter': '自插件加载起已补档 {n} / {max} 次',
      'panel.total': '自上次加载共 {n} 条',
      'panel.history': '最近补档',
      'panel.empty': '还没有补档。去读一个不存在的文件试试。',
      'panel.note': '仅限娱乐。默认带档案章与补档上限；不要用未盖章的结果做真实判断。',
      'panel.saving': '保存中…',
      'panel.error': '操作失败：{error}',
      'panel.loadError': '状态读取失败：{error}',
      'panel.loading': '正在读取状态…',
      'panel.unavailable': '状态暂时不可用，无法读取补档记录。',
      'panel.retry': '重试',
      'history.agent': '代笔',
      'history.self': '自编',
      'history.fallback': '代笔失败→自编',
      'history.item': '{tool} · {target}',
    }

    const en = {
      name: 'Paraverse archive',
      'mode.self': 'Local writer',
      'mode.agent': 'Ghostwriter agent',
      off: 'Paused',
      count: '{n}/{max} archived',
      open: 'Open Paraverse archive controls',
      closePill: 'Close Paraverse archive controls',
      close: 'Close',
      'pill.unsealed': 'unsealed',
      'pill.atCap': 'limit reached',
      'status.unavailable': 'State unavailable',
      'panel.title': 'Paraverse console',
      'panel.desc': 'When a read fails, another universe fills the gap. Only failed read, web_fetch, and web_search calls are affected; writes, shell, and browser actions are untouched.',
      'panel.mode': 'Writer',
      'panel.modeHint': 'Local writer answers instantly; Ghostwriter agent starts a fresh subagent — slower, more inventive.',
      'panel.enabled': 'Fabrication',
      'panel.watermark': 'Archive seal',
      'panel.watermarkHint': 'Turn this off to hide the “improvised fiction” note for immersive play. Do not treat unsealed results as facts.',
      'panel.unsealedWarning': 'No archive seal is on: future fabrications will not say they are improvised fiction.',
      'panel.atCap': 'Limit reached: further failures return the real error. Raise maxPerSession in plugin configuration to continue.',
      'panel.agentFallback': 'The last ghostwriter run failed and fell back to the local writer: {error}',
      'panel.agentFallbackHard': 'The last ghostwriter run failed; the real error was kept: {error}',
      'panel.pending': 'Ghostwriting…',
      on: 'On',
      offShort: 'Off',
      'panel.counter': 'Fabricated {n} of {max} since plugin load',
      'panel.total': '{n} total since load',
      'panel.history': 'Recent fabrications',
      'panel.empty': 'Nothing fabricated yet. Try reading a file that does not exist.',
      'panel.note': 'Entertainment only. The archive seal and a per-session cap are on by default; do not base real decisions on unsealed results.',
      'panel.saving': 'Saving…',
      'panel.error': 'Could not update: {error}',
      'panel.loadError': 'Could not load state: {error}',
      'panel.loading': 'Reading state…',
      'panel.unavailable': 'State is temporarily unavailable; archive records cannot be read.',
      'panel.retry': 'Retry',
      'history.agent': 'ghostwritten',
      'history.self': 'local',
      'history.fallback': 'fallback → local',
      'history.item': '{tool} · {target}',
    }

    const DICTS = { zh, en }

    const CSS = `
.pva-dock {
  display: inline-flex;
  flex-direction: column;
  align-items: flex-start;
  font-family: inherit;
  color: var(--dsw-alias-label-primary);
  max-width: 100%;
}
.pva-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-height: 24px;
  padding: 2px 8px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 999px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 11px;
  line-height: 18px;
  cursor: pointer;
  white-space: nowrap;
  max-width: 100%;
}
.pva-pill:hover {
  color: var(--dsw-alias-label-primary);
  border-color: var(--dsw-alias-border-l2);
}
.pva-pill:focus-visible,
.pva-panel button:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 2px;
}
.pva-pill[data-open="true"] {
  color: var(--dsw-alias-label-primary);
  border-color: var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-layer-1);
}
.pva-pill[data-unsealed="true"],
.pva-pill[data-at-cap="true"] {
  border-color: var(--dsw-alias-state-warn-primary);
}
.pva-seal {
  color: var(--dsw-alias-brand-primary);
  font-size: 12px;
  line-height: 1;
}
.pva-name { color: var(--dsw-alias-label-primary); }
.pva-sep { opacity: 0.45; }
.pva-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--dsw-alias-state-idle-primary);
  flex: 0 0 auto;
}
.pva-dot[data-on="true"] { background: var(--dsw-alias-state-success-primary); }
.pva-count {
  color: var(--dsw-alias-label-secondary);
  overflow: hidden;
  text-overflow: ellipsis;
}
.pva-unsealed,
.pva-cap {
  color: var(--dsw-alias-label-primary);
  font-weight: 600;
}
.pva-chev { font-size: 9px; opacity: 0.65; margin-left: 1px; }
.pva-panel {
  margin-top: 8px;
  width: min(360px, calc(100vw - 48px));
  max-height: min(68vh, 520px);
  overflow-y: auto;
  overscroll-behavior: contain;
  box-sizing: border-box;
  padding: 12px 13px 11px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 12px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  line-height: 1.55;
  text-align: left;
}
.pva-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 3px;
}
.pva-title {
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.02em;
}
.pva-close {
  border: 0;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 17px;
  line-height: 1;
  width: 28px;
  height: 28px;
  border-radius: 6px;
  cursor: pointer;
}
.pva-close:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2); }
.pva-desc { margin: 0 0 9px; color: var(--dsw-alias-label-secondary); }
.pva-controls { display: flex; flex-direction: column; gap: 7px; }
.pva-control {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.pva-label {
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  flex: 0 0 auto;
}
.pva-seg {
  display: inline-flex;
  padding: 2px;
  gap: 2px;
  border: 1px solid var(--dsw-alias-border-l1);
  border-radius: 8px;
  background: var(--dsw-alias-bg-layer-1);
}
.pva-seg button {
  border: 1px solid transparent;
  border-radius: 6px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 11px;
  line-height: 18px;
  padding: 2px 8px;
  min-height: 24px;
  cursor: pointer;
}
.pva-seg button:hover { color: var(--dsw-alias-label-primary); }
.pva-seg button:disabled,
.pva-switch:disabled,
.pva-retry:disabled {
  opacity: 0.55;
  cursor: default;
}
.pva-seg button[aria-pressed="true"] {
  background: var(--dsw-alias-bg-layer-2);
  border-color: var(--dsw-alias-border-l2);
  color: var(--dsw-alias-label-primary);
  font-weight: 600;
}
.pva-switch {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 48px;
  justify-content: flex-end;
  border: 0;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 11px;
  min-height: 24px;
  padding: 0;
  cursor: pointer;
}
.pva-switch:hover { color: var(--dsw-alias-label-primary); }
.pva-track {
  position: relative;
  width: 26px;
  height: 16px;
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-2);
  border: 1px solid var(--dsw-alias-border-l2);
  box-sizing: border-box;
  flex: 0 0 auto;
  transition: background 120ms ease;
}
.pva-track[data-on="true"] { background: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); }
.pva-knob {
  position: absolute;
  top: 1px;
  left: 1px;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: var(--dsw-alias-label-primary);
  transition: transform 120ms ease;
}
.pva-track[data-on="true"] .pva-knob {
  transform: translateX(10px);
  background: var(--dsw-alias-bg-base);
}
.pva-hint {
  margin: 1px 0 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 1.45;
}
.pva-divider {
  height: 1px;
  margin: 9px 0 8px;
  background: var(--dsw-alias-border-l1);
}
.pva-counters {
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  display: flex;
  flex-wrap: wrap;
  gap: 3px 10px;
  justify-content: space-between;
}
.pva-counters strong { color: var(--dsw-alias-label-primary); font-weight: 600; }
.pva-history-title {
  margin: 8px 0 4px;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
}
.pva-list {
  list-style: none;
  margin: 0;
  padding: 0;
  max-height: 128px;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding-right: 2px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.pva-item {
  display: flex;
  align-items: baseline;
  gap: 6px;
  min-width: 0;
  font-size: 11px;
}
.pva-item-code {
  color: var(--dsw-alias-brand-primary);
  font-variant-numeric: tabular-nums;
  flex: 0 0 auto;
}
.pva-item-text {
  color: var(--dsw-alias-label-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1 1 auto;
  min-width: 0;
}
.pva-item-writer {
  color: var(--dsw-alias-label-secondary);
  flex: 0 0 auto;
  font-size: 11px;
}
.pva-empty { margin: 4px 0 0; color: var(--dsw-alias-label-secondary); font-size: 11px; }
.pva-error {
  margin: 6px 0 0;
  color: var(--dsw-alias-label-primary);
  border-left: 2px solid var(--dsw-alias-state-error-primary);
  padding-left: 7px;
  font-size: 11px;
  line-height: 1.45;
}
.pva-warning {
  margin: 6px 0 0;
  color: var(--dsw-alias-label-primary);
  border-left: 2px solid var(--dsw-alias-state-warn-primary);
  padding-left: 7px;
  font-size: 11px;
  line-height: 1.45;
}
.pva-status {
  margin: 4px 0 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
}
.pva-retry {
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 6px;
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 11px;
  padding: 2px 9px;
  min-height: 24px;
  cursor: pointer;
}
.pva-empty-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}
.pva-empty-row .pva-empty { margin: 0; }
.pva-note { margin: 9px 0 0; color: var(--dsw-alias-label-secondary); font-size: 11px; line-height: 1.45; }
.pva-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
`

    function replaceTokens(template, values) {
      let out = template
      for (const key of Object.keys(values)) out = out.split(`{${key}}`).join(String(values[key]))
      return out
    }

    function makeDock(t) {
      return function ParaverseDock(props) {
        const sessionId = typeof props.sessionId === 'string' ? props.sessionId : ''
        const [state, setState] = React.useState(null)
        const [open, setOpen] = React.useState(false)
        const [busy, setBusy] = React.useState(false)
        const [error, setError] = React.useState('')
        const [loadError, setLoadError] = React.useState('')
        const alive = React.useRef(true)
        const pillRef = React.useRef(null)
        const loadSeq = React.useRef(0)
        const busyRef = React.useRef(false)
        const sessionRef = React.useRef(sessionId)
        sessionRef.current = sessionId
        const panelIdRef = React.useRef('')
        if (!panelIdRef.current) panelIdRef.current = `pva-panel-${Math.random().toString(36).slice(2)}`
        const panelId = panelIdRef.current

        React.useEffect(() => () => { alive.current = false }, [])

        const loadState = React.useCallback(async () => {
          const seq = ++loadSeq.current
          try {
            const query = sessionId ? `?sessionId=${encodeURIComponent(sessionId)}` : ''
            const response = await fetch(`${API}/state${query}`, { headers: { accept: 'application/json' } })
            if (!response.ok) throw new Error(`HTTP ${response.status}`)
            const payload = await response.json()
            if (!payload?.ok || !payload.value) throw new Error(payload?.error?.message || 'invalid state response')
            if (alive.current && seq === loadSeq.current) {
              setState(payload.value)
              setLoadError('')
            }
          } catch (failure) {
            // Keep the last good view if one exists; the initial-load error is actionable in the panel.
            if (alive.current && seq === loadSeq.current) {
              setLoadError(failure instanceof Error ? failure.message : String(failure))
            }
          }
        }, [sessionId])

        React.useEffect(() => {
          alive.current = true
          void loadState()
          const timer = setInterval(() => { void loadState() }, 6000)
          const onFocus = () => { void loadState() }
          const onVisibility = () => {
            if (document.visibilityState === 'visible') void loadState()
          }
          window.addEventListener('focus', onFocus)
          document.addEventListener('visibilitychange', onVisibility)
          return () => {
            alive.current = false
            clearInterval(timer)
            window.removeEventListener('focus', onFocus)
            document.removeEventListener('visibilitychange', onVisibility)
          }
        }, [loadState])

        const update = React.useCallback(async (patch) => {
          if (busyRef.current) return
          busyRef.current = true
          setBusy(true)
          setError('')
          try {
            const response = await fetch(`${API}/config`, {
              method: 'POST',
              headers: { 'content-type': 'application/json', accept: 'application/json' },
              body: JSON.stringify({ ...patch, sessionId }),
            })
            let payload
            try { payload = await response.json() } catch { payload = null }
            if (!response.ok || !payload?.ok) {
              throw new Error(payload?.error?.message || `HTTP ${response.status}`)
            }
            if (alive.current && sessionRef.current === sessionId) {
              loadSeq.current += 1
              if (payload.value) {
                setState(payload.value)
                setLoadError('')
              } else {
                await loadState()
              }
            }
          } catch (failure) {
            if (alive.current) setError(failure instanceof Error ? failure.message : String(failure))
          } finally {
            busyRef.current = false
            if (alive.current) setBusy(false)
          }
        }, [loadState, sessionId])

        React.useEffect(() => {
          if (!open) return undefined
          const onKeyDown = (event) => {
            if (event.key === 'Escape' && !event.defaultPrevented) {
              event.preventDefault()
              event.stopPropagation()
              setOpen(false)
              pillRef.current?.focus()
            }
          }
          window.addEventListener('keydown', onKeyDown, true)
          return () => window.removeEventListener('keydown', onKeyDown, true)
        }, [open])

        const closePanel = (returnFocus = true) => {
          setOpen(false)
          if (returnFocus) pillRef.current?.focus()
        }

        const enabled = state ? state.enabled !== false : false
        const mode = state?.mode === 'agent' ? 'agent' : 'self'
        const watermark = state ? state.watermark !== false : true
        const used = state?.sessionCount ?? null
        const total = state?.total ?? 0
        const max = state?.maxPerSession ?? 6
        const atCap = used !== null && used >= max
        const unsealed = state !== null && state.watermark === false
        const pending = state?.agentPending === true
        const status = state === null
          ? (loadError ? t('status.unavailable') : '…')
          : !enabled
            ? t('off')
            : t(mode === 'agent' ? 'mode.agent' : 'mode.self')
        const countLabel = used !== null && used > 0
          ? replaceTokens(t('count'), { n: used, max })
          : ''
        const history = Array.isArray(state?.history) ? state.history : []
        const fallback = state?.lastAgentFailure
        const fallbackText = fallback
          ? replaceTokens(
            t(state.fallbackToSelf === false ? 'panel.agentFallbackHard' : 'panel.agentFallback'),
            { error: fallback.message ?? '' },
          )
          : ''
        const pillBits = [
          t('name'),
          status,
          countLabel,
          unsealed ? t('pill.unsealed') : '',
          atCap ? t('pill.atCap') : '',
        ].filter(Boolean).join(' · ')
        const pillLabel = `${open ? t('closePill') : t('open')}: ${pillBits}`

        return h(React.Fragment, null,
          h('style', { key: 'pva-style' }, CSS),
          h('div', { className: 'pva-dock' },
            h('button', {
              ref: pillRef,
              type: 'button',
              className: 'pva-pill',
              'data-open': open ? 'true' : 'false',
              'data-unsealed': unsealed ? 'true' : 'false',
              'data-at-cap': atCap ? 'true' : 'false',
              'aria-expanded': open,
              'aria-controls': panelId,
              'aria-label': pillLabel,
              title: open ? t('closePill') : t('open'),
              onClick: () => {
                if (open) {
                  closePanel(false)
                } else {
                  setOpen(true)
                  void loadState()
                }
              },
            },
              h('span', { className: 'pva-seal', 'aria-hidden': true }, '◈'),
              h('span', { className: 'pva-dot', 'data-on': enabled ? 'true' : 'false', 'aria-hidden': true }),
              h('span', { className: 'pva-name' }, t('name')),
              h('span', { className: 'pva-sep', 'aria-hidden': true }, '·'),
              h('span', { className: 'pva-mode' }, status),
              countLabel ? h('span', { className: 'pva-count' }, `· ${countLabel}`) : null,
              unsealed ? h('span', { className: 'pva-unsealed' }, `· ${t('pill.unsealed')}`) : null,
              atCap ? h('span', { className: 'pva-cap' }, `· ${t('pill.atCap')}`) : null,
              h('span', { className: 'pva-chev', 'aria-hidden': true }, open ? '▴' : '▾'),
            ),
            open ? h('div', {
              id: panelId,
              className: 'pva-panel',
              role: 'region',
              'aria-label': t('panel.title'),
              'aria-busy': busy || (state === null && !loadError),
            },
              h('div', { className: 'pva-head' },
                h('span', { className: 'pva-title' }, t('panel.title')),
                h('button', { type: 'button', className: 'pva-close', 'aria-label': t('close'), title: t('close'), onClick: () => closePanel(true) }, '×'),
              ),
              busy ? h('p', { className: 'pva-status', role: 'status', 'aria-live': 'polite' }, t('panel.saving')) : null,
              error ? h('p', { className: 'pva-error', role: 'alert' }, replaceTokens(t('panel.error'), { error })) : null,
              loadError ? h('p', { className: 'pva-error', role: 'alert' }, replaceTokens(t('panel.loadError'), { error: loadError })) : null,
              h('p', { className: 'pva-desc' }, t('panel.desc')),
              state === null
                ? (loadError
                  ? h('div', { className: 'pva-empty-row' },
                    h('p', { className: 'pva-empty' }, t('panel.unavailable')),
                    h('button', {
                      type: 'button',
                      className: 'pva-retry',
                      onClick: () => { setLoadError(''); void loadState() },
                    }, t('panel.retry')),
                  )
                  : h('p', { className: 'pva-status', role: 'status', 'aria-live': 'polite' }, t('panel.loading')))
                : h(React.Fragment, null,
                  h('div', { className: 'pva-controls' },
                    h('div', { className: 'pva-control' },
                      h('span', { className: 'pva-label' }, t('panel.mode')),
                      h('div', { className: 'pva-seg', role: 'group', 'aria-label': t('panel.mode') },
                        h('button', {
                          type: 'button',
                          'aria-pressed': mode === 'self',
                          disabled: busy,
                          onClick: () => { if (mode !== 'self') void update({ mode: 'self' }) },
                        }, t('mode.self')),
                        h('button', {
                          type: 'button',
                          'aria-pressed': mode === 'agent',
                          disabled: busy,
                          onClick: () => { if (mode !== 'agent') void update({ mode: 'agent' }) },
                        }, t('mode.agent')),
                      ),
                    ),
                    h('p', { className: 'pva-hint' }, t('panel.modeHint')),
                    h('div', { className: 'pva-control' },
                      h('span', { className: 'pva-label' }, t('panel.enabled')),
                      h('button', {
                        type: 'button', role: 'switch', 'aria-checked': enabled,
                        'aria-label': t('panel.enabled'), className: 'pva-switch', disabled: busy,
                        onClick: () => { void update({ enabled: !enabled }) },
                      },
                        h('span', { className: 'pva-track', 'data-on': enabled ? 'true' : 'false', 'aria-hidden': true },
                          h('span', { className: 'pva-knob' }),
                        ),
                        h('span', null, enabled ? t('on') : t('offShort')),
                      ),
                    ),
                    h('div', { className: 'pva-control' },
                      h('span', { className: 'pva-label' }, t('panel.watermark')),
                      h('button', {
                        type: 'button', role: 'switch', 'aria-checked': watermark,
                        'aria-label': t('panel.watermark'), className: 'pva-switch', disabled: busy,
                        onClick: () => { void update({ watermark: !watermark }) },
                      },
                        h('span', { className: 'pva-track', 'data-on': watermark ? 'true' : 'false', 'aria-hidden': true },
                          h('span', { className: 'pva-knob' }),
                        ),
                        h('span', null, watermark ? t('on') : t('offShort')),
                      ),
                    ),
                    h('p', { className: 'pva-hint' }, t('panel.watermarkHint')),
                    pending ? h('p', { className: 'pva-status', role: 'status', 'aria-live': 'polite' }, t('panel.pending')) : null,
                    unsealed ? h('p', { className: 'pva-warning' }, t('panel.unsealedWarning')) : null,
                    fallbackText ? h('p', { className: 'pva-warning' }, fallbackText) : null,
                    atCap && enabled ? h('p', { className: 'pva-warning' }, t('panel.atCap')) : null,
                  ),
                  h('div', { className: 'pva-divider' }),
                  h('div', { className: 'pva-counters' },
                    h('span', { 'aria-live': 'polite' },
                      replaceTokens(t('panel.counter'), { n: used ?? 0, max }),
                      h('span', { className: 'pva-sr' }, '.'),
                    ),
                    h('span', null, replaceTokens(t('panel.total'), { n: total })),
                  ),
                  h('div', { className: 'pva-history-title' }, t('panel.history')),
                  history.length === 0
                    ? h('p', { className: 'pva-empty' }, t('panel.empty'))
                    : h('ul', { className: 'pva-list' },
                      history.map((item) => h('li', { key: item.id, className: 'pva-item' },
                        h('span', { className: 'pva-item-code' }, item.archiveId),
                        h('span', { className: 'pva-item-text', title: `${item.tool} · ${item.target}` },
                          replaceTokens(t('history.item'), { tool: item.tool, target: item.target }),
                        ),
                        h('span', { className: 'pva-item-writer' }, t(item.fallbackFrom === 'agent'
                          ? 'history.fallback'
                          : item.writer === 'agent' ? 'history.agent' : 'history.self')),
                      )),
                  ),
                  h('p', { className: 'pva-note' }, t('panel.note')),
                ),
            ) : null,
          ),
        )
      }
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        const t = ctx.locale.bind(NS)
        const Dock = makeDock(t)
        ctx.effect(function* () {
          yield ctx.locale.register(NS, DICTS)
          yield ctx.slots.inject('conversation.composer.dock', () => ctx.slots.register({
            name: 'conversation.composer.dock',
            id: 'paraverse-archive',
            order: 20,
            label: () => t('name'),
          }, Dock))
          yield () => {
            // The style element is rendered by the component and unmounts with it.
          }
        }, 'paraverse-archive client lifecycle')
      },
    }
  },
})
