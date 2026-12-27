/**
 * 共用真源契约测试。
 */
import { describe, expect, it } from 'vitest'
import * as catalog from '../../src/shared/editor-catalog.ts'
import {
  EDITOR_ORDER,
  EDITOR_SPECS,
  PATH_TOKEN,
  editorOrderOf,
  editorSpecOf,
  type Locator,
} from '../../src/shared/editor-catalog.ts'

/**
 * 官方 34 项顺序副本（含泛化「终端」行、`cursor` 在 `vscode` 之前）——用于钉名册前缀与顺序。
 */
const OFFICIAL_ORDER_BEFORE: readonly string[] = [
  'finder',
  'explorer',
  'filemanager',
  'cursor',
  'vscode',
  'vscodeinsiders',
  'windsurf',
  'zed',
  'sublimetext',
  'xcode',
  'androidstudio',
  'intellij',
  'pycharm',
  'webstorm',
  'phpstorm',
  'goland',
  'rider',
  'rustrover',
  'fork',
  'sourcetree',
  'github',
  'tower',
  'gitkraken',
  'smartgit',
  'sublimemerge',
  'ghostty',
  'warp',
  'iterm',
  'kitty',
  'terminal',
  'windowsterminal',
  'gitbash',
  'gnometerminal',
  'konsole',
]

const EXPECTED_ORDER: readonly string[] = [...OFFICIAL_ORDER_BEFORE, 'qoder']

describe('editor-catalog · 官方顺序前缀 + qoder（需求 1 第 1 条）', () => {
  it('名册恒为 35 项且冻结', () => {
    expect(EDITOR_ORDER).toHaveLength(35)
    expect(Object.isFrozen(EDITOR_ORDER)).toBe(true)
  })

  it('cursor 位于 vscode 之前，且包含泛化 terminal', () => {
    const cursorIndex = EDITOR_ORDER.indexOf('cursor')
    const vscodeIndex = EDITOR_ORDER.indexOf('vscode')
    expect(cursorIndex).toBe(3)
    expect(vscodeIndex).toBe(4)
    expect(cursorIndex).toBeLessThan(vscodeIndex)
    expect(EDITOR_ORDER).toContain('terminal')
  })

  it('名册顺序 ≡ 官方 34 项顺序 + 末位 qoder', () => {
    expect(EXPECTED_ORDER).toHaveLength(35)
    expect(EDITOR_ORDER).toEqual(EXPECTED_ORDER)
    expect(EDITOR_ORDER.slice(0, 34)).toEqual(OFFICIAL_ORDER_BEFORE)
  })

  it('名册 id 无重复', () => {
    expect(new Set(EDITOR_ORDER).size).toBe(EDITOR_ORDER.length)
  })

  it('editorOrderOf() 返回同一冻结名单', () => {
    expect(editorOrderOf()).toBe(EDITOR_ORDER)
  })
})

describe('editor-catalog · qoder 末位', () => {
  it('qoder 恒为末位', () => {
    expect(EDITOR_ORDER.at(-1)).toBe('qoder')
    expect(EDITOR_ORDER.indexOf('qoder')).toBe(EDITOR_ORDER.length - 1)
  })
})

describe('editor-catalog · 名册不再携带分组元数据', () => {
  it('每项规格只保留定位字段，模块仅导出名册读面', () => {
    const allowed = new Set(['id', 'args', 'darwin', 'win32', 'linux'])
    for (const id of EDITOR_ORDER) {
      const spec = EDITOR_SPECS[id]
      expect(spec).toBeDefined()
      expect(
        Object.keys(spec ?? {}).every((key) => allowed.has(key)),
        `${id} 含多余元数据字段`,
      ).toBe(true)
    }
    expect(Object.keys(catalog).sort()).toEqual(
      ['EDITOR_ORDER', 'EDITOR_SPECS', 'PATH_TOKEN', 'editorOrderOf', 'editorSpecOf'].sort(),
    )
  })
})

