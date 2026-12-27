---
STATUS: DONE
TASK: 9.5
RC: 0
EVIDENCE: task-back/logs/impl-9.5-before.log; task-back/logs/impl-9.5-after-scan.log; task-back/logs/impl-9.5-test-open-in-editor.log; task-back/logs/impl-9.5-test-open-design-mcp.log; task-back/logs/impl-9.5-typecheck.log; task-back/logs/impl-9.5-fmt-lint.log; task-back/logs/impl-9.5-diff.log
---

# 回执：9.5 dsh-open-in-editor 与 dsh-open-design-mcp 样式收敛

## 变更摘要

| 文件 | 动作 |
| --- | --- |
| `packages/dsh-open-in-editor/src/client/components/menu/open-in-app-menu.module.css` | `.split` 圆角 `14px` → `16px`；`.main / .chevron` 字号 `11px` → `12px` |
| `packages/dsh-open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.module.css` | `.kv` `6px` → `8px`；`.result` `6px` → `8px`；`.chip / .chipMore` `999px` → `28px`；`.spinner` `50%` → `12px` |

只动两包 `src/client/**` 的两张样式表（各 1 个文件）与本 spec 的 `task-back/**`；未改任何 `.tsx` / `.ts`，未改类名、区块划分与组件结构，未改 `tasks.md`，未 `git add` / `git commit`，未碰其它包。改动合计 6 处取值，与基线违规清单 6 条一一对应（另 5 行是就地注释，随改动行一起写入）。

## 逐处取值映射表

行号为**改动后**行号。取档规则按 `design-tiers-baseline.md`：字号六档 12/13/14/16/20/24（下限 12）；圆角六档 4/8/12/16/20/28；就近取档，等距取较大档。

| # | 文件:行 | 选择器 / 用途 | 原值 | 新值 | 理由 |
| --- | --- | --- | --- | --- | --- |
| 1 | `open-in-app-menu.module.css:16` | `.split` split button 外框圆角 | `border-radius: 14px` | `16px` | `14` 与 `12` / `16` 等距（各差 2），等距取大 → `16`（票面指定）；盒高 28，`16` 超半高由 CSS 钳到 14，观感与官方一致（见下「视觉等价」） |
| 2 | `open-in-app-menu.module.css:30` | `.main / .chevron` 菜单项文本字号 | `font-size: 11px` | `12px` | `11` 不入档、低于下限，抬到下限档 `12` |
| 3 | `open-design-mcp-settings-card.module.css:107` | `.kv` 解析预览键值表外框圆角 | `border-radius: 6px` | `8px` | `6` 与 `4` / `8` 等距（各差 2），等距取大 → `8`（票面指定） |
| 4 | `open-design-mcp-settings-card.module.css:147` | `.result` 测试结果区外框圆角 | `border-radius: 6px` | `8px` | 同上 |
| 5 | `open-design-mcp-settings-card.module.css:217` | `.chip / .chipMore` 工具名胶囊圆角 | `border-radius: 999px` | `28px` | 包内自绘 `<span>`（非宿主 `Tag`），按票面第二支取 `28px`（`--dsw-radius-panel`） |
| 6 | `open-design-mcp-settings-card.module.css:238` | `.spinner` 连接中圆点圆角 | `border-radius: 50%` | `12px` | 自绘内容 12×12（边框盒 16×16）正方；`50%` 非档，改档内 px 值并保持正圆（见下节） |

既有在档声明原样保留：`open-in-app-menu` 的 `line-height: 16px` 不变；settings card 的 `.card` `16px`、字号 `12` / `13` / `14` 均未动。

## `50%` 圆点的处理依据（本票唯一需要判断的一处）

**元素实测几何**：`.spinner` 的 `width: 12px` / `height: 12px` 相等，且 `border: 2px`、无 padding、未设 `box-sizing`（默认 content-box），故**边框盒**为 16×16 的正方盒；圆角按边框盒解析，原 `50%` = 8px（16 的一半），渲染为正圆（圆环外径 16、内孔 12）。设计源 `design/open-design-mcp/components.css:338-341` 同为内容 `12×12` + `border: 2px` + `border-radius: 50%`，即「自绘圆形 spinner」是既有设计意图。

