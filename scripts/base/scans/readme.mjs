/**
 * README 文档判定共用助手：头部与骨架检查、AST 结构比较。
 *
 * @module scripts/base/scans/readme
 */

import { posix } from 'node:path'
import { parseMarkdown } from '../ast/markdown.mjs'

const README_FILENAME = /^README(?:\.(.+))?\.md$/

/** 语言代码到语言导航段显示名的映射；未知语言代码回退为代码本身。 */
export const README_LANGUAGE_LABELS = new Map([
  ['', '简体中文'],
  ['en', 'English'],
])

/**
 * 从 README 路径推导语言代码：`README.md` 为空串，`README.<code>.md` 为 `<code>`。
 *
 * @param {string} path - README 路径。
 * @returns {string | undefined} 语言代码；不是 README 文件名时为 undefined。
 */
export function readmeLanguageOf(path) {
  const match = README_FILENAME.exec(posix.basename(path))
  return match === null ? undefined : (match[1] ?? '')
}

/**
 * 语言代码对应的 README 文件名。
 *
 * @param {string} code - 语言代码。
 * @returns {string} `README.md` 或 `README.<code>.md`。
 */
export function readmeFilenameFor(code) {
  return code === '' ? 'README.md' : `README.${code}.md`
}

/**
 * 目录组内某语言版本的 README 路径。
 *
 * @param {string} dir - 目录组（空串为仓库根）。
 * @param {string} code - 语言代码。
 * @returns {string} 仓库根相对路径。
 */
export function readmeExpectedPath(dir, code) {
  const filename = readmeFilenameFor(code)
  return dir === '' ? filename : `${dir}/${filename}`
}

/**
 * 语言导航段的标准文本。
 *
 * @param {string} currentCode - 当前 README 的语言代码。
 * @param {readonly string[]} languageCodes - 全局语言集合（已排序）。
 * @returns {string} 以 ` | ` 连接的导航段文本。
 */
export function readmeNavLine(currentCode, languageCodes) {
  return languageCodes
    .map((code) => {
      const label = README_LANGUAGE_LABELS.get(code) ?? code
      if (code === currentCode) return label
      return `[${label}](${readmeFilenameFor(code)})`
    })
    .join(' | ')
}

/**
 * 按目录分组 README 语言变体，并推导全局语言集合。
 *
 * @param {readonly string[]} paths - 仓库根相对 README 路径。
 * @returns {{ groups: Array<{ dir: string, filesByCode: Map<string, string> }>, languages: string[] }} 分组与全局语言集合。
 */
export function readmeGroups(paths) {
  const groups = new Map()
  for (const path of paths) {
    const code = readmeLanguageOf(path)
    if (code === undefined) continue
    const rawDir = posix.dirname(path)
    const dir = rawDir === '.' ? '' : rawDir
    let group = groups.get(dir)
    if (group === undefined) {
      group = { dir, filesByCode: new Map() }
      groups.set(dir, group)
    }
    group.filesByCode.set(code, path)
  }
  const ordered = [...groups.values()].sort((left, right) => {
    if (left.dir === '') return -1
    if (right.dir === '') return 1
    return left.dir.localeCompare(right.dir)
  })
  const discovered = new Set([''])
  for (const group of ordered) {
    for (const code of group.filesByCode.keys()) discovered.add(code)
  }
  const languages = [...discovered].sort((left, right) => {
    if (left === '') return -1
    if (right === '') return 1
    return left.localeCompare(right)
  })
  return { groups: ordered, languages }
}

/**
 * 取包清单表首列登记的包目录名；首列不是 `[packages/<目录>](packages/<目录>/README.md)` 形态时返回 undefined。
 *
 * @param {import('mdast').Node} cell - 包清单表首列单元格。
 * @returns {string | undefined} 包目录名。
 */
export function readmePackageLinkDir(cell) {
  const links = []
  const collect = (node) => {
    if (node.type === 'link') links.push(node)
    if (Array.isArray(node.children)) {
      for (const child of node.children) collect(child)
    }
  }
  collect(cell)
  const label = textOf(cell).trim()
  const match = /^packages\/([\w.-]+)$/.exec(label)
  if (match === null || links.length !== 1) return undefined
  if (links[0].url !== `${label}/README.md`) return undefined
  return match[1]
}

/**
 * 是否属于 README 语言变体文件名。
 *
 * @param {string} name - 文件名。
 * @returns {boolean} 匹配 `README.md` 或 `README.<code>.md` 时为 true。
 */
export function isReadmeFilename(name) {
  return README_FILENAME.test(name)
}

/**
 * 解析 README 为统一换行的原文与 mdast。
 *
 * @param {string} text - README 原文。
 * @returns {{ source: string, tree: import('mdast').Root }} 规整后的原文与 AST。
 */
