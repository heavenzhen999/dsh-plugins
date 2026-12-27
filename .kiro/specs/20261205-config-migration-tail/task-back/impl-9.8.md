---
STATUS: DONE
TASK: 9.8
RC: 0
EVIDENCE: task-back/logs/impl-9.8-audit.md; task-back/logs/impl-9.8-scan-all.log; task-back/logs/impl-9.8-grep-consumers.log; task-back/logs/impl-9.8-font-decls.log; task-back/logs/impl-9.8-no-touch.log; task-back/logs/impl-9.8-rc.log; task-back/logs/impl-9.8-test-dsh-cost-panel.log; task-back/logs/impl-9.8-test-dsh-plugin-shared.log; task-back/logs/impl-9.8-test-dsh-figma-mcp.log; task-back/logs/impl-9.8-test-dsh-open-design-mcp.log; task-back/logs/impl-9.8-test-dsh-session-notification.log; task-back/logs/impl-9.8-test-dsh-ui-plus.log; task-back/logs/impl-9.8-test-dsh-prompt-hub.log; task-back/logs/impl-9.8-test-dsh-git-worktree.log; task-back/logs/impl-9.8-test-dsh-open-in-editor.log; task-back/logs/impl-9.8-typecheck-dsh-cost-panel.log; task-back/logs/impl-9.8-typecheck-dsh-plugin-shared.log; task-back/logs/impl-9.8-typecheck-dsh-figma-mcp.log; task-back/logs/impl-9.8-typecheck-dsh-open-design-mcp.log; task-back/logs/impl-9.8-typecheck-dsh-session-notification.log; task-back/logs/impl-9.8-typecheck-dsh-ui-plus.log; task-back/logs/impl-9.8-typecheck-dsh-prompt-hub.log; task-back/logs/impl-9.8-typecheck-dsh-git-worktree.log; task-back/logs/impl-9.8-typecheck-dsh-open-in-editor.log; task-back/logs/impl-9.8-oxfmt.log; task-back/logs/impl-9.8-oxlint.log
---

# 回执：9.8 配置页正文档位（13）复核与收敛

## 结论（先看这一段）

九包配置页的**「配置项标签 + 取值控件」没有一包自绘**：`text` / `number` / `secret` 形态由宿主字段类渲染（`.label` = 13、`.input` = 13），`boolean` / `select` / `multiline` 形态由共享字段行自渲染（**无类、无字号声明**，属已登记的迁移差异 D-05，超出本票边界）。因此**本票没有可收敛的包内声明，未改任何源码**（0 文件）；共享 `setting-row.module.css` 在配置页零消费，按票面明令不动。判面内读数全部 = 13，全仓档位扫描仍 RC=0。

**票面前提需要修正**：「已迁六包多数用共享 `SettingsFieldRow`（宿主字段类面）」只对 `text` / `number` / `secret` 成立。八张配置页里**六张的字段全部是布尔 / 下拉 / 多行**（ui-plus、prompt-hub、git-worktree、open-in-editor、figma-mcp、open-design-mcp），另两张只有部分字段走宿主字段类（session-notification 的音量、cost-panel 的实例名与阈值）。布尔 / 下拉 / 多行这三个形态在共享字段行里是**裸节点**（只有 `data-*`，没有 `className`），表里没有可回溯的 `font-size` 声明——「正文档 13」在它们身上既非「已满足」也非「档位外声明」，而是**字段类归属缺位**（`R-2-CL-CFG-14`），见「承接」。

---

## 一、问题 1：字段行标签与取值控件，到底由谁渲染

字段行统一走共享 `SettingsFieldRow`，但它内部有**两条路径**（`packages/dsh-plugin-shared/src/client/components/settings/settings-field-row.tsx`）：

| 字段形态 | 渲染路径 | 标签节点 | 取值控件节点 | 字号来源 |
| --- | --- | --- | --- | --- |
| `text` / `number` / `secret` | 宿主 `SettingsValueField` / `SettingsSecretField`（`SettingsSecretField:467` / `SettingsValueField:480`） | 宿主 `.label` | 宿主 `.input` | `fields.module.css:23` = 13 / `:114` = 13 |
| `boolean` / `select` / `multiline` | 共享字段行自渲染 `nativeFieldOf`（`:325`–`:392`；宿主没有这三类字段组件） | `span` / `label` 仅 `data-settings-field-label`（`:350` / `:367` / `:379`），无类 | 宿主 `Switch` / 原生 `select`（`:355`–`:372`）/ 原生 `textarea`（`:374`–`:382`），无类 | **无声明**（标签靠继承，原生控件按浏览器 UA） |

