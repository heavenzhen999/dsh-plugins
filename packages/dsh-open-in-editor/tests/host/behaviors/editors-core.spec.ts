import { describe, expect, it } from 'vitest'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { homedir, tmpdir } from 'node:os'
import path from 'node:path'
import type { Context } from '@deepseek-ai/cordis'
import type { OpenErrorCode } from '../../../src/shared/protocol.ts'
import { EDITOR_ORDER, PATH_TOKEN, editorSpecOf } from '../../../src/shared/editor-catalog.ts'
import { EditorLaunchError, makeEditorRuntime, resolveInternals } from '../../../src/host/behaviors/editors.ts'
import type { ResolvedEditor } from '../../../src/host/behaviors/locator.ts'
import { type LaunchOutcome, type LaunchRequest } from '../../../src/host/behaviors/exec.ts'

const VSCODE_BUNDLE = '/Applications/Visual Studio Code.app'

const HOME = '/home/stub'

const CODE_PATH = '/usr/bin/code'

interface HarnessOptions {
  resolve?: (command: string) => Promise<string | null>
  launches?: readonly LaunchOutcome[]
  ssh?: boolean
  platform?: NodeJS.Platform
  existingPaths?: readonly string[]
  developerDirectory?: string | null
  desktopFiles?: Readonly<Record<string, string>>
}

function defaultResolved(command: string): string {
  return `resolved:${command}`
}

function makeHarness(options: HarnessOptions = {}) {
  const probes: string[] = []
  const launched: LaunchRequest[] = []
  const existsChecks: string[] = []
  const runCalls: (readonly string[])[] = []
  const readFiles: string[] = []
  const existing = new Set(options.existingPaths ?? [])
  let developerChecks = 0
  const resolve = options.resolve ?? (async (command: string) => defaultResolved(command))
  const runtime = makeEditorRuntime({} as Context, {
    platform: options.platform ?? 'linux',
    home: () => HOME,
    env: {},
    exists: (target: string) => {
      existsChecks.push(target)
      return existing.has(target)
    },
    developerDirectory: () => {
      developerChecks += 1
      return options.developerDirectory ?? null
    },
    resolveExecutable: async (command: string) => {
      probes.push(command)
      return resolve(command)
    },
    readFile: async (target: string) => {
      readFiles.push(target)
      const text = options.desktopFiles?.[target]
      if (text === undefined) throw new Error(`no such file: ${target}`)
      return text
    },
    run: async (_command: string, args: readonly string[]) => {
      runCalls.push(args)
      throw new Error('no registry dump')
    },
    readDir: async (target: string) => {
      throw new Error(`no such directory: ${target}`)
    },
    launch: async (request: LaunchRequest) => {
      launched.push(request)
      return options.launches?.[launched.length - 1] ?? { ok: true }
    },
    launchedThroughSsh: () => options.ssh === true,
  })
  return { runtime, probes, launched, existsChecks, runCalls, readFiles, developerChecks: () => developerChecks }
}

async function catchLaunchError(
  promise: Promise<unknown>,
  code: OpenErrorCode,
  detail?: Record<string, unknown>,
): Promise<EditorLaunchError> {
  const caught = await promise.then(
    () => undefined,
    (reason: unknown) => reason,
  )
  expect(caught).toBeInstanceOf(EditorLaunchError)
  expect(caught).toMatchObject(detail === undefined ? { code } : { code, detail })
  return caught as EditorLaunchError
}

function findEditor(editors: readonly ResolvedEditor[], id: string): ResolvedEditor | undefined {
  return editors.find((editor) => editor.id === id)
}

function linuxCliIds(): string[] {
  return EDITOR_ORDER.filter((id) => editorSpecOf(id)?.linux?.some((locator) => locator.kind === 'cli'))
}

