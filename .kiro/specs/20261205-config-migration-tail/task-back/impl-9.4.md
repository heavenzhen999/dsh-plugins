---
STATUS: DONE
TASK: 9.4
RC: 0
EVIDENCE: task-back/logs/impl-9.4-scan-before.log; task-back/logs/impl-9.4-scan.log; task-back/logs/impl-9.4-test.log; task-back/logs/impl-9.4-typecheck.log; task-back/logs/impl-9.4-fmt.log; task-back/logs/impl-9.4-lint.log
---

# 回执：9.4 dsh-git-worktree 样式收敛

## 变更摘要

| 文件 | 动作 |
| --- | --- |
| `packages/dsh-git-worktree/src/client/components/panels/worktree-manager-modal.module.css` | 12 处档位外声明收敛（字号 8 处、圆角 4 处）；3 处注释就地改写 |
| `packages/dsh-git-worktree/src/client/components/panels/worktree-panel.module.css` | 7 处档位外声明收敛（字号 1 处、圆角 6 处，含胶囊 1 处）；1 处规则内注释新增、1 处注释改写 |

改动合计 19 处取值，与基线违规清单 19 条一一对应（`design-tiers-baseline.md:100–119`）。未改区块划分、组件构成、类名与任何 `.tsx` / `.ts`；未新增或改动测试文件（理由见「边界与疑点」第 5 条）；未改 `tasks.md`、未 `git add` / `git commit`、未碰其它包。工作区里其它包与 `packages/dsh-git-worktree` 下 `settings/worktree-settings-card.tsx`、`tests/client/client-index.spec.ts`、`tests/client/components/settings/settings-register.spec.tsx` 的未提交改动为本 spec 前序任务的产物，非本票改动（本票 `git status` 只涉及上面两张样式表）。

## 取档口径（照判据与票面，不自行推档）

- 字号六档：`12 / 13 / 14 / 16 / 20 / 24`（下限 12）；圆角六档：`4 / 8 / 12 / 16 / 20 / 28`。
- 就近取档；**等距取较大档**；半档字号 `12.5` / `11.5` 一律抬到 `12`；`15` 取 `16`；`11` 抬到 `12`。
- 胶囊 `999px`：宿主组件自带则删包内声明，自绘则取 `28px`（宿主 `--dsw-radius-panel` 的声明值）。
- 写法与本包 9.2 / 9.3 一致：取字面量档值，不引入包内变量；本票未把既有字面量改成宿主 `var()--dsw-font-*`，避免扩大改动面（扫描器两种写法都能解析，见「疑点」第 4 条）。

## 逐处取值映射表

行号为**改动后**行号；改前行号见 `logs/impl-9.4-scan-before.log`。

| # | 文件:行 | 选择器 / 用途 | 原值 | 新值 | 理由 |
| --- | --- | --- | --- | --- | --- |
| 1 | `worktree-manager-modal.module.css:42` | `.managerTitle` 弹窗标题 | `font-size: 15px` | `16px` | 15 与 14 / 16 等距 → 取较大档 16（票面明示） |
| 2 | `worktree-manager-modal.module.css:99` | `.iconBtn` 图标按钮（hover 圆角面） | `border-radius: 6px` | `8px` | 6 与 4 / 8 等距 → 取较大档 |
| 3 | `worktree-manager-modal.module.css:160` | `.opError` 操作失败条 | `border-radius: 6px` | `8px` | 同上 |
| 4 | `worktree-manager-modal.module.css:171` | `.notice` 提示条 | `border-radius: 6px` | `8px` | 同上 |
| 5 | `worktree-manager-modal.module.css:199` | `.table` 表格正文 | `font-size: 12.5px` | `12px` | 半档不入档，抬到下限 12（票面明示） |
| 6 | `worktree-manager-modal.module.css:212` | `.table th` 表头 | `font-size: 11.5px` | `12px` | 半档 → 12 |
| 7 | `worktree-manager-modal.module.css:269` | `.cellPath` 路径单元格 | `font-size: 11.5px` | `12px` | 半档 → 12 |
| 8 | `worktree-manager-modal.module.css:314` | `.legend` 图例 | `font-size: 11.5px` | `12px` | 半档 → 12 |
| 9 | `worktree-manager-modal.module.css:329` | `.sessionBadge` Session 徽标 | `font-size: 11.5px` | `12px` | 半档 → 12 |
| 10 | `worktree-manager-modal.module.css:368` | `.openTrigger` 打开方式按钮 | `font-size: 11px` | `12px` | 11 低于下限 → 12（票面明示） |
| 11 | `worktree-manager-modal.module.css:374` | `.openTrigger` 打开方式按钮 | `border-radius: 14px` | `16px` | 14 与 12 / 16 等距 → 取较大档 |
| 12 | `worktree-manager-modal.module.css:386` | `.rowError` 行内错误 | `font-size: 11.5px` | `12px` | 半档 → 12 |
| 13 | `worktree-panel.module.css:41` | `.segmented` 两段式轨道 | `border-radius: 7px` | `8px` | 7 就近 8（距 3 / 1） |
| 14 | `worktree-panel.module.css:56` | `.segment` 段按钮 | `border-radius: 5px` | `4px` | 5 就近 4（距 1 / 3） |
| 15 | `worktree-panel.module.css:86` | `.nameInput` 新建分支名输入 | `border-radius: 6px` | `8px` | 6 与 4 / 8 等距 → 取较大档 |
| 16 | `worktree-panel.module.css:109` | `.select` 复用分支下拉 | `border-radius: 6px` | `8px` | 同上 |
| 17 | `worktree-panel.module.css:158` | `.comboOption` 可搜索下拉行 | `border-radius: 10px` | `12px` | 10 与 8 / 12 等距 → 取较大档 |
| 18 | `worktree-panel.module.css:209` | `.badge` 会话标题 worktree 徽章 | `font-size: 11px` | `12px` | 11 低于下限 → 12 |
| 19 | `worktree-panel.module.css:216` | `.badge` 徽章圆角（胶囊） | `border-radius: 999px` | `28px` | 胶囊 · **包内自绘**分支，见下节 |

