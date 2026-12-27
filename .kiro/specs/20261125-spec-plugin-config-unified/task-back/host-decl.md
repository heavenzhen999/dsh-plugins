RC=0 · 找到 —— 两条样式文件均存在；字号档位集合 = 宿主字号 token 族六档 `12 / 13 / 14 / 16 / 20 / 24`（逐档有声明），圆角档位集合 = 宿主 `--dsw-radius-*` 全量声明六档（4/8/12/16/20/28，不剔除任一档），判据全过（`design.md` 的 `Error Strategy` 不触发）

# 宿主取值来源取证（任务 1）

取证对象：已安装的 `@deepseek-ai/dsh-client-ui-primitives`（版本 `0.1.7-rc.2`）。原始输出见 `task-back/impl-1.log`。

## 一、安装与定位

- 安装：`pnpm install --frozen-lockfile` → `RC=0`（`Already up to date`，11 个 workspace project）。
- 包目录（`node_modules` 内软链的真实路径）：
  `.../auto-cc3168e4/node_modules/.pnpm/@deepseek-ai+dsh-client-ui-primitives@0.1.7-rc.2_@deepseek-ai+cordis@4.0.4/node_modules/@deepseek-ai/dsh-client-ui-primitives`
- 两个文件同属 `lib/settings-form/` 目录，实际绝对路径：

```text
~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-cc3168e4/node_modules/.pnpm/@deepseek-ai+dsh-client-ui-primitives@0.1.7-rc.2_@deepseek-ai+cordis@4.0.4/node_modules/@deepseek-ai/dsh-client-ui-primitives/lib/settings-form/fields.module.css
~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-cc3168e4/node_modules/.pnpm/@deepseek-ai+dsh-client-ui-primitives@0.1.7-rc.2_@deepseek-ai+cordis@4.0.4/node_modules/@deepseek-ai/dsh-client-ui-primitives/lib/settings-form/SettingsForm.module.css
```

下文以 `PKG` 代指包目录前缀（上两行去掉 `/lib/settings-form/<文件名>` 的部分）。`require.resolve` 对 CSS 不可用，路径由包目录拼接确认。

## 二、字段类清单（`fields.module.css`，145 行）

| 类名 | 声明块（原文） |
| --- | --- |
| `.field` | `display: flex; flex-direction: column; gap: 6px; padding: 12px 0;` |
| `.field + .field` | `border-top: 0.5px solid var(--dsw-alias-border-l2);` |
| `.head` | `display: flex; align-items: center; gap: 8px;` |
| `.label` | `flex: 1; min-width: 0; font-size: 13px; font-weight: 500; line-height: 1.5; color: var(--dsw-alias-label-primary);` |
| `.labelGroup` | `display: flex; align-items: center; gap: 4px; flex: 1; min-width: 0;` |
| `.labelGroup > .label` | `flex: 0 1 auto;` |
| `.helpButton` | `display: inline-flex; align-items: center; justify-content: center; flex: none; width: 24px; height: 24px; padding: 0; border: 0; border-radius: var(--dsw-radius-sm); background: none; color: var(--dsw-alias-label-tertiary); cursor: pointer;` |
| `.helpButton:hover, .helpButton[aria-expanded='true']` | `background: var(--dsw-alias-bg-layer-4); color: var(--dsw-alias-label-secondary);` |
| `.helpButton:focus-visible` | `outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 1px;` |
| `.help` | `padding: 10px 0 0; font-size: 12px; line-height: 1.6; color: var(--dsw-alias-label-secondary);` |
| `.help > p` | `margin: 0;` |
| `.help > p + p` | `margin-top: 8px;` |
| `.badges` | `display: inline-flex; align-items: center; gap: 8px;` |
| `.reset` | `border: none; background: none; padding: 0; font: inherit; font-size: 12px; line-height: 1.5; color: var(--dsw-alias-label-secondary); cursor: pointer;` |
| `.reset:hover:not(:disabled)` | `color: var(--dsw-alias-label-primary);` |
| `.reset:disabled` | `cursor: default;` |
| `.input` | `height: 34px; padding: 0 12px; border: 0.5px solid var(--dsw-alias-border-l4); border-radius: var(--dsw-radius-md); background: var(--dsw-alias-bg-layer-3); font: inherit; font-size: 13px; line-height: 1.5; color: var(--dsw-alias-label-primary);` |
| `.input:focus-visible` | `outline: none; border-color: var(--dsw-alias-state-business-primary);` |
| `.input:disabled` | `color: var(--dsw-alias-label-tertiary); cursor: default;` |
| `.input[aria-invalid='true']` | `border-color: var(--dsw-alias-state-error-primary);` |
| `.invalid` | `margin: 0; font-size: 12px; line-height: 1.5; color: var(--dsw-alias-state-error-primary);` |
| `.hint` | `margin: 0; font-size: 12px; line-height: 1.5; color: var(--dsw-alias-label-tertiary);` |