describe('editor-catalog · 启动规格表与定位器链', () => {
  it('EDITOR_SPECS 键集与名单逐项相等（含顺序）', () => {
    expect(Object.keys(EDITOR_SPECS)).toEqual([...EDITOR_ORDER])
  })

  it('每项规格的 id 与键一致，且 args 非空', () => {
    for (const [id, spec] of Object.entries(EDITOR_SPECS)) {
      expect(spec.id).toBe(id)
      expect(spec.args.length).toBeGreaterThan(0)
    }
  })

  it('每项 args 含 {path} 占位', () => {
    for (const id of EDITOR_ORDER) {
      const spec = editorSpecOf(id)
      expect(spec).toBeDefined()
      expect(spec?.args.some((arg) => arg.includes(PATH_TOKEN))).toBe(true)
    }
    expect(PATH_TOKEN).toBe('{path}')
  })

  it('平台键缺省即「该平台不声明」；声明了就必须非空', () => {
    for (const [id, spec] of Object.entries(EDITOR_SPECS)) {
      for (const platform of ['darwin', 'win32', 'linux'] as const) {
        const chain = spec[platform]
        if (chain === undefined) continue
        expect(chain.length, `${id} 声明了 ${platform} 链却为空`).toBeGreaterThan(0)
      }
    }
  })

  it('按 id 检索：名册外返回 undefined', () => {
    expect(editorSpecOf('qoder')?.id).toBe('qoder')
    expect(editorSpecOf('not-an-editor')).toBeUndefined()
  })

  it('检索表无原型链泄漏：原型成员名同样返回 undefined', () => {
    for (const id of ['constructor', 'toString', 'hasOwnProperty', '__proto__', 'valueOf', 'isPrototypeOf']) {
      expect(editorSpecOf(id)).toBeUndefined()
    }
    expect(Object.getPrototypeOf(EDITOR_SPECS)).toBeNull()
  })
})

const EXPECTED_DARWIN_BUNDLES: Readonly<Record<string, readonly string[]>> = {
  finder: ['Finder.app'],
  vscode: ['Visual Studio Code.app'],
  cursor: ['Cursor.app'],
  vscodeinsiders: ['Visual Studio Code - Insiders.app'],
  windsurf: ['Windsurf.app'],
  zed: ['Zed.app'],
  sublimetext: ['Sublime Text.app'],
  androidstudio: ['Android Studio.app'],
  intellij: ['IntelliJ IDEA.app'],
  pycharm: ['PyCharm.app'],
  webstorm: ['WebStorm.app'],
  phpstorm: ['PhpStorm.app'],
  goland: ['GoLand.app'],
  rider: ['Rider.app'],
  rustrover: ['RustRover.app'],
  fork: ['Fork.app'],
  sourcetree: ['Sourcetree.app'],
  github: ['GitHub Desktop.app'],
  tower: ['Tower.app'],
  gitkraken: ['GitKraken.app'],
  smartgit: ['SmartGit.app'],
  sublimemerge: ['Sublime Merge.app'],
  ghostty: ['Ghostty.app'],
  warp: ['Warp.app'],
  iterm: ['iTerm.app'],
  kitty: ['kitty.app'],
  qoder: ['Qoder IDE.app'],
}

const DESIGN_COVERAGE_ROOTS: Readonly<Record<string, readonly string[]>> = {
  finder: ['/System/Library/CoreServices'],
}

const DARWIN_XCODE_IDS: readonly string[] = ['xcode']

const DARWIN_FIXED_BUNDLES: Readonly<Record<string, string>> = {
  terminal: '/System/Applications/Utilities/Terminal.app',
}

const DARWIN_KINDS: readonly Locator['kind'][] = ['app', 'xcode', 'fixed']

const STANDALONE_FLAG_RE = /^--?[a-z][a-z-]*$/
const INLINE_FLAG_RE = /^--?[a-z][a-z-]*=/

function isArgvTemplateFragment(arg: string): boolean {
  if (arg === PATH_TOKEN) return true
  if (STANDALONE_FLAG_RE.test(arg)) return true
  return INLINE_FLAG_RE.test(arg) && arg.endsWith(`=${PATH_TOKEN}`)
}

const NON_DARWIN_IDS: readonly string[] = [
  'explorer',
  'filemanager',
  'windowsterminal',
  'gitbash',
  'gnometerminal',
  'konsole',
]

