---
- STATUS: CHANGES_REQUESTED
- VERDICT: CHANGES_REQUESTED
- TASK: 7.1 单行额度条
- RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0（还原后二跑同值）
- EVIDENCE: task-back/review-7.1.log
---

# 评审 7.1 单行额度条

评审对象：`git status --porcelain -uall` 实显 4 条未跟踪、零改动——
`src/client/components/panels/instance-strip-card.tsx`(424)、`instance-strip-card.module.css`(199)、
`tests/client/components/panels/instance-strip-card.spec.tsx`(652/29 例)、`task-back/impl-7.1.md`。
原始证据（变异、cmp、门禁、CSS Module 导出实测）全文在 `task-back/review-7.1.log`。

## 一、设计稿逐项对齐核对表

真源：`design/cost-panel-sidebar/tokens.css`、`app.css:1-76`、`sidebar.html:76-84`、`states.html:22-28,44-142`。

| 项 | 设计稿取值 | 实现落点 | 偏离 |
|---|---|---|---|
| 宽 | `--card-w` 250（tokens.css:51） | `.quota{width:var(--dcp-card-w)}`；载体 250px | 无 |
| 高 | `--card-h` 48 | `height:var(--dcp-card-h)`；载体 48px；无行内 style | 无 |
| 圆角 / 字号 | `--radius` 10 / 统一 `--fs-12` | 容器各 1 条声明；子元素重复 12px | 无 |
| 两行网格 | `1fr auto` × `auto auto`、`column-gap:8`、`row-gap:2`、`padding:0 9px 0 10px`、`align-content:center` | css:19-24 六条逐字 | 无 |
| 次行跨列 | `grid-column:1 / -1` | css:113 | 无 |
| 状态点 | 6×6 / pill / `--ok` | css:79-85 | 无 |
| 四档 | `.dot.warn/.danger/.idle` | `.dot.dotWarn/.dotDanger/.dotIdle`（复合，同特异性） | 无 |
| 实例名 | 600 / `-0.01em` / 三件套省略 / gap 6 | css:59-76 五条齐 | 无 |
| 刷新时间 | mono + tabular-nums + muted + 12px + `align-self:center` | css:102-109 齐 | 无 |
| 次行读数 | flex / `gap:9px` / mono / tabular-nums / muted / 12px | css:112-124 齐 | **加项**：多写 `overflow:hidden;white-space:nowrap`（设计稿无此二声明） |
| 数值默认色 | `b{font-weight:400;color:var(--text)}` | css:127-130 | 无 |
| 分隔点 | 2×2 pill `#D4D4D8` | css:142-149，落 `var(--dcp-idle)`（=#d4d4d8） | 无 |
| `.hot` / `.out` | 只染 `b`，`--warn` / `--danger` | css:133-139 复合选择器 | 无 |
| 左缘竖条 | `left:0;top:12;bottom:12;width:2` / pill / text / opacity .9 | css:152-161 六条；仅 `count>1` 渲染 | 无（设计稿 `.ring.is-hidden` 改条件渲染，等价） |
| 点列 | `right:9;bottom:8` / 点 3×3 / `#D4D4D8` / 当前 `--text` | css:164-181，落 `--dcp-idle` | 无 |
| 静态态 | `.is-static{cursor:default}` + hover 复位 | css:49-56 | 无 |
| 空态 | flex/center/gap 7/虚线/`#D4D4D8`/无阴影/透明/muted/12px + `.link` accent | css:184-199 逐条 | 无 |
| hover | `border-color:#D4D4D8`；`box-shadow:0 2px 6px rgba(24,24,27,.07)` | 前者落 `--dcp-idle`（深色变 #3f3f46，设计稿字面量不随主题）；后者 `color-mix(var(--dcp-text) 7%)`（深色成白 7%，设计稿是黑 7%） | **深色偏离**：浅色同值、深色非同值 |

结论：**实现者「偏离：无」的表述不成立**——见 §六 S-2。浅色形态逐项对齐；深色两处 hover 取值与设计稿字面量不同（虽有 design.md「深色按 token 语义映射」的授权）。

## 二、核心风险逐条判定

