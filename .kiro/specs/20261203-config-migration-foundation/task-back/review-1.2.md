---
STATUS: APPROVED
TASK: 1.2
RC: 0
EVIDENCE: task-back/impl-1.2.log
---

## 变更摘要

- 判定 APPROVED：第 1 轮四类整改逐项核实成立（生命周期、泛型、EN 默认字典、判别力断言），未发现新增越界或隐藏耦合。
- 生命周期：`bind` 移出组件体，改由注册期的 `configPageModelOf` 绑一次（`plugin-config-page.tsx:129-137`、`plugins-config-slot.ts:96-98`），组件只消费传入的 `config`（:114-120、:164-166）；disposer 里 `model?.dispose()` 兜住监听（:112-116）。与宿主 `bind` 的真实语义一致（宿主 lib `index.js:6979-6985`：`bind` 往 `listeners` 加一条、返回缓存式 store，只有 `dispose()` 清得掉）。
- 判别力：`bindCount` / `listenerCount` 是对替身模型状态的真读数而非调用次数占位（stub `:317,334`），且断言作用在注册器真实构造的那只模型上（spec `:184` 走真实入口、`:196-200` 从构造留档取实例）。
- 泛型：`ConfigCardProps<T = Record<string, unknown>>` + `state: ConfigCardState<T>`（`:61,79-83`）与 design `:367-371` 逐字一致；注册边界保持 `ComponentType<ConfigCardProps>`，与 design `:333` 一致。
- 文案：EN 默认字典已删净（全仓 `CONFIG_PAGE_TEXT_EN` 引用 0 处），缺键回落仍只在 `t(key) === key` 时触发（`:65-67`），无路径被打断。
- 单点：`namespace → get`（slot `:95`）、`packageName → key`（`:104`）仍各只出现一次；`configPageModelOf` 不接触包名与命名空间，搬 bind 未拆散映射。
- 边界：7 个文件全在 `packages/dsh-plugin-shared`；`plugins-config-slot.ts` 属 1.1 boundary，本轮改动是为承接「bind 必须移出组件体」的整改，有据不越界。
- 证据新鲜度：代码最后改动 13:03:05（README），`check:all` 9/9 与包级 197/19 的读数为其后产生，故按纪律未重跑任何已验证命令。

## 证据明细

### 机械检查

| 项 | 结果 |
| --- | --- |
| 回归 | PASS：包级 19 files / 197 tests RC=0；`check:all` 9/9 RC=0（均取自 impl-1.2.log §C–D，产生于最后一次改动之后） |
| 残留标记 | CLEAN：改动文件与新增文件对 `TBD|TODO|FIXME|HACK|XXX|.only(|.skip(|it.todo` 零命中 |
| 密钥 | CLEAN：私钥 / `sk-` / `ghp_` 模式零命中 |
| 静态 | PASS：typecheck RC=0（走真实 d.ts，故 `ConfigPageStore` 与宿主 `SnapshotStore` 的兼容由 tsc 判定）；`SettingsFormModel`、`SettingsForm` 均为真值导入而非 type-only |
| 边界 | WITHIN：7 文件全在 `packages/dsh-plugin-shared`（含 README 的公开面表同步） |
| RED | VERIFIED（按代码路径）：见下「判别力」 |

### 第 1 轮四类整改的逐项核实

1. 监听泄漏 —— 成立。绑定点唯一（`grep -rn '\.bind<'` 仅 `configPageModelOf` 一处），注册期一次、组件体零次；`FormConfigPage` 只 `useSyncExternalStore(store.subscribe, ...)`。
2. 泛型退化 —— 成立。接口形态与 design 一致，`T` 由 `ConfigCardState<T>` 实际使用；此文件内的实例化一律用默认参数，这与 design `:333` 把注册边界的 `card` 写成裸 `ConfigCardProps` 同形，属 design 自身形状，不是摆设参数。
3. EN 默认字典 —— 成立（删除，且无遗留消费者）；兜底语义未变。
4. 空转断言 —— 成立。不可用分支改为「挂载 → 卡内 `edit('threshold', 90)` → 取值 80→90、`dirty` 变真、DOM 同步」（spec `:354-387`）。旧写法（no-op `UNAVAILABLE_ACTIONS`）会让这三条同时红。

### 判别力核对（对应 lead 的 ②）

- `listenerCount` 读 `listeners.size`，挂载 +1、卸载 −1；`bindCount` 在 `bind` 内自增。
- 若把 `bind` 放回组件体：注册期 `atRegistration` = 0（`:433` 红）、循环内卸载后不回落（`:442` 红）、末尾 `bindCount` = 2（`:446` 红）。三条互相独立，不是同一条的重复计数。
- 断言对象是注册器真实构造的模型实例（`modelOf()` ← `settingsFormModelLog.at(-1)`），不是另造一只替身，因此不存在「断言打在无关对象上」的空转。

### 发现（非阻塞）

1. Suggestion — 订阅面本身没有判别力用例。`useSyncExternalStore` 是承重路径（首个快照之后的 scope / 草稿 / 保存失败态都要靠它推到页面），但现有 12 条用例要么静态渲染、要么只断言节点在位与计数回落；把 `useSyncExternalStore` 改成一次性 `store.getSnapshot()` 后成套仍会全绿（挂载中 `listenerCount === 2` 这个中间态也没有断言）。建议在 2.1 依赖该页面前补一条：挂载 → `model.actions().edit(...)` → 断言卡 props 与 DOM 随动。
2. Important（spec 面，不属本任务缺陷）— en 框架文案失去承接。删掉 EN 默认字典后英文由各包 en 字典承载（`plugin-config-page-text.ts:9-12`），但 `tasks.md` 无任何一条要求各包补齐这 7 个 `CONFIG_PAGE_KEY`；4.4 的判据是「本包自持文案」可查，不含共享框架键。en 语言下这 7 句将回落中文，与本仓「共享 NS 同时上 zh/en」的既有惯例（`PLUGINS_SETTINGS_TAB_TEXT`）不一致。请调度侧在 4.4 或 2.1/2.5/2.9 的可见完成句里点名，否则该覆盖无人承接。
3. FYI — impl-1.2.log §A 的探针读数不可复现（`leak-probe.spec.tsx` 已删），它证明的是「替身计数随挂载增长」这一机制，不是「正式用例变红」。判别力已由上面按代码路径独立核对补足，故不阻塞；后续同类整改建议直接改坏实现跑正式用例取证。
