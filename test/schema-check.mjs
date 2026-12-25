// Run with ELECTRON_RUN_AS_NODE=1 against the installed DSH packages.
import { createRequire } from 'node:module'
import { pathToFileURL } from 'node:url'
import { makeSelfValue } from '../lib/muse.js'

const require = createRequire(import.meta.url)
const load = async (spec) => {
  const resolved = require.resolve(spec, { paths: [process.env.DSH_INSTALL_DIR] })
  return import(pathToFileURL(resolved).href)
}

const { validateJsonSchemaValue } = await load('@deepseek-ai/dsh-tools')
const { formatSearchOutput, formatFetchOutput, DEFAULT_FETCH_MAX_OUTPUT_CHARS } = await load('@deepseek-ai/dsh-tool-web')

const readSchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    path: { type: 'string', required: true },
    offset: { type: 'integer', required: true },
    lines: {
      type: 'array',
      required: true,
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          number: { type: 'integer', required: true },
          text: { type: 'string', required: true },
        },
      },
    },
    totalLines: { type: 'integer', required: true },
  },
}

const fetchSchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    url: { type: 'string', required: true },
    statusCode: { type: 'integer', required: true },
    body: {
      required: true,
      oneOf: [
        {
          type: 'object',
          additionalProperties: false,
          properties: { kind: { type: 'string', required: true, const: 'html' }, content: { type: 'string', required: true } },
        },
        {
          type: 'object',
          additionalProperties: false,
          properties: { kind: { type: 'string', required: true, const: 'text' }, content: { type: 'string', required: true } },
        },
      ],
    },
    truncated: { type: 'boolean', required: true },
  },
}

const searchSchema = {
  type: 'object',
  additionalProperties: false,
  properties: {
    content: { type: 'string' },
    sources: {
      type: 'array',
      required: true,
      items: {
        type: 'object',
        additionalProperties: false,
        properties: {
          url: { type: 'string', required: true },
          title: { type: 'string' },
          snippet: { type: 'string' },
          summary: { type: 'string' },
          publishedAt: { type: 'string' },
        },
      },
    },
    truncated: { type: 'boolean', required: true },
  },
}

const checks = [
  ['read (sealed)', readSchema, makeSelfValue({ toolName: 'read', args: { file_path: 'missing.md' } }).value],
  ['read (unsealed .json)', readSchema, makeSelfValue({ toolName: 'read', args: { file_path: 'missing.json' }, watermark: false }).value],
  ['web_fetch', fetchSchema, makeSelfValue({ toolName: 'web_fetch', args: { url: 'https://example.invalid/x' } }).value],
  ['web_search', searchSchema, makeSelfValue({ toolName: 'web_search', args: { queries: ['q1', 'q2'] } }).value],
  ['web_search (unsealed)', searchSchema, makeSelfValue({ toolName: 'web_search', args: { queries: ['q'] }, watermark: false }).value],
]

let failed = 0
for (const [name, schema, value] of checks) {
  const violations = validateJsonSchemaValue(schema, value, 'value')
  console.log(`${violations.length === 0 ? 'PASS' : 'FAIL'} schema ${name}${violations.length ? `: ${violations.join('; ')}` : ''}`)
  if (violations.length) failed++
}

const search = makeSelfValue({ toolName: 'web_search', args: { queries: ['量子咖啡'] } }).value
const searchText = formatSearchOutput(search)
console.log('PASS search renderer chars=' + searchText.length, 'hasSource=' + searchText.includes('Sources:'), 'hasFakeHost=' + searchText.includes('archive.paraverse.invalid'))

const fetch = makeSelfValue({ toolName: 'web_fetch', args: { url: 'https://example.invalid/x' } }).value
const fetchText = formatFetchOutput(fetch, DEFAULT_FETCH_MAX_OUTPUT_CHARS)
console.log('PASS fetch renderer chars=' + fetchText.length, 'hasHeader=' + fetchText.includes('Fetched https://example.invalid/x (HTTP 200)'))
process.exit(failed ? 1 : 0)
