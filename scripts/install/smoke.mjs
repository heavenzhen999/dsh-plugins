#!/usr/bin/env node
/**
 * 启动冒烟（根 `package.json` 的 `smoke`）。
 *
 * 在临时 `DSH_HOME` 下建一个 profile，把本仓每个插件包的 bundle 挂进
 * `dsh.profile.bundles`，然后真正 boot 一次 web 服务：断言每个插件条目都激活、
 * 服务打印出可访问的 URL、启动日志里没有加载失败。
 *
 * **为什么不写「启动成功即过」**：dsh 对插件的 import 失败只降级为 warning 并继续
 * 启动（`dsh: warning: N entry did not activate` + `<包名>: failed to import`），
 * 退出码与 URL 都照旧正常。只看「能不能起来」的冒烟对坏产物没有判别力，判据必须
 * 落在「零未激活条目」上。
 *
 * 前置：PATH 上有 dsh CLI；`lib/` 已构建（`pnpm -r build`）。
 *
 * 本命令**不进 `check:all`**：它依赖仓外的 dsh 可执行文件，只装了本仓 node_modules
 * 的环境没有它。构建与类型检查都看不见上面那条降级，所以它必须能单独跑。
 *
 * @module scripts/install/smoke
 */

import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { hasClientHalf } from '../base/core/repo.mjs'
import { REPO_ROOT, discoverPlugins, ensureDshCli } from '../base/install/shared.mjs'

/** 冒烟用的临时 profile 名。 */
const PROFILE = 'smoke'

/** 每步前缀，输出按步推进，失败即停在该步。 */
const STEP = (index, text) => `[${index}/6] ${text}`

/** 启动到打印 URL 的上限：实测约 1.2 秒，留足冷启动余量。 */
const BOOT_TIMEOUT_MS = 60_000

/** dsh 降级加载的两种文案，任一出现即视为冒烟失败。 */
const DEGRADED = /did not activate|failed to import/i

/** 从启动输出里取第一个可访问 URL。 */
const URL_PATTERN = /https?:\/\/[0-9a-zA-Z.:[\]/?=&_-]+/

/** 冒烟判据不成立时抛出；由最外层统一转成退出码 1 与一行原因。 */
class SmokeFailure extends Error {}

/**
 * 抛出冒烟失败。
 *
 * 不在此处 `process.exit`：调用点外面还有进程组清理与临时目录清理，直接退出会留下
 * 仍在监听端口的孤儿进程。
 * @param {string} message - 失败原因。
 * @returns {never}
 */
function fail(message) {
  throw new SmokeFailure(message)
}

/**
 * 校验每个插件的构建产物齐全。
 *
 * 缺 `lib/index.js` 时 boot 同样只会降级成 warning，故这里先独立断言，让失败点落在
 * 「没构建」而不是「加载失败」——两者的处置完全不同。
 *
 * 产物集按包形态取值（`R-PKG-PUBLISH-FIELDS` / `R-PKG-MINIMAL-NODE`）：`lib/index.js` 是所有插件的必备
 * 宿主侧入口；`lib/client.js` 只有声明了浏览器侧入口（`dsh.client`）的双半区包才有，纯 Node
 * 侧包根本不产该文件，对它硬性要求会让「本包没有浏览器侧产物」被误报成「没构建」。
 * 形态判据读包自身已入库的 `package.json`（不拿 `lib/` 产物反推，否则缺产物时判据自指）。
 * @param {{ dir: string, spec: string, name: string }[]} plugins - 插件包清单。
 */
function assertArtifacts(plugins) {
  const missing = []
  for (const plugin of plugins) {
    const manifest = JSON.parse(readFileSync(join(REPO_ROOT, 'packages', plugin.dir, 'package.json'), 'utf8'))
    const artifacts = hasClientHalf(manifest) ? ['lib/index.js', 'lib/client.js'] : ['lib/index.js']
    for (const artifact of artifacts) {
      if (!existsSync(join(REPO_ROOT, 'packages', plugin.dir, artifact))) {
        missing.push(`packages/${plugin.dir}/${artifact}`)
      }
    }
  }
  if (missing.length > 0) {
    fail(`构建产物缺失（先跑 \`pnpm -r build\`）：${missing.join('、')}`)
  }
  console.log(
    STEP(1, `产物齐全：${plugins.length} 个 bundle 包 × lib/index.js（声明 dsh.client 的双半区包另含 lib/client.js）`),
  )
}