逐包：

| 包 | 字段（kind） | 标签 / 控件渲染路径 |
| --- | --- | --- |
| dsh-session-notification | `volume`(number) + 3 × boolean | number 走宿主字段类（13）；三个布尔走共享字段行原生分支 |
| dsh-cost-panel | `refreshMs`(select)、`label`(text)、`limitMode`(select)、阈值(number) | text / number 走宿主字段类（13）；两个 select 走原生分支 |
| dsh-ui-plus | `modelBadge`(select)、`enabled`(boolean) | 全部原生分支 |
| dsh-prompt-hub | `enabled`(boolean) | 原生分支 |
| dsh-git-worktree | 4 × boolean | 原生分支 |
| dsh-open-in-editor | 3 × boolean | 原生分支 |
| dsh-figma-mcp | `enabled`(boolean) | 原生分支 |
| dsh-open-design-mcp | `rawConfig`(multiline)、`enabled`(boolean) | 原生分支 |
| dsh-plugin-shared | 不承载配置页 | 提供字段行 / 布尔卡工厂 |

- 宿主声明源（按 `R-2-CL-DESIGN-9` 顺位取已安装包）：`@deepseek-ai/dsh-client-ui-primitives@0.1.7-rc.2` 的 `lib/settings-form/fields.module.css`：`.label:23` = `13px`、`.input:114` = `13px`；宿主 checkout 同文件 `:23` / `:122` 同值。
- 共享字段卡壳 `plugin-config-page.tsx` 全文无 `className` / 样式（`grep` 0 命中），不提供字号上下文。

## 二、问题 2：还有谁自绘标签 / 控件

- **共享 `setting-row.module.css`**：`.title`（`:43`，14）/ `.desc`（`:50`，12）/ `.status`（`:59`，12）。
  消费者实测（`task-back/logs/impl-9.8-grep-consumers.log`）：`SettingRow` 组件在 `packages/*/src` **0 处**消费（仅 shared 自身定义与 `tests/` 用例）；`classes.title` / `classes.desc` / `classes.row` / `classes.status` **0 处**；`classes` 命名空间 **0 处**导入；`rowStatusTextOf` 在 cost-panel 1 处，是纯文案映射、不消费 CSS。**票面担心的「open-in-editor 菜单行复用 `classes.title`」在当前树中不存在**：open-in-editor 菜单行走 `rows.module.css`（`.row` 13px）/ `open-in-app-menu.module.css` 与官方 cell 类 `borrowCellClasses`，与本文件无关。
  → 按票面「若 `SettingRow` 已不再被任何配置页使用就不要动它的字号」，`.title` 保持 14，本票未动该文件。
- **包内自绘文本**（仅 cost-panel 3 份、figma-mcp 1 份、open-design-mcp 1 份、session-notification 1 份样式表有字号声明；其余四包配置卡无自有样式表）：全部是标题 / 分组标题 / 读数 / 说明 / 动作按钮 / 录入弹窗表单，**没有一类是配置项标签或取值控件**（逐条见 audit 日志「四」）。
- **共享组件内部**（`Switch` / 共享 `Select` / 宿主 `Button` / `Tag` / `StateDot`）：按 `R-2-CL-DESIGN-9`「宿主组件内部的字号不回溯、不判」。

## 三、对照表摘要（全文：`task-back/logs/impl-9.8-audit.md`）

判面内（配置项节点内的标签与取值控件）：

| 包 | 节点（类名） | 渲染来源 | 声明位置 | 解析值 | 是否 13 |
| --- | --- | --- | --- | --- | --- |
| dsh-session-notification | `label[for]`（音量）、`input` | 宿主字段类 | `fields.module.css:23` / `:114` | 13 / 13 | ✅ |
| dsh-cost-panel | `label[for]`（实例名）、`input` | 宿主字段类 | 同上 | 13 / 13 | ✅ |
| dsh-cost-panel | 三窗口阈值 `label[for]` / `input` | 宿主字段类 | 同上 | 13 / 13 | ✅ |
| 八包（全部配置页的布尔 / 下拉 / 多行字段） | `[data-settings-field-label]` / `select[data-settings-select]` / `textarea` | 共享字段行（无类） | `settings-field-row.tsx:350/367/379/355/374` | **无声明值** | 判面外（承接 D-05） |

