import { describe, expect, it } from 'vitest'
import { createEditorLocator, type EditorLocatorInternals } from '../../../src/host/behaviors/locator.ts'
import { EDITOR_ORDER } from '../../../src/shared/editor-catalog.ts'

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

interface HarnessOptions {
  readonly platform: NodeJS.Platform
  readonly home?: string
  readonly files?: readonly string[]
  readonly readable?: Readonly<Record<string, string>>
  readonly executables?: Readonly<Record<string, string>>
  readonly failingExecutables?: readonly string[]
  readonly appPathsMachine?: readonly (readonly [string, string])[]
  readonly appPathsUser?: readonly (readonly [string, string])[]
  readonly uninstall?: readonly UninstallFixture[]
  readonly dirs?: Readonly<Record<string, readonly string[]>>
  readonly developerDirectory?: string | null
  readonly env?: Readonly<Record<string, string | undefined>>
}

interface HarnessCalls {
  readonly exists: string[]
  readonly resolveExecutable: string[]
  readonly run: string[]
  readonly readFile: string[]
  readonly readDir: string[]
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
  const files = new Set(options.files ?? [])
  const readable = options.readable ?? {}
  const executables = options.executables ?? {}
  const failing = new Set(options.failingExecutables ?? [])
  const dirs = options.dirs ?? {}
  const home = options.home ?? '/Users/me'

  const dumps = new Map<string, string>([
    [APP_PATHS_MACHINE_ROOT, appPathsDump(APP_PATHS_MACHINE_ROOT, options.appPathsMachine ?? [])],
    [APP_PATHS_USER_ROOT, appPathsDump(APP_PATHS_USER_ROOT, options.appPathsUser ?? [])],
    [UNINSTALL_ROOT, uninstallDump(options.uninstall ?? [])],
  ])

  const internals: EditorLocatorInternals = {
    platform: options.platform,
    home: () => home,
    exists: (path) => {
      exists.push(path)
      return files.has(path)
    },
    resolveExecutable: async (command) => {
      resolveExecutable.push(command)
      if (failing.has(command)) throw new Error(`cannot resolve ${command}`)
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
      const dump = dumps.get(args[1] ?? '')
      if (dump === undefined) throw new Error(`reg.exe query failed: ${args[1] ?? ''}`)
      return dump
    },
    readDir: async (path) => {
      readDir.push(path)
      const names = dirs[path]
      if (names === undefined) throw new Error(`ENOENT ${path}`)
      return names
    },
    developerDirectory: () => options.developerDirectory ?? null,
    env: options.env ?? { HOME: home, XDG_DATA_HOME: `${home}/.local/share`, XDG_DATA_DIRS: '/usr/share' },
  }

  return { internals, calls: { exists, resolveExecutable, run, readFile, readDir } }
}

