/**
 * 自动探测的端点推断：文件系统一律经注入走，本文件不碰真实磁盘（桩按「路径 → 结论」查表）；stamp 复算分实测组（逐字等于上游记录值，作正确性证据）与自算组（只作同输入同输出的性质断言），两组不得混用。
 *
 * @module dsh-open-design-mcp/tests/host/behaviors/autodetect
 */
import { describe, expect, it } from 'vitest'
import { candidatePaths, detectServer, sidecarDigest, sidecarStampKey } from '../../../src/host/behaviors/autodetect.ts'
import type { DetectInput, StatKind } from '../../../src/host/behaviors/autodetect.ts'

const HOME = '/Users/tester'
const DATA_ROOT = `${HOME}/Library/Application Support/Open Design`
const CHANNELS = `${DATA_ROOT}/launcher/channels`
const STABLE_NAMESPACES = `${CHANNELS}/stable/namespaces`
const INSTALL = `${STABLE_NAMESPACES}/release-stable/install.json`
const INSTALL_JSON = {
  channel: 'stable',
  launchPath: '/Applications/Open Design.app',
  namespace: 'release-stable',
  schemaVersion: 1,
  updatedAt: '2026-11-16T09:01:37.752Z',
}
const TMP_ENTRY = '/var/folders/xx/yyyy/T/'
const TMP_FALLBACK = '/tmp'
const UID = '501'
const SOCK_ENTRY = `${TMP_ENTRY}od-sidecar-${UID}/2c8aed90933f3fe8a7d97ce765ace5d3.sock`
const SOCK_FALLBACK = `${TMP_FALLBACK}/od-sidecar-${UID}/2c8aed90933f3fe8a7d97ce765ace5d3.sock`
const SCRIPT_PATH = '/Applications/Open Design.app/Contents/Resources/app/prebundled/daemon/daemon-cli.mjs'

const INSTALLS = { [INSTALL]: INSTALL_JSON } as Record<string, unknown>
const DIRS = {
  [CHANNELS]: ['stable'],
  [STABLE_NAMESPACES]: ['release-stable'],
} as Record<string, string[]>

interface Harness {
  input: DetectInput
  statCalls: string[]
  readJsonCalls: string[]
}

function harness(overrides: {
  installs?: Record<string, unknown>
  dirs?: Record<string, string[]>
  stats?: Record<string, StatKind>
  tmpDirs?: string[]
  uid?: string
  homeDir?: string
}): Harness {
  const installs = overrides.installs ?? INSTALLS
  const dirs = overrides.dirs ?? DIRS
  const stats = overrides.stats ?? {}
  const statCalls: string[] = []
  const readJsonCalls: string[] = []

  const input: DetectInput = {
    homeDir: overrides.homeDir ?? HOME,
    tmpDirs: overrides.tmpDirs ?? [TMP_ENTRY, TMP_FALLBACK],
    uid: overrides.uid ?? UID,
    readJson: async (path) => {
      readJsonCalls.push(path)
      if (!(path in installs))
        throw Object.assign(new Error(`ENOENT: no such file, open '${path}'`), { code: 'ENOENT' })
      const value = installs[path]
      if (value instanceof Error) throw value
      return value
    },
    readDir: async (path) => {
      if (!(path in dirs))
        throw Object.assign(new Error(`ENOENT: no such file or directory, scandir '${path}'`), { code: 'ENOENT' })
      return dirs[path] as string[]
    },
    statKind: async (path) => {
      statCalls.push(path)
      return stats[path] ?? 'missing'
    },
  }

  return { input, statCalls, readJsonCalls }
}

