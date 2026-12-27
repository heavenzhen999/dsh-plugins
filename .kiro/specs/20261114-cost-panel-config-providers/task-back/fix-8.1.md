---
STATUS: READY_FOR_REVIEW
TASK: 8.1 详情弹层（整改轮）
RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0
EVIDENCE: task-back/fix-8.1.log
---

## 一、逐条回应

### Blocker-1（必修）· UA 边距未清 — **已修，并用实测钉住**

改动三处（`src/client/components/panels/instance-dialog.module.css`）：
- `:119` `.name` 增 `margin: 0;`
- `:164` `.limit` 的 `margin-top: var(--dcp-sp-4);` → `margin: var(--dcp-sp-4) 0 0;`
- `:73` `.sheet` 增 `line-height: 1.6;`（设计系统基准行高，见本文 C.3）

**实测（chrome-headless-shell 148 + CDP，`getComputedStyle` / `getBoundingClientRect`，三张同结构页：设计稿原页 / 整改前样式表复刻页 / 整改后样式表复刻页）**：

| 量 | 设计稿 | 整改前 | 整改后（含基准行高） |
|---|---|---|---|
| `.item-top` / `.itemTop` 高 | 22 | **41** | **22** |
| 首个订阅段高 | 94.38 | **121** | **94.38** |
| 整张 `.sheet` 高 | 343.94 | **402.19** | **342.94**（差 1.00px） |
| `.sheet` 行高（12px 文本行盒） | 19.19 | 17 | **19.19** |
| `.name` margin-top/bottom | 0 / 0 | **12 / 12** | **0 / 0** |
| `.limit` margin-top/bottom | 4 / 0 | 4 / **12** | **4 / 0** |
| `.itemRead` gap / `.itemTop` gap / `margin-bottom` | 9 / 7 / 5 | 9 / 7 / 5 | **9 / 7 / 5** |

整改前复刻页复现了评审的 41 / 121 / 402 三个数字（逐值相同），说明两侧量的是同一件事；整改后 `.itemTop`、首段、头部、读数行与全部间距/边距取值**与设计稿逐值相同**，整张差 1.00px。

**钉进测试**：`tests/client/components/panels/instance-dialog.spec.tsx:162` 新增 D0 用例「段内间距与边距钉住设计取值」，把 `.itemTop{gap:7px;margin-bottom:5px}`、`.itemRead{gap:9px}`、`.name{margin:0}`、`.limit{margin:var(--dcp-sp-4) 0 0}`、`.sheet{line-height:1.6}` 五条钉死（评审判别力探针 `gap:9px→20px` 从此转红，见 M3；行高变异见 M5）。

**基准行高已补（控制器裁决「补进本票」，与 UA 边距同一类前提）**：只清边距后整张仍是 333.19（−3.1%），差全部来自行高——设计系统的基准行高是 `line-height:1.6`（真源 `design/cost-panel-sidebar/tokens.css:80-88` 的 `body` 规则），设计稿里没显式写行高的文本（`.item-name` / `.item-read` / `.item-limit` / `.btn`）都从它继承；宿主侧没有这条全局声明、组件也不能依赖宿主 body，故 `.sheet` 显式写 `line-height: 1.6`（无单位，12px → 19.2px、13px → 20.8px，与设计稿按各自字号计算的方式一致）。补后实测：

| 量 | 设计稿 | 只清边距 | 补行高后 |
|---|---|---|---|
| 首个订阅段高 | 94.38 | 90 | **94.38**（差 0.00） |
| 头部 `.head` 高 | 48.19 | 45 | **48.19**（差 0.00） |
| `.itemRead` / `.limit` 行盒 | 19.19 | 17 | **19.19**（差 0.00） |
| 整张 `.sheet` 高 | 343.94 | 333.19 | **342.94**（差 1.00px，0.3%） |

### Suggestion-1（就地改）· 「1 坏 + 2 好」共存用例 — **已补**

`tests/client/components/panels/instance-dialog.spec.tsx:360` 新增「一段损坏 + 两段正常共存」（`inst-sub` 订阅窗口好 / `inst-or` 绝对余额好 / `inst-broken` deepseek 坏；候选表只报 opencode-go + openrouter）。断言：
- 段边界：`[data-dialog-item]` 文档序 = 传入序 `['inst-sub','inst-or','inst-broken']`，`data-dialog-broken` = `['false','false','true']`（破损判定不串段、好段不被邻段拖成损坏）；
- 各自形态：好段各出**自己的**读数行（订阅窗口 3 格 / 金额 1 格 `$12.00`），坏段无读数列、无阈值行、只有徽标 + 说明；
- 说明文字全页**恰好 1 条**（`[data-dialog-note]` 计数 1）；
- 逐段控件计数为 0（沿用同一 `CONTROLS` 口径）。

