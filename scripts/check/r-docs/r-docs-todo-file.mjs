/**
 * 规则名称：R-DOCS-TODO-FILE · 登记档 `docs/todo/*.md` 的文件契约
 *
 * 条款：
 * 登记档 `docs/todo/*.md` 的文件契约：
 *
 * - 首行不是「# <状态>：<主题>」形态
 * - 第 2 行必须是空行
 * - 第 3 行不是「> 状态：**<状态>**（<日期>：<一句>）」形态
 * - 第 4 行不是「> 类型：<议题 / 清单 / 承接> ｜ 落点：<条款编号 / 仓内路径 / 无（理由）>」形态
 * - 二级标题不是「## <n> <标题>」形态：…
 * - 二级标题编号应为 …，实为 …：…
 * - 三级标题不是「### <n>.<m> <标题>」形态：…
 * - 三级标题父号应为 …，实为 …：…
 * - 三级标题编号应为 ….…，实为 ….…：…
 * - 没有任何二级标题
 * - 议题应为 … 节（前四节为 …），实为 … 节
 * - 议题第 … 节应为「…」，实为「…」
 * - 首行状态「…」与状态行状态「…」不一致
 * - 状态行日期不合法：…
 * - 状态行日期早于文件名日期：… < …
 * - 状态「已完成」的落点不得写「无」
 * - 「无（理由）」须写非空理由
 * - 落点为空
 * - 落点的条款编号不存在：…
 * - 落点的仓内路径不存在：…
 * - 议题第 5 节应为「…」，实为「…」
 *
 * 范围：`docs/todo/*.md`
 *
 *
 * @module scripts/check/r-docs/r-docs-todo-file.mjs
 */

import { addUnableToJudge, addViolation } from '../../base/core/violations.mjs'
import { join } from 'node:path'
import { readText, REPO_ROOT, fileExists, trackableFiles } from '../../base/core/repo.mjs'
import { scopedFiles } from '../../base/rules/rule-scope.mjs'
import {
  TODO_ISSUE_SECTIONS,
  TODO_STATUS_LINE,
  TODO_TITLE,
  TODO_TYPE_LINE,
  todoBodyLines,
  isLegalTodoDate,
  TODO_CLAUSE_ID,
  todoFileNameDate,
} from '../../base/scans/todo-document.mjs'

const TODO_ISSUE_TOTAL = 5