判面外且逐条已判的自绘节点（保持原值，均在 12 / 13 / 14 合法档内）：
`cost-panel`：`.groupTitle` 13、`.instanceProvider` 13、`.readoutLabel`/`.readoutValue` 12（读数，设计稿 `settings.html:52-53` 同为 12）、`.empty`/`.brokenNote`/`.rowNote`/`.listNote` 12、路由面板 `.title` 13 / `.name` 13 / `.meta`/`.desc`/`.idx`/`.sub`/`.verdict`/`.note`/`.empty` 12、`.op`/`.addRow`/`.cancelButton`/`.confirmButton` 12、弹窗 `.label` 12 / `.fieldLabel` 12 / `.subLabel` 12 / `.input` 12 / `.segButton` 12 / `.sheetTitle` 13 / `.missing` 12。
`figma-mcp`：`.guide` 12、`.guideTitle` 继承 12、`.testHint`/`.testResult` 12、`.statusSummary` 12。
`open-design-mcp`：`.title` 14（卡头标题，research-02-debt.md:62 已判「非配置项标签」）、`.note`/`.summary`/`.error` 12、`.kvRow` 13 / `.kvVal` 12、`.resultHead` 13 / `.resultText` 13 / `.mono`/`.chip` 12。
`session-notification`：`.actionButton` 12、`.uploadedState`/`.rowError` 12。
`ui-plus` / `prompt-hub` / `git-worktree` / `open-in-editor`：配置卡无自有样式表。

## 四、改动

**零文件改动**（`packages/**`、`docs/**`、`tasks.md` 均未写；`git add` / `git commit` 未执行）。证据：`task-back/logs/impl-9.8-no-touch.log`（`find packages -name '*.module.css' -newermt '2026-12-05 19:00'` 0 命中，审计面样式表 mtime 全部早于 19:00 开工时刻）。

**若评审认定「配置页内录入弹窗的表单标签与自绘控件」也属本条判面**，待收敛清单是 4 类声明（本票按 `R-2-CL-CFG-13` / `-24` 判为表单面、判面外，故未动）：

| 文件:行 | 类 | 现值 | 拟改 |
| --- | --- | --- | --- |
| `cost-panel/src/client/components/settings/add-provider-dialog.module.css:28` | `.label`（新增实例弹窗两级选择标签） | 12 | 13 |
| `cost-panel/src/client/components/settings/route-panel.module.css:307` | `.fieldLabel`（新增路由弹窗四字段标签） | 12 | 13 |
| `cost-panel/src/client/components/settings/route-panel.module.css:330` | `.input`（弹窗内「思考等级」原生 select） | 12 | 13 |
| `cost-panel/src/client/components/settings/route-panel.module.css:351` | `.segButton`（弹窗内「适用时段」段控件） | 12 | 13 |

同一批控件里的两个下拉由共享 `Select` 承载（`select.tsx` 的 `TRIGGER_STYLE.fontSize = 14`，镜像官方设置行选择器），改它需动共享组件，越出本票边界（票面只允许动配置页样式表与 `setting-row.module.css`）——所以即便把这 4 条改了，「标签 13 / 控件 14」仍不齐，这也是本票把弹窗判为判面外的第二个理由。

## 五、命令读数