export function parseReadmeDocument(text) {
  const source = text.replace(/\r\n/g, '\n')
  return { source, tree: parseMarkdown(source) }
}

function textOf(node) {
  if (typeof node.value === 'string') return node.value
  if (Array.isArray(node.children)) return node.children.map(textOf).join('')
  return ''
}

function rawNodeText(source, node) {
  const start = node.position?.start?.offset
  const end = node.position?.end?.offset
  if (start === undefined || end === undefined) return ''
  return source.slice(start, end)
}

function headerInfo({ source, tree }) {
  const children = tree.children
  const first = children[0]
  const second = children[1]
  const h1 = first?.type === 'heading' && first.depth === 1 ? first : undefined
  const nav = second?.type === 'paragraph' ? second : undefined
  return {
    h1,
    h1Text: h1 === undefined ? undefined : textOf(h1).trim(),
    h1Line: first?.position?.start.line,
    nav,
    navText: nav === undefined ? undefined : rawNodeText(source, nav).trim(),
    navLine: second?.position?.start.line,
  }
}

/**
 * 分析中文 README 的头部与二级节骨架，只返回事实。
 *
 * @param {{ source: string, tree: import('mdast').Root }} doc - `parseReadmeDocument()` 的结果。
 * @param {{ title?: string, h2Order: readonly string[], requiredH2: readonly string[] }} options - 该文档形态的骨架契约。
 * @returns {Array<{ kind: string, line?: number, title?: string, expectedTitle?: string, previous?: string }>} 骨架事实列表。
 */
export function analyzeReadmeLayout(doc, options) {
  const findings = []
  const children = doc.tree.children
  const header = headerInfo(doc)
  if (header.h1 === undefined) {
    findings.push({ kind: 'first-block-not-h1', expectedTitle: options.title, line: header.h1Line })
  } else if (options.title !== undefined && header.h1Text !== options.title) {
    findings.push({ kind: 'title-mismatch', expectedTitle: options.title, line: header.h1Line })
  }
  if (header.nav === undefined) {
    findings.push({ kind: 'nav-missing', line: header.navLine })
  }
  for (const [index, child] of children.entries()) {
    if (index > 0 && child.type === 'heading' && child.depth === 1) {
      findings.push({ kind: 'extra-h1', line: child.position?.start.line })
    }
  }
  const firstH2Index = children.findIndex((child, index) => index >= 2 && child.type === 'heading' && child.depth === 2)
  const preamble = children.slice(2, firstH2Index < 0 ? children.length : firstH2Index)
  if (!preamble.some((node) => node.type === 'paragraph' && textOf(node).trim() !== '')) {
    findings.push({
      kind: 'preamble-missing',
      line: firstH2Index < 0 ? undefined : children[firstH2Index]?.position?.start.line,
    })
  }
  const h2s = children.filter((child) => child.type === 'heading' && child.depth === 2)
  const seen = new Set()
  let lastIndex = -1
  let lastTitle = ''
  for (const heading of h2s) {
    const title = textOf(heading).trim()
    const index = options.h2Order.indexOf(title)
    if (index < 0) {
      findings.push({ kind: 'unknown-section', title, line: heading.position?.start.line })
      continue
    }
    if (seen.has(title)) {
      findings.push({ kind: 'duplicate-section', title, line: heading.position?.start.line })
      continue
    }
    seen.add(title)
    if (index < lastIndex) {
      findings.push({ kind: 'section-order', title, previous: lastTitle, line: heading.position?.start.line })
    } else {
      lastIndex = index
      lastTitle = title
    }
  }
  for (const required of options.requiredH2) {
    if (!seen.has(required)) findings.push({ kind: 'required-section-missing', title: required })
  }
  return findings
}

function normalizeNode(node) {
  const line = node.position?.start.line
  switch (node.type) {
    case 'heading':
      return { type: 'heading', depth: node.depth, line }
    case 'paragraph':
      return { type: 'paragraph', line }
    case 'text':
      return { type: 'text', line }
    case 'inlineCode':
      return { type: 'inlineCode', line }
    case 'emphasis':
    case 'strong':
    case 'delete':
      return { type: node.type, children: node.children.map(normalizeNode), line }
    case 'link':
    case 'linkReference':
      return { type: node.type, children: node.children.map(normalizeNode), line }
    case 'image':
    case 'imageReference':
      return { type: node.type, line }
    case 'break':
      return { type: 'break', line }
    case 'list':
      return {
        type: 'list',
        ordered: node.ordered === true,
        children: node.children.map(normalizeNode),
        line,
      }
    case 'listItem':
      return { type: 'listItem', children: node.children.map(normalizeNode), line }
    case 'blockquote':
      return { type: 'blockquote', children: node.children.map(normalizeNode), line }
    case 'code':
      return {
        type: 'code',
        lang: node.lang ?? '',
        meta: node.meta ?? '',
        value: node.value,
        line,
      }
    case 'table':
      return { type: 'table', children: node.children.map(normalizeNode), line }
    case 'tableRow':
      return { type: 'tableRow', children: node.children.map(normalizeNode), line }
    case 'tableCell':
      return { type: 'tableCell', line }
    case 'thematicBreak':
      return { type: 'thematicBreak', line }
    case 'html':
      return { type: 'html', line }
    default:
      return {
        type: node.type,
        children: Array.isArray(node.children) ? node.children.map(normalizeNode) : undefined,
        line,
      }
  }
}