function run() {
  for (const path of scopedFiles(RULE_NAME)) {
    const text = readText(join(REPO_ROOT, path))
    const lines = text.split('\n')
    if (TODO_TITLE.exec(lines[0] ?? '') === null) {
      addViolation(RULE_NAME, path, '首行不是「# <状态>：<主题>」形态')
    }
    if ((lines[1] ?? '') !== '') addViolation(RULE_NAME, path, '第 2 行必须是空行')
    if (TODO_STATUS_LINE.exec(lines[2] ?? '') === null) {
      addViolation(RULE_NAME, path, '第 3 行不是「> 状态：**<状态>**（<日期>：<一句>）」形态')
    }
    const formatTypeLine = TODO_TYPE_LINE.exec(lines[3] ?? '')
    const bodyLines = todoBodyLines(text)
    if (formatTypeLine === null) {
      addViolation(
        RULE_NAME,
        path,
        '第 4 行不是「> 类型：<议题 / 清单 / 承接> ｜ 落点：<条款编号 / 仓内路径 / 无（理由）>」形态',
      )
    } else {
      const kind = formatTypeLine[1]
      const parents = []
      let current = 0
      let childCount = 0
      for (const line of bodyLines) {
        if (line.startsWith('## ')) {
          const match = /^## ([0-9]+) (.+)$/u.exec(line)
          if (match === null) {
            addViolation(RULE_NAME, path, `二级标题不是「## <n> <标题>」形态：${line}`)
            continue
          }
          const number = Number(match[1])
          if (number !== parents.length + 1) {
            addViolation(RULE_NAME, path, `二级标题编号应为 ${parents.length + 1}，实为 ${number}：${line}`)
          }
          parents.push(match[2])
          current = number
          childCount = 0
          continue
        }
        if (!line.startsWith('### ')) continue
        if (!/^### [0-9]/u.test(line)) continue
        const match = /^### ([0-9]+)\.([0-9]+)(\.[0-9]+)* (.+)$/u.exec(line)
        if (match === null) {
          addViolation(RULE_NAME, path, `三级标题不是「### <n>.<m> <标题>」形态：${line}`)
          continue
        }
        if ((match[3] ?? '') !== '') continue
        childCount += 1
        if (Number(match[1]) !== current) {
          addViolation(RULE_NAME, path, `三级标题父号应为 ${current}，实为 ${match[1]}：${line}`)
        }
        if (Number(match[2]) !== childCount) {
          addViolation(
            RULE_NAME,
            path,
            `三级标题编号应为 ${current}.${childCount}，实为 ${match[1]}.${match[2]}：${line}`,
          )
        }
      }
      if (parents.length === 0) {
        addViolation(RULE_NAME, path, '没有任何二级标题')
      } else if (kind === '议题') {
        if (parents.length !== TODO_ISSUE_TOTAL) {
          addViolation(
            RULE_NAME,
            path,
            `议题应为 ${TODO_ISSUE_TOTAL} 节（前四节为 ${TODO_ISSUE_SECTIONS.join(' / ')}），实为 ${parents.length} 节`,
          )
        }
        for (const [index, section] of TODO_ISSUE_SECTIONS.entries()) {
          if (parents[index] !== section) {
            addViolation(
              RULE_NAME,
              path,
              `议题第 ${index + 1} 节应为「${section}」，实为「${parents[index] ?? '（缺）'}」`,
            )
          }
        }
      }
    }
    const fileDate = todoFileNameDate(path)
    const title = TODO_TITLE.exec(lines[0] ?? '')
    const statusLine = TODO_STATUS_LINE.exec(lines[2] ?? '')
    const typeLine = TODO_TYPE_LINE.exec(lines[3] ?? '')
    if (title === null || statusLine === null || typeLine === null) {
      addUnableToJudge(RULE_NAME, path, '状态头形态不符，无法判定状态与落点自洽（判定无法执行）')
      continue
    }
    if (title[1] !== statusLine[1]) {
      addViolation(RULE_NAME, path, `首行状态「${title[1]}」与状态行状态「${statusLine[1]}」不一致`)
    }
    if (!isLegalTodoDate(statusLine[2])) {
      addViolation(RULE_NAME, path, `状态行日期不合法：${statusLine[2]}`)
    } else if (fileDate !== undefined && isLegalTodoDate(fileDate) && statusLine[2] < fileDate) {
      addViolation(RULE_NAME, path, `状态行日期早于文件名日期：${statusLine[2]} < ${fileDate}`)
    }
    const trimmed = typeLine[2].trim()
    if (trimmed.startsWith('无（')) {
      if (title[1] === '已完成') {
        addViolation(RULE_NAME, path, '状态「已完成」的落点不得写「无」')
      } else if (!/^无（.+）$/u.test(trimmed)) {
        addViolation(RULE_NAME, path, '「无（理由）」须写非空理由')
      }
    } else {
      const parts = trimmed
        .split('、')
        .map((part) => part.trim())
        .filter((part) => part.length > 0)
      if (parts.length === 0) {
        addViolation(RULE_NAME, path, '落点为空')
      } else {
        for (const part of parts) {
          const bare = part.replace(/^`|`$/gu, '')
          if (TODO_CLAUSE_ID.test(bare)) {
            if (!todoClauseHeadings().has(bare)) addViolation(RULE_NAME, path, `落点的条款编号不存在：${bare}`)
            continue
          }
          if (!fileExists(join(REPO_ROOT, bare))) addViolation(RULE_NAME, path, `落点的仓内路径不存在：${bare}`)
        }
      }
    }
    if (typeLine[1] !== '议题') continue
    const expected = title[1] === '待决策' ? '待确认的问题' : '裁决'
    let fifth
    let index = 0
    for (const line of bodyLines) {
      if (!line.startsWith('## ')) continue
      index += 1
      if (index !== 5) continue
      const match = /^## [0-9]+ (.+)$/u.exec(line)
      fifth = match === null ? undefined : match[1]
      break
    }
    if (fifth !== expected) {
      addViolation(RULE_NAME, path, `议题第 5 节应为「${expected}」，实为「${fifth ?? '（缺）'}」`)
    }
  }
}

/** `docs/standards/**` 的条款标题编号集合（落点校验用，惰性构建）。 */
let todoClauseIds = null

function todoClauseHeadings() {
  if (todoClauseIds !== null) return todoClauseIds
  todoClauseIds = new Set()
  for (const path of trackableFiles(join(REPO_ROOT, 'docs', 'standards'), (p) => p.endsWith('.md'))) {
    for (const line of readText(join(REPO_ROOT, path)).split('\n')) {
      const match = /^## (R-[A-Z]+(?:-[A-Z0-9]+)+(?:[′'])?)(?:\s|$)/u.exec(line)
      if (match !== null) todoClauseIds.add(match[1])
    }
  }
  return todoClauseIds
}

const RULE_NAME = 'R-DOCS-TODO-FILE'

export const name = RULE_NAME
export const check = { name, run }
