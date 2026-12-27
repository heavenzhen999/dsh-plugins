---
STATUS: READY_FOR_REVIEW
TASK: 1.2
RC: 0
EVIDENCE: task-back/impl-1.2.log
---

## 变更摘要

- 整改 Finding 1（监听泄漏）：`SettingsFormModel.bind` 移出组件体。新增 `configPageModelOf(model, scope)`，注册期调用一次生成整页面 `{ store, actions }`；`PluginConfigPage` 只消费传入的 `config`（`useMemo` 绑定与 `model` / `scope` 两个 props 一并删除）。组件的 props 面里已无可绑定对象，绑定位置在结构上只剩下注册期。
- 整改 Finding 2（接口泛型退化）：`ConfigCardProps<T = Record<string, unknown>>` 恢复 design §PluginConfigPage 的泛型，`state: ConfigCardState<T>`；`ConfigCardState<T>` / `ConfigCardActions` / `t` 与 design 的原样一致。
- 整改 Suggestion 1（EN 默认字典不可达）：**选择删**（不是接线），`CONFIG_PAGE_TEXT_EN` 连同其 barrel 导出与 README 行一并移除。理由：① 兜底路径拿不到当前语言——`t` 只回答「解析成什么」，缺键时回答键名，`configPageText` 没有第二个信号可用于选字典；② 同一个 NS 不能补第二份字典——平台 locale 服务对已存在的 `(ns, locale)` 直接抛错，注册器无法替插件追加 en，插件的 NS 字典由各包 `registerPluginLocale` 注册（2.x / 11 面）；③ 于是 EN 兜底在任何运行期路径都取不到值，属死代码。英文文案的真实来源是各包字典的同名键（`t` 命中即优先于兜底），删字典不降级双语能力；用例改判「兜底只给中文 + `t` 命中非键名时以 `t` 为准」。
- 整改 Suggestion 2（空转断言）：不可用分支删掉 `not.toContain(readOnly)`（该分支不挂宿主表单，提示本不可能出现），改为真实挂载下的正向断言——卡的 `actions.edit` 把取值从默认值 80 改成 90、`state.dirty` 由假变真、重渲染后按钮文本随之变 90；整页只读时这三条都不成立。
- 桩（`tests/stubs/ui-primitives.ts`）新增 `bindCount` 与 `listenerCount` 两个读数；新增用例断言「注册期 `bindCount` = 1、`atRegistration` = 1，两次挂载/卸载后两者都不涨、`listenerCount` 回到注册期水平」。判别力已实测（见下）。

## 证据明细

- **RC**：`test` = 0（197 passed / 19 files）、`typecheck` = 0、`pnpm check:all` = 0（9/9）。第 1 次 `check:all` 只红 `fmt:check`（删 README 表格行后列宽失配），`oxfmt` 该文件后复跑全绿。
- **RED / 判别力实测**：把 `bind` 放回组件体的探针跑出 `PROBE bindCount=2 listenerCount=2`（两次挂载各加一条、卸载不回落）；据此本用例首轮即会红（`atRegistration` 变 0、末尾 `bindCount` 变 2）。探针文件已删除，未入库（`impl-1.2.log` §A）。
- **Finding 1 落点**：`plugin-config-page.tsx:129-137`（`configPageModelOf` 是唯一 `bind` 调用点，注册期由 `plugins-config-slot.ts:98` 调一次，其 disposal 仍走既有 `model.dispose()`）；`:164-172` 组件只读 `config.store` 与 `config.actions`；`:114-121` props 面只剩 `fields` / `card` / `config`。
- **Finding 2 落点**：`plugin-config-page.tsx:79-83`（`ConfigCardProps<T = Record<string, unknown>>` + `state: ConfigCardState<T>`）。
- **Suggestion 1 落点**：`plugin-config-page-text.ts` 只剩 `CONFIG_PAGE_TEXT_ZH` 一份兜底，并在模块注释里写明「兜底只有中文一份」的三段理由；`index.ts:63-70` 与 `README.md` 的导出面同步；`grep -rn CONFIG_PAGE_TEXT_EN packages scripts docs README.md` = 0 命中。
- **Suggestion 2 落点**：`plugin-config-page.spec.tsx`「命名空间不可用回退」新增 `不整页只读：不可用分支里卡的 edit 改得动草稿…`（走真实注册入口 + jsdom 挂载 + 点击）。
- **验收项对应的用例**（该 spec 12 条全绿）：视图分支 2 条、整页就绪 3 条（含失败文案左置、停用仍可读）、不可用回退 3 条（字段默认值 / 注册期无 `configForms` / 不整页只读）、文案面 2 条、注册点接线 1 条、挂载生命周期 1 条。
- **文件面**：改 `src/client/components/settings/plugin-config-page.tsx`、`src/client/behaviors/plugins-config-slot.ts`、`src/client/i18n/plugin-config-page-text.ts`、`src/client/index.ts`、`tests/stubs/ui-primitives.ts`、`tests/client/components/settings/plugin-config-page.spec.tsx`、`README.md`；未碰插件包、卡文件、`config-field-specs`（1.3 面），未改 `tasks.md`，未提交。
- **残留**：无 TODO / 开关 / 环境变量残留；`.bind<` 在共享包 src 内仅 1 处（`configPageModelOf`）。
