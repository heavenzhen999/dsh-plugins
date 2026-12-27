---
STATUS: DONE
VERDICT: REJECTED
TASK: 2.3 成本面板实例弹窗改宿主弹窗
RC: 0
EVIDENCE: task-back/review-2.3.md（本文件）；读数全部写入正文（本轮未落 .log：`logs/` 被 `.git/info/exclude` 排除，`logs/impl-2.3-*.log` 实际不存在，见承接 R5）
---

## 1. 机械读数

| 项 | 命令 / 判据 | 读数 | 判定 |
| --- | --- | --- | --- |
| 单包测试（开工） | `pnpm -C packages/dsh-cost-panel test` | RC=0，78 files / 1991 tests 全绿 | PASS |
| 单包测试（变异复原后） | 同上 | RC=0，78 files / 1991 tests 全绿（与开工同数） | PASS |
| 单包测试（收尾） | 同上 | RC=0，78 files / 1991 tests 全绿 | PASS |
| 类型检查 | `pnpm -C packages/dsh-cost-panel typecheck` | RC=0 | PASS |
| lint | `pnpm exec oxlint --config .oxlintrc.json --deny-warnings packages/dsh-cost-panel` | RC=0，0 warnings / 0 errors，159 files | PASS |
| 格式 | `pnpm exec oxfmt --check packages/dsh-cost-panel` | RC=0，170 files | PASS |
| `.only` / `.skip` / `it.todo` | 全包 `src` + `tests` 逐项计数 | `.only(`=0、`.skip(`=0、`it.todo`=0 | CLEAN |
| 占位标记 | 同上 | `TBD`=0、`TODO`=0、`FIXME`=0、`HACK`=0、`XXX`=0、`MUTANT`=0 | CLEAN |
| 密钥形态 | 本票改动文件的 `sk-` / `ghp_` / `AKIA` / `PRIVATE KEY` / `password` | 0 处（包内 `sk-1234567890abcdef` 三处落在本票未触碰的 `tests/behaviors/credentials*.spec.ts` 既有夹具） | CLEAN |
| 边界 | `git status` + `git diff` 归属 | 只动 `packages/dsh-cost-panel/**` 与本回执 | WITHIN |
| RED 阶段 | 实现者自报 7 files / 65 tests | 声明在正文 §2；`logs/impl-2.3-red.log` 不存在，无法复核 | 间接成立（见 §3 变异 A/B/D） |

## 2. 判据 → 实现位 → 用例

宿主侧事实先自行核实（不采信回执）：读的是安装态 `@deepseek-ai/dsh-client-ui-primitives@0.1.7-rc.2` 的 `lib/index.js` 与 `lib/types/*.d.ts`。

| 判据 | 实现位 | 用例 | 复核结论 |
| --- | --- | --- | --- |
| 新增实例弹窗是宿主 `Modal`，门户到 frame 根（10.2） | `settings/add-provider-dialog.tsx:135-157`：非 headless，`title` / `closeLabel` / `onClose` / `footer` 全交宿主；自绘 `.sheet`/`.head`/`.foot` 已删 | `add-provider-dialog.spec.tsx` M1、M2；`settings.spec.tsx` A5 | 成立。真机 `Modal` 渲染 `createPortal(..., document.body)`，卡片 `role="dialog"` + `aria-modal` + `aria-label={title}` + `clsx(css.dialog, className)` |
| 实例详情是宿主 `Modal`，`headless` + `className` 保留 sheet 版式（10.2） | `panels/instance-dialog.tsx:282-290`：`<Modal open headless title className={css.sheet} onClose>`；头/列表/脚三段留在 children | `instance-dialog.spec.tsx` M1、M2、D0 | 成立。headless 契约与真机一致：children 直接进卡片，遮罩 / 卡片 / `Esc` / `aria-label` 保留，`closeLabel` 为 `never` |
| 两处都不落在配置条目子树内 | 两处都只靠宿主 portal，包内无自绘层 | `instance-dialog.spec.tsx` M2；`add-provider-dialog.spec.tsx` M2；`settings.spec.tsx` A5；`sidebar-strip-panel.spec.tsx` D4 | 成立，且是**祖先关系**断言（`entry.querySelector('[role=dialog]')===null`、`entry.contains(dialog)===false`、`closest('[data-plugin-config]')===null`），不是「有 dialog role」 |
| `Esc` 各关闭一次 | 包内 `src` 已无任何 document 键盘监听（`grep 'addEventListener'` 零命中）；宿主 `useModalLayer` 在 document 上监听、只栈顶响应、`preventDefault`、`repeat` 不重复关 | `instance-dialog.spec.tsx` M3；`add-provider-dialog.spec.tsx` M3；`settings.spec.tsx` A6；`sidebar-strip-panel.spec.tsx` D2 | 成立。M3 是 `toHaveBeenCalledTimes(1)`，不是「关闭了」；本地监听回归即红（变异 B） |
| 遮罩点击各关闭一次 | 宿主 `.mask` 自带 `onClick={onClose}`；包内不自绘遮罩、不比 `event.target === currentTarget` | M4（两文件）+ A6 + D3 | 成立。M4 另断言「点卡片内部不关」，排除靠冒泡波及遮罩的伪实现 |
| 实例卡状态点与同屏徽章同档（10.6） | `behaviors/status-tier.ts`：`TIER_OF_READOUT` / `TAG_TONE_OF_TIER` / `DOT_STATE_OF_TIER` 三张穷尽 `Record`；`config-provider-card.tsx:268-273,316,322` 首行由**同一个** `statusTier` 派生 | `config-provider-card.spec.tsx` C4c（四档逐条，`data-state`=done/warning/error/idle、`data-tone`=success/warning/danger/neutral）；`instance-dialog.spec.tsx` M5（同四档） | 映射本身成立且被判据守住（变异 C/D 各红）。**但观察面本身不成立**：见 §5 阻断 R1 |
| 样式收口（只留布局类与 token 载体） | `instance-dialog.module.css` 删 `.overlay`/`.kind`/`.badgeBroken`/`.btn` 全套，留 `.kindSlot`/`.footButton`；`add-provider-dialog.module.css` 删壳全套，留体部布局与字色 | D0「自绘控件皮肤退场」、D4 | 方向成立。`.sheet` 仍整块声明卡片皮（底色/描边/圆角/阴影），见 §6 承接 R6 |

