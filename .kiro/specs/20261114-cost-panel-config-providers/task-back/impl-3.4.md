STATUS: READY_FOR_REVIEW
TASK: 3.4
RC: 0
EVIDENCE: task-back/impl-3.4.log
---

## 变更摘要

- **S1**「删除最后一个实例」改为**连续取两次 `/state`**：两次都断言 `instances === []` 且两次数组逐字节相等；fixture 仍在 `providers.deepseek.baseUrl` 留旧痕迹（闸门重开的复活形态是 `legacy-deepseek`），写面载荷断言（`Array.isArray` / `=== []`）移到两次外部可见断言之后。
- **S2** 更新用例补四处不可变字段断言：更新后响应与随后 `/state` 中，目标实例的 `sourceProviderId` / `kind` 与更新前快照逐字相等，并钉成 `'deepseek'` / `'deepseek'`。
- **S3** 清掉 `:393` 的冗余 `text(after.instances?.[0]?.id)` → `after.instances?.[0]?.id`；复查 `grep 'text(.*\.id)'` 零命中。
- **变异 E**（写面删空改整键 `unset`）→ S1 那条转红：`expected [ { id: 'legacy-deepseek', … } ] to deeply equal []`；**变异 F**（`applyPatch` 顺手改写不可变字段）→ S2 那条转红：`expected 'openrouter' to be 'deepseek'`。两次均原样还原，`git diff --stat HEAD -- packages/dsh-cost-panel/src` **空输出**。
- 五条验收全 RC=0：typecheck / test（41 files、1002 passed，本文件 9 例）/ build / lint / fmt:check。
- 只改 `tests/routes/instances-integration.spec.ts` 一个测试文件，`src/**` 零改动；未改 `tasks.md`、未提交。

## 证据明细

### 判别力：每条用例的「外部可观察状态」

| 用例 | 断言的外部状态 | 若实现回退到「只调写缝 / 只回 200」 |
| --- | --- | --- |
| 创建联动 | 响应 `instances` 长度为 2、新实例字段与 id（`≠ inst-a`）、旧实例 `JSON.stringify` 逐字节相同；随后 `/state.instances` 与响应体**逐字节相等** | 变异 A 转红 |
| 更新联动 | 目标三字段换新；目标 `sourceProviderId` / `kind` 与更新前逐字相等；旁观者与更新前快照逐字节相同；`/state` 与响应体逐字节相等 | 旁观者被重建/补默认、不可变字段被改写即红（变异 F） |
| 删除联动 | 名单 `['inst-a']`；剩余实例与删除前快照逐字节相同；`/state` 同步 | 变异 B 转红 |
| 删空 | **连续两次** `/state.instances === []` 且两次逐字节相等；写面载荷 `Array.isArray === true` 且 `=== []` | 变异 D / E 转红（收到 `legacy-deepseek`） |
| 五类失败 | 各一条具体错误码 + `writes` 长度为 0 + `/state` 与失败前逐字节相同 | 失败留在状态里即红 |

`/state` 与写端点响应**逐字节相等**这一条是「跨端点联动」的核心判据：两处若各自算一份投影（或写端点只回写缝输入），字节比对会先红。变异 C（`/state` 不投影实例数组）下本文件 3 例转红，证明这套用例钉在 `/state` 组装点上。

### 变异 A（创建端点落盘后回显旧状态）

```
git diff --stat HEAD -- packages/dsh-cost-panel/src
 packages/dsh-cost-panel/src/routes/instance-collection.ts | 3 ++-
$ pnpm -C packages/dsh-cost-panel test → RC=1
❯ tests/routes/instances-integration.spec.ts (9 tests | 1 failed)
  × 创建：响应回声新实例，随后 /state 出现同一实例，旧实例逐字节不变
AssertionError: expected [ Array(1) ] to have a length of 2 but got 1
AssertionError: expected [ 'inst-a' ] to deeply equal [ 'inst-a', 'inst-generated' ]
```

（同批 `instances.spec.ts` 的「成功：落盘新数组、返回 200 + 新状态（含新实例）」亦转红——说明新用例与 3.3 单测在这条上同源但独立成立。）还原后 `git diff` 为空、9 例全绿。

