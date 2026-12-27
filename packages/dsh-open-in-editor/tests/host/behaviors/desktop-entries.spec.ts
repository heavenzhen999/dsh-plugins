import { describe, expect, it } from 'vitest'
import {
  createDesktopIndex,
  executableOf,
  findDesktopEntry,
  parseDesktopEntry,
  xdgDataDirectories,
  type DesktopEntriesInternals,
  type DesktopEntry,
} from '../../../src/host/behaviors/desktop-entries.ts'

const CODE_DESKTOP = [
  '[Desktop Entry]',
  'Type=Application',
  'Name=Visual Studio Code',
  'Exec=/usr/share/code/code --unity-launch %F',
  'TryExec=/usr/share/code/code',
  'Icon=vscode',
  'MimeType=text/plain;',
  '',
  '[Desktop Action new-window]',
  'Name=New Window',
  'Exec=/usr/share/code/code --new-window %U',
  '',
].join('\n')

const ZED_DESKTOP = [
  '[Desktop Entry]',
  'Type=Application',
  'Name=Zed',
  'Exec="/opt/Zed Editor/zed" %f',
  'Icon=/opt/Zed Editor/zed.png',
  '',
].join('\n')

const PLACEHOLDER_CODES = ['%f', '%F', '%u', '%U'] as const

interface IndexHarnessOptions {
  dirs?: readonly string[]
  files?: Readonly<Record<string, string>>
  unreadable?: readonly string[]
}

function makeIndex(options: IndexHarnessOptions = {}) {
  const existsCalls: string[] = []
  const readCalls: string[] = []
  const files = options.files ?? {}
  const unreadable = new Set(options.unreadable ?? [])
  const internals: DesktopEntriesInternals = {
    dirs: options.dirs ?? ['/usr/share'],
    exists: (path) => {
      existsCalls.push(path)
      return path in files
    },
    readFile: async (path) => {
      readCalls.push(path)
      const text = files[path]
      if (text === undefined || unreadable.has(path)) throw new Error(`ENOENT: ${path}`)
      return text
    },
  }
  return { index: createDesktopIndex(internals), existsCalls, readCalls }
}

function desktopPathOf(dir: string, desktopId: string): string {
  return `${dir}/applications/${desktopId}`
}

describe('parseDesktopEntry — .desktop 文本解析（纯函数、零 IO）', () => {
  it('只取 Exec / TryExec / Icon：其它键与 Desktop Action 组都不进结果', () => {
    const entry = parseDesktopEntry(CODE_DESKTOP)

    expect(entry.exec).toBe('/usr/share/code/code')
    expect(entry.tryExec).toBe('/usr/share/code/code')
    expect(entry.icon).toBe('vscode')
    expect(Object.keys(entry).sort()).toEqual(['exec', 'icon', 'tryExec'])
  })

  it('引号包裹的可执行路径：引号内的空格不当作参数分隔符', () => {
    const entry = parseDesktopEntry(ZED_DESKTOP)
    expect(entry.exec).toBe('/opt/Zed Editor/zed')
    expect(entry.icon).toBe('/opt/Zed Editor/zed.png')
  })

  it('引号内的转义双引号与反斜杠按桌面规范还原', () => {
    const text = ['[Desktop Entry]', 'Exec="/opt/My \\"Quoted\\" App/editor" %U', ''].join('\n')
    expect(parseDesktopEntry(text).exec).toBe('/opt/My "Quoted" App/editor')
  })

  it('四种占位符 %f / %F / %u / %U 都不残留在可执行字段里', () => {
    for (const code of PLACEHOLDER_CODES) {
      const plain = ['[Desktop Entry]', `Exec=/opt/ed ${code}`, ''].join('\n')
      expect(parseDesktopEntry(plain).exec).toBe('/opt/ed')

      const quoted = ['[Desktop Entry]', `Exec="/opt/My Editor/ed" ${code}`, ''].join('\n')
      expect(parseDesktopEntry(quoted).exec).toBe('/opt/My Editor/ed')
    }
  })

  it('%% 还原为字面百分号，不当字段码剥除', () => {
    const text = ['[Desktop Entry]', 'Exec="/opt/100%%/editor" %f', ''].join('\n')
    expect(parseDesktopEntry(text).exec).toBe('/opt/100%/editor')
  })

  it('env 前缀：剥掉 env 与其后的变量赋值，取真正的可执行', () => {
    const cases: readonly (readonly [string, string])[] = [
      ['Exec=env ELECTRON_RUN_AS_NODE=1 GDK_BACKEND=x11 /opt/ed %U', '/opt/ed'],
      ['Exec=/usr/bin/env LANG=ja_JP.UTF-8 /opt/ed %f', '/opt/ed'],
      ['Exec=env /opt/ed %F', '/opt/ed'],
    ]
    for (const [execLine, expected] of cases) {
      expect(parseDesktopEntry(['[Desktop Entry]', execLine, ''].join('\n')).exec).toBe(expected)
    }
  })

  it('重复键后者覆盖前者（同一组内自下而上取最后一次）', () => {
    const text = ['[Desktop Entry]', 'Exec=/opt/first', 'Exec=/opt/second %u', ''].join('\n')
    expect(parseDesktopEntry(text).exec).toBe('/opt/second')
  })

  it('字段名大小写不敏感：小写 exec / tryexec / icon 同样取到', () => {
    const text = ['[Desktop Entry]', 'exec=/opt/lower-ed', 'tryexec=/opt/lower-ed', 'icon=lower-icon', ''].join('\n')
    expect(parseDesktopEntry(text)).toStrictEqual({
      exec: '/opt/lower-ed',
      tryExec: '/opt/lower-ed',
      icon: 'lower-icon',
    })
  })

  it('不可解析 / 缺字段 / 空值 → 三个字段皆 null，不抛错', () => {
    const missing: DesktopEntry = { exec: null, tryExec: null, icon: null }
    expect(parseDesktopEntry('')).toStrictEqual(missing)
    expect(parseDesktopEntry('[Desktop Entry]\nName=Only Name\n')).toStrictEqual(missing)
    expect(parseDesktopEntry('[Desktop Entry]\nExec=\nTryExec=\nIcon=\n')).toStrictEqual(missing)
    expect(parseDesktopEntry('# 注释\n[Desktop Entry]\nExec=%f\n')).toStrictEqual(missing)
  })

  it('TryExec 与 Icon 分别独立解析：TryExec 缺失不影响 Exec', () => {
    const text = ['[Desktop Entry]', 'Exec="/opt/My Editor/ed" %f', 'Icon=my-icon', ''].join('\n')
    const entry = parseDesktopEntry(text)
    expect(entry.exec).toBe('/opt/My Editor/ed')
    expect(entry.tryExec).toBeNull()
    expect(entry.icon).toBe('my-icon')
  })
})

