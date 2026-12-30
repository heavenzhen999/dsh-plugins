# 任务 5.2 · 静音时段编辑器与非法行校验（实现回执）

## 任务

在配置卡中把静音时段由「多行原文草稿」换成行编辑器：默认空列表、可添加多组 `HH:MM` 起止、可逐行删除；编辑时解析校验，格式非法 / 起止相同 / 整段超长按规则提示且不写入保存值；合法行序列化回 `quietHours` 配置字段。

- 依赖：1.3（`shared/quiet-hours.ts` 解析器）、5.1（九字段顺序与复位/clear/unset 机制）
- 需求：6.5、6.6、7.5、7.6
- 设计：design.md §File Structure Plan（`quiet-hours-editor.tsx` 新建、`settings-card.tsx` 修改、`i18n/index.ts` 增键）、§SettingsCard／QuietHoursEditor、§QuietHours（`MAX_QUIET_HOURS_TEXT_LENGTH`／`overLength`／`invalid.reason`）、§Data Contracts、§Testing Strategy
- 本轮为评审 REJECTED（round 1）整改：空行不写脏、读侧非法行不丢弃、写侧超长不截断保存、行控件可访问名与标签关联、断言改到草稿/保存值面。

## Task Brief

**验收标准**

1. 静音时段行列表默认空；「添加时段」每次加一组空行；每行两侧 `HH:MM` 输入 + 「删除」。
2. 跨午夜合法时段（如 `23:00-08:00`）不作任何提示，按行序序列化。
3. 起止相同的行显示行内 `role="status"` 错误，且该行不进入保存值。
4. 格式非法的行（如 `25:00-08:00`）显示行内错误，且该行不进入保存值。
5. 待填行（两侧去空白后皆空，含纯空白）既不提示、也不序列化（否则会写出 `-`）。
6. 已持久化的非法行在读侧照实成行、可改可删，不静默丢弃。
7. 整段文本超 `MAX_QUIET_HOURS_TEXT_LENGTH`（1024）时按 `overLength` 整段提示：读侧不逐行匹配，写侧不把超长/截断结果写进草稿与配置，并提示本次改动未保存。
8. 合法行与非法行混排时只序列化合法行，非法行仍留在编辑器里报错。
9. 清空全部行 = 空列表；保存走 5.1 既有的 clear/unset 语义。
10. 复位键仍是「恢复默认」：默认态禁用，点它只改草稿不写配置。
11. 行控件带行序可访问名（`开始时间 1` / `结束时间 1`…），字段标签关联第一行的开始输入。

**完成定义**：`client/components/settings/quiet-hours-editor.tsx`（+ 同名 `.module.css`）存在；`settings-card.tsx` 的静音时段行改由它渲染且保持字段行数据属性契约；`i18n/index.ts` 的 zh / en 双侧有行编辑器文案；`settings.spec.tsx` 覆盖上列行为。

**设计约束**（design 指定做法，逐条照做）

- 草稿仍是 `state.field('quietHours').text`，解析 / 序列化只用 `parseQuietHours` / `serializeQuietHours`；新增 / 删除 / 编辑行都经 `actions.edit('quietHours', serialized)`。
- 不重复实现格式规则：单行校验把该行喂给共享 `parseQuietHours`，`reason` 直接用共享的 `format` / `equal` 判定。
- 超长按共享解析器的 `overLength` 判定（不另立长度常量）。
- 不写面向用户的字面量：全部文案走 `KEY` 键（新增 8 键，zh / en 齐备）。
- 不动 host 配置与共享 QuietHours 解析器；不改共享设置框架。

## 实现要点

