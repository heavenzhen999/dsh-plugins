# 包配置槽契约（票 1 核对结论）

来源：`packages/dsh-plugin-shared/src/client/behaviors/plugins-config-slot.ts`、`packages/dsh-plugin-shared/src/client/components/settings/plugin-config-page.tsx`。读取时点 2026-12-12，HEAD `30046349`。

1. **四字段**：`BundleConfigPageOptions` 由四样东西组成——`packageName`（槽 key，逐字等于 npm 包名）、`namespace`（配置命名空间 = profile 条目 id，与槽 key 不同名）、`fields`（`readonly ConfigFieldSpec[]`）、`card`（`ComponentType<ConfigCardProps>`）（`plugins-config-slot.ts:62-69`）。
2. **注入 props**：宿主交给注册项组件的只有 `BundleConfigPageProps` 的 `view?: 'summary' | 'page'` 与 `t?: ConfigPageTranslate`；卡的 props 由包装层补全为 `ConfigCardProps = { state: ConfigCardState, actions: ConfigCardActions, t }`，卡不解构宿主注入对象（`plugin-config-page.tsx:80-84`、`:87-90`）。
3. **保存通道**：注册期用 `ctx.configForms.get(namespace)` 取 scope，经 `projectConfigScope` 造深路径投影后建 `SettingsFormModel`，投影与模型都只在注册期 bind 一次（`plugins-config-slot.ts:93-99`）；卡侧写盘只经 `actions.edit(field, value)` / `reset(field)` / `save()`，读草稿态经 `state.field(name)`，读已保存值经 `state.value`（`plugin-config-page.tsx:50-77`）。注册项的 `locale: options.namespace` 同时是配置取数位与字典 NS，宿主据此合成 `t`（`plugins-config-slot.ts:107`）。
4. **重复注册**：同一 `ctx` 上同 `packageName` 只落一条（WeakMap 去重），重复调用**返回既有外层 disposer、不抛错**；该 disposer 同时清去重键、释放模型、摘掉注入项（`plugins-config-slot.ts:77`、`:90-91`、`:114-118`）。
5. **`inject` 必含 `slots`**：`ConfigSlotContext` 只要求 `slots`（`inject` / `register`），`configForms` 可选、缺服务时按「命名空间不可用」注册（`plugins-config-slot.ts:47-59`）。因此客户端入口的 `inject` 数组必须含 `'slots'`，否则 `ctx.slots` 为空、注册点无法落槽。