### 变异 B（删除端点删错实例）

```
git diff --stat HEAD -- packages/dsh-cost-panel/src
 packages/dsh-cost-panel/src/routes/instance-item.ts | 2 +-
$ pnpm -C packages/dsh-cost-panel test → RC=1
❯ tests/routes/instances-integration.spec.ts (9 tests | 1 failed)
  × 删除：列表缩短，剩余实例逐字节不变，/state 同步缩短
AssertionError: expected [ 'inst-b' ] to deeply equal [ 'inst-a' ]
AssertionError: expected '{"id":"inst-b","label":"要删的",...}' to be '{"id":"inst-a","label":"主订阅",...}'
```

### 追加变异 C / D（同轮试过，均转红）

- C：`state.ts` 的 `const instances = config.configProviders ?? []` → `[]` ⇒ 本文件创建/更新/删除 3 例转红。
- D：`config-write.ts` 删空时 `delete nextRaw['configProviders']` ⇒ 「删空」用例转红，`/state.instances` 收到 `[{ id: 'legacy-deepseek', … }]`（迁移复活）。**该变异先暴露了替身的表达缺陷**：初版替身只按「值」落盘，键被 unset 时仍把 `undefined` 写回配置引用，等价于「键消失」这一点没有被真实建模；据此改为按 raw 键存在性落值，并把外部可见断言提到写面载荷断言之前，改后重跑该变异仍红（判别力保留）。

### 整改轮变异 E / F（评审 S1 / S2 的判别力验证）

- **E** `config-write.ts` 删空改整键 `unset` → S1 那条转红：
  `AssertionError: expected [ { id: 'legacy-deepseek', …(6) } ] to deeply equal []`；
  同批 `shared/config-write.spec`「删空写 `[]`，且该键仍在 raw 配置里（不是 delete）」亦转红。
- **F** `instance-ops.ts` 的 `applyPatch` 顺手写 `next.sourceProviderId = 'openrouter'` /
  `next.kind = 'openchannel'` → S2 那条转红：`AssertionError: expected 'openrouter' to be 'deepseek'`；
  `instances.spec` 两条 PATCH 用例亦转红。
- 两次均 `git checkout -- packages/dsh-cost-panel/src` 还原，`git diff --stat HEAD -- packages/dsh-cost-panel/src` 空输出。

### 宿主持久化的模拟边界（不越界主张）

`configEditor.edit` 替身只复刻「`change(current)` 产出 → 落盘 → 插件读到新值」与「抛错 → 配置原样」两半；真实宿主的原子写、`reconcileProfilePatches` 失败回写、以及每次 `edit` 之后**插件重挂**（`fiber.resolveConfig` + loader reconcile）不在本文件模拟范围，也不声称验证。重挂路径与「重挂后 client 是否自动重读」按票面属范围外，已登记在 `docs/limits/cost-panel.md`。

### 五条验收

| 命令 | RC | 证据 |
| --- | --- | --- |
（整改轮实测，日志前缀 `t34b-`。）

| 命令 | RC | 证据 |
| --- | --- | --- |
| `pnpm -C packages/dsh-cost-panel typecheck` | 0 | `/tmp/t34b-tc.log` |
| `pnpm -C packages/dsh-cost-panel test` | 0 | `/tmp/t34b-test.log`（41 files / 1002 passed，其中 `instances-integration` 9 例） |
| `pnpm -C packages/dsh-cost-panel build` | 0 | `/tmp/t34b-build.log` |
| `pnpm lint` | 0 | `/tmp/t34b-lint.log` |
| `pnpm fmt:check` | 0 | `/tmp/t34b-fmt.log` |

改动面：本票唯一代码改动 = 新增 `packages/dsh-cost-panel/tests/routes/instances-integration.spec.ts`（9 例）；
`git diff --stat HEAD -- packages/dsh-cost-panel/src` **空输出**（两次变异均原样还原）。
`task-back/*.log` 不入库，故 `git status --porcelain -uall` 只见本票回执 `.md` 与该 spec；
新出现的 `review-3.4.md` 属评审方产物，不在本票改动面内。
