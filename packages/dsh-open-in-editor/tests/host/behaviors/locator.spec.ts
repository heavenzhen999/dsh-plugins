import { describe, expect, it } from 'vitest'
import {
  createEditorLocator,
  type EditorLocatorInternals,
  type LocateResult,
} from '../../../src/host/behaviors/locator.ts'
import type { IconSource, LaunchSpec } from '../../../src/shared/editor-catalog.ts'

const APP_PATHS_MACHINE_ROOT = 'HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths'
const APP_PATHS_USER_ROOT = 'HKEY_CURRENT_USER\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths'
const UNINSTALL_ROOT = 'HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall'

function appPathsDump(root: string, entries: readonly (readonly [string, string])[]): string {
  const lines: string[] = ['', root, '']
  for (const [exe, target] of entries) {
    lines.push(`${root}\\${exe}`, `    (Default)    REG_SZ    ${target}`, '')
  }
  return lines.join('\r\n')
}

interface UninstallFixture {
  readonly key: string
  readonly displayName: string
  readonly installLocation?: string
  readonly displayIcon?: string
}

function uninstallDump(entries: readonly UninstallFixture[]): string {
  const lines: string[] = ['', UNINSTALL_ROOT, '']
  for (const entry of entries) {
    lines.push(`${UNINSTALL_ROOT}\\${entry.key}`, `    DisplayName    REG_SZ    ${entry.displayName}`)
    if (entry.installLocation !== undefined) {
      lines.push(`    InstallLocation    REG_SZ    "${entry.installLocation}"`)
    }
    if (entry.displayIcon !== undefined) lines.push(`    DisplayIcon    REG_SZ    ${entry.displayIcon}`)
    lines.push('')
  }
  return lines.join('\r\n')
}

interface HarnessFailure {
  readonly run?: boolean
  readonly readDir?: boolean
}

interface HarnessOptions {
  readonly platform: NodeJS.Platform
  readonly home?: string
  readonly files?: readonly string[]
  readonly readable?: Readonly<Record<string, string>>
  readonly executables?: Readonly<Record<string, string>>
  readonly appPathsMachine?: readonly (readonly [string, string])[]
  readonly appPathsUser?: readonly (readonly [string, string])[]
  readonly uninstall?: readonly UninstallFixture[]
  readonly dirs?: Readonly<Record<string, readonly string[]>>
  readonly developerDirectory?: string | null
  readonly env?: Readonly<Record<string, string | undefined>>
  readonly failing?: HarnessFailure
}

interface HarnessCalls {
  readonly exists: string[]
  readonly resolveExecutable: string[]
  readonly run: string[]
  readonly readFile: string[]
  readonly readDir: string[]
  home: number
  developerDirectory: number
}

interface LocatorHarness {
  readonly internals: EditorLocatorInternals
  readonly calls: HarnessCalls
}

function createHarness(options: HarnessOptions): LocatorHarness {
  const exists: string[] = []
  const resolveExecutable: string[] = []
  const run: string[] = []
  const readFile: string[] = []
  const readDir: string[] = []
  const calls: HarnessCalls = { exists, resolveExecutable, run, readFile, readDir, home: 0, developerDirectory: 0 }
  const files = new Set(options.files ?? [])
  const readable = options.readable ?? {}
  const executables = options.executables ?? {}
  const dirs = options.dirs ?? {}
  const failed = options.failing ?? {}
  const home = options.home ?? '/Users/me'

  const dumps = new Map<string, string>([
    [APP_PATHS_MACHINE_ROOT, appPathsDump(APP_PATHS_MACHINE_ROOT, options.appPathsMachine ?? [])],
    [APP_PATHS_USER_ROOT, appPathsDump(APP_PATHS_USER_ROOT, options.appPathsUser ?? [])],
    [UNINSTALL_ROOT, uninstallDump(options.uninstall ?? [])],
  ])

  const internals: EditorLocatorInternals = {
    platform: options.platform,
    home: () => {
      calls.home += 1
      return home
    },
    exists: (path) => {
      exists.push(path)
      return files.has(path)
    },
    resolveExecutable: async (command) => {
      resolveExecutable.push(command)
      return executables[command] ?? null
    },
    readFile: async (path) => {
      readFile.push(path)
      const text = readable[path]
      if (text === undefined) throw new Error(`ENOENT ${path}`)
      return text
    },
    run: async (command, args) => {
      run.push(`${command} ${args.join(' ')}`)
      if (failed.run === true) throw new Error('reg.exe unavailable')
      const dump = dumps.get(args[1] ?? '')
      if (dump === undefined) throw new Error(`reg.exe query failed: ${args[1] ?? ''}`)
      return dump
    },
    readDir: async (path) => {
      readDir.push(path)
      if (failed.readDir === true) throw new Error(`EACCES ${path}`)
      const names = dirs[path]
      if (names === undefined) throw new Error(`ENOENT ${path}`)
      return names
    },
    developerDirectory: () => {
      calls.developerDirectory += 1
      return options.developerDirectory ?? null
    },
    env: options.env ?? { HOME: home, XDG_DATA_HOME: `${home}/.local/share`, XDG_DATA_DIRS: '/usr/share' },
  }

  return { internals, calls }
}

