---
STATUS: READY_FOR_REVIEW
TASK: 7.1 单行额度条（整改轮）
RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0
EVIDENCE: task-back/fix-7.1.log
---

## 变更摘要

整改来源 = `task-back/review-7.1.md`。本轮的实质改动只有一处代码（Blocker-1 补可点态反向自证），另有三处就地改写（S-1 选择器、S-2 措辞与注释、S-3 模块 doc），F-1 只登记不改代码。组件渲染逻辑（`instance-strip-card.tsx`）除变异实验外**零改动**（md5 与整改前相同，见「还原证明」）；未碰 `tasks.md`、未碰 7.2 的挂载点（`balance-footer-card` / `register.ts`）、未建 `styles/`、未新增 `src/client/` 二级目录。

改动文件 3 个（另 1 个被改了又被还原，列在第 4 行以说明它未被改动）：

| 文件 | 性质 | 现状 |
|---|---|---|
| `tests/client/components/panels/instance-strip-card.spec.tsx` | 改（+helper，D2/D3/S1 各增一段） | 652 → 699 行，仍 29 例 |
| `src/client/components/panels/instance-strip-card.module.css` | 改（空态选择器 + 两处注释） | 199 → 214 行 |
| `src/client/components/settings/readout.ts` | 改（模块 doc 就地改写） | 29 → 37 行 |
| `src/client/components/panels/instance-strip-card.tsx` | **未改**（只作为变异载体） | 424 行，md5 `19dc239f…` 不变 |

## Blocker-1（必修）— 已修

**做了什么**：`tests/client/components/panels/instance-strip-card.spec.tsx` 新增共用 helper `expectClickableTintOnlyOn(quota, tinted?)`（`:164`），D2（`:421`）、D3（`:443`）、S1（`:542`）各调一次——不是复制三份断言。helper 内部：先 `cleanup()` 清掉调用方那次的静态态渲染，再以 `onOpenDetail: vi.fn()`（= 7.2 挂载后的唯一生产分支）重渲染同一份读数，然后断言四件事：

1. `data-static === 'false'`——先把「确实跑在可点分支」钉住，避免 helper 本身退化成静态态；
2. `className` 逐字等于 `css.quota`——容器不得带 `hot` / `out`，也不得带任何多余类（`toContain` 式弱断言会被 V7 变异的「多挂一个非档位类」逃掉）；
3. 逐窗口 `<b>` 的类名：只有 `tinted` 指名的那个是 `quotaValue + 档位类`，其余逐字 `quotaValue`；
4. 整棵子树里带 `hot` / `out` 类的元素**恰好** `tinted ? 1 : 0` 个，且就是那个 `<b>`——这条不依赖 `data-window-tone` 自证属性，覆盖「给窗口整格 `<span>` 挂档位类」的写法。

D2 传 `{dimension:'rolling', tone:'hot'}`、D3 传 `{rolling, out}`、S1 不传（失败态任何位置都不许染色）。原静态态那几行否定式断言（`expect(stripOf().className).not.toContain(css.out)`）已删除——它们在静态态恒真，留着只会制造「已覆盖生产分支」的假象。

**自证**（详见变异表与 `.log`）：V1（只在 clickable 分支给容器染 danger）→ D3 红、`AssertionError: 容器不得整条染危险色: expected true to be false`，**1 红**；V2（只在 clickable 分支染 hot）→ D2 红；V4（idle 态 clickable 分支染 danger）→ S1 红；V3（整格 `<span>` 挂 hot）→ D2 红（`带档位类的元素只能是被染色的那个数值: expected [Array(2)] to have a length of 1 but got 2`）；V7（可点态容器多挂一个类）→ D2/D3/S1/N1 四条红。评审点名的「只在 clickable 分支染 danger 全绿」这条缺口，V1 已实证封堵。

## S-1（就地改）— 已修

`instance-strip-card.module.css` 的空态选择器由 `.quotaEmpty` 改为 `.quota.quotaEmpty`（`:199`），与 `.dot.dotWarn` / `.quotaValue.hot` 同一口径；`spec.tsx` 的 E1 同步改 `cssRuleOf('.quota.quotaEmpty')`，缺规则即抛（V5 变异实测：选择器退化回单类 → `Error: 额度条样式表缺少规则：.quota.quotaEmpty`）。

**残留（如实登记，未擅自超出票面扩展）**：本修法解决的是「空态对 `.quota` 基础声明的覆盖依赖书写顺序」（特异性 0,1,0 → 0,2,0）。但 `.quota:hover`（= `.quotaStatic:hover`，同为 0,2,0）与 `.quota.quotaEmpty` 在 `box-shadow` 上仍有同特异性交叠，仍靠空态段后置压住 hover 提亮阴影。把空态段前置时，空态悬停会重现 hover 阴影（观感差异，不影响尺寸/取色/可点性）；V6 实测「空态段整体前置到 `.quota` 之前」→ **全绿**，说明对基础声明的顺序无关性成立，而 hover 交叠这条不在 V6 的检出面上。要彻底消除需给空态补 `:hover` 变体，那会新增设计稿未定义的 hover 取值，故按「不自造口径」留着登记。