界面元素与类的一一对应：字段容器 `.field`、标签 `.label`、标签行 `.head` / `.labelGroup`、说明按钮 `.helpButton`、说明正文 `.help`、复位/附加区 `.badges` / `.reset`、输入控件 `.input`、校验文案 `.invalid`、提示文案 `.hint`。

## 三、表单外壳类（`SettingsForm.module.css`，53 行）

| 类名 | 声明块（原文） |
| --- | --- |
| `.form` | `display: flex; flex-direction: column;` |
| `.readOnly, .unavailable` | `margin: 0 0 12px; font-size: 12px; line-height: 1.5; color: var(--dsw-alias-label-tertiary);` |
| `.footer` | `display: flex; align-items: center; gap: 8px; padding-top: 16px;` |
| `.failed` | `flex: 1; min-width: 0; margin: 0; font-size: 12px; line-height: 1.5; color: var(--dsw-alias-label-error);` |
| `.save` | `appearance: none; border: 1px solid transparent; border-radius: var(--dsw-radius-md); padding: 5px 14px; font: inherit; font-size: 13px; line-height: 1.5; cursor: pointer; background: var(--dsw-alias-label-primary); color: var(--dsw-alias-bg-layer-3);` |
| `.save:disabled` | `opacity: 0.4; cursor: default;` |
| `.save:focus-visible` | `outline: var(--dsw-focus-ring-width) solid var(--dsw-focus-ring-color, var(--dsw-alias-state-business-primary)); outline-offset: 1px;` |

## 四、五问速查（任务 1 的可观察完成判据）

| 问 | 由哪个类声明 | 声明原文 |
| --- | --- | --- |
| 字段高度 | `.input` | `height: 34px`（输入控件高度；字段容器本身无固定高度，靠 `.field` 的 `padding: 12px 0` + 内容撑开） |
| 边框 | `.input`（控件边框）/ `.field + .field`（字段间分隔）/ `.helpButton`（无边框） | `.input`: `border: 0.5px solid var(--dsw-alias-border-l4)`；`.field + .field`: `border-top: 0.5px solid var(--dsw-alias-border-l2)`；`.helpButton`: `border: 0` |
| 圆角 | `.input` / `.helpButton`（字段侧）；`.save`（表单侧） | `.input`、`.save`: `border-radius: var(--dsw-radius-md)`；`.helpButton`: `border-radius: var(--dsw-radius-sm)` |
| 字号 | `.label` / `.input`（正文 13）；`.help` / `.reset` / `.invalid` / `.hint`（次要 12） | `.label`、`.input`: `font-size: 13px`；`.help`、`.reset`、`.invalid`、`.hint`: `font-size: 12px` |
| 内衬 | `.input`（控件内衬 12）/ `.field`（字段纵向 12）/ `.help`（说明上内衬 10） | `.input`: `padding: 0 12px`；`.field`: `padding: 12px 0`；`.help`: `padding: 10px 0 0` |