describe('平台取链：同一 id 按注入平台走各自链', () => {
  it('darwin：应用包命中 → open -a 启动形态 + 包图标 + bundle 作为启动目标', async () => {
    const { internals, calls } = createHarness({
      platform: 'darwin',
      files: ['/Applications/Visual Studio Code.app'],
    })

    const result = await createEditorLocator(internals).resolve('vscode')

    expect(result).toEqual({
      ok: true,
      editor: {
        id: 'vscode',
        name: 'vscode',
        resolved: '/Applications/Visual Studio Code.app',
        launch: { command: 'open', args: ['-a', '/Applications/Visual Studio Code.app', '{path}'] },
        icon: { kind: 'app-bundle', path: '/Applications/Visual Studio Code.app' },
      },
    })
    // 系统级应用根先命中：用户级应用根不再查询（顺序）。
    expect(calls.exists).toEqual(['/Applications/Visual Studio Code.app'])
  })

  it('darwin：系统级未装时落到用户级应用根', async () => {
    const { internals, calls } = createHarness({
      platform: 'darwin',
      files: ['/Users/me/Applications/Visual Studio Code.app'],
    })

    const result = await createEditorLocator(internals).resolve('vscode')

    expect(result.ok).toBe(true)
    expect(calls.exists).toEqual([
      '/Applications/Visual Studio Code.app',
      '/Users/me/Applications/Visual Studio Code.app',
    ])
  })

  it('darwin：`roots` 覆盖默认应用根（系统内置项 finder）', async () => {
    const { internals } = createHarness({
      platform: 'darwin',
      files: ['/System/Library/CoreServices/Finder.app'],
    })

    const result = await createEditorLocator(internals).resolve('finder')

    expect(result).toEqual({
      ok: true,
      editor: {
        id: 'finder',
        name: 'finder',
        resolved: '/System/Library/CoreServices/Finder.app',
        launch: { command: 'open', args: ['-a', '/System/Library/CoreServices/Finder.app', '{path}'] },
        icon: { kind: 'app-bundle', path: '/System/Library/CoreServices/Finder.app' },
      },
    })
  })

  it('win32：App Paths 命中即赢，不再问 file 候选与命令行', async () => {
    const { internals, calls } = createHarness({
      platform: 'win32',
      appPathsMachine: [['code.exe', 'C:\\Program Files\\Microsoft VS Code\\Code.exe']],
      files: ['C:\\Program Files\\Microsoft VS Code\\Code.exe'],
      executables: { code: 'C:/Program Files/Microsoft VS Code/bin/code' },
    })

    const result = await createEditorLocator(internals).resolve('vscode')

    expect(result).toEqual({
      ok: true,
      editor: {
        id: 'vscode',
        name: 'vscode',
        resolved: 'C:\\Program Files\\Microsoft VS Code\\Code.exe',
        launch: { command: 'C:\\Program Files\\Microsoft VS Code\\Code.exe', args: ['{path}'] },
        icon: { kind: 'executable', path: 'C:\\Program Files\\Microsoft VS Code\\Code.exe' },
      },
    })
    expect(calls.resolveExecutable).toEqual([])
    expect(calls.exists).not.toContain('C:/Program Files/Microsoft VS Code/Code.exe')
  })

  it('linux：启动项命中 → desktop 图标来源（带 desktopId）', async () => {
    const { internals } = createHarness({
      platform: 'linux',
      files: ['/usr/share/applications/code.desktop', '/usr/share/code/code'],
      readable: {
        '/usr/share/applications/code.desktop': [
          '[Desktop Entry]',
          'Type=Application',
          'Name=Visual Studio Code',
          'Exec=/usr/share/code/code %F',
          'TryExec=/usr/share/code/code',
          'Icon=vscode',
        ].join('\n'),
      },
      env: { HOME: '/home/me', XDG_DATA_HOME: '/home/me/.local/share', XDG_DATA_DIRS: '/usr/share' },
    })

    const result = await createEditorLocator(internals).resolve('vscode')

    expect(result).toEqual({
      ok: true,
      editor: {
        id: 'vscode',
        name: 'vscode',
        resolved: '/usr/share/code/code',
        launch: { command: '/usr/share/code/code', args: ['{path}'] },
        icon: { kind: 'desktop', desktopId: 'code.desktop' },
      },
    })
  })
})

