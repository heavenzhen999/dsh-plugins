---
STATUS: READY_FOR_REVIEW
TASK: 3.1
TASK_BRIEF: dsh-figma-mcp 卡骨架：三段结构与草稿接线
BOUNDARY: FigmaMcpSettingsCard
EVIDENCE: task-back/logs/typecheck-figma-31.log, task-back/logs/typecheck-figma-31-probe.log, task-back/logs/test-figma-31-red.log, task-back/logs/lint-figma-31.log, task-back/logs/fmt-figma-31.log
---

## 评审收口（F1 / F2 / F3）

- **F1（props 面泛型实参）**：`FigmaMcpSettingsCardProps` 改为 `extends ConfigCardProps`（与 `packages/dsh-cost-panel/src/client/components/settings/cost-panel-settings-card.tsx:47` 同形），删除 `ConfigValues` 类型导入（`BRIDGE_PLUGIN_RELEASE_URL` 保留）。卡不再把 `ConfigCardState<ConfigValues>` 的窄化压力推给 4.1 的座位拼装，也未用 `as` / `@ts-expect-error` / 放宽泛型兜底。
- **F1 实证**：临时探针 `src/client/components/settings/probe-t31.tsx` 写 `export const probe: FigmaMcpSettingsCardProps = { ...baseProps, api }`（`baseProps: ConfigCardProps`），`pnpm -C packages/dsh-figma-mcp typecheck` 下该文件 **0 条**错误；同次读数里包内其余错误分布与终态一致（`index.ts` 1、`register.ts` 2、`tests/**` 19）。探针读毕即删，`git status` 中无残留。日志 `logs/typecheck-figma-31-probe.log`。
- **F2（取值写法）**：字段行取值改为 `value={state.value[field]}`（`ConfigCardProps` 的 `state.value` 是 `Record<string, unknown>`，`SettingsFieldRowProps.value` 是 `unknown`，直取无需转换）。
- **F3（按字段表出行）**：删除 `const ENABLED_FIELD = FIGMA_MCP_FIELDS[0]`（不再写死下标），参数段改为 `FIGMA_MCP_FIELDS.map((spec) => …)` 逐行渲染：`key={field}`、`const draft = state.field(field)`、`text={draft.text}`、`invalid={draft.invalid}`、`value={state.value[field]}`、`onEdit((next) => actions.edit(field, next === 'true'))`、`onReset(() => actions.reset(field))`；无字段名的规格（分组标题等）不出行（无宿主寻址键）。字段表当前只有一条，行为与读数不变，判据落在「不写死下标」。

## 变更摘要

- `packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.tsx` 整卡改写：
  - props = 共享卡面 `ConfigCardProps`（`{ state, actions, t }`）＋ 注册点注入的 `api: FigmaMcpCardApi`；旧 `FigmaMcpSettingsScope` 类型别名随 scope 面一并删除（由 4.1 改接注册点时连带消费）。
  - 三段固定序 `parameters → verify → status`，各为一个 `<section data-config-section="…">`，无段标题；验证段与状态段各含一个独立行容器（`.verifyRow` / `.statusRow`），不共容器。
  - 参数段：字段表逐行产 `SettingsFieldRow`（`spec` / `value` / `text` / `invalid` / `disabled` / `labels` / `t` / `onEdit` / `onReset` 全传，`disabled={!state.writable || state.saving}`），其后接使用前置指引说明块（Release 链接，需求 8.9）。
  - 验证段：测试按钮（宿主 `Button`，`loading` 期间禁用）＋结果文案；状态段：桥档读数 `role="status"` 行。两处请求只经 `api`，卡内无 `fetch`、无 `scope.set` / `scope.mutate` / scope 订阅。
  - 不再渲染卡头、版本行、保存行与「已覆盖」「已更新」类文案，也不渲染任何徽章容器；卡根不再挂 `SettingsCardShell`。快照就绪态改读共享卡面 `state.status`（状态行判据），不为 status 另开 scope 订阅。
- `packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.module.css` 同步收口：删 `body` / `testRow` / 自绘 `testButton`（测试按钮改用宿主 `Button`，`R-2-CL-DESIGN-8`），补 `card` / `section` / `verifyRow` 三段几何；保留 `guide*`、`testResult*`、`statusRow`。
- 未触碰共享包、另两包、字段表、i18n、注册点（`register.ts` / `index.ts`）、`tests/**` 与 `tasks.md`；无 `TODO` / `TBD` / `FIXME`、无未接线桩。

## 契约核对（先读实现，未凭记忆）

