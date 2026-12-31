---
STATUS: DONE
TASK: 3
RC: 0
EVIDENCE: task-back/impl-3.md
---

## 变更摘要

- 在 `scripts/check/r-host/r-host-default-schema.mjs` 新增 `collectDefaultConfigMisuse()`，扫描 `ConfigSchema(<标识符>)` 首参去类型包裹后为 `defaultConfig` 的调用；组合入口扫描不依赖 `analysis.model` 或字段名集合是否为空（`z.object({})` 等不可枚举 schema 仍会检查），复用既有唯一 `addViolation` 调用点并按组合入口 / 字段回退区分消息。
- 保留 `collectFallbacks()` 的字段 `??` / `||` 回退与解构默认判据；`ConfigSchema({})` 与带字段对象字面量不在报告面，扫描范围仍为 `packages/*/src/**`、排除 shared。
- 同步 `docs/standards/06-主机运行时.md` 的 `R-HOST-DEFAULT-SCHEMA` 条款与规则头注释（含只认直接调用名/首参标识符、不解析 import 别名与数据流的口径）；在 `scripts/rule-cases/r-host-default-schema.cases.mjs` 增加普通 schema 与空 schema 两条 `ConfigSchema(defaultConfig)` 负例。

## 证据明细

- `pnpm check:host`：RC=0（扫描 7 项；仓内两处 `ConfigSchema({})` 未报）
- `pnpm check:gov`：RC=0（151 条规则，规则头与条款一致）
- `pnpm check:docs`：RC=0（扫描 12 项）
- `pnpm check:rule-cases`：RC=0（110 个负例文件；新组合入口负例命中）
- `pnpm fmt:check`：RC=0（All matched files use the correct format）
