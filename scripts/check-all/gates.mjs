/**
 * 门禁清单真源（`docs/门禁规范.md` §3 所指的唯一登记处）：导出 `STEPS` 并校验其与根 `package.json` 脚本一致。
 *
 * 新增一项门禁只改这里并同批在根 `package.json` 补同名脚本；钩子与 `pnpm check:all` 跑的都是本表的全部步骤，不设快档。
 *
 * @module scripts/check-all/gates
 */

import { join } from 'node:path'
import { readJson, REPO_ROOT } from '../base/core/repo.mjs'

/** @typedef {{ name: string, command: string }} GateStep */

/** @type {ReadonlyArray<GateStep>} */
export const STEPS = [
  {
    name: 'lint',
    command: 'oxlint --config .oxlintrc.json --format=unix --deny-warnings',
  },
  {
    name: 'fmt:check',
    command: 'oxfmt --check',
  },
  { name: 'check:repo', command: 'node scripts/check/r-repo/index.mjs' },
  { name: 'check:pkg', command: 'node scripts/check/r-pkg/index.mjs' },
  { name: 'check:code', command: 'node scripts/check/r-code/index.mjs' },
  { name: 'check:docs', command: 'node scripts/check/r-docs/index.mjs' },
  { name: 'check:test', command: 'node scripts/check/r-test/index.mjs' },
  { name: 'check:host', command: 'node scripts/check/r-host/index.mjs' },
  { name: 'check:client', command: 'node scripts/check/r-client/index.mjs' },
  { name: 'check:config', command: 'node scripts/check/r-config/index.mjs' },
  { name: 'check:gov', command: 'node scripts/check/r-gov/index.mjs' },
  { name: 'check:rule-cases', command: 'node scripts/check/r-gov/index.mjs R-GOV-RULE-CASE-FILE' },
  { name: 'typecheck', command: 'pnpm -r --workspace-concurrency=2 typecheck' },
  { name: 'test', command: 'pnpm -r --workspace-concurrency=2 test --maxWorkers=2' },
  { name: 'build', command: 'pnpm -r --workspace-concurrency=2 build' },
]

/** 校验清单结构及与根 `package.json` 脚本的一致性；不合法直接抛错。 */
function validateSteps() {
  const scripts = readJson(join(REPO_ROOT, 'package.json')).scripts ?? {}
  const seen = new Set()
  for (const [index, step] of STEPS.entries()) {
    if (typeof step.name !== 'string' || step.name.length === 0) {
      throw new Error(`门禁清单第 ${index + 1} 步缺少 name`)
    }
    if (seen.has(step.name)) throw new Error(`门禁清单步骤名重复：${step.name}`)
    seen.add(step.name)
    if (typeof step.command !== 'string' || step.command.length === 0) {
      throw new Error(`门禁步骤 ${step.name} 的 command 为空`)
    }
    const script = scripts[step.name]
    if (script === undefined) throw new Error(`package.json 缺少与门禁步骤同名的脚本：${step.name}`)
    if (script !== step.command) throw new Error(`package.json 脚本 ${step.name} 与门禁清单 command 不一致`)
  }
}

validateSteps()
