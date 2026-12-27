/**
 * 注释内仓内路径引用的统一判定助手，供 oxlint 代码规则与文档检查共用。
 *
 * 写法形态（`scanCommentReferenceFormat`）与存在性（`scanCommentReferenceContent`）分开产出，
 * 分别对应同名规则的 FORMAT / CONTENT 两条条款。
 *
 * @module scripts/base/core/comment-references
 */

import { join, posix } from 'node:path'
import { fileExists, REPO_ROOT, trackableFiles } from './repo.mjs'

const MACHINE_PATH =
  /(?:\/Users\/|\/home\/|\/root\/|\/Volumes\/|\/private\/var\/|\/var\/folders\/|\/opt\/|\/tmp\/|\/srv\/|\/mnt\/)[A-Za-z0-9_.@\-/]*|[A-Za-z]:\\[A-Za-z0-9_.@\-\\ ]+/g
const PATH_TOKEN_CHAR = '[^\\s`\'"()<>\\[\\]{}，。；：、！？（）【】《》“”‘’]'
const FILE_EXT = 'tsx?|md|mjs|cjs|json|css|scss|ya?ml|svg|png|txt'
const COMMENT_PATH = new RegExp(`${PATH_TOKEN_CHAR}+\\/${PATH_TOKEN_CHAR}*\\.(?:${FILE_EXT})`, 'g')
const UP_REF = new RegExp(`(?<=\\bUP )${PATH_TOKEN_CHAR}*\\.(?:${FILE_EXT})`, 'g')
const BARE_FILE = /(?<![\w./@-])[A-Za-z0-9_-]+\.(?:tsx?|md|mjs|cjs|json)(?![\w])/g
const CODE_COMMENT = /\/\*[\s\S]*?\*\/|\/\/[^\n]*/g
const STYLE_COMMENT = /\/\*[\s\S]*?\*\//g

const HOST_PATH_HEADS = new Set(['packages', 'vendor', 'apps', 'scripts'])
const PATH_ANCHORS_PKG = new Set(['src', 'tests'])
const PATH_ANCHORS_ROOT = new Set(['packages', 'docs', 'scripts', '.kiro'])
const PATH_ANCHORS_PKG_NAME = /^dsh-[a-z0-9-]+$/
const REPO_NAME = 'dsh-plugins'
const PATH_SKIP_SEGMENTS = new Set(['dist', 'lib', 'node_modules', '.git'])
const PATH_SKIP_HEADS = ['@', 'dist/', 'lib/', 'node_modules/']

const TOOL_FILE_NAMES = new Set([
  'package.json',
  'tsconfig.json',
  'tsconfig.build.json',
  'tsdown.config.ts',
  'vitest.config.ts',
  'cordis.patch.yml',
  'README.md',
  'SKILL.md',
  'AGENTS.md',
  'css-modules.d.ts',
])

const PKG_BASENAMES = new Map()

function basenamesOf(dir) {
  let index = PKG_BASENAMES.get(dir)
  if (index === undefined) {
    index = new Map()
    for (const file of trackableFiles(join(REPO_ROOT, 'packages', dir))) {
      const base = posix.basename(file)
      index.set(base, [...(index.get(base) ?? []), file])
    }
    PKG_BASENAMES.set(dir, index)
  }
  return index
}

function commentsOf(text, filePath) {
  const pattern = /\.(?:css|scss)$/.test(filePath) ? STYLE_COMMENT : CODE_COMMENT
  return [...text.matchAll(pattern)].map((match) => {
    const index = match.index ?? 0
    return { body: match[0], line: 1 + (text.slice(0, index).match(/\n/g)?.length ?? 0) }
  })
}

function fact(kind, line, fields = {}) {
  return { kind, line, ...fields }
}

/**
 * 逐条扫描注释，返回路径引用写法事实：写法必须基于仓根写全路径，宿主仓文件写 `UP <仓根相对全路径>`，禁机器绝对路径。
 *
 * @param {string} filePath - 仓库根相对路径。
 * @param {readonly { body: string, line: number }[]} comments - 注释正文与起始行。
 * @returns {Array<{ kind: string, line: number, token?: string, local?: string, target?: string }>} 按出现顺序排列的写法事实。
 */
