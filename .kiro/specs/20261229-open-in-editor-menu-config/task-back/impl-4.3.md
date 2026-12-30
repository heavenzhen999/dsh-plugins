---
STATUS: READY_FOR_REVIEW
TASK: 4.3
RC: typecheck=0 test=0 check:all=0 fmt=0 lint=0
EVIDENCE: .kiro/specs/20261229-open-in-editor-menu-config/task-back/impl-4.3.log
---

## 变更摘要

- `tests/locale-meta.spec.ts`：`EXPECTED_ZH_META` / `EXPECTED_EN_META` 的 `description` 按 4.2 更新后的 locale 描述同步（前序遗留的两条旧期望，现 6/6 通过）。
- `src/shared/types/`：`EditorPreference` 从 `config.ts` 拆到新文件 `editor-preference.ts`；`config.ts` 只按 `ConfigValues → Config` 顺序声明两个接口（类型导入新文件）；`index.ts` 具名再导出两处。消费方 9 处 `import type { EditorPreference }` 改指新文件（`src/shared/editor-preferences.ts`、`client/components/settings/editor-preferences-draft.ts`、`client/components/menu/{editor-actions,register,session-menu-contribution,workspace-menu-contribution}.ts` 与 3 个 spec）。
- `src/shared/config.ts` / `src/host/behaviors/config.ts`：`.default(...)` 实参改为直接取用 `CONFIG_DEFAULTS.editorPreferences`（删除拷一份的 `[...]`）；为此把默认值的偏好字段声明为 `[] as EditorPreference[]`（元素类型显式，`satisfies ConfigValues` 不变），默认值仍唯一真源、值面形状与行为不变。
- `src/client/components/settings/fields.ts` / `register.ts`：标识符按 `R-CONFIG-SETTINGS-REGISTER-FILE` 收口——注册进槽的完整字段表（三布尔 + 隐藏草稿标记字段）名为 `FIELDS`，注册 options 写 `fields: FIELDS`；三布尔那一份改名为 `BOOLEAN_FIELDS`。条目集合、顺序与运行时行为一字未变。
- `tests/client/components/settings/editor-preferences-table.spec.tsx`：补 1 例边界用例（偏好含本机未安装的名册 id 与名册外 id 时不出行、不占位、不报错）。
- `tests/client/components/settings/open-in-editor-fields.spec.ts`：随标识符改名同步断言（原 `FIELDS` 三布尔 → `BOOLEAN_FIELDS`；原 `SETTINGS_FIELDS` → `FIELDS`），断言口径不变。
- `packages/dsh-plugin-shared/README.md`：导出使用方清单补登本插件的实际导入（`SettingsResetButton`、`CONFIG_PAGE_TEXT_ZH` 两格 + 两条消费文件明细）。
- `docs/projects/internal-contracts/open-in-editor.md`：§6 字段面与注册 options 的标识符同步为新名。
- 格式：`editors-api.ts`、`tests/host/behaviors/index.spec.ts`、`tests/shared/editor-preferences.spec.ts`、`host/behaviors/config.ts` 四处既有格式不合规由 `oxfmt` 收口（仅空白/换行，无语义改动）。

## 默认值防误改核对

`CONFIG_DEFAULTS.editorPreferences` 改为可变数组类型后，实测 schemastery 解析时**不复用**该实例：`z.object({ p: z.array(...).default(defaults) })({})` 产出的 `p` 与 `defaults` 不同引用（`identity=false`），对其 push 不回流到默认值常量；`.meta.default` 仍等于 `CONFIG_DEFAULTS.editorPreferences`（`tests/host/behaviors/config.spec.ts:48` 断言）。故「默认值唯一真源 + 不被已解析配置误改」两条均成立，`[...]` 拷贝已无必要。

## 红点收口（基线 → 修法 → 复跑）

| 红点 | 基线 RC | 修法 | 复跑 |
| --- | --- | --- | --- |
| `tests/locale-meta.spec.ts` 两条旧描述期望 | test=1（2 例失败） | 期望字面量按新 locale 描述同步 | test=0（776/776） |
| `R-CODE-SHARED-TYPES-CONFIG-FILE` | code=1 | 类型拆分 + `ConfigValues → Config` 只留两接口 | code=0 |
| `R-HOST-CONFIG-FILE`（`.default` 取用形式） | host=1 | 直接取用 `CONFIG_DEFAULTS.editorPreferences` | host=0 |
| `R-CONFIG-SETTINGS-REGISTER-FILE`（`fields: FIELDS`） | config=1 | 注册表更名 `FIELDS`、三布尔表更名 `BOOLEAN_FIELDS` | config=0 |
| `R-PKG-SHARED-USAGE`（使用方清单） | pkg=1（2 处） | shared README 两格 + 两条明细补登 | pkg=0 |
| `fmt:check` 4 个文件 | fmt=1 | `oxfmt` 就地格式化 | fmt=0 |
| 全仓门禁 | check:all=1（2/15 红） | 以上逐项收口 | check:all=0（15 项全绿） |

