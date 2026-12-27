# 任务图评审 · 复评（tasks.md 第 3 轮 / 定稿门）

- 范围：只核对上轮遗留 4 项（P0–P3）是否修好，并检查这 4 项修复引发的连带矛盾；不重跑全量合理性分析
- VERDICT：**PASS**

## 一、4 项复核

| 上轮项 | 结论 | 落点 |
| --- | --- | --- |
| P0 5 个逐包任务缺 `_Depends` | 已修 | `:66` `:78` `:89` `:110` `:134` 各补 `- _Depends: 1.1_`；连同 `:123` `:156` `:167` 共 8 个逐包任务全部有依赖行 |
| P1 模板 H 许可 `buildOps` 同名保留 | 已修 | `:30` 改为「产出器可保留，但符号名不得含 `buildOps`」，并点名 `cost-panel` → `buildProviderOps`；与需求 8.6（`packages/*/src/client/components/settings/` 零命中）一致 |
| P2 3.2 缺「单段走 `set`」断言 | 已修 | `:120` 三条齐备，首条「改 `refreshMs`（单段标量）→ `setCalls` 增 1 且 `mutateCalls` 不增」 |
| P3 5.3 并发控制判据缺 `--glob` | 已修 | `:201` 已带 `--glob "!packages/dsh-plugin-shared/**"`，与 `:200` 同形 |

## 二、连带检查（均无新矛盾）

1. **依赖口径与实例一致**：顶部 `:3` 口径「逐包依赖 `1.1`，三包另加 `1.3`」与实际标注逐票吻合；`1.3` 的「先于 3.2 / 4.1 / 4.2」由 `:123` `:156` `:167` 的 `1.1, 1.3` 承接，批 A 三包与 3.1 / 3.3 本就不需要 `1.3`（`:24` `:53` 已写明五包另有落点）。
2. **拓扑无环、无同波冲突**：14 条 `_Depends` 指向均为更早编号；批末收口（`2.4`／`3.4`／`4.3`）与全仓收口（`5.1`→`5.2`→`5.3`）链条完整，17 个任务全覆盖。`(P)` + 跨组 `_Depends` 符合 `tasks-generation.md:174` / `tasks-parallel-analysis.md:39`。
3. **改名不触发零命中判据**：`buildProviderOps` 不含子串 `buildOps`（`rg` 大小写敏感），与 `:115` `:117` `:198` 的判据互不冲突；`:198` / `:199` 未加 `--glob` 属已知成立项（shared 对四符号与 `ctx.locale.register` 均零命中）。
4. **`--glob` 与需求 5.6 口径一致**：5.6 限定「卡内不得自写防抖 / 串行队列 / 代际号」，shared 壳 `settings-card-shell.tsx:259` 的 `setTimeout`（saved 标记定时器）属基线且不属卡内，排除后判据不再恒红；8 张卡全在 `packages/<pkg>/src/client/components/settings/`，排除 shared 不削弱覆盖面。
5. **新增用例字段真实存在**：`refreshMs` 为 cost-panel 顶层单段标量（`src/shared/config.ts:101`；`settings-model.ts:291` 的 op 路径为 `['refreshMs']`；卡面控件 `cost-panel-settings-card.tsx:156`–`:159`），该断言可执行、与「单段走 `set`」的写入口裁决表一致。

## 三、结论

4/4 已修，未引入新矛盾；任务图可进入执行。