## 3. 变异自证（全部由本评审自做，`cp → 改 → 跑 → cp 回`，复原后 `md5` 逐字相同）

| # | 变异 | 读数 | 结论 |
| --- | --- | --- | --- |
| A | `instance-dialog.tsx` 的 `<Modal>` 换回包内自绘 `<div role="dialog" aria-modal="true">`（其余不动） | RC=1，**2 files / 8 tests 红**：instance M2/M3/M4、D5×2；sidebar-strip-panel D2/D3/D4 | 「宿主弹窗承载」不是空断言。**同时暴露一处判别力缺口**：M1 在该变异下仍绿——它直接渲染组件，RTL 容器本身是 body 的子节点，`dialog.parentElement?.parentElement === document.body` 对自绘实现同样成立。真正守住 portal 的是 M2 / A5 的祖先关系断言。M1 的「不是自绘」结论由 `[data-instance-dialog]` 归零单独支撑，属弱判据（承接 R7） |
| B | 把本地 `document` `Esc` 监听重新加回 `instance-dialog.tsx`（模拟「没删干净」） | RC=1，**1 file / 2 tests 红**：M3（`Esc 关闭一次`）、D5「Esc 同样只关闭」 | 「恰关闭一次」是真判据：本地监听回归即红，不会出现「一次按键关两次还绿」 |
| C | `DOT_STATE_OF_TIER.yellow`：`warning` → `idle`（改错一档的状态点） | RC=1，**2 files / 3 tests 红**：C4c、M5（低于阈值）、D0「着色不再自造」 | 四档逐档断言确实生效，且设置卡与详情两面都被守住 |
| D | `TAG_TONE_OF_TIER.green`：`success` → `neutral`（改错一档的徽章） | RC=1，**2 files / 2 tests 红**：C4c、M5（可用） | 徽章侧的档位也是被判据守住，不是恒真 |
| E | `tests/stubs/ui-primitives.ts` 的 `Tag` 替身去掉 `...rest`（改成与真机同形） | RC=1，**4 files / 15 tests 红**：instance-dialog 8（M5 四档全红）、config-provider-card 5（C4c、C1、C3、C18、C25、R5）、recovery-three-face 1（C1）、settings 1 | 见 §5 阻断 R1：本票「同档」与「额度类型」用例的**节点定位**依赖替身比真机宽松 |

复原核对：`md5 -q` 变异前后 `instance-dialog.tsx`=`89976225…`、`status-tier.ts`=`cc4354cd…`、`ui-primitives.ts`=`3ea56e1d…`，三者逐字相同；复原后全量复跑 78/1991 全绿。

## 4. 边界

