---
STATUS: DONE
TASK: 9.2
RC: 0
EVIDENCE: task-back/logs/impl-9.2-pre-scan.log; task-back/logs/impl-9.2-post-scan.log; task-back/logs/impl-9.2-test.log; task-back/logs/impl-9.2-typecheck.log; task-back/logs/impl-9.2-format.log; task-back/logs/impl-9.2-lint.log; task-back/logs/impl-9.2-diff.log
---

# 回执：9.2 dsh-prompt-hub 样式收敛

## 变更摘要

| 文件 | 动作 |
| --- | --- |
| `packages/dsh-prompt-hub/src/client/components/panels/entry-form.module.css` | 6 处字号 `11px` → `12px`；1 处圆角 `6px` → `8px`；动作按钮注释同步为 `12px` |
| `packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.module.css` | 5 处字号（`10px`×1 + `11px`×4）→ `12px`；圆角 `999px` → `28px`、`6px` → `8px`、`10px` → `12px`；动作按钮注释同步为 `12px`，标签 chip 注释补记落档理由 |
| `packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-launcher.module.css` | 1 处圆角 `24px` → `28px` |
| `packages/dsh-prompt-hub/src/client/components/panels/clip-action-toast.module.css` | **未改**（开工前后均 0 处档位外声明，见下「胶囊与圆点」一节） |

仅动 `src/client/components/panels/**` 三张样式表与 `task-back/**`；未改组件结构、类名、区块划分与任何 `.tsx` / `.ts`，未改 `tasks.md`，未 `git add` / `git commit`，未碰其它包。改动合计 16 处取值，与基线违规清单 16 条一一对应（另 2 处为注释同步）。

## 逐处取值映射表

行号为**改动后**行号（`.tag` 注释补写使 `prompt-hub-panel.module.css` 自 132 行起整体下移 2 行）。取档规则：就近取档；等距取较大档；字号 `10` / `11` 一律抬到下限档 `12`。圆角 `6` / `10` / `24` 均与相邻两档等距（`6↔4/8`、`10↔8/12`、`24↔20/28`），按规则取较大档。

| # | 文件:行 | 选择器 / 用途 | 原值 | 新值 | 理由 |
| --- | --- | --- | --- | --- | --- |
| 1 | `entry-form.module.css:25` | `.label` 字段标签 | `font-size: 11px` | `12px` | 字号低于下限档，抬到 `12` |
| 2 | `entry-form.module.css:57` | `.source` 只读来源行 | `font-size: 11px` | `12px` | 同上 |
| 3 | `entry-form.module.css:72` | `.issue` 字段级提示 | `font-size: 11px` | `12px` | 同上 |
| 4 | `entry-form.module.css:79` | `.error` 保存失败原因 | `font-size: 11px` | `12px` | 同上 |
| 5 | `entry-form.module.css:94` | `.action` 动作按钮圆角 | `border-radius: 6px` | `8px` | `6` 与 `4`/`8` 等距（各差 2），取较大档 `8` |
| 6 | `entry-form.module.css:96` | `.action` 动作按钮字号 | `font-size: 11px` | `12px` | 低于下限档，抬到 `12` |
| 7 | `entry-form.module.css:122` | `.confirmText` 二次确认文案 | `font-size: 11px` | `12px` | 同上 |
| 8 | `prompt-hub-panel.module.css:138` | `.tag` 标签 chip 胶囊圆角 | `border-radius: 999px` | `28px` | 包内自绘（见下节），按票面取 `28px`（`--dsw-radius-panel`） |
| 9 | `prompt-hub-panel.module.css:140` | `.tag` 标签 chip 字号 | `font-size: 10px` | `12px` | 低于下限档，抬到 `12`（`10`/`11` 一律抬到 `12`） |
| 10 | `prompt-hub-panel.module.css:155` | `.degradedPath` 降级路径 | `font-size: 11px` | `12px` | 低于下限档，抬到 `12` |
| 11 | `prompt-hub-panel.module.css:164` | `.action` 行内动作按钮圆角 | `border-radius: 6px` | `8px` | 等距取较大档 `8` |
| 12 | `prompt-hub-panel.module.css:166` | `.action` 行内动作按钮字号 | `font-size: 11px` | `12px` | 低于下限档，抬到 `12` |
| 13 | `prompt-hub-panel.module.css:209` | `.notice` 插入被拒提示 | `font-size: 11px` | `12px` | 同上 |
| 14 | `prompt-hub-panel.module.css:225` | `.confirmText` 覆盖确认文案 | `font-size: 11px` | `12px` | 同上 |
| 15 | `prompt-hub-panel.module.css:250` | `.modal` 删除确认弹窗圆角 | `border-radius: 10px` | `12px` | `10` 与 `8`/`12` 等距（各差 2），取较大档 `12` |
| 16 | `prompt-hub-launcher.module.css:21` | `.launcher` 启动按钮圆角 | `border-radius: 24px` | `28px` | `24` 与 `20`/`28` 等距（各差 4），取较大档 `28` |

未列出的既有声明均在档内、原样保留：`entry-form` 的 `.input/.textarea` `12px`/`8px`，`prompt-hub-panel` 外壳 `12px`、搜索框 `8px`/`12px`、条目 `8px`/`12px`、`.notice` 圆角 `8px`、`.emptyText`/`.modalText` `12px`，`clip-action-toast` 的 `12px`/`8px`。

## 胶囊与圆点

