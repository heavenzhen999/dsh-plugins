---
STATUS: DONE
TASK: 9.1
RC: 0
EVIDENCE: task-back/logs/impl-9.1-scan-before.log; task-back/logs/impl-9.1-scan-after.log; task-back/logs/impl-9.1-grep.log; task-back/logs/impl-9.1-test.log; task-back/logs/impl-9.1-typecheck.log; task-back/logs/impl-9.1-oxlint.log; task-back/logs/impl-9.1-oxfmt.log; task-back/logs/impl-9.1-summary.log
---

# 回执：9.1 dsh-cost-panel 私有刻度与使用点收敛

## 口径（按判据文件与票面，不自行推档）

- 圆角六档按宿主 `--dsw-radius-*` 声明值取：4 / 8 / 12 / 16 / 20 / 28。
- 字号六档按宿主 `--dsw-font-*-font-size` 声明值取：12 / 13 / 14 / 16 / 20 / 24。
- 取档：就近取档；**等距取较大档**（10 → 8/12 等距 → 12；6 → 4/8 等距 → 8）。
- 胶囊（原 `999px`）：渲染宿主组件且宿主自带胶囊圆角 → 删包内声明；包内自绘元素 → 28 档（`--dsw-radius-panel`）。
- 字号一律换宿主 token（不写字面量档值）：12 → `--dsw-font-xxs-12-font-size`，13 → `--dsw-font-xs-13-font-size`。

## 变更文件

| 文件 | 动作 |
| --- | --- |
| `src/client/components/settings/cost-panel-settings-card.module.css` | 删 `:root` 私有圆角三支与字号阶梯七支；2 处圆角 / 7 处字号换宿主 token；token 载体文档块改写（字号圆角不再镜像） |
| `src/client/components/panels/instance-dialog.module.css` | 1 处圆角 / 7 处字号换宿主 token；文件头「差异 5」改写 |
| `src/client/components/panels/instance-strip-card.module.css` | 4 处圆角（1 取档 + 3 胶囊）/ 5 处字号换宿主 token；文件头与三处注释改写（标明 28 档的钳位效果） |
| `src/client/components/panels/instance-strip-card.tsx` | 仅文件头注释里的 token 名对齐（无结构改动） |
| `src/client/components/settings/route-panel.module.css` | 7 处圆角（4 取档 + 3 次 6→8）/ 18 处字号换宿主 token；文件头「字号 / 圆角走 `--dcp-*`」改写 |
| `src/client/components/settings/add-provider-dialog.module.css` | 4 处字号换宿主 token |
| `tests/client/components/panels/instance-dialog.spec.tsx` | 字号断言改为断言宿主 token（2 处） |
| `tests/client/components/panels/instance-strip-card.spec.tsx` | `.quota` 圆角 / 字号断言改宿主 token；删两条已不存在的 token 取值断言，改为「token 载体不得再有 `--dcp-radius` / `--dcp-fs-`」的缺席断言；`.ring` 断言改 28 档 |
| `tests/client/components/settings/tokens.spec.ts` | 镜像判据按族剥掉字号 / 圆角（设计台真源不动），加两条判别：条数相等 + 插件侧这两族必须缺席 |

未改 `src/**` 的组件结构、未改区块划分与类名；未改 `tasks.md`、未 `git add` / `git commit`、未碰其它包。

## 一、圆角逐处映射（15 处，扫描器基线全量）

