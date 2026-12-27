---
STATUS: DONE
VERDICT: APPROVED
TASK: 2.4 成本面板运行期界面收口
RC: 0
EVIDENCE: task-back/review-2.4.md（本文件）；读数全部写在正文（`logs/` 被 `.git/info/exclude` 排除，不落 `.log`）
---

> 目录：§1 机械读数（:9）｜§2 判据→实现位→用例（:22）｜§3 变异自证（:34）｜§4 边界（:47）｜
> §5 三条 CONCERNS 的判断（:53）｜§6 承接项与 FYI（:60）

## 1. 机械读数

| 项 | 命令 / 判据 | 读数 | 判定 |
| --- | --- | --- | --- |
| 单包测试（开工，未变异） | `pnpm -C packages/dsh-cost-panel test` | RC=0，80 files / 2008 tests 全绿 | PASS |
| 单包测试（七个变异全部复原后） | 同上 | RC=0，80 files / 2008 tests 全绿（与开工同数） | PASS |
| 类型检查 | `pnpm -C packages/dsh-cost-panel typecheck` | RC=0 | PASS |
| lint | `pnpm exec oxlint --config .oxlintrc.json --deny-warnings packages/dsh-cost-panel` | RC=0，0 warnings / 0 errors，161 files | PASS |
| 格式 | `pnpm exec oxfmt --check packages/dsh-cost-panel` | RC=0，172 files | PASS |
| `.only` / `.skip` / `it.todo` | 全包 `src` + `tests` | 零命中（rg RC=1） | CLEAN |
| 占位标记 | 同上 | `TBD/TODO/FIXME/HACK/XXX/MUTANT` 零命中（RC=1） | CLEAN |
| 密钥形态 | 同上 | `sk-`/`ghp_`/`AKIA`/`PRIVATE KEY` 零命中（RC=1） | CLEAN |
| 测试替身 | `tests/stubs/ui-primitives.ts` + `host-primitives-surface.spec.tsx` T2 | 宿主真机 `StateDot` 实测有 `data-state`（`lib/index.js:3086`）与 `size`（`lib/types/StateDot.d.ts:14`）；替身逐键解构、无 `...rest`；T2 绿 | CLEAN（未放宽） |
| 边界 | `git status --porcelain` + 逐文件归属 | 只动 `packages/dsh-cost-panel/**`；`packages/dsh-plugin-shared/**` 零改动；`src/client/components/panels/register.ts` 的 diff 为空 | WITHIN |
| RED 阶段 | 实现者自报 80/2002、13 条失败 | 日志不入库，无法按日志复核；判别力改由 §3 的七个变异自证 | 间接成立 |

## 2. 判据 → 实现位 → 用例

| 判据（任务 / 需求） | 实现位 | 用例 | 复核结论 |
| --- | --- | --- | --- |
| 侧栏条留在 `sidebar.footer.action`，不进配置页（10.1） | 注册点未动（`panels/register.ts` 的 diff 为空；id `cost-panel-balance`）；配置页走 `settings/register.ts` 的 `plugins.bundle.config` | `sidebar-strip-panel.spec.tsx` S1（`injectCalls === ['sidebar.footer.action']`）；`settings.spec.tsx` A7 | 成立。A7 的负半区（配置页子树不含 `[data-strip]`、`closest` 为空）是双向断言的机械形态，且**由实现侧变异 E 证明会红**（见 §3） |
| 三档原因各自可见、不合并（10.5） | `instance-quota.ts:137-140` `reasonKeyOf`：`error`+`no-endpoint` → `panelNoReadout`；`no-credentials` / `unauthorized` / 其它 `error` 各归本档；`i18n/index.ts:222` zh「无可用读法」 | `runtime-surface.spec.tsx` R1（三档逐条逐字等于本档文案 + 三文案互异）；`readout-status-copy.spec.ts` S1b/S2/S3；`readout-instance.spec.ts` | 成立。生产链可达：宿主 `failureView` 不带 `windows`（`balance/adapter.ts:52-56`），故条上走 `reason` 行；与「加载中保留破折号窗口位」不冲突 |
| 图标按钮命中区 ≥24×24（10.4） | 无新增控件；判据落 `runtime-surface.spec.tsx` H1 | H1：条按钮 / 空态按钮读注入样式后的声明几何 = `--dcp-card-w` 250 / `--dcp-card-h` 48，两轴 ≥24；`root.tagName === 'BUTTON'` 前置 | 成立，读数与 R-2-CL-CFG-23 派生约束逐字同法（判定对象 = 承载点击的按钮节点，图标不是判定对象）。对象形态见 §5① |
| 状态点与按档着色的取值同档（10.6） | `status-tier.ts` 四张穷尽表（`TIER_OF_READOUT` / `TAG_TONE_OF_TIER` / `DOT_STATE_OF_TIER` / 新增 `TIER_OF_VALUE_TONE`）；`instance-strip-card.tsx:450-456,305-311` 状态点挂宿主 `StateDot`（包内 `span[data-dot-state]`），着色值挂 `data-tone` | `runtime-surface.spec.tsx` T1（四档逐档：`data-state` 反查 `DOT_STATE_OF_TIER`、`data-tone` 反查 `TAG_TONE_OF_TIER`，同档才配）、T2（混合档：点取红、值允许红/黄）；`instance-strip-card.spec.tsx` D1–D6；`strip-cover.spec.tsx` G2 | 成立。渲染色「同档」的可观察面 = 两个档位钩子同表反查；值的解析色由 `strip-cover` G3 的 token 计数守（见 §6-FYI2） |
| 运行期不带「恢复默认」（10.3） | 无实现改动（运行期本无复位） | `runtime-surface.spec.tsx` N1/N1b（文案逐字 + 按钮名扫描） | 成立（防回潮护栏） |
| 样式收口：四个自绘点色档类双面退场 | `instance-strip-card.module.css:96-103` 只剩 `.dotSlot`（`display/flex/align-items` 三类布局声明）；JSX 无 `css.dot*`、全包无 `dotClassOf` | `instance-strip-card.spec.tsx` D4（`.dotSlot` 只含布局声明）；D 系列改按宿主 `data-state` 断言 | 成立。数值两档 token 载体（`.quotaValue.hot/.out` → `--dcp-warn/--dcp-danger`）保留；其余 `--dcp-idle`/`--dcp-text` 用于 sep / pager / ring 的装饰，不承载档位 |