function normalizeStructure(tree) {
  const children = tree.children.map((child, index) => {
    if (
      index === 1 &&
      child.type === 'paragraph' &&
      tree.children[0]?.type === 'heading' &&
      tree.children[0]?.depth === 1
    ) {
      return { type: 'languageNav', line: child.position?.start.line }
    }
    return normalizeNode(child)
  })
  return { type: 'root', children }
}

function diffNodes(base, other, path) {
  if (base.type !== other.type) {
    return `${path} 节点类型不同（期望 ${base.type}，实际 ${other.type}）`
  }
  for (const field of ['depth', 'ordered', 'lang', 'meta', 'value']) {
    if (base[field] !== other[field]) {
      return `${path} 的 ${field} 不一致`
    }
  }
  const baseChildren = base.children ?? []
  const otherChildren = other.children ?? []
  for (let index = 0; index < Math.max(baseChildren.length, otherChildren.length); index += 1) {
    const baseChild = baseChildren[index]
    const otherChild = otherChildren[index]
    if (baseChild === undefined) return `${path} 多出子节点（实际）`
    if (otherChild === undefined) return `${path} 缺少子节点`
    const diff = diffNodes(baseChild, otherChild, `${path}.${baseChild.type}[${index}]`)
    if (diff !== undefined) return diff
  }
  return undefined
}

/**
 * 比较两份 README 的 AST 结构，只返回结构差异事实；语言导航段不参与普通内容比较。
 *
 * @param {{ source: string, tree: import('mdast').Root }} baseDoc - 中文基准 README。
 * @param {{ source: string, tree: import('mdast').Root }} otherDoc - 待比较的语言版本。
 * @returns {{ kind: 'extra' | 'missing' | 'difference', line?: number, detail?: string } | undefined} 结构差异。
 */
export function compareReadmeStructure(baseDoc, otherDoc) {
  const base = normalizeStructure(baseDoc.tree)
  const other = normalizeStructure(otherDoc.tree)
  const baseChildren = base.children
  const otherChildren = other.children
  for (let index = 0; index < Math.max(baseChildren.length, otherChildren.length); index += 1) {
    const baseChild = baseChildren[index]
    const otherChild = otherChildren[index]
    if (baseChild === undefined) {
      return { kind: 'extra', line: otherChild.line }
    }
    if (otherChild === undefined) {
      return { kind: 'missing' }
    }
    const diff = diffNodes(baseChild, otherChild, 'root')
    if (diff !== undefined) {
      return { kind: 'difference', line: otherChild.line, detail: diff }
    }
  }
  return undefined
}

/**
 * 读取头部信息：一级标题与语言导航段。
 *
 * @param {{ source: string, tree: import('mdast').Root }} doc - `parseReadmeDocument()` 的结果。
 * @returns {{ h1Text?: string, h1Line?: number, navText?: string, navLine?: number }} 头部文本与行号。
 */
export function readmeHeader(doc) {
  return headerInfo(doc)
}

/**
 * 文档中指定二级节的节点列表。
 *
 * @param {{ tree: import('mdast').Root }} doc - 解析结果。
 * @param {string} title - 二级标题文字。
 * @returns {Array<import('mdast').Node>} 该节内的块节点；未找到时为空数组。
 */
export function readmeSectionNodes(doc, title) {
  const children = doc.tree.children
  const index = children.findIndex(
    (child) => child.type === 'heading' && child.depth === 2 && textOf(child).trim() === title,
  )
  if (index < 0) return []
  const nodes = []
  for (let i = index + 1; i < children.length; i += 1) {
    const child = children[i]
    if (child.type === 'heading' && child.depth <= 2) break
    nodes.push(child)
  }
  return nodes
}

/**
 * 文本节点的纯文本内容。
 *
 * @param {import('mdast').Node} node - mdast 节点。
 * @returns {string} 递归拼接的文本。
 */
export function readmeNodeText(node) {
  return textOf(node)
}
