---
STATUS: DONE
TASK: 7.4
RC: 0
EVIDENCE: task-back/logs/impl-7.4-test.log; task-back/logs/impl-7.4-typecheck.log; task-back/logs/impl-7.4-fmt-lint.log; task-back/logs/impl-7.4-accept.log; task-back/logs/impl-7.4-mutation.log
---

# 回执：7.4 dsh-cost-panel 逐实例投影单一来源

## 变更摘要

| 文件 | 动作 |
| --- | --- |
| `packages/dsh-cost-panel/src/routes/state.ts` | `/state` handler 的逐实例内联 `instances.map(...)` 删除，改调 `buildInstanceViews(instances, deps, active)`；`buildInstanceViews` 的 JSDoc 就地改写为实际三处共用关系与 `broken` 两档口径 |
| `packages/dsh-cost-panel/tests/routes/instance-views-equivalence.spec.ts` | 新增（218 行 / 2 用例）：`/state` 与 `/refresh` 同数据逐字段相等；`active` 缺席时 `broken` 不下发、在场时 true/false 都下发 |

未改其它包、未改 `tasks.md`、未 `git add` / `git commit`。

## 删掉的实现与保留的共用函数

**删掉**（`makeStateRoute` handler 内，原 `state.ts` 第 324–326 行）：

```ts
instances: instances.map((instance) =>
  buildInstanceState(instance, deps.getInstanceQuota?.(instance.id), !isInstanceDiscovered(instance, active)),
),
```

**保留的共用函数**（同文件，未改函数体）：

- `buildInstanceState(instance, quota?, broken?)`：单条投影的唯一字段组装（凭据不参与）；
- `buildInstanceViews(instances, deps, active?)`：逐实例数组的唯一 map，内部只调 `buildInstanceState`；
- `buildInstanceListResponse(instances, deps)`：实例列表回包，内部 `buildInstanceViews(instances, deps)`（不传 `active`）。

**改写后的共用关系**（`buildInstanceViews` JSDoc 原文节选）：

> 逐实例投影（实例数组 → `InstanceStateView[]`）：包内唯一的组装点。
> 三处出口共用本函数，投影因此只有一份形状（需求 8.1 / 8.2）：
> - `GET /state` 的 `instances`（损坏态与候选表、不可选条目共用同一份 `active` 快照）；
> - `POST /refresh` 的 `instances`（每请求重取一次 `active`，让 `broken` 与新读数同帧）；
> - 实例集合面与单项面的回包（`GET` 列表与三个写端点，经 `buildInstanceListResponse`）。

`/state` 调用点注释同步改为「逐实例字段只走一处组装（`buildInstanceViews`，需求 8.1 / 8.2）；损坏态读上面**同一份** `active` 快照」。

## 等价性用例断言原文

`tests/routes/instance-views-equivalence.spec.ts`，用例①（两端口逐字段相等）：

```ts
expect(stateViews.map((view) => view.id)).toEqual(['inst-a', 'inst-b'])
expect(refreshViews.map((view) => view.id)).toEqual(['inst-a', 'inst-b'])
expect(stateViews[0]?.broken).toBe(false)
expect(stateViews[1]?.broken).toBe(true)
expect(stateViews[0]).toHaveProperty('quota')
expect(stateViews[1]).not.toHaveProperty('quota')

// 主断言：两端口实例数组逐字段相等（含可选键的「在不在」）。
expect(refreshViews).toEqual(stateViews)
// 键集合也逐条对齐（显式钉字段集合，不靠 toEqual 隐式覆盖）。
expect(refreshViews.map(fieldKeys)).toEqual(stateViews.map(fieldKeys))
```

fixtures 判别力：两条实例 `inst-a`（通道仍在 → `broken=false`、有 `quota`）与 `inst-b`（`ghost-channel` 已消失 → `broken=true`、无 `quota`），两端口共用同一 `deps`、同序、非空，避免「两边都是空数组」自证。

用例②（`active` 缺席时的下发条件）：

```ts
// `buildInstanceViews` 不传 active（实例列表读端点）→ broken 整个键缺席，quota 照常下发。
const listEnvelope = await request<InstanceListResponse>(routes, 2, 'GET', PATH_INSTANCES)
for (const view of listEnvelope.body.instances) {
  expect(view).not.toHaveProperty('broken')
  expect(view).toHaveProperty('quota')
}
// 对照：`/state` 传了 active → broken 键恒在，且取值两向都出现（不是只下发 true）。
expect(stateViews[0]).toHaveProperty('broken', false)
expect(stateViews[1]).toHaveProperty('broken', true)
```