判别力：M4 变异（见五）红掉本用例。

### 裁决-1 · 阈值只在订阅窗口段出现 — **实现已符合新措辞，测试无冲突，未改实现**

- 实现 `src/client/components/panels/instance-dialog.tsx:236` 是 `{percent && (<p className={css.limit} …>)}`，金额段不渲染阈值行。
- 现有测试没有把「每段都有阈值」当预期：`spec:274` 的 D2 用例本就断言 `itemOf('inst-bal').querySelector('[data-dialog-limit]')` 为 `null` → **无需改测试**。
- 本轮把同一条口径再钉一次进新用例（`inst-or` 的金额段 `[data-dialog-limit]` 为 null），并配 M4 变异证明该断言有牙（去掉 `percent` 门即红 2 例）。

### Suggestion-2（就地改）· `panels → settings` 反向运行时依赖 — **已处理（搬迁）。落点与任务书假设不同，理由如下**

**做了什么**：把 `isInstanceBroken` / `isPercentKind` / `kindLabelKeyOf`（及私有 `kindProviderOf`）**原文搬到新文件 `src/client/behaviors/instance-kind.ts`**（76 行），`settings/config-provider-card.tsx` 与 `panels/instance-dialog.tsx` 都改为从该文件取。核验：`grep -rn "^import .*settings" src/client/components/panels/` = **0 命中**（panels 下另有 6 处 `settings/` 只出现在注释里，指 token 真源与既有遮罩形态的对照）。

**落点为什么不是任务书给的「`src/client/` 根下单文件」**：`R-2-CM-PKG-3` 实测拦截——根下只允许 `index.ts`。本轮实测证据：文件放在 `src/client/instance-kind.ts` 时 `pnpm check:repo` **RC=1**，报 `packages/dsh-cost-panel/src/client/instance-kind.ts: R-2-CM-PKG-3: src/client 根下只允许 index.ts`（规范原文 `2-common-插件包骨架.md` §R-2-CM-PKG-3 也写「根只允许 `index.ts` 一个文件」）。改落 `client/behaviors/`：落点表里承载「非渲染逻辑」的目录，且 `panels/` 与 `settings/` 本来就都从该目录取 `store.ts` / `api.ts`，方向已成立，不是新造面间路径。也考虑过 `shared/types.ts`（`PROVIDER_KINDS` 同族）：`kindLabelKeyOf` 要返回 `CostPanelKey`，把 `client/i18n` 拖进 `shared/` 是更差的方向，故不取。

**连带改动（边界外，声明）**：`tests/client/components/settings/config-provider-card.spec.tsx:40` 的 `isInstanceBroken` 导入改指新模块（定义搬走后原导入必然 TS2459，实测过）。**没有**采用「组件文件再导出」的兼容层——避免留下「判定住在设置卡」的误导 API，也让定义保持唯一一份。

**影响**：判定仍是一份定义、零复制；`config-provider-card.tsx` 净减 58 行（−60/+2，四个函数与注释搬走，内部 `kindLabelOf` 改为引用导入的 `kindLabelKeyOf`）；`panels/` 与 `settings/` 从此只共享中立模块，不再互相 import 组件文件。

## 二、改动文件清单

| 文件 | 改动 |
|---|---|
| `src/client/components/panels/instance-dialog.module.css` | `+17/−2`：`.name{margin:0}`、`.limit{margin:…0 0}`、`.sheet{line-height:1.6}`、头注释补「两项前提（UA 边距 + 基准行高）」 |
| `src/client/components/panels/instance-dialog.tsx` | `+5/−4`：导入改指 `../behaviors/instance-kind.ts`，模块注释同步 |
| `src/client/behaviors/instance-kind.ts` | **新增 76 行**：四个判定的唯一落点 |
| `src/client/components/settings/config-provider-card.tsx` | `+2/−60`：四个判定搬出、改为导入 |
| `tests/client/components/panels/instance-dialog.spec.tsx` | `+68`：新增 2 例（D0 里含行高断言） |
| `tests/client/components/settings/config-provider-card.spec.tsx` | `+3/−1`：导入改指新模块 |

未动：`tasks.md`（控制器管）、`instance-strip-card.*`、i18n 字典（**新增键 0 条**）、`styles/`、无新增 `src/client/` 二级目录。

## 三、新增/改动用例