## 3. 变异自证（全部由本评审自做：`cp → 改 → 跑 → cp 回 → md5 比对`）

| # | 变异（位置） | 期望 | 实测 | 复原 |
| --- | --- | --- | --- | --- |
| E | **实现侧**把真实 `InstanceStripCard` 渲进配置卡根（`settings/cost-panel-settings-card.tsx`），不是测试侧改挂载 | A7 红 | settings.spec `1 failed / 50 passed`，唯一红是 A7 | md5 `d3f34c6c…` 复原 |
| F | `.quota` 的 `height: var(--dcp-card-h)` → `20px` | H1 红 | runtime-surface H1 + strip-cover G1/G5，`3 failed / 8 passed` | md5 `9d776da1…` 复原 |
| B | `reasonKeyOf` 删 `no-endpoint` 分支（两档合并） | 三档断言红 | S1b + R1 + readout-instance，`3 failed / 16 passed` | md5 `07d53b4a…` 复原 |
| A | `TIER_OF_READOUT.warn: 'yellow' → 'green'`（点绿、值仍黄） | 同档断言红 | T1/T2 + D2/D6，`4 failed / 32 passed` | md5 `47ec1fb6…` 复原 |
| C | 着色值 `data-tone` 恒取 `normal` 档（值恒绿、点仍按档） | 同档断言红 | T1/T2 + D2/D3，`4 failed / 32 passed` | md5 `2bda90db…` 复原 |
| D | 状态点恒取 `DOT_STATE_OF_TIER.gray`（点恒灰、值彩色） | 同档断言红 | T1/T2 + D1/D2/D3/D6 + G2，`7 failed / 34 passed` | 同上 md5 复原 |
| G | 条内塞一个无声明尺寸的 `button`（复核 H1 的扫描式断言） | H1 红 | H1 红，`1 failed / 5 passed` | 同上 md5 复原 |

复原后收尾：`pnpm -C packages/dsh-cost-panel test` RC=0（80 files / 2008 tests，与开工同数）；工作区文件数 114 与开工相同；五个被变异文件的 md5 与快照逐字相同。

## 4. 边界

- 本票文件面全在 `packages/dsh-cost-panel/**`；`dsh-plugin-shared` 零改动；侧栏注册点文件零 diff；本回执之外未写 `.kiro`。
- 工作区与其它未提交票共用（114 项），逐文件归属无法完全由 `git status` 证明；可归因的部分（本票独占的 7 个文件、以及 2.3 共用面的触碰点）与回执 §5 的清单一致。
- 未跑根级 `pnpm test` / `check:all` / `pnpm -r typecheck`（按派单要求，open-design 正被并行评审变异）。

## 5. 三条 CONCERNS 的判断