## 胶囊处理方式（第 19 处）

**属「包内自绘」分支，不是宿主组件自带。** 判定依据：`.badge` 的唯一消费点是 `src/client/components/badge/worktree-badge.tsx:187`，渲染的是本包自有 `<span className={css.badge} role="status">`，内部依次是 `<IconBranchOutlineRegular>` + 文本 `<span>` + 自带复制 `<button>`（`:196` 起，`data-testid="badge-copy-name"`）。宿主 `Tag`（`ui-primitives/src/Tag.tsx`）是只读胶囊、没有复制按钮位，且票面要求「不改组件构成」，不能把根节点换成 `Tag`，因此圆角只能由本文件声明。

取值取 `28px`，即宿主 `--dsw-radius-panel` 的声明值、圆角六档最高档：`.badge` 的 `min-height: 20px`，28px 大于行高一半，渲染即满圆，视觉与 `999px` 等价。写法取字面量 `28px`（票面原文「自绘则取 `28px`（`--dsw-radius-panel`）」），并已把理由写进该规则内的注释，避免后来者把包内 `border-radius` 当残留删掉。

## 注释就地改写（无追加段落）

1. `.managerModal` 头注释的行高算式：`45.05px/行（… .nameLine 12.5×1.3=16.25 … path 行 11.5×1.2=13.8）` → `45px/行（… .nameLine 12×1.3=15.6 … path 行 12×1.2=14.4）`（12+1+15.6+2+14.4 = 45.0）。
2. `.pathLine` 注释：`（.cellPath 11.5px）… 11.5×1.2=13.8px` → `（.cellPath 12px）… 12×1.2=14.4px`。
3. `.openTrigger` 注释：原文「数值逐字沿用 07 模块删除的行内菜单样式表的 `.trigger`」在字号 / 圆角收敛后已不成立，改为「布局数值沿用…；字号 / 圆角按 R-2-CL-DESIGN-9 / -10 档位收敛（11→12、14→16）」。
4. `.comboOption` 注释：`= 官方 Menu.module.css 的 .item：min-h 40 / r10 / pad 8·10 / 14·22` → `几何镜像官方 Menu.module.css 的 .item（min-h 40 / pad 8·10 / 14·22）；圆角按档位取 12`。
5. `.badge` 规则内新增 3 行注释（胶囊归属 + 28px 由来 + 满圆效果）。

## 扫描器前后读数

| 时点 | 命令 | 读数 |
| --- | --- | --- |
| 开工前 | `node .kiro/specs/20261205-config-migration-tail/task-back/scan-tiers.mjs packages/dsh-git-worktree` | `css=5 font-size=21 radius=14 violations=19`，**RC=1**（`logs/impl-9.4-scan-before.log`；该日志用 `git archive HEAD` 抽出包内 5 个 `.css` 的开工前版本后重放，逐条与 `design-tiers-baseline.md:101–119` 一致，行号亦同） |
| 收工后 | 同上（工作树实跑） | `css=5 font-size=21 radius=14 violations=0`、`档位外声明：0 处`，**RC=0**（`logs/impl-9.4-scan.log`） |

`font-size=21` / `radius=14` 是声明条数，前后不变——本票只改取值、不增删声明。

## 命令读数