export function scanCommentReferenceFormat(filePath, comments) {
  const facts = []
  const pkgMatch = /^packages\/([^/]+)\//.exec(filePath)
  const pkgDir = pkgMatch?.[1]
  for (const comment of comments) {
    const body = comment.body
    const lineOf = (offset) => comment.line + (body.slice(0, offset).match(/\n/g)?.length ?? 0)

    for (const hit of body.matchAll(MACHINE_PATH)) {
      if (hit[0].includes('...')) continue
      facts.push(fact('machine-path', lineOf(hit.index ?? 0), { token: hit[0] }))
    }
    for (const hit of body.matchAll(UP_REF)) {
      const token = hit[0]
      if (!token.includes('...') && HOST_PATH_HEADS.has(token.split('/')[0])) continue
      facts.push(fact('up-ref', lineOf(hit.index ?? 0), { token }))
    }
    for (const hit of body.matchAll(COMMENT_PATH)) {
      const token = hit[0]
      const offset = hit.index ?? 0
      if (body.slice(0, offset).endsWith('UP ')) continue
      if (token.includes('...')) continue
      if (PATH_SKIP_HEADS.some((head) => token.startsWith(head))) continue
      const local = token.replace(/^(?:\.{1,2}\/)+/, '').replace(/^\/+/, '')
      if (local.split('/').some((segment) => PATH_SKIP_SEGMENTS.has(segment))) continue
      const anchor = local.split('/')[0]
      if (PATH_ANCHORS_PKG.has(anchor)) {
        facts.push(fact('relative-path', lineOf(offset), { token }))
        continue
      }
      if (PATH_ANCHORS_PKG_NAME.test(anchor) && anchor !== REPO_NAME) {
        facts.push(fact('package-path', lineOf(offset), { token, local }))
      }
    }
    if (pkgDir !== undefined) {
      for (const hit of body.matchAll(BARE_FILE)) {
        const token = hit[0]
        const offset = hit.index ?? 0
        if (body.slice(0, offset).endsWith('UP ')) continue
        if (TOOL_FILE_NAMES.has(token)) continue
        const hits = basenamesOf(pkgDir).get(token) ?? []
        if (hits.length === 1) {
          facts.push(fact('bare-file', lineOf(offset), { token, target: hits[0] }))
        }
      }
    }
  }
  return facts
}

/**
 * 逐条扫描注释，返回按仓根相对路径引用的路径存在性事实。
 *
 * @param {string} filePath - 仓库根相对路径。
 * @param {readonly { body: string, line: number }[]} comments - 注释正文与起始行。
 * @returns {Array<{ kind: string, line: number, token?: string }>} 按出现顺序排列的存在性事实。
 */
export function scanCommentReferenceContent(filePath, comments) {
  const facts = []
  for (const comment of comments) {
    const body = comment.body
    const lineOf = (offset) => comment.line + (body.slice(0, offset).match(/\n/g)?.length ?? 0)
    for (const hit of body.matchAll(COMMENT_PATH)) {
      const token = hit[0]
      const offset = hit.index ?? 0
      if (body.slice(0, offset).endsWith('UP ')) continue
      if (token.includes('...')) continue
      if (PATH_SKIP_HEADS.some((head) => token.startsWith(head))) continue
      const local = token.replace(/^(?:\.{1,2}\/)+/, '').replace(/^\/+/, '')
      if (local.split('/').some((segment) => PATH_SKIP_SEGMENTS.has(segment))) continue
      const anchor = local.split('/')[0]
      if (!PATH_ANCHORS_ROOT.has(anchor)) continue
      if (!fileExists(join(REPO_ROOT, local))) {
        facts.push(fact('missing-path', lineOf(offset), { token }))
      }
    }
  }
  return facts
}
/**
 * 逐条扫描文本里的注释，返回路径引用写法事实（供无 AST 的样式表检查使用）。
 *
 * @param {string} text - 文件全文。
 * @param {string} filePath - 仓库根相对路径。
 * @returns {Array<{ kind: string, line: number, token?: string, local?: string, target?: string }>} 按出现顺序排列的写法事实。
 */
export function findCommentReferenceFormatFacts(text, filePath) {
  return scanCommentReferenceFormat(filePath, commentsOf(text, filePath))
}

/**
 * 逐条扫描文本里的注释，返回路径存在性事实（供无 AST 的样式表检查使用）。
 *
 * @param {string} text - 文件全文。
 * @param {string} filePath - 仓库根相对路径。
 * @returns {Array<{ kind: string, line: number, token?: string }>} 按出现顺序排列的存在性事实。
 */
export function findCommentReferenceContentFacts(text, filePath) {
  return scanCommentReferenceContent(filePath, commentsOf(text, filePath))
}