/** 期望声明 macOS 的行（名册顺序）：`app` 行 ∪ `xcode` 行。 */
const EXPECTED_DARWIN_IDS: readonly string[] = EDITOR_ORDER.filter(
  (id) =>
    Object.hasOwn(EXPECTED_DARWIN_BUNDLES, id) ||
    DARWIN_XCODE_IDS.includes(id) ||
    Object.hasOwn(DARWIN_FIXED_BUNDLES, id),
)

function darwinChainOf(id: string): readonly Locator[] | undefined {
  return editorSpecOf(id)?.darwin
}

describe('editor-catalog · macOS 定位器声明（任务 1.2 / 需求 3.1–3.4）', () => {
  it('每个被用于 macOS 的行都声明了非空 darwin 链，且集合与名册顺序逐项相等', () => {
    const declared = EDITOR_ORDER.filter((id) => darwinChainOf(id) !== undefined)
    expect(declared).toEqual([...EXPECTED_DARWIN_IDS])
    expect(declared).toHaveLength(29)
    for (const id of declared) {
      expect(darwinChainOf(id)?.length, `${id} 的 darwin 链为空`).toBeGreaterThan(0)
    }
  })

  it('只在 Windows / Linux 存在的行不声明 darwin 链', () => {
    for (const id of NON_DARWIN_IDS) {
      expect(editorSpecOf(id), `${id} 不在名册里`).toBeDefined()
      expect(editorSpecOf(id)?.darwin, `${id} 不应声明 macOS 链`).toBeUndefined()
    }
  })

  it('每个被使用于 macOS 的定位器种类都有代表行，且不混入 win32 / linux 专用种类', () => {
    const used = new Set<Locator['kind']>()
    for (const id of EXPECTED_DARWIN_IDS) {
      for (const locator of darwinChainOf(id) ?? []) used.add(locator.kind)
    }
    expect([...used].sort()).toEqual([...DARWIN_KINDS].sort())
    for (const kind of DARWIN_KINDS) {
      const representatives = EXPECTED_DARWIN_IDS.filter((id) =>
        (darwinChainOf(id) ?? []).some((locator) => locator.kind === kind),
      )
      expect(representatives.length, `kind=${kind} 在 macOS 上没有代表行`).toBeGreaterThan(0)
    }
    const xcodeRows = EXPECTED_DARWIN_IDS.filter((id) =>
      (darwinChainOf(id) ?? []).some((locator) => locator.kind === 'xcode'),
    )
    expect(xcodeRows).toEqual([...DARWIN_XCODE_IDS])
  })

  it('app 链逐项声明 bundle 目录名，链首即首尝试', () => {
    for (const [id, fsNames] of Object.entries(EXPECTED_DARWIN_BUNDLES)) {
      const head = darwinChainOf(id)?.[0]
      expect(head?.kind, `${id} 的链首不是 app 定位器`).toBe('app')
      if (head?.kind !== 'app') continue
      expect(head.fsNames).toEqual([...fsNames])
    }
    for (const id of DARWIN_XCODE_IDS) {
      expect(darwinChainOf(id)).toEqual([{ kind: 'xcode' }])
    }
  })

  it('terminal 仅声明 darwin，使用 fixed 固定应用包路径并传入工作区路径（需求 1.4）', () => {
    expect(darwinChainOf('terminal')).toEqual([{ kind: 'fixed', bundlePath: DARWIN_FIXED_BUNDLES.terminal }])
    expect(editorSpecOf('terminal')?.args).toEqual([PATH_TOKEN])
    expect(editorSpecOf('terminal')?.win32).toBeUndefined()
    expect(editorSpecOf('terminal')?.linux).toBeUndefined()
  })

  it('系统内置项按应用包定位（Finder 与普通 app 行同一形态，保住真图标；需求 6.1 的数据前提）', () => {
    const finder = darwinChainOf('finder')?.[0]
    expect(finder?.kind).toBe('app')
    if (finder?.kind !== 'app') return
    expect(finder.fsNames).toEqual(['Finder.app'])
  })

  it('覆盖根字面值与 design.md 的 `app`（覆盖根）一行逐字一致，且不落在其它行（需求 3.1）', () => {
    for (const id of EDITOR_ORDER) {
      const rowsWithRoots = (darwinChainOf(id) ?? []).filter(
        (locator) => locator.kind === 'app' && locator.roots !== undefined,
      )
      if (!Object.hasOwn(DESIGN_COVERAGE_ROOTS, id)) {
        expect(rowsWithRoots, `${id} 不应带覆盖根`).toEqual([])
        continue
      }
      expect(rowsWithRoots, `${id} 的覆盖根行数`).toHaveLength(1)
      const [row] = rowsWithRoots
      expect(row?.kind === 'app' ? row.roots : undefined, `${id} 的覆盖根与 design 不一致`).toEqual([
        ...(DESIGN_COVERAGE_ROOTS[id] ?? []),
      ])
    }
    const coverageIds = EDITOR_ORDER.filter((id) =>
      (darwinChainOf(id) ?? []).some((locator) => locator.kind === 'app' && locator.roots !== undefined),
    )
    expect(coverageIds).toEqual(Object.keys(DESIGN_COVERAGE_ROOTS))
  })

  it('启动参数模板只含参数、不含命令名（35 行逐元素的形态白名单）', () => {
    for (const id of EDITOR_ORDER) {
      const args = editorSpecOf(id)?.args ?? []
      args.forEach((arg, index) => {
        expect(isArgvTemplateFragment(arg), `${id} 的 args 含非参数片段：${arg}`).toBe(true)
        // 独立 flag 的值必须在下一个元素，否则它后面跟的是命令名或另一段文本
        if (STANDALONE_FLAG_RE.test(arg)) {
          expect(args[index + 1], `${id} 的 flag ${arg} 后缺少 {path}`).toBe(PATH_TOKEN)
        }
      })
      expect(
        args.some((arg) => arg.includes(PATH_TOKEN)),
        `${id} 的 args 缺 {path} 占位`,
      ).toBe(true)
    }
    expect(editorSpecOf('finder')?.args).toEqual([PATH_TOKEN])
  })
})

