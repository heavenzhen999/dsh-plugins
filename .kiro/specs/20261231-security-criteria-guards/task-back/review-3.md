---
VERDICT: APPROVED
TASK: 3
RC: 0
EVIDENCE: task-back/review-3.md
---

## 通过理由

### 1 上一轮阻塞项（组合入口被字段前置门短路）已闭环

- `scripts/check/r-host/r-host-default-schema.mjs:165-168` 已把 `if (analysis.model === undefined) continue` / `if (fieldNames.size === 0) continue` 换成 `const fieldNames = analysis.model === undefined ? new Set() : collectFieldNames(analysis.model)`：schema 文件存在且解析成功即遍历 `srcFiles(pkg)`，组合入口扫描与字段可枚举性解耦，`fieldNames` 为空时只跳回退判据。
- 隔离副本实测（未改工作区实现文件，`/tmp` 下三包探针，同一 `ConfigSchema(defaultConfig)`）：
  - `z.object({})`（`model.kind = 'unknown'`、字段集空）→ 报「ConfigSchema 收到非空 defaultConfig 组合入口」；
  - `z.object({...}).extend({...})`（`model === undefined`）→ 同样报出，且同文件字段 `??` 回退不误报；
  - `z.object({ enabled: … })` → 组合入口与字段回退各报 1 条，`ConfigSchema({})`、`ConfigSchema(cfg)`、带字段对象字面量均不报。
  需求 2.1 的无条件判定面由此覆盖，且无新增误报。

### 2 需求 2.1–2.3 与 design DefaultSchemaRule 逐条对得上

- 2.1 非空组合入口：只按「调用名恰为 `ConfigSchema` + 首参去类型包裹后为标识符 `defaultConfig`」判定，`unwrap` 覆盖 `as` / 括号 / `!` / `satisfies`（实测 `ConfigSchema(defaultConfig as …)` 与 `ConfigSchema((defaultConfig))` 均命中）；`analysis.model` 不再短路。
- 2.2 空对象合法：`ConfigSchema({})` 不报——仓内 `packages/dsh-cost-panel/src/host/index.ts:129`、`packages/dsh-open-design-mcp/src/host/behaviors/assembly.ts:46` 两处真实代码在全仓 `check:host` 中零违规。
- 2.3 既有判据不回归：`collectFallbacks()` 与解构默认逻辑未改动（diff 只增不减），字段 `??` 回退仍报；`docs/standards/06` 范围未变（`packages/*/src/**`、排除 shared），`tests/**` 解析夹具不在判定面。
- 负例：`scripts/rule-cases/r-host-default-schema.cases.mjs` 两条组合入口范例（普通 schema、空 schema）按原样构造后各只产出 1 条组合入口消息、无字段回退消息，确认「只制造组合入口违规并命中」；首条字段回退范例仍命中。

### 3 条款 / 规则头 / 结构契约

- `docs/standards/06-主机运行时.md:147` 与规则头第 5 行逐字一致；新措辞已写入「只认调用名 `ConfigSchema` 且首参为标识符 `defaultConfig` 的直接形态，不解析 import 别名也不追踪数据流」与「带字段的对象字面量（含测试解析夹具）不在本规则判定面」，满足 design「不判口径须写入条款/规则注释」与规格边界「不得把未覆盖说成已覆盖」。上一轮 `ConfigSchema` 反引号不一致的问题随新句一并消解。
- 条款仍为单段综述（细则 1 项）；`addViolation` 调用点仍为 1 处且直接位于 `run` 函数体内，无 `push({ message })` 式报错收集 → `R-GOV-RULE-FILE` 成立（`check:gov` RC=0 复核）。消息按组合入口 / 字段回退区分。

### 4 边界

- 本任务改动仍是 3 个文件（规则文件、负例文件、`docs/standards/06`）+ `task-back/`；工作区里 `docs/standards/05`、`docs/门禁规范.md`、`r-test-isolation*` 的改动属并发任务 4，不计入本任务。

## 复核证据（本次实测）

- worktree：`node scripts/check/r-host/index.mjs` RC=0（扫描 7 项）；`node scripts/check/r-gov/index.mjs` RC=0（151 条规则）；`node scripts/check/r-docs/index.mjs` RC=0（扫描 12 项）；`oxfmt --check` RC=0（1109 个文件）。
- 干净副本（排除并发夹具、单进程）：`node scripts/check/r-gov/index.mjs R-GOV-RULE-CASE-FILE` RC=0（110 个负例文件全部命中）。
- 三包探针副本：组合入口分支在零字段 / 扩展链 / 普通 schema 三种形态下的命中与不报行为如上；精确复刻负例 2、3 的文件集各自只报 1 条组合入口消息。
- 占位标记（TBD/TODO/FIXME/HACK/XXX）与硬编码密钥 grep：三个改动文件均 CLEAN。

## 剩余非阻塞

1. [FYI] 违规文案断言「非空 `defaultConfig`」，实现只按标识符名判定、不验证取值是否非空（`const defaultConfig = {}` 也会报）；`design.md:227` 授权同一措辞，不按缺陷计。
2. [FYI] schema 字段不可枚举（`z.object({})`、`.extend()`）时字段回退判据仍无面可判——这是既有范围的残留（需求 2.3 只要求不回归），本轮已把组合入口从该门里拆出；若将来要补，需另立判据面条目。
3. [FYI] `impl-3.md` 的 `check:rule-cases RC=0` 只能证明「目标规则 id 出现在输出」，不隔离具体分支；分支隔离由本次复核的精确 fixture 实测（各 1 条组合入口消息）。
4. [Suggestion] `scripts/check/r-host/r-host-default-schema.mjs` 的报告循环用 `findings` 数组把两个条件合并到同一 `addViolation` 调用点（design:229 指定单调用点，机械判据通过）；若后续拆分细则，可改为两个独立调用点并同步条款列表项数。