| 命令 | 读数 | 日志 |
| --- | --- | --- |
| `node …/scan-tiers.mjs packages/dsh-git-worktree` | **RC=0**，violations=0 | `task-back/logs/impl-9.4-scan.log` |
| `pnpm -C packages/dsh-git-worktree test` | **RC=0**，`Test Files 40 passed (40)`、`Tests 913 passed (913)`（与基线 40 文件 / 913 用例一致，本票未增减用例） | `task-back/logs/impl-9.4-test.log` |
| `pnpm -C packages/dsh-git-worktree typecheck` | **RC=0**（`tsc --noEmit` 零输出） | `task-back/logs/impl-9.4-typecheck.log` |
| `npx oxfmt --check`（两张改动样式表） | **RC=0**，`All matched files use the correct format.` | `task-back/logs/impl-9.4-fmt.log` |
| `npx oxlint --config .oxlintrc.json --format=unix --deny-warnings packages/dsh-git-worktree/src/client/panels` | **RC=0**（零输出；仅 npm 对 `~/.npmrc` 三条未知用户配置的告警，与判据无关） | `task-back/logs/impl-9.4-lint.log` |

## 边界与疑点

1. **胶囊归属**：判定为包内自绘（证据见上节）。若后续把徽章整体迁到宿主 `Tag`，胶囊圆角应改为「删包内声明」，届时需连带设计复制按钮与 `aria-live` 播报位的落位——那属结构变更，不在本票。
2. **表头与正文同落 12**：`.table th`（11.5）与 `.table` 正文（12.5）按票面「半档一律抬到 12」收敛为同一档，表头与正文的字号差异消失；视觉层级现由 `font-weight: 500` 与 `--dsw-alias-label-caption` 色承担，未新增其它差异手段。这是票面规则的直接后果，不是遗漏。
3. **同包另有两处圆角兜底字面量与宿主声明值不一致**：`src/client/components/legacy/workspace-menu-adapter.module.css:27`、`src/client/components/menu/fork-entry-menu.module.css:27` 写的是 `var(--dsw-radius-md, 8px)`，而宿主 `--dsw-radius-md` 的声明值是 **12px**；扫描器按宿主 token 解析为 12、判过，故不在本票违规清单内（改前基线亦已不计）。兜底值 8px 只在宿主 token 缺失时生效，属既有书写口径偏差，不在本票范围，登记给后续决策（是否统一为不带兜底的 `var()` 或对齐兜底值）。
4. **`var()` 兜底的解析结论已更新**：`impl-9.3.md` 记的「带兜底的 `var(--x, Npx)` 会被扫描器判非静态 px」对当前脚本已不成立——脚本已按顶层空白拆分多值并支持兜底分支。本票实测（临时探针，样本已删）：`border-radius: var(--dsw-radius-panel, 28px)`、`border-radius: var(--dsw-radius-panel)`、`font-size: var(--dsw-font-xs-13-font-size, 13px)` 均解析为档值并判过。因此本票的 `28px` 取字面量是为贴合票面原文与本文件既有写法（本文件尺寸全是字面量），不是脚本限制。
5. **未加测试**：包内没有任何断言这两个样式表字号 / 圆角取值的用例（`grep -rn "font-size\|border-radius" packages/dsh-git-worktree/tests` 仅命中 `legacy-menu.spec.tsx` / `fork-entry-menu.spec.tsx` 对另两个文件的源码断言；`badge.spec.tsx:684` 与 `manager-modal.spec.tsx:1187` 的样式契约只断言布局、sticky、grid、flex、语义色等结构性规则）。档位判定由 `scan-tiers.mjs` 承担，加一条源码正则断言等于把扫描器抄进包内、且会与后续档位修订脱钩；9.2 同形任务（纯取值收敛）亦未加测试，故本票测试文件零改动。
6. **`.comboOption` 注释的宿主镜像已漂移**：注释自述「几何镜像官方 `Menu.module.css` 的 `.item`」，而宿主现行 `.item` 为 `min-height: 34px` / `padding: 6px 8px` / `font-size: 13px` / `line-height: 20px`（`~/Workspaces/deepseek-harness/packages/client/ui-primitives/src/Menu.module.css:178–190`），与包内的 `40` / `8·10` / `14·22` 不同。漂移早于本票，重做镜像几何属布局改动（票面禁止改区块与构成，且本票只判字号 / 圆角），故只把 `r10` 改成 `r12`，其余数值原样保留。
7. **`.managerModal` 头注释另有既有漂移**：同一段注释写「表格区改为 **max-height 480px 上限**」，而代码自 v0.9.0 起已是 `height: 480px`（`.managerTableView`），注释里的「行少时弹窗随内容变矮」也已与实现相反。本票只改该段中受字号影响的算式（第 1 条注释改写），未动这半句——修它不是本票判据面，登记备查。
8. **版本号未动**：lockstep 升版归需求 12 的 12.x 任务，本票不回写 `package.json` / `README.md` / `docs/limits/**`，`src/version.ts` 与 `tests/version.spec.ts` 亦未改。