## SC-1 核对（`ui-design.md` 逐条）

1. **自上而下顺序**：`settings-card.tsx:101-123` 按 `BOOLEAN_FIELDS` 键序渲染三行（会话菜单打开入口 → 工作区菜单打开入口 → 复制目录行），`:124` 紧随渲染表格块；卡片返回 fragment，底部保存操作行由宿主 `SettingsForm` 承担（包内不自渲染）。测试 `settings-card.spec.tsx:205`。
2. **表格只列已安装软件、行结构完整**：`editor-preferences-table.tsx:48-51` 以「已安装 id + 当前偏好」走 `resolveEditorPreferences`（未安装 / 名册外一律不出行），`:99-138` 每行 = 软件名 + 「显示」开关 + 上移/下移按钮。测试 `editor-preferences-table.spec.tsx:96`（未安装不出现）、`:104`（顺序与追加）、本票新增的边界例。
3. **首末行禁用与隐藏联动**：`table.tsx:118`（`index === 0` 禁用上移）、`:129`（末行禁用下移）；开关关闭后菜单子项隐藏见 `editor-actions.ts:61-74`（只取 `resolved.visible`）。测试表格 spec`:118`、`editor-actions.spec.ts:243`。
4. **四项都带恢复默认、表格恢复默认回到名册顺序、保存前不写盘**：三个字段行的复位按钮由共享 `SettingsFieldRow` + `booleanOnlyFieldRowLabels`（`settings-card.tsx:52`）常驻渲染；表格块用共享 `SettingsResetButton`（`table.tsx:84`）；复位 = `stage([])`（`settings-card.tsx:131-134`），空偏好即全部已安装按名册顺序显示（`editor-preferences.spec.ts:24`）；改表格只 `setDraft` + stage 标记字段（`:93-97`），不写盘。测试 `settings-card.spec.tsx:241`（字段复位）、`:484`（表格复位）、`:413`（只 stage 不写盘）。
5. **空态与错误态不阻塞其余项**：`table.tsx:39-43` 的 `emptyStateTextOf` 产出加载 / 错误 / 空三态文案，`:53` 时复位禁用；其余三行不受影响。测试 `settings-card.spec.tsx:362`（空态仍可编辑）、`:371`（失败态仍可编辑与复位）；表格 spec`:207`、`:216`。
6. **加载中与只读**：加载态由 `table.tsx:40` 承接且不阻塞字段行（`settings-card.spec.tsx:337`）；只读时行开关、上移/下移、恢复默认一并禁用（`table.tsx:53/109/118/129`，`settings-card.spec.tsx:269`，表格 spec`:198`、`:223`）。
7. **沿用共享样式与宿主组件，无新增卡壳 / 配置标题 / 保存按钮**：卡体无壳层（`settings-card.tsx:99` 直接返回 fragment），表格块用共享 `SettingsResetButton` 与宿主 `Button` / `Switch`，块内标题仅表格块自身的「编辑器显示与顺序」，不新增卡片标题与保存按钮。测试 `settings-card.spec.tsx:316`（无覆盖徽章）、`:553`（注册形状不变）。
8. **文案全命中包内字典**：表格与字段行全部经 `t(KEY.*)` 取词（`table.tsx`、`settings-card.tsx`、`fields.ts` 的 `labelKey` / `hintKey`），「恢复默认」取自共享 `SHELL_TEXT_ZH[SHELL_KEY.resetDefault]`。测试表格 spec`:241`、`settings-card.spec.tsx:291`、`i18n/locales.spec.ts`。

文案实值（与稿一致）：三行标签「会话菜单打开入口」/「工作区菜单打开入口」/「复制目录行」，表格块标题「编辑器显示与顺序」，列头「已安装软件」/「显示」/「顺序」，行操作「上移」/「下移」，状态「正在检测本机已安装软件…」/「本机未检测到已安装软件。」/「已安装软件检测失败，请稍后重试。」，只读「当前配置为只读，无法调整编辑器显示与顺序。」。