| # | 位置 | 选择器 | 原值 | 新值 | 规则 | 归属 |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `panels/instance-dialog.module.css:55` | `.sheet` | `var(--dcp-radius)` = 10px | `var(--dsw-radius-md)` = 12px | 8 / 12 等距，取大档 | 取档 |
| 2 | `panels/instance-strip-card.module.css:43` | `.quota` | 同上 10px | `var(--dsw-radius-md)` 12px | 等距取大 | 取档 |
| 3 | `panels/instance-strip-card.module.css:154` | `.sep` | `var(--dcp-radius-pill)` = 999px | `var(--dsw-radius-panel)` = 28px | 胶囊 · 包内自绘 | 取 28 档 |
| 4 | `panels/instance-strip-card.module.css:166` | `.ring` | 999px | 28px | 胶囊 · 包内自绘 | 取 28 档 |
| 5 | `panels/instance-strip-card.module.css:198` | `.pagerDot` | 999px | 28px | 胶囊 · 包内自绘 | 取 28 档 |
| 6 | `settings/cost-panel-settings-card.module.css:54` | `.empty` | 10px | 12px | 等距取大 | 取档 |
| 7 | `settings/cost-panel-settings-card.module.css:68` | `.instanceCard` | 10px | 12px | 等距取大 | 取档 |
| 8 | `settings/route-panel.module.css:140` | `.dot` | 999px | 28px | 胶囊 · 包内自绘 | 取 28 档 |
| 9 | `settings/route-panel.module.css:183` | `.op` | `var(--dcp-radius-sm)` = 6px | `var(--dsw-radius-sm)` = 8px | 4 / 8 等距，取大档 | 取档 |
| 10 | `settings/route-panel.module.css:211` | `.empty` | 10px | `var(--dsw-radius-md)` 12px | 等距取大 | 取档 |
| 11 | `settings/route-panel.module.css:232` | `.addRow` | 10px | 12px | 等距取大 | 取档 |
| 12 | `settings/route-panel.module.css:275` | `.sheet` | 10px | 12px | 等距取大 | 取档 |
| 13 | `settings/route-panel.module.css:327` | `.input` | 6px | 8px | 等距取大 | 取档 |
| 14 | `settings/route-panel.module.css:348` | `.segButton` | 6px | 8px | 等距取大 | 取档 |
| 15 | `settings/route-panel.module.css:380` | `.cancelButton` / `.confirmButton` | 6px | 8px | 等距取大 | 取档 |

**胶囊两类情形的实测判读**：15 处里 4 处是胶囊（#3 / #4 / #5 / #8），**全部属「包内自绘元素 → 取 28 档」，交宿主删声明的为 0 处**。

- 四处节点在 JSX 里都是包内 `<span>`：`instance-strip-card.tsx:306/323/329`（`.sep`）、`:457`（`.ring`）、`:488`（`.pagerDot`）、`route-panel.tsx:447`（`.dot`），无一是宿主 `Tag` / `Pill` / `Switch` / `StateDot` 的胶囊或圆点。
- 详情弹层的额度类型胶囊确实是宿主 `Tag`，但它由宿主的自带声明成形，包内 `.kindSlot`（`instance-dialog.module.css:153`）只有 `flex` / `margin-left`，**没有** `border-radius` 声明，故这一处无需「删声明」。
- 28 档落在小尺寸盒子上会被浏览器按「不超过最短边一半」钳位，视觉与 999px 等同：2×2 → 1px（`.sep`、`.ring` 宽 2）、3×3 → 1.5px（`.pagerDot`）、6×6 → 3px（`.dot`），仍是圆点 / 胶囊端头。四条规则旁各留一行注释说明该钳位关系。

## 二、字号映射（41 处使用点，2 个映射）

| 原值 | 新值 | 使用点数 | 位置（文件:行） |
| --- | --- | --- | --- |
| `var(--dcp-fs-12)` = 12px | `var(--dsw-font-xxs-12-font-size)` | 36 | `instance-dialog.module.css:60,96,138,167,176,185`；`instance-strip-card.module.css:46,82,109,125,222`；`add-provider-dialog.module.css:28,35,43,55`；`cost-panel-settings-card.module.css:55,90,115,121,137,144`；`route-panel.module.css:41,47,77,112,132,186,212,219,236,307,312,318,330,351,383` |
| `var(--dcp-fs-13)` = 13px | `var(--dsw-font-xs-13-font-size)` | 5 | `instance-dialog.module.css:87`；`cost-panel-settings-card.module.css:81`；`route-panel.module.css:33,97,287` |