表单侧另有三项：外壳根 `.form`（纵向 flex，无间距值）、底栏 `.footer`（`padding-top: 16px`、`gap: 8px`）、保存键 `.save`（`padding: 5px 14px`、`font-size: 13px`、`border-radius: var(--dsw-radius-md)`）。

## 五、字号档位集合（配置页六档 12 / 13 / 14 / 16 / 20 / 24）

统计对象 = 宿主字号 token 族 `<host>/packages/client/ui-theme/src/styles/gradient-shadow-text.css` 的 `--dsw-font-*-font-size` 声明（共 30 条）。档位集合取其中**字号刻度族的 px 常量声明**（189–273 行，13 条）；组件包的 `font-size` 用量只在 5.4 记作分布参考，不参与定档。

### 5.1 档位集合（六档）

| 档 | token 名（含 strong 变体） | 声明行 | 声明值 |
| --- | --- | --- | --- |
| 24 | `--dsw-font-xl-24-font-size` | 189 | `24px` |
| 20 | `--dsw-font-l-20-font-size` | 196 | `20px` |
| 16 | `--dsw-font-m-18-font-size` / `--dsw-font-base-16-font-size` / `--dsw-font-base-strong-16-font-size` | 203 / 210 / 217 | `16px`（`m-18` 名里带 18，声明值是 16px） |
| 14 | `--dsw-font-s-14-font-size` / `--dsw-font-s-strong-14-font-size` | 224 / 231 | `14px` |
| 13 | `--dsw-font-xs-13-font-size` / `--dsw-font-xs-strong-13-font-size` | 238 / 245 | `13px`（正文档） |
| 12 | `--dsw-font-xxs-12-font-size` / `--dsw-font-xxs-strong-12-font-size` | 252 / 259 | `12px`（下限档） |

- 六档 = `12 / 13 / 14 / 16 / 20 / 24`，逐档都能在宿主 token 族指到声明（对照 `tasks.md:24` 的停止判据与 `brief.md` 第 10 条）
- 正文 13 指 `--dsw-font-xs-13-font-size`（`gradient-shadow-text.css:238`）这条 token 声明，不是组件包里 `font-size: 13px` 的字面量
- 每档都带 `*-strong` 变体，同值不同字重；变体不增档
- 宿主刻度族 px 常量档共 7 个（含 11），配置页取其中 6 个，11 档不收的理由见 5.2
- token 族的 px 常量声明共 17 条 = 刻度族 13 条（189–273）+ `markdown-small` 族 4 条（`139 / 146 / 153 / 160`，同为 `12px`，落在 12 档、不增档）

### 5.2 不计入六档的取值（单列，给出处）

| 取值 | 宿主侧出处 | 不收的依据 |
| --- | --- | --- |
| `11` | `--dsw-font-xxxs-11-font-size`（`gradient-shadow-text.css:266`）、`--dsw-font-xxxs-strong-11-font-size`（`:273`） | 宿主有这一档，本仓不收：`brief.md` 第 10 条「标签用 12 不用宿主 11」，11 是代码/注记档 |
| `12.5` | 宿主 `.crumb` 类：`ui-plugin-market/src/client/DiscoverSection.module.css:242`（类定义）与 `:252`（`font-size: 12.5px`）；`ui-plugin-manager/src/client/PluginManagerPage.module.css:1437`（类定义）与 `:1446`（`font-size: 12.5px`）；宿主全量 `12.5px` 声明 11 处 | `brief.md` 第 10 条明令不收 `.crumb` 的 12.5px（半档不在刻度上） |
| `10` | `ui-primitives/lib/Menu.module.css:159` 的字面量 `font-size: 10px` | 字号 token 族里没有 10px 声明，属组件包自留字面量 |

### 5.3 非静态声明（13 条，不入档位集合）

token 族 30 条声明中 13 条不是 px 常量，而是 `calc()` / `var()` 引用，随用户字号设置浮动：

