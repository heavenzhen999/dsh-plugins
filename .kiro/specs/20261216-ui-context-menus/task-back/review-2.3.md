---
STATUS: APPROVED
TASK: 2.3
RC: 0
EVIDENCE: task-back/review-2.3.log
---

## 变更摘要
- 真实 diff：`src/client/index.ts` 仅在槽名 re-export 增加 `CONTEXT_MENU_ICON_SLOT`，并新增 9 个 `export type`（`contracts/context-menu.ts`）；既有 `menu-cell` 三项与 `SIDEBAR_WORKSPACES_ROW_MENU_SLOT` 导出保留未删。
- 新增 `tests/client/contracts/client-entry.spec.ts` 经 `src/client/index.ts` 导入常量与窄契约类型；RED 证据（impl-2.3.log 32–84 行）显示入口未导出时常量为 undefined、2 用例失败，与验收标准相关且属实。
- README 导出使用方清单 `CONTEXT_MENU_ICON_SLOT` 行按实际导入现状登记「无 / —」，与 `R-2-CM-SHARE-4` 的消费面实况判定一致；3.1/4.1 引入真实导入后须同步该行，否则共享段会报漂移（CONCERN 已如实登记）。
- 独立复跑：共享包 typecheck RC=0；共享包 test RC=0（24 files / 333 tests）；`node scripts/check-repo.mjs shared` RC=0；oxfmt/oxlint RC=0（见 review-2.3.log）。
- 边界：改动文件均落在 `SharedContextMenuContract` / `SharedSlotNames` 及对应测试与 task-back 回执内；未改 tasks.md、未改消费包、未提交。
- 两消费包已从 `@heavenzhen999/dsh-plugin-shared/client` 导入共享包其他导出，`package.json` exports 的 `./client` 即指向 `src/client/index.ts`，新类型与常量可经同一入口导入。

## 证据明细
- 禁词/密钥：改动文件无 TODO/TBD/FIXME/HACK/XXX；无新增凭据。
- RED phase：VERIFIED（实现前 vitest 断言 `CONTEXT_MENU_ICON_SLOT` 为 undefined，2 failed）。
- 测试质量：值导出由运行时断言钉值、类型导出由 test 引用 + 共享包 `tsc --noEmit`（include 覆盖 tests）共同约束，移除任一导出会导致断言或类型检查失败，非空架子。
- `.kiro/steering/roadmap.md` 为既有未提交改动（其他 spec 批次产物），不属本任务报告面。
- 回执一致性：`impl-2.3.md` 与 `impl-2.3.log` 均记录 RC=0，RED 与 GREEN 分段一致。
- model: deepseek-v4.1-flash；reasoning_effort: 未随派发提供。
