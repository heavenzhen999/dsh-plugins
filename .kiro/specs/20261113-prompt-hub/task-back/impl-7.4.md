---
STATUS: DONE
TASK: 7.4
RC: 0
EVIDENCE: task-back/impl-7.4.log
---

## 变更摘要

1. `src/client/index.ts` 从「只注册字典」升级为组合根：字典 → 设置卡 → 两个按开关门控的 `conversation.input.left` 槽位，全部挂在 `ctx.effect` 上。
2. `ctx.effect` 无依赖数组（body 每次 fiber 激活只跑一次），因此实时挂摘做成「订阅 scope + 带挂载值去重的重同步」：一次翻转 = 恰一次注销或恰一次新注册；开关值未翻转的广播（改模型等）一次都不摘不挂。
3. 新增 `src/client/components/settings/switches.ts`：从 `configForms.get(NS)` 读两个开关，默认值取 `CONFIG_DEFAULTS`（不复制字面量、不自建本地 state）；scope 缺席/未 ready 回落默认值，只有显式布尔才生效。
4. 新增 `src/client/components/settings/register.ts`：把 5.4 的三行卡注册进共享插件设置席位（`id` = plugin-short、`order` 取共享表、`inject` 透传同一个 scope 实例），卡在自己的 effect 里，与按钮存活无关——这是两个开关全关时的恢复通道（需求 7.7）。
5. 数据面接缝：润色走真实 `createPromptHubApi().polish`；条目列表与草稿读侧按面板既有契约传空面（空数组 = 引导态），垂直取数归集成装配。
6. 新增 `tests/client/index.spec.ts`（8 例）：以可数的注册/注销替身钉住「各一次」「数量 2→1→0→2」「无关写不重挂」「两开关独立」「设置卡不随按钮消失」「卸载无悬空」。

## 证据明细

### 变更文件

| 文件 | 说明 |
| --- | --- |
| `packages/dsh-prompt-hub/src/client/index.ts` | 组合根：字典 + 设置卡 + 两个门控槽位；`inject` 扩为 `locale` / `slots` / `configForms` |
| `packages/dsh-prompt-hub/src/client/components/settings/switches.ts` | 新增：开关读面（三态 fail-open，默认值单一来源） |
| `packages/dsh-prompt-hub/src/client/components/settings/register.ts` | 新增：设置卡注册助手（共享席位 + 共享 order 表） |
| `packages/dsh-prompt-hub/tests/client/index.spec.ts` | 新增：8 例 |
| `packages/dsh-plugin-shared/src/client/behaviors/plugins-settings-seat.ts` | 卡 order 表补 `'prompt-hub': 100`（**越界，见 CONCERNS**） |
| `packages/dsh-plugin-shared/tests/client/behaviors/plugins-settings-seat.spec.ts` | 同一张表的钉值用例同步为 10 项（**越界，见 CONCERNS**） |

未改动 `client/panels/**`：两个按钮的注册函数（7.1 / 7.2 已交付）直接复用，门控在组合根完成。

### 判据对照（票面「可观察完成」与关键判据）

| 判据 | 落点 | 断言 |
| --- | --- | --- |
| 开关关闭即不注册该槽位 | `attachGatedSlot` 的 `mounted` 比较 + `dispose?.()` | `关掉「提示词」`：`inputLeftIds()` 由 `[prompt-hub, prompt-hub-polish]` 变 `[prompt-hub-polish]` |
| 注册/注销**各一次** | 计数替身按「槽名/id」分键 | 同上：`disposed(prompt-hub) === 1`、`registered(prompt-hub) === 1`；`重新打开` 后 `registered === 2`、`disposed === 1` |
| 不要每次渲染都重注册（泄漏） | 同上 `mounted` 去重 | `与开关无关的配置写入不触发重挂`：`push({provider, model})` 后条目 id 序列不变、两 id 计数均不变 |
| 槽位数量随之变化 | `inputLeftIds()`（按宿主 `order` 升序） | `2 → 1 → 0 →（重开）2`；顺带断言 `order` 为 12 / 13 常量 |
| 两个开关独立 | 两个独立 effect | `只关「润色」`：只剩 `prompt-hub`，`prompt-hub` 注销次数为 0 |
| 两个都关仍可从设置卡恢复 | 卡在自己的 effect | 全关后 `inputLeftIds() === []`，`PLUGINS_SETTINGS_ITEM_SLOT` 上仍有 `id: prompt-hub`、`registeredCard() === 1`、`disposedCard() === 0`；再 `push` 两个 true 即挂回两枚 |
| 开关值来自配置真源 | `switches.ts` 读 scope | 默认值只由 `CONFIG_DEFAULTS` 派生；缺 `configForms` 时两按钮按默认态挂上、卡跳过且不抛错 |
| 「同值不发写」不在本票重复实现 | `settings/register.ts` 只透传 scope | 卡内写入路径仍是共享 `SettingsCardShell` 的 `commit`，本票没有第二条写入代码 |

