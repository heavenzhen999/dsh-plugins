/**
 * AMR 登录配置的只读解析：只取 `profiles.prod` 的 `apiUrl` / `controlKey`，任何不可用一律 `null` 且不抛错、全程不写盘。
 *
 * @module dsh-cost-panel/tests/host/behaviors/amr-config
 */
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { AMR_HOME_ENV, readAmrProfile, resolveAmrHome } from '../../../src/host/behaviors/amr-config.ts'

const SECRET = 'amr-ctl-SECRET-must-not-leak'

const DEFAULT_AMR_HOME = join(homedir(), '.amr')

const created: string[] = []

function tempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), 'amr-config-'))
  created.push(dir)
  return dir
}

function tempAmrHome(content?: string): string {
  const dir = tempDir()
  if (content !== undefined) writeFileSync(join(dir, 'config.json'), content)
  return dir
}

function tempAmrHomeWith(config: unknown): string {
  return tempAmrHome(JSON.stringify(config))
}

function readFrom(dir: string) {
  return readAmrProfile({ AMR_HOME: dir })
}

afterEach(() => {
  vi.unstubAllEnvs()
  for (const dir of created.splice(0)) rmSync(dir, { recursive: true, force: true })
})

describe('readAmrProfile · 正常解析', () => {
  it('只取 prod 档案的 apiUrl 与 controlKey，其余字段一律忽略', () => {
    expect(
      readFrom(
        tempAmrHomeWith({
          version: 3,
          telemetry: { enabled: true },
          profiles: {
            prod: {
              apiUrl: 'https://amr-api.open-design.ai',
              controlKey: ` ${SECRET} `,
              email: 'dev@example.com',
              orgId: 'org-1',
            },
          },
        }),
      ),
    ).toEqual({ apiUrl: 'https://amr-api.open-design.ai', controlKey: SECRET })
  })

  it('多档且含 prod 时取 prod，不取第一条', () => {
    expect(
      readFrom(
        tempAmrHomeWith({
          profiles: {
            staging: { apiUrl: 'https://staging.example.com', controlKey: 'staging-key' },
            prod: { apiUrl: 'https://prod.example.com', controlKey: 'prod-key' },
          },
        }),
      ),
    ).toEqual({ apiUrl: 'https://prod.example.com', controlKey: 'prod-key' })
  })

  it('apiUrl 去尾斜杠后返回（多斜杠一并去掉）', () => {
    expect(
      readFrom(tempAmrHomeWith({ profiles: { prod: { apiUrl: 'https://prod.example.com///', controlKey: 'k' } } })),
    ).toEqual({ apiUrl: 'https://prod.example.com', controlKey: 'k' })
  })

  it('apiUrl 只去尾斜杠：中间斜杠与路径段原样保留', () => {
    const withPath = 'https://prod.example.com/api/v1'
    expect(readFrom(tempAmrHomeWith({ profiles: { prod: { apiUrl: withPath, controlKey: 'k' } } }))).toEqual({
      apiUrl: withPath,
      controlKey: 'k',
    })
    expect(readFrom(tempAmrHomeWith({ profiles: { prod: { apiUrl: `${withPath}/`, controlKey: 'k' } } }))).toEqual({
      apiUrl: withPath,
      controlKey: 'k',
    })
  })

  it('controlKey 前后空白被 trim，内部空白保留', () => {
    expect(
      readFrom(
        tempAmrHomeWith({
          profiles: { prod: { apiUrl: 'https://prod.example.com', controlKey: '  key with space  ' } },
        }),
      ),
    ).toEqual({ apiUrl: 'https://prod.example.com', controlKey: 'key with space' })
  })
})

