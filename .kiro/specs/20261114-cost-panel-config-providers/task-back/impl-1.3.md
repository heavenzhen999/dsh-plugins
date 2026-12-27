---
STATUS: READY_FOR_REVIEW
TASK: 1.3
RC: 0
EVIDENCE: task-back/impl-1.3.log
---

## 变更摘要

- **本轮只改一处（FINDINGS 4 残留）**：`矩阵汇总` 段删掉 `expect(migrated.map(i => i.id)).toEqual(PANEL_PROVIDERS.map(id => \`legacy-${id}\`))`（把 `LEGACY_INSTANCE_ID_PREFIX` 钉成契约、与自己 :86–87 的注释矛盾），改为不依赖 id 形态的四层断言：ids 长度 = 5、`new Set(ids).size` = 5（按 provider 去重）、每个 id 是非空字符串；与 provider 的对应关系改走 `sourceProviderId`（顺序 = `PANEL_PROVIDERS`）；同一 provider 两次迁移的 id 相等（稳定），定位用 `sourceProviderId` 而非前缀匹配。
- **同源残留一并改**：未知 provider 直调层的 `instance.id.includes('mystery-provider')` 也隐含「id 与 provider 键同形」，改为 `every(instance => PANEL_PROVIDERS.includes(instance.sourceProviderId))`。
- 前一轮已落实且本轮未动：FINDINGS 1（两层断言 + 实测口径注释）、2（幂等第二起点改「带旧痕迹 + `[]`」并断 `second !== rescan`，去短路）、3（删值面常量自证）、5（文件头如实写与既有 spec 的重叠）。
- 边界：只动 `tests/behaviors/config-providers-migration-matrix.spec.ts`；`src/**` 与 HEAD 逐字节一致，`tasks.md`、既有 migration spec 未改，未提交。

## 证据明细

- 单文件：19 passed，RC=0。
- 四条验收：TC_RC=0 / TEST_RC=0（899 通过 / 32 文件）/ LINT_RC=0 / FMT_RC=0。
- 改动后变异自证（每次只改坏 `src/shared/config.ts` 一处，跑同一文件后复原）：
  - **MUT-I 改 id 前缀 `legacy-` → `providers-`：RC=0、19 通过** —— 正是要证明的「不再钉 id 形态」；整改前该变异必红。
  - MUT-J `id` 恒为 `same-id`（不再按 provider 唯一）：RC=1、6 failed —— 新的去重/唯一性断言有效。
  - MUT-K 未知键也产实例（遍历实际键）：RC=1、1 failed —— 去掉 id 前缀判据后，未知 provider 那一层仍有判别力。
- 还原校验：源码与改前全文一致，`git diff --stat HEAD -- packages/dsh-cost-panel/src` 空输出。
- 完整日志：`task-back/impl-1.3.log`（段 14–18 为本轮）。