### 命令与退出码

```
pnpm -C packages/dsh-prompt-hub test        → RC=0   Test Files 21 passed / Tests 633 passed   （task-back/impl-7.4.log）
pnpm -C packages/dsh-prompt-hub typecheck   → RC=0   tsc --noEmit 无输出                       （task-back/impl-7.4.log.typecheck.log）
pnpm -C packages/dsh-plugin-shared test     → RC=0   Test Files 15 passed / Tests 161 passed   （order 表钉值同步后）
pnpm -C packages/dsh-plugin-shared typecheck → RC=0
```

### RED（`task-back/impl-7.4-red.log`）

```
pnpm -C packages/dsh-prompt-hub test > impl-7.4-red.log 2>&1; echo RC=$?
RC=1   Tests  7 failed | 626 passed (633)
```
失败全为**行为断言**（非模块解析），首版 `index.ts` 只有字典注册：
- 默认态：`expected [ 'locale' ] to deeply equal ArrayContaining{…}`（槽服务未被消费）
- 关「提示词」：`expected [] to deeply equal [ 'prompt-hub-polish' ]`
- 重新打开：`expected [] to deeply equal [ 'prompt-hub', 'prompt-hub-polish' ]`
- 无关写不重挂：`expected +0 to be 1`
- 只关「润色」：`expected [] to deeply equal [ 'prompt-hub' ]`
- 两个都关：`expected [] to deeply equal [ 'prompt-hub' ]`
- 缺配置服务：`expected [] to deeply equal [ 'prompt-hub', 'prompt-hub-polish' ]`

### 突变自检（`task-back/impl-7.4-mutation.log`）

删掉 `sync` 里的 `if (enabled === mounted) return` 去重行 → `RC=1`，3 例变红
（`expected 1 to be +0` ×2 为「不该注销却注销」，`expected 3 to be 1` 为「不该注册却注册」）。
已还原（`cmp` 校验字节一致），还原后全量 633 例全绿。说明「各一次」不是只断言「关掉后没有」的空断言。

### CONCERNS

1. **越界 1（shared，2 个文件）**：`PLUGINS_SETTINGS_CARD_ORDER` 补 `'prompt-hub': 100` 及其钉值用例。理由：shared 是卡 `order` 表与槽名的唯一来源，各消费包禁写副本（本包自写字面量会违反本仓既有约定）；不补则本包无法注册设置卡，「两个都关仍可恢复」就落不了地。
2. **设置卡注册本票已做**：`tasks.md` 把「设置卡注册」列在 9.1，但 5.4 只交了卡组件、无注册点，需求 7.7 的可观察点在本票。9.1 接线时应把它当**自检**而非新接线，避免重复注册（同 id 二次注册会被宿主 list 槽拒绝）。
3. **装配数据面留白（归 9.1）**：`entries` 传空数组（面板注释已定义「空数组即引导态」）、`readDraft` 传 `''`、`inputActions.setDraft` 传空操作、设置卡的 `providers` 传空数组（两段选择显示「未选」占位）。这些都是契约内的空态而非伪造数据，但垂直取数（列表、草稿读侧、provider 枚举）必须在 9.1 完成，否则润色会走「草稿为空」分支。
4. **`slots` 服务在润色侧做了一次显式窄化**：`PolishSlotRegistry` 的注册面没有 `inject` 工厂，与 launcher 的注册面不同构，故 `{ slots } as unknown as PolishSlotContext` 转交一次（注释已写明理由）；组合根另有两次显式窄化：`ctx → PromptHubClientServices`、`ctx → PromptHubSettingsCardContext`（后者保留真实 ctx 以保住共享席位调用 `effect` 的 `this`）。