describe('executableOf — 先 TryExec 后 Exec', () => {
  it('TryExec 存在时取 TryExec，否则回落 Exec，两者皆无回 null', () => {
    expect(executableOf({ exec: '/opt/from-exec', tryExec: '/opt/from-tryexec', icon: null })).toBe('/opt/from-tryexec')
    expect(executableOf({ exec: '/opt/from-exec', tryExec: null, icon: null })).toBe('/opt/from-exec')
    expect(executableOf({ exec: null, tryExec: null, icon: 'only-icon' })).toBeNull()
  })
})

describe('xdgDataDirectories — XDG_DATA_HOME → XDG_DATA_DIRS', () => {
  it('全缺省：跳过用户级数据目录（无 HOME）、落 /usr/local/share 与 /usr/share', () => {
    expect(xdgDataDirectories({})).toStrictEqual(['/usr/local/share', '/usr/share'])
  })

  it('XDG_DATA_HOME 未设时用 ~/.local/share（HOME 由 env 给出）', () => {
    expect(xdgDataDirectories({ HOME: '/home/me' })).toStrictEqual([
      '/home/me/.local/share',
      '/usr/local/share',
      '/usr/share',
    ])
  })

  it('优先级：XDG_DATA_HOME 在 XDG_DATA_DIRS 各项之前', () => {
    expect(
      xdgDataDirectories({ HOME: '/home/me', XDG_DATA_HOME: '/opt/home-share', XDG_DATA_DIRS: '/opt/a:/opt/b' }),
    ).toStrictEqual(['/opt/home-share', '/opt/a', '/opt/b'])
  })

  it('XDG_DATA_DIRS 按冒号拆分，空条目与相对路径被忽略', () => {
    expect(
      xdgDataDirectories({ HOME: '/home/me', XDG_DATA_DIRS: '/opt/a::relative/dir:/usr/local/share:' }),
    ).toStrictEqual(['/home/me/.local/share', '/opt/a', '/usr/local/share'])
  })

  it('XDG_DATA_HOME 为相对路径视同未设（回落到 ~/.local/share）', () => {
    expect(xdgDataDirectories({ HOME: '/home/me', XDG_DATA_HOME: 'relative/share' })).toStrictEqual([
      '/home/me/.local/share',
      '/usr/local/share',
      '/usr/share',
    ])
  })

  it('XDG_DATA_DIRS 为空串视同未设（回落到两个系统目录）', () => {
    expect(xdgDataDirectories({ HOME: '/home/me', XDG_DATA_DIRS: '   ' })).toStrictEqual([
      '/home/me/.local/share',
      '/usr/local/share',
      '/usr/share',
    ])
  })
})