| 用例 | 位置 | 钉住什么 | 判别力 |
|---|---|---|---|
| 段内间距与边距钉住设计取值（+5 条 expect） | spec:162 | `.itemTop` gap/margin-bottom、`.itemRead` gap、`.name` margin、`.limit` margin（并断言无 `margin-block`）、`.sheet` line-height | M1 / M2 / M3 / M5 各自转红 |
| 一段损坏 + 两段正常共存 | spec:360 | 三段边界、三段各自形态、note 计数 1、逐段控件 0、金额段无阈值行 | M4 转红（+D2 既有用例） |

既有用例未改（D1–D5 全保留），用例总数 1377 → **1379**。

## 四、如实的偏离清单（分门别类）

**A. 落 token 的偏离**（设计稿字面量 → 本仓 token，浅色等价、深色按 `design.md` 的语义映射授权）
1. 弹层阴影：`0 8px 24px rgba(24,24,27,.08)` → `color-mix(in srgb, var(--dcp-text) 8%, transparent)`。
2. 次钮 hover 描边：`#D4D4D8` → `var(--dcp-idle)`。
3. 主钮 hover 底色：`#27272A` → `color-mix(in srgb, var(--dcp-primary) 90%, var(--dcp-muted))`。
4. 读数行分隔点底色：`#D4D4D8` → `var(--dcp-idle)`（复用额度条 `.sep`）。
5. 损坏徽标：设计稿浅红底 + 深红字未进 token 表 → `--dcp-danger` 描边 + 同色字（按语义就近取，不新造 token）。

**B. 结构 / 选择器差异**
1. 末段无边线：设计稿 `.item:last-of-type{border-bottom:0}` 在其 DOM 里恒不命中（同级还有 `.sheet-foot` 这个 div）→ 实现把各段收进 `.list` 并用 `.item:last-child`，达成设计意图。
2. 文本位语义化：设计稿 `.item-name` 是 `span`、`.item-limit`/`.item-note` 是 `div`；实现用 `<h3 class="name">` 与 `<p>`。**这正是 Blocker-1 的来源**，本轮靠 C 条显式清零对齐。

**C. 因「本包无全局 CSS reset」而必须显式声明**（本轮修复项，不是偏离——设计台有全局样式、本包没有，组件不得依赖宿主；与 A 类「字面量→token」不同，这类不改变设计取值）
1. `.name`（`h3`）：UA `margin-block:1em`（12/12）→ `margin: 0`。
2. `.limit`（`p`）：UA `margin-block:1em` → `margin: var(--dcp-sp-4) 0 0`（对应设计稿 `.item-limit{margin-top:4px}`；设计稿该元素是 `div`，本无 UA 边距）。
3. **基准行高**：`.sheet{line-height:1.6}` ← 设计系统 `tokens.css:80-88` 的 `body{line-height:1.6}`。宿主没有这条全局声明（本包与宿主构建产物都无 reset），不写则 12px 文本行盒 17px vs 设计稿 19.19px，整张矮 3%。
4. 对照证据：同包 `.title`、`.note`、`config-provider-card .instanceName` 都已显式清过 UA 边距，本文件此前是唯一例外。

**D. 增补项**（设计稿只画 3 段一屏、宿主里必须有的形态）
1. `.overlay` 遮罩层（沿用 `settings/credential-dialog.module.css` 的 token 与 z-index）。
2. `.sheet{max-height:100%}` + `.list{overflow-y:auto}`：实例多于一屏时列表内滚动、脚两钮恒可见。
3. 关闭路径：遮罩点击 + `Esc`。
4. `.name` 单行省略（`min-width:0` + ellipsis）、`:focus-visible` 描边、回调缺席时钮为 `disabled` 关态。
5. 损坏徽标 `badgeBroken`：`detail.html` 无损坏段，形态按设置卡损坏卡语义。
6. 头部最近刷新时间取各实例 `fetchedAt` 最大值（设计稿只画单处；按实例分列归 9.1，`tasks.md:211` 已由控制器裁决）。

**E. 残余未修项**（如实申报，非本轮范围）
1. 整张高 342.94 vs 343.94（差 1.00px，0.3%）：未定位到单个元素（逐段高、头高、行盒高都逐值同），量级 1px 且无视觉影响，不再追。
2. 头部 `.head` 多写 `gap: var(--dcp-sp-12)`（设计稿无；`space-between` 下无视觉影响）。

## 五、变异实验（5 条，含 Blocker-1 与基准行高自证）

流程逐条相同：`cp` 备份到 `/tmp/mut-8-1b/` → python3 断言锚点唯一后单处替换（语法有效）→ 全包 `pnpm test` → 取失败用例名与计数 → `cp` 还原 → `cmp` 逐字节核对。

