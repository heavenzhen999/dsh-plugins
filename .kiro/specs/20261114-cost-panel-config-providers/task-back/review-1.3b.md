---
VERDICT: REJECTED
TASK: 1.3
RC: 0
EVIDENCE: task-back/review-1.3b.log
---

## 结论摘要

1. FINDINGS 1 / 2 / 3 / 5 已落实，均以自跑变异核实；FINDINGS 4 只在循环用例内改了、矩阵汇总用例仍钉 `legacy-${id}` 字面形态，判**未落实**。
2. FINDINGS 1：`it:170`（新标题「值面投影层：schema 原样透传未知键…」）+ 第 178–179 行 `expect(parsedProviderKeys).toContain('mystery-provider')` 为第一层，第 183 行投影后仅五键为第二层；两层我均实跑为绿，文件头第 7–8 行已改为实测口径，全文件无「schema 层丢弃」表述。
3. FINDINGS 2：`IDEMPOTENT_CASES[1]` 改为「带旧痕迹且已删空」，判据落在 `first === []` + `second !== rescan`；我自做 MUT-F（`const existing = (undefined as ConfigProviderInstance[] | undefined)`，运行时恒扫旧行）→ **RC=1、3 failed**，该用例转红；除原 `src` 外无残留改动，`git diff --stat HEAD -- packages/dsh-cost-panel/src` 空输出。判别力成立。
4. FINDINGS 3：`CONFIG_DEFAULTS` 命中数 0；FINDINGS 5：文件头已如实写「存在实质重叠…改行为语义时两处需同步维护」，无「并行而不重叠」。
5. FINDINGS 4 问题：循环用例 `:88/:100/:102` 已符合新口径，但 `矩阵汇总` 用例 `:325` 仍为 `expect(...).toEqual(PANEL_PROVIDERS.map((id) => \`legacy-${id}\`))` —— 与 :86–87 的注释「id 形态不是契约…把生成规则钉成字面量会让后续改 id 方案无故转红」自相矛盾，FINDINGS 4 指出的转红风险原样存在。
6. 门禁实测：TC_RC=0；TEST_RC=0（899 / 32 文件）；LINT_RC=0。边界：本任务改动面 = 该 spec 文件唯一一枚（`git status` 仅 `??` 该文件），`src` 零差异。

## 证据明细

### FINDINGS 逐条复核

| # | 结论 | 核验点 |
|---|---|---|
| 1 | 已落实 | `:170` 标题、`:176–190` 两层断言、`:7–8` 文件头 |
| 2 | 已落实（有判别力） | `:282` 起点、`:289–306` 断言、MUT-F 转红 3 failed |
| 3 | 已落实 | `CONFIG_DEFAULTS` 全文件 0 命中 |
| 4 | **未落实** | 循环用例已改（`:88/:100/:102`），矩阵汇总 `:325` 仍钉 `legacy-${id}` |
| 5 | 已落实 | 文件头 `:12–14`，全文件无「并行而不重叠」 |

### 自跑变异反证（只改 `src/shared/config.ts:275` 一行，跑完原样还原）

```
基线      vitest run tests/behaviors/config-providers-migration-matrix.spec.ts --maxWorkers=1
          19 passed (19)  RC=0
MUT-F     const existing = (undefined as ConfigProviderInstance[] | undefined)
          3 failed | 16 passed (19)  RC=1
          × 完整旧配置（迁移出实例后再迁移）：再迁移实例数量与取值不变
          × 带旧痕迹且已删空（该键持久化为空数组）：再迁移实例数量与取值不变
          × 带旧痕迹、该键已持久化为空数组：直调迁移为空数组，经 schema 解析后同样为空数组
还原      cp 备份回 src/shared/config.ts；git diff --stat HEAD -- packages/dsh-cost-panel/src 空输出
```

### 门禁

`TC_RC=0` / `TEST_RC=0`（899 passed / 32 files）/ `LINT_RC=0`，原始输出见 `task-back/review-1.3b.log`。

### REMEDIATION（必改）

1. `config-providers-migration-matrix.spec.ts:325` 的 `expect(migrated.map((instance) => instance.id)).toEqual(PANEL_PROVIDERS.map((id) => \`legacy-${id}\`))` 换成非字面形态断言，与 `:86–87` 注释口径一致，例如：断言 `migrated.map(i => i.sourceProviderId)` 与 `PANEL_PROVIDERS` 同序（顺序已由 `:322` 标题承载），并断言 `new Set(ids).size === ids.length` 且 `ids.every(id => id.length > 0)`。改后重跑 `pnpm -C packages/dsh-cost-panel test` 即可，不必再跑变异矩阵。
2. 仅这一处，≤2 行；改后回执给出该行改法与新断言。
