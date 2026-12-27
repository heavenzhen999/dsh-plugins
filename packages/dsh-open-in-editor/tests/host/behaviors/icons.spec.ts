import { describe, expect, it } from 'vitest'
import type { EditorRuntime } from '../../../src/host/behaviors/editors.ts'
import { makeIconStore, type IconFs, type IconInternals } from '../../../src/host/behaviors/icons.ts'
import type { IconSource } from '../../../src/shared/editor-catalog.ts'

const BUNDLE = '/Applications/Visual Studio Code.app'
const FINDER_BUNDLE = '/System/Library/CoreServices/Finder.app'
const EXE_PATH = '/Program Files/Microsoft VS Code/Code.exe'
const DESKTOP_ID = 'code.desktop'
const DESKTOP_PATH = `/usr/share/applications/${DESKTOP_ID}`
const THEME_PNG = '/usr/share/icons/hicolor/128x128/apps/code.png'
const THEME_SVG = '/usr/share/icons/hicolor/scalable/apps/code.svg'
const LINUX_ENV = { HOME: '/home/user', XDG_DATA_DIRS: '/usr/local/share:/usr/share' } as const
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
const PNG = Buffer.concat([PNG_SIGNATURE, Buffer.from([0x00, 0x00, 0x00, 0x0d])])
const SVG = Buffer.from(
  '<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16">' +
    '<rect width="16" height="16"/></svg>\n',
)

interface HarnessOptions {
  platform?: NodeJS.Platform
  source?: IconSource | null
  iconFile?: string | null
  resources?: readonly string[]
  sipsPng?: Buffer | null
  exePng?: Buffer | null
  files?: Readonly<Record<string, string | Buffer>>
  /** 环境变量（linux 的 XDG 目录与 `HOME`）。 */
  env?: Readonly<Record<string, string | undefined>>
  sourceThrows?: boolean
}

interface CommandCall {
  command: string
  args: readonly string[]
}

function makeHarness(options: HarnessOptions = {}) {
  const platform = options.platform ?? 'darwin'
  const iconFile = options.iconFile === undefined ? 'AppIcon' : options.iconFile
  const resources = options.resources ?? ['AppIcon.icns']
  const sipsPng = options.sipsPng === undefined ? PNG : options.sipsPng
  const exePng = options.exePng === undefined ? PNG : options.exePng
  const calls: CommandCall[] = []
  const removals: string[] = []
  const files = new Map<string, Buffer>()
  const dirs = new Map<string, readonly string[]>([[`${BUNDLE}/Contents/Resources`, resources]])
  for (const [path, content] of Object.entries(options.files ?? {})) {
    files.set(path, typeof content === 'string' ? Buffer.from(content) : content)
  }
  let tempCount = 0
  let sourceCount = 0

  const fs: IconFs = {
    async mkdtemp(prefix) {
      tempCount += 1
      const dir = `/tmp/${prefix}${tempCount}`
      dirs.set(dir, [])
      return dir
    },
    async readFile(path) {
      const bytes = files.get(path)
      if (bytes === undefined) throw new Error(`ENOENT: ${path}`)
      return bytes
    },
    async readdir(path) {
      const entries = dirs.get(path)
      if (entries === undefined) throw new Error(`ENOENT: ${path}`)
      return [...entries]
    },
    exists(path) {
      return files.has(path) || dirs.has(path)
    },
    async remove(path) {
      removals.push(path)
      dirs.delete(path)
      for (const key of [...files.keys()]) {
        if (key.startsWith(`${path}/`)) files.delete(key)
      }
    },
  }
  const run: NonNullable<IconInternals['run']> = async (command, args) => {
    calls.push({ command, args })
    if (command === 'plutil') {
      return iconFile === null ? '{}' : JSON.stringify({ CFBundleIconFile: iconFile })
    }
    if (command === 'sips') {
      if (sipsPng === null) throw new Error('sips: exit 1')
      const out = args[args.indexOf('--out') + 1]
      files.set(out, sipsPng)
      return ''
    }
    if (command === 'powershell') {
      if (exePng === null) throw new Error('powershell: exit 1')
      const out = /\.Save\('([^']+)'/.exec(args[args.length - 1] ?? '')?.[1]
      if (out === undefined) throw new Error('powershell: no output path')
      files.set(out, exePng)
      return ''
    }
    throw new Error(`unexpected command: ${command}`)
  }
  const runtime: Pick<EditorRuntime, 'iconSourceOf'> = {
    async iconSourceOf() {
      sourceCount += 1
      if (options.sourceThrows === true) throw new Error('locate failed')
      return options.source === undefined ? { kind: 'app-bundle', path: BUNDLE } : options.source
    },
  }
  return {
    store: makeIconStore(runtime, { platform, run, fs, env: options.env ?? {} }),
    calls,
    removals,
    files,
    sourceCount: () => sourceCount,
  }
}