- **包外零改动**：`src/` 与 `tests/` 的 `status-tier` 引用只在 `packages/dsh-cost-panel` 内；`dsh-plugin-shared` 无 `Modal` / `Tag` 档位相关新增；`dsh-open-design-mcp` 的 `Modal`/`Tag`/`StateDot` 改动属 2.7 与并行代理，与 2.3 的 `status-tier.ts` 无互相引用。
- **未动共享包与规则面**：`packages/dsh-plugin-shared/**`、`docs/**`、`scripts/**` 本票零写入（`git status` 里这三处的改动来自其他票／并行代理；按内容面核，未发现 2.3 的引用）。
- **`tasks.md` / `design.md`**：改动内容属 1.6/1.7（字段键化与草稿文本）与 2.1/2.2 的勾选，2.3 的复选框仍为 `- [ ]`，实现者未自行勾选。
- **本票新增文件合理**：`src/client/behaviors/status-tier.ts` 是横跨 `settings/` 与 `panels/` 的中立映射表，落 `behaviors/` 与本包既有纪律（`instance-kind.ts`、`instance-quota.ts`）一致。
- **`readoutTierOf` 落 `panels/instance-strip-card.tsx`**：不越界（`dotOfCells` 的重构逐分支等价：无值→`idle`、`out`→`danger`、`hot`→`warn`、否则 `ok`；`readoutTierOf` 与 `stripReadoutOf` 的四种落点逐一对齐）。但它让 `settings/` 新增一条对 `panels/` 的目录依赖，见承接 R8。
- **未提交**：本票无提交，符合任务纪律。

## 5. 必修项

### 阻断（本轮必须整改）

**R1（Important，Critical 级风险面前置）· 宿主 `Tag` 的 `data-*` 在真机被丢弃，而测试替身把它透传，导致本票唯一新增判据的观察面是替身专属**

- 事实：`@deepseek-ai/dsh-client-ui-primitives@0.1.7-rc.2` 的 `Tag` 签名是 `({ tone, className, children })`，编译产物同样只解构这三个键、无 `...rest`；同一版本的 `Button` 走 `...rest`、`StateDot` 只解构 `state/size/className/appearance`。
- 本票的写法把标识属性直接挂在宿主 `Tag` 上：`config-provider-card.tsx:309`（`data-head-part="broken"`）、`:322`（`data-head-part="kind"` + `data-instance-kind`）、`instance-dialog.tsx:239`（`data-dialog-kind-pill`）。这三处属性在**真机渲染结果里不存在**。
- 用例按这些属性取节点：`config-provider-card.spec.tsx:116-118`（C4c 的 `headBadgeToneOf`）、`:218`（C3）、`:200`（C1 元素顺序）、`recovery-three-face.spec.tsx:434/454/487/573`、`instance-dialog.spec.tsx:129-131`（M5 的 `badgeToneOf`）。
- 替身替这些属性站了台：`tests/stubs/ui-primitives.ts:517` 的 `Tag` 带 `...rest`，注释还写着「其余 `data-*` 原样透传」——这句与真机不符。同包的 `StateDot` 替身不透传，且实现侧把状态点包在 `<span data-dialog-dot>` / `<span data-head-part="dot">` 里，说明「用包内节点承载断言钩子」本来是本票已采用的写法，只有徽章这一半走偏。
- 机械证据：把替身改回真机形态（去掉 `...rest`）→ 15 tests 红 / 4 files，含 M5 四档全部与 C4c（§3 变异 E）。也就是说这批用例只在替身比真机宽松时绿。
- 后果：生产代码的档位取值是对的（`tone` 确实按档传），但「实例卡/详情里状态点与徽章同档」这条 10.6 判据的**节点定位**在真机不成立；同批 8 条既有用例（C1/C3/C18/C25/R5/recovery C1/settings）也随之从「真机可观察」退化为「替身专属」。本票之前 `broken` 徽标与额度类型胶囊都是包内 `span`，属性是真渲染的——退化由本票引入。
- REMEDIATION：
  1. `config-provider-card.tsx`：把两枚 `Tag` 各包进包内节点承载钩子，与状态点同形——`<span data-head-part="broken"><Tag tone="danger">…</Tag></span>`、`<span data-head-part="kind" data-instance-kind={instance.kind}><Tag tone={TAG_TONE_OF_TIER[statusTier]}>…</Tag></span>`（布局类 `margin-left:auto` 等保持在承载节点上，视觉不变）。
  2. `instance-dialog.tsx:239`：同法包一层承载 `data-dialog-kind-pill` 与 `css.kindSlot`，`Tag` 只留 `tone` 与 children。
  3. `tests/stubs/ui-primitives.ts`：`Tag` 替身去掉 `...rest` 与「原样透传」注释，改注「真机签名只有 `tone` / `className` / `children`，其余属性不透传」；`TagPropsStub` 的 `data-*` 索引签名一并删除（否则类型面仍允许误用）。
  4. 复跑：预期 78 files / 1991 tests 全绿（用例数不变，定位方式变）；并把「宿主 `Tag` 不透传属性」补成一条断言（例如渲染后断言 `Tag` 节点上没有 `data-head-part`，或直接以「删除 `package span` 承载即红」自证一次）。
  5. 同类审视：`dsh-open-design-mcp/tests/stubs/ui-primitives.ts:426` 的 `Tag` 替身是真机形态（无 `rest`），若 2.7 也往宿主 `Tag` 挂过 `data-*`，请在特性级校验时一并复核；本票不越界改它。

