---
STATUS: APPROVED
TASK: T43
RC: typecheck 2（45 条，src/** 0 条）/ test 1（25 failed / 896 passed）/ oxlint 0 / oxfmt 0 / check:repo 1（17 处，无一由本票引入）
EVIDENCE: 控制器转录评审回执正文；评审者自跑全部命令，原始输出未落在入库文件里，读数以本文件为准
---

## 变更摘要

`dsh-git-worktree` 注册点改写与接线：`src/client/components/settings/register-settings-card.ts` 去掉 `scope` 形参、改收 `ctx` 并调 `registerBundleConfigPage`，签名由「可返回 `undefined`」改为 `(): () => void`；`src/client/index.ts` 无条件在 `ctx.effect` 内注册（顶层 `scope` 读取保留给行为侧）。判 **APPROVED**，无本票整改要求。

## 机械读数（评审者自跑，非采信回执）

| 项 | 读数 | 归属/判定 |
|---|---|---|
| typecheck | RC=2，45 条，`src/**` 0 条 | `client-index.spec` 29 / `settings-register.spec` 14 / `legacy-menu` 1 / `session-lookup` 1；3.4 基线 10 条，其中唯一 `src` 错 `register-settings-card.ts(85,31) TS2769` 本票已消；新增 35 条全在 `tests/**` → 5.3 |
| test | RC=1，25 failed / 896 passed（921） | 3.4 基线 10 failed / 911 passed → 新增 15 条全在 `tests/**` → 5.3 |
| oxlint `--deny-warnings` | RC=0（src） | PASS |
| oxfmt `--check` | RC=0，62 files | PASS |
| check:repo | RC=1，17 处（回执 14 处） | 差值 3 处为并行票 4.2 触发的 `R-1-CM-DOC-6`；`R-1-CL-SLOT-*` 0 命中 |
| 旧子槽名 `grep -rn 'heaven.plugins.settings.item' packages/dsh-git-worktree/src` | 0（RC=1） | PASS；`settings.plugin.item` 2 处只在 `contracts/slot-contract.ts:2,29` |
| TODO/TBD/FIXME/HACK/XXX | 0 | CLEAN |
| Secrets（api_key/secret/token/password/bearer/sk-/ghp_/xox） | 0 | CLEAN |
| Boundary | WITHIN | 本票两文件 + `worktree-settings-card.tsx`（3.4 既有）；无新提交（HEAD 仍 `75241d6d`） |
| RED phase | N/A | 按 `tasks.md:7` 本票不写 `tests/**`；等价证据为评审者自写一次性 spec（4 passed / RC=0）：包名常量 = `package.json` name；`slots.inject` 恰 1 次且槽 = `plugins.bundle.config`；meta 逐字 `{name, key: PLUGIN_PACKAGE_NAME, locale: NS}` 且无 `id/order/tab`；缺 `configForms` 仍 inject+register；同 ctx 重复调用仍 1 条 |

## 逐项复核（1–9，均为评审者亲读源码 / 自跑）

1. **签名真正改口 ✅** `register-settings-card.ts:48` `registerSettingsCard(ctx: ConfigSlotContext): () => void`，无 `undefined`；`index.ts:224` 为 `ctx.effect(() => registerSettingsCard(ctx), …)`，位于 apply 起始段（`:204`→`:224`）无早退截断；旧 `registerSettingsCard(ctx, scope) ?? NOOP` 已删；顶层 `configForms` / `scope` 取值保留（`:230-231`）并被四段门控使用；`NOOP` 仅剩字典 effect 的 `:209`。
2. **注册项形状 ✅** 只传 `{packageName, namespace: NS, fields: WORKTREE_FIELDS, card}`（`:51-57`）；shared 落库 `{name: PLUGINS_BUNDLE_CONFIG_SLOT, key: packageName, locale: namespace}`（`plugins-config-slot.ts:98-108`），并有 shared 自身 spec 佐证（`plugins-config-slot.spec.ts:109-127`）。
3. **旧座位面删净 ✅** `CardSeat` / `CardSeatProps` / `SettingsScopeFace` / `registerPluginsSettingsCard` / `PluginsSettingsTab` / `PLUGINS_SETTINGS_CARD_ORDER` 全 0；`scope === undefined` 仅 1 处残留，是 `switches.ts:43` 的行为侧 fail-open（既有，非座位早退）。
4. **包名常量 ✅** `register-settings-card.ts:36` 与 `package.json:2` 逐字相同；`index.ts:43` 转出；`src/**` 内该字面量仅此 1 处。
5. **slot-contract 保留 ✅** 35 行未删未掏空，仅「无人 import」；`grep -rn 'slot-contract' src tests` 只剩文件自身注释。
6. **旧子槽名 0 ✅**；`README.md:191` 旧名属 6.3（`tasks.md:196-198`）。边界 ✅。

## 重点判定一：29 条 TS 与 11 条 test 是既有替身缺口被合法暴露，不是本票引入宿主依赖（归 5.3）

- 本票未给 `src/**` 添任何宿主依赖：`register-settings-card.ts` 只 import shared + 本包；`ConfigFormsLike` 取自 shared 导出（`NonNullable<ConfigSlotContext['configForms']>`）；两个改动文件里 `@deepseek-ai` 只出现在注释（`index.ts:186`）。
- 29 条全是替身不满足真契约：4 条直接错在 `vi.fn<ConfigFormsLike['get']>` 的返回对象，25 条经 `WorktreeClientContext` 字面量传播；TS 原文为「`get(...)` 返回类型不兼容：`SettingsFormScope<unknown>` 不能赋给 `SettingsFormScope<T>`」—— 替身既缺快照字段、又不是泛型函数。
- 类型收紧不可避免：`registerBundleConfigPage` 入参是 `ConfigSlotContext`，保留旧的松散 `SettingsScopeLike` 只会让 `index.ts:224` 红或逼出 `as` 收窄（更坏）。
- 11 条新增 test 失败全部是替身/断言：6 条 `SettingsFormModel is not a constructor`（栈在 shared `plugins-config-slot.ts:93`）、2 条 `session-lookup` 的 `expected undefined to be defined`、3 条 `dispose is not a function`、4 条旧注册断言反转（实测文案 `expected [ 'plugins.bundle.config' ] to deeply equal [ 'settings.plugins.tab', 'heaven.plugins.settings.item' ]` / `expected [Function] to be undefined`，正是目标行为）。无一条指向 `src/**` 缺陷。

## 重点判定二：shared README 三行属 spec 级冲突（FYI，需控制器裁决）

三行是 `packages/dsh-plugin-shared/README.md` 的 `R-2-CM-SHARE-4`：`registerBundleConfigPage`（新增实际导入方 `dsh-git-worktree`）、`registerPluginsSettingsCard` 与 `PluginsSettingsTab`（实际导入移出 `dsh-git-worktree`）；每行实际导入里同时含 4.2 的 open-in-editor，即两票联合触发，任一票单独修都不绿。原票面 `tasks.md:3` 与 `design.md:21` 明令不改 shared、7.1 的 `_Boundary_` 也未授权改 shared 文档，而 7.1 要求 `check:repo RC=0` —— 不可达。**控制器裁决：把该文件的使用方登记行授权给 7.1（就地修订 `tasks.md` 第 3 行与 7.1 票面），不另开文档票。**

## FINDINGS

- **Suggestion-1**｜5.3 修清单需修正（`tests/client/legacy-menu.spec.tsx:275,319`）：3 条 `dispose is not a function` 的真因是替身 `slots: { inject: vi.fn() }` 返回 `undefined`，而 shared 的注销闭包无条件调 `dispose()`（`plugins-config-slot.ts:113`）—— 只补 `SettingsFormModel` 这 3 条仍会红，须同时让 `inject` 返回 noop disposer。
- **Suggestion-2**｜`tests/client/client-index.spec.ts:1441-1449`「顶层取值恰一次」当前是**假绿**：apply 在 `:224` 抛错，顶层 `configForms.get`（`index.ts:231`）没跑到，`toHaveBeenCalledTimes(1)` 侥幸成立；5.3 补上替身类后它会变 2 次而红，必须改写（按「注册器自取 1 次 + 行为侧 1 次」或按实例同一性判），不得当成已绿跳过。
- **FYI-1**｜shared README 三行与 7.1 授权缺口（已裁决，见上）。
- **FYI-2**｜`SETTINGS_PLUGIN_ITEM_SLOT` 的 re-export 现 0 消费；4.3 票面只要求「解除注册引用」故保留在边界内，属聚合面末批清理。
- **FYI-3**｜每次 apply 会调两次 `configForms.get(NS)`（注册器 1 + 行为侧 1），依宿主「取同一实例」契约无副作用。

## 结论

注册点改写与接线在边界内做全做对（签名改口、四元注册项、旧座位面归零、包名常量单点、contract 保留、旧子槽名 0），包级红点全部可归入 5.3 / 6.3 / 7.1。判 **APPROVED**，本票不要求整改。
