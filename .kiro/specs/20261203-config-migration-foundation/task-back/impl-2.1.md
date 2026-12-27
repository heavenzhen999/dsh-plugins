---
STATUS: READY_FOR_REVIEW
TASK: 2.1
RC: 0
EVIDENCE: task-back/impl-2.1.log
---

# 2.1 (P) 成本面板注册点切槽

## 变更摘要

- **注册点切槽**：`registerSettingsCard` 从聚合函数 `registerPluginsSettingsCard` 切到共享面按包槽注册器 `registerBundleConfigPage`——槽 `plugins.bundle.config`、槽 key 逐字等于包名、取数用配置命名空间 `NS`。旧注册（聚合 Tab 协商 + 自有子槽 + 卡序常量）在同一改动里卸掉，注册路径只剩一条。
- **注册项去排序**：只剩 `{ name, key, locale }`；无 `order` / `priority` / `id`。包内 `SETTINGS_CARD_ORDER` 导出删除，`PLUGINS_SETTINGS_CARD_ORDER` 引用归零。
- **`inject` 保留 `configForms`**：`packages/dsh-cost-panel/src/client/index.ts` 的 `inject = ['locale', 'slots', 'configForms']` 未动，`package.json dsh.client.inject` 未动——切槽后 `configForms` 由注册器按 `get(NS)` 继续消费，G1 精确断言兜住。
- **中间态（spec 明文允许）**：卡此刻仍只认旧注入面 `{ scope, api, t }`，座位只透传 `t` 与 deps 的 api、**不回填 `scope`**，故卡按旧契约「缺 scope 不渲染」；整页仍由 shared 包装组件成页（摘要 / 整页 / 不可用三分支）。字段规格表先传空表，由 2.2 登记。
- **缺服务的语义变化**：缺 `ctx.configForms` 从旧注册面的「fail-open 跳过注册」改为「仍注册、页面走不可用回退并给范围说明」（shared 1.2 的口径）。
- **包名常量归位**：`PLUGIN_PACKAGE_NAME` 移到注册点（槽 key 的唯一定义处），`index.ts` 导入并转出，公开导出面不变。
- **测试**：`settings.spec.tsx` 的 09 段重写为按包槽注册面（注册项 / 页面组件中间态 / 摘要视图）；`client-inject.spec.ts` 新增 G1c 静态锁（旧注册面字符串归零），G2 改为新槽名与单 NS 字典；`tests/stubs/ui-primitives.ts` 补 `SettingsFormModel` / `SettingsForm`（注册器在注册期构造并绑定表单模型，桩必须可达）。

## 证据明细

- 前置：`pnpm install --frozen-lockfile` → RC=0（`Already up to date`）。
- **RED（实现前）**：`pnpm -C packages/dsh-cost-panel test` → RC=1，**2 个文件失败 / 6 条用例失败 / 1926 条通过（共 1932）**。失败集中在新注册面断言上：`settings.spec.tsx` 09 段（仍走旧聚合注册，`injectCalls` 是 `['settings.plugins.tab','heaven.plugins.settings.item']`、注册项带 `order`）与 `client-inject.spec.ts` G2（仍断言旧槽名与聚合 Tab 的共享 locale）。
- **GREEN**：`pnpm -C packages/dsh-cost-panel test` → RC=0，**78 个文件 / 1932 条用例全绿**。
- **类型**：`pnpm -C packages/dsh-cost-panel typecheck` → RC=0。
- **格式/静态**：`oxfmt --check` 5 个改动文件 → RC=0；`oxlint --deny-warnings` 同 5 文件 → RC=0。根级 `check:all` 按环境纪律未跑，由 lead 统一跑。
- 改动文件：
  - `packages/dsh-cost-panel/src/client/components/settings/register.ts`
  - `packages/dsh-cost-panel/src/client/index.ts`
  - `packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx`
  - `packages/dsh-cost-panel/tests/client/client-inject.spec.ts`
  - `packages/dsh-cost-panel/tests/stubs/ui-primitives.ts`
- 未改：`packages/dsh-plugin-shared/src/**`、其他包、`docs/**`、`scripts/**`；未改 `package.json`（`dsh.client.inject` 原样）；未提交。

### 任务/需求逐条对应