### 承接（不阻断本票，需登记或在后续票处理）

- **R2（Suggestion）· 详情弹窗没有可见关闭钮**：`headless` 下 `closeLabel` 为 `never`，头段只有标题，脚上两枚钮都不关窗。可用关闭路径实测存在且唯一来源是生产调用点 `sidebar-strip-panel.tsx:160` 恒传 `onClose`（`Esc` 与遮罩点击各关闭一次，M3/M4/D2/D3 已证），稿件 `detail.html` 也没有关闭钮——因此不判「无法关闭」。但 `ui-design.md` SC-14 把「关闭弹窗」写成主行动，主行动没有可见入口；且 `InstanceDialogProps.onClose` 是可选，日后漏传即得到一座只进不出的弹层。建议：给头段补一枚宿主 `Button`（ghost / 图标）承载 `onClose`，或把 `onClose` 收成必填并加一条「缺席即抛」的守卫；处置方式由设计裁定，登记进 4.5 差异清单。
- **R3（Suggestion）· `.sheet` 重造了卡片皮，与 2.2 的收口方向有张力**：`.sheet[role='dialog']` 覆盖宿主的 `gap` / `padding` / `width` 属**覆盖容器度量**——用属性复合选择器把特异性提到 0,2,0，不依赖加载顺序，这一半是稳健的、也是稿件 360 宽的正当落法。但 `.sheet` 本体（`background` / `border` / `border-radius` / `box-shadow`）与宿主 `.dialog` 同为 0,1,0，谁生效取决于两份样式表的注入顺序（真机 `Modal.module.css` 未用 `@layer`，无层级兜底）。判断：这些不是布局类，属「重造卡片皮」，与 2.2 确立的「只留布局类与 token 载体」不一致；退一步的后果只是卡片皮回到宿主取值（底色/圆角/阴影微差），不影响布局与信息结构，故不阻断。建议在 4.5 一并收口：`.sheet` 只留度量与排版，卡片皮交宿主 token；或在真机目视确认后把这条顺序依赖写成显式约定。
- **R4（Suggestion）· 新增实例弹窗的版式确有变化**：设计稿 `add-instance.html:12-13` 是 480 宽自绘壳，改成宿主 `Modal` 后是宿主 380 与宿主头/脚 chrome。这条已写在模块头注释里，但 `ui-design.md`「不覆盖」节写的是「本 spec 不改变它的版式，只改它的渲染归属」——字面与实际冲突（要求宿主弹窗即必然换壳）。建议在 4.5 差异清单登记「新增实例弹窗壳由稿件 480 自绘改为宿主弹窗」，避免后续按 ui-design 复核时被判返工。
- **R5（Suggestion）· 回执 EVIDENCE 指向不存在的文件**：`impl-2.3.md` §8 列 `logs/impl-2.3-red.log` / `-green.log` / `-typecheck.log` / `-lint.log`，实际 `logs/` 下无任何 `2.3` 文件（36 个 log 最新到 2.2）。关键读数确已写进正文（本轮实测与正文读数一致），故不判证据缺失；请把 EVIDENCE 段改为不引用不存在的路径，或补齐落盘。
- **R6（Suggestion）· M3 有一行重复断言**：`instance-dialog.spec.tsx:703` 与 `:705` 是同一句 `expect(onClose).toHaveBeenCalledTimes(1)`，第二行注释说它验「不再挂第二份监听」，但它与第一行等价、不提供额外判据。判别力实际来自变异 B（本地监听回归 → 2 红），可把该行改成对「`document` 上键监听只有宿主一份」的正面读数，或删掉。
- **R7（Suggestion）· M1 的 portal 断言判别力不足**：见 §3 变异 A，M1 在自绘实现下仍绿（直接渲染时 RTL 容器本身在 body 下）。建议把 M1 的 portal 断言改成与 M2 同形的祖先关系，或标注「portal 由 M2 判、M1 只判 className 透传与自绘标记退场」。
- **R8（Suggestion）· `readoutTierOf` 的落点制造了一条 settings → panels 依赖**：判据本身抽得对（纯函数、与 `dotOfCells` 共用 `tierOfTones` 单点优先级），但本包既有纪律是「横跨 settings 与 panels 的中立判据落 `behaviors/`」（`instance-kind.ts`、`instance-quota.ts` 均如此）。`readoutTierOf` 只依赖 `usableWindowsOf` / `toneOfWindow`，后者留在 `panels/` 才逼出这条依赖。建议 2.4 动 `toneOfWindow` 时把 `readoutTierOf` 一并迁 `behaviors/`，别让这条目录依赖固化。
- **R9（FYI）· 包内仍有第三处自绘弹窗**：`settings/route-panel.tsx:546` 仍是自绘 `<div role="dialog">`，`route-panel.module.css:252` 仍声明 `.overlay` 与 `z-index:40`。它既不在 2.3 的两处弹窗内，也没有任何后续任务承接（`tasks.md` 提及弹窗处只有 2.3 与 2.4）。本票不判违规，但需求 10.2「弹窗按宿主弹窗组件渲染」在包内只兑现了两处，建议登记。