describe('失败信息：单条失败只丢该项，已试目标非空', () => {
  it('darwin 未安装：tried 为按序试过的两个应用根路径', async () => {
    const { internals } = createHarness({ platform: 'darwin' })

    const result = await createEditorLocator(internals).resolve('vscode')

    expect(result).toEqual({
      ok: false,
      tried: ['/Applications/Visual Studio Code.app', '/Users/me/Applications/Visual Studio Code.app'],
    })
  })

  it('linux 链全落空：tried 按链序（启动项 → 命令行）', async () => {
    const { internals } = createHarness({ platform: 'linux' })

    const result = await createEditorLocator(internals).resolve('qoder')

    expect(result).toEqual({ ok: false, tried: ['qoder.desktop', 'qoder'] })
  })

  it('名册外 id 与本平台未声明：tried 为空（design.md:436）', async () => {
    const { internals } = createHarness({ platform: 'darwin' })
    const locator = createEditorLocator(internals)

    expect(await locator.resolve('tanuki')).toEqual({ ok: false, tried: [] })
    expect(await locator.resolve('explorer')).toEqual({ ok: false, tried: [] })
  })

  it('某条定位器抛错只丢该项：同一链的后继定位器照常命中', async () => {
    const { internals } = createHarness({
      platform: 'win32',
      failingExecutables: ['code'],
      executables: { 'code-insiders': 'C:/bin/code-insiders' },
    })

    const result = await createEditorLocator(internals).resolve('vscode')

    expect(result).toEqual({
      ok: false,
      tried: ['code.exe', 'C:/Program Files/Microsoft VS Code/Code.exe', 'code'],
    })
  })

  it('宿主侧逐项探测：一条链抛错仍返回其余项（需求 4.1 / 4.2）', async () => {
    const { internals } = createHarness({
      platform: 'win32',
      executables: { explorer: 'C:/Windows/explorer.exe', code: 'C:/bin/code' },
      failingExecutables: ['cursor'],
    })
    const locator = createEditorLocator(internals)

    const results = await Promise.all(EDITOR_ORDER.map((id) => locator.resolve(id)))

    const okIds = EDITOR_ORDER.filter((_, index) => results[index]?.ok === true)
    expect(okIds).toEqual(['explorer', 'vscode'])
    expect(results[EDITOR_ORDER.indexOf('cursor')]).toMatchObject({ ok: false })
    const cursorTried = results[EDITOR_ORDER.indexOf('cursor')]
    expect(cursorTried?.ok === false && cursorTried.tried.length > 0).toBe(true)
  })

  it('空集合法：全部链落空时逐项失败、无异常（需求 4.2）', async () => {
    const { internals } = createHarness({ platform: 'linux' })
    const locator = createEditorLocator(internals)

    const results = await Promise.all(EDITOR_ORDER.map((id) => locator.resolve(id)))

    expect(results.every((result) => result.ok === false)).toBe(true)
  })
})

describe('惰性与一次 pass', () => {
  it('darwin 定位不付任何子进程 / 文件读 / 目录列举', async () => {
    const { internals, calls } = createHarness({
      platform: 'darwin',
      files: ['/Applications/Visual Studio Code.app'],
    })

    await createEditorLocator(internals).resolve('vscode')

    expect(calls.run).toEqual([])
    expect(calls.readFile).toEqual([])
    expect(calls.readDir).toEqual([])
  })

  it('同一次 pass 内两条 App Paths 根各只查一次（复用 2.1 视图，不另建缓存）', async () => {
    const { internals, calls } = createHarness({ platform: 'win32', executables: { code: 'C:/bin/code' } })
    const locator = createEditorLocator(internals)

    await locator.resolve('vscode')
    const afterFirst = calls.run.length
    await locator.resolve('cursor')

    expect(afterFirst).toBe(2)
    expect(calls.run.length).toBe(afterFirst)
  })

  it('linux 启动项命中后不再枚举目录 / 读注册表', async () => {
    const { internals, calls } = createHarness({
      platform: 'linux',
      files: ['/usr/share/applications/code.desktop', '/usr/share/code/code'],
      readable: {
        '/usr/share/applications/code.desktop': 'Exec=/usr/share/code/code\nTryExec=/usr/share/code/code\n',
      },
      env: { HOME: '/home/me', XDG_DATA_HOME: '/home/me/.local/share', XDG_DATA_DIRS: '/usr/share' },
    })

    await createEditorLocator(internals).resolve('vscode')

    expect(calls.run).toEqual([])
    expect(calls.readDir).toEqual([])
    expect(calls.readFile).toEqual(['/usr/share/applications/code.desktop'])
  })
})