**为什么不是「档值的一半」**：边框盒半高是 8，而内容边长 12 的一半是 6——六档 4/8/12/16/20/28 里没有 6，因此票面给的「宽高相等且等于某档值的一半（8px 见方 → 4px）」这一支在本题上落不到唯一的档内值。可选的只有三条路：
（a）保持现有尺寸，圆角写档值 `12`；（b）内容缩到 8×8（边框盒 12×12）配 `4`；（c）内容放大到 16×16（边框盒 20×20）配 `8`（或配 `10` 不入档）。

**取 (a)**，依据是 CSS 角半径缩放规则（CSS Backgrounds and Borders Level 3 §5.5 *Corner Overlap*：相邻两角半径之和超过该边长度时，全部半径按同一比例缩小到不再重叠）：16×16 边框盒、四角各 `12px`，边 16、相邻和 24 超边 → 缩放系数 `f = 16 / (12 + 12) ≈ 0.667`，全部半径变为 `8px` = 半高，渲染结果与 `50%`（16 的 50% = 8）逐像素同形。这样同时满足三件事：取值在档内（`12`）、尺寸不变（不扰动 `.resultHead` 行高与既有观感）、仍是正圆（不为过扫描改方）。(b) 会把 spinner 缩到 12px 外径、显得过小，(c) 会把它顶到 20px 外径、撑高结果区首行，两者都是无谓的视觉变动。已在 `.spinner` 就地注释写明该取值与钳制关系，避免后来者把它读成「方角意图」。

**不为过扫描改方的旁证**：`.spinner` 的 `12px` 与 `.chip` 的 `28px` 都靠同一条钳制规则成形，这条规则也是仓内既有 `999px` 胶囊、以及宿主 `Tag` 胶囊的实现基础，不是本票新引入的技巧。

### 视觉等价读数（声明落档、观感不变的三处）

| 选择器 | 盒尺寸（border-box） | 声明半径 | 缩放系数 | 实际用值 | 结果 |
| --- | --- | --- | --- | --- | --- |
| `.split` | 28 高（`box-sizing: border-box`） | 16 | `28 / 32 = 0.875` | 14 | 与旧值 14px 同形（旧值即半高、恰好不缩放） |
| `.chip / .chipMore` | 高 27.2（行高 19.2 + 内衬 6 + 边框 2） | 28 | `27.2 / 56 ≈ 0.4857` | 13.6 | 半高，胶囊形，与旧 `999px` 同形 |
| `.spinner` | 16×16（内容 12 + 2px 边框 ×2） | 12 | `16 / 24 ≈ 0.667` | 8 | 半高，正圆（圆环外径 16、内孔 12），与旧 `50%` 同形 |

## 扫描器读数（开前 / 收口）

| 时点 | 命令 | 读数 | 日志 |
| --- | --- | --- | --- |
| 开工前 | `node .kiro/specs/20261205-config-migration-tail/task-back/scan-tiers.mjs packages/dsh-open-in-editor packages/dsh-open-design-mcp` | `dsh-open-in-editor: css=2 font-size=2 radius=2 violations=2`；`dsh-open-design-mcp: css=1 font-size=10 radius=5 violations=4`；`档位外声明合计：6 处`；**RC=1** | `logs/impl-9.5-before.log` |
| 收口 | 同上 | `dsh-open-in-editor: css=2 font-size=2 radius=2 violations=0`；`dsh-open-design-mcp: css=1 font-size=10 radius=5 violations=0`；`档位外声明：0 处`；**RC=0** | `logs/impl-9.5-after-scan.log` |

开工前 6 条命中与 `design-tiers-baseline.md` 第 61–69 行的 6 条逐行一致（同文件同行号；基线正文当时的行号 106/145/213/232 因本次每处插入注释行而下移为 107/147/217/238）。两包声明面计数（`font-size=2/2`、`radius=2/2`；`font-size=10`、`radius=5`）前后完全不变——只改取值、未增删任何声明。

## 命令读数