/**
 * 用宿主自带的 web 模板初始化临时 profile。
 * @param {string} home - 临时 DSH_HOME。
 */
function createProfile(home) {
  const result = spawnSync('dsh', ['--profile', PROFILE, '--from-default-profile', 'web', '--dump-config'], {
    cwd: REPO_ROOT,
    env: { ...process.env, DSH_HOME: home },
    encoding: 'utf8',
  })
  if (result.status !== 0) {
    fail(`初始化临时 profile 失败（退出码 ${result.status}）：${(result.stderr ?? '').trim().slice(0, 400)}`)
  }
  console.log(STEP(2, `临时 profile 就绪：${join(home, 'profiles', PROFILE)}`))
}

/**
 * 把插件挂进 profile：写 `dsh.profile.bundles`，并在 profile 的 `node_modules` 下
 * 以符号链接指向仓内包目录。
 *
 * 用软链而不是 `dsh plugin add`：后者要在 profile 里跑一次 pnpm 安装，冒烟只需
 * 「宿主组合时能解析到包」，软链足够，且不会碰网络。
 * @param {string} home - 临时 DSH_HOME。
 * @param {{ dir: string, spec: string, name: string }[]} plugins - 插件包清单。
 */
function linkBundles(home, plugins) {
  const profileDir = join(home, 'profiles', PROFILE)
  const manifestPath = join(profileDir, 'package.json')
  const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'))

  manifest.dsh ??= {}
  manifest.dsh.profile ??= {}
  manifest.dsh.profile.bundles ??= []
  manifest.dsh.profile.bundles.push(...plugins.map((plugin) => plugin.name))
  writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`)

  for (const plugin of plugins) {
    const [scope, short] = plugin.name.split('/')
    if (!scope || !short) fail(`包名不是 <scope>/<name> 形态：${plugin.name}`)
    const scopeDir = join(profileDir, 'node_modules', scope)
    mkdirSync(scopeDir, { recursive: true })
    const linkPath = join(scopeDir, short)
    if (!existsSync(linkPath)) symlinkSync(join(REPO_ROOT, 'packages', plugin.dir), linkPath, 'dir')
  }

  console.log(STEP(3, `bundle 挂载：${plugins.length} 个包已链入 profile`))
}

/**
 * 组合一次配置，断言每个插件的条目都进了 roster。
 *
 * 这一步在真正 boot 之前跑：组合失败（patch 无法应用、engines 不满足）会以退出码
 * 立刻暴露，不必等启动超时。
 * @param {string} home - 临时 DSH_HOME。
 * @param {{ dir: string, spec: string, name: string }[]} plugins - 插件包清单。
 */
function assertComposed(home, plugins) {
  const result = spawnSync('dsh', ['--profile', PROFILE, '--dump-config'], {
    cwd: REPO_ROOT,
    env: { ...process.env, DSH_HOME: home },
    encoding: 'utf8',
  })
  if (result.status !== 0) {
    fail(`profile 组合失败（退出码 ${result.status}）：${(result.stderr ?? '').trim().slice(0, 400)}`)
  }
  const composed = `${result.stdout ?? ''}${result.stderr ?? ''}`
  const absent = plugins
    .map((plugin) => plugin.name.replace('@heavenzhen999/', ''))
    .filter((id) => !composed.includes(id))
  if (absent.length > 0) fail(`组合树里缺少插件条目：${absent.join('、')}`)
  console.log(STEP(4, `组合校验：${plugins.length} 个条目均在 roster 中`))
}

/**
 * 真正 boot 一次 web 服务，返回 URL 与全部输出。
 *
 * `--port 0` 让系统分配空闲端口（不撞本机既有服务），`--no-open` 不拉浏览器。
 * @param {string} home - 临时 DSH_HOME。
 * @returns {Promise<{ url: string, log: string, child: import('node:child_process').ChildProcess }>}
 */
function boot(home) {
  const child = spawn('dsh', ['--profile', PROFILE, '--port', '0', '--no-open'], {
    cwd: REPO_ROOT,
    env: { ...process.env, DSH_HOME: home },
    detached: true,
    stdio: ['ignore', 'pipe', 'pipe'],
  })

  return new Promise((resolve) => {
    let log = ''
    let settled = false
    const finish = (result) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve({ ...result, log, child })
    }
    const scan = (buf) => {
      log += buf.toString()
      const found = log.match(URL_PATTERN)
      if (found) finish({ url: found[0] })
    }
    const timer = setTimeout(() => finish({ url: null }), BOOT_TIMEOUT_MS)
    child.stdout.on('data', scan)
    child.stderr.on('data', scan)
    child.on('close', () => finish({ url: null }))
  })
}

/**
 * 结束子进程组。
 *
 * dsh 会拉起 vite 等子进程，只杀直接子进程会留下仍在监听端口的孤儿，故按进程组发
 * 信号；组内已退出时 `ESRCH` 属预期。先 SIGTERM 给 300ms 收尾时间，再 SIGKILL 兜底。
 * @param {import('node:child_process').ChildProcess} child - boot 起的进程。
 */
async function stop(child) {
  if (!child.pid) return
  try {
    process.kill(-child.pid, 'SIGTERM')
  } catch {
    return
  }
  await new Promise((resolve) => setTimeout(resolve, 300))
  try {
    process.kill(-child.pid, 'SIGKILL')
  } catch {
    // 已在 SIGTERM 后自行退出。
  }
}

/**
 * 断言启动成功且没有条目降级。
 * @param {{ url: string | null, log: string }} booted - boot 结果。
 */
function assertBoot(booted) {
  const degraded = booted.log.split('\n').filter((line) => DEGRADED.test(line))
  if (degraded.length > 0) {
    fail(`有插件条目未激活：${degraded.map((line) => line.trim()).join(' ｜ ')}`)
  }
  if (!booted.url) {
    fail(`启动未打印 URL（${BOOT_TIMEOUT_MS / 1000}s 内）。输出：${booted.log.trim().slice(-600) || '(空)'}`)
  }
  console.log(STEP(5, `服务已启动：${booted.url.replace(/token=.*/, 'token=***')}，零未激活条目`))
}

/**
 * 请求启动时打印的 URL，断言服务真的在响应。
 *
 * 带 token 的根路径返回 303（信任栅栏接受 token 后重定向到 UI）；不带 token 是 401。
 * 两种都说明服务活着，故只判「连接成功且得到 2xx/3xx」，不判具体状态码。
 * @param {string} url - 启动打印的 URL（含 token）。
 */
async function assertReachable(url) {
  const response = await fetch(url, { redirect: 'manual' })
  if (response.status < 200 || response.status >= 400) {
    fail(`根路径返回 ${response.status}，预期 2xx/3xx`)
  }
  console.log(STEP(6, `HTTP 可达：根路径 ${response.status}`))
}

async function main() {
  const version = ensureDshCli()
  console.log(`dsh ${version || '(无版本号)'}；临时 DSH_HOME 与仓内 profile 隔离`)

  const plugins = discoverPlugins()
  if (plugins.length === 0) fail('未发现任何带 `dsh.bundle` 的插件包')

  const home = mkdtempSync(join(tmpdir(), 'dsh-smoke-'))
  try {
    assertArtifacts(plugins)
    createProfile(home)
    linkBundles(home, plugins)
    assertComposed(home, plugins)
    const result = await boot(home)
    try {
      assertBoot(result)
      await assertReachable(result.url)
    } finally {
      await stop(result.child)
    }
  } finally {
    rmSync(home, { recursive: true, force: true })
  }

  console.log(`验证证据：启动冒烟（${plugins.length} 插件真 boot）｜ RC=0 ｜ 失败清单=无`)
}

try {
  await main()
} catch (error) {
  if (error instanceof SmokeFailure) {
    console.error(`冒烟失败：${error.message}`)
    process.exit(1)
  }
  throw error
}