| 命令 | 读数 | 日志 |
| --- | --- | --- |
| `node .kiro/specs/20261205-config-migration-tail/task-back/scan-tiers.mjs --all` | **RC=0**；九包 `violations=0`，`档位外声明：0 处`（cost-panel css=5 font-size=42 radius=15；figma-mcp 1/3/0；git-worktree 5/21/14；open-design-mcp 1/10/5；open-in-editor 2/2/2；plugin-shared 1/3/0；prompt-hub 4/18/11；session-notification 1/3/1；ui-plus 2/1/1） | `impl-9.8-scan-all.log` |
| `pnpm -C packages/dsh-cost-panel test` | **RC=0**，`Test Files 83 passed (83)`、`Tests 2069 passed (2069)` | `impl-9.8-test-dsh-cost-panel.log` |
| `pnpm -C packages/dsh-plugin-shared test` | **RC=0**，`Test Files 20 passed (20)`、`Tests 249 passed (249)` | `impl-9.8-test-dsh-plugin-shared.log` |
| `pnpm -C packages/dsh-figma-mcp test` | **RC=0**，20 文件 / 487 用例 | 同名日志 |
| `pnpm -C packages/dsh-open-design-mcp test` | **RC=0**，25 文件 / 323 用例 | 同名日志 |
| `pnpm -C packages/dsh-session-notification test` | **RC=0**，18 文件 / 261 用例 | 同名日志 |
| `pnpm -C packages/dsh-ui-plus test` | **RC=0**，14 文件 / 214 用例 | 同名日志 |
| `pnpm -C packages/dsh-prompt-hub test` | **RC=0**，21 文件 / 553 用例 | 同名日志 |
| `pnpm -C packages/dsh-git-worktree test` | **RC=0**，40 文件 / 913 用例 | 同名日志 |
| `pnpm -C packages/dsh-open-in-editor test` | **RC=0**，32 文件 / 645 用例 | 同名日志 |
| 九包 `pnpm -C packages/<pkg> typecheck` | **九包全 RC=0**（`tsc --noEmit` 无输出，日志仅 pnpm 回显命令行） | `impl-9.8-typecheck-*.log`、`impl-9.8-rc.log` |
| `npx oxfmt --check <审计面 5 个目录：4 包 settings/ + shared components/>` | **RC=0**，`All matched files use the correct format.`（30 文件） | `impl-9.8-oxfmt.log` |
| `npx oxlint --config .oxlintrc.json --format=unix --deny-warnings packages/dsh-cost-panel packages/dsh-plugin-shared` | **RC=0**，0 命中（oxlint 不解析 `.css`，本票未改 `.ts`/`.tsx`，按 9.2/9.5 同口径跑包级） | `impl-9.8-oxlint.log` |

九包 test 合计：**273 测试文件 / 5714 用例全通过**（83+20+20+25+18+14+21+40+32 = 273；2069+249+487+323+261+214+553+913+645 = 5714）。

## 六、边界与疑点

1. **共享字段行原生分支是判面外的缺口（承接 `D-05`，不是本票能修的）**：`boolean` / `select` / `multiline` 的标签与控件在 `settings-field-row.tsx:325`–`:392` 里不挂任何类，仓内也没有针对 `data-settings-field-label` / `[data-settings-field-shell]` 的 CSS；标签字号只能靠继承（随宿主页面容器，不是本仓声明），原生控件按浏览器 UA 默认（Chromium `select` ≈ 13.33px）。该缺口已在 `docs/todo/20261203-配置页迁移差异.md:16`（D-05）逐字登记：「…没有类可挂——`fields.module.css` 里没有 switch / select / textarea 的字段类…与 D-02 同一立项（宿主补三种形态的字段组件或导出字段类）；本 spec 保形态与取值口径，不补几何」。修法要动宿主字段组件或给共享字段行接字段类，按需求「范围外」（字段面归属 D-04/D-05 的规则面立项）另立 spec，本票只承接。
2. **共享 `Select` 触发器 14px 待裁决**：`packages/dsh-plugin-shared/src/client/components/base/select.tsx` 的 `TRIGGER_STYLE.fontSize = 14`（镜像官方设置行选择器），仅被 cost-panel 两个录入弹窗消费。若弹窗表单面纳入本条判面，这 4 个取值控件与 13 不一致，但改它越界（见「四」）。
3. **零改动的证据口径**：本票开工时工作树里已有 9.1–9.6 的未提交改动（`git status` 大量 `M`），不能拿 `git diff` 证明「本票未改」；改用「`find … -newermt '2026-12-05 19:00'` 0 命中 + 审计面 CSS mtime 全早于 19:00」作证据（`impl-9.8-no-touch.log`）。若评审要求更强的证明，可对比 `git stash` 前后的 `md5`，但本票确实未写任何 `packages/**` 文件。
4. **`classes` 命名空间是死导出**：shared `index.ts` 的 `export * as classes` 与 `SettingRow` 组件在配置页零消费，但仍被 shared 自身用例守护（`setting-row.spec.tsx` / `divider-rules.spec.ts` / `shell-css-consistency.spec.ts`）。是否删导出归后续清理票，本票不动。
5. **figma-mcp 的 `.guideTitle` 无 `font-size` 声明**：它继承 `.guide` 的 12（说明块小标题，非配置项标签），属「inherit 不产生新取值」情形，本就落 12——保持。
6. **fmt / lint 门禁的判面**：`oxfmt --check` 的门禁范围是 `packages scripts`（`scripts/lib/gates.mjs:18`），`task-back/**.md` 不在其内（既有回执同样过不了 `--check`，本票的 md 未按 oxfmt 重排）；本票未改 `packages/**`，故上式两条检查是对审计面与既有代码的回归读数，不是「改动文件」的格式证明。
