/**
 * 粘贴解析面的行为面：四类失败、多条目取舍、往返与耗时——与 `contracts.spec.ts` 的纯类型面分工。
 *
 * @module dsh-open-design-mcp/tests/shared/paste
 */
import { describe, expect, it } from 'vitest'
import { formatPastedConfig, parsePastedConfig } from '../../src/shared/paste.ts'
import type { ParsedServer } from '../../src/shared/server.ts'

const SERVER: ParsedServer = {
  name: 'open-design',
  command: '/Applications/Open Design.app/Contents/MacOS/Open Design',
  args: ['/Applications/Open Design.app/Contents/Resources/app/prebundled/daemon/daemon-cli.mjs', 'mcp'],
  env: {
    OD_DATA_DIR: '/Users/someone/Library/Application Support/Open Design',
    OD_SIDECAR_CLIENT_ENDPOINT:
      '/var/folders/8k/1q2w3e4r5t6y7u8i9o0p1a2s3d4f5g/T/od-sidecar-501/7f3a1c9e5b2d4f608a1c3e5b7d9f0a1c.sock',
    ELECTRON_RUN_AS_NODE: '1',
    PATH: '/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin:/Library/Apple/usr/bin:/Users/someone/.local/bin',
    HOME: '/Users/someone',
    TMPDIR: '/var/folders/8k/1q2w3e4r5t6y7u8i9o0p1a2s3d4f5g/T/',
    USER: 'someone',
    SHELL: '/bin/zsh',
  },
  cwd: '/Users/someone/Library/Application Support/Open Design',
  scriptPath: '/Applications/Open Design.app/Contents/Resources/app/prebundled/daemon/daemon-cli.mjs',
  dataDir: '/Users/someone/Library/Application Support/Open Design',
}

function textOf(servers: unknown): string {
  return JSON.stringify({ servers })
}

const ENTRY = {
  type: 'stdio',
  command: SERVER.command,
  args: SERVER.args,
  env: SERVER.env,
}

describe('parsePastedConfig 合法输入（需求 1.1）', () => {
  it('取出条目五键，并派生 scriptPath 与 dataDir', () => {
    const result = parsePastedConfig(textOf({ 'open-design': { ...ENTRY, cwd: SERVER.cwd } }))
    expect(result.ok).toBe(true)
    if (!result.ok) throw new Error(`应解析成功，实得：${JSON.stringify(result.failure)}`)

    expect(result.server).toEqual({
      name: 'open-design',
      command: SERVER.command,
      args: SERVER.args,
      env: SERVER.env,
      cwd: SERVER.cwd,
      scriptPath: SERVER.scriptPath,
      dataDir: SERVER.dataDir,
    })
    expect(result.ignored).toEqual([])
  })

  it('type 缺省时按 stdio 接受；cwd 缺省时不出现在结果里', () => {
    const result = parsePastedConfig(textOf({ 'open-design': { command: 'od', args: ['mcp'], env: {} } }))
    expect(result.ok).toBe(true)
    if (!result.ok) throw new Error('应解析成功')

    expect(result.server.cwd).toBeUndefined()
    expect(result.server.scriptPath).toBe('mcp')
    expect(result.server.dataDir).toBeUndefined()
  })
})