| 命令 | 读数 | 日志 |
| --- | --- | --- |
| `node …scan-tiers.mjs packages/dsh-open-in-editor packages/dsh-open-design-mcp` | **RC=0**，档位外声明 0 处 | `logs/impl-9.5-after-scan.log` |
| `pnpm -C packages/dsh-open-in-editor test` | **RC=0**，`Test Files 32 passed (32)`、`Tests 645 passed (645)` | `logs/impl-9.5-test-open-in-editor.log` |
| `pnpm -C packages/dsh-open-design-mcp test` | **RC=0**，`Test Files 25 passed (25)`、`Tests 323 passed (323)`（与基线 25 文件 / 323 用例逐数一致） | `logs/impl-9.5-test-open-design-mcp.log` |
| `pnpm -C packages/dsh-open-in-editor typecheck` | **RC=0**（`tsc --noEmit` 无输出） | `logs/impl-9.5-typecheck.log` |
| `pnpm -C packages/dsh-open-design-mcp typecheck` | **RC=0**（`tsc --noEmit` 无输出） | `logs/impl-9.5-typecheck.log` |
| `npx oxfmt --check <2 个改动文件>` | **RC=0**，`All matched files use the correct format.` | `logs/impl-9.5-fmt-lint.log` |
| `npx oxfmt --check packages/dsh-open-in-editor packages/dsh-open-design-mcp` | **RC=0**，142 文件全部符合格式 | `logs/impl-9.5-fmt-lint.log` |
| `npx oxlint --config .oxlintrc.json --format=unix --deny-warnings packages/dsh-open-in-editor packages/dsh-open-design-mcp` | **RC=0**，0 warning / 0 error | `logs/impl-9.5-fmt-lint.log` |

`oxlint` 不解析 `.css`：对两个样式表路径直接调用会报 `No files found to lint. Please check your paths and ignore patterns.`（RC=1），故该项按 9.2 的同一口径改跑两包全量 TS/TSX（RC=0）；本票未改任何 `.ts` / `.tsx`，包级读数即覆盖改动面。

## 边界与疑点

1. **两个胶囊/圆点仍是包内自绘（越出本票边界，登记承接）**：`.chip / .chipMore` 由 `probe-result.tsx:157/161` 的原生 `<span className={styles.chip}>` 渲染，不接宿主 `Tag`；`.spinner` 由 `probe-result.tsx:122` 的原生 `<span className={styles.spinner} aria-hidden="true" />` 渲染。票面本票只做取值收敛、明令不改结构，故按第二支「自绘取 28px / 正圆落档」处理。`R-2-CL-DESIGN-10` 原文把胶囊与圆点的成形责任判给宿主组件（`Tag` / `StateDot`），因此这一形态在**结构面**仍属待迁移现状：若后续把 chips 换成宿主 `Tag`，第 217 行的 `border-radius` 必须整行删除（否则变成「宿主已承担、包内仍声明」的新违规）。
2. **`.spinner` 与 `R-2-CL-CFG` 的「进度」面存疑**：该条款把「空态 / 表格 / 进度」列为宿主补齐前不得出现在配置页的三类结构元素。spinner 是「连接中」的进度指示，字面上可能落进「进度」；但它是 2.x 之前既有形态、非本票引入，且换成宿主组件属结构改动，超本票边界。此处提请评审裁定归类，本票只把它从 `50%` 落成档内 `12px` 并保持正圆。
3. **`6 → 8` 的等距取大**：`6` 与 `4` / `8` 等距。票面直接指定 `8`，与 9.2 回执「等距一律取较大档」的既有口径一致，故两处 `6px` 都落 `8`。若评审改判取小（`6 → 4`），这两行需一并回改，扫描读数仍为 0，但键值表与结果区外框会明显变方。
4. **字号 `11 → 12` 的观感影响**：`.main / .chevron` 的文本宽度约增 9%，split button 是 `inline-flex` 自适应宽度；盒高 28 不变（`line-height: 16` + 上下内衬 5+5 = 26 ≤ 28），不会撑破外框。这是票面「字号落档下限 12」的既定代价，非布局风险。
5. **未做像素级复验**：本次尝试用浏览器读「`50%` 与 `12px` 在 12×12 盒上的实际渲染」时，`getComputedStyle` 只回声明值（`50%` / `12px`，钳制是绘制期行为，无 used-value 读口），截屏落盘又被工作区根限制拦截，故「视觉等价」一行以 CSS Backgrounds and Borders Level 3 §5.5 的缩放规则为依据，未附像素 diff。本票的验收判面是声明面读数（扫描器 RC=0），该依据不影响判面。
6. **共享 worktree 的既有改动**：本 worktree 内两包之外的改动（含 `packages/dsh-open-design-mcp/tests/client/components/settings/register.spec.tsx`）早于本票开工、来自并行任务，非本票所改；`test` / `typecheck` 读数是在该工作树上取得的（两包全绿），与本票的样式表改动无交集——两包测试全绿也说明本次取值改动未触到任何样式断言（两包测试均未对上述圆角/字号取值做断言）。