变异验证（`impl-7.4-mutation.log`）：把 `/state` 调用临时改回不传 `active`，新用例 **2 条全红**（`expected ... to have property "broken" with value false / Received: undefined`），`RC=1`；还原后 `md5` 前后同为 `90c8cd935e3229c9306ab050b42b7ecc`，用例恢复 `RC=0`。证明等价性用例对「两端口 broken 口径分叉」有判别力，不是恒真断言。

## `broken` 下发条件的现状说明

- `buildInstanceState` 只在 `broken !== undefined` 时展开该键（缺席 = 不下发，不写 `false` 占位）；
- `buildInstanceViews` 在 `active === undefined` 时传 `undefined`，否则传 `!isInstanceDiscovered(...)`；
- `GET /state` 与 `POST /refresh` 都传 `deps.getActive()`（该读取面按类型不可缺省）→ **两端口 `broken` 键恒在，取值为 true / false**；
- 实例集合面 `GET /instances` 与三个写端点经 `buildInstanceListResponse`，不传 `active` → **`broken` 整个键缺席**（不为判定新起一次发现），`quota` 照常按取值器下发。

以上与改动前逐字一致，本票未改任何可选键的下发口径，新增用例把这两档钉住。

## 命令读数

| 命令 | 读数 | 日志 |
| --- | --- | --- |
| `pnpm -C packages/dsh-cost-panel test` | **RC=0**，`Test Files 83 passed (83)`、`Tests 2069 passed (2069)`（基线 82 / 2067，净 +1 文件 / +2 用例） | `task-back/logs/impl-7.4-test.log` |
| `pnpm -C packages/dsh-cost-panel typecheck` | **RC=0**（`tsc --noEmit` 无输出；tsconfig 含 `tests/**`） | `task-back/logs/impl-7.4-typecheck.log` |
| `oxfmt --check <2 个改动文件>` | **RC=0**，`All matched files use the correct format.` | `task-back/logs/impl-7.4-fmt-lint.log` |
| `oxlint --config .oxlintrc.json --format=unix --deny-warnings <2 个改动文件>` | **RC=0**，0 error / 0 warning | 同上 |
| `grep -n "instances.map\|buildInstanceViews(\|buildInstanceState(" src/routes/state.ts` | `/state` handler 内 0 处内联 map；全文件仅 `buildInstanceViews` 内一处 `instances.map`（第 170 行），`/state` 第 330 行调共用函数 | `task-back/logs/impl-7.4-accept.log` |
| `grep -rn "buildInstanceViews(" src` | 定义 1 处 + 调用 3 处：`buildInstanceListResponse`、`/state`、`/refresh` | 同上 |
| 变异态单文件用例 | **RC=1**，2 条全红（模拟分叉被捕获） | `task-back/logs/impl-7.4-mutation.log` |

证据新鲜度：`impl-7.4-test.log` / `typecheck.log` / `fmt-lint.log` / `accept.log` 均取自最后一次代码改动（JSDoc 端点措辞修正）之后的终态；`mutation.log` 亦在终态上重做（还原 md5 与终态一致），此后未再改代码。

## 边界与疑点

1. **边界**：只动 `packages/dsh-cost-panel/src/routes/state.ts` 与新增 `tests/routes/instance-views-equivalence.spec.ts`；未改 `tasks.md`；未 `git add` / `git commit`；未碰其它包。工作区另有大量**开工前既存**的未提交改动（并行任务面），本票未触碰。
2. **「逐实例组装只剩一处」的口径**：`state.ts` 里仍有两个函数与实例相关（`buildInstanceState` 单条字段组装、`buildInstanceViews` 数组 map），但二者是「单条 helper + 唯一数组入口」的同一份实现，不是两份等价实现；`/state` 不再自行 map。数组级组装点在包内只有 `buildInstanceViews` 一处。
3. **`/state` 由同步 map 改为 `await`**：`buildInstanceViews` 本就是 async（`/refresh` 早已 await），handler 本就 async，响应形态与字段未变；既有 `/state` 用例全绿可证。
4. **JSDoc 中 `{@link buildInstanceListResponse}`** 指向同文件后文声明，TypeScript 文档链接可解析；未新增导出面。
5. **未做**：未把 `buildInstanceViews` 迁出 `state.ts`。票面只要求 `/state` 复用同一处组装与注释对齐，迁文件会扩大改动面（`refresh.ts` / `route-integration.spec.ts` 的导入路径），不在本票边界。
