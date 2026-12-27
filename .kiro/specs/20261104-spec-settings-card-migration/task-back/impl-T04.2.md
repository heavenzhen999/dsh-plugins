---
STATUS: READY_FOR_REVIEW
TASK: 4.2
RC: 0
EVIDENCE: task-back/impl-T04.2.log
---

## 变更摘要
1. **两处裸读改消费 `value`**：删 `:406` `readScopeSnapshot` + `:407` `useSyncExternalStore`；`:419` 的 `current = scope.getSnapshot().value ?? {}` 与 `:478` 的 `...value?.workspaceMenuItems ?? EMPTY_ITEMS` 全撤，条目勾选/命令候选集一律读壳下发的 `value.<field>`，渲染值来源唯一（`rg 'getSnapshot\(\)\.value'` 零命中）。
2. **`?? {}` 与 `CONFIG_DEFAULTS` 的等价依据**：旧值 = `?? {}` 打底 + **逐字段** `?? DEFAULTS.showMenuItems/showWorkspaceMenu`、`?? EMPTY_COMMANDS/EMPTY_ITEMS`；新值 = 壳的 `snapshot.value ?? initialDraft`，`initialDraft = CONFIG_DEFAULTS` 四键齐全且**每键兜底值恰等于旧代码逐字段的兜底值**（两布尔 true、两数组 `[]`）→ 同一组显示值。部分字段缺失的差额由 schema 补齐：四键在 `src/behaviors/config.ts` 都挂了 `.default(CONFIG_DEFAULTS.x)`，就绪快照必带四键，故卡内直读 `value.<field>`、不留第二层 `??`（需求 4.2）。推理与依据写在卡头注释。
3. **`EMPTY_ITEMS` / `EMPTY_COMMANDS` / `DEFAULTS` / `OpenInEditorSettingsView` 全删**：空集合改由 `CONFIG_DEFAULTS.customCommands` / `CONFIG_DEFAULTS.workspaceMenuItems` 提供（模块级稳定引用，非每次渲染新造）；值面类型收敛为 `src/shared/config.ts` 的 `ConfigValues`（四键必填），`client/index.ts` 的 `OpenInEditorSettings` 镜像接口随之删除。
4. **写入口**：四字段全单段 → `commit('<field>', next)`；`workspaceMenuItems` 是**整数组单段写**（`commit('workspaceMenuItems', 全数组)`，不按元素拆深路径）；`customCommands` 亦然。`buildOps` / `titleKey` / `descriptionKey` 删除，`commitPath` / `commitOps` 未取用（无多段字段）；删后的「未列出 id 不丢」由「写回值恒 = 当前列表 ± 本次勾选」结构性承接。
5. **文案与注册点**：`KEY` 常量对象（80 键，含 34 项 `app.*`）+ `satisfies Record<OpenInEditorKey,string>`；删 9 个 chrome/保存类键；`src/client/index.ts` 改 `registerPluginLocale(ctx.locale, NS, { zh, en })` + NOOP disposer。
6. **例外 A**：`tests/client/client-index.spec.ts:248` 同义改写为 `{ zh: { ...SHELL_TEXT_ZH, ...zh }, en: { ...SHELL_TEXT_EN, ...en } }`，`toEqual` 未降级。
7. **例外 B**：`tests/client/i18n/locales.spec.ts` 把 9 个已由通用层自持的 chrome/保存类键从「本包必须有」清单移出（留注释说明），匹配器未降级、`KEY` 集合未动、无关断言未删。
8. **实测新增第三处同类例外（票面未登记，按 A 的授权动作同义改写）**：`tests/smoke.spec.ts:31` `expect(localeRegister).toHaveBeenCalledWith(NS, { zh, en })` —— 换注册点后必红，`toHaveBeenCalledWith` 未降级。全仓定论的宽式探针只覆盖 `localeRegisterCalls` / `locale.calls` 两种拼法，漏了这一形态，请评审追认并入 4.2 边界。
9. **用例**：`tests/client/components/settings/settings-card.spec.tsx` 整块重写（模板 F 的 `makeScope` + setCalls/push/replaceSilently；补「同值不发写」「改快照不重渲染 / 改 value 后重渲染」「勾选按 value 组装（不读快照）」三钉 + 行内 saved/error 两态）；save / revision / draft / buildOps 断言整块删除，编辑器形态业务用例（表格结构、行内编辑、↑↓、删除、添加、非法行留 UI、禁用透传、条目三组、不可用组、探测两态）逐条改到实时写口径。
10. **证据**：typecheck RC=0 / 0 错；test RC=0 / 346 条全绿（23 文件）；票面两条 `rg` 与需求 8.6 / 1.9a 的三条补充 `rg` 全部零命中。

## 证据明细
- `pnpm -C packages/dsh-open-in-editor typecheck`：迁移前 RC=2 / 6 处 error TS（与票面基线逐条一致）→ 迁移后 **RC=0 / 0 错**。
- `pnpm -C packages/dsh-open-in-editor test`：RED **RC=1 / 24 failed | 322 passed（346）**，失败原因逐条同源 `TypeError: Cannot read properties of undefined (reading 'showMenuItems')`（旧卡仍解构被删的 `draft`）→ GREEN **RC=0 / 346 passed（23 files）**。
- 机检：四符号 `rg` RC=1；`getSnapshot\(\)\.value` RC=1；`useSyncExternalStore`（settings/ 内）RC=1；`ctx\.locale\.register\(`（client/ 内）RC=1；`scope\.(set|unset|mutate|write)\(` RC=1；包内类型别名 `rg` RC=1。
- 改动面 9 个文件（见 `.log` §4）；`src/behaviors/config.ts` 与 `tests/client/components/menu/service-face.spec.tsx` 未改；未 commit。
- 原始输出：`task-back/impl-T04.2.log`（RED / GREEN / 机检 / 改动面四段）。