- markdown 标题：`h1 = calc(21px + var(--dsh-content-font-delta))`（69）、`h2 = calc(19px + …)`（76）、`h3 = calc(18px + …)`（83）
- markdown 正文族：`h4` / `base` / `base-strong` / `base-italic` / `base-strong-italic` 均为 `var(--dsh-content-font-size, 14px)`（90 / 97 / 104 / 111 / 118）
- markdown 表格：`table` / `table-head` 均为 `var(--dsh-content-font-size-secondary, 13px)`（125 / 132）
- 代码：`code = calc(12px + var(--dsh-code-font-delta))`（167）、`code-block` / `code-block-small` 均为 `var(--dsh-code-font-size, 11px)`（174 / 182）

这 13 条无法静态判定落在哪一档，登记为事实，不作档位集合成员（13 + 17 条 px 常量 = 30 条，与总数相符）。

### 5.4 分布参考：`ui-primitives` 的 `font-size` 分布（不参与定档）

统计对象 = 已安装 `@deepseek-ai/dsh-client-ui-primitives` 的 `lib/**/*.css`（37 个样式文件）全部 `font-size` 声明，共 48 处。此节只记组件包实际用法。

| 取值 | 处数 | 说明 |
| --- | --- | --- |
| `12px` | 14 | 12 档 |
| `14px` | 10 | 14 档 |
| `13px` | 8 | 13 档 |
| `11px` | 8 | 11 档（本仓不收，见 5.2） |
| `16px` | 1 | 16 档 |
| `10px` | 1 | token 族无 10px 档（`Menu.module.css:159`） |
| `var(--dsh-content-font-size-secondary, 13px)` | 2 | 非静态（`DisclosureRow.module.css:81`、`markdown/MarkdownText.module.css:333`） |
| `inherit` | 1 | 非静态（`user-text.module.css:7`） |
| `1em` | 1 | 非静态（`markdown/MarkdownText.module.css:431`） |
| `1em !important` | 1 | 非静态（`markdown/MarkdownText.module.css:388`） |
| `0.875em !important` | 1 | 非静态（`markdown/MarkdownText.module.css:169`） |
| 合计 | 48 | 20 / 24 两档在组件包零引用，不影响它们属于六档 |

配置页样式面（`settings-form/*.css`）实际只用到 `12px`（6 处）与 `13px`（3 处），两档都在六档内。

复跑命令见第九节第 1、2、5 条。

## 六、圆角档位集合（宿主全量 6 档）

统计对象 = 宿主 `ui-theme` 的 `styles/base.css` 中**全部** `--dsw-radius-*` 声明。档位集合 = 声明集合本身，六档全量并入、不剔除任一档（`design.md` CFG-13：宿主声明的圆角档位构成完整档位集合，不得剔除其中任一档）。

### 6.1 档位集合（6 档）

| token | 取值 | 声明位置 |
| --- | --- | --- |
| `--dsw-radius-xs` | 4px | `base.css:18` |
| `--dsw-radius-sm` | 8px | `base.css:19` |
| `--dsw-radius-md` | 12px | `base.css:20` |
| `--dsw-radius-lg` | 16px | `base.css:21` |
| `--dsw-radius-xl` | 20px | `base.css:22` |
| `--dsw-radius-panel` | 28px | `base.css:23` |

- 档位数 = 6（对照 `design.md` CFG-13 的「六档」）✔
- 档位集合与「包内引用了几档」无关；`xl` 在包内零引用，仍是档位，不得因未引用而剔除

### 6.2 引用分布（分布事实，单列，不作集合依据）

统计对象 = `PKG/lib/**/*.css` 全部 `border-radius` 声明（共 51 处）。