1. **着色判据（类名 + 规则源文本 + token 取值）**——可区分「类挂错 / 规则被删 / 引错 token」：R8（hot→danger）红 D2、R9（删 `.dot.dotWarn` 规则）红 D6 各自实证。边界写进了 `spec.tsx:8-19` 与 `impl-7.1.md:80`，但声明不足：它说抓不到「更高特异性覆盖」，实测**同特异性后置重复块也抓不到**（R10：文件末尾追加 `.dot{background:var(--dcp-danger)}` → 1329 全绿）。见 F-3。
2. **「低阈值只染对应数值」反向自证**——用例存在（D2 逐格断 `className` + 两条容器否定式 + `.quota` 规则不含 warn/danger），但**判别力只覆盖静态态**：D2/D3 走 `renderStrip` 默认、未传 `onOpenDetail`，容器类名是 `quota quotaStatic`。控制器点名的变异「让容器也挂 danger 类」若加在 clickable 分支（生产路径），**RC=0 全绿**（R1）；只有两分支都染才红（R2）。整格（窗口 span）染色同样全绿（R12）。→ **Blocker-1**。
3. **取不到数不写 0 / 不给危险色**——D4+S1+S4+S5 四例真构造失败态，断「不是 `0`、不含 `0%`、无 `hot`/`out` 落点、时间位破折号」；R7（失败态保留旧值）红 S1、S5，判别力成立。
4. **高度恒定**——判据是「唯一根节点 + 唯一实例名 + 源文本 `height:var(--dcp-card-h)` + token 48px + 无行内 style」，属间接证据（jsdom 无布局）；实现者已在 spec 头声明边界。R13（5 实例全渲染但 hidden）红 H2/R1/C3，证明「只渲染一个」是真守住的。判**足够**（F-2）。
5. **一条只渲染一个实例 / 竖条与点列**——`const instance = instances[active]`，非「渲染后隐藏」（R13 实证）；C1 断单实例无 ring/pager（R6 红），C2 断 3 点且当前第 1 个，C3 断推进后换位换内容（R5 红）。
6. **props 契约**——编译期闭集 `_NoWriteCallback` 真的有效：R11 加 `onRename?` → `typecheck` TS2344。运行期无 input/textarea/contenteditable。`import` 面无 store、无 fetch（只 `view.ts` 纯函数与 `shared/types.ts`），未偷耦数据层。
7. **复用**——`formatClock` / `formatPercent` / `CAROUSEL_MS` / `PROVIDER_LABELS` / `KEY.cardWindow*` 真复用；i18n 新增键 **0** 属实（`i18n/index.ts` 不在改动面，10 个用到的键全已存在）。`settings/readout.ts` 的 `readoutText` **未复用**（见 S-3）。
8. **字面色值**——新 css/tsx 中 `#[0-9a-f]{3,8}` 与 `rgba?(` 命中 0；`#D4D4D8` 落成 `--dcp-idle`；`color-mix(in srgb,var(--dcp-text) 7%,transparent)` 与本包既有 `add-provider-dialog.module.css:26` 同写法，合规。

## 三、两件待裁决事

**① 轮播 `document.hidden` 暂停未做**——判**不属 7.1 缺失，但 7.2 必须显式承接**。依据：需求 5.3 只要求「多实例轮播并标出位置」，无可见性条款；该纪律来自既有 `balance-footer-card.tsx:95-109`（`useDocumentHidden` 为文件内私有函数，未导出）。7.2 要替换该卡内容时，若不同时搬这个 hook，就是**既有行为回归**（隐藏标签页仍每 5s 切一次）。建议 7.2 票面写明「复用/搬迁 `useDocumentHidden`，并补一条 `visibilitychange` 用例」，7.1 不必补（本组件 `carouselMs=0` 已有退路）。

**② 绝对金额恒正文色**——判**合理口径，不构成偏离**。依据：design.md:252-257 的额度条要点只给「四档状态点」与「低于阈值只染对应数值」，未给金额阈值；`states.html:59-66` 的绝对余额屏 `¥82.40` 本身不带 `hot`/`out`；需求 5.x 的着色条款均以「窗口剩余额度」为对象。金额比百分比下限无语义，恒正文色是唯一不自造口径的选法。建议在 9.1/adapter 面另立金额阈值时再议。

## 四、变异实验（13 条；语法全部有效，无 PARSE_ERROR 冒充红）