- `ConfigCardProps`（`packages/dsh-plugin-shared/src/client/components/settings/plugin-config-page.tsx:80`）：`{ state: ConfigCardState<T>; actions: ConfigCardActions; t: ConfigPageTranslate }`，默认 `T = Record<string, unknown>`；卡按默认实参消费，与 `dsh-cost-panel` 先例同形（其 `CostPanelSettingsCardProps extends ConfigCardProps`）。
- `state.field(field)` 给 `{ text, overridden, invalid }`，`state.status` 为 `'loading' | 'ready' | 'unavailable'`；`state.value` 是已保存叶值的扁平面（深路径由共享投影摊平）。
- `SettingsFieldRow`（`.../settings-field-row.tsx:62`）：`spec` / `value` / `text` / `invalid` / `disabled` / `labels` / `t` / `onEdit` / `onReset` 形参齐全；复位启用态由行内 `isDraftAtDefault(spec, text)` 判（卡不另写判据），徽章分支恒关（`overridden: false`），布尔形态由行内渲染 `Switch` + 一个 `[data-settings-field-label]`，复位按钮带 `[data-settings-reset]`。
- M1 先例（`cost-panel-settings-card.tsx:47` 与 `register.ts:66-78`）：卡 props = `CostPanelSettingsCardProps extends ConfigCardProps` + 包内 `api`；注册座位 `{ ...props, api: deps.getApi() }` 一次拼装——本卡同形，F1 修好后该拼装可直接类型通过（探针已实证）。
- `FigmaMcpCardApi`（`card-api.ts`）已存在且唯一 `fetch` 点，本卡只读消费 `readBridgeStatus` / `runProbe`，未改该文件。

## 证据明细（F4）

- **类型**：`pnpm -C packages/dsh-figma-mcp typecheck` → `RC=2`，共 22 条错误，**卡文件 0 条**。逐文件点名承接票：
  - `src/client/index.ts` 1 条（TS2724 缺 `FigmaMcpSettingsScope`）→ **4.1**
  - `src/client/components/settings/register.ts` 2 条（TS2724 同项、TS2769 旧座位 props 不匹配）→ **4.1**
  - `tests/client/components/settings/figma-mcp-settings-card.spec.tsx` 18 条 → **5.1**
  - `tests/client/components/settings/register.spec.ts` 1 条（TS2724 同项）→ **5.1**
  - 结论：**F1 修好后该卡不再向 4.1 递任何类型压力**——座位的 `{ ...props, api }` 拼装在 `ConfigCardProps` 面直接通过（探针 0 条）；4.1 剩余的 2 条来自它自己仍按旧 scope 面引用卡（删 `FigmaMcpSettingsScope` 与改 `registerBundleConfigPage` 本就在 4.1 票内）。日志 `logs/typecheck-figma-31.log`。
- **测试（预期红）**：`pnpm -C packages/dsh-figma-mcp test` → `RC=1`，`Test Files 1 failed | 18 passed (19)`，`Tests 18 failed | 451 passed (469)`；18 条失败全在既有 `tests/client/components/settings/figma-mcp-settings-card.spec.tsx`（旧实时写入 / 壳 chrome / scope 断言，逐条对应票面 5.1），`register.spec.ts` 运行期仍绿。日志 `logs/test-figma-31-red.log`。
- **静态**：`npx oxlint --deny-warnings packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.tsx` → `RC=0`（0 warnings / 0 errors）；`npx oxfmt --check` 同文件 → `RC=0`。日志 `logs/lint-figma-31.log`、`logs/fmt-figma-31.log`。
- **卡内禁项**：`grep -nE "actions\.save|scope\.(set|mutate)|fetch\(|SettingsCardShell|PLUGIN_VERSION"` 卡文件 → 仅注释命中（说明性文字），无代码命中。

## 结构核对（改 map 后未走样）

- 恰三段且顺序固定：`data-config-section` 依 `parameters` → `verify` → `status` 各出现一次（`figma-mcp-settings-card.tsx:170 / 210 / 238`），无第四段。
- 无段标题：卡内无 `h1`–`h6` 节点（`grep -n "<h[1-6]"` 零命中）；段标题改由宿主承担。
- 行容器独立：`verify` 段内仅一个 `.verifyRow`（按钮 + 结果文案），`status` 段内仅一个 `.statusRow`（`role="status"`），两者不同属一个行容器。
- 字段逐行：参数段的行数 = 字段表可寻址项数（当前 1）；标签数 = 复位按钮数 = 1 的判据仍由单条 `SettingsFieldRow` 结构保证，5.1 落动态断言。

## 红点清单（18 条，全部由 5.1 承接）

