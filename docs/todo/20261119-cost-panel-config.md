# 待决策：cost-panel 实例投影存在两个等价装配点

> 状态：**待决策**（2026-11-19：既有债，任务 20.3 只登记、不改实现）
> 类型：议题 ｜ 落点：无（等修复票）

## 1 前因

`/state` 的组装在校验期内联了一份与 `buildInstanceViews` 等价的逐实例投影 map，两处各写一份、互不调用。既有债，由 `346cc3b`（v0.7.0/v0.8.0 额度通道与 Config Provider 多实例）引入；任务 20.3 只登记，不改实现（本票边界不含 `src/**` 行为代码）。

## 2 现状

- `buildInstanceViews`（`src/routes/state.ts:181-193`）：`instances.map(...)` →
  `buildInstanceState(instance, deps.getInstanceQuota?.(instance.id), active === undefined ? undefined : !isInstanceDiscovered(instance, active))`；供实例列表端点与 `/refresh` 调用。
- `/state` 组装（`src/routes/state.ts:341-343`）：内联 `instances.map(...)` → `buildInstanceState(instance, deps.getInstanceQuota?.(instance.id), !isInstanceDiscovered(instance, active))`；未调用上者。

两处对同一输入产出等价投影，唯一差异是 `active` 缺席时前者不下发 `broken`（写端点回包不新起发现）——而 `/state` 的 `active` 恒有值，故当前行为一致。

- **位置**：`src/routes/state.ts:341-343`（`/state` 的 `instances` 组装）
- **标准值**：逐实例投影只有一处组装：所有消费面统一调 `buildInstanceViews`（需求 7.1 的「单一数据来源」在 host 侧成立）
- **现状**：内联了一份与 `:181-193` 等价的 map，两处互不调用

## 3 需要考虑的点

①**双装配点覆盖不对称**——改一处忘另一处，`/state` 与 `/refresh`、实例列表端点的投影形状即分叉，且这种分叉不会被现有用例发现（各面分别断言）；②`src/routes/state.ts:169-174` 的 JSDoc 已与实现不符——其宣称「状态视图与实例列表端点共用本函数」，实际状态视图从未调用它。

## 4 候选选项

`/state` 的 `instances` 改为 `buildInstanceViews(instances, deps, active)`，并把 `:169-174` 的 JSDoc 收敛为实际调用关系；补一条断言「`/state` 与 `/refresh` 的 `instances` 逐字段相等」的用例。

## 5 待确认的问题

修法何时排期；修复后回填并追加结论。