① **「SC-13 无纯图标按钮」的读法**：成立，且与标准一致，不是偏差。`design/cost-panel-sidebar/` 的七份稿里没有任何纯图标按钮（运行期只有 `.quota` / `.quota.is-empty` 两个整条按钮与文字按钮）；`R-2-CL-CFG-23` 的派生约束**明文**把判定对象定为「承载点击的按钮节点，图标本身不是判定对象」。所以按按钮节点读声明几何是标准规定的读法，不是规避。但「日后加纯图标按钮即红」这句在回执里**说过头了**：H1 的扫描根是条根节点（`runtime-surface.spec.tsx:136`），而条根自身是 `<button>`，合法图标按钮只能出现在它之外（槽内兄弟位），扫不到；且对未声明宽高的按钮，标准要求按「内衬 + 图标尺寸」两式补算，H1 直接按空串判不达标，会给一个合规的 padding 型按钮误红。见承接 S1。

② **`no-endpoint` 常量客户端镜像**：取值今天一致（服务端 `balance/adapter.ts:29` `REASON_NO_ENDPOINT = 'no-endpoint'`；客户端 `instance-quota.ts:124` 同字面量），不阻断；但回执说的「两处取值由 `balance.spec.ts` 与 `readout-status-copy.spec.ts` 分侧守住」**不构成耦合守卫**——两侧各自钉自己的字面量，任一侧改名另一侧照样绿，生产会静默退化成「两档可见」（正是 10.5 要消灭的形态）。仓内已有正确缝：`shared/protocol.ts:64` 的 `REASON_PENDING` 就是一半区共享的降级码常量。见承接 S2。

③ **「无可用读法」vs 设计台「无公开余额接口」**：以**代码字典**为准，设计台是偏离方。依据是本仓 `AGENTS.md`「设计稿里的文案取自各包 `zh` 字典，不得自编文案」；需求 10.5 的原文措辞也是「无可用读法」。设计台该措辞落在两屏（`states.html:100`、`detail.html:123`），须登记，落点是 4.5 的 `docs/todo/20261203-配置页迁移差异.md`（4.5 尚未开工，且其口径就是「逐屏发现的不一致按位置/标准值/现状/影响/建议追加」）。本票不必为它改实现，也**不应**把 i18n 改回设计台措辞。

## 6. 承接项（非阻断，不要求本票重开）

- **S1（测试判别面）**：H1 的图标按钮守卫只扫条根子树，而条根是 `<button>`，合法图标按钮不可能落在子树内；同时未实现标准的两式补算，会把合规的 padding 型按钮判红。改法：把扫描根上移到一个合法承载位（如把条挂进 `<aside data-sidebar-footer-action>` 后扫该槽），并对无宽高的按钮按「内衬之和 + 图标尺寸」补算，两式都算不出才判不达标。
- **S2（跨半区契约）**：把 `no-endpoint` 提升到 `src/shared/protocol.ts`（与 `REASON_PENDING` 同一处）由两半区 import；或至少加一条跨界断言（在客户端 spec 里 import `balance/adapter.ts` 的 `REASON_NO_ENDPOINT` 断言落到 `panelNoReadout`），使「改名即红」成立。
- **FYI 1（措辞）**：见 §5③，归 4.5 登记（SC-13 `states.html:100` + SC-14 `detail.html:123` 两处）。
- **FYI 2（同档的观察链）**：`data-tone` 是元数据钩子，值的真实渲染色仍由包内 `.quotaValue.hot/.out` 的 token 类决定；T1 守「两钩子同档」、`strip-cover` G3 守「类 → 解析色」，两链合起来无空洞，但没有单条断言把「解析色」与「点档」直接绑死。记录为观测，不要求改。
- **FYI 3（第二张档位色表）**：`settings/route-panel.module.css:135-166` 仍有 `.ok/.warn/.danger .dot` 的自绘四档点色表，落在 `status-tier.ts` 之外。它不属 SC-13 本票边界（route 屏另票），但违反 2.3 确立的「档位渲染色只走一张表」方向，应由拥有该屏的票收口。
- **FYI 4（A7 的标记约定）**：`[data-plugin-config]` 是测试自定标记（生产不发射），与 2.3 的 M2 同法；A7 的**正向**（条真的在侧栏槽）是测试自己挂的、属同义反复，注册面证据在 `sidebar-strip-panel.spec.tsx` S1。回执把它写成「反向自证」是准确的，但不要据此宣称注册面被 A7 证明。
- **FYI 5（SC-13 组件映射口径）**：ui-design 的 SC-13 组件映射写「侧栏条…取宿主组件 / 图标按钮取宿主按钮类」，而实现是包内自绘 `<button class=quota>`。本票未引入也未改变按钮来源，属 4.5 逐屏对照要判的口径差异（判据归 `R-2-CL-DESIGN-8`），不在本票边界内。

## 7. 结论

四条可观察完成项全部有实现位 + 用例 + 变异判别力支撑：不进配置页（E 红）、三档各自可见（B 红）、命中区读数（F 红）、状态点与取值同档（A/C/D 红）；机械项全清、边界未越、替身未放宽、样式双面收口。遗留的是两条测试/契约面的改进（S1、S2）与五条登记建议，均不构成阻断。