| 取值 | 处数 | 与 6 档的关系 |
| --- | --- | --- |
| `var(--dsw-radius-sm)` | 15 | 档位内（sm 8px） |
| `var(--dsw-radius-md)` | 10 | 档位内（md 12px） |
| `var(--dsw-radius-lg)` | 9 | 档位内（lg 16px） |
| `var(--dsw-radius-xs)` | 2 | 档位内（xs 4px） |
| `var(--dsw-radius-panel)` | 1 | 档位内（panel 28px，`Modal.module.css:43`） |
| `var(--dsw-radius-xl)` | 0 | 档位内但包内未引用 |
| 小计（token 直接引用） | 37 | 覆盖 5 个档位：xs / sm / md / lg / panel |
| `999px` | 4 | 胶囊形（`Switch.module.css:13`、`Pill.module.css:8`、`ImageLightbox.module.css:39`、`Tag.module.css:7`） |
| `50%` | 3 | 圆点（`Switch.module.css:37`、`StateDot.module.css:12,97`） |
| `4px` | 2 | 字面量，数值与 xs 档相同但未走 token（`ShortcutKeys.module.css:25,32`） |
| `inherit` | 1 | `MenuSurface.module.css:25` |
| `var(--dsl-web-radius)` | 1 | 别名定义 `WebBlock.module.css:2`（值 = `var(--dsw-radius-lg)`），使用行 `WebBlock.module.css:8`；落 lg 档 |
| `var(--dsl-terminal-radius)` | 1 | 别名定义 `TerminalBlock.module.css:2`（= lg），使用行 `TerminalBlock.module.css:22`；落 lg 档 |
| `var(--dsl-search-radius)` | 1 | 别名定义 `SearchBlock.module.css:2`（= lg），使用行 `SearchBlock.module.css:9`；落 lg 档 |
| `var(--dsl-code-block-border-radius)` | 1 | 别名定义 `markdown/CodeBlock.module.css:6`（= lg），使用行 `markdown/CodeBlock.module.css:17`；落 lg 档 |
| 小计（非 token 直接引用） | 14 | — |

37 + 14 = 51，与 `border-radius` 总声明数相符。配置页样式面（`settings-form/*.css`）只用 `sm`（1 处）与 `md`（2 处），均属 6 档集合。

复跑命令见第九节第 3、4 条。

## 七、语义色 token 名（填色亮档 / 文字深档 / 弱化色）

定义源：宿主 token sheet `ui-theme/src/styles/design-platform.css`（亮色段 253–297，深色段 405–449 同构）。

| 角色 | token 名 | 定义值（亮色段） | 本包用法例证 |
| --- | --- | --- | --- |
| 填色亮档 | `--dsw-alias-state-business-tertiary` / `--dsw-alias-state-success-tertiary` / `--dsw-alias-state-warn-tertiary` | `deepseek-100` / `green-100` / `amber-100` | `ConnectionIndicator.module.css:36,64` 作 `background` |
| 文字深档 | `--dsw-alias-state-business-primary` / `--dsw-alias-state-success-primary` / `--dsw-alias-state-warn-primary` / `--dsw-alias-state-error-primary` / `--dsw-alias-state-idle-primary` | `deepseek-500` / `green-500` / `amber-500` / `red-600` / `neutral-300` | `ConnectionIndicator.module.css:65`、`Menu.module.css:227` 作 `color`；`Input.module.css:13` 作 `border-color` |
| 弱化色（非文字专用） | `--dsw-alias-label-dimmed` | `neutral-bluish-200`（深色段 `neutral-bluish-750`） | `Input.module.css:37` 作占位/弱化色 |
| 文字弱化（可读字色档） | `--dsw-alias-label-tertiary`（另有 `--dsw-alias-label-secondary`） | `neutral-bluish-600`（深色段 `bluish-400`） | `.hint`、`.input:disabled`、`.helpButton` 作 `color` |

档位归属的事实：`*-tertiary` 是浅色档（`*-100` 量级），`*-primary` 是深色档（`*-500` 以上量级）；`error` 与 `idle` 无 `tertiary` 档，只有 `primary`。`--dsw-alias-label-tertiary` 与 `--dsw-alias-label-dimmed` 是两支不同的 token（前者 600 档可读字色，后者 200 档近底色），不可互换。

