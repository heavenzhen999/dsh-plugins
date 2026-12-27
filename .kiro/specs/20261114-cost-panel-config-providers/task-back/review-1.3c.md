---
VERDICT: APPROVED
TASK: 1.3
RC: 0
EVIDENCE: task-back/review-1.3c.log
---

## 结论摘要

1. FINDINGS 4 已落实：`矩阵汇总` 段（:326–342）不再钉 `legacy-${id}`，改为「每个 id 为非空字符串」+「`new Set(ids).size === PANEL_PROVIDERS.length` 去重」+「同一 provider 两次迁移恒得同一 id」三件形态无关的断言。
2. 该段的 provider 对应关系统过 `sourceProviderId` 核：:335 `toEqual([...PANEL_PROVIDERS])` 钉顺序与去重，:339–341 按 provider 取迁移前后 id 比对；:333–334 注释明写「不必依赖 id 前缀」。
3. `旧配置含未知 provider` 段（:164–168）同样无前缀断言：只用长度、`sourceProviderId` 顺序、`PANEL_PROVIDERS.includes()` 与 `credentialRef` 不含 `MYSTERY`；:166 注释明写「不拿 id 前缀当判据（id 形态不是契约）」。
4. 全文件 `legacy-` 命中仅 :53 `apiKey: \`sk-legacy-${id}\``，属 apiKey 测试假值，不是 id 断言；无任何残留的形态钉死。
5. 判别力反证成立：`src/shared/config.ts:201` 由 `'legacy-'` 变异为 `'providers-'`（运行时可见）后单文件跑 **MUT_RC=0、19 passed**，证明断言已不依赖前缀形态；还原后 :201 复为 `'legacy-'`，`git diff --stat HEAD -- packages/dsh-cost-panel/src` 空输出。

## 证据明细

- 变异点：`packages/dsh-cost-panel/src/shared/config.ts:201` `const LEGACY_INSTANCE_ID_PREFIX = 'legacy-'` → `'providers-'`，该常量在 :286 直接拼进实例 `id`，改动运行时可见。
- 变异实测：`pnpm -C packages/dsh-cost-panel exec vitest run tests/behaviors/config-providers-migration-matrix.spec.ts --maxWorkers=1` → `MUT_RC=0`，`Test Files 1 passed (1)` / `Tests 19 passed (19)`（19 = 该文件基线用例数，未因变异减少）。
- 还原证明：`cp /tmp/config.ts.bak` 覆盖回原文件后 `grep -n "LEGACY_INSTANCE_ID_PREFIX = "` → `201:const LEGACY_INSTANCE_ID_PREFIX = 'legacy-'`；`git diff --stat HEAD -- packages/dsh-cost-panel/src` 空输出（RC=0）。
- 断言位置复核：`矩阵汇总` :322–345（断言 :326–342）；`旧配置含未知 provider` :160–169（断言 :164–168）。
- 命令原始输出：`task-back/review-1.3c.log`。