describe('① 命中（需求 2.1：回填命令、脚本路径、数据目录与端点）', () => {
  it('第一候选为 socket 时给出五键条目 + 派生字段 + 端点', async () => {
    const h = harness({ stats: { [SOCK_ENTRY]: 'socket' } })
    const out = await detectServer(h.input)

    if (!out.ok) throw new Error(`应为命中，实际失败：${JSON.stringify(out.failure)}`)
    expect(out.endpoint).toBe(SOCK_ENTRY)
    // 逐键等于上游记录的五键模板与三处拼装规则；`toEqual` 同时断言没有多出来的键。
    expect(out.server).toEqual({
      name: 'open-design',
      command: '/Applications/Open Design.app/Contents/MacOS/Open Design',
      args: [SCRIPT_PATH, 'mcp'],
      env: {
        OD_DATA_DIR: `${DATA_ROOT}/namespaces/release-stable/data`,
        OD_SIDECAR_CLIENT_ENDPOINT: SOCK_ENTRY,
        ELECTRON_RUN_AS_NODE: '1',
      },
      scriptPath: SCRIPT_PATH,
      dataDir: `${DATA_ROOT}/namespaces/release-stable/data`,
    })
  })

  it('派生字段等于其来源键（scriptPath = args[0]、dataDir = env.OD_DATA_DIR）', async () => {
    const out = await detectServer(harness({ stats: { [SOCK_ENTRY]: 'socket' } }).input)
    if (!out.ok) throw new Error('应为命中')

    expect(out.server.scriptPath).toBe(out.server.args[0])
    expect(out.server.dataDir).toBe(out.server.env.OD_DATA_DIR)
    expect(out.server.args).toEqual([SCRIPT_PATH, 'mcp'])
    expect(out.server.env.ELECTRON_RUN_AS_NODE).toBe('1')
  })

  it('notes 记下采用的安装信息与采用的候选，并列出未采用的另一侧路径', async () => {
    const out = await detectServer(harness({ stats: { [SOCK_ENTRY]: 'socket' } }).input)
    if (!out.ok) throw new Error('应为命中')

    expect(out.notes[0]).toBe(`install: ${INSTALL}`)
    expect(out.notes).toContain(`adopted: ${SOCK_ENTRY}`)
    expect(out.notes).toContain(`missing: ${SOCK_FALLBACK}`)
  })

  it('两处候选都探过（需求 2.3），且 $TMPDIR 的尾斜杠被归一', async () => {
    const h = harness({ stats: { [SOCK_ENTRY]: 'socket' } })
    const out = await detectServer(h.input)
    if (!out.ok) throw new Error('应为命中')

    expect(h.statCalls).toEqual([SOCK_ENTRY, SOCK_FALLBACK])
    expect(out.endpoint).toBe(`${TMP_ENTRY}od-sidecar-501/2c8aed90933f3fe8a7d97ce765ace5d3.sock`)
  })

  it('命中端点的文件名逐字等于 api-findings 第五项实测的 daemon digest', async () => {
    const out = await detectServer(harness({ stats: { [SOCK_ENTRY]: 'socket' } }).input)
    if (!out.ok) throw new Error('应为命中')

    expect(out.endpoint.split('/').pop()).toBe('2c8aed90933f3fe8a7d97ce765ace5d3.sock')
  })
})

describe('② 非 socket（需求 2.2：存在但不是套接字则不采用）', () => {
  it('候选是普通文件时给出 endpoint-not-socket 并列出两处已尝试路径', async () => {
    const out = await detectServer(harness({ stats: { [SOCK_ENTRY]: 'file', [SOCK_FALLBACK]: 'file' } }).input)

    expect(out.ok).toBe(false)
    if (out.ok) return
    expect(out.failure.kind).toBe('endpoint-not-socket')
    if (out.failure.kind !== 'endpoint-not-socket') return
    expect(out.failure.candidates).toEqual([SOCK_ENTRY, SOCK_FALLBACK])
  })

  it('一侧是文件、另一侧缺失时仍判 endpoint-not-socket（「在但不是 socket」比「不存在」更具体）', async () => {
    const h = harness({ stats: { [SOCK_FALLBACK]: 'file' } })
    const out = await detectServer(h.input)

    expect(out.ok).toBe(false)
    if (out.ok) return
    expect(out.failure.kind).toBe('endpoint-not-socket')
    expect(h.statCalls).toEqual([SOCK_ENTRY, SOCK_FALLBACK])
  })
})

describe('③ 缺目录（需求 2.2 的另一半：推导出的端点不存在）', () => {
  it('两处候选都不存在时给出 endpoint-missing，并把已尝试路径全列出来', async () => {
    const h = harness({ stats: {} })
    const out = await detectServer(h.input)

    expect(out.ok).toBe(false)
    if (out.ok) return
    expect(out.failure).toEqual({ kind: 'endpoint-missing', candidates: [SOCK_ENTRY, SOCK_FALLBACK] })
    expect(h.statCalls).toEqual([SOCK_ENTRY, SOCK_FALLBACK])
  })
})

