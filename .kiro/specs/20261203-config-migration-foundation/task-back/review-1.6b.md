---
STATUS: APPROVED
VERDICT: APPROVED
TASK: "1.6 共享面补口：标签取词键、深路径字段与只读态（复审 1.6b）"
RC: 0
EVIDENCE: task-back/review-1.6b.md
---

# review-1.6b · 窄范围复审（只判驳回项是否闭环 + 是否越界）

范围：`review-1.6.md` 的 1 条阻断 + 3 条承接 + 1 条建议。**不重做全量评审**（投影层、草稿语义、
`writable`、键化三处枚举的判据与用例已在 1.6 轮确认，本轮只核驳回项与新增改动）。
方法：自跑命令、自读改动、自做变异；实现者回执（`impl-1.6.md` §7）只当上下文，读数一律不采信。

## 1. 机械读数（本轮复跑）

| 检查 | 命令 | 读数 |
| --- | --- | --- |
| 共享包测试 | `pnpm -C packages/dsh-plugin-shared test` | 22 files / **302 passed**，`RC=0` |
| 共享包类型 | `pnpm -C packages/dsh-plugin-shared typecheck` | `RC=0` |
| 占位标记 / 跳过用例 | `git diff -U0` 新增行 grep `TBD\|TODO\|FIXME\|HACK\|XXX\|.only(\|.skip(` | 0 命中 |
| 全仓类型 | 未跑（题面明令；三消费包正在并行改动，`pnpm -r typecheck` 读数不可信） | N/A |

计数推演与回执一致：303 → 302（删 5 条 `fieldPaths` 用例，加 4 条：占位类型锁 1、占位渲染 2、首段相同深路径 1）。

## 2. 逐条验收

| # | 原驳回项（review-1.6.md） | 现状 | 读数 / 证据 |
| --- | --- | --- | --- |
| 1 | **阻断**：`placeholder?: string` 是规格里仅剩的成品文案位，会上屏、绕过 `t` | **已闭环** | 类型面 `config-field-specs.ts:80` 只剩 `placeholderKey?: string`；渲染面 `settings-field-row.tsx:418` 走 `configFieldText(t, spec.placeholderKey)`、`:455` 仅非空才带 `placeholder`（缺键＝无占位）；同族 `labelKey:48` / `hintKey:50` / `options[].labelKey:73` 一致 |
| 1a | 类型面须有真锁（删掉 `@ts-expect-error` 应报错） | **锁是真的** | 变异 A：删 `config-field-specs.spec.ts:290` 的指令行 → `tsc` `RC=2`，`TS2561: 'placeholder' does not exist in type 'ConfigFieldBase & { kind: "text"; … placeholderKey?: … }'. Did you mean to write 'placeholderKey'?` |
| 1b | 渲染面须有一条断言「`placeholderKey` 经 `t` 取词」 | **有** | `settings-field-row.spec.tsx:553`（`说点什么` → `en:settings.greetingPlaceholder`）、`:561`（缺键→`''`，且 `host.textContent` 不含键名） |
| 2 | **承接**：`fieldPaths` 无生产消费点；需求 3.3 的保存路径全集并未真接进保存链 | **已删净** | 源码 0 命中、导出面 0 命中、测试 0 命中、`README.md` 0 命中（`grep -rIl 'fieldPaths' packages/ docs/` = 0 文件）；`fieldPathOf` 保留且是 `projectConfigScope` 的生产输入（`plugin-config-page.tsx:218`）。需求 3.3 结论见 §3 |
| 3 | **建议**：「首段相同」夹具名实不符（实际首段是 `completed` / `question`） | **已换真夹具** | `config-field-specs.spec.ts:315` 用 `completedEnabled → ['completed','enabled']` 与 `completedNotify → ['completed','notify']`，首段同为 `completed`，名实相符。残余见 §6 承接 2（非阻断） |
| 4 | 越界 | **未越界** | 见 §4 |

## 3. 需求 3.3 结论（不只看测试绿）

**结论：删掉 `fieldPaths` 不削弱需求 3.3；「只写编辑过的路径」原本就由宿主模型保证，`fieldPaths` 只是第二套真相。**

取证（宿主机 `~/Workspaces/deepseek-harness`，只读）：

1. `packages/client/ui-primitives/src/settings-form/form-model.ts:331-351` 的 `plan()` **只遍历 `this.staged`**
   （即被编辑过的字段），每个 staged 字段最多产出一条 op，`path` 恒为 `[field]`；
   `unset` 只在「该字段被清除且原先存储过」（`stored(field)`）时出现——**不存在整组 unset，也不存在未被编辑字段的写**。
2. `save()`（同文件 `:301-320`）只把 `plan()` 的 op 交给 `scope.mutate`，没有第二条写入口。
3. 共享面唯一的写通道是 `configPageModelOf` 的 `actions: model.actions()`（`plugin-config-page.tsx`），
   即宿主模型的 `save`；投影层 `mutate`（`:235`）只把**单段 op** 改写成登记的深路径，**从不新增 op**。
   因此深路径项的一次保存＝一条深路径 op，与浅路径项语义一致。

故 `fieldPaths` 删除后，需求 3.3 仍由 `plan()` 的「按 staged 出路径」保证；保留它反而是与宿主可漂移的第二套真相。

## 4. 变异自证（只在本包内做，`cp → 改 → 跑 → cp 回 → md5`；未用 `git checkout --`）