/** linux 上行之有效的 XDG 环境：启动项在 `<data dir>/applications/` 下。 */
const LINUX_ENV: Readonly<Record<string, string>> = {
  HOME: '/home/me',
  XDG_DATA_HOME: '/home/me/.local/share',
  XDG_DATA_DIRS: '/usr/share',
}

function desktopEntry(lines: readonly string[]): string {
  return ['[Desktop Entry]', 'Type=Application', ...lines].join('\n')
}

interface ExpectedHit {
  readonly id: string
  readonly resolved: string
  readonly launch: LaunchSpec
  readonly icon: IconSource
}

function expectHit(result: LocateResult, expected: ExpectedHit): void {
  expect(result).toEqual({
    ok: true,
    editor: {
      id: expected.id,
      name: expected.id,
      resolved: expected.resolved,
      launch: expected.launch,
      icon: expected.icon,
    },
  })
}

function expectNoProbes(calls: HarnessCalls): void {
  expect(calls.exists).toEqual([])
  expect(calls.resolveExecutable).toEqual([])
  expect(calls.run).toEqual([])
  expect(calls.readFile).toEqual([])
  expect(calls.readDir).toEqual([])
  expect(calls.home).toBe(0)
  expect(calls.developerDirectory).toBe(0)
}

describe('darwin 矩阵：应用根、覆盖根与开发者目录', () => {
  it('系统级应用根命中 → 包图标 + open -a 启动形态', async () => {
    const bundle = '/Applications/Windsurf.app'
    const { internals, calls } = createHarness({ platform: 'darwin', files: [bundle] })

    const result = await createEditorLocator(internals).resolve('windsurf')

    expectHit(result, {
      id: 'windsurf',
      resolved: bundle,
      launch: { command: 'open', args: ['-a', bundle, '{path}'] },
      icon: { kind: 'app-bundle', path: bundle },
    })
    // 反证点：若命中包却按 argv 启动（command = bundle），launch 立刻红。
    expect(calls.resolveExecutable).toEqual([])
  })

  it('两根同名并存 → 系统级先于用户级，且不再探用户根', async () => {
    const systemBundle = '/Applications/Visual Studio Code.app'
    const userBundle = '/Users/me/Applications/Visual Studio Code.app'
    const { internals, calls } = createHarness({ platform: 'darwin', files: [systemBundle, userBundle] })

    const result = await createEditorLocator(internals).resolve('vscode')

    // 反证点：把默认根顺序倒成「用户级先」时 resolved 变成 userBundle，本例红。
    expectHit(result, {
      id: 'vscode',
      resolved: systemBundle,
      launch: { command: 'open', args: ['-a', systemBundle, '{path}'] },
      icon: { kind: 'app-bundle', path: systemBundle },
    })
    expect(calls.exists).toEqual([systemBundle])
  })

  it('只在用户级应用根装 → 照常出行（需求 3.2）', async () => {
    const userBundle = '/Users/me/Applications/Cursor.app'
    const { internals, calls } = createHarness({ platform: 'darwin', files: [userBundle] })

    const result = await createEditorLocator(internals).resolve('cursor')

    // 反证点：只查系统根时这里 ok:false；tried / exists 的顺序也钉住「系统根先、用户根后」。
    expectHit(result, {
      id: 'cursor',
      resolved: userBundle,
      launch: { command: 'open', args: ['-a', userBundle, '{path}'] },
      icon: { kind: 'app-bundle', path: userBundle },
    })
    expect(calls.exists).toEqual(['/Applications/Cursor.app', userBundle])
  })

  it('覆盖根（finder）：显式 roots 即全部根，默认应用根不参与', async () => {
    const coreBundle = '/System/Library/CoreServices/Finder.app'
    const { internals, calls } = createHarness({
      platform: 'darwin',
      files: [coreBundle, '/Applications/Finder.app', '/Users/me/Applications/Finder.app'],
    })

    const result = await createEditorLocator(internals).resolve('finder')

    // 反证点：若默认根被追加进候选，resolved 会是 /Applications/Finder.app（并多出两次 exists）。
    expectHit(result, {
      id: 'finder',
      resolved: coreBundle,
      launch: { command: 'open', args: ['-a', coreBundle, '{path}'] },
      icon: { kind: 'app-bundle', path: coreBundle },
    })
    expect(calls.exists).toEqual([coreBundle])
  })

  it('开发者目录指向命令行工具 → 不出 Xcode 行（后缀即判据）', async () => {
    const tools = '/Library/Developer/CommandLineTools'
    const { internals, calls } = createHarness({ platform: 'darwin', developerDirectory: tools })

    const result = await createEditorLocator(internals).resolve('xcode')

    // 反证点：若改成「先查存在性再判后缀」，tried 会多一项、exists 也不再为空。
    expect(result).toEqual({ ok: false, tried: [tools] })
    expect(calls.exists).toEqual([])
  })

  it('开发者目录指向 .app 但包不存在 → 不出 Xcode 行', async () => {
    const declared = '/Applications/Xcode.app'
    const { internals, calls } = createHarness({ platform: 'darwin', developerDirectory: declared })

    const result = await createEditorLocator(internals).resolve('xcode')

    // 反证点：只看后缀不看存在性时这里会 ok:true（列出一行点不开的 Xcode）。
    expect(result).toEqual({ ok: false, tried: [declared] })
    expect(calls.exists).toEqual([declared])
  })

  it('开发者目录指向存在的 .app（带尾斜杠）→ 命中并走 open -a', async () => {
    const bundle = '/Applications/Xcode.app'
    const { internals } = createHarness({
      platform: 'darwin',
      files: [bundle],
      developerDirectory: `${bundle}/`,
    })

    const result = await createEditorLocator(internals).resolve('xcode')

    // 反证点：不剪尾斜杠时 resolved 会带一个 `/`，`.app` 后缀判定也随之中止。
    expectHit(result, {
      id: 'xcode',
      resolved: bundle,
      launch: { command: 'open', args: ['-a', bundle, '{path}'] },
      icon: { kind: 'app-bundle', path: bundle },
    })
  })
})