describe('readAmrProfile · 不可用归一为 null', () => {
  it('配置文件缺失', () => {
    expect(readFrom(tempAmrHome())).toBeNull()
  })

  it('内容非 JSON（且不把密钥明文带进错误路径）', () => {
    const dir = tempAmrHome(`{ "profiles": { "prod": { "controlKey": "${SECRET}" } `)
    expect(() => readFrom(dir)).not.toThrow()
    expect(readFrom(dir)).toBeNull()
  })

  it('文件为空', () => {
    expect(readFrom(tempAmrHome(''))).toBeNull()
  })

  it('缺少 profiles', () => {
    expect(readFrom(tempAmrHomeWith({ version: 3, profiles_missing: true }))).toBeNull()
  })

  it.each([
    ['profiles 为数组', []],
    ['profiles 为 null', null],
    ['profiles 为字符串', 'profiles'],
  ])('%s', (_label, profiles) => {
    expect(readFrom(tempAmrHomeWith({ profiles }))).toBeNull()
  })

  it('只有 dev 档案（无 prod）', () => {
    expect(
      readFrom(tempAmrHomeWith({ profiles: { dev: { apiUrl: 'https://dev.example.com', controlKey: 'dev-key' } } })),
    ).toBeNull()
  })

  it('多档但无 prod：不任选任何一条档案', () => {
    expect(
      readFrom(
        tempAmrHomeWith({
          profiles: {
            dev: { apiUrl: 'https://dev.example.com', controlKey: 'dev-key' },
            staging: { apiUrl: 'https://staging.example.com', controlKey: 'staging-key' },
            local: { apiUrl: 'http://127.0.0.1:8787', controlKey: 'local-key' },
          },
        }),
      ),
    ).toBeNull()
  })

  it.each([
    ['controlKey 非字符串', { apiUrl: 'https://prod.example.com', controlKey: 12345 }],
    ['controlKey 为空串', { apiUrl: 'https://prod.example.com', controlKey: '' }],
    ['controlKey 仅空格', { apiUrl: 'https://prod.example.com', controlKey: '   ' }],
    ['controlKey 仅制表与换行', { apiUrl: 'https://prod.example.com', controlKey: '\t\n  ' }],
    ['controlKey 缺字段', { apiUrl: 'https://prod.example.com' }],
    ['apiUrl 非字符串', { apiUrl: { href: 'https://prod.example.com' }, controlKey: 'k' }],
    ['apiUrl 为空白', { apiUrl: ' \t ', controlKey: 'k' }],
    ['apiUrl 仅斜杠', { apiUrl: '///', controlKey: 'k' }],
    ['apiUrl 缺字段', { controlKey: 'k' }],
    ['prod 为 null', null],
    ['prod 为字符串', 'not-an-object'],
    ['prod 为数组', []],
  ])('字段不可用：%s', (_label, prod) => {
    expect(readFrom(tempAmrHomeWith({ profiles: { prod } }))).toBeNull()
  })

  it('config.json 是目录（读取失败归一为 null）', () => {
    const dir = tempDir()
    mkdirSync(join(dir, 'config.json'))
    expect(readFrom(dir)).toBeNull()
  })
})

describe('resolveAmrHome · AMR_HOME 覆盖默认家目录', () => {
  it('AMR_HOME 非空时优先，不落到默认家目录', () => {
    const dir = tempAmrHome()
    expect(resolveAmrHome({ AMR_HOME: dir })).toBe(dir)
    expect(resolveAmrHome({ AMR_HOME: dir })).not.toBe(DEFAULT_AMR_HOME)
  })

  it('AMR_HOME 带尾斜杠时归一为同一目录', () => {
    const dir = tempAmrHome()
    expect(resolveAmrHome({ AMR_HOME: `${dir}/` })).toBe(dir)
  })

  it.each(['', '   ', '\t\n'])('AMR_HOME 为空白（%j）视为未设置，回落默认家目录', (value) => {
    expect(resolveAmrHome({ AMR_HOME: value })).toBe(DEFAULT_AMR_HOME)
  })

  it('env 未提供 AMR_HOME 时回落默认家目录', () => {
    expect(resolveAmrHome({})).toBe(DEFAULT_AMR_HOME)
  })

  it('env 参数缺省时读 process.env.AMR_HOME（stub 注入，不依赖宿主环境）', () => {
    const dir = tempAmrHome()
    vi.stubEnv(AMR_HOME_ENV, dir)
    expect(resolveAmrHome()).toBe(dir)
    expect(resolveAmrHome(undefined)).toBe(dir)

    vi.stubEnv(AMR_HOME_ENV, '   ')
    expect(resolveAmrHome()).toBe(DEFAULT_AMR_HOME)
  })

  it('相对路径被绝对化，~ 前缀展开为家目录', () => {
    expect(resolveAmrHome({ AMR_HOME: 'relative-amr' })).toBe(resolve('relative-amr'))
    expect(resolveAmrHome({ AMR_HOME: '~/nested' })).toBe(join(homedir(), 'nested'))
    expect(resolveAmrHome({ AMR_HOME: '~' })).toBe(homedir())
  })
})