## S-2（就地改）— 已修

1. **`.quotaRead` 那两条**：保留，并在 CSS 注释里写明是对设计稿的增补与原因（次行可能写上游派生的原因句，48px 定高内换行会顶出条外）。删的代价比留的大：删掉后长原因句在真实侧栏里溢出的风险，比多两条 `overflow`/`nowrap` 的偏离更重。
2. **措辞**：`instance-strip-card.module.css` 文件头原写「无需新增 token」一带而过，现改为分三类的「与设计稿的差异」小节（浅色对齐 / 深色语义映射两条 / 增补三条）；`impl-7.1.md` 的「**偏离：无。**」就地改写为同一份三类清单（不留两套说法）。文件头第一版曾把设计稿字面量 `#D4D4D8` / `rgba(24,24,27,.07)` 写进注释，`tokens.spec.ts` 的字面量扫描与 `check:repo` 各红一次，已改成纯文字描述（「设计稿的无数据档灰字面量」「黑调浅影字面量」），现 CSS 内字面量色值命中 0。

## S-3（就地改）— 已修

先核实：额度条**不该**复用 `readoutText`——`readoutText(t)` 只有一个参数、返回单串文本，物理上无法承载窗口维度与金额通道；额度条的读数是 `stripReadoutOf` 自建的 `StripReadout`（`cells` / `amount` / `reason` 三选一）。故按票面「不要为了对齐注释硬把两条路径合并」，**没有**改代码结构，只把 `readout.ts` 的模块 doc 就地改成与事实一致：它是**设置卡「当前值」列这一个渲染面**的接入点、由 9.1 收口；实例级读数投影的真源是 `panels/instance-strip-card.tsx` 的 `StripQuotaReading` + `stripReadoutOf`；并写明 9.1 需要**同时**接两处（本函数 + 额度条的 `quotaOf` 接线），而不是「改一处就全通」。

## F-1（登记，不改代码）

设计稿 `tokens.css:49-52` 的注释「`SIDEBAR_MIN 264 − 左右各 8 内边距 → 内容 250`」算术不符：264 − 16 = 248，而 `--card-w` 写 250（250 + 16 = 266 > 264）。本票按设计稿的**显式变量** `--card-w: 250px` 落地（token 载体 `--dcp-card-w: 250px`，R3 断言该值），未按注释里的 248 反推。**待 7.2 实测**：挂进真实侧栏（`--dcp-rail-w: 264px`）时是否横向溢出 2px；若溢出，修的是设计台 token 与 token 载体（两处同改），不改本组件。

## 如实的偏离清单（三类分开）

**A. 浅色逐项对齐项**（设计稿字面量 → token，浅色取值逐项同值，无视觉差异）

| 设计稿取值 | 落点 | 浅色值 |
|---|---|---|
| `--text:#18181B` / `--muted:#6B6B73` / `--ok:#18181B` / `--warn:#B45309` / `--danger:#DC2626` / `--idle:#D4D4D8` | `--dcp-*` 同名语义变量 | 同值（大小写归一） |
| `.quota-read .sep` 的 `#D4D4D8` | `var(--dcp-idle)` | 同值 |
| `.pager i` 的 `#D4D4D8` | `var(--dcp-idle)` | 同值 |
| `--card-w:250` / `--card-h:48` / `--radius:10` / `--fs-12:12` / 间距 8 / 2 / 6 / padding `0 9px 0 10px` | 同值 token 与同值声明 | 同值 |
| `.quota` 两行网格 `1fr auto` × `auto auto`、`align-content:center`、`transition` 曲线、`:focus-visible` 描边、`.is-static` / `.is-static:hover` 复位、`.ring` 六条、`.pager` `right:9/bottom:8`、`.dot` 6×6、`b{font-weight:400}`、`b.hot/.out` 只改字色 | 逐条对齐（类名改 CSS Module 形态） | 同值 |

**B. 深色语义映射项**（`design.md`「与深色主题的关系」授权；与设计稿字面量**不同**，如实列出两处）

1. hover 描边：设计稿 `border-color:#D4D4D8` 是不随主题的字面量；实现落 `var(--dcp-idle)`，深色块里该变量是深灰 → **深色下描边变深灰，不是浅灰**。
2. hover 阴影：设计稿 `box-shadow:0 2px 6px rgba(24,24,27,.07)` 是固定的黑调浅影；实现落 `color-mix(in srgb, var(--dcp-text) 7%, transparent)`，深色下 `--dcp-text` 转浅 → **深色下成白 7% 的浅影，不是黑 7%**。