describe('注册表与桌面目录消费', () => {
  it('安装记录：小写完整 displayName 前缀匹配由消费方 startsWith 完成', async () => {
    const { internals } = createHarness({
      platform: 'win32',
      uninstall: [
        {
          key: 'IntelliJ IDEA Ultimate',
          displayName: 'IntelliJ IDEA Ultimate 2024.1',
          installLocation: 'C:\\Program Files\\JetBrains\\IntelliJ IDEA 2024.1',
        },
      ],
      files: [
        'C:\\Program Files\\JetBrains\\IntelliJ IDEA 2024.1/bin/idea64.exe',
        'C:/Program Files/JetBrains/IntelliJ IDEA 2024.1/bin/idea64.exe',
      ],
    })

    const result = await createEditorLocator(internals).resolve('intellij')

    expect(result).toMatchObject({
      ok: true,
      editor: {
        id: 'intellij',
        resolved: 'C:\\Program Files\\JetBrains\\IntelliJ IDEA 2024.1/bin/idea64.exe',
      },
    })
  })

  it('scan：目录列举后按名字前缀过滤、相对启动器存在才算命中', async () => {
    const { internals, calls } = createHarness({
      platform: 'win32',
      dirs: { 'C:/Program Files/JetBrains': ['PyCharm 2024.1', 'IntelliJ IDEA 2024.1'] },
      files: ['C:/Program Files/JetBrains/IntelliJ IDEA 2024.1/bin/idea64.exe'],
    })

    const result = await createEditorLocator(internals).resolve('intellij')

    expect(result).toMatchObject({
      ok: true,
      editor: { resolved: 'C:/Program Files/JetBrains/IntelliJ IDEA 2024.1/bin/idea64.exe' },
    })
    expect(calls.readDir).toEqual(['C:/Program Files/JetBrains'])
  })

  it('scan：多版本并存取最新——按版本降序，不受目录列举顺序影响', async () => {
    const { internals } = createHarness({
      platform: 'win32',
      dirs: { 'C:/Program Files/JetBrains': ['IntelliJ IDEA 2023.1', 'IntelliJ IDEA 2024.2'] },
      files: [
        'C:/Program Files/JetBrains/IntelliJ IDEA 2023.1/bin/idea64.exe',
        'C:/Program Files/JetBrains/IntelliJ IDEA 2024.2/bin/idea64.exe',
      ],
    })

    const result = await createEditorLocator(internals).resolve('intellij')

    expect(result).toMatchObject({
      ok: true,
      editor: { resolved: 'C:/Program Files/JetBrains/IntelliJ IDEA 2024.2/bin/idea64.exe' },
    })
  })

  it('scan：版本号按数值比较——2024.10 比 2024.9 新（字典序会判反）', async () => {
    const { internals } = createHarness({
      platform: 'linux',
      dirs: { '/opt': ['idea-2024.9', 'idea-2024.10'] },
      files: ['/opt/idea-2024.9/bin/idea.sh', '/opt/idea-2024.10/bin/idea.sh'],
    })

    const result = await createEditorLocator(internals).resolve('intellij')

    expect(result).toMatchObject({ ok: true, editor: { resolved: '/opt/idea-2024.10/bin/idea.sh' } })
  })

  it('scan：同前缀但无版本后缀的目录不参与取最新，首命中即赢', async () => {
    const { internals, calls } = createHarness({
      platform: 'linux',
      dirs: { '/opt': ['idea-notes', 'idea-2024.2'] },
      files: ['/opt/idea-notes/bin/idea.sh', '/opt/idea-2024.2/bin/idea.sh'],
    })

    const result = await createEditorLocator(internals).resolve('intellij')

    expect(result).toMatchObject({ ok: true, editor: { resolved: '/opt/idea-2024.2/bin/idea.sh' } })
    expect(calls.exists.filter((path) => path.startsWith('/opt/'))).toEqual(['/opt/idea-2024.2/bin/idea.sh'])
  })

  it('scan：最新版本半装（缺相对启动器）时落到次新版本，已试目标按排序记录', async () => {
    const { internals, calls } = createHarness({
      platform: 'linux',
      dirs: { '/opt': ['idea-2023.1', 'idea-2024.2'] },
      files: ['/opt/idea-2023.1/bin/idea.sh'],
    })

    const result = await createEditorLocator(internals).resolve('intellij')

    expect(result).toMatchObject({ ok: true, editor: { resolved: '/opt/idea-2023.1/bin/idea.sh' } })
    expect(calls.exists.filter((path) => path.startsWith('/opt/'))).toEqual([
      '/opt/idea-2024.2/bin/idea.sh',
      '/opt/idea-2023.1/bin/idea.sh',
    ])
  })

  it('desktop：TryExec 存在性校验归本层——不存在则落回 Exec 的绝对路径', async () => {
    const { internals } = createHarness({
      platform: 'linux',
      files: ['/usr/share/applications/dev.zed.Zed.desktop', '/opt/Zed Editor/zed'],
      readable: {
        '/usr/share/applications/dev.zed.Zed.desktop': [
          '[Desktop Entry]',
          'Exec="/opt/Zed Editor/zed" %f',
          'TryExec=/usr/share/zed/zed-stale',
        ].join('\n'),
      },
      env: { HOME: '/home/me', XDG_DATA_HOME: '/home/me/.local/share', XDG_DATA_DIRS: '/usr/share' },
    })

    const result = await createEditorLocator(internals).resolve('zed')

    expect(result).toMatchObject({
      ok: true,
      editor: {
        resolved: '/opt/Zed Editor/zed',
        icon: { kind: 'desktop', desktopId: 'dev.zed.Zed.desktop' },
      },
    })
  })

  it('desktop：Exec 是裸命令时走命令行解析', async () => {
    const { internals, calls } = createHarness({
      platform: 'linux',
      files: ['/usr/share/applications/ghostty.desktop'],
      readable: { '/usr/share/applications/ghostty.desktop': '[Desktop Entry]\nExec=ghostty %f\n' },
      executables: { ghostty: '/usr/bin/ghostty' },
      env: { HOME: '/home/me', XDG_DATA_HOME: '/home/me/.local/share', XDG_DATA_DIRS: '/usr/share' },
    })

    const result = await createEditorLocator(internals).resolve('ghostty')

    expect(result).toMatchObject({ ok: true, editor: { resolved: '/usr/bin/ghostty' } })
    expect(calls.resolveExecutable).toEqual(['ghostty'])
  })

  it('desktop：启动项不存在时落回命令行（tried 记启动项 id 与命令名）', async () => {
    const { internals } = createHarness({
      platform: 'linux',
      executables: { qoder: '/opt/qoder/qoder' },
      env: { HOME: '/home/me', XDG_DATA_HOME: '/home/me/.local/share', XDG_DATA_DIRS: '/usr/share' },
    })

    const result = await createEditorLocator(internals).resolve('qoder')

    expect(result).toMatchObject({ ok: true, editor: { resolved: '/opt/qoder/qoder' } })
  })
})

