/**
 * 门禁清单真源（`docs/门禁规范.md` §3 所指的唯一登记处）。
 *
 * 新增一项门禁只改这里并同批在根 `package.json` 补同名脚本；
 * 加载时校验清单结构、与根脚本的一致性及 CI 分组覆盖，不合法直接抛错。
 * 钩子与 `pnpm check:all` 跑的都是本表的全部步骤，不设快档；CI 对同一份清单按 `CI_JOBS` 分组并行。
 *
 * @module scripts/check-all/gates
 */

import { join } from 'node:path'
import { readJson, REPO_ROOT } from '../base/core/repo.mjs'

/** @typedef {{ name: string, command: string }} GateStep */
/** @typedef {{ label: string, steps: readonly string[], shards?: number }} CiJob */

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

/**
 * CI 并行 job 分组：每个 job 内按 `steps` 顺序执行门禁；单步组可声明 `shards`，
 * 由矩阵生成器展开为 `--shard=i/N` 的并行项。CI 覆盖同一份 `STEPS`，不设快档。
 */
/** @type {ReadonlyArray<CiJob>} */
export const CI_JOBS = [
  { label: 'light-1', steps: ['lint', 'check:repo', 'check:code'] },
  {
    label: 'light-2',
    steps: [
      'fmt:check',
      'check:docs',
      'check:pkg',
      'check:host',
      'check:client',
      'check:test',
      'check:config',
      'check:gov',
    ],
  },
  { label: 'typecheck', steps: ['typecheck'] },
  { label: 'test', steps: ['test'] },
  { label: 'build', steps: ['build'] },
  { label: 'rule-cases', steps: ['check:rule-cases'], shards: 4 },
]

/** 校验 CI 分组覆盖全部门禁且不重复；不合法直接抛错。 */
function validateCiJobs() {
  const known = new Set(STEPS.map((step) => step.name))
  const covered = new Set()
  const labels = new Set()
  for (const job of CI_JOBS) {
    if (typeof job.label !== 'string' || job.label.length === 0) throw new Error('CI 分组缺少 label')
    if (labels.has(job.label)) throw new Error(`CI 分组 label 重复：${job.label}`)
    labels.add(job.label)
    if (!Array.isArray(job.steps) || job.steps.length === 0) {
      throw new Error(`CI 分组 ${job.label} 缺少 steps`)
    }
    if (job.shards !== undefined) {
      if (!Number.isInteger(job.shards) || job.shards < 2) {
        throw new Error(`CI 分组 ${job.label} 的 shards 必须是 ≥2 的整数`)
      }
      if (job.steps.length !== 1) throw new Error(`CI 分组 ${job.label} 仅单步门禁可声明 shards`)
    }
    for (const name of job.steps) {
      if (!known.has(name)) throw new Error(`CI 分组 ${job.label} 引用了不存在的门禁：${name}`)
      if (covered.has(name)) throw new Error(`门禁 ${name} 在 CI 分组中重复出现`)
      covered.add(name)
    }
  }
  for (const step of STEPS) {
    if (!covered.has(step.name)) throw new Error(`CI 分组未覆盖门禁：${step.name}`)
  }
}

/** 生成 GitHub Actions 矩阵：`include` 每项带显示用 `label` 与要执行的 `run` 命令。 */
export function buildCiMatrix() {
  const include = []
  for (const job of CI_JOBS) {
    const shards = job.shards ?? 1
    for (let index = 1; index <= shards; index += 1) {
      const shardSuffix = shards > 1 ? ` --shard=${index}/${shards}` : ''
      const run =
        job.steps.length === 1
          ? `pnpm run ${job.steps[0]}${shardSuffix}`
          : `node scripts/check-all/index.mjs --only ${job.steps.join(',')}`
      include.push({ label: shards > 1 ? `${job.label} ${index}/${shards}` : job.label, run })
    }
  }
  return { include }
}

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
validateCiJobs()
