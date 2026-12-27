import { describe, expect, it } from 'vitest'
import {
  createRegistryView,
  parseRegistryDump,
  type InstallRecord,
  type RegistryInternals,
} from '../../../src/host/behaviors/windows-registry.ts'

const APP_PATHS_MACHINE_DUMP = [
  '',
  'HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths',
  '',
  'HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\code.exe',
  '    (Default)    REG_SZ    C:\\Program Files\\Microsoft VS Code\\Code.exe',
  '    Path    REG_SZ    C:\\Program Files\\Microsoft VS Code',
  '',
  'HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\devenv.exe',
  '    (Default)    REG_SZ    C:\\Program Files\\Microsoft Visual Studio\\devenv.exe',
  '',
].join('\r\n')

const APP_PATHS_USER_DUMP = [
  '',
  'HKEY_CURRENT_USER\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths',
  '',
  'HKEY_CURRENT_USER\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\code.exe',
  '    (默认)    REG_SZ    C:\\Users\\me\\AppData\\Local\\Programs\\Microsoft VS Code\\Code.exe',
  '',
  'HKEY_CURRENT_USER\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\qoder.exe',
  '    (既定)    REG_SZ    C:\\Users\\me\\AppData\\Local\\Programs\\Qoder\\Qoder.exe',
  '    Path    REG_EXPAND_SZ    %LOCALAPPDATA%\\Programs\\Qoder',
  '',
].join('\r\n')

const UNINSTALL_DUMP = [
  '',
  'HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall',
  '',
  'HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Android Studio',
  '    DisplayName    REG_SZ    Android Studio',
  '    DisplayIcon    REG_SZ    C:\\Program Files\\Android\\Android Studio\\bin\\studio64.exe,0',
  '    InstallLocation    REG_SZ    "C:\\Program Files\\Android\\Android Studio\\"',
  '    SystemComponent    REG_DWORD    0x1',
  '    UninstallString    REG_SZ    "C:\\Program Files\\Android\\Android Studio\\uninstall.exe"',
  '',
  'HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\VS Code',
  '    DisplayName    REG_SZ    Microsoft Visual Studio Code (User)',
  '    InstallLocation    REG_SZ    C:\\Users\\me\\AppData\\Local\\Programs\\Microsoft VS Code',
  '',
  'HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Orphan',
  '    InstallLocation    REG_SZ    C:\\Orphan',
  '',
].join('\r\n')

const LOCALIZED_DEFAULT_DUMPS = [
  ['(默认)', 'C:\\Program Files\\Microsoft VS Code\\Code.exe'],
  ['(既定)', 'C:\\Program Files\\Microsoft VS Code\\Code.exe'],
  ['(Standard)', 'C:\\Program Files\\Microsoft VS Code\\Code.exe'],
] as const

interface ViewHarnessOptions {
  dumpFor?: (root: string) => string | undefined
  platform?: NodeJS.Platform
}

interface RunCall {
  readonly command: string
  readonly args: readonly string[]
}

function makeView(options: ViewHarnessOptions = {}) {
  const calls: RunCall[] = []
  const internals: RegistryInternals = {
    platform: options.platform ?? 'win32',
    run: async (command, args) => {
      calls.push({ command, args: [...args] })
      const root = args[1] ?? ''
      const dump = options.dumpFor?.(root)
      if (dump === undefined) throw new Error(`reg.exe query failed: ${root}`)
      return dump
    },
  }
  return { view: createRegistryView(internals), calls }
}

function triRootDump(root: string): string | undefined {
  const isAppPaths = root.includes('App Paths')
  if (isAppPaths && root.includes('HKEY_CURRENT_USER')) return APP_PATHS_USER_DUMP
  if (isAppPaths && root.includes('HKEY_LOCAL_MACHINE')) return APP_PATHS_MACHINE_DUMP
  if (root.includes('Uninstall')) return UNINSTALL_DUMP
  return undefined
}

function machineAppPathsCalls(calls: readonly RunCall[]): readonly RunCall[] {
  return calls.filter((call) => {
    const root = call.args[1] ?? ''
    return root.includes('App Paths') && root.includes('HKEY_LOCAL_MACHINE')
  })
}

function userAppPathsCalls(calls: readonly RunCall[]): readonly RunCall[] {
  return calls.filter((call) => {
    const root = call.args[1] ?? ''
    return root.includes('App Paths') && root.includes('HKEY_CURRENT_USER')
  })
}

