---
STATUS: READY_FOR_REVIEW
TASK: 2.2
RC: 0
EVIDENCE: task-back/impl-2.2.log
---

## 变更摘要

- 删 `PLUGINS_SETTINGS_CARD_ORDER` 的 `'whale-on-desk': 50`，剩 8 键；表头注释「10 张卡」一并纠正为「8 张卡」（表内原 9 条）。
- 整改补漏：`:26` 子槽注释「9 张卡注册于此」→「8 张卡注册于此」（其余行未动）。
- 该常量表既有断言同步删该条：`toEqual` 映射删键、标题「恰为 9 个」→「8 个」、`toHaveLength(9)` → `8`。
- 新增 `describe('常量表 · 座位键集与包目录一致')`：座位短名按 `dsh-` 归一后与 `packages/dsh-*`（排除 `dsh-plugin-shared`）目录集相等且键数 8；另断言 8 键按 order 升序的相对顺序等于删键前快照（取值字面量由既有 `toEqual` 钉住）。
- 读取目录用 `readdirSync(new URL('../../../../', import.meta.url))`，与既有 `new URL(..., import.meta.url)` 读法同构，不依赖 cwd。

## Status Report

- STATUS: READY_FOR_REVIEW
- TASK: 2.2
- TASK_BRIEF: 删座位键与注释计数、同步删共享包断言数据、新增「键集 = packages/dsh-* 排除共享包且键数 8、相对顺序与快照一致」断言，共享包测试绿。
- FILES_CHANGED: packages/dsh-plugin-shared/src/client/behaviors/plugins-settings-seat.ts, packages/dsh-plugin-shared/tests/client/behaviors/plugins-settings-seat.spec.ts
- REQUIREMENTS_CHECKED: 2.1, 2.2, 2.3
- DESIGN_CHECKED: File Structure Plan > Modified Files 前两行；Requirements Traceability 2.1–2.3；Testing Strategy > 单元/包级测试 1–2；Components and Interfaces > 删除与文本面 Implementation Notes
- RED_PHASE_OUTPUT: 不适用（删键任务，无新增行为；新断言首跑因目录上溯层级写多一级而 `ENOENT .../packages/packages/` 红一次，修正路径后转绿）
- TESTS_RUN: 整改后 `pnpm -C packages/dsh-plugin-shared test` → 17 文件 / 179 用例全过，TEST_RC=0，GREP=0（证据同 log）；此前同命令带 `--maxWorkers=1` 亦全过；`pnpm -C packages/dsh-plugin-shared typecheck` RC=0、`oxlint` 与 `oxfmt --check` 两文件 RC=0
- CONCERNS: 键集断言以仓内 `packages/` 目录为真源，未来新增插件包未登记座位键会使其变红（有意，对应 2.3 双向一致）；共享 README 查表面由 2.3 承接，`pnpm check:all` 此刻仍红，本任务未触碰。
- BLOCKER: 无
- BLOCKER_REMEDIATION: 不适用
- MISSING: 不适用
