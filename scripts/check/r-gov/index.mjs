/**
 * `pnpm check:gov` —— `R-GOV` 组规则治理入口。
 *
 * `R-GOV-COMMIT-HEADER` 提交首行由 `.githooks/pre-commit` 直接调用 commitlint（根 `commitlint.config.mjs`）承载；本入口直接静态导入其余规则，
 * 按条款编号顺序执行，可传规则编号过滤。
 *
 * @module scripts/check/r-gov
 */

import { git } from '../../base/core/repo.mjs'
import { violations } from '../../base/core/violations.mjs'
import { report } from '../../base/core/report.mjs'
import { check as rGovClauseConcise } from './r-gov-clause-concise.mjs'
import { check as rGovClauseScope } from './r-gov-clause-scope.mjs'
import { check as rGovJudgementType } from './r-gov-judgement-type.mjs'
import { check as rGovRuleFile } from './r-gov-rule-file.mjs'
import { check as rGovRuleCaseFile } from './r-gov-rule-case-file.mjs'

const CHECKS = [rGovClauseConcise, rGovClauseScope, rGovJudgementType, rGovRuleFile, rGovRuleCaseFile]
const DEFAULT_CHECKS = CHECKS.filter((check) => check.name !== 'R-GOV-RULE-CASE-FILE')
const requested = process.argv.slice(2)
const names = requested.length > 0 ? requested : DEFAULT_CHECKS.map((check) => check.name)
const stats = {}

for (const name of names) {
  const check = CHECKS.find((item) => item.name === name)
  if (check === undefined) {
    console.log('check:gov 失败（1 处）')
    console.log(`-: -: 未知检查项「${name}」`)
    process.exit(1)
  }
  Object.assign(stats, check.run() ?? {})
}

const subject = git(['log', '-1', '--format=%s'])
const detailParts = []
if (stats.rules !== undefined) detailParts.push(`${stats.rules} 条规则`)
detailParts.push(subject.length === 0 ? '无提交可查' : `最近提交「${subject}」`)

process.exit(report('check:gov', violations, detailParts.join('、')))
