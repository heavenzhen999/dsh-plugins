/**
 * CI 门禁入口：定义 `CI_JOBS` 分组、生成 GitHub Actions 矩阵并执行单个分组。
 *
 * `--matrix` 输出矩阵 JSON；`--group <label> [--shard=i/N]` 执行对应分组。
 *
 * @module scripts/check-all/ci
 */

import { writeFileSync } from 'node:fs'
import { STEPS } from './gates.mjs'
import { fail, runSteps } from './run.mjs'

/** @typedef {{ label: string, steps: readonly string[], shards?: number }} CiJob */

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
      const run = `node scripts/check-all/ci.mjs --group ${job.label}${shardSuffix}`
      include.push({ label: shards > 1 ? `${job.label} ${index}/${shards}` : job.label, run })
    }
  }
  return { include }
}

/** 解析命令行：返回矩阵模式或分组执行参数。 */
function parseInvocation(args) {
  let matrix = false
  let group
  let shard
  for (let index = 0; index < args.length; index += 1) {
    const arg = args[index]
    if (arg === '--matrix') {
      matrix = true
    } else if (arg === '--group' || arg.startsWith('--group=')) {
      const value = arg === '--group' ? args[++index] : arg.slice('--group='.length)
      if (value === undefined || value === '') fail('`--group` 需要分组 label')
      if (group !== undefined) fail('`--group` 只能出现一次')
      group = value
    } else if (arg === '--shard' || arg.startsWith('--shard=')) {
      const value = arg === '--shard' ? args[++index] : arg.slice('--shard='.length)
      if (value === undefined || value === '') fail('`--shard` 需要形如 1/4 的分片值')
      if (shard !== undefined) fail('`--shard` 只能出现一次')
      shard = value
    } else {
      fail(`未知参数：${arg}`)
    }
  }
  if (matrix) {
    if (group !== undefined || shard !== undefined) fail('`--matrix` 不能与 `--group` / `--shard` 同时使用')
    return { matrix: true }
  }
  if (group === undefined) fail('需要 `--matrix` 或 `--group <label>`')
  return { matrix: false, group, shard }
}

/** 解析分片值并校验与分组声明一致。 */
function parseShard(value, job) {
  const match = /^(\d+)\/(\d+)$/.exec(value)
  if (match === null) fail(`无效分片参数「${value}」：应为 --shard=i/N`)
  const index = Number(match[1])
  const total = Number(match[2])
  if (total !== job.shards || index < 1 || index > total) {
    fail(`无效分片参数「${value}」：${job.label} 应为 --shard=i/${job.shards}（1 ≤ i ≤ ${job.shards}）`)
  }
  return index
}

validateCiJobs()

const invocation = parseInvocation(process.argv.slice(2))
if (invocation.matrix) {
  writeFileSync(1, `${JSON.stringify(buildCiMatrix())}\n`)
  process.exit(0)
}

const job = CI_JOBS.find((item) => item.label === invocation.group)
if (job === undefined) fail(`未知 CI 分组：${invocation.group}`)
if (job.shards !== undefined && invocation.shard === undefined) {
  fail(`CI 分组 ${job.label} 需要 --shard=i/${job.shards}`)
}
if (job.shards === undefined && invocation.shard !== undefined) {
  fail(`CI 分组 ${job.label} 不接受 --shard`)
}
const shardIndex = invocation.shard === undefined ? undefined : parseShard(invocation.shard, job)
const stepByName = new Map(STEPS.map((step) => [step.name, step]))
const steps = job.steps.map((name) => {
  const step = stepByName.get(name)
  if (shardIndex === undefined) return step
  return { ...step, command: `${step.command} --shard=${shardIndex}/${job.shards}` }
})
runSteps(steps)