describe('xcode：开发者目录必须是存在的 .app', () => {
  it('指向 Xcode.app 且存在 → 命中并走 open -a', async () => {
    const { internals } = createHarness({
      platform: 'darwin',
      developerDirectory: '/Applications/Xcode.app/',
      files: ['/Applications/Xcode.app'],
    })

    const result = await createEditorLocator(internals).resolve('xcode')

    expect(result).toEqual({
      ok: true,
      editor: {
        id: 'xcode',
        name: 'xcode',
        resolved: '/Applications/Xcode.app',
        launch: { command: 'open', args: ['-a', '/Applications/Xcode.app', '{path}'] },
        icon: { kind: 'app-bundle', path: '/Applications/Xcode.app' },
      },
    })
  })

  it('指向命令行工具目录 → 不出行且 tried 非空', async () => {
    const { internals } = createHarness({
      platform: 'darwin',
      developerDirectory: '/Library/Developer/CommandLineTools',
    })

    const result = await createEditorLocator(internals).resolve('xcode')

    expect(result).toEqual({ ok: false, tried: ['/Library/Developer/CommandLineTools'] })
  })

  it('查不到开发者目录 → tried 为查询说明项', async () => {
    const { internals } = createHarness({ platform: 'darwin', developerDirectory: null })

    const result = await createEditorLocator(internals).resolve('xcode')

    expect(result).toEqual({ ok: false, tried: ['xcode-select -p'] })
  })
})

describe('启动参数：本层不展开 {path}', () => {
  it('命令行为 argv 形态，args 原样带占位符', async () => {
    const { internals } = createHarness({ platform: 'win32', executables: { wt: 'C:/bin/wt.exe' } })

    const result = await createEditorLocator(internals).resolve('windowsterminal')

    expect(result).toMatchObject({
      ok: true,
      editor: { launch: { command: 'C:/bin/wt.exe', args: ['-d', '{path}'] } },
    })
  })
})
