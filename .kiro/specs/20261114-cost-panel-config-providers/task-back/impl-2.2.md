STATUS: READY_FOR_REVIEW
TASK: 2.2
RC: 0
EVIDENCE: task-back/impl-2.2.log
---

## 变更摘要

- **窄口径落点**：`credentials.ts` 新增 `resolveInstanceOwnCredential(instance, deps)`——只走步骤 1（实例自己的 `credentialRef` → 凭据缝），**不进入**步骤 2 路由发现与步骤 3 AMR；空/空白/非法 ref 直接 `no-credentials`（零 IO）。既有 `resolveInstanceCredential` 的回落语义**原样保留**（取数面继续用宽口径）。
- `index.ts`：`getInstanceCredentialConfigured` 改接窄口径入口（此前接宽口径，即 F1 缺陷）；`route-face.ts` / `state.ts` 的缝注释与两层判据措辞同步为窄口径。
- **F2 裁决落地**：`StateResponse.instances` 保持可选（旧 host 兼容），`StateView` 覆盖为必填 `instances: InstanceStateView[]`，兼容面收在 `normalizeStateView` 的 `?? []` + 逐项 `isInstanceStateView` 过滤；host 类型面因此是硬的。
- 因 `StateView` 变必填，三处既有字面量同步补 `instances: []`（`client/behaviors/api.ts` 归一返回值、`tests/client/behaviors/api.spec.ts` 与 `store.spec.ts` 的 `StateView` fixture）——属类型联动的机械同步，非行为改动。
- **四条新用例场内容**（不截断链路，`settings` / `amrProfile` 一律**可命中**）：
  1. `E10`（组装点）：自己 ref 命中 → `true`；ref 不可解析 + 发现级可解析 → `false`；ref 不可解析 + AMR 有 controlKey → `false`；并断言发现级 ref 从未被问。
  2. `E6`（组装点）：空/非法 ref 时判定面与凭据缝**零调用**，即便发现级有可解析 ref。
  3. `N1–N5`（`credentials-instance-own.spec.ts`）：窄口径入口的 5 条单测，含 N3 同实例宽/窄口径对照（宽口径 `amr-profile` 命中为 `true`，窄口径必须 `false` 且 AMR 零调用）。
  4. `R2` / `R3`（`apply()` 真实装配）：宿主 `llm-pi-ai.apiKeyEnv` 可解析 / AMR 档案有 controlKey 时，**先断言 provider 级 `configured:true` 前提成立**，再断言该实例标记为 `false`。
- **自证变异**：F1a（组合根改回宽口径）→ R2/R3 转红；F1b（窄口径入口内部退回 `runChain`）→ N2/N3/N4/E10/R2/R3 转红；F2（`instances` 兜底常数化）→ 归一化用例转红。均实做、均还原。
- 五条验收全 RC=0（typecheck / test 933 passed·36 files / build / lint / fmt:check）。未改 tasks.md，未提交。

## 证据明细

### RED（实现被 `git stash` 摘除，只留测试）

`pnpm exec vitest run tests/behaviors/credentials-instance-own.spec.ts tests/behaviors/state-instance-credentials.spec.ts tests/routes/state-instances.spec.ts` → RC=1，`18 failed (18)`（`resolveInstanceOwnCredential` 尚未导出，模块解析即失败）；还原后同一命令 RC=0、`18 passed`。

### 变异实验（自证要求：判定面改回回落口径必须转红）

| 变异 | 结果 |
| --- | --- |
| **F1a** 组合根接回宽口径 `resolveInstanceCredential` | RC=1，**R2 / R3 转红**（`expected false to be true`） |
| **F1b** 窄口径入口内部退回 `runChain`（走步骤 2/3） | RC=1，N2 / N3 / N4 / E10 / R2 / R3 共 6 条转红 |
| **F2** `normalizeStateView` 的 `instances` 改成常数 `[]` | RC=1，归一化用例转红（合法项被丢弃） |

三处变异分别还原（`cp` 备份），还原后文件与变异前逐字一致（`git diff --stat` 复核，见日志）。

### 场内容用例的关键点（为什么现在抓得住 F1）

- 旧版把 `settings()` 置 `undefined`、`amrProfile()` 置 `null`，等于把链路截断成「只剩实例自己的 ref」——判定面任何**更宽**的实现都绿。
- 新版**一律让步骤 2/3 处于可命中状态**：`settings.get('llm-pi-ai')` 下 `providers['deepseek-official'].apiKeyEnv = KEY_ROUTED`（缝里可解析），AMR 走真实文件读取（`AMR_HOME` = tmp 目录的 `config.json`）。
- 每条冒充用例**先断言前提成立**（provider 级 `credential.configured === true`），再断言实例标记为 `false`——避免「因为前置条件没构造出来，所以恒为未配置」这种假绿。

### 验收命令（全 RC=0）

```
pnpm -C packages/dsh-cost-panel typecheck   RC=0
pnpm -C packages/dsh-cost-panel test        RC=0   36 files / 933 tests passed
pnpm -C packages/dsh-cost-panel build       RC=0
pnpm lint                                   RC=0
pnpm fmt:check                              RC=0
```

### CONCERNS

- **窄口径的语义边界**：实例 ref 填了合法但未登记的名字时，即便该 provider 在 DSH 侧有可用凭据，卡片也会显示「未配置凭据」——这是裁决要求的口径（标记只反映**这张实例卡自己**填的引用）。代价是「ref 拼错」与「ref 未填」在 UI 上无法区分；若后续需要区分，需另加字段（本任务不预置）。
- **取数面仍是宽口径**：`resolveInstanceCredential` 未改，余额请求仍会回落到发现级 / AMR。故存在「标记未配置、取数却能成功」的组合；这是两个面服务不同问题（一个回答「用户有没有为这张卡配凭据」，一个回答「能不能拿到 key」），已在此显式记录，交由 9.1「按实例取数」阶段确认是否要同步收窄。
- `StateView.instances` 变必填后，绕过 `normalizeStateView` 直接 `as StateView` 的点位在运行期可能读到 `undefined`。已扫过全部 16 处（`rg -n 'as StateView' packages/dsh-cost-panel/tests`）：15 处是 `JSON.parse(host 响应体) as StateView`（host 恒下发该键，且这些用例不读 `instances`），1 处是 `store.spec.ts` 的旧 host 载荷（`as unknown as StateView`，专门验「旧 host 只有四字段」的降级路径）；两处类型断言都不受必填化影响，无遗漏。