function uninstallCalls(calls: readonly RunCall[]): readonly RunCall[] {
  return calls.filter((call) => (call.args[1] ?? '').includes('Uninstall'))
}

describe('parseRegistryDump — reg.exe 文本解析（纯函数、零 IO）', () => {
  it('按类型列切分值名与数据，键路径作完整键保留', () => {
    const dump = parseRegistryDump(UNINSTALL_DUMP)
    const values = dump.get(
      'HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Android Studio',
    )
    expect(values?.get('DisplayName')).toBe('Android Studio')
    expect(values?.get('InstallLocation')).toBe('"C:\\Program Files\\Android\\Android Studio\\"')
    expect(values?.size).toBe(4)
  })

  it('键路径按反斜杠分段：父子键各自成键，互不串值', () => {
    const dump = parseRegistryDump(APP_PATHS_MACHINE_DUMP)
    const root = 'HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths'
    expect(dump.get(root)?.size).toBe(0)
    expect(dump.get(`${root}\\code.exe`)?.get('(Default)')).toBe('C:\\Program Files\\Microsoft VS Code\\Code.exe')
    expect(dump.get(`${root}\\devenv.exe`)?.get('(Default)')).toBe(
      'C:\\Program Files\\Microsoft Visual Studio\\devenv.exe',
    )
  })

  it('CRLF 与 LF 解析结果一致，值不带回车残留', () => {
    const crlf = parseRegistryDump(APP_PATHS_USER_DUMP)
    const lf = parseRegistryDump(APP_PATHS_USER_DUMP.replaceAll('\r\n', '\n'))
    const key = 'HKEY_CURRENT_USER\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\qoder.exe'
    expect(crlf.get(key)?.get('Path')).toBe('%LOCALAPPDATA%\\Programs\\Qoder')
    expect([...crlf.entries()]).toEqual([...lf.entries()])
  })

  it('默认值标签按括号包裹归一：中文 / 日文 / 德文都命中 (Default)', () => {
    for (const [label, expected] of LOCALIZED_DEFAULT_DUMPS) {
      const dump = [
        'HKEY_CURRENT_USER\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\code.exe',
        `    ${label}    REG_SZ    ${expected}`,
        '',
      ].join('\r\n')
      const values = parseRegistryDump(dump).get(
        'HKEY_CURRENT_USER\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\code.exe',
      )
      expect(values?.get('(Default)')).toBe(expected)
      expect(values?.has(label)).toBe(false)
    }
  })

  it('只认 REG_SZ / REG_EXPAND_SZ 列：其它类型丢弃，REG_EXPAND_SZ 保留原文不展开', () => {
    const values = parseRegistryDump(UNINSTALL_DUMP).get(
      'HKEY_LOCAL_MACHINE\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\Uninstall\\Android Studio',
    )
    expect(values?.has('SystemComponent')).toBe(false)
    const userValues = parseRegistryDump(APP_PATHS_USER_DUMP).get(
      'HKEY_CURRENT_USER\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\qoder.exe',
    )
    expect(userValues?.get('Path')).toBe('%LOCALAPPDATA%\\Programs\\Qoder')
  })

  it('值名含空格不被类型列切错', () => {
    const dump = ['HKEY_CURRENT_USER\\SOFTWARE\\Vendor\\App', '    Display Name    REG_SZ    Some Editor', ''].join(
      '\r\n',
    )
    const values = parseRegistryDump(dump).get('HKEY_CURRENT_USER\\SOFTWARE\\Vendor\\App')
    expect(values?.get('Display Name')).toBe('Some Editor')
  })

  it('空文本不抛错，回空表', () => {
    expect(parseRegistryDump('').size).toBe(0)
    expect(parseRegistryDump('\r\n\r\n').size).toBe(0)
  })
})

