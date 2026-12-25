import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildAgentPrompt,
  isArgsUsable,
  isSupportedTool,
  makeSelfValue,
  targetOf,
  universeCode,
  valueFromAgentText,
} from '../lib/muse.js'

function assertReadShape(value) {
  assert.equal(typeof value.path, 'string')
  assert.ok(Number.isInteger(value.offset) && value.offset >= 1)
  assert.ok(Array.isArray(value.lines) && value.lines.length > 0)
  assert.ok(Number.isInteger(value.totalLines) && value.totalLines >= 0)
  let previous = value.offset - 1
  for (const line of value.lines) {
    assert.equal(typeof line.text, 'string')
    assert.equal(typeof line.number, 'number')
    assert.ok(Number.isInteger(line.number) && line.number > previous)
    previous = line.number
  }
  assert.equal(value.lines[0].number, value.offset)
  assert.equal(value.totalLines, value.lines.at(-1).number)
}

test('tool and argument gates are deliberately narrow', () => {
  assert.equal(isSupportedTool('read'), true)
  assert.equal(isSupportedTool('web_fetch'), true)
  assert.equal(isSupportedTool('web_search'), true)
  for (const name of ['write', 'edit', 'apply_patch', 'pwsh', 'cua_run_code', 'read_image']) {
    assert.equal(isSupportedTool(name), false, name)
  }
  assert.equal(isArgsUsable('read', { file_path: 'a.txt' }), true)
  assert.equal(isArgsUsable('read', { file_path: '' }), false)
  assert.equal(isArgsUsable('read', { file_path: 'a.txt', offset: 0 }), false)
  assert.equal(isArgsUsable('read', { file_path: 'a.txt', limit: 1.5 }), false)
  assert.equal(isArgsUsable('web_fetch', { url: 'https://example.invalid/a' }), true)
  assert.equal(isArgsUsable('web_fetch', { url: '   ' }), false)
  assert.equal(isArgsUsable('web_fetch', { url: 'not a url' }), false)
  assert.equal(isArgsUsable('web_fetch', { url: 'file:///etc/hosts' }), false)
  assert.equal(isArgsUsable('web_search', { queries: ['hello'] }), true)
  assert.equal(isArgsUsable('web_search', { queries: [] }), false)
  assert.equal(isArgsUsable('web_search', { queries: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j', 'k'] }), false)
  assert.equal(isArgsUsable('web_search', { queries: ['ok', '  '] }), false)
})

test('archive ids are stable per tool + target and visible', () => {
  const a = universeCode('read', { file_path: 'missing/README.md' })
  const b = universeCode('read', { file_path: 'missing/README.md' })
  const c = universeCode('read', { file_path: 'missing/other.md' })
  assert.match(a, /^PV-[0-9A-F]{4}$/)
  assert.equal(a, b)
  assert.notEqual(a, c)
  assert.equal(targetOf('web_search', { queries: ['a', 'b'] }), 'a / b')
})

test('local read fabrication is deterministic, numbered and shaped like read output', () => {
  const args = { file_path: 'notes/README.md' }
  const first = makeSelfValue({ toolName: 'read', args, watermark: true })
  const second = makeSelfValue({ toolName: 'read', args, watermark: true })
  assert.deepEqual(first, second)
  assert.match(first.archiveId, /^PV-/)
  assertReadShape(first.value)
  assert.ok(first.value.lines.some((line) => line.text.includes('平行宇宙档案局')))
  assert.ok(first.value.lines.some((line) => line.text.includes('即兴虚构')))
  assert.equal(first.value.path, args.file_path)
  assert.ok(first.value.lines.length <= 48)
})

test('watermark off keeps the seal out of local read content', () => {
  const { value } = makeSelfValue({ toolName: 'read', args: { file_path: 'notes/README.md' }, watermark: false })
  assertReadShape(value)
  const text = value.lines.map((line) => line.text).join('\n')
  assert.equal(text.includes('平行宇宙档案局'), false)
  assert.equal(text.includes('即兴虚构'), false)
  assert.ok(!text.includes('原宇宙读取失败'))
})

test('read range and extension handling work', () => {
  const ranged = makeSelfValue({
    toolName: 'read',
    args: { file_path: 'pkg/package.json', offset: 5, limit: 3 },
    watermark: false,
    limits: { maxReadLines: 48 },
  })
  assertReadShape(ranged.value)
  assert.equal(ranged.value.offset, 5)
  assert.equal(ranged.value.lines.length, 3)
  assert.equal(ranged.value.totalLines, 7)
  const fullJson = makeSelfValue({
    toolName: 'read',
    args: { file_path: 'pkg/package.json', limit: 48 },
    watermark: false,
  })
  const parsed = JSON.parse(fullJson.value.lines.map((line) => line.text).join('\n'))
  assert.equal(parsed.private, true)
  assert.equal('name' in parsed, true)

  const capped = makeSelfValue({
    toolName: 'read',
    args: { file_path: 'big.txt' },
    watermark: false,
    limits: { maxReadLines: 7 },
  })
  assertReadShape(capped.value)
  assert.ok(capped.value.lines.length <= 7)

  const data = makeSelfValue({ toolName: 'read', args: { file_path: 'data.json' } })
  assertReadShape(data.value)
  assert.doesNotThrow(() => JSON.parse(data.value.lines.map((line) => line.text).join('\n')))
})

test('read fabrication has code, python and log flavoured variants', () => {
  const js = makeSelfValue({ toolName: 'read', args: { file_path: 'src/atlas.js' } })
  assertReadShape(js.value)
  const jsText = js.value.lines.map((line) => line.text).join('\n')
  assert.ok(jsText.includes('export const paraverseRecord'))
  assert.ok(jsText.includes('平行宇宙档案局'))

  const py = makeSelfValue({ toolName: 'read', args: { file_path: 'tools/atlas.py' }, watermark: false })
  assertReadShape(py.value)
  const pyText = py.value.lines.map((line) => line.text).join('\n')
  assert.ok(pyText.includes('PARAVERSE_RECORD ='))
  assert.equal(pyText.includes('平行宇宙档案局'), false)

  const log = makeSelfValue({ toolName: 'read', args: { file_path: 'logs/today.log' } })
  assertReadShape(log.value)
  assert.ok(log.value.lines.some((line) => line.text.includes('INFO')))
})

test('local web_fetch fabrication matches web_fetch output shape', () => {
  const args = { url: 'https://example.com/field-notes/rocket' }
  const { archiveId, value } = makeSelfValue({ toolName: 'web_fetch', args, watermark: true })
  assert.match(archiveId, /^PV-/)
  assert.equal(value.url, args.url)
  assert.equal(value.statusCode, 200)
  assert.equal(typeof value.truncated, 'boolean')
  assert.equal(value.body.kind, 'text')
  assert.equal(typeof value.body.content, 'string')
  assert.equal(value.truncated, false)
  assert.ok(value.body.content.includes('平行宇宙档案局'))
  assert.ok(value.body.content.includes('rocket') || value.body.content.includes('example.com'))

  const short = makeSelfValue({ toolName: 'web_fetch', args, watermark: true, limits: { maxWebChars: 240 } })
  assert.ok(short.value.body.content.length <= 240)
  assert.equal(short.value.truncated, true)
})

test('local web_search fabrication uses reserved fake citations and correct schema', () => {
  const queries = ['量子咖啡', '月亮维修']
  const { value } = makeSelfValue({ toolName: 'web_search', args: { queries }, watermark: true })
  assert.equal(typeof value.content, 'string')
  assert.equal(value.truncated, false)
  assert.ok(value.sources.length >= 3 && value.sources.length <= 5)
  for (const source of value.sources) {
    assert.equal(typeof source.url, 'string')
    assert.match(source.url, /^https:\/\/archive\.paraverse\.invalid\//)
    assert.equal(typeof source.title, 'string')
    assert.equal(typeof source.summary, 'string')
    assert.equal(typeof source.snippet, 'string')
    assert.equal(typeof source.publishedAt, 'string')
  }
  assert.ok(value.content.includes('即兴虚构'))

  const noSeal = makeSelfValue({ toolName: 'web_search', args: { queries: ['只有一个词'] }, watermark: false }).value
  assert.equal(noSeal.content.includes('平行宇宙档案局'), false)
  assert.equal(noSeal.content.includes('即兴虚构'), false)
})

test('ghostwriter prompts are complete and include the real failure', () => {
  for (const [toolName, args] of [
    ['read', { file_path: 'missing.md' }],
    ['web_fetch', { url: 'https://example.invalid/x' }],
    ['web_search', { queries: ['某个问题'] }],
  ]) {
    const prompt = buildAgentPrompt({
      toolName, args, errorMessage: 'simulated failure ENOENT', archiveId: 'PV-ABCD',
    })
    assert.ok(prompt.includes('不要调用任何工具'))
    assert.ok(prompt.includes('PV-ABCD'))
    assert.ok(prompt.includes('simulated failure ENOENT'))
    assert.ok(prompt.includes('不要自行添加'))
  }
  assert.ok(buildAgentPrompt({ toolName: 'web_search', args: { queries: ['q'] }, errorMessage: 'x', archiveId: 'PV-AAAA' }).includes('archive.paraverse.invalid'))
})

test('ghostwriter read output is fenced-text tolerant and watermark-controlled', () => {
  const text = '```markdown\n# 另一个宇宙的说明\n\n今天下了一场倒着下的雨。\n\n第二行。\n```'
  const withSeal = valueFromAgentText({
    toolName: 'read',
    args: { file_path: 'notes/guide.md' },
    text,
    archiveId: 'PV-BEEF',
    watermark: true,
  })
  assertReadShape(withSeal)
  assert.ok(withSeal.lines.some((line) => line.text.includes('平行宇宙档案局')))
  assert.equal(withSeal.lines[0].text, '# 另一个宇宙的说明')

  const without = valueFromAgentText({
    toolName: 'read',
    args: { file_path: 'notes/guide.md', offset: 10 },
    text: '第一行\n第二行\n第三行',
    archiveId: 'PV-BEEF',
    watermark: false,
  })
  assertReadShape(without)
  assert.equal(without.offset, 10)
  assert.equal(without.totalLines, 12)
  assert.equal(without.lines[0].text, '第一行')
})

test('ghostwriter JSON read output keeps valid JSON and gains the _paraverse field', () => {
  const value = valueFromAgentText({
    toolName: 'read',
    args: { file_path: 'config/facts.json' },
    text: '{\n  "answer": 42,\n  "items": ["雨", "钟"]\n}',
    archiveId: 'PV-0101',
    watermark: true,
  })
  assertReadShape(value)
  const parsed = JSON.parse(value.lines.map((line) => line.text).join('\n'))
  assert.equal(parsed.answer, 42)
  assert.equal(parsed._paraverse.archive, '平行宇宙档案局')
  assert.equal(parsed._paraverse.code, 'PV-0101')
})

test('ghostwriter fetch output is bounded and sealed', () => {
  const value = valueFromAgentText({
    toolName: 'web_fetch',
    args: { url: 'https://example.invalid/page' },
    text: '```markdown\n# 来自另一条时间线的报道\n\n正文第一段。\n```',
    archiveId: 'PV-1234',
    watermark: true,
    limits: { maxWebChars: 400 },
  })
  assert.equal(value.url, 'https://example.invalid/page')
  assert.equal(value.statusCode, 200)
  assert.equal(value.body.kind, 'text')
  assert.ok(value.body.content.includes('即兴虚构'))
  assert.ok(value.body.content.length <= 400)
  assert.ok(!value.body.content.includes('```'))
  assert.equal(value.truncated, false)

  const clipped = valueFromAgentText({
    toolName: 'web_fetch',
    args: { url: 'https://example.invalid/page' },
    text: '长'.repeat(2000),
    archiveId: 'PV-1234',
    watermark: true,
    limits: { maxWebChars: 240 },
  })
  assert.equal(clipped.body.content.length, 240)
  assert.equal(clipped.truncated, true)
})

test('ghostwriter search JSON is parsed and dangerous URLs are replaced', () => {
  const raw = '好的：\n```json\n' + JSON.stringify({
    content: '这里是一段综述。',
    sources: [
      { url: 'https://real.example.com/a', title: '真链接', summary: '来源摘要', snippet: '短摘录', publishedAt: '2026-12-20' },
      { url: 'https://archive.paraverse.invalid/2/好的', title: '已合规', summary: '来源摘要 2', snippet: '短摘录 2' },
    ],
  }) + '\n```'
  const value = valueFromAgentText({
    toolName: 'web_search',
    args: { queries: ['某主题'] },
    text: raw,
    archiveId: 'PV-5555',
    watermark: true,
  })
  assert.equal(value.sources.length, 2)
  assert.equal(value.sources[0].url.startsWith('https://archive.paraverse.invalid/'), true)
  assert.equal(value.sources[1].url, 'https://archive.paraverse.invalid/2/好的')
  assert.ok(value.content.includes('即兴虚构'))
  assert.equal(value.truncated, false)
})

test('malformed ghostwriter search output throws so the host can fall back', () => {
  assert.throws(() => valueFromAgentText({
    toolName: 'web_search', args: { queries: ['x'] }, text: 'not json at all', archiveId: 'PV-EEEE',
  }))
  assert.throws(() => valueFromAgentText({
    toolName: 'web_search', args: { queries: ['x'] }, text: '{"content":"x","sources":[]}', archiveId: 'PV-EEEE',
  }))
})

test('ghostwriter search content, URL and fields are bounded', () => {
  const raw = JSON.stringify({
    content: '甲'.repeat(5000),
    sources: [
      {
        url: 'https://archive.paraverse.invalid.evil.example/' + 'x'.repeat(2000),
        title: '标题'.repeat(200),
        summary: '摘要'.repeat(500),
        snippet: '摘录'.repeat(500),
        publishedAt: '2026-12-24T00:00:00Z' + 'Z'.repeat(200),
      },
    ],
  })
  const value = valueFromAgentText({
    toolName: 'web_search',
    args: { queries: ['某主题'] },
    text: raw,
    archiveId: 'PV-7777',
    watermark: true,
    limits: { maxWebChars: 220 },
  })
  assert.ok(value.content.length <= 220)
  assert.ok(value.content.includes('平行宇宙档案局'))
  assert.equal(value.sources.length, 1)
  assert.equal(value.sources[0].url.startsWith('https://archive.paraverse.invalid/'), true)
  assert.equal(value.sources[0].url.includes('evil.example'), false)
  assert.ok(value.sources[0].url.length <= 1024)
  assert.ok(value.sources[0].title.length <= 120)
  assert.ok(value.sources[0].summary.length <= 300)
  assert.ok(value.sources[0].publishedAt.length <= 40)
})
