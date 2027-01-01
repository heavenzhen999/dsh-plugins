/**
 * `pnpm check:gov` —— `R-GOV` 组规则治理入口。
 *
 * `R-GOV-COMMIT-HEADER` 提交首行由 `.githooks/pre-commit` 直接调用 commitlint（根 `commitlint.config.mjs`）承载；本入口直接静态导入其余规则，
 * 按条款编号顺序执行，可传规则编号过滤；`R-GOV-RULE-CASE-FILE` 可加 `--shard=i/N` 只跑一个分片。
 *
 * @module scripts/check/r-gov
 */

import { git } from '../../base/core/repo.mjs'
import { violations } from '../../base/core/violations.mjs'
import { report } from '../../base/core/report.mjs'
import { check as rGovClauseConcise } from './r-gov-clause-concise.mjs'
import { check as rGovClauseScope } from './r-gov-clause-scope.mjs'
import { check as rGovJudgementType } from './r-gov-judgement-type.mjs'
import { check as rGovManualReview } from './r-gov-manual-review.mjs'
import { check as rGovRetiredAnnotation } from './r-gov-retired-annotation.mjs'
import { check as rGovRuleFile } from './r-gov-rule-file.mjs'
import { check as rGovRuleCaseFile } from './r-gov-rule-case-file.mjs'

const RULE_CASE_CHECK = 'R-GOV-RULE-CASE-FILE'
const CHECKS = [
  rGovClauseConcise,
  rGovClauseScope,
  rGovJudgementType,
  rGovManualReview,
  rGovRetiredAnnotation,
  rGovRuleFile,
  rGovRuleCaseFile,
]
const DEFAULT_CHECKS = CHECKS.filter((check) => check.name !== RULE_CASE_CHECK)

function fail(message) {
  console.log('check:gov 失败（1 处）')
  console.log(`-: -: ${message}`)
  process.exit(1)
}

function parseShard(value) {
  const match = /^([1-9]\d*)\/([1-9]\d*)$/.exec(value)
  if (match === null) return undefined
  const index = Number(match[1])
  const total = Number(match[2])
  if (index > total) return undefined
  return { index, total }
}

const argv = process.argv.slice(2)
const requested = []
let shard
for (let cursor = 0; cursor < argv.length; cursor += 1) {
  const arg = argv[cursor]
  if (arg === '--shard' || arg.startsWith('--shard=')) {
    const value = arg === '--shard' ? argv[++cursor] : arg.slice('--shard='.length)
    if (shard !== undefined) fail('--shard 只能指定一次')
    if (value === undefined || value === '') fail('--shard 需要形如 1/4 的分片值')
    const parsed = parseShard(value)
    if (parsed === undefined) {
      fail(`无效分片参数「${value}」：应为 --shard=1/4（1 ≤ 分片序号 ≤ 总分片数）`)
    }
    shard = parsed
    continue
  }
  if (arg.startsWith('--')) fail(`未知选项：${arg}`)
  requested.push(arg)
}

const names = requested.length > 0 ? requested : DEFAULT_CHECKS.map((check) => check.name)
if (shard !== undefined && !names.includes(RULE_CASE_CHECK)) {
  fail('--shard 只能与 R-GOV-RULE-CASE-FILE 一起使用')
}
const options = shard === undefined ? undefined : { shard }
const stats = {}

for (const name of names) {
  const check = CHECKS.find((item) => item.name === name)
  if (check === undefined) fail(`未知检查项「${name}」`)
  Object.assign(stats, check.run(options) ?? {})
}

const subject = git(['log', '-1', '--format=%s'])
const detailParts = []
if (stats.rules !== undefined) detailParts.push(`${stats.rules} 条规则`)
if (stats.manualRules !== undefined) {
  detailParts.push(
    `人工判定 ${stats.manualRules} 条（已复核 ${stats.manualReviewed}、已知未复核 ${stats.manualKnownUnreviewed}）`,
  )
}
if (stats.ruleCasesFiles !== undefined) detailParts.push(`规则负例 ${stats.ruleCasesFiles} 个文件`)
if (stats.ruleCasesShard !== undefined) detailParts.push(`分片 ${stats.ruleCasesShard}`)
detailParts.push(subject.length === 0 ? '无提交可查' : `最近提交「${subject}」`)

process.exit(report('check:gov', violations, detailParts.join('、')))