describe('win32 矩阵：App Paths、安装记录、目录扫描与命令行', () => {
  it('App Paths 机器根命中（默认值带引号）→ 可执行图标 + argv 启动', async () => {
    const executable = 'C:/Program Files/Windsurf/Windsurf.exe'
    const { internals, calls } = createHarness({
      platform: 'win32',
      appPathsMachine: [['Windsurf.exe', `"${executable}"`]],
      files: [executable],
    })

    const result = await createEditorLocator(internals).resolve('windsurf')

    expectHit(result, {
      id: 'windsurf',
      resolved: executable,
      launch: { command: executable, args: ['{path}'] },
      icon: { kind: 'executable', path: executable },
    })
    expect(calls.resolveExecutable).toEqual([])
  })

  it('App Paths 落在用户根（HKCU）也算装了', async () => {
    const executable = 'C:/Users/me/AppData/Local/Programs/Zed/zed.exe'
    const { internals } = createHarness({
      platform: 'win32',
      appPathsUser: [['zed.exe', executable]],
      files: [executable],
    })

    const result = await createEditorLocator(internals).resolve('zed')

    expectHit(result, {
      id: 'zed',
      resolved: executable,
      launch: { command: executable, args: ['{path}'] },
      icon: { kind: 'executable', path: executable },
    })
  })

  it('用户级条目指向已卸载路径 → 回退到系统级同一条目（HKCU 先于 HKLM 是有序回退）', async () => {
    const stale = 'C:\\Program Files\\Old VS Code\\Code.exe'
    const executable = 'C:/Tools/VSCode/Code.exe'
    const { internals, calls } = createHarness({
      platform: 'win32',
      appPathsUser: [['code.exe', stale]],
      appPathsMachine: [['code.exe', executable]],
      files: [executable],
    })

    const result = await createEditorLocator(internals).resolve('vscode')

    // 反证点：两源合并成「用户级覆盖系统级」时 code.exe 只剩 stale，本条判空、整行落到 file/cli 而落空。
    expectHit(result, {
      id: 'vscode',
      resolved: executable,
      launch: { command: executable, args: ['{path}'] },
      icon: { kind: 'executable', path: executable },
    })
    // 试探顺序即根序：用户级先（路径不存在）、系统级后（命中）；两条根各查一次，不因回退重查。
    expect(calls.exists).toEqual([stale, executable])
    expect(calls.run).toHaveLength(2)
  })

  it('App Paths 落空 → 落到 file 候选，且不再解析命令', async () => {
    const candidate = 'C:/Program Files/Microsoft VS Code/Code.exe'
    const { internals, calls } = createHarness({ platform: 'win32', files: [candidate] })

    const result = await createEditorLocator(internals).resolve('vscode')

    expectHit(result, {
      id: 'vscode',
      resolved: candidate,
      launch: { command: candidate, args: ['{path}'] },
      icon: { kind: 'executable', path: candidate },
    })
    // 反证点：file 命中后仍去问命令行时这里会记下 'code'。
    expect(calls.resolveExecutable).toEqual([])
  })

  it('App Paths 指向已卸载路径 → 视为未装，继续 file 候选（需求 1.4）', async () => {
    const stale = 'C:\\Program Files\\Microsoft VS Code\\Code.exe'
    const candidate = 'C:/Program Files/Microsoft VS Code/Code.exe'
    const { internals } = createHarness({
      platform: 'win32',
      appPathsMachine: [['code.exe', stale]],
      files: [candidate],
    })

    const result = await createEditorLocator(internals).resolve('vscode')

    // 反证点：注册表命中即返回（不校验存在性）时 resolved 会是 stale 的反斜杠路径。
    expectHit(result, {
      id: 'vscode',
      resolved: candidate,
      launch: { command: candidate, args: ['{path}'] },
      icon: { kind: 'executable', path: candidate },
    })
  })

  it('安装记录命中 → 安装位置 + 相对启动器拼出的路径', async () => {
    const launcher = 'C:/Tools/Rider/bin/rider64.exe'
    const { internals } = createHarness({
      platform: 'win32',
      uninstall: [{ key: 'Rider', displayName: 'Rider', installLocation: 'C:/Tools/Rider' }],
      files: [launcher],
    })

    const result = await createEditorLocator(internals).resolve('rider')

    // 反证点：不拼 relativeLauncher 时 resolved 会停在 `C:/Tools/Rider`（目录，不是可执行）。
    expectHit(result, {
      id: 'rider',
      resolved: launcher,
      launch: { command: launcher, args: ['{path}'] },
      icon: { kind: 'executable', path: launcher },
    })
  })

  it('目录扫描：版本化目录按数值降序取最新（2024.10 胜 2024.2）', async () => {
    const root = 'C:/Program Files/JetBrains'
    const newest = `${root}/IntelliJ IDEA 2024.10/bin/idea64.exe`
    const older = `${root}/IntelliJ IDEA 2024.2/bin/idea64.exe`
    const { internals } = createHarness({
      platform: 'win32',
      dirs: { [root]: ['IntelliJ IDEA 2024.2', 'IntelliJ IDEA 2024.10'] },
      files: [newest, older],
    })

    const result = await createEditorLocator(internals).resolve('intellij')

    // 反证点：按字典序比较时 '2024.2' > '2024.10'，resolved 会变成 older。
    expectHit(result, {
      id: 'intellij',
      resolved: newest,
      launch: { command: newest, args: ['{path}'] },
      icon: { kind: 'executable', path: newest },
    })
  })

  it('命令行命中 → 命令解析结果即启动命令', async () => {
    const executable = 'C:/Windows/System32/wt.exe'
    const { internals, calls } = createHarness({
      platform: 'win32',
      executables: { wt: executable },
    })

    const result = await createEditorLocator(internals).resolve('windowsterminal')

    expectHit(result, {
      id: 'windowsterminal',
      resolved: executable,
      launch: { command: executable, args: ['-d', '{path}'] },
      icon: { kind: 'executable', path: executable },
    })
    expect(calls.resolveExecutable).toEqual(['wt'])
  })

  it('四来源齐备 → 链首（App Paths）即赢，后续扫描与命令行零探测', async () => {
    const executable = 'C:/Tools/idea64.exe'
    const scanLauncher = 'C:/Program Files/JetBrains/IntelliJ IDEA 2024.2/bin/idea64.exe'
    const { internals, calls } = createHarness({
      platform: 'win32',
      appPathsMachine: [['idea64.exe', executable]],
      uninstall: [
        {
          key: 'IntelliJ IDEA',
          displayName: 'IntelliJ IDEA',
          installLocation: 'C:/Program Files/JetBrains/IntelliJ IDEA 2024.2',
        },
      ],
      dirs: { 'C:/Program Files/JetBrains': ['IntelliJ IDEA 2024.2'] },
      files: [executable, scanLauncher],
      executables: { idea: 'C:/bin/idea64.exe' },
    })

    const result = await createEditorLocator(internals).resolve('intellij')

    // 反证点：若「先跑全链再择一」，readDir / resolveExecutable 都会被调；若链首不是 App Paths，
    // resolved 会变成扫描或命令行给出的路径。
    expectHit(result, {
      id: 'intellij',
      resolved: executable,
      launch: { command: executable, args: ['{path}'] },
      icon: { kind: 'executable', path: executable },
    })
    expect(calls.readDir).toEqual([])
    expect(calls.resolveExecutable).toEqual([])
  })
})