- **`999px` 胶囊（`prompt-hub-panel.module.css` `.tag`）**：仍是包内自绘元素——`prompt-hub-panel.tsx:716–728` 用原生 `<button className={css.tag}>` 渲染，未接宿主 `Tag` 组件，因此按票面第二支口径取 `28px`（宿主 `--dsw-radius-panel` 档）。已在 `.tag` 注释里就地写明这一取舍，后续若迁到宿主 `Tag`，该行圆角声明应整行删除。
- **圆点（`50%`）**：本包 client 样式表开工前后均无 `50%` 圆角声明（`clip-action-toast.module.css:10` 的 `left: 50%` 是定位，不是圆角），故本票无圆点可删。
- **`clip-action-toast.module.css`**：票面点名，但该表 4 处字号/圆角声明（`font-size: 12px`、`border-radius: 8px` 等）开工前即全部在档，扫描器对该文件 0 命中；本票未改（无改动动的样式），读数见日志。

## 扫描器读数（开前 / 开后）

| 时点 | 命令 | 读数 | 日志 |
| --- | --- | --- | --- |
| 开工前 | `node .../scan-tiers.mjs packages/dsh-prompt-hub` | `css=4 font-size=18 radius=11 violations=16`，`档位外声明合计：16 处`，**RC=1** | `logs/impl-9.2-pre-scan.log` |
| 收口 | 同上 | `css=4 font-size=18 radius=11 violations=0`，`档位外声明：0 处`，**RC=0** | `logs/impl-9.2-post-scan.log` |

开工前 16 条命中与 `design-tiers-baseline.md` 第 71–87 行的 16 条逐行一致（同文件同行号）。声明面计数（`font-size=18` / `radius=11`）前后不变，说明只改取值、未增删声明。

## 命令读数

| 命令 | 读数 | 日志 |
| --- | --- | --- |
| `node .kiro/specs/20261205-config-migration-tail/task-back/scan-tiers.mjs packages/dsh-prompt-hub` | **RC=0**，档位外声明 0 处 | `logs/impl-9.2-post-scan.log` |
| `pnpm -C packages/dsh-prompt-hub test` | **RC=0**，`Test Files 21 passed (21)`、`Tests 553 passed (553)`（与基线 21 文件 / 553 用例一致） | `logs/impl-9.2-test.log` |
| `pnpm -C packages/dsh-prompt-hub typecheck` | **RC=0**（`tsc --noEmit` 无输出） | `logs/impl-9.2-typecheck.log` |
| `pnpm exec oxfmt --check`（3 个改动文件） | **RC=0**，`All matched files use the correct format.` | `logs/impl-9.2-format.log` |
| `pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings packages/dsh-prompt-hub` | **RC=0**，0 warning / 0 error | `logs/impl-9.2-lint.log` |
| `git diff`（3 个改动文件） | 16 处取值 + 2 处注释同步，无其它改动 | `logs/impl-9.2-diff.log` |

`oxlint` 不解析 `.css`（对三个样式表路径直接调用会报 `No files found to lint`，RC=1），故该门禁改为对包目录 `packages/dsh-prompt-hub` 执行；本票未改任何 `.ts` / `.tsx`，包级读数即覆盖了本票的全部改动面。

## 边界与疑点

1. **`.tag` 仍是包内结构元素（越出本票边界，登记承接）**：`R-2-CL-CFG` 要求标签取宿主 `Tag` 组件，而本票边界明令「不改组件结构」，因此保留原生 `<button>` + 包内类名，只把 `999px` 落档为 `28px`。这一形态在结构面仍是待迁移现状；若后续把标签换成宿主 `Tag`，本行的 `border-radius` 必须整行删除（宿主 `Tag` 自带胶囊），否则会变成「宿主已承担、包内仍声明」的新违规。
2. **`28px` 在高约 18–20px 的 chip 上视觉等价于胶囊**：浏览器把超过半高的圆角按比例收敛，`28px` 落在 18px 高元素上实际渲染约 9px（半高），观感与 `999px` 无差。这是「声明值落档」与「视觉形态不变」能同时成立的唯一解，非漏改；票面要求的本就是声明面读数。
3. **等距档一律取较大档**：`6 → 8`、`10 → 12`、`24 → 28` 三处都是等距；判据文件的规则是「等距时取较大档（避免文字缩得过小）」，其括号理由针对字号，本票按同一规则把圆角一并取大，理由是拒绝引入新的中间档、且取大与「胶囊/圆角不收缩」的视觉意图一致。若评审要求圆角等距取小（`6→4`、`10→8`、`24→20`），三处需一并回改，读数仍为 0，但观感会明显变方。
4. **字号 `13` 未用于本票**：`design-tiers-baseline.md` 的「正文档取 13（配置项标签与取值控件内文本）」限定在配置页字段面；本包这三张表是会话内浮层 / 表单 / 提示面，票面给的口径是「就近取档」，且 `10` / `11` 明确「一律抬到 `12`」，故全部落 `12`，未按配置页口径抬到 `13`。若评审认为本包设置页（`settings/prompt-hub-settings-card.module.css`，本票未列）也该按配置页 `13` 口径复核，那属另一张票的面。
5. **共享 worktree 的既有改动影响**：本 worktree 里 `packages/dsh-prompt-hub` 的 settings / index / i18n 与其它包的改动早于本票开工（来自并行任务），`test` / `typecheck` 读数是在该工作树上取得的（21/553 全绿），与本票的样式表改动无交集；本票未触碰这些文件。
6. **注释同步**：`entry-form.module.css` 与 `prompt-hub-panel.module.css` 里「11px 的次级控件」注释已就地改为「12px」，避免注释与声明不一致；`.tag` 注释补记了 `28px` 的取舍与未来删声明条件。
