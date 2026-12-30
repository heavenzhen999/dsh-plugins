---
STATUS: READY_FOR_REVIEW
TASK: 1.5
RC: 1
EVIDENCE: .kiro/specs/20261229-session-notification-host-playback/task-back/impl-1.5.log
---

# 任务 1.5 实现报告：扩展宿主配置 schema 与校验

## 变更摘要

- **Host Config**（`src/host/behaviors/config.ts`）：`configForm` 增五项 volatile 字段（等待后台任务、等待子 Agent、封闭枚举 `repeatIntervalMinutes`、系统提醒、静音时段文本），默认值一律取 `CONFIG_DEFAULTS`；既有四键与 `configPlain` 未动；`quietHours` 不设 schema 约束，注释明确上限归共享解析器。
- **QuietHours**（`src/shared/quiet-hours.ts`）：新增 `MAX_QUIET_HOURS_TEXT_LENGTH = 1024`；`ParsedQuietHours` 增 `overLength`、`invalid.reason` 增 `'length'`；超长整段拒绝（`ranges` 为空、单条 `reason:'length'` 条目）。
- **测试**：`config.spec.ts` 把 1.2 遗留的四键断言更新为九字段，并补 C6（布尔/枚举/文本值域、长度分工）与 C7（旧四键配置可加载）；`quiet-hours.spec.ts` 补长度上限两条（恰好等长通过、超长整段拒绝）。
- **验证**：包级 test RC=1，唯一失败是 `settings.spec.tsx` 的行为入口回落值断言（4.3/5.1 承接）；typecheck RC=0；`check:host` RC=0；`check:code` RC=1，仅 1.2 遗留的 `src/shared/types/config.ts:11`（共享类型边界，见 CONCERNS）。

## 证据明细

### 本轮 RED（round 2，静音时段上限）

`npx vitest run tests/shared/quiet-hours.spec.ts --maxWorkers=1` → RC=1，3 例失败（`impl-1.5-round2-red.log`）：
`expected { ranges: [], invalid: [] } to deeply equal { ranges: [], invalid: [], …(1) }`（缺 `overLength`）、`expected undefined to be 1024`（缺 `MAX_QUIET_HOURS_TEXT_LENGTH`）、`expected value must be number or bigint, received "undefined"`。实现后同文件 `Tests 20 passed (20)`（`impl-1.5-round2-green.log`）。

### round 1 RED（替换前，保留）

`npx vitest run tests/host/behaviors/config.spec.ts --maxWorkers=1` → RC=1，12 例失败，均为字段缺失：`waitForBackground: expected undefined to be true`、`配置面九字段齐全 ... expected [ 'volume', 'completed', …(2) ] to deeply equal [ … (7) ]`（`impl-1.5-red.log`）。

### GREEN / 机械检查（`impl-1.5.log`、`impl-1.5-check.log`、`impl-1.5-code.log`）

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 包测试 | `pnpm -C packages/dsh-session-notification test --maxWorkers=1` | RC=1，`Tests 1 failed \| 325 passed (326)`；本任务两文件全绿：`tests/host/behaviors/config.spec.ts (28 tests)`、`tests/shared/quiet-hours.spec.ts (20 tests)` |
| 唯一失败 | 同上 | `settings.spec.tsx > 契约 · 默认值单一真源（需求 4.5） > 行为入口的回落值与 CONFIG_DEFAULTS 逐键相同`（`expected { volume: 80, …(3) } to deeply equal { volume: 80, …(8) }`：客户端行为入口仅投影四键，4.3/5.1 承接） |
| 类型检查 | `pnpm -C packages/dsh-session-notification typecheck` | RC=0 |
| host 门禁 | `node scripts/check/r-host/index.mjs` | RC=0，`check:host通过（扫描 6 项）`（改动前基线为 5 处 `CONFIG_DEFAULTS 多出字段 …`） |
| code 门禁 | `pnpm check:code` | RC=1，唯一违规 `src/shared/types/config.ts:11 R-CODE-SHARED-TYPES-CONFIG-FILE`（1.2 引入的 `RepeatIntervalMinutes` 类型别名，非本任务文件） |

### 历史记录：schema 内 `.max(1024)` 的门禁冲突（已由 spec 修订取代）

round 1 在 `quietHours` 上临时加 `.max(1024)` 复现：`config.ts:37 R-HOST-CONFIG-FILE: 字段 quietHours 的默认值为空，不得带 .max(...) 约束` → RC=1（`impl-1.5-cap-probe.log`）。控制者据此裁定方案 A：上限移入共享解析器，`design.md` 与 `tasks.md` 1.5 已同步，故最终源码不在 schema 设约束。

### 代码路径

- `src/host/behaviors/config.ts`：`repeatIntervalSchema`（`z.union([z.const(0), z.const(5), z.const(10), z.const(15), z.const(30)])`）、`configForm` 九字段、`Config` 不变。
- `src/shared/quiet-hours.ts`：`MAX_QUIET_HOURS_TEXT_LENGTH`、`ParsedQuietHours.overLength`、`parseQuietHours` 的超长早退分支、`return { ranges, invalid, overLength: false }`。
- `tests/host/behaviors/config.spec.ts`：C0（九键值面）、C1/C1b（九项默认值与 volatile 叶子）、C6（开关拒绝非布尔、枚举拒绝 1/7/20/60/-5、静音时段原文存取、超长原文原样存取且由解析器整段拒绝）、C7（旧四键配置旧值保留 + 五项默认补齐）。
- `tests/shared/quiet-hours.spec.ts`：`静音时段文本长度上限` 两条（1024 常量与等长通过；100 行超长整段拒绝）。

### 覆盖的 spec 章节

- requirements.md：6.5（相等时段非法）、7.2、7.3、7.4、7.5、7.6（旧配置键保留）。
- design.md：ConfigModel、QuietHours（`overLength` / `'length'` / `MAX_QUIET_HOURS_TEXT_LENGTH`）、ReminderEngine、Data Contracts & Integration、File Structure Plan、Modified Files、Testing Strategy。