function desktopEntry(icon: string | null): string {
  const lines = ['[Desktop Entry]', 'Type=Application', 'Name=Code', 'Exec=code']
  if (icon !== null) lines.push(`Icon=${icon}`)
  return `${lines.join('\n')}\n`
}

describe('图标取用：darwin 应用包 → PNG', () => {
  it('声明存在时读 cfBundleIconFile、补 .icns 后缀并转 128px PNG', async () => {
    const harness = makeHarness({ resources: ['Other.icns'], iconFile: 'AppIcon', sipsPng: PNG })

    const payload = await harness.store.load('vscode')

    expect(payload?.contentType).toBe('image/png')
    expect(payload?.bytes.equals(PNG)).toBe(true)
    expect(harness.calls.map((call) => call.command)).toEqual(['plutil', 'sips'])
    expect(harness.calls[0]?.args).toEqual(['-convert', 'json', '-o', '-', `${BUNDLE}/Contents/Info.plist`])
    expect(harness.calls[1]?.args).toEqual([
      '-s',
      'format',
      'png',
      '-Z',
      '128',
      `${BUNDLE}/Contents/Resources/AppIcon.icns`,
      '--out',
      expect.stringContaining('icon.png'),
    ])
  })

  it('声明值已带 .icns 时不再重复补后缀', async () => {
    const harness = makeHarness({ iconFile: 'AppIcon.icns' })

    await harness.store.load('vscode')

    expect(harness.calls[1]?.args).toContain(`${BUNDLE}/Contents/Resources/AppIcon.icns`)
  })

  it('声明缺失时扫资源目录，取排序后第一个 .icns 并忽略非图标文件', async () => {
    const harness = makeHarness({ iconFile: null, resources: ['readme.txt', 'zeta.icns', 'alpha.icns'] })

    await harness.store.load('vscode')

    expect(harness.calls[1]?.args).toContain(`${BUNDLE}/Contents/Resources/alpha.icns`)
  })

  it('来源不是应用包时回 null，不读包也不起子进程', async () => {
    const harness = makeHarness({ source: { kind: 'executable', path: '/usr/local/bin/code' } })

    await expect(harness.store.load('vscode')).resolves.toBeNull()
    expect(harness.calls).toEqual([])
  })
})

describe('图标取用：win32 可执行 → PNG', () => {
  it('经 PowerShell ExtractAssociatedIcon 取可执行关联图标转 PNG', async () => {
    const harness = makeHarness({ platform: 'win32', source: { kind: 'executable', path: EXE_PATH } })

    const payload = await harness.store.load('vscode')

    expect(payload?.contentType).toBe('image/png')
    expect(payload?.bytes.equals(PNG)).toBe(true)
    expect(harness.calls.map((call) => call.command)).toEqual(['powershell'])
    const script = harness.calls[0]?.args.at(-1) ?? ''
    expect(script).toContain('System.Drawing.Icon')
    expect(script).toContain('ExtractAssociatedIcon')
    expect(script).toContain(EXE_PATH)
    expect(script).toContain('[System.Drawing.Imaging.ImageFormat]::Png')
    expect(harness.removals).toHaveLength(1)
  })

  it('来源不是可执行时回 null，不起子进程', async () => {
    const harness = makeHarness({ platform: 'win32', source: { kind: 'app-bundle', path: BUNDLE } })

    await expect(harness.store.load('vscode')).resolves.toBeNull()
    expect(harness.calls).toEqual([])
  })

  it('提取命令失败回 null 且清掉临时目录', async () => {
    const harness = makeHarness({ platform: 'win32', source: { kind: 'executable', path: EXE_PATH }, exePng: null })

    await expect(harness.store.load('vscode')).resolves.toBeNull()
    expect(harness.removals).toHaveLength(1)
  })

  it('命令成功但产物不是 PNG 时回 null（媒体类型按真实字节）', async () => {
    const harness = makeHarness({
      platform: 'win32',
      source: { kind: 'executable', path: EXE_PATH },
      exePng: Buffer.from('not an icon'),
    })

    await expect(harness.store.load('vscode')).resolves.toBeNull()
  })
})