const WIN32_KIND_RANK: Readonly<Record<string, number>> = {
  'app-paths': 0,
  'install-record': 0,
  scan: 1,
  file: 1,
  cli: 2,
}

const WIN32_KINDS: readonly Locator['kind'][] = ['app-paths', 'install-record', 'scan', 'file', 'cli']

const NON_WIN32_IDS: readonly string[] = [
  'finder',
  'filemanager',
  'xcode',
  'iterm',
  'kitty',
  'ghostty',
  'gnometerminal',
  'konsole',
  'terminal',
]

/** 期望声明 Windows 链的行（名册顺序，26 项）。 */
const EXPECTED_WIN32_IDS: readonly string[] = EDITOR_ORDER.filter((id) => !NON_WIN32_IDS.includes(id))

const WIN32_KIND_REPRESENTATIVES: Readonly<Record<string, string>> = {
  'app-paths': 'vscode',
  'install-record': 'androidstudio',
  scan: 'intellij',
  file: 'sublimetext',
  cli: 'explorer',
}

function win32ChainOf(id: string): readonly Locator[] | undefined {
  return editorSpecOf(id)?.win32
}

describe('editor-catalog · Windows 定位器声明（任务 1.3 / 需求 1.1、1.2）', () => {
  it('每条 Windows 行都声明了非空 win32 链，且声明集合与名册顺序逐项相等', () => {
    const declared = EDITOR_ORDER.filter((id) => win32ChainOf(id) !== undefined)
    expect(declared).toEqual([...EXPECTED_WIN32_IDS])
    expect(declared).toHaveLength(26)
    for (const id of declared) {
      expect(win32ChainOf(id)?.length, `${id} 的 win32 链为空`).toBeGreaterThan(0)
    }
  })

  it('macOS / Linux 专属行不声明 win32 链', () => {
    for (const id of NON_WIN32_IDS) {
      expect(editorSpecOf(id), `${id} 不在名册里`).toBeDefined()
      expect(editorSpecOf(id)?.win32, `${id} 不应声明 Windows 链`).toBeUndefined()
    }
  })

  it('链序：注册表在前、固定路径次之、命令名兜底', () => {
    let multiHopRows = 0
    for (const id of EXPECTED_WIN32_IDS) {
      const chain = win32ChainOf(id) ?? []
      expect(chain.length, `${id} 的 win32 链为空`).toBeGreaterThan(0)
      const ranks = chain.map((locator) => WIN32_KIND_RANK[locator.kind]) as number[]
      ranks.forEach((rank, index) => {
        expect(rank, `${id} 的 win32 链含 macOS / Linux 专用定位器 ${chain[index]?.kind}`).toBeTypeOf('number')
        if (index === 0) return
        expect(rank, `${id} 的 win32 链序违反「注册表优先、固定路径次之、命令名兜底」`).toBeGreaterThanOrEqual(
          ranks[index - 1] ?? 0,
        )
      })
      expect(chain.at(-1)?.kind, `${id} 的 win32 链末不是命令名定位器`).toBe('cli')
      if (chain.length > 1) multiHopRows += 1
    }
    // 非空洞：多环链占多数，否则「链序」无从体现（单环链的顺序恒成立）
    expect(multiHopRows).toBeGreaterThan(19)
  })

  it('design.md 点名的 Windows 代表行真用上对应 kind，且注册表在链首、命令名在链末', () => {
    for (const [kind, id] of Object.entries(WIN32_KIND_REPRESENTATIVES)) {
      expect(
        win32ChainOf(id)?.map((locator) => locator.kind),
        `${id} 应使用 ${kind} 定位器`,
      ).toContain(kind)
    }
    expect(win32ChainOf('vscode')?.map((locator) => locator.kind)).toEqual(['app-paths', 'file', 'cli'])
  })

  it('每个被用于 Windows 的定位器种类都有代表行，且不混入 macOS / Linux 专用种类', () => {
    const used = new Set<Locator['kind']>()
    for (const id of EXPECTED_WIN32_IDS) {
      for (const locator of win32ChainOf(id) ?? []) used.add(locator.kind)
    }
    expect([...used].sort()).toEqual([...WIN32_KINDS].sort())
    for (const kind of WIN32_KINDS) {
      const representatives = EXPECTED_WIN32_IDS.filter((id) =>
        (win32ChainOf(id) ?? []).some((locator) => locator.kind === kind),
      )
      expect(representatives.length, `kind=${kind} 在 Windows 上没有代表行`).toBeGreaterThan(0)
    }
  })

  it('系统打开器行（资源管理器）用命令名定位（design.md：无 bundle 可定位的打开器型行走 cli）', () => {
    expect(win32ChainOf('explorer')).toEqual([{ kind: 'cli', name: 'explorer' }])
  })

  it('注册表行给出带扩展名的 exe 名，命令行行给出非空命令名', () => {
    for (const id of EXPECTED_WIN32_IDS) {
      for (const locator of win32ChainOf(id) ?? []) {
        if (locator.kind === 'app-paths') {
          expect(locator.exe, `${id} 的 App Paths exe 名非法`).toMatch(/^[^\\/:]+\.exe$/)
        }
        if (locator.kind === 'cli') expect(locator.name.trim(), `${id} 的命令名为空`).not.toBe('')
      }
    }
  })
})