- `QuietHoursEditor` 持有「行列表」本地态（含正在编辑的非法行与待填行），草稿文本是提交面：每次编辑只把**非空且合法**的行按原顺序序列化后 `onChange` 出去，因此草稿与保存值永不包含非法行，也不会出现 `-` 这种残缺行。
- 读侧逐行成行（`rowsOf`）：先整体判 `overLength`（超长整段拒绝、不逐行匹配），否则按行序把每一行转成行——`parseQuietHours` 报出的非法行同样成行显示错误，用户可改可删，不再被静默丢弃；拆不出结束侧的原文整段留在开始侧输入里。
- 外部改写草稿（复位 / 清空 / 快照刷新）时按新文本重建行；编辑器自己提交的文本不回灌，否则正在输入的非法行与已持久化的非法行会被「只含合法行」的草稿当场清掉。
- 写侧超长（提交结果以 `parseQuietHours(serialized).overLength` 判定）不写入草稿：行与整段错误都保留，草稿仍是上一次未超限的合法文本，文案明说本次改动未保存；因此配置里不会出现被截断的半截内容。
- 复位键复用共享 `SettingsResetButton`，禁用判据 = 草稿为空（空草稿即 clear 即默认态，与共享 `isDraftAtDefault` 同口径）。
- 可访问名：字段标签是 `<label htmlFor=第一行开始输入 id>`（无行时不给 `for`），每个输入带行序名 `[t(KEY.quietHoursStart), index + 1].join(' ')`。

## 5.1 既有语义保持

- 九行字段顺序、字段行数 / 复位按钮数（9 = 9）、字段规格表登记形态（`quietHours` 仍是 `multiline`：存储形状没变，只换了呈现）全部未变；字段标签仍带 `data-settings-field-label`（由编辑器渲染，仍在同一字段行内）。
- 「恢复默认」「删除全部行」都只改草稿，保存分别落地 `unset(['quietHours'])`；默认态点保存不写该键。
- 5.1 用例中依赖多行文本框的 6 处断言改成行编辑器驱动（加行 / 填值 / 删除行），断言的语义（复位只改草稿、清空写 clear、非默认复位回落空）逐条保留；`copy-audit` 的分母期望由 21 → 29 → 30（新增 9 个取词点，按该用例既有约定同步读数）。

## RED 证据（实现前）

**首轮**（仅测试与 i18n 契约改动，无编辑器实现）：

```
pnpm -C packages/dsh-session-notification test --maxWorkers=1
```

`Test Files 1 failed | 22 passed (23)`、`Tests 14 failed | 399 passed (413)`；代表失败

```
TestingLibraryElementError: Unable to find an accessible element with the role "button" and name "添加时段"
（当前 DOM 只有 <textarea id="quietHours">，即旧的多行草稿控件）
```

日志：`task-back/impl-5.2-red.log`。

**整改轮**（先改测试：行序可访问名、空行不写脏三例、持久化非法行、超长不截断，全部针对现实现）：

```
pnpm -C packages/dsh-session-notification test --maxWorkers=1
```

`Test Files 1 failed | 22 passed (23)`、`Tests 18 failed | 401 passed (419)`；失败点即上列新契约（行序可访问名让全部编辑器用例先红，空行/非法行/超长用例各自缺行为）。

日志：`task-back/impl-5.2-red-2.log`。

## GREEN 证据

| 命令 | 结果 | 日志 |
| --- | --- | --- |
| `pnpm -C packages/dsh-session-notification test --maxWorkers=1` | `RC=0`，`Test Files 23 passed (23)`、`Tests 419 passed (419)`，`字典命中率 30/30`、`拼句命中 0 条` | `task-back/impl-5.2.log` |
| `pnpm -C packages/dsh-session-notification typecheck` | `RC=0` | `task-back/impl-5.2-typecheck.log` |
| `node scripts/check/r-client/index.mjs` | `RC=0`，`check:client通过（扫描 8 项）` | `task-back/impl-5.2-rclient.log` |
| `pnpm exec oxfmt --check <本次改动文件>` | `RC=0` | `task-back/impl-5.2-fmt.log` |
| `pnpm exec oxlint --deny-warnings <本包 client 面>` | `RC=0` | `task-back/impl-5.2-lint.log` |

用例（`tests/client/components/settings/settings.spec.tsx` · `· 静音时段行编辑器（需求 6.5 / 6.6 / 7.5）`）：