（其余 token 的深浅映射按 design.md 授权执行，`accent`/`warn`/`danger` 深浅同值，与设计稿深色块逐项一致。）

**C. 增补项**（设计稿没有、实现补的，共三条）

1. `.quotaRead` 多写 `overflow: hidden` + `white-space: nowrap`（评审已指出的两处；理由见 S-2）。
2. `.quota` 多写 `box-sizing: border-box`——设计稿靠全局 `*{box-sizing:border-box}`（`tokens.css:79`），CSS Module 无全局 reset，须自持；模块间同源做法在本包既有样式表里一致。
3. `.quota` 多写 `font-size: var(--dcp-fs-12)`——设计稿把字号分别写在 `.quota-name` / `.quota-when` / `.quota-read` 三处，实现改为容器声明 + 三处各自保留；**取值同为 12px，渲染结果无差异**，属声明落点差异。

## 改动用例

新增 helper `expectClickableTintOnlyOn` + 常量 `WINDOW_ORDER` / `TINT_CLASS`（`spec.tsx:145-205`）；D2 / D3 / S1 各增一段可点态复断；E1 的规则选择器改 `.quota.quotaEmpty`；文件头补「判据边界含同特异性后置重复块」与「可点态是唯一生产分支」。用例总数不变（仍 29 例，全包 1329 例）。

## 变异实验（7 条，语法全部有效，无 PARSE_ERROR 冒充红）

| # | 文件:行 | 原片段 → 改后片段 | 红掉用例 | 失败数 |
|---|---|---|---|---|
| V1 | `tsx:378` | `const quotaClass = clickable ? css.quota : \`${css.quota} ${css.quotaStatic}\`` → clickable 分支内 danger 时追加 `css.out`（静态分支不动） | D3 | 1 |
| V2 | `tsx:378` | 同上，clickable 分支内 warn 时追加 `css.hot` | D2 | 1 |
| V3 | `tsx:265` | `<span data-window={cell.dimension}>` → 该 span 在 `tone === 'hot'` 时挂 `css.hot` | D2 | 1 |
| V4 | `tsx:378` | clickable 分支内 idle（无数据/失败）时追加 `css.out` | S1 | 1 |
| V5 | `css:199` | `.quota.quotaEmpty {` → `.quotaEmpty {` | E1（`Error: 缺少规则`，属 `cssRuleOf` 防恒真的预期抛错） | 1 |
| V6 | `css` 空态段 | 整段前置到 `.quota` 之前（顺序无关性的正向验证，期望**全绿**） | 无 | 0/1329 |
| V7 | `tsx:378` | clickable 分支容器类名改为 `\`${css.quota} ${css.quotaStatic}\``（多挂一个非档位类） | D2、D3、S1、N1 | 4 |

V1 / V2 / V3 / V4 / V7 的失败原因均核对为 `AssertionError`（V5 为 `cssRuleOf` 的预期 `Error`，与评审 R9 同类，属防护性抛错而非恒真）。

## 还原证明

- 备份：`cp` → `/tmp/mut-7-1b/{tsx.bak,css.bak,spec.bak}`；每条变异后 `cp` 覆盖还原 + `cmp` 逐字节，7 条全部通过（`CMP_OK` / `CSS_CMP_OK` / `TSX_CMP_OK`）。
- 最终 md5：`instance-strip-card.tsx` = `19dc239fdd9ccae012fa0bb5ce1332c2`（**与整改前的评审基线同值**，即该文件未被改动）；`.module.css` = `4129d2e3fb9f661bdb942b479ea13290`；`spec.tsx` = `fe4643dc05f86d90e1156497ce9209f1`。
- 未使用 `git checkout --` / `git restore` / `git stash`；`git status --porcelain -uall` 见 `.log` 末节（1 条修改 + 5 条未跟踪，`.log` 未被 `git add`）。
- 门禁（最终态三跑，全包、无过滤）：`typecheck RC=0`、`test RC=0`（49 文件 **1329 例**）、`build RC=0`、`lint RC=0`、`fmt:check RC=0`、`check:repo RC=0`。

## 未做与待决

- **`document.hidden` 轮播暂停**：按已裁决不在 7.1 补，由 7.2 接管挂载点时承接。
- **绝对金额恒正文色**：按已裁决是对的口径，未改。
- **F-2 / F-3 / F-4**：F-3（判据边界声明补「含同特异性后置重复块」）本轮已就地改入 `spec.tsx` 文件头与 `impl-7.1.md`；F-2（高度恒定属间接证据）判足够、未加浏览器实测；F-4（点列 `aria-hidden`，需求 5.3 的「位置与总条数」对辅助技术不可见）**未做**——补 `aria-label` 会新增一条 i18n 文案（`第 n / 共 m`），超出「新增键 0 个」的票面口径，建议由控制器裁决归 7.2 或另立票。