const LINUX_KIND_RANK: Readonly<Record<string, number>> = {
  desktop: 0,
  scan: 1,
  cli: 2,
}

const LINUX_KINDS: readonly Locator['kind'][] = ['desktop', 'scan', 'cli']

const NON_LINUX_IDS: readonly string[] = [
  'finder',
  'xcode',
  'iterm',
  'explorer',
  'windowsterminal',
  'gitbash',
  'terminal',
]

/** 期望声明 Linux 链的行（名册顺序，28 项）。 */
const EXPECTED_LINUX_IDS: readonly string[] = EDITOR_ORDER.filter((id) => !NON_LINUX_IDS.includes(id))

const LINUX_KIND_REPRESENTATIVES: Readonly<Record<string, string>> = {
  desktop: 'ghostty',
  scan: 'intellij',
  cli: 'kitty',
}

function linuxChainOf(id: string): readonly Locator[] | undefined {
  return editorSpecOf(id)?.linux
}

describe('editor-catalog · Linux 定位器声明（任务 1.4 / 需求 2.1、2.3）', () => {
  it('每条 Linux 行都声明了非空 linux 链，且声明集合与名册顺序逐项相等', () => {
    const declared = EDITOR_ORDER.filter((id) => linuxChainOf(id) !== undefined)
    expect(declared).toEqual([...EXPECTED_LINUX_IDS])
    expect(declared).toHaveLength(28)
    for (const id of declared) {
      expect(linuxChainOf(id)?.length, `${id} 的 linux 链为空`).toBeGreaterThan(0)
    }
  })

  it('macOS / Windows 专属行不声明 linux 链', () => {
    for (const id of NON_LINUX_IDS) {
      expect(editorSpecOf(id), `${id} 不在名册里`).toBeDefined()
      expect(editorSpecOf(id)?.linux, `${id} 不应声明 Linux 链`).toBeUndefined()
    }
  })

  it('链序：桌面启动项在前、命令名兜底', () => {
    let multiHopRows = 0
    for (const id of EXPECTED_LINUX_IDS) {
      const chain = linuxChainOf(id) ?? []
      expect(chain.length, `${id} 的 linux 链为空`).toBeGreaterThan(0)
      const ranks = chain.map((locator) => LINUX_KIND_RANK[locator.kind]) as number[]
      ranks.forEach((rank, index) => {
        expect(rank, `${id} 的 linux 链含 macOS / Windows 专用定位器 ${chain[index]?.kind}`).toBeTypeOf('number')
        if (index === 0) return
        expect(rank, `${id} 的 linux 链序违反「桌面启动项优先、命令名兜底」`).toBeGreaterThanOrEqual(
          ranks[index - 1] ?? 0,
        )
      })
      expect(chain.at(-1)?.kind, `${id} 的 linux 链末不是命令名定位器`).toBe('cli')
      if (chain.length > 1) multiHopRows += 1
    }
    // 非空洞：多环链占多数，否则「链序」无从体现（单环链的顺序恒成立）
    expect(multiHopRows).toBeGreaterThan(20)
  })

  it('design.md 点名的 Linux 代表行真用上对应 kind', () => {
    for (const [kind, id] of Object.entries(LINUX_KIND_REPRESENTATIVES)) {
      expect(
        linuxChainOf(id)?.map((locator) => locator.kind),
        `${id} 应使用 ${kind} 定位器`,
      ).toContain(kind)
    }
    expect(linuxChainOf('ghostty')?.map((locator) => locator.kind)).toEqual(['desktop', 'cli'])
  })

  it('每个被用于 Linux 的定位器种类都有代表行，且不混入 macOS / Windows 专用种类', () => {
    const used = new Set<Locator['kind']>()
    for (const id of EXPECTED_LINUX_IDS) {
      for (const locator of linuxChainOf(id) ?? []) used.add(locator.kind)
    }
    expect([...used].sort()).toEqual([...LINUX_KINDS].sort())
    for (const kind of LINUX_KINDS) {
      const representatives = EXPECTED_LINUX_IDS.filter((id) =>
        (linuxChainOf(id) ?? []).some((locator) => locator.kind === kind),
      )
      expect(representatives.length, `kind=${kind} 在 Linux 上没有代表行`).toBeGreaterThan(0)
    }
  })

  it('系统打开器行（文件管理器）用命令名定位（design.md：无 bundle 可定位的打开器型行走 cli）', () => {
    expect(linuxChainOf('filemanager')).toEqual([{ kind: 'cli', name: 'xdg-open' }])
  })

  it('桌面启动项给出 .desktop 文件 id，命令行行给出非空命令名', () => {
    for (const id of EXPECTED_LINUX_IDS) {
      for (const locator of linuxChainOf(id) ?? []) {
        if (locator.kind === 'desktop') {
          expect(locator.desktopId, `${id} 的 desktopId 非法`).toMatch(/^[^/\s][^/\s]*\.desktop$/)
        }
        if (locator.kind === 'cli') expect(locator.name.trim(), `${id} 的命令名为空`).not.toBe('')
      }
    }
  })
})