| # | 文件:行 | 原片段 → 改后片段 | 红掉的用例 | 失败数 | AssertionError | SyntaxError / PARSE_ERROR |
|---|---|---|---|---|---|---|
| M1 **Blocker-1 自证** | `instance-dialog.module.css:118` | `.name {`+`margin: 0;` → 删掉 `margin: 0;`（退回 UA `margin-block:1em`） | D0「段内间距与边距钉住设计取值」 | 1 | 1 | 0 / 0 |
| M2 | `instance-dialog.module.css:164` | `margin: var(--dcp-sp-4) 0 0;` → `margin-top: var(--dcp-sp-4);`（`.limit` 退回只有 margin-top，UA 下边距生效） | D0 同上 | 1 | 1 | 0 / 0 |
| M3 | `instance-dialog.module.css:155` | `.itemRead` 的 `gap: 9px;` → `gap: 20px;`（复现评审的判别力探针 GAP，原为全绿） | D0 同上 | 1 | 1 | 0 / 0 |
| M4 | `instance-dialog.tsx:236` | `{percent && (` → `{true && (`（阈值行不再只对订阅窗口段出现） | D2「绝对余额口径不出百分比阈值行」、新用例「一段损坏 + 两段正常共存」 | 2 | 2 | 0 / 0 |
| M5 **基准行高自证** | `instance-dialog.module.css:72-73` | 删掉 `.sheet` 的 `line-height: 1.6;`（退回 `normal`） | D0「段内间距与边距钉住设计取值」 | 1 | 1 | 0 / 0 |

- M1／M2／M3／M5 红的是同一条用例，不是同一条断言：该用例把五个取值各钉一条 `expect`（`.itemTop` gap/mb、`.itemRead` gap、`.name` margin、`.limit` margin、`.sheet` line-height），四条变异各命中自己的那条（`.itemTop` 两条本轮未变异）。
- 失败原因类型已逐条核对：`AssertionError` 出现次数 = 失败数（1 / 1 / 1 / 2 / 1），`SyntaxError=0`、`PARSE_ERROR=0`，无 React 报错、无防护性抛错冒充红。

## 六、还原证明

```
M1 RESTORE IDENTICAL
M2 RESTORE IDENTICAL
M3 RESTORE IDENTICAL
M4 RESTORE IDENTICAL
M5 RESTORE IDENTICAL
```

还原方式按约束：`cp` 覆盖（**未使用** `git checkout --` / `git restore` / `git stash` / `git reset`），`cmp` 逐字节核对。还原后 `git status --porcelain -uall`：本轮的 5 个修改文件 + 1 个新增文件 + 控制器的 `tasks.md` 改动 + `review-8.1.md`（未跟踪），无实现文件的意外改动。

## 七、门禁（自跑，串行，最终代码状态）

| 门 | 命令 | RC | 读数 |
|---|---|---|---|
| TC | `pnpm -C packages/dsh-cost-panel typecheck` | **0** | `tsc --noEmit` 无输出 |
| TEST | `pnpm -C packages/dsh-cost-panel test -- --maxWorkers=1` | **0** | 52 文件 / **1379 例** 全过 |
| BUILD | `pnpm -C packages/dsh-cost-panel build` | **0** | `lib/client.js 194.03 kB`，Build complete |
| LINT | `pnpm lint`（oxlint） | **0** | 零 finding |
| FMT | `pnpm fmt:check` | **0** | 616 文件全部合规 |
| REPO | `pnpm check:repo` | **0** | 扫描 18 段 / 9 包，通过 |

格式落盘用 `pnpm fmt`；`check:repo` 的**第一次**运行曾 RC=1（`src/client` 根下多一个文件，见 Suggestion-2），搬迁后 RC=0。

## 八、机械检查

- `as never`：0 命中（`src` 与 `tests` 全扫，`R-1-CM-TYPE-2`）。
- 新样式表：无（只改既有 `.module.css`）；新样式零字面色值（`#hex` / `rgb(` 在 `instance-dialog.module.css` 0 命中）。
- 新增 i18n 键：0 条；组件内硬编码中文：0 命中。
- 新目录：0（`R-2-CM-PKG-3` RC=0）；`styles/`：无（`R-1-CL-I18N-4`）。
- 残留占位标记（`TBD/TODO/FIXME/HACK/XXX`）：改动文件 0 命中。

## 九、一句话

两行边距 + 一行基准行高修掉 UA 默认与行高缺口：`.itemTop` 41→22、首段 121→94.38、整张 402.19→342.94（与设计稿逐值同或差 1px）；这组设计取值（含 `line-height:1.6`）钉进 D0，5 条变异证明断言有牙；补了「1 坏 + 2 好」共存用例；阈值口径核对为已符合新措辞；判定模块搬到 `client/behaviors/` 切断 `panels → settings` 依赖（根下单文件被 `R-2-CM-PKG-3` 拦下，故改了落点）。无遗留待裁决项。