describe('parsePastedConfig 四类失败（需求 1.2）', () => {
  it('invalid-json：文本不是合法 JSON，detail 带解析器原文', () => {
    const result = parsePastedConfig('{ "servers": ')
    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('应解析失败')
    expect(result.failure.kind).toBe('invalid-json')
    if (result.failure.kind !== 'invalid-json') throw new Error('类别不符')
    expect(result.failure.detail.length).toBeGreaterThan(0)
  })

  it('missing-servers：顶层没有 servers 对象', () => {
    for (const text of ['{}', '[]', '42', '"servers"', JSON.stringify({ servers: [] })]) {
      const result = parsePastedConfig(text)
      expect(result.ok).toBe(false)
      if (result.ok) throw new Error(`应报 missing-servers：${text}`)
      expect(result.failure.kind).toBe('missing-servers')
    }
  })

  it('missing-entry：servers 下没有本插件条目，expected 恒为 open-design', () => {
    const result = parsePastedConfig(textOf({ 'other-server': { command: 'x' } }))
    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('应报 missing-entry')
    expect(result.failure).toEqual({ kind: 'missing-entry', expected: 'open-design' })
  })

  it('invalid-field：type 非 stdio', () => {
    const result = parsePastedConfig(textOf({ 'open-design': { ...ENTRY, type: 'sse' } }))
    expect(result.ok).toBe(false)
    if (result.ok) throw new Error('应报 invalid-field')
    expect(result.failure.kind).toBe('invalid-field')
    if (result.failure.kind !== 'invalid-field') throw new Error('类别不符')
    expect(result.failure.field).toBe('servers.open-design.type')
    expect(result.failure.expected).toBe('stdio')
    expect(result.failure.actual).toBe('string')
  })

  it('invalid-field：command 缺失或空串', () => {
    for (const command of [undefined, '', 42]) {
      const result = parsePastedConfig(textOf({ 'open-design': { ...ENTRY, command } }))
      expect(result.ok).toBe(false)
      if (result.ok) throw new Error(`应报 invalid-field：${String(command)}`)
      expect(result.failure.kind).toBe('invalid-field')
      if (result.failure.kind !== 'invalid-field') throw new Error('类别不符')
      expect(result.failure.field).toBe('servers.open-design.command')
    }
  })

  it('invalid-field：args 不是字符串数组', () => {
    for (const args of [undefined, 'mcp', [1, 2], ['mcp', null]]) {
      const result = parsePastedConfig(textOf({ 'open-design': { ...ENTRY, args } }))
      expect(result.ok).toBe(false)
      if (result.ok) throw new Error(`应报 invalid-field：${JSON.stringify(args)}`)
      expect(result.failure.kind).toBe('invalid-field')
      if (result.failure.kind !== 'invalid-field') throw new Error('类别不符')
      expect(result.failure.field).toBe('servers.open-design.args')
    }
  })

  it('invalid-field：env 不是字符串映射；cwd 不是字符串', () => {
    const env = parsePastedConfig(textOf({ 'open-design': { ...ENTRY, env: { A: 1 } } }))
    expect(env.ok).toBe(false)
    if (env.ok) throw new Error('应报 invalid-field')
    expect(env.failure.kind === 'invalid-field' && env.failure.field).toBe('servers.open-design.env')

    const cwd = parsePastedConfig(textOf({ 'open-design': { ...ENTRY, cwd: 7 } }))
    expect(cwd.ok).toBe(false)
    if (cwd.ok) throw new Error('应报 invalid-field')
    expect(cwd.failure.kind === 'invalid-field' && cwd.failure.field).toBe('servers.open-design.cwd')

    const entry = parsePastedConfig(textOf({ 'open-design': 'od' }))
    expect(entry.ok).toBe(false)
    if (entry.ok) throw new Error('应报 invalid-field')
    expect(entry.failure.kind === 'invalid-field' && entry.failure.field).toBe('servers.open-design')
  })
})

describe('parsePastedConfig 多条目（需求 1.3）', () => {
  it('只取 open-design，其余键列入 ignored', () => {
    const result = parsePastedConfig(
      textOf({
        'other-server': { command: 'other', args: [], env: {} },
        'open-design': ENTRY,
        another: { command: 'x' },
      }),
    )
    expect(result.ok).toBe(true)
    if (!result.ok) throw new Error('应解析成功')
    expect(result.server.name).toBe('open-design')
    expect(result.server.command).toBe(SERVER.command)
    expect(result.ignored).toEqual(['other-server', 'another'])
  })
})

describe('parsePastedConfig 不抛异常（需求 1.2 后置条件）', () => {
  it('畸形输入一律返回结果对象', () => {
    const inputs = ['', '   ', 'null', '{', '[[[', JSON.stringify({ servers: null }), '0', 'true', '{"servers":1}']
    for (const text of inputs) {
      const result = parsePastedConfig(text)
      expect(typeof result.ok).toBe('boolean')
      expect(result.ok ? result.server : result.failure).toBeTruthy()
    }
  })
})

describe('formatPastedConfig 往返（需求 1.1 的写回面）', () => {
  it('只写五键：派生字段不回写，回读五键等于原条目', () => {
    const text = formatPastedConfig(SERVER)
    expect(text).not.toContain('"scriptPath"')
    expect(text).not.toContain('"dataDir"')

    const back = parsePastedConfig(text)
    expect(back.ok).toBe(true)
    if (!back.ok) throw new Error('写回的文本应能重新解析')

    expect(back.server.name).toBe(SERVER.name)
    expect(back.server.command).toBe(SERVER.command)
    expect(back.server.args).toEqual(SERVER.args)
    expect(back.server.env).toEqual(SERVER.env)
    expect(back.server.cwd).toBe(SERVER.cwd)
  })

  it('cwd 缺省时写回文本里没有 cwd，回读仍相等', () => {
    const { cwd: _omit, scriptPath: _s, dataDir: _d, ...bare } = SERVER
    const text = formatPastedConfig(bare)
    expect(text).not.toContain('"cwd"')

    const back = parsePastedConfig(text)
    expect(back.ok).toBe(true)
    if (!back.ok) throw new Error('写回的文本应能重新解析')
    expect(back.server).toEqual({ ...bare, scriptPath: SERVER.scriptPath, dataDir: SERVER.dataDir })
    expect(back.server.cwd).toBeUndefined()
  })
})

describe('parsePastedConfig 耗时（design 性能判据：900 字符 < 5 ms）', () => {
  it('一份约 900 字符的粘贴文本解析耗时可忽略', () => {
    const text = formatPastedConfig(SERVER)
    expect(text.length).toBeGreaterThan(850)
    expect(text.length).toBeLessThan(1000)

    parsePastedConfig(text) // 预热一次，量的是稳态开销

    const startedAt = performance.now()
    const result = parsePastedConfig(text)
    const elapsedMs = performance.now() - startedAt

    expect(result.ok).toBe(true)
    expect(elapsedMs).toBeLessThan(5)
  })
})