## 八、判据自检（对照 `tasks.md:24` 的停止判据）

| 判据 | 实测 | 结论 |
| --- | --- | --- |
| `fields.module.css` 存在 | 存在（145 行 / 2478 字节） | 过，不触发 `Error Strategy` 的「判定载体缺失」 |
| `SettingsForm.module.css` 存在 | 存在（53 行 / 1004 字节） | 过 |
| ① 字号六档 `12 / 13 / 14 / 16 / 20 / 24` 缺任一档即停 | 六档齐全，5.1 已逐档指到 token 名与行号 | 过 |
| ② 六档中任一档在宿主 token 族找不到对应声明即停 | 每档都有：24→189、20→196、16→203/210/217、14→224/231、13→238/245、12→252/259 | 过 |
| ③ 字号集合内不含正文取值 13 即停 | 含，指 `--dsw-font-xs-13-font-size`（`gradient-shadow-text.css:238`） | 过 |
| 圆角档位数 = 6（`base.css` 全量并入，不剔除任一档） | 6（4/8/12/16/20/28，`base.css:18–23`） | 过 |
| 档位集合未由分布反推 | 5.1 / 6.1 = 宿主 token 声明；5.4 / 6.2 = 组件包分布，分节书写 | 过 |

七条全过 → 本票不停在阻断点，按 READY_FOR_REVIEW 上报；未自造类名、未调数、未剔除档位、未用分布反推集合。

## 九、复跑命令

```bash
ROOT=~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-cc3168e4
PKG=$(realpath "$ROOT"/node_modules/.pnpm/@deepseek-ai+dsh-client-ui-primitives@*/node_modules/@deepseek-ai/dsh-client-ui-primitives)
HOST=~/Workspaces/deepseek-harness
TOK=$HOST/packages/client/ui-theme/src/styles/gradient-shadow-text.css

# 1) 宿主字号 token 族：30 条声明；px 常量 17 条（刻度族 13 条）；非静态 13 条
rg -n -- '--dsw-font-[a-z0-9-]+-font-size:' "$TOK" | wc -l
rg -n -- '--dsw-font-[a-z0-9-]+-font-size:\s*[0-9.]+px' "$TOK"
rg -n -- '--dsw-font-[a-z0-9-]+-font-size:\s*(calc|var)' "$TOK"

# 2) ui-primitives 字号分布（48 处，分布参考）
rg -o --no-filename -g '*.css' 'font-size:\s*[^;]+' "$PKG/lib" | sed 's/font-size:\s*//' | sort | uniq -c | sort -rn

# 3) 宿主圆角档位集合（应为 6 行）
rg -n -- '--dsw-radius-[a-z]+:' "$HOST/packages/client/ui-theme/src/styles/base.css"
rg -c -- '--dsw-radius-[a-z]+:' "$HOST/packages/client/ui-theme/src/styles/base.css"

# 4) 包内 border-radius 引用分布（51 处）
rg -o --no-filename -g '*.css' 'border-radius:\s*[^;]+' "$PKG/lib" | sed 's/border-radius:\s*//' | sort | uniq -c | sort -rn

# 5) 12.5px 出处（宿主全量 11 处；两处 .crumb 类定义 + 使用行）
rg -o --no-filename -g '*.css' 'font-size: 12\.5px' "$HOST/packages/client" | wc -l
sed -n '242p;252p' "$HOST/packages/client/ui-plugin-market/src/client/DiscoverSection.module.css"
sed -n '1437p;1446p' "$HOST/packages/client/ui-plugin-manager/src/client/PluginManagerPage.module.css"
```

落盘说明：命令原始输出（两份 CSS 全文、字号档位与两处分布、圆角档位与分布）见 `task-back/impl-1.log`；`.log` 命中 `*.log` 忽略规则，不入库。