1. 默认空列表 / 加行后两侧输入提示为 `HH:MM` / 空行不提示
2. 空列表加一行空行即保存 → 保存 op 只有别的字段、`quietHours` 仍是默认空值（空行不会被写成 `-`）
3. 已有合法时段再加一行空行 → 保存值仍是原文本
4. 连加两行空行 → 保存值不含残缺行
5. 已持久化的非法行（`09:00-09:00` / `25:00-08:00`）读侧照实成行、分别报 equal / format、可改可删，改好后只落合法行
6. 行控件按行序命名、字段标签关联第一行开始输入
7. 跨午夜合法两组按行序序列化（`23:00-08:00\n12:00-13:00`）
8. 删除中间一行后其余保持原顺序
9. 起止相同 → 行内错误、不进保存值（合法行仍在）
10. 格式非法 → 行内错误、不进保存值
11. 合法 / 非法混排 → 只序列化合法行
12. 已持久化整段超长 → 整段提示、不逐行匹配、不进保存值
13. 行数增长到整段超长 → 保留全部行 + 整段「未保存」提示，配置里没有越限那一行、也无截断结果；删一行后提示消失
14. 只读部署下时段行 / 删除 / 添加全禁用

## 改动文件

- 新增 `packages/dsh-session-notification/src/client/components/settings/quiet-hours-editor.tsx`
- 新增 `packages/dsh-session-notification/src/client/components/settings/quiet-hours-editor.module.css`
- 修改 `packages/dsh-session-notification/src/client/components/settings/settings-card.tsx`（静音时段行改由编辑器渲染；导入 `SettingsResetButton`）
- 修改 `packages/dsh-session-notification/src/client/components/settings/settings-card.module.css`（静音时段行壳 / 复位键定位）
- 修改 `packages/dsh-session-notification/src/client/i18n/index.ts`（8 个新键，zh / en 双侧）
- 修改 `packages/dsh-session-notification/tests/client/components/settings/settings.spec.tsx`（行编辑器用例 + 5.1 的 6 处断言迁移 + 文案键契约）
- 修改 `packages/dsh-session-notification/tests/client/i18n/copy-audit.spec.ts`（分母期望 21 → 30）

## CONCERNS

- **行壳自渲染**：design 写「复用共享 `SettingsFieldRow`」，但共享行组件不接受自定义内容（按 `spec.kind` 内建控件），只能在本包按同一数据属性契约（`data-settings-field-row` / `data-settings-field-label` / `data-settings-reset`）自渲染静音时段行；视觉数值（72px 右内衬、12px 顶距、文字按钮形态）与共享行同值。改共享组件加 children 属越界，故未做。
- **半填写行会提示格式错误**：只要行的任一侧非空且整行不是合法时段就提示 `格式需为 HH:MM`（先填开始、还没填结束时会短暂出现）。取「任何非空即校验」的直白口径；失焦才校验需额外状态，本任务未做。
- **越限那次改动不写入草稿**：行与整段「未保存」提示都保留，配置保持上一次未超限的合法文本；页面底部保存键由共享框架渲染，卡无法单独禁用，故以「草稿不写入 + 整段提示」实现「不保存越限内容」。
- **包外既有门禁红点（非本任务引入，未修）**：`node scripts/check/r-code/index.mjs` 报 `src/shared/types/config.ts:11 R-CODE-SHARED-TYPES-CONFIG-FILE`（该文件由前序任务提交，未被我修改，且共享类型不在本任务边界）；`node scripts/check/r-repo/index.mjs` 报仓根未跟踪目录 `.research/` 越出布局允许集（工作区既有产物）；`oxfmt --check` 全包扫描时报 `tests/client/behaviors/notification-bridge.spec.ts` 格式偏差（该文件由 4.2 提交，未被我修改；本次改动文件逐个 `--check` 均通过）。`check:client`、`check:docs`、包级 typecheck / test 均绿。
- **`quietHours` 仍以 `multiline` 登记**：字段规格表的 `kind` 描述的是存储 / 解析形态（文本），呈现换成行编辑器后保持 `multiline` 不变，避免影响宿主 `parse` 语义与 5.1 的字段契约用例。