describe('linux 矩阵：启动项、TryExec 校验、目录扫描与命令行', () => {
  it('启动项命中（TryExec 存在）→ desktop 图标来源，带 desktopId', async () => {
    const entryPath = '/usr/share/applications/com.mitchellh.ghostty.desktop'
    const { internals } = createHarness({
      platform: 'linux',
      files: [entryPath, '/usr/bin/ghostty'],
      readable: {
        [entryPath]: desktopEntry(['Exec=/usr/bin/ghostty %U', 'TryExec=/usr/bin/ghostty']),
      },
      env: LINUX_ENV,
    })

    const result = await createEditorLocator(internals).resolve('ghostty')

    expectHit(result, {
      id: 'ghostty',
      resolved: '/usr/bin/ghostty',
      launch: { command: '/usr/bin/ghostty', args: ['--working-directory={path}'] },
      icon: { kind: 'desktop', desktopId: 'com.mitchellh.ghostty.desktop' },
    })
  })

  it('TryExec 陈旧 → 落回 Exec 的绝对路径（最终校验点在本层）', async () => {
    const entryPath = '/usr/share/applications/qoder.desktop'
    const { internals, calls } = createHarness({
      platform: 'linux',
      files: [entryPath, '/opt/qoder/qoder'],
      readable: {
        [entryPath]: desktopEntry(['Exec="/opt/qoder/qoder" %F', 'TryExec=/opt/qoder/qoder-stale']),
      },
      env: LINUX_ENV,
    })

    const result = await createEditorLocator(internals).resolve('qoder')

    // 反证点：以 TryExec 为准且不校验存在性时，resolved 会变成 -stale 那个路径。
    expectHit(result, {
      id: 'qoder',
      resolved: '/opt/qoder/qoder',
      launch: { command: '/opt/qoder/qoder', args: ['{path}'] },
      icon: { kind: 'desktop', desktopId: 'qoder.desktop' },
    })
    expect(calls.resolveExecutable).toEqual([])
  })

  it('Exec 是裸命令 → 走命令行解析，图标仍是 desktop', async () => {
    const entryPath = '/usr/share/applications/cursor.desktop'
    const { internals, calls } = createHarness({
      platform: 'linux',
      files: [entryPath],
      readable: { [entryPath]: desktopEntry(['Exec=cursor %f']) },
      executables: { cursor: '/usr/bin/cursor' },
      env: LINUX_ENV,
    })

    const result = await createEditorLocator(internals).resolve('cursor')

    expectHit(result, {
      id: 'cursor',
      resolved: '/usr/bin/cursor',
      launch: { command: '/usr/bin/cursor', args: ['{path}'] },
      icon: { kind: 'desktop', desktopId: 'cursor.desktop' },
    })
    expect(calls.resolveExecutable).toEqual(['cursor'])
  })

  it('命令行命中 → 命令解析结果即启动命令', async () => {
    const { internals } = createHarness({
      platform: 'linux',
      executables: { kitty: '/usr/bin/kitty' },
      env: LINUX_ENV,
    })

    const result = await createEditorLocator(internals).resolve('kitty')

    expectHit(result, {
      id: 'kitty',
      resolved: '/usr/bin/kitty',
      launch: { command: '/usr/bin/kitty', args: ['--directory', '{path}'] },
      icon: { kind: 'executable', path: '/usr/bin/kitty' },
    })
  })

  it('目录扫描：/opt 下多版本按数值降序取最新', async () => {
    const newest = '/opt/idea-2024.10/bin/idea.sh'
    const older = '/opt/idea-2024.1/bin/idea.sh'
    const { internals } = createHarness({
      platform: 'linux',
      dirs: { '/opt': ['idea-2024.1', 'idea-2024.10', 'idea-plugin-cache'] },
      files: [newest, older],
      env: LINUX_ENV,
    })

    const result = await createEditorLocator(internals).resolve('intellij')

    // 反证点：字符串字典序比较会选 older（'2024.10' < '2024.9'）；无版本后缀的 'idea-plugin-cache' 不得入选。
    expectHit(result, {
      id: 'intellij',
      resolved: newest,
      launch: { command: newest, args: ['{path}'] },
      icon: { kind: 'executable', path: newest },
    })
  })

  it('启动项与命令行并存 → 启动项赢，不再解析命令', async () => {
    const entryPath = '/usr/share/applications/code.desktop'
    const { internals, calls } = createHarness({
      platform: 'linux',
      files: [entryPath, '/usr/share/code/code'],
      readable: { [entryPath]: desktopEntry(['Exec=/usr/share/code/code %F']) },
      executables: { code: '/usr/bin/code' },
      env: LINUX_ENV,
    })

    const result = await createEditorLocator(internals).resolve('vscode')

    // 反证点：先跑全链再择一（或倒序取链）时 resolved 会是 /usr/bin/code。
    expectHit(result, {
      id: 'vscode',
      resolved: '/usr/share/code/code',
      launch: { command: '/usr/share/code/code', args: ['{path}'] },
      icon: { kind: 'desktop', desktopId: 'code.desktop' },
    })
    expect(calls.resolveExecutable).toEqual([])
  })

  it('全链落空 → 失败，且 tried 按链序记录两类目标', async () => {
    const { internals } = createHarness({ platform: 'linux', env: LINUX_ENV })

    const result = await createEditorLocator(internals).resolve('ghostty')

    // 反证点：链序写了反的（命令行先于启动项）时 tried 顺序反转。
    expect(result).toEqual({ ok: false, tried: ['com.mitchellh.ghostty.desktop', 'ghostty'] })
  })
})