describe('readAmrProfile · 读取落点', () => {
  it('读的是 AMR_HOME 指向目录的 config.json，缺文件时不回落默认家目录', () => {
    const dir = tempAmrHomeWith({ profiles: { prod: { apiUrl: 'https://prod.example.com', controlKey: 'k' } } })
    expect(readFrom(dir)).toEqual({ apiUrl: 'https://prod.example.com', controlKey: 'k' })
    expect(readFrom(tempAmrHome())).toBeNull()
  })
})

describe('readAmrProfile · 不缓存', () => {
  it('同一 env 两次调用之间改写 config.json，第二次读到新值', () => {
    const env = {
      AMR_HOME: tempAmrHomeWith({ profiles: { prod: { apiUrl: 'https://one.example.com', controlKey: 'k1' } } }),
    }
    expect(readAmrProfile(env)).toEqual({ apiUrl: 'https://one.example.com', controlKey: 'k1' })

    writeFileSync(
      join(env.AMR_HOME, 'config.json'),
      JSON.stringify({ profiles: { prod: { apiUrl: 'https://two.example.com/', controlKey: 'k2' } } }),
    )
    expect(readAmrProfile(env)).toEqual({ apiUrl: 'https://two.example.com', controlKey: 'k2' })
  })

  it('先只有 dev（不可用），补上 prod 后下一次调用即生效', () => {
    const env = {
      AMR_HOME: tempAmrHomeWith({ profiles: { dev: { apiUrl: 'https://dev.example.com', controlKey: 'd' } } }),
    }
    expect(readAmrProfile(env)).toBeNull()

    writeFileSync(
      join(env.AMR_HOME, 'config.json'),
      JSON.stringify({ profiles: { prod: { apiUrl: 'https://prod.example.com', controlKey: 'k-after' } } }),
    )
    expect(readAmrProfile(env)).toEqual({ apiUrl: 'https://prod.example.com', controlKey: 'k-after' })
  })

  it('配置目录在运行期被新建：第一次为 null，写入后下一次读到值', () => {
    const parent = tempDir()
    const env = { AMR_HOME: join(parent, '.amr') }
    expect(readAmrProfile(env)).toBeNull()

    mkdirSync(env.AMR_HOME)
    writeFileSync(
      join(env.AMR_HOME, 'config.json'),
      JSON.stringify({ profiles: { prod: { apiUrl: 'https://late.example.com', controlKey: 'k-late' } } }),
    )
    expect(readAmrProfile(env)).toEqual({ apiUrl: 'https://late.example.com', controlKey: 'k-late' })
  })

  it('配置文件被删除后回到 null', () => {
    const env = {
      AMR_HOME: tempAmrHomeWith({ profiles: { prod: { apiUrl: 'https://prod.example.com', controlKey: 'k' } } }),
    }
    expect(readAmrProfile(env)).not.toBeNull()

    rmSync(join(env.AMR_HOME, 'config.json'))
    expect(readAmrProfile(env)).toBeNull()
  })
})

describe('readAmrProfile · 只读', () => {
  it('读取不改文件内容、不新增文件', () => {
    const dir = tempAmrHomeWith({ profiles: { prod: { apiUrl: 'https://prod.example.com', controlKey: SECRET } } })
    const before = readFileSync(join(dir, 'config.json'), 'utf8')
    const beforeEntries = readdirSync(dir).sort()

    expect(readFrom(dir)).not.toBeNull()

    expect(readFileSync(join(dir, 'config.json'), 'utf8')).toBe(before)
    expect(readdirSync(dir).sort()).toEqual(beforeEntries)
  })
})