1. 卡体渲染（单开关 + 使用前置指引 + 测试连接） > scope 缺席：不渲染任何节点（fail-open）——旧 props 面（`scope` 早退）已删，由 5.1 改写。
2. 卡体渲染… > 默认折叠：卡头可见、卡体不可见——卡不再渲染卡头（需求 5.4、6.x），由 5.1 改写。
3. 卡体渲染… > 展开后：恰 1 个 SettingRow + 开关 + 指引段 + 状态行——`SettingRow` 已换 `SettingsFieldRow`，由 5.1 改写。
4. 卡体渲染… > 实时写入：拨动开关即发一条 set，卡内无 Save / 放弃按钮——写入模型已改草稿 + 保存，由 5.1 改写。
5. 同值不发写（判据由壳持有） > 零交互零写入——壳已不在卡内，由 5.1 改写。
6. 同值不发写 > 快照推入与当前相同的值 → 仍零写入——同上，由 5.1 改写。
7. 行内写入反馈两态 > 写入被接受 → 该行 role="status" 显示「已更新」——「已更新」类文案已从卡内移除（需求 6.1），由 5.1 改写。
8. 行内写入反馈两态 > 写入被拒绝 → 该行 role="alert" 显示「更新失败」——同上，由 5.1 改写。
9. 豁免点 > 仅改 value 不动状态行文案——scope 订阅已删，由 5.1 改写。
10. 豁免点 > status 离开 ready → 壳换成加载占位——壳已不在卡内，由 5.1 改写。
11. 测试连接 > 不带请求体 POST，成功结果显示文件数与耗时——取数改注入 `api`，断言形态随 5.1 改写（行为等价）。
12. 测试连接 > 失败信封回落 fail 文案——同上，由 5.1 改写。
13. 测试连接 > 网络层失败 → 与失败信封同形——同上，由 5.1 改写。
14. 状态区文案 > 已连接 → status.ready——状态段改用 `state.status`，由 5.1 改写。
15. 状态区文案 > 未启用 → status.unmounted——同上，由 5.1 改写。
16. 状态区文案 > 依赖未安装 → status.dependencyMissing——同上，由 5.1 改写。
17. 状态区文案 > 桥已起但插件未连接——同上，由 5.1 改写。
18. 状态区文案 > 状态拉取失败 → status.unknown——同上，由 5.1 改写。

## 可观察完成对照

- 同一快照下字段标签数 = 复位按钮数 = 1：参数段按字段表出行，当前字段表 1 项 → 1 条 `SettingsFieldRow`，行内产 1 个 `[data-settings-field-label]` 与 1 个 `[data-settings-reset]`；动态断言由 5.1 落测。
- 编辑字段与点「恢复默认」不发保存调用（`actions.save` 0 次）：卡内无任何 `actions.save` 调用点，`onEdit` 只走 `actions.edit`、`onReset` 只走 `actions.reset`；保存由宿主 `SettingsForm` 底部操作行独占（需求 4.1–4.4、6.2）。
- 页面节点无「已覆盖」类文案与空徽章容器：卡内不渲染 `Tag` / 徽章节点，`SettingsFieldRow` 的 `overridden` 恒假（徽章分支关闭，需求 5.1–5.3）。
- 三段齐全、无段标题、段序固定：见上「结构核对」（需求 8.1）。
- 启用字段不可用态只在 `writable=false` / 保存中出现（D-01）：`disabled={!state.writable || state.saving}`，未引入插件行信号，也未造第二套注入面（需求 10.1、10.3；10.2 由 7.2 承接，本票不实现、不声明）。

## CONCERNS

- **typecheck 中间态为红（22 条，均在边界外）**：`index.ts` 1 + `register.ts` 2 → 4.1；`tests/**` 19 → 5.1。卡文件 0 条，且不再向 4.1 递类型压力（F1 探针实证）。票面「typecheck 必须 RC=0」与同票边界「不许改 `register.ts` / `index.ts` / `tests/**`」在 3.1 这一时刻不可同时满足（`tasks.md` 执行说明亦写明波间 `test` / `typecheck` 可能红）；本票按边界优先执行，未为变绿越界、未加兼容层或断言。
- **secret 类字段行文案为空串**：`SettingsFieldRowLabels` 的 `secretConfigured` / `secretUnconfigured` / `secretShow` / `secretHide` 在布尔形态下不可达；本包字典无对应键（2.1 只补了复位 / 非法值两键），本票边界不许改 i18n，故给空串而不新造取词键（需求 11.1 的唯一出处纪律）。若后续本包引入 `text` 形态，需由对应票补字典键并接线。
- **D-01 未核过项**：需求 10.2（行停用时就地提示）缺行启用态信号，本批不造第二套注入面；启用字段按已保存取值渲染，10.2 由 7.2 记承接（本票 `_Requirements` 未声明 10.2）。
