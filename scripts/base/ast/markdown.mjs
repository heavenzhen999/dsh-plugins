/**
 * Markdown 到 mdast 的解析入口（micromark + GFM）。
 *
 * 统一处理换行与 GFM 扩展；只负责生成语法树，不解释业务结构。
 *
 * @module scripts/base/ast/markdown
 */

import { fromMarkdown } from 'mdast-util-from-markdown'
import { gfmFromMarkdown } from 'mdast-util-gfm'
import { gfm } from 'micromark-extension-gfm'

/**
 * 把 Markdown 原文解析为 mdast 根节点。
 *
 * @param {string} source - Markdown 原文。
 * @returns {import('mdast').Root} Markdown AST 根节点。
 */
export function parseMarkdown(source) {
  return fromMarkdown(source.replace(/\r\n/g, '\n'), {
    extensions: [gfm()],
    mdastExtensions: [gfmFromMarkdown()],
  })
}
