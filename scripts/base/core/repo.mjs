/**
 * `scripts/check-*` 的共享工具：包清单、文件遍历、导入语句解析。
 *
 * 只读仓库，不写文件。所有路径以仓库根为基准、POSIX 分隔。
 *
 * @module scripts/base/core/repo
 */

import { execFileSync, spawnSync } from 'node:child_process'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import { parseImportRecords } from './text.mjs'

/** 仓库根（脚本以 `node x.mjs` 从根启动）。 */
export const REPO_ROOT = resolve(process.cwd())

/** 统一的 POSIX 相对路径。 */
export function rel(abs) {
  return relative(REPO_ROOT, abs).split(sep).join('/')
}

/** 读 JSON。 */
export function readJson(abs) {
  return JSON.parse(readFileSync(abs, 'utf8'))
}

/** 读文本。 */
export function readText(abs) {
  return readFileSync(abs, 'utf8')
}

/** 目录是否存在。 */
export function dirExists(abs) {
  try {
    return statSync(abs).isDirectory()
  } catch {
    return false
  }
}

/** 文件是否存在。 */
export function fileExists(abs) {
  try {
    return statSync(abs).isFile()
  } catch {
    return false
  }
}

/**
 * 递归列出文件（跳过 node_modules / lib / coverage，以及点开头的目录）。
 *
 * @param {string} absDir - 起始目录的绝对路径。
 * @param {(path: string) => boolean} [accept] - 过滤函数（接收 POSIX 相对路径）。
 * @returns {string[]} POSIX 相对路径列表。
 */
export function walk(absDir, accept) {
  /** @type {string[]} */
  const out = []
  const visit = (current) => {
    let entries
    try {
      entries = readdirSync(current, { withFileTypes: true })
    } catch {
      return
    }
    for (const entry of entries) {
      if (entry.name === 'node_modules' || entry.name === 'lib' || entry.name === 'coverage') continue
      if (entry.name.startsWith('.')) continue
      const abs = join(current, entry.name)
      if (entry.isDirectory()) visit(abs)
      else {
        const path = rel(abs)
        if (accept === undefined || accept(path)) out.push(path)
      }
    }
  }
  visit(absDir)
  return out.sort()
}

/**
 * 包清单是否声明了浏览器侧入口（`dsh.client`）。
 *
 * 「包形态」的唯一谓词：`R-PKG-PUBLISH-FIELDS` 的入口映射分档、`R-PKG-MINIMAL-NODE` 的纯 Node 侧
 * 入档、`scripts/install/smoke.mjs` 的产物集判定三处共用本函数，避免同一字面量写三份后各自漂移。
 *
 * @param {object} manifest - 包 `package.json` 的内容。
 * @returns {boolean} 声明了 `dsh.client` 为 true。
 */
export function hasClientHalf(manifest) {
  return manifest?.dsh?.client !== undefined
}

/**
 * 包清单：`packages/*` 下每个有 `package.json` 的目录。
 *
 * @returns {Array<{ dir: string, short: string, name: string, pkg: object, isShared: boolean }>}
 */
export function listPackages() {
  const root = join(REPO_ROOT, 'packages')
  return readdirSync(root, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && fileExists(join(root, entry.name, 'package.json')))
    .map((entry) => {
      const dir = entry.name
      const pkg = readJson(join(root, dir, 'package.json'))
      return {
        dir,
        short: dir.replace(/^dsh-/, ''),
        name: pkg.name,
        pkg,
        isShared: dir === 'dsh-plugin-shared',
      }
    })
    .sort((a, b) => a.dir.localeCompare(b.dir))
}

/** 包清单：`listPackages()` 的单例，各检查项直接读取。 */
export const packages = listPackages()

/** 动作面目录（`PKG-7` 判定面，需求 8.1）：三个面的动作定义形态各不相同。 */
export const ACTION_FACE_DIRS = Object.freeze(['tools', 'commands', 'routes'])

/** 源码与测试文件的扩展名过滤。 */
export const TS_FILE = /\.(ts|tsx)$/

/**
 * `listTrackableFiles()` 的进程内记忆：键为目录绝对路径，值为该目录的可入库路径。
 *
 * 判定面在一次运行的全程内不变（门禁只读仓库），故重复取面直接复用首轮结果；
 * 整仓原始列表另由 `rawTrackableFiles()` 记忆，所有目录共用同一次 `git ls-files`。
 *
 * @type {Map<string, string[]>}
 */
const TRACKABLE_CACHE = new Map()

/** 整仓 git 原始路径列表（未做存在性检查）；进程内只取一次。 */
let RAW_TRACKABLE = null

/** 清空可入库文件列表缓存，供长驻预览服务重新扫描时读取最新文件面。 */
export function resetTrackableCaches() {
  TRACKABLE_CACHE.clear()
  RAW_TRACKABLE = null
}

/** 取整仓 git 路径列表，供各目录过滤；git 不可用或不是仓库时抛错。 */
function rawTrackableFiles() {
  if (RAW_TRACKABLE !== null) return RAW_TRACKABLE
  const result = spawnSync('git', ['ls-files', '-co', '--exclude-standard', '-z'], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  })
  if (result.error !== undefined || result.status !== 0) {
    throw new Error('git ls-files 不可用，无法确定仓库的可入库文件面')
  }
  RAW_TRACKABLE = [
    ...new Set(
      result.stdout
        .split('\0')
        .filter((path) => path !== '' && !path.split('/').some((segment) => segment.endsWith('.archive'))),
    ),
  ].sort()
  return RAW_TRACKABLE
}