## 回归覆盖（本票首条列明的六类）

| 关注面 | 测试位 |
| --- | --- |
| 四个配置项 | `tests/host/behaviors/config.spec.ts`（四键默认/volatile 面）、`tests/client/components/settings/open-in-editor-fields.spec.ts`、`tests/host/routes/host-integration.spec.ts` |
| 三个菜单目标父项与复制行 | `tests/client/components/menu/{session-menu-contribution,workspace-menu-contribution,open-in-app-menu,editor-actions}.spec.*`、`tests/client-index.spec.ts` |
| 分隔线规则 | `editor-actions.spec.ts:304-`、`workspace-menu-contribution.spec.ts:498-`、`session-menu-contribution.spec.ts:434/497` |
| 设置卡表格显隐与排序 | `editor-preferences-table.spec.tsx`（14 例）、`tests/shared/editor-preferences.spec.ts`（11 例）、`settings-card.spec.tsx:400-` |
| 探测失败 | `settings-card.spec.tsx:371`、`editor-preferences-table.spec.tsx:207` |
| 开关独立性 | `settings-card.spec.tsx:256`、`tests/host/behaviors/config.spec.ts`、两个贡献 spec 的开关组合用例 |

需求映射：3.4/3.7 → 表格只列已安装与切换渲染；3.5/3.6 → 行开关、上下移动与首末行禁用；3.8 → 探测失败不崩溃且其余项可编辑；3.9 → 空态；3.10 → 保存持久化与恢复默认空数组；4.6 → 四项标签/说明与恢复默认；6.3 → 官方 `open-in-app` 共存未动；6.7 → 本表与上节 SC-1 核对。

## 边界核对

- 未改官方插件与宿主源码：官方 `open-in-app` 不在本仓，本仓 `git status` 无任何官方插件或 `@deepseek-ai/*` 宿主路径改动，本包也未新增对官方插件的检测/停用逻辑（需求 6.3）。
- 未改包名（`package.json` 无 diff）、locale 展示名（`locale/zh.json`、`locale/en.json` 无 diff）、包图标（`icon.svg`、`assets/` 无 diff）、版本号与 CHANGELOG（`0.2.0` / CHANGELOG 无 diff）。
- 未改 `.kiro/specs/**/tasks.md`；未创建提交；本回执与 `impl-4.3.log` 不含本机绝对路径（统一写 `<repo>`）。

### 已披露的边界外改动（2 处，请复核）

1. `packages/dsh-open-in-editor/src/client/components/settings/fields.ts` / `register.ts`：任务卡边界写的是「tests」，此项落在包内 client 源码。理由：`R-CONFIG-SETTINGS-REGISTER-FILE` 硬要求注册 options 写 `fields: FIELDS`，而 4.1 的注册表名叫 `SETTINGS_FIELDS`；不更名则 `check:config` / `check:all` 无法转绿。纯标识符改名，条目集合与行为不变，已同步内部契约文档。
2. `packages/dsh-plugin-shared/README.md`：跨包文档面。`R-PKG-SHARED-USAGE` 要求「新增共享导出必须同批提供使用方清单」，清单登记的是**本插件**的实际导入（`SettingsResetButton`、`CONFIG_PAGE_TEXT_ZH`），前例提交 `7c0a59b` 同样在该表登记本插件消费。改动仅 2 个表格单元格 + 2 条消费文件明细，不含共享包代码。

若评审判定上述任一处不属本票边界，回滚方式为各自单文件 `git checkout --`（回滚后 `check:config` / `check:pkg` 会复红，需由承接任务处理）。

## 证据明细

- 包类型检查 `pnpm -C packages/dsh-open-in-editor typecheck` → RC=0。
- 包测试 `pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` → RC=0，40 个文件 / 776 例全通过（新增 1 例）。
- 全仓门禁 `pnpm check:all` → RC=0，15 项全绿（`check:all 通过（15 项）`）；本票按派发指令跑了全仓门禁作收口证据，5.1 仍需以自己那次运行为新鲜证据。
- 改动文件 `oxfmt --check` → RC=0；`oxlint --deny-warnings --format=unix` → RC=0。
- 全部命令与输出见 `task-back/impl-4.3.log`（含开工基线的 6 处红点原文）。

## 承接与待办

- 无本票遗留红点。4.4 运行时冒烟、5.1 全量门禁与覆盖矩阵仍按各自任务执行。