describe('图标取用：linux 桌面启动项 → PNG / SVG', () => {
  it('Icon 为图标名时在主题目录取 PNG', async () => {
    const harness = makeHarness({
      platform: 'linux',
      source: { kind: 'desktop', desktopId: DESKTOP_ID },
      env: LINUX_ENV,
      files: { [DESKTOP_PATH]: desktopEntry('code'), [THEME_PNG]: PNG },
    })

    const payload = await harness.store.load('vscode')

    expect(payload?.contentType).toBe('image/png')
    expect(payload?.bytes.equals(PNG)).toBe(true)
  })

  it('主题目录只有矢量图时原样返回 SVG 字节与 image/svg+xml', async () => {
    const harness = makeHarness({
      platform: 'linux',
      source: { kind: 'desktop', desktopId: DESKTOP_ID },
      env: LINUX_ENV,
      files: { [DESKTOP_PATH]: desktopEntry('code'), [THEME_SVG]: SVG },
    })

    const payload = await harness.store.load('vscode')

    expect(payload?.contentType).toBe('image/svg+xml')
    expect(payload?.bytes.equals(SVG)).toBe(true)
  })

  it('Icon 为绝对路径时直接读该文件，不查主题目录', async () => {
    const harness = makeHarness({
      platform: 'linux',
      source: { kind: 'desktop', desktopId: DESKTOP_ID },
      env: LINUX_ENV,
      files: { [DESKTOP_PATH]: desktopEntry('/opt/code/icon.png'), '/opt/code/icon.png': PNG, [THEME_PNG]: SVG },
    })

    const payload = await harness.store.load('vscode')

    expect(payload?.contentType).toBe('image/png')
    expect(payload?.bytes.equals(PNG)).toBe(true)
  })

  it('扩展名与真实字节不符时按字节判定媒体类型', async () => {
    const harness = makeHarness({
      platform: 'linux',
      source: { kind: 'desktop', desktopId: DESKTOP_ID },
      env: LINUX_ENV,
      files: { [DESKTOP_PATH]: desktopEntry('/opt/code/icon.png'), '/opt/code/icon.png': SVG },
    })

    const payload = await harness.store.load('vscode')

    expect(payload?.contentType).toBe('image/svg+xml')
    expect(payload?.bytes.equals(SVG)).toBe(true)
  })

  it('主题目录在 XDG 数据目录的 icons/ 下按主题与尺寸查找', async () => {
    const harness = makeHarness({
      platform: 'linux',
      source: { kind: 'desktop', desktopId: DESKTOP_ID },
      env: { ...LINUX_ENV, XDG_DATA_HOME: '/home/user/.local/share' },
      files: {
        '/home/user/.local/share/applications/code.desktop': desktopEntry('code'),
        '/home/user/.local/share/icons/hicolor/64x64/apps/code.png': PNG,
      },
    })

    const payload = await harness.store.load('vscode')

    expect(payload?.bytes.equals(PNG)).toBe(true)
  })

  it('启动项不存在时回 null', async () => {
    const harness = makeHarness({
      platform: 'linux',
      source: { kind: 'desktop', desktopId: DESKTOP_ID },
      env: LINUX_ENV,
    })

    await expect(harness.store.load('vscode')).resolves.toBeNull()
  })

  it('启动项没有 Icon 字段时回 null', async () => {
    const harness = makeHarness({
      platform: 'linux',
      source: { kind: 'desktop', desktopId: DESKTOP_ID },
      env: LINUX_ENV,
      files: { [DESKTOP_PATH]: desktopEntry(null), [THEME_PNG]: PNG },
    })

    await expect(harness.store.load('vscode')).resolves.toBeNull()
  })

  it('图标名在主题目录找不到时回 null', async () => {
    const harness = makeHarness({
      platform: 'linux',
      source: { kind: 'desktop', desktopId: DESKTOP_ID },
      env: LINUX_ENV,
      files: { [DESKTOP_PATH]: desktopEntry('missing') },
    })

    await expect(harness.store.load('vscode')).resolves.toBeNull()
  })

  it('来源不是桌面启动项时回 null', async () => {
    const harness = makeHarness({ platform: 'linux', source: { kind: 'executable', path: '/usr/bin/code' } })

    await expect(harness.store.load('vscode')).resolves.toBeNull()
  })
})