/**
 * 列出某目录下的**可入库文件**：被 git 追踪的、以及未被 gitignore 忽略的未追踪文件。
 *
 * 面就是「可被提交的路径」：`.DS_Store`、`*.log`、`dist/` 这类本地噪声与产物不入库，
 * 判定它们没有意义；而 `.foo/x.ts`、`.hidden.ts` 这类未忽略的点开头路径是可入库的，
 * 判定面必须管住它们。因此这里不自己解析 `.gitignore`，直接问 git：`-c` 已追踪 +
 * `-o` 未追踪 + `--exclude-standard` 应用 ignore 规则。空目录没有文件路径，天然不产出条目。
 *
 * git 不可用或不是仓库时**抛错**而不是返回空列表——静默返回空会让整段判定全绿。
 *
 * 索引里可能有「工作树已不在」的条目（已删除但未 stage，`git status` 显示 ` D`）：
 * `git ls-files -c` 仍会列出它们，但后续读文件会 ENOENT 崩栈。判定面只应覆盖**实际
 * 存在的文件**，故按独立判据（`fileExists`）把这些幽灵条目滤掉。
 *
 * 同一进程内整仓只起一次 `git ls-files`，各目录从整仓原始路径按前缀过滤后再做存在性检查；
 * 目录结果再按绝对路径记忆。判定面在一次运行的全程不变，故记忆化不改变结论。
 *
 * @param {string} absDir - 起始目录的绝对路径。
 * @returns {string[]} 仓库根相对的 POSIX 路径，升序去重。
 */
export function listTrackableFiles(absDir) {
  const cached = TRACKABLE_CACHE.get(absDir)
  if (cached !== undefined) return [...cached]
  const dirRel = rel(absDir)
  const prefix = dirRel === '' ? '' : `${dirRel}/`
  const raw = rawTrackableFiles()
  const candidates = prefix === '' ? raw : raw.filter((path) => path.startsWith(prefix))
  const listed = candidates.filter((path) => fileExists(join(REPO_ROOT, path)))
  TRACKABLE_CACHE.set(absDir, listed)
  return [...listed]
}

/**
 * 某目录下**通过 `accept` 的可入库文件**：全仓按文件判定的段共用这一个派生。
 *
 * 各段不再各自选遍历方式：`walk()` 跳过点开头的目录与文件，可入库的 `.x/y.ts` 因此
 * 逃出判定；纯文件系统遍历又会把被 gitignore 的噪声拉进判定面。两侧只有
 * `listTrackableFiles()` 同时满足，故导入面、聚合导出面与测试面一律经本函数取面。
 *
 * @param {string} absDir - 起始目录的绝对路径。
 * @param {(path: string) => boolean} [accept] - 过滤函数（接收仓库根相对 POSIX 路径）。
 * @returns {string[]} 仓库根相对的 POSIX 路径，升序去重。
 */
export function trackableFiles(absDir, accept) {
  const paths = listTrackableFiles(absDir)
  return accept === undefined ? paths : paths.filter((path) => accept(path))
}

/**
 * 某个包 `src/**` 的可入库源码路径（判定面与 `trackableFiles()` 同源）。
 *
 * @param {{ dir: string }} pkg - `listPackages()` 的元素。
 * @returns {string[]} 仓库根相对的 POSIX 路径，升序。
 */
export function srcFiles(pkg) {
  return trackableFiles(join(REPO_ROOT, 'packages', pkg.dir, 'src'), (path) => TS_FILE.test(path))
}

/**
 * 某个包 `tests/**` 的可入库源码路径（判定面同 `srcFiles()`）。
 *
 * @param {{ dir: string }} pkg - `listPackages()` 的元素。
 * @returns {string[]} 仓库根相对的 POSIX 路径，升序。
 */
export function testFiles(pkg) {
  return trackableFiles(join(REPO_ROOT, 'packages', pkg.dir, 'tests'), (path) => TS_FILE.test(path))
}

/**
 * 解析一个文件里的导入语句（静态 import / export from / 侧效应 import / 动态 import 的字面量）。
 *
 * 文本解析规则以 `scripts/base/core/text.mjs` 的 `parseImportRecords()` 为唯一实现；本函数只负责读文件。
 *
 * @param {string} abs - 文件绝对路径。
 * @returns {Array<{ specifier: string, typeOnly: boolean, line: number }>}
 */
export function parseImports(abs) {
  return parseImportRecords(readText(abs))
}

/**
 * 取 yaml 文本里某个 `- id:` 行的值（cordis.patch.yml 的条目 id）。
 *
 * @param {string} abs - 文件绝对路径。
 * @returns {string | undefined} 第一个非 `heavenzhen999-` 之外的条目 id 之外，取指向本插件的条目 id。
 */
export function patchEntryId(abs) {
  if (!fileExists(abs)) return undefined
  const text = readText(abs)
  const matches = [...text.matchAll(/^\s*(?:- )?id:\s*['"]?([^'"\s]+)['"]?\s*$/gm)].map((m) => m[1])
  return matches.find((id) => id.startsWith('heavenzhen999-')) ?? matches[0]
}

/**
 * 只读执行 git 查询；失败返回空串。
 *
 * @param {string[]} args - git 子命令参数。
 * @returns {string} 去除首尾空白的输出。
 */
export function git(args) {
  try {
    return execFileSync('git', args, { cwd: REPO_ROOT, encoding: 'utf8' }).trim()
  } catch {
    return ''
  }
}