| # | 变异 | 期望 | 实测 | 复原 md5 |
| --- | --- | --- | --- | --- |
| A | 删 `config-field-specs.spec.ts:290` 的 `@ts-expect-error`（锁是否为真） | 类型面红 | **`tsc RC=2`**，`TS2561 'placeholder' does not exist … Did you mean 'placeholderKey'?` | `90e632add2d4d1a2f5f8718446579000`（= 变异前） |
| B | `settings-field-row.tsx:418` 把取词换成直接打印键名（`spec.placeholderKey ?? ''`） | 渲染面红 | **2 failed / 300 passed，`RC=1`**：「占位文案经 `t` 取词」「占位键缺表…不把键名当占位」 | `95887d8ccb558393ccfc68b56603f343`（= 变异前） |

复原后复跑基线：`test` 302 passed `RC=0`、`typecheck` `RC=0`（md5 双文件与变异前逐字一致）。

**结论**：类型锁不是摆设（删指令即报错），渲染取词不是摆设（直打键名即变红），
「缺键不上屏键名」也有独立断言守着——两条变异都不靠消费包。

## 5. 越界核对

| 面 | 核对 | 结果 |
| --- | --- | --- |
| 本轮改动落点 | mtime ≥ 16:20 的共享包文件：`config-field-specs.ts`(16:31)、`settings-field-row.tsx`(16:31)、`config-field-specs.spec.ts`(16:29)、`settings-field-row.spec.tsx`(16:30) | **全在 `packages/dsh-plugin-shared/**`**，且正是 `_Boundary:_` 的四个模块 + 其用例 |
| `.kiro/**` | `design.md`(16:35) 属题面声明的**控制器同步**；`impl-1.6.md`(16:34) 是实现者回执 | 不归实现者，未计入 |
| 消费包 | `dsh-cost-panel/src/client/components/settings/config-provider-card.tsx`(16:42，> 整改时刻)、`dsh-open-design-mcp/**`、`dsh-session-notification/**` 的改动均属 2.x 并行任务；本轮整改的 4 个文件里没有一个在消费包 | **未越界** |
| `impl-1.6.md` §7.4 的 CONCERNS（`config-provider-card.tsx:278` 把动态通道名塞进 `placeholder`） | 当前该行已是 `const nameSpec = scopedFieldSpec(INSTANCE_NAME_FIELD, instance.id)`，`packages/*/src` 全域 `grep 'placeholder:'` = 0 | 该风险**已被 2.x 代理处理**（非本票所为）；实现者按规定未碰消费包，处置方向 ①（去掉动态占位）已落地 |
| 宿主 | `~/Workspaces/deepseek-harness` 只读 | 未改 |

## 6. 设计文本 ↔ 实现一致（四处同步，改动归属控制器）

| 同步点 | design.md | 实现 | 结论 |
| --- | --- | --- | --- |
| `ConfigFieldSpec` | `path?` / `labelKey` / `hintKey` / `options[].labelKey` / `placeholderKey`（:307-327） | `config-field-specs.ts:48,50,58,73,80` | **一致** |
| `ConfigCardState.writable` | :368 `writable: boolean`；回退分支取真并写明理由 | `plugin-config-page.tsx`：就绪分支 `shell.writable`、回退分支 `true` | **一致** |
| 字段路径投影 | 新增「字段路径投影」节（`:348-355`）：读摊 `value`/`base`/`user`、写还原深路径、`status`/`revision`/`writable` 透传、卡见扁平叶值 | `projectConfigScope` 逐条对得上（读 `flattenLayer`×2 + `flattenPresence`、写单段→深路径、`...snapshot` 透传其余） | **一致** |
| 删 `fieldPaths` | :438 一行已改为「本模块不另出保存路径全集…路径换算只在这里：`fieldPathOf`」；:501 单元清单改成 `fieldPathOf` | 函数与用例均已删 | **基本一致，但 :501 有一处失真**（见承接 1） |

## 7. 必修项

**0 条。** 阻断项已闭环，无越界，无新增缺口。

### 承接（非本票阻断，交控制器；均为一处文本，实现者无法自行动手）

1. **`design.md:501` 称「`fieldPathOf` 的深路径与去重」，但 `fieldPathOf` 没有去重语义**（它只返回单条规格的
   `path ?? [field]`），去重已随 `fieldPaths` 删除，用例也一并删除（`grep '去重\|重复登记\|只出现一次'`
   在 `config-field-specs.spec.ts` = 0 命中）。这是「设计文本宣称了不存在的测试覆盖」，与上一轮驳回的
   名实不符同类。改法二选一：删掉「与去重」，或改成「缺省 `[field]`」。
2. **（建议）`config-field-specs.spec.ts:315` 的括号「不被并成一条」已不可证伪**：`fieldPathOf` 是逐条规格的
   取值面，仓库里不再存在任何「合并」函数，该括号描述的性质无法失败。用例对 `fieldPathOf` 的回归仍有判别力
   （返回 `[spec.field]` 即红），故不阻断；建议去掉括号，或把该判别力挂到仍有生产消费方的
   `projectConfigScope` 的 `deepRoutes` 上（需要一条新用例，不属本票范围）。

## 8. 一句话

阻断项（`placeholder` → `placeholderKey`，取词上屏、缺键空、类型锁真、渲染断言真）已闭环并经两条变异自证；
`fieldPaths` 删净且需求 3.3 由宿主 `plan()` 保证；夹具改名实相符；本轮边界干净 —— **可接受为完成**，
只剩 `design.md:501` 一句「去重」由控制器收口。