| # | 文件:行 | 原片段 → 改后 | 红掉用例 | 失败数 |
|---|---|---|---|---|
| R1 | tsx:378-379 | `clickable ? css.quota : …` → clickable 且 danger 时追加 `css.out` | **无（全绿）** | 0/1329 |
| R2 | tsx:378-379 | 同处改两分支都追加 `css.out` | D3 | 1 |
| R3 | css:17 | `height: var(--dcp-card-h)` → `auto` | H2、R3 | 2 |
| R4 | tsx:190-192 | `toneOfWindow` 两处一律 `'normal'` | D2、D3、D7 | 3 |
| R5 | tsx:397 + 417 | dot 类恒 `css.dot`；`data-pager-on` 恒 `position===0` | D2、D3、D4、C3 | 4 |
| R6 | tsx:394 | 去 `{count > 1 && …}` 守卫 | C1 | 1 |
| R7 | tsx:251 | `cellOf(window,false)` → `true` | S1、S5 | 2 |
| R8 | css:133 | `.quotaValue.hot` 的 token → `--dcp-danger` | D2 | 1 |
| R9 | css:89 | `.dot.dotWarn` 改名 `.dot.dotWarnDeleted` | D6（`Error: 缺少规则`，非 AssertionError，属 cssRuleOf 防恒真的预期抛错） | 1 |
| R10 | css 末尾 | 追加重复 `.dot{background:var(--dcp-danger)}` | **无（全绿）** | 0/1329 |
| R11 | tsx:325 | 新增 `onRename?:` | typecheck `TS2344: Type 'false' does not satisfy 'true'` | — |
| R12 | tsx:262 + css:131 | 窗口 span（含短名）挂 `hot` + 新增 `.hot` 规则 | **无（全绿）** | 0/1329 |
| R13 | tsx:373/395 | 5 个实例全渲染、其余 `hidden` | H2、R1、C3 | 3 |

**与实现者自述的核对（复现 6 条）**：M1→R3（H2、R3 / 2）一致；M2→R4（D2、D3、D7 / 3）一致；M3→R7（S1、S5 / 2）一致；M4→R6（C1 / 1）一致；M6→R5（D2、D3、D4、C3 / 4）一致；**M7→R1 不一致**：按「danger 时给容器追加 `css.out`」的字面写法只在 clickable 分支加则 **0 红**，与声称「红 D3 / 1」矛盾——它必须写成两分支都染（R2）才红，但这已不是「生产路径染色」的实质变异。即 M7 的声称无法按字面复现，且其字面形态恰好暴露 Blocker-1 的判别力缺口。

## 五、还原证明与门禁

- 备份：`cp` → `/tmp/mut-7-1/{tsx.bak,css.bak}`；每条变异后 `cp` 覆盖还原 + `cmp` 逐字节相同。13 条全部 `cmp` 通过。
- 最终 md5：`instance-strip-card.tsx` = `19dc239fdd9ccae012fa0bb5ce1332c2`；`.module.css` = `eb1cfb8fbf6349dbcc47ef5ebaf324a7`（= 备份同值）；`cmp` 与备份、与评审开始时的 pristine 副本均相同。
- 未使用 `git checkout --` / `git restore` / `git stash`；评审结束 `git status --porcelain -uall` 仍是评审开始时的 4 条未跟踪（本回执与 `.log` 除外）。
- 门禁（改前首跑 / 还原后二跑，全包、无过滤）：
  `typecheck RC=0`、`test RC=0`（49 文件 **1329 例**）、`build RC=0`、`lint RC=0`、`fmt:check RC=0`、`check:repo RC=0`。

## 六、机械检查

`as never` 0；`src/client/` 无新增二级目录、无非 module CSS、无 `styles/`；新 tsx 非注释文本零中文（28 条命中全在注释/文档串）；`TBD/TODO/FIXME/HACK/XXX` 0；无凭据字段进日志/错误响应（本模块无日志、无网络）；`R-2-CM-PKG-3` 落点 `panels/` 合规；`R-1-HS-CFG-6` 不涉（本模块只渲染，`credentialRef` 不进 DOM 属性）。

## 七、发现

**Blocker-1（须整改）｜`低阈值/耗尽不整条染色`在唯一生产分支无机械证据**
定位：`instance-strip-card.spec.tsx:342-397`（D2/D3）+ `:109-123`（`renderStrip` 默认不传 `onOpenDetail`）。
事实：D2/D3 渲染的是静态态，容器类名 `quota quotaStatic`，`expect(stripOf().className).not.toContain(css.out)` 在该分支恒真。7.2 挂载后必然传 `onOpenDetail`（需求 5.5 点击打开详情），此时容器类名是 `quota`，走的是 `clickable` 分支——该分支从无任何「不整条染色」断言。
证据：R1（仅 clickable 分支染 danger）→ **1329 全绿**；R12（整格含窗口短名染色）→ **全绿**；R2（两分支都染）才红。
修法：D2/D3 各补一次 `onOpenDetail: vi.fn()` 的渲染并重断容器不含 `hot`/`out`（或把 D2/D3 参数化成「静态 / 可点」两态、共用同一批断言），使两分支都有反向自证；同时把失败态 S1 的「无 hot/out 落点」也在可点态跑一遍。改完 `impl-7.1.md` 的 M7 行按实际改法重写（点名是哪个分支）。