describe('跨平台不变量：未安装平台不误判、单条抛错不吃其余来源', () => {
  it('注入非三平台（freebsd）→ 失败且零探测，不探宿主真实系统', async () => {
    const { internals, calls } = createHarness({ platform: 'freebsd', files: ['/Applications/Visual Studio Code.app'] })

    const locator = createEditorLocator(internals)

    expect(await locator.resolve('vscode')).toEqual({ ok: false, tried: [] })
    expect(await locator.resolve('xcode')).toEqual({ ok: false, tried: [] })
    // 反证点：任何一条链在未声明平台上被「探一下看看」都会留下调用记录。
    expectNoProbes(calls)
  })

  it('本平台未声明的行 → 失败且零探测（darwin-only 的 iterm 在 win32）', async () => {
    const { internals, calls } = createHarness({
      platform: 'win32',
      executables: { iTerm: '/usr/bin/iterm' },
    })

    const result = await createEditorLocator(internals).resolve('iterm')

    // 反证点：把未声明平台当成「空链跑一遍」不会红，但一旦退回通用解析就会探测。
    expect(result).toEqual({ ok: false, tried: [] })
    expectNoProbes(calls)
  })

  it('注册表读取抛错 → 后继 file 候选照常命中（需求 4.1）', async () => {
    const candidate = 'C:/Program Files/Microsoft VS Code/Code.exe'
    const { internals, calls } = createHarness({
      platform: 'win32',
      files: [candidate],
      failing: { run: true },
    })

    const result = await createEditorLocator(internals).resolve('vscode')

    // 反证点：不逐条 catch 时 resolve 直接 reject（本例连断言都跑不到）。
    expectHit(result, {
      id: 'vscode',
      resolved: candidate,
      launch: { command: candidate, args: ['{path}'] },
      icon: { kind: 'executable', path: candidate },
    })
    expect(calls.run).toHaveLength(2)
  })

  it('注册表与目录列举双抛错 → 仍落到命令行（同一链三条失败不吃第四条）', async () => {
    const executable = 'C:/Tools/idea64.exe'
    const { internals } = createHarness({
      platform: 'win32',
      failing: { run: true, readDir: true },
      executables: { idea: executable },
    })

    const result = await createEditorLocator(internals).resolve('intellij')

    // 反证点：任一条抛错被向上放大时本行整链失败（intellij 会不出行）。
    expectHit(result, {
      id: 'intellij',
      resolved: executable,
      launch: { command: executable, args: ['{path}'] },
      icon: { kind: 'executable', path: executable },
    })
  })

  it('同一 pass 两项：一项全败、一项命中，注册表根仍各只查一次', async () => {
    const executable = 'C:/Tools/idea64.exe'
    const { internals, calls } = createHarness({ platform: 'win32', executables: { idea: executable } })
    const locator = createEditorLocator(internals)

    const [vscode, intellij] = await Promise.all([locator.resolve('vscode'), locator.resolve('intellij')])

    // 反证点：两项各建一个 locator 时机器根会被查两次（run 里出现两条同根记录）。
    expect(vscode).toEqual({
      ok: false,
      tried: ['code.exe', 'C:/Program Files/Microsoft VS Code/Code.exe', 'code'],
    })
    expectHit(intellij ?? { ok: false, tried: [] }, {
      id: 'intellij',
      resolved: executable,
      launch: { command: executable, args: ['{path}'] },
      icon: { kind: 'executable', path: executable },
    })
    expect(calls.run.length).toBe(3)
    expect(calls.run.filter((line) => line.includes(APP_PATHS_MACHINE_ROOT))).toHaveLength(1)
  })
})

describe('fixed 定位器：macOS terminal 恒命中（需求 1.4）', () => {
  const TERMINAL_BUNDLE = '/System/Applications/Utilities/Terminal.app'

  it('darwin：不查文件系统直接命中固定应用包，启动形态与图标来源取自该包', async () => {
    const { internals, calls } = createHarness({ platform: 'darwin' })

    const result = await createEditorLocator(internals).resolve('terminal')

    expectHit(result, {
      id: 'terminal',
      resolved: TERMINAL_BUNDLE,
      launch: { command: 'open', args: ['-a', TERMINAL_BUNDLE, '{path}'] },
      icon: { kind: 'app-bundle', path: TERMINAL_BUNDLE },
    })
    expectNoProbes(calls)
  })

  it('win32 / linux：terminal 未声明 → 失败且零探测', async () => {
    for (const platform of ['win32', 'linux'] as const) {
      const { internals, calls } = createHarness({ platform })

      expect(await createEditorLocator(internals).resolve('terminal')).toEqual({ ok: false, tried: [] })
      expectNoProbes(calls)
    }
  })
})