describe('图标取用：不可得一律回 null', () => {
  it('未装（来源为 null）时回 null 且不碰文件系统', async () => {
    const harness = makeHarness({ source: null })

    await expect(harness.store.load('vscode')).resolves.toBeNull()
    expect(harness.calls).toEqual([])
    expect(harness.removals).toEqual([])
  })

  it('包内没有 .icns 时回 null 且不起转换子进程', async () => {
    const harness = makeHarness({ iconFile: null, resources: ['readme.txt'] })

    await expect(harness.store.load('vscode')).resolves.toBeNull()
    expect(harness.calls.some((call) => call.command === 'sips')).toBe(false)
  })

  it('转换失败回 null 且清掉临时目录', async () => {
    const harness = makeHarness({ sipsPng: null })

    await expect(harness.store.load('vscode')).resolves.toBeNull()
    expect(harness.removals).toHaveLength(1)
  })

  it('定位抛错时回 null，不外抛', async () => {
    const harness = makeHarness({ sourceThrows: true })

    await expect(harness.store.load('vscode')).resolves.toBeNull()
  })

  it('平台不支持时回 null，不做定位', async () => {
    const harness = makeHarness({ platform: 'aix' })

    await expect(harness.store.load('vscode')).resolves.toBeNull()
    expect(harness.sourceCount()).toBe(0)
    expect(harness.calls).toEqual([])
  })
})

describe('图标取用：进程内缓存', () => {
  it('同一 id 两次取用只提取一次，回同一份载荷', async () => {
    const harness = makeHarness()

    const first = await harness.store.load('vscode')
    const second = await harness.store.load('vscode')

    expect(first).toBe(second)
    expect(harness.sourceCount()).toBe(1)
    expect(harness.calls.filter((call) => call.command === 'plutil')).toHaveLength(1)
    expect(harness.calls.filter((call) => call.command === 'sips')).toHaveLength(1)
  })

  it('并发请求共享同一次提取', async () => {
    const harness = makeHarness()

    const [first, second] = await Promise.all([harness.store.load('vscode'), harness.store.load('vscode')])

    expect(first).toBe(second)
    expect(harness.calls.filter((call) => call.command === 'sips')).toHaveLength(1)
  })

  it('失败也缓存：再次取用不再重试提取', async () => {
    const harness = makeHarness({ sipsPng: null })

    await expect(harness.store.load('vscode')).resolves.toBeNull()
    await expect(harness.store.load('vscode')).resolves.toBeNull()
    expect(harness.sourceCount()).toBe(1)
    expect(harness.calls.filter((call) => call.command === 'sips')).toHaveLength(1)
  })
})

describe.runIf(process.platform === 'darwin')('图标取用：真实系统应用', () => {
  it('Finder.app 经真实 plutil + sips 得到 128×128 PNG 字节', async () => {
    const runtime: Pick<EditorRuntime, 'iconSourceOf'> = {
      async iconSourceOf() {
        return { kind: 'app-bundle', path: FINDER_BUNDLE }
      },
    }
    const store = makeIconStore(runtime)

    const payload = await store.load('finder')

    expect(payload?.contentType).toBe('image/png')
    expect(payload?.bytes.subarray(0, 8).equals(PNG_SIGNATURE)).toBe(true)
    expect(payload?.bytes.readUInt32BE(16)).toBe(128)
    expect(payload?.bytes.readUInt32BE(20)).toBe(128)
  })
})