## 6. 实现者 CONCERNS 的裁定

| # | 实现者自述 | 裁定 |
| --- | --- | --- |
| ① | 宿主 `Modal` 在 `headless` 下 `closeLabel` 为 `never`，详情弹窗没有 X 钮 | **不判严重**。可用关闭路径存在：`Esc`（M3）、遮罩点击（M4），生产唯一调用点 `sidebar-strip-panel.tsx:160` 恒传 `onClose`；稿件 `detail.html` 自身也没有关闭钮。属可用性缺口而非阻断项，处置见 R2 |
| ② | 「10.6 的『徽章』= 稿件额度类型胶囊，其 tone 随读数四档；另立状态徽章需新键与设计节点，待裁定」 | **不判偏离需求原意**。10.6 的判据是「同屏两枚渲染色载体不许打架」，其举例「徽章为绿而状态点为灰」预设徽章带档位色；`ui-design.md` SC-14 核对要点④ 也写「状态点与徽章同档」。本屏唯一徽章就是额度类型胶囊，故「让它随档着色」是满足字面要求的最小落法；「认定胶囊不是状态载体、10.6 在本屏无对象」是另一条可辩读法，但会把 SC-14④ 变成空判。代价是与稿件的中性胶囊不符（`detail.html:36-41` 的 `.item-kind` 是 `color:var(--muted)` + `1px var(--line)`），类型语义上被叠了状态色。判断：需求侧成立、稿件侧偏离，登记 4.5 差异清单交设计裁定；本票不新造 UI 是正确边界 |
| ③-a | 灰档同族不同 token（`state-idle-primary` vs `bg-module-platform` + `label-secondary`） | **合规，不是偏离**。`R-2-CL-CFG-20` 明确灰档取「中性字色或中性状态档（`--dsw-alias-label-secondary` / `--dsw-alias-state-idle-primary`）」，两枚宿主组件各自落在允许的两个灰值内；宿主 `Tag` 没有 idle 端点，不动宿主是正确选择。绿/黄/红三档在 `Tag.module.css` 与 `StateDot.module.css` 里同源（`state-success|warn|error-primary`），已逐条核对 |
| ③-b | `readoutTierOf` 暂落 `panels` 侧（避免扩大 2.4 改动面） | **不越界，但留了一条依赖**。重构逐分支等价、四档口径与 `stripReadoutOf` 一致，未改额度条可观察行为；代价是 `settings/` → `panels/` 的新目录依赖，见 R8 |
| ③-c | 顺带修掉 2.2 遗留 6 处 oxlint 报错 | **合理，不属掩盖**。6 处全在本包、且都在本票已触碰或同包文件，否则包级 lint 门禁红；其中「恢复被删的类型级契约用例」有实质价值（2.2 删掉 `describe('类型级契约')` 后两条编译期闭集断言静默失效，恢复后重新有断言）。回执逐条点名，属如实交代而非顺手扩面 |

## 7. 一句话结论

两处弹窗确实是宿主 `Modal`（自绘容器变异 8 红）、`Esc` 与遮罩各关闭一次（本地监听回归 2 红）、四档同档映射成立（两向变异各红），但「同档」与「额度类型」这批用例靠宿主 `Tag` 上的 `data-*` 定位节点，而真机 `Tag` 不透传属性、是本票新增的测试替身把它们透传了——把替身改回真机形态 15 条用例即红，故 10.6 的观察面在真机不成立，需按 R1 整改后再评。