**S-1｜空态对容器的覆盖依赖书写顺序**
定位：`instance-strip-card.module.css:184-199`（`.quotaEmpty`）与 `:13-36`（`.quota`）。
事实：两者都是单类同特异性，`display:flex` / `border-style:dashed` / `box-shadow:none` / `background:transparent` 全靠 `.quotaEmpty` 写在 120 行之后才生效；测试只 `cssRuleOf('.quotaEmpty')` 查源文本，无任何级联顺序守卫。一旦重排或把空态段前置，空态静默退化为「网格 + 实线边 + 有阴影」，全绿。
修法：改成 `.quota.quotaEmpty { … }` 复合选择器（与本文件四档/数值着色同一口径，也与设计稿 `.quota.is-empty` 同特异性形态一致）。

**S-2｜「偏离：无」不属实（两处加项 / 深色非同一取值）**
定位：`impl-7.1.md:67` 的「**偏离：无。**」。
事实：(a) `.quotaRead` 多写 `overflow:hidden;white-space:nowrap`，设计稿 `app.css:47-53` 无此二声明（属落实「不换行」意图，但是加项）；(b) 设计稿 hover 的 `border-color:#D4D4D8` 与 `box-shadow:rgba(24,24,27,.07)` 是**不随主题变化的字面量**，落到 `--dcp-idle` 与 `color-mix(--dcp-text 7%)` 后，深色下分别变成 `#3f3f46` 与「白 7%」，与设计稿深色观感不同（design.md:263-265 授权按 token 语义映射，故不判缺陷，但「无偏离」的措辞不能再写）。
修法：回执改为「浅色逐项对齐；深色 hover 两处按 token 语义映射（白 7% 浅影 / 灰描边），与设计稿字面量不同，已在 comment 标注」，并在 `:root` 段注释里同步这句——按「就地改写」原则，不留两套说法。

**S-3｜`readout.ts` 的「唯一接入点」表述已与实现脱节**
定位：`src/client/components/settings/readout.ts:1-23`（「实例级读数的唯一接入点」＋「9.1 / 7.1 收口」），本模块自建 `StripQuotaReading` 且直接 `t(KEY.panelUnavailable)`。
事实：7.1 已造出第二套实例级读数投影；`readoutText` 无参数可承载窗口/金额，物理上无法被额度条复用——合理，但该 doc 仍写「9.1 / 7.1 收口」，会让 9.1 误以为只需改一处。
修法：就地改写该 doc 为「设置卡『当前值』列的单点；实例级读数投影的真源是 `panels/instance-strip-card.tsx` 的 `StripQuotaReading`」，并把该真源写进 9.1 的票面。

**F-1｜设计稿自身算术不符，7.2 须实测**
`tokens.css:49-52` 注释「`SIDEBAR_MIN 264 − 左右各 8 内边距 → 内容 250`」，但 264−16=248；`--card-w` 250 + 16 = 266 > 264。实现照抄 250 是正确的（设计稿是唯一形态来源），但 7.2 挂进真实侧栏时须实测是否会溢出 2px，并在设计台回补时一并核对。

**F-2｜高度恒定属间接证据，判足够**
jsdom 无布局，H1/H2 只能断「唯一根节点 + 唯一实例名 + 常量 var + 48px + 无行内 style」。边界已在 `spec.tsx:16-19` 与 `impl-7.1.md:80` 明写，且 R13 证明「多渲染再隐藏」会被抓。不额外要求浏览器实测。

**F-3｜着色判据的边界声明不完整**
`spec.tsx:13-15` 只声明抓不到「更高特异性规则在别处覆盖」。实测**同特异性后置重复块同样抓不到**（R10 全绿）。建议把该句改为「抓不到任何在别处覆盖的规则（含同特异性后置重复块）」，判据不变。

**F-4｜点列 `aria-hidden` 使「当前位置与总条数」对辅助技术不可见**
需求 5.3 要求「标出当前位置与总条数」，实现与设计稿都用 `aria-hidden` 的纯视觉点列（`states.html:126`）。视觉面达标；若需可访问，给根 button 补 `aria-label`（含「第 n / 共 m」）即可，不属本票阻塞项。

## 八、结论

功能面、边界、规范、复用、字面色值、门禁均通过；高度恒定与「只渲染一个实例」有真判别力。**不通过的唯一实质原因**是 Blocker-1：需求 5.2/5.3「低阈值只染对应数值，不整条染色」在唯一生产可达分支（可点态）没有任何反向自证，控制器点名的变异在该分支上全绿。整改量很小（两条用例补一次可点态渲染 + 回执 M7 行改写），S-1/S-2/S-3 建议同批就地改掉，F-1~F-4 可作为意见带走。