| 要求 | 断言 | 落点 |
| --- | --- | --- |
| 注册点切到按包槽，旧注册同提交卸掉 | `injectCalls` 恰为 `['plugins.bundle.config']`；`registered` 恰 1 条；源码静态面不含 `registerPluginsSettingsCard` / `PLUGINS_SETTINGS_CARD_ORDER` / `SETTINGS_CARD_ORDER` / 旧子槽名 | `settings.spec.tsx` 09-G1；`client-inject.spec.ts` G1c |
| 槽 key = 包名，取数 = NS（需求 1.1 / 1.2 / 2.1） | `meta.key === '@heavenzhen999/dsh-cost-panel'`、`meta.locale === NS`、`configForms.get` 恰一次且以 `NS` 调用 | 09-G1 |
| 注册项去 `order` 与卡序常量引用 | `meta` 无 `order` / `priority` / `id`；`SETTINGS_CARD_ORDER` 导出已删（静态锁字符串归零） | 09-G1；G1c |
| `inject` 保留 `configForms`（任务第 3 条） | `client.inject` 精确等于 `['locale','slots','configForms']`；提供包仍在 `dsh.client.inject` 列表 | `client-inject.spec.ts` G1 / G1b |
| 不在聚合页重复出现（需求 1.2） | 只注册按包槽；`locale.calls` 恰 1 条（聚合 Tab 的共享 NS 随旧席位一起不再注册） | G2 |
| 中间态：卡在旧注入面时不渲染，页面仍成页 | `configForms` 缺席时仍注册 1 条；page 视图渲染不可用范围说明、不出现旧卡「立即刷新」键；summary 视图只出一行摘要 | 09-G2 / G3 |
| `_UI_` SC-07 | 本票只落注册点；字段四项、样式与屏对照由 2.2 / 4.1 / 4.5 承接 | — |

## 中间态红点（如实报，不据本地全绿掩盖）

1. **包详情页的配置页此刻是空壳**：卡按旧契约不渲染、字段规格表为空表，页面只有宿主表单框架（不可用态下连保存行都没有）。该红点由 **2.2**（卡的 props 面 + 四项字段行化）承接，spec 2.1 条目明文允许切槽提交当次不全绿。
2. **聚合 Tab 里该包消失**：需求 1.2 的预期结果，不是回归；其余五包仍在聚合 Tab（旧席位与旧子槽保留到末批）。
3. **spec 4.1 的成本面板配置页断言现在必红**（停用态快照非空、字段取值等于已保存值、非启用字段可编辑）：这些断言依赖字段行与卡面，由 **2.2** 实现、**4.1** 验收。
4. **文档旧口径未同步**：`packages/dsh-cost-panel/README.md:79`、`docs/limits/cost-panel.md:11`（自有子槽 / `order` = 70 / Tab 标题）、根 `README.md:111`（聚合 Tab 容器）仍描述旧注册点。本票 boundary 不含文档，且 `docs/limits/**` 属规则面禁改；spec 3.2 只收口版本号与根 README 卡头举例，机制文字无明确承票——见 CONCERNS 1。
5. **卡文件头注释仍写旧子槽**（`cost-panel-settings-card.tsx:2`）：卡文件属 2.2 boundary，本票不改；2.2 改卡时一并改写。

## CONCERNS

1. **文档机制口径无票承接**（对应红点 4）：`packages/dsh-cost-panel/README.md` 与 `docs/limits/cost-panel.md` 的「注册在本仓自有 list 子槽 / order = 70」段落，以及根 `README.md:111` 的聚合 Tab 描述，在 spec 任务表里没有对应票（3.2 只收版本号与卡头举例）。建议在 3.2 扩一句或落到末批删聚合 Tab 的票里，否则本 spec 收尾后文档仍在描述已不存在的入口。
2. **空字段表是刻意占位**：若在 2.2 之前做 SC-07 人工对照，会看到「配置页无字段、无保存行」。这是 spec 2.1 的中间态口径，不是实现缺陷；2.2 会把它补成四项各一行。
3. **根级门禁未跑**（环境纪律：worktree 内另有子代理在改 open-design / session-notification），`check:all` 的 9 项结果由 lead 统一裁定。

## 复现命令

```bash
pnpm install --frozen-lockfile
pnpm -C packages/dsh-cost-panel test        # RC=0，78 files / 1932 tests
pnpm -C packages/dsh-cost-panel typecheck   # RC=0
```