describe('createRegistryView — 三条根一次 pass', () => {
  it('同一次视图内三条根各只查询一次（两个视图各取两次）', async () => {
    const { view, calls } = makeView({ dumpFor: triRootDump })

    expect((await view.appPathViews()).map((paths) => paths.size)).toEqual([2, 2])
    expect((await view.installRecords()).size).toBe(2)
    expect((await view.appPathViews()).map((paths) => paths.size)).toEqual([2, 2])
    expect((await view.installRecords()).size).toBe(2)

    expect(calls).toHaveLength(3)
    expect(machineAppPathsCalls(calls)).toHaveLength(1)
    expect(userAppPathsCalls(calls)).toHaveLength(1)
    expect(uninstallCalls(calls)).toHaveLength(1)
    for (const call of calls) {
      expect(call.command).toBe('reg.exe')
      expect(call.args[0]).toBe('query')
      expect(call.args[2]).toBe('/s')
    }
  })

  it('未用到的视图不付子进程：只取 App Paths 时卸载记录零查询', async () => {
    const { view, calls } = makeView({ dumpFor: triRootDump })
    await view.appPathViews()
    await view.appPathViews()

    expect(calls).toHaveLength(2)
    expect(uninstallCalls(calls)).toHaveLength(0)
  })

  it('只取安装记录时两条 App Paths 零查询', async () => {
    const { view, calls } = makeView({ dumpFor: triRootDump })
    await view.installRecords()
    await view.installRecords()

    expect(calls).toHaveLength(1)
    expect(machineAppPathsCalls(calls)).toHaveLength(0)
    expect(userAppPathsCalls(calls)).toHaveLength(0)
  })

  it('App Paths 视图按根有序：用户级在前、系统级在后，同键各自保留不互相覆盖（需求 1.1）', async () => {
    const { view } = makeView({ dumpFor: triRootDump })
    const [userPaths, machinePaths, ...rest] = await view.appPathViews()

    // 反证点：合并成单张 Map 时两张视图退化为一张，code.exe 只剩用户级那条（系统级候选被覆盖丢失）。
    expect(rest).toEqual([])
    expect([...userPaths.keys()]).toEqual(['code.exe', 'qoder.exe'])
    expect([...machinePaths.keys()]).toEqual(['code.exe', 'devenv.exe'])
    expect(userPaths.get('code.exe')).toBe('C:\\Users\\me\\AppData\\Local\\Programs\\Microsoft VS Code\\Code.exe')
    expect(machinePaths.get('code.exe')).toBe('C:\\Program Files\\Microsoft VS Code\\Code.exe')
    expect(machinePaths.get('devenv.exe')).toBe('C:\\Program Files\\Microsoft Visual Studio\\devenv.exe')
    expect(userPaths.get('qoder.exe')).toBe('C:\\Users\\me\\AppData\\Local\\Programs\\Qoder\\Qoder.exe')
  })

  it('安装记录：安装目录 + 相对启动器可拼出启动器，图标字段剥索引后缀', async () => {
    const { view } = makeView({ dumpFor: triRootDump })
    const records = await view.installRecords()
    const studio: InstallRecord | undefined = records.get('android studio')

    expect(studio?.displayName).toBe('Android Studio')
    expect(studio?.installLocation).toBe('C:\\Program Files\\Android\\Android Studio')
    expect(`${studio?.installLocation}\\bin\\studio64.exe`).toBe(
      'C:\\Program Files\\Android\\Android Studio\\bin\\studio64.exe',
    )
    expect(studio?.displayIcon).toBe('C:\\Program Files\\Android\\Android Studio\\bin\\studio64.exe')
  })

  it('安装记录：可选字段缺失为 null，缺 DisplayName 的子键不出记录', async () => {
    const { view } = makeView({ dumpFor: triRootDump })
    const records = await view.installRecords()

    expect([...records.keys()]).toEqual(['android studio', 'microsoft visual studio code (user)'])
    expect(records.get('microsoft visual studio code (user)')?.displayIcon).toBeNull()
    expect(records.get('microsoft visual studio code (user)')?.installLocation).toBe(
      'C:\\Users\\me\\AppData\\Local\\Programs\\Microsoft VS Code',
    )
  })

  it('子进程失败：对应视图降级为空表、不抛错、不重试', async () => {
    const { view, calls } = makeView({
      dumpFor: (root) => (root.includes('Uninstall') ? undefined : triRootDump(root)),
    })
    await expect(view.installRecords()).resolves.toStrictEqual(new Map())
    await expect(view.installRecords()).resolves.toStrictEqual(new Map())

    expect(uninstallCalls(calls)).toHaveLength(1)
    await expect(view.appPathViews()).resolves.toHaveLength(2)
  })

  it('非 win32 平台：两视图皆空且零子进程（前置条件不满足即无数据）', async () => {
    for (const platform of ['darwin', 'linux'] as const) {
      const { view, calls } = makeView({ platform, dumpFor: triRootDump })
      await expect(view.appPathViews()).resolves.toStrictEqual([new Map(), new Map()])
      await expect(view.installRecords()).resolves.toStrictEqual(new Map())
      expect(calls).toHaveLength(0)
    }
  })
})