两族的 px 值不变（12 → 12、13 → 13），改的只是取值来源：包内刻度 → 宿主 token 的 `font-size` 声明值，判定口径从「包内变量解析」变成「token 名直接指档」（`R-2-CL-DESIGN-9` 的档位指认表点名了这两支）。

`--dcp-fs-10` / `-11` / `-15` / `-20` / `-28` 在全包 **0 处使用**（`grep -rn -- '--dcp-fs-'` 只命中声明行），故票面「`-10` / `-11` 一律抬到 12」无使用点可抬；五支随族删除，不留备用声明。

## 三、删除的 `:root` 私有刻度（10 条声明）

`settings/cost-panel-settings-card.module.css` 的 `:root` 块里删掉：

```
--dcp-radius: 10px;          --dcp-fs-10: 10px;
--dcp-radius-sm: 6px;        --dcp-fs-11: 11px;
--dcp-radius-pill: 999px;    --dcp-fs-12: 12px;
                             --dcp-fs-13: 13px;
                             --dcp-fs-15: 15px;
                             --dcp-fs-20: 20px;
                             --dcp-fs-28: 28px;
```

同块保留 `--dcp-shadow` / `--dcp-mask`（小标题由「形状」改为「阴影 / 遮罩」），其余族（色值、字体、间距、尺寸）不动。深色块本来就不含这两族，未动。

## 四、扫描器读数（开工前 / 收工后）

| 时点 | 命令 | 读数 | RC |
| --- | --- | --- | --- |
| 开工前 | `node …/scan-tiers.mjs packages/dsh-cost-panel` | `css=5 font-size=42 radius=15 violations=15`，与基线清单 15 行逐条一致 | 1 |
| 收工后 | 同上 | `css=5 font-size=42 radius=15 violations=0` + `档位外声明：0 处` | 0 |

`font-size=42 radius=15` 两个计数**前后不变**是正向证据：本票只换取值与载体、没有删掉任何使用点或新增声明（42 = 41 处变量 + `.groupTitle` 的 `font-size: 13px` 字面量，13 已在档内、未动）。

## 五、命令读数

| 命令 | 读数 | 日志 |
| --- | --- | --- |
| `node …/scan-tiers.mjs packages/dsh-cost-panel` | **RC=0**，档位外声明 0 处 | `logs/impl-9.1-scan-after.log` |
| `grep -rn -- '--dcp-fs\|--dcp-radius' packages/dsh-cost-panel/src` | **0 行**（grep 退出码 1 = 无匹配）：声明与引用、注释一并清零 | `logs/impl-9.1-grep.log` |
| `pnpm -C packages/dsh-cost-panel test` | **RC=0**，`Test Files 83 passed (83)` / `Tests 2069 passed (2069)`（与基线 83 / 2069 相同） | `logs/impl-9.1-test.log` |
| `pnpm -C packages/dsh-cost-panel typecheck` | **RC=0**（`tsc --noEmit` 无输出） | `logs/impl-9.1-typecheck.log` |
| `npx oxlint packages/dsh-cost-panel/src/client packages/dsh-cost-panel/tests/client` | **RC=0**，`Found 0 warnings and 0 errors`（51 文件 / 119 规则） | `logs/impl-9.1-oxlint.log` |
| `npx oxfmt --check`（9 个改动文件） | **RC=0**，`All matched files use the correct format` | `logs/impl-9.1-oxfmt.log` |

## 六、测试改动与判别力

