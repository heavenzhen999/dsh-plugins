/**
 * 规则名称：R-DOCS-COMMAND-CWD · 命令块声明工作目录
 *
 * 条款：
 * 文档命令块必须声明工作目录。
 *
 * 范围：`docs/** /*.md`、`README*.md`、`packages/* /README*.md`
 *
 * @module scripts/check/r-docs/r-docs-command-cwd.mjs
 */

import { join } from 'node:path'
import { readText, REPO_ROOT } from '../../base/core/repo.mjs'
import { scopedFiles } from '../../base/rules/rule-scope.mjs'
import { addViolation } from '../../base/core/violations.mjs'

const RULE_NAME = 'R-DOCS-COMMAND-CWD'

function run() {
  for (const path of scopedFiles(RULE_NAME)) {
    const text = readText(join(REPO_ROOT, path))
    for (const block of text.matchAll(/```sh\n([\s\S]*?)```/g)) {
      const first = block[1].split('\n')[0]?.trim() ?? ''
      if (first === '# 仓库根' || first === '# 任意目录' || first.startsWith('# 包目录')) continue
      const line = text.slice(0, block.index ?? 0).split('\n').length
      addViolation(RULE_NAME, path, 'sh 代码块首行未声明工作目录', line)
    }
  }
}

export const name = RULE_NAME
export const check = { name, run }