describe('20 · 探测返回内部结果（启动形态 + 图标来源）', () => {
  it('R1 探测遍历名册全量：走了定位器链的行按名册序给出，链外行不出现', async () => {
    const { runtime } = makeHarness()
    const editors = await runtime.detect()
    expect(editors.map((editor) => editor.id)).toEqual(linuxCliIds())
  })

  it('R2 macOS 命中应用包：内部结果三件齐（启动形态 = 系统按应用包打开，图标来源 = 应用包）', async () => {
    const { runtime, probes } = makeHarness({ platform: 'darwin', existingPaths: [VSCODE_BUNDLE] })
    const vscode = findEditor(await runtime.detect(), 'vscode')
    expect(vscode).toEqual({
      id: 'vscode',
      name: 'vscode',
      resolved: VSCODE_BUNDLE,
      launch: { command: 'open', args: ['-a', VSCODE_BUNDLE, PATH_TOKEN] },
      icon: { kind: 'app-bundle', path: VSCODE_BUNDLE },
    })
    expect(probes).toEqual([])
  })

  it('R3 非 macOS 命中可执行：启动形态 = 直接拉起该可执行，图标来源 = 可执行文件', async () => {
    const { runtime } = makeHarness({
      resolve: async (command: string) => (command === 'code' ? CODE_PATH : null),
    })
    const vscode = findEditor(await runtime.detect(), 'vscode')
    expect(vscode).toEqual({
      id: 'vscode',
      name: 'vscode',
      resolved: CODE_PATH,
      launch: { command: CODE_PATH, args: [PATH_TOKEN] },
      icon: { kind: 'executable', path: CODE_PATH },
    })
  })

  it('R4 单条定位途径抛错只丢该条，不拖垮整表（需求 4.1）', async () => {
    const { runtime, readFiles } = makeHarness({
      resolve: async (command: string) => (command === 'code' ? CODE_PATH : null),
      existingPaths: ['/usr/share/applications/code.desktop'],
    })
    expect(findEditor(await runtime.detect(), 'vscode')?.resolved).toBe(CODE_PATH)
    expect(readFiles).toEqual(['/usr/share/applications/code.desktop'])
  })

  it('R5 解析全败：空表且不抛（需求 4.2）', async () => {
    const { runtime } = makeHarness({
      resolve: async () => {
        throw new Error('resolve boom')
      },
    })
    await expect(runtime.detect()).resolves.toEqual([])
  })

  it('R6 单次 detect 共用一个定位器实例：一轮 pass 内注册表每条根只查一次（3.1 契约）', async () => {
    const { runtime, runCalls } = makeHarness({ platform: 'win32' })
    await runtime.detect()
    expect(runCalls).toHaveLength(3)
    expect(new Set(runCalls.map((args) => args[1])).size).toBe(3)
    await runtime.detect()
    expect(runCalls).toHaveLength(6)
  })
})

describe('21 · launch 启动', () => {
  it('L1 未知 id：entry-not-found + detail.name，不探测不启动', async () => {
    const { runtime, probes, launched } = makeHarness()
    await catchLaunchError(runtime.launch('vim', '/ws'), 'entry-not-found', { name: 'vim' })
    expect(probes).toEqual([])
    expect(launched).toEqual([])
  })

  it('L2 macOS 命中应用包：启动形态为「系统按应用包打开」，参数按工作区路径展开（需求 5.2）', async () => {
    const bundle = VSCODE_BUNDLE
    const { runtime, launched } = makeHarness({ platform: 'darwin', existingPaths: [bundle] })
    await expect(runtime.launch('vscode', '/ws/a')).resolves.toEqual({
      ok: true,
      editorId: 'vscode',
      resolved: bundle,
      cwd: '/ws/a',
    })
    expect(launched).toEqual([{ command: 'open', args: ['-a', bundle, '/ws/a'], cwd: '/ws/a' }])
  })

  it('L2b macOS terminal（fixed 定位）：open -a 固定应用包并传入工作区路径（需求 1.4）', async () => {
    const bundle = '/System/Applications/Utilities/Terminal.app'
    const { runtime, launched, existsChecks } = makeHarness({ platform: 'darwin' })
    await expect(runtime.launch('terminal', '/ws/terminal')).resolves.toEqual({
      ok: true,
      editorId: 'terminal',
      resolved: bundle,
      cwd: '/ws/terminal',
    })
    expect(launched).toEqual([{ command: 'open', args: ['-a', bundle, '/ws/terminal'], cwd: '/ws/terminal' }])
    expect(existsChecks).not.toContain(bundle)
  })

  it('L3 非 macOS：直接拉起定位到的可执行，参数按工作区路径展开（需求 5.1）', async () => {
    const { runtime, launched } = makeHarness({
      resolve: async (command: string) => (command === 'code' ? CODE_PATH : null),
    })
    await expect(runtime.launch('vscode', '/ws/b')).resolves.toEqual({
      ok: true,
      editorId: 'vscode',
      resolved: CODE_PATH,
      cwd: '/ws/b',
    })
    expect(launched).toEqual([{ command: CODE_PATH, args: ['/ws/b'], cwd: '/ws/b' }])
  })

  it('L4 名册模板的占位符逐字展开：`$&` 与 `$$` 不被当成替换模式（不回流、不丢 `$`）', async () => {
    const { runtime, launched } = makeHarness()
    await runtime.launch('ghostty', '/ws/a$&b')
    await runtime.launch('ghostty', '/ws/a$$b')
    expect(launched.map((request) => request.args)).toEqual([
      ['--working-directory=/ws/a$&b'],
      ['--working-directory=/ws/a$$b'],
    ])
  })

  it('L5 SSH 会话：launch-failed（reason=ssh-session），判定先于任何解析（需求 5.4）', async () => {
    const { runtime, probes, existsChecks, developerChecks, launched } = makeHarness({
      platform: 'darwin',
      ssh: true,
    })
    await catchLaunchError(runtime.launch('vscode', '/ws'), 'launch-failed', { reason: 'ssh-session' })
    expect(probes).toEqual([])
    expect(existsChecks).toEqual([])
    expect(developerChecks()).toBe(0)
    expect(launched).toEqual([])
  })

  it('L6 解析全败：command-not-found + detail.tried = 该行链上已试目标（非空，需求 5.6）', async () => {
    const { runtime, launched } = makeHarness({ platform: 'darwin' })
    const error = await catchLaunchError(runtime.launch('vscode', '/ws/f'), 'command-not-found', {
      tried: [VSCODE_BUNDLE, `${HOME}/Applications/Visual Studio Code.app`],
    })
    expect(error.detail?.tried?.length).toBeGreaterThan(0)
    expect(launched).toEqual([])
  })

  it('L7 观察窗早退：launch-failed 携带 exitCode 与 stderr 摘要', async () => {
    const { runtime, launched } = makeHarness({
      launches: [{ ok: false, failure: { kind: 'exit', exitCode: 3, stderr: 'boom\n' } }],
    })
    await catchLaunchError(runtime.launch('ghostty', '/ws'), 'launch-failed', { exitCode: 3, stderr: 'boom\n' })
    expect(launched).toHaveLength(1)
  })

  it('L8 spawn ENOENT：启动目标可能陈旧 → command-not-found，detail.tried = 已发出的命令', async () => {
    const { runtime } = makeHarness({
      launches: [{ ok: false, failure: { kind: 'spawn', reason: 'spawn ENOENT', code: 'ENOENT' } }],
    })
    await catchLaunchError(runtime.launch('vscode', '/ws'), 'command-not-found', {
      tried: [defaultResolved('code')],
    })
  })

  it('L9 spawn 失败（非 ENOENT）：spawn-failed，detail.reason 透传', async () => {
    const { runtime } = makeHarness({
      launches: [{ ok: false, failure: { kind: 'spawn', reason: 'spawn EACCES' } }],
    })
    await catchLaunchError(runtime.launch('ghostty', '/ws'), 'spawn-failed', { reason: 'spawn EACCES' })
  })
})