describe('findDesktopEntry — 目录优先级首个命中即赢', () => {
  const dirs = ['/usr/local/share', '/usr/share'] as const

  it('高优先级目录命中即停止探测，不再看后续目录', async () => {
    const probed: string[] = []
    const high = desktopPathOf('/usr/local/share', 'code.desktop')
    const path = await findDesktopEntry('code.desktop', dirs, (candidate) => {
      probed.push(candidate)
      return candidate === high
    })

    expect(path).toBe(high)
    expect(probed).toStrictEqual([high])
  })

  it('高优先级未命中时落到低优先级（顺序即优先级）', async () => {
    const probed: string[] = []
    const low = desktopPathOf('/usr/share', 'code.desktop')
    const path = await findDesktopEntry('code.desktop', dirs, (candidate) => {
      probed.push(candidate)
      return candidate === low
    })

    expect(path).toBe(low)
    expect(probed).toStrictEqual([desktopPathOf('/usr/local/share', 'code.desktop'), low])
  })

  it('全未命中回 null，且每个目录各探测一次', async () => {
    const probed: string[] = []
    const path = await findDesktopEntry('missing.desktop', dirs, (candidate) => {
      probed.push(candidate)
      return false
    })

    expect(path).toBeNull()
    expect(probed).toStrictEqual(dirs.map((dir) => desktopPathOf(dir, 'missing.desktop')))
  })
})

describe('createDesktopIndex — 一轮探测内只枚举一次', () => {
  it('同一 desktopId 重复取：目录探测与文件读取各只一次，之后零 IO', async () => {
    const { index, existsCalls, readCalls } = makeIndex({
      dirs: ['/usr/local/share', '/usr/share'],
      files: { [desktopPathOf('/usr/share', 'code.desktop')]: CODE_DESKTOP },
    })

    const first = await index.entryOf('code.desktop')
    const again = await index.entryOf('code.desktop')
    const path = await index.pathOf('code.desktop')

    expect(first?.exec).toBe('/usr/share/code/code')
    expect(again).toBe(first)
    expect(path).toBe(desktopPathOf('/usr/share', 'code.desktop'))
    expect(existsCalls).toStrictEqual([
      desktopPathOf('/usr/local/share', 'code.desktop'),
      desktopPathOf('/usr/share', 'code.desktop'),
    ])
    expect(readCalls).toStrictEqual([desktopPathOf('/usr/share', 'code.desktop')])
  })

  it('多目录同 id：取高优先级那份的字段（索引继承目录优先级）', async () => {
    const { index } = makeIndex({
      dirs: ['/opt/high', '/opt/low'],
      files: {
        [desktopPathOf('/opt/high', 'code.desktop')]: '[Desktop Entry]\nExec=/opt/high/code\nIcon=high-icon\n',
        [desktopPathOf('/opt/low', 'code.desktop')]: '[Desktop Entry]\nExec=/opt/low/code\nIcon=low-icon\n',
      },
    })

    const entry = await index.entryOf('code.desktop')
    expect(entry?.exec).toBe('/opt/high/code')
    expect(entry?.icon).toBe('high-icon')
  })

  it('不同 desktopId 各自独立解析，互不串值', async () => {
    const { index, readCalls } = makeIndex({
      dirs: ['/usr/share'],
      files: {
        [desktopPathOf('/usr/share', 'code.desktop')]: CODE_DESKTOP,
        [desktopPathOf('/usr/share', 'dev.zed.Zed.desktop')]: ZED_DESKTOP,
      },
    })

    expect((await index.entryOf('code.desktop'))?.exec).toBe('/usr/share/code/code')
    expect((await index.entryOf('dev.zed.Zed.desktop'))?.exec).toBe('/opt/Zed Editor/zed')
    expect(readCalls).toHaveLength(2)
  })

  it('未命中：entryOf 与 pathOf 皆 null，且同一 id 只探测一轮', async () => {
    const { index, existsCalls } = makeIndex({ dirs: ['/usr/share'], files: {} })

    expect(await index.entryOf('nope.desktop')).toBeNull()
    expect(await index.pathOf('nope.desktop')).toBeNull()
    expect(existsCalls).toStrictEqual([desktopPathOf('/usr/share', 'nope.desktop')])
  })

  it('读取失败：entryOf 回 null 且不抛错，pathOf 仍给出该路径；失败不重试', async () => {
    const unreadablePath = desktopPathOf('/usr/share', 'code.desktop')
    const { index, readCalls } = makeIndex({
      dirs: ['/usr/share'],
      files: { [unreadablePath]: CODE_DESKTOP },
      unreadable: [unreadablePath],
    })

    await expect(index.entryOf('code.desktop')).resolves.toBeNull()
    await expect(index.entryOf('code.desktop')).resolves.toBeNull()
    await expect(index.pathOf('code.desktop')).resolves.toBe(unreadablePath)
    expect(readCalls).toStrictEqual([unreadablePath])
  })
})
