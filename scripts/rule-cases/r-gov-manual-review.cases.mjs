/**
 * 规则负例：`R-GOV-MANUAL-REVIEW`。
 *
 * @module scripts/rule-cases/r-gov-manual-review
 */

import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const REPO_ROOT = fileURLToPath(new URL('../../', import.meta.url))
const FIXTURE_FILE = 'docs/standards/99-rule-case.md'
const MAINTAIN_DOC = 'docs/规范维护.md'
const maintainSource = readFileSync(join(REPO_ROOT, MAINTAIN_DOC), 'utf8')

function manualClause(id, negative = []) {
  const head = [
    `## ${id} · 规则用例`,
    '',
    '**条款**：按原判定步骤核对配置页形态。',
    '',
    '**范围**：`docs/standards/08-配置页.md`',
    '',
    '**判定方式**：人工判定。按原判定步骤核对配置页形态，期望 0 处违规。',
    '',
  ]
  const fields = negative.flatMap((value) => [`**负例复验**：${value}`, ''])
  return [...head, ...fields].join('\n')
}

function mechanicalClause(id, negative = []) {
  const head = [
    `## ${id} · 规则用例`,
    '',
    '**条款**：机械条款。',
    '',
    '**范围**：`docs/standards/10-规则治理与提交.md`',
    '',
    `**判定方式**：机械判定。\`pnpm check:gov\` 无 \`${id}\` 报错；期望零违规。`,
    '',
  ]
  const fields = negative.flatMap((value) => [`**负例复验**：${value}`, ''])
  return [...head, ...fields].join('\n')
}

function maintainWithRows(...rows) {
  const lines = maintainSource.split('\n')
  const heading = lines.findIndex((line) => line.trim() === '#### 已知未复核的人工判定条款')
  if (heading === -1) return maintainSource
  let start = heading + 1
  while (start < lines.length && !lines[start].trimStart().startsWith('|')) start += 1
  let end = start
  while (end < lines.length && lines[end].trimStart().startsWith('|')) end += 1
  if (start === end) return maintainSource
  lines.splice(end, 0, ...rows)
  return lines.join('\n')
}

export default [
  {
    files: {
      [FIXTURE_FILE]: manualClause('R-GOV-RULE-CASE-MISSING'),
    },
  },
  {
    files: {
      [FIXTURE_FILE]: manualClause('R-GOV-RULE-CASE-STATUS', ['待复核——尚未按原判定步骤复核。']),
    },
  },
  {
    files: {
      [FIXTURE_FILE]: manualClause('R-GOV-RULE-CASE-FORMAT', ['已复核（2027-01-01）按原判定步骤复跑。']),
    },
  },
  {
    files: {
      [FIXTURE_FILE]: manualClause('R-GOV-RULE-CASE-DATE', ['已复核——2026-02-30：按原判定步骤复跑。']),
    },
  },
  {
    files: {
      [FIXTURE_FILE]: manualClause('R-GOV-RULE-CASE-EMPTY-REVIEWED', ['已复核——2027-01-01：']),
    },
  },
  {
    files: {
      [FIXTURE_FILE]: manualClause('R-GOV-RULE-CASE-EMPTY-UNREVIEWED', ['未复核——']),
    },
  },
  {
    files: {
      [FIXTURE_FILE]: manualClause('R-GOV-RULE-CASE-DUPLICATE', [
        '已复核——2027-01-01：按原判定步骤复跑。',
        '未复核——另一条记录。',
      ]),
    },
  },
  {
    files: {
      [FIXTURE_FILE]: mechanicalClause('R-GOV-RULE-CASE-MECHANICAL', ['已复核——2027-01-01：复核记录。']),
    },
  },
  {
    files: {
      [FIXTURE_FILE]: manualClause('R-GOV-RULE-CASE-UNREGISTERED', ['未复核——按原判定步骤重放注入，期望 0 处违规。']),
    },
  },
  {
    files: {
      [MAINTAIN_DOC]: maintainWithRows('| `R-GOV-JUDGEMENT-TYPE` | `docs/standards/10-规则治理与提交.md` | 过期条目 |'),
    },
  },
  {
    files: {
      [MAINTAIN_DOC]: maintainWithRows('| `R-GOV-NO-SUCH-CLAUSE` | `docs/standards/10-规则治理与提交.md` | 过期条目 |'),
    },
  },
  {
    files: {
      [MAINTAIN_DOC]: maintainWithRows('| `R-CONFIG-ACTION-WORDS` | `docs/standards/08-配置页.md` | 重复条目 |'),
    },
  },
]