describe('④ 安装信息缺失（需求 2.4：no-install）', () => {
  it('channels 目录本身不存在时判 no-install，detail 里给出查找位置', async () => {
    const out = await detectServer(harness({ dirs: {} }).input)

    expect(out.ok).toBe(false)
    if (out.ok) return
    expect(out.failure.kind).toBe('no-install')
    if (out.failure.kind !== 'no-install') return
    expect(out.failure.detail).toContain(CHANNELS)
  })

  it('channels 有、但它下面没有任何 install.json 时同样判 no-install', async () => {
    const out = await detectServer(
      harness({ dirs: { [CHANNELS]: ['stable'], [STABLE_NAMESPACES]: ['release-other'] } }).input,
    )

    expect(out.ok).toBe(false)
    if (out.ok) return
    expect(out.failure.kind).toBe('no-install')
  })

  it('读安装信息失败时不探端点（需求 2.4：可回退手工粘贴，不做无意义的 stat）', async () => {
    const h = harness({ dirs: {} })
    await detectServer(h.input)

    expect(h.statCalls).toEqual([])
  })
})

describe('⑤ 安装信息非法（需求 2.4：unreadable-install）', () => {
  it('JSON 坏掉时判 unreadable-install，detail 带路径与解析器原文', async () => {
    const broken = new SyntaxError('Unexpected token } in JSON at position 42')
    const out = await detectServer(harness({ installs: { [INSTALL]: broken } }).input)

    expect(out.ok).toBe(false)
    if (out.ok) return
    expect(out.failure.kind).toBe('unreadable-install')
    if (out.failure.kind !== 'unreadable-install') return
    expect(out.failure.detail).toContain(INSTALL)
    expect(out.failure.detail).toContain('Unexpected token')
  })

  it('缺字段（没有 namespace）时判 unreadable-install，detail 指名缺的那个字段', async () => {
    const partial = { channel: 'stable', launchPath: '/Applications/Open Design.app' }
    const out = await detectServer(harness({ installs: { [INSTALL]: partial } }).input)

    expect(out.ok).toBe(false)
    if (out.ok) return
    expect(out.failure.kind).toBe('unreadable-install')
    if (out.failure.kind !== 'unreadable-install') return
    expect(out.failure.detail).toContain('namespace')
  })

  it('字段类型不对（launchPath 是数字）时同样判 unreadable-install', async () => {
    const wrong = { ...INSTALL_JSON, launchPath: 42 }
    const out = await detectServer(harness({ installs: { [INSTALL]: wrong } }).input)

    expect(out.ok).toBe(false)
    if (out.ok) return
    expect(out.failure.kind).toBe('unreadable-install')
    if (out.failure.kind !== 'unreadable-install') return
    expect(out.failure.detail).toContain('launchPath')
  })

  it('多个 channel 时按目录序取第一个可用条目，坏条目被跳过', async () => {
    const betaNamespaces = `${CHANNELS}/beta/namespaces`
    const betaInstall = `${betaNamespaces}/release-beta/install.json`
    const betaDigest = sidecarDigest(UID, {
      channel: 'beta',
      namespace: 'release-beta',
      source: 'packaged',
      mode: 'runtime',
      app: 'daemon',
    })
    const out = await detectServer(
      harness({
        dirs: {
          [CHANNELS]: ['stable', 'beta'],
          [STABLE_NAMESPACES]: ['release-stable'],
          [betaNamespaces]: ['release-beta'],
        },
        installs: {
          [INSTALL]: new SyntaxError('boom'),
          [betaInstall]: { ...INSTALL_JSON, channel: 'beta', namespace: 'release-beta' },
        },
        stats: {
          [`${TMP_ENTRY}od-sidecar-${UID}/${betaDigest}.sock`]: 'socket',
          [`${TMP_FALLBACK}/od-sidecar-${UID}/${betaDigest}.sock`]: 'socket',
        },
      }).input,
    )

    if (!out.ok) throw new Error(`应跳过坏条目改用 beta，实际失败：${JSON.stringify(out.failure)}`)
    expect(out.notes[0]).toBe(`install: ${betaInstall}`)
    expect(out.server.dataDir).toBe(`${DATA_ROOT}/namespaces/release-beta/data`)
  })
})