describe('22 · iconSourceOf 图标来源', () => {
  it('I1 已装回定位结果的图标来源（macOS = 应用包，其余 = 可执行）', async () => {
    const darwin = makeHarness({ platform: 'darwin', existingPaths: [VSCODE_BUNDLE] })
    await expect(darwin.runtime.iconSourceOf('vscode')).resolves.toEqual({
      kind: 'app-bundle',
      path: VSCODE_BUNDLE,
    })
    const linux = makeHarness({ resolve: async (command: string) => (command === 'code' ? CODE_PATH : null) })
    await expect(linux.runtime.iconSourceOf('vscode')).resolves.toEqual({
      kind: 'executable',
      path: CODE_PATH,
    })
  })

  it('I2 未装与名册外一律 null（供 IconStore 回兜底图形）', async () => {
    const { runtime } = makeHarness({ platform: 'darwin' })
    await expect(runtime.iconSourceOf('vscode')).resolves.toBeNull()
    await expect(runtime.iconSourceOf('vim')).resolves.toBeNull()
  })
})

describe('宿主注入面缺省（读文件 / 带输出子进程 / 用户主目录）', () => {
  it('未注入时三项都落在真实系统能力上：读真文件、跑真子进程、取真实主目录', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'oie-internals-'))
    try {
      const file = path.join(dir, 'editor.desktop')
      const text = '[Desktop Entry]\nTryExec=/opt/ed\nExec=/opt/ed %f\n'
      await writeFile(file, text, 'utf8')
      const internals = resolveInternals()
      await expect(internals.readFile(file)).resolves.toBe(text)
      await expect(internals.run(process.execPath, ['-e', 'process.stdout.write("dump")'])).resolves.toBe('dump')
      expect(internals.home()).toBe(homedir())
      expect(path.isAbsolute(internals.home())).toBe(true)
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('替身逐项替换：注入的项原样保留，未注入的项仍取真实缺省', async () => {
    const dir = await mkdtemp(path.join(tmpdir(), 'oie-internals-'))
    try {
      const file = path.join(dir, 'registry.txt')
      await writeFile(file, 'REG_SZ', 'utf8')
      const stubRun = async (): Promise<string> => 'stub-stdout'
      const partial = resolveInternals({ platform: 'linux', home: () => '/home/stub', run: stubRun })
      expect(partial.run).toBe(stubRun)
      expect(partial.home()).toBe('/home/stub')
      expect(partial.platform).toBe('linux')
      await expect(partial.readFile(file)).resolves.toBe('REG_SZ')
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('失败即抛、不吞：读不存在的文件与非零退出的子进程都 reject（交由调用方逐条 catch）', async () => {
    const internals = resolveInternals()
    await expect(internals.readFile(path.join(tmpdir(), 'oie-no-such-dir', 'nope.txt'))).rejects.toThrow()
    await expect(internals.run(process.execPath, ['-e', 'process.exit(3)'])).rejects.toThrow()
  })
})