| 断言 | 改前 | 改后 | 为什么必须改 |
| --- | --- | --- | --- |
| `instance-dialog.spec.tsx:180,182` | 断言 `font-size: var(--dcp-fs-13)` / `var(--dcp-fs-12)` | 断言 `var(--dsw-font-xs-13-font-size)` / `var(--dsw-font-xxs-12-font-size)` | 断言的是「字号统一 13 / 12」这条设计口径，载体换了，档位值不变 |
| `instance-strip-card.spec.tsx:362,363` | 断言 `.quota` 的 `--dcp-radius` / `--dcp-fs-12` | 断言 `--dsw-radius-md` / `--dsw-font-xxs-12-font-size` | 同上 |
| `instance-strip-card.spec.tsx:370,371` | `tokenValueOf('--dcp-radius') === '10px'`、`tokenValueOf('--dcp-fs-12') === '12px'` | 删除这两条，换一条 `TOKEN_CSS_SOURCE` 不得匹配 `/--dcp-(?:radius\|fs-)/` | 变量已不存在（`tokenValueOf` 会抛）；换成的缺席断言守住「不许把刻度写回去」 |
| `instance-strip-card.spec.tsx:737` | `.ring` 的 `border-radius: var(--dcp-radius-pill)` | `var(--dsw-radius-panel)` | 轮播竖条的胶囊端头 |
| `tokens.spec.ts` 镜像组 | 要求插件 `:root` 全量镜像设计台（含 `--radius*` / `--fs-*`），并断言插件变量数 ≥ 30 | 镜像键集扣除字号 / 圆角两族；断言「插件变量数 == 扣除后条数」与「插件侧这两族缺席」 | 不扣会让删除私有刻度必然转红（设计台 `tokens.css` 是真源、按票面不动），不补缺席断言则等于把这两族的覆盖丢掉 |

设计台 `design/cost-panel-sidebar/tokens.css` 未改（真源，含 `--radius*` / `--fs-*`）；`R-2-CL-DESIGN-9/-10` 只判配置页样式面，不判设计稿真源。

## 七、边界与疑点

1. **正文档 13 不在本票判面**：`R-2-CL-DESIGN-9` 另有一句「正文档取 13：配置项标签与取值控件内的文本落 13 档」。本包 36 处 12px 里，`.fieldLabel` / `.subLabel` / `.input` / `.segButton` / `.op` / `.readoutLabel` 等属该句的取值面，严格读应升 13；票面明确「原 `--dcp-fs-12` / `-13` 已是档内值，直接用宿主字号 token 或字面量档值」，故本票**只换载体、不动档位**，未擅自升档。是否升 13 需人工判定或另票处理（扫描器只判档位归属，判不出这一条）。
2. **宿主 token 的声明位置**：`--dsw-radius-*` 在 `base.css` 的 `:root`（:18–23）；`--dsw-font-*-font-size` 在 `gradient-shadow-text.css` 的 **`body`**（:56）而非 `:root`。插件 UI 全部渲染在 `body` 内的普通 DOM（仓内 `attachShadow` 0 处），继承可得；另核宿主产物 `ui-theme/lib/client.js` 内两支 token 均有声明，不是只在 src 里存在。
3. **2px 级视觉变化**：10 → 12、6 → 8 是「等距取大」的直接结果（票面规则），四处胶囊点位因钳位而无视觉变化；未发现需要例外申请的点。
4. **`--dcp-fs-10` / `-11`**：票面要求「若有使用点一律抬到 12」，实测全包 0 处使用，故无抬档动作，只在删除清单里随族移除。
5. **`docs/todo/20261026-规范落地差距.md:193`** 仍按现状把本包的 `--dcp-fs-*` / `--dcp-radius*` 记为差距；该条 todo 的收口不属本票边界（票面限 `src/client/**` 与 tests），留给 spec 收尾任务。
6. **`git status` 里的两处非本票改动**：`src/client/components/settings/settings-model.ts`、`tests/client/components/settings/settings.spec.tsx` 的改动是前序「切槽」任务遗留（未提交），本票未触碰，也未回滚。
7. **无提交**：按边界未 `git add` / `git commit`；改动全部留在工作区未暂存。