describe('⑥ 双目录都在（需求 2.3：取 $TMPDIR，并把未采用的 /tmp 路径列出来）', () => {
  it('两处都是 socket 时取 $TMPDIR 侧，/tmp 侧记进 notes', async () => {
    const h = harness({ stats: { [SOCK_ENTRY]: 'socket', [SOCK_FALLBACK]: 'socket' } })
    const out = await detectServer(h.input)

    if (!out.ok) throw new Error('应为命中')
    expect(out.endpoint).toBe(SOCK_ENTRY)
    expect(out.endpoint).not.toBe(SOCK_FALLBACK)
    expect(out.notes).toContain(`adopted: ${SOCK_ENTRY}`)
    expect(out.notes).toContain(`unused: ${SOCK_FALLBACK}`)
    expect(h.statCalls).toEqual([SOCK_ENTRY, SOCK_FALLBACK])
  })

  it('候选路径按 tmpDirs 顺序给出，归一后重复的只留一条（design.md:233 的 candidatePaths）', () => {
    const digest = 'x'.repeat(32)
    expect(candidatePaths('501', digest, [TMP_ENTRY, TMP_FALLBACK, '/tmp/'])).toEqual([
      `${TMP_ENTRY}od-sidecar-501/${digest}.sock`,
      `${TMP_FALLBACK}/od-sidecar-501/${digest}.sock`,
    ])
  })
})

describe('⑦ 仅 /tmp 一侧存在（需求 2.3：回退目录被实际采用）', () => {
  it('$TMPDIR 侧缺失时采用 /tmp 侧，并把缺失的一侧记进 notes', async () => {
    const out = await detectServer(harness({ stats: { [SOCK_FALLBACK]: 'socket' } }).input)

    if (!out.ok) throw new Error('应回退到 /tmp 并命中')
    expect(out.endpoint).toBe(SOCK_FALLBACK)
    expect(out.server.env.OD_SIDECAR_CLIENT_ENDPOINT).toBe(SOCK_FALLBACK)
    expect(out.notes).toContain(`adopted: ${SOCK_FALLBACK}`)
    expect(out.notes).toContain(`missing: ${SOCK_ENTRY}`)
  })
})

describe('stamp 复算 · 实测组（正确性证据：逐字等于 api-findings 第五项）', () => {
  const stamp = { channel: 'stable', namespace: 'release-stable', source: 'packaged', mode: 'runtime' } as const

  it('stamp 键逐行 key=value，顺序为 channel / namespace / source / mode / app', () => {
    expect(sidecarStampKey({ ...stamp, app: 'daemon' })).toBe(
      'channel=stable\nnamespace=release-stable\nsource=packaged\nmode=runtime\napp=daemon',
    )
  })

  it.each([
    ['daemon', '2c8aed90933f3fe8a7d97ce765ace5d3'],
    ['desktop', '304bfdb593b9b77370067ea7e71caf9e'],
    ['web', '00c6a953b276221b575e916a76f106b3'],
  ] as const)('实测向量 app=%s → %s', (app, expected) => {
    expect(sidecarDigest('501', { ...stamp, app })).toBe(expected)
  })
})

describe('stamp 复算 · 自算组（只作性质断言，不断言具体 digest）', () => {
  const stamp = { channel: 'nightly', namespace: 'release-nightly', source: 'packaged', mode: 'runtime' } as const

  it('同输入必同输出（两次调用逐字相同，且是 32 位小写十六进制）', () => {
    const first = sidecarDigest('501', { ...stamp, app: 'daemon' })
    const second = sidecarDigest('501', { ...stamp, app: 'daemon' })

    expect(second).toBe(first)
    expect(first).toMatch(/^[0-9a-f]{32}$/)
  })

  it('不同 app 的输出两两互异（daemon / desktop / web）', () => {
    const digests = ['daemon', 'desktop', 'web'].map((app) => sidecarDigest('501', { ...stamp, app: app as 'daemon' }))

    expect(new Set(digests).size).toBe(3)
  })

  it('uid 参与摘要（换 uid 即换端点名）', () => {
    expect(sidecarDigest('502', { ...stamp, app: 'daemon' })).not.toBe(
      sidecarDigest('501', { ...stamp, app: 'daemon' }),
    )
  })
})

describe('⑤ 安装信息顶层形态错法（unreadable-install 的降级口径）', () => {
  it('顶层是 null → unreadable-install，detail 指明实际形态是 null', async () => {
    const out = await detectServer(harness({ installs: { [INSTALL]: null } }).input)

    expect(out.ok).toBe(false)
    if (out.ok) return
    expect(out.failure.kind).toBe('unreadable-install')
    if (out.failure.kind !== 'unreadable-install') return
    expect(out.failure.detail).toContain('实际为 null')
  })
})
