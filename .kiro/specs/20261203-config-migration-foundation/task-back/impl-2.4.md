# impl-2.4 · 成本面板运行期界面收口

任务：`.kiro/specs/20261203-config-migration-foundation/tasks.md` 2.4
边界：`cost-panel 运行期界面`（只动 `packages/dsh-cost-panel/**`）
依赖：2.1（已落地；2.2 / 2.3 也已完成）
需求：10.1、10.3、10.4、10.5、10.6；UI：SC-13

## 1. 判据 → 实现位 → 用例

| 判据（任务原文 / 需求） | 实现位 | 用例 |
| --- | --- | --- |
| 侧栏额度条留在侧栏底部动作槽位，不进配置页（10.1） | 注册点未动：`src/client/components/panels/register.ts` 仍只注入 `sidebar.footer.action`（id `cost-panel-balance`）；配置页走 `src/client/components/settings/register.ts` 的 `plugins.bundle.config`。两处本票只加断言，不改注册形态 | `sidebar-strip-panel.spec.tsx` S1（`injectCalls === ['sidebar.footer.action']`、id/order/组件不变）；`settings.spec.tsx` A7（见下） |
| 按祖先关系断言「不在配置页 DOM 子树内」 | 无实现改动（架构本来就分两棵树）；A7 在同一个文档里挂「配置页子树」与「侧栏槽」两棵独立的树，判 `entry.contains(strip)`、`strip.closest('[data-plugin-config]')`、子树内 `[data-strip]` 计数；反向自证额度条确实挂在 `[data-sidebar-footer-action]` 里 | `settings.spec.tsx` A7（新增） |
| 图标按钮命中区不小于 24×24（10.4） | 运行期可点控件是本包声明的侧栏条按钮（承载状态点图标）与空态按钮，几何取 `.quota` 的 `width: var(--dcp-card-w)` / `height: var(--dcp-card-h)`（token 载体 250×48）。本票不新增控件、不改尺寸；仅把「声明几何读不到即不达标」写成判据 | `runtime-surface.spec.tsx` H1（新增）：读注入样式后的声明值，等于 token 解析值，两轴 ≥24；空态按钮同判；条内 `button` / `[role=button]` 全扫描 |
| 无可用读法 / 凭据不可解析 / 读取失败三档各自可见、不合并（10.5） | `src/client/behaviors/instance-quota.ts`：新增 `REASON_NO_ENDPOINT = 'no-endpoint'` 与 `reasonKeyOf`——`error` + `no-endpoint` → 新键 `panelNoReadout`（无可用读法），其余 `error` 码仍 → `panelError`（读取失败），`no-credentials` / `unauthorized` 各归本档。`src/client/i18n/index.ts` 新增 `panelNoReadout`（zh「无可用读法」/ en「No usable readout」） | `i18n/readout-status-copy.spec.ts` S1b（新增：no-endpoint 单成一段、其它 error 码仍是读取失败）、S2（五态文案两两不等）、S3（本档语义）；`settings/readout-instance.spec.ts`（投影层）；`runtime-surface.spec.tsx` R1（新增：三档各渲染本档文案、互不顶替、三条互异） |
| 侧栏条状态点与同屏按档着色的取值同档（10.6） | `src/client/components/panels/instance-strip-card.tsx`：状态点由自绘 `<i>` 改宿主 `StateDot`（`size={6}`），档位 = `DOT_STATE_OF_TIER[TIER_OF_READOUT[readout.dot]]`；`hot` / `out` 的取值挂 `data-tone = TAG_TONE_OF_TIER[TIER_OF_VALUE_TONE[cell.tone]]`（正文色档不挂）。`behaviors/status-tier.ts` 追加 `ValueTone` 与 `TIER_OF_VALUE_TONE`（normal→绿 / hot→黄 / out→红），与状态点共用同一张三档表 | `runtime-surface.spec.tsx` T1（四档逐档：宿主 `data-state` + 着色值 `data-tone`，从同一份映射反查后要求同档）、T2（耗尽 + 低于阈值混合：点取危险档、着色值只有危险/暖色两档）；`instance-strip-card.spec.tsx` D1–D4/D6 改按宿主档位断言；`strip-cover.spec.tsx` G2 改为四档宿主状态位互异 |
| 运行期界面不带「恢复默认」（10.3） | 无实现改动（额度条与详情弹层从未有复位按钮）；补断言防回潮 | `runtime-surface.spec.tsx` N1（额度条文案与按钮名）、N1b（详情弹层同判） |
| 样式收口方向与 2.2 一致（只留布局类与 token 载体） | `instance-strip-card.module.css`：删 `.dot` / `.dotWarn` / `.dotDanger` / `.dotIdle` 四个自绘色档类（点的渲染色改由宿主承载），新增 `.dotSlot`（纯布局：`inline-flex` / `flex:none` / `align-items:center`）；数值两档 `.quotaValue.hot|.out` 保留为 token 载体 | `instance-strip-card.spec.tsx` D4（`.dotSlot` 只含布局声明）；既有 P4 类名双向白名单扫描不新增字段/按钮类 |

## 2. RED（先写/改用例、未动实现）

`pnpm -C packages/dsh-cost-panel test` 的读数：

```
 Test Files  5 failed | 75 passed (80)
      Tests  13 failed | 1989 passed (2002)
```

失败面（13 条，逐条）：

```
× instance-strip-card D1 可用：状态点挂 ok 档（宿主状态位 done）…      （[data-dot-state] [data-state] 缺失）
× instance-strip-card D2 低于阈值：状态点掉 warn 档…                  （同上）
× instance-strip-card D3 已耗尽：状态点掉 danger 档…                  （同上）
× instance-strip-card D4 无数据：状态点掉 idle 档…                    （`.dot.dotIdle` 规则已不在预期面）
× instance-strip-card D6 四档读数经同一份映射落到四个互异的宿主状态位…（[data-state] 缺失）
× runtime-surface R1 三档原因各自可见…                               （no-endpoint 仍显示「读取失败」：expected '读取失败' to be undefined）
× runtime-surface T1 四档同档…                                      （[data-dot-state] [data-state] 缺失）
× runtime-surface T2 多窗口混合…                                     （同上）
× strip-cover G2 四档宿主状态位…                                     （可用档缺少宿主状态点）
× readout-status-copy S1b 无可用读法单成一段…                        （no-endpoint 映射到 undefined 之外→仍是读取失败）
× readout-status-copy S2 五态文案两两不等…                           （panelNoReadout 键尚未登记）
× readout-status-copy S3 五态语义…                                   （同上）
× readout-instance 原因 code → 字典文案…                             （no-endpoint 未单成一段）
```

读数的性质：D/T/G2 的红是「运行期条上根本没有宿主状态点（`[data-state]` 取不到）」——实现缺口；
R1/S1b/S2/S3/readout-instance 的红是「`no-endpoint` 与读取失败合并成一条」——正是 10.5 要消灭的形态；
D4 的红是「样式表里仍按自绘点写色档」。都不是测试写错。

**两处「RED 即绿」的判据（如实说明）**：A7（不在配置页子树）与 H1（命中区读数）在开工时已成立
（2.1–2.3 的落位与条尺寸本来就对），它们在本票是**回归护栏**，不是新增行为。其判别力由 §3 的
变异 E（把额度条渲进配置页 → A7 红）与 F（把条高压到 20px → H1 红）证明。

## 3. 判别力自证（变异 → 红，复原后逐字相同）

| # | 变异 | 期望 | 实测 | 复原核对 |
| --- | --- | --- | --- | --- |
| A | `TIER_OF_READOUT.warn`：`yellow` → `green`（状态点绿、着色值仍黄） | 同档断言红 | **5 files / 8 tests 红**：C4c、D0、M5、D2、D6、T1、T2、G2 | `status-tier.ts` md5 `d4e6293b…` 复原 |
| B | `reasonKeyOf` 删掉 `no-endpoint` 分支（三档原因合并） | 三档各自可见红 | **3 files / 3 tests 红**：S1b、R1、readout-instance | `instance-quota.ts` md5 `ef8632ce…` 复原 |
| C | 着色取值的 `data-tone` 恒取 `normal` 的档（值绿、点黄） | 同档断言红 | **2 files / 4 tests 红**：D2、D3、T1、T2 | `instance-strip-card.tsx` md5 `59877a55…` 复原 |
| D | 状态点恒取 `DOT_STATE_OF_TIER.gray`（**灰点配彩色值**，即「一个绿一个灰」的镜像） | 同档断言红 | **3 files / 7 tests 红**：D1、D2、D3、D6、T1、T2、G2 | 同上 md5 复原 |
| E | 把额度条渲进 `[data-plugin-config]` 子树（测试侧改挂载位置） | 祖先关系断言红 | **1 test 红**：A7 | `settings.spec.tsx` 复原 |
| F | `.quota` 的 `height: var(--dcp-card-h)` → `20px` | 命中区读数不达标 | **4 files / 6 tests 红**：H1、H2、R3、G1、G5、W1 | `instance-strip-card.module.css` md5 `9d776da1…` 复原 |

## 4. GREEN 读数

| 命令 | 结果 |
| --- | --- |
| `pnpm -C packages/dsh-cost-panel test` | **80 files / 2008 tests 全绿，RC=0**（派单基线 79/1995 → +1 文件 / +13 条） |
| `pnpm -C packages/dsh-cost-panel typecheck` | `tsc --noEmit` RC=0 |
| `pnpm exec oxfmt --check packages/dsh-cost-panel` | RC=0（172 files）；先跑过 `oxfmt` 写格式化 |
| `pnpm exec oxlint --config .oxlintrc.json --deny-warnings packages/dsh-cost-panel` | RC=0（161 files，0 warnings / 0 errors） |
| `.only(` / `.skip(` / `it.todo` | 全包 tests 零命中（grep RC=1） |
| `TBD`/`TODO`/`FIXME`/`HACK`/`XXX`/`MUTANT` | 全包 `src` + `tests` 零命中（grep RC=1） |
| 边界 | 本票只写 `packages/dsh-cost-panel/**` 与本回执；未提交 |

本票新增 8 条用例：`runtime-surface.spec.tsx` 6 条（H1 / R1 / T1 / T2 / N1 / N1b）、
`settings.spec.tsx` A7 1 条、`readout-status-copy.spec.ts` S1b 1 条；其余为既有用例按新契约改写
（D1–D4/D6、G2、S2/S3、readout-instance 的既有条目加断言，无删除）。

## 5. 改动文件与 diffstat

只动 `packages/dsh-cost-panel/**`；`.kiro` 只新增本回执。

**本票独占（HEAD 干净、diff 即本票改动）**：

```
 src/client/components/panels/instance-strip-card.module.css          |   7 ++ / 21 ---
 tests/client/components/panels/instance-strip-card.spec.tsx           |  60 ++ / 27 ---
 tests/client/components/panels/strip-cover.spec.tsx                   |  16 ++ / 15 ---
 tests/client/components/panels/strip-env.ts                           |   3 ++ /  3 ---
 tests/client/i18n/readout-status-copy.spec.ts              |  25 ++ /  8 ---
 tests/client/components/settings/readout-instance.spec.ts             |   5 ++ /  1 ---
 tests/client/components/panels/runtime-surface.spec.tsx               | 279 ++（新文件）
```

**与 2.3 未提交工作共用（numstat 含前序票，本票触碰部分见下）**：

```
 src/client/components/panels/instance-strip-card.tsx                 |  60 ++ / 30 ---（本票：状态点换 StateDot、着色值挂 data-tone、删 dotClassOf）
 src/client/behaviors/status-tier.ts                       |  追加 ValueTone / TIER_OF_VALUE_TONE（约 20 行；文件 91 行，2.3 新增文件）
 src/client/behaviors/instance-quota.ts                    |  29 ++ /  3 ---（本票 +23：REASON_NO_ENDPOINT / reasonKeyOf）
 src/client/i18n/index.ts                                  |  本票 +9（KEY 注释 + panelNoReadout × zh/en）
 tests/client/components/settings/settings.spec.tsx                   |  562 ++ / 282 ---（本票：pageOf 抽取 + A7 约 +42/−8）
```

实现位摘要：
- `behaviors/status-tier.ts`：四档表新增「读数格着色档 → 渲染色档」一列（`ValueTone` / `TIER_OF_VALUE_TONE`），
  与 `TIER_OF_READOUT` / `TAG_TONE_OF_TIER` / `DOT_STATE_OF_TIER` 同一文件、同一四档口径。
- `behaviors/instance-quota.ts`：原因文案的单一入口改为「状态 + 降级码」判定，`no-endpoint` 单成「无可用读法」。
- `panels/instance-strip-card.tsx`：状态点 = 包内 `span`（布局钩子 `data-dot-state`）包宿主 `StateDot`；
  着色取值在 `data-window-tone` 之外挂 `data-tone`（仅 hot/out）；删掉自绘 `dotClassOf` 与四档类。
- `panels/instance-strip-card.module.css`：删四个点的色档类，只留 `.dotSlot` 布局类；数值两档保留 token 载体。

## 6. 边界核对

- 只动 `packages/dsh-cost-panel/**`：✅（`git status` 里其他包的改动来自并行代理，本票未写）。
- 未改共享包：✅（`packages/dsh-plugin-shared/**` 零改动；宿主 `StateDot` 支持面够用，无缺口）。
- 未改 `docs/**`、`scripts/**`、`tasks.md`、`.kiro/**` 既有内容：✅（`.kiro` 只新增本文件）。
- 未创建提交：✅；未跑根级 `pnpm test` / `check:all`：✅。
- 未放宽测试替身：✅（`tests/stubs/ui-primitives.ts` 本票零改动；`StateDot` 替身本来就有 `data-state`
  真机契约，`Tag` 仍逐键解构无 `...rest`）。新增断言一律走宿主真机契约（`data-state` / `data-tone`）或包内节点。
- 无桩 / 占位 / 假路径：✅（三档原因是真实投影链：host 降级码 → `stripReadingOf` → 条上次行；同档判据
  从 `status-tier.ts` 的映射反查，不是常量自证）。

## 7. CONCERNS

1. **「图标按钮」的判定对象（需求 10.4）**：SC-13 的设计稿（`design/cost-panel-sidebar/sidebar.html`）
   与当前运行期实现里都**没有纯图标按钮**——侧栏条本身是承载状态点图标的文字按钮，详情脚两枚是文字按钮。
   本票按 R-2-CL-CFG-23 的派生约束（判定对象 = 承载点击的按钮节点）把侧栏条按钮与空态按钮的**声明几何**
   读出来钉住（250×48 ≥ 24），并对条内新增的 `button` / `[role=button]` 做全扫描：日后若加纯图标按钮而
   不声明尺寸，H1 的扫描式断言会红（读不到声明值即 `parseFloat('') === NaN` 不满足 ≥24）。如果评审要求
   必须存在一个「图标按钮」实体，需要设计补一个控件节点——本票不造 UI。
2. **`no-endpoint` 的客户端镜像**：client 半边只收字符串降级码，`REASON_NO_ENDPOINT = 'no-endpoint'` 在
   `instance-quota.ts` 本地镜像（真源 `src/behaviors/balance/adapter.ts` 的 `REASON_NO_ENDPOINT`）。
   不跨半区 import 是为了让 client 模块不依赖 balance 适配层；两处取值由 `balance.spec.ts` 与
   `readout-status-copy.spec.ts` 分侧守住。若后续把降级码提升到 `src/shared/protocol.ts`，这里可改为引用。
3. **「无可用读法」的文案措辞**：任务原文用「无可用读法」，设计台 `states.html` 的屏幕文案是
   「无公开余额接口」。本票取前者（与需求 / SC-13 的档位命名逐字一致），en 为 `No usable readout`。
   若产品面要求按设计台措辞，只需改 `i18n` 的 `panelNoReadout` 两个值，判据不动。
4. **同档判据的边界**：额度条上正文色档的取值**不挂** `data-tone`——它不是「按档着色的取值」，把它也
   纳入同档会把「绿点 + 灰字」误判成不同档。因此 T1 断言的是：每个真正着色的取值与状态点同档，且
   可用/无数据档没有任何着色取值。多窗口混合（一格耗尽、一格低于阈值）时点取危险档、取值允许各自
   处于危险/暖色两档，T2 钉住这一形态（不要求所有取值同色）。
5. **`strip-cover` G2 的判据从「四个计算色值互异」改为「四个宿主 `data-state` 互异」**：状态点的
   渲染色改由宿主组件承载后，本包样式表不再声明点的色值，读计算色的判据已无对象；宿主状态位与
   同档判据（T1/T2）一起承担原判别力。这是判据面随实现位移动，不是削弱。
6. **`readoutTierOf` 仍落 `panels/instance-strip-card.tsx`**（2.3 的既有落点），本票未搬；
   同档映射新增的 `ValueTone` 落在 `behaviors/status-tier.ts`，未扩大对 `toneOfWindow` 的搬迁面。

## 8. Status Report

```
STATUS: READY_FOR_REVIEW
TASK: 2.4 成本面板运行期界面收口
TASK_BRIEF: 侧栏额度条保持 sidebar.footer.action 且不进入配置页（按祖先关系断言）；运行期可点控件命中区 ≥24×24（声明几何读数）；无可用读法 / 凭据不可解析 / 读取失败三档原因各自可见不合并；侧栏条状态点与按档着色取值同档（status-tier.ts 同一份映射，含变异自证）；样式只留布局类与 token 载体
FILES_CHANGED:
  - packages/dsh-cost-panel/src/client/behaviors/status-tier.ts（追加 ValueTone / TIER_OF_VALUE_TONE）
  - packages/dsh-cost-panel/src/client/behaviors/instance-quota.ts（reasonKeyOf：no-endpoint → 无可用读法）
  - packages/dsh-cost-panel/src/client/i18n/index.ts（panelNoReadout × KEY + zh/en）
  - packages/dsh-cost-panel/src/client/components/panels/instance-strip-card.tsx（StateDot + data-tone；删 dotClassOf）
  - packages/dsh-cost-panel/src/client/components/panels/instance-strip-card.module.css（删点色档类，留 .dotSlot）
  - packages/dsh-cost-panel/tests/client/components/panels/runtime-surface.spec.tsx（新：H1/R1/T1/T2/N1/N1b）
  - packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx（pageOf 抽取 + A7 祖先关系断言）
  - packages/dsh-cost-panel/tests/client/components/panels/instance-strip-card.spec.tsx（D1–D4/D6 改宿主档位）
  - packages/dsh-cost-panel/tests/client/components/panels/strip-cover.spec.tsx（G2 改宿主状态位）
  - packages/dsh-cost-panel/tests/client/components/panels/strip-env.ts（注释去自绘点示例）
  - packages/dsh-cost-panel/tests/client/i18n/readout-status-copy.spec.ts（S1b/S2/S3）
  - packages/dsh-cost-panel/tests/client/components/settings/readout-instance.spec.ts（no-endpoint 投影）
REQUIREMENTS_CHECKED: 10.1, 10.3, 10.4, 10.5, 10.6
DESIGN_CHECKED: design.md「宿主导出面」（StateDot 四档渲染色载体、包内零色值）、Data Models「状态档位」（四档归并）、Traceability 10.1–10.6；ui-design.md SC-13 五条核对要点（① 槽位与不进配置页 ② 不带「恢复默认」 ③ 三档原因 ④ 同屏同档 ⑤ 命中区 ≥24×24）；2.3 两条纪律（宿主 Tag 不透传任意属性 → 钩子挂包内节点；色档只走 status-tier.ts）
RED_PHASE_OUTPUT: 80 files / 2002 tests，13 failed / 1989 passed（5 文件）；失败集中在「条上没有宿主状态点」「no-endpoint 仍显示读取失败」「五态键未登记」；A7/H1 开工即绿（既有落位与尺寸已达标），其判别力由变异 E/F 证明
TESTS_RUN:
  - pnpm -C packages/dsh-cost-panel test → RC=0，80 files / 2008 tests 全绿（派单基线 79/1995，+1 文件/+13 条）
  - pnpm -C packages/dsh-cost-panel typecheck → RC=0
  - pnpm exec oxfmt --check packages/dsh-cost-panel → RC=0（172 files）
  - pnpm exec oxlint --config .oxlintrc.json --deny-warnings packages/dsh-cost-panel → RC=0（161 files，0/0）
  - .only/.skip/it.todo 与 TBD/TODO/FIXME/HACK/XXX/MUTANT → 全包零命中
  - 变异 A–F：8 / 3 / 4 / 7 / 1 / 6 红，复原后 md5 逐字相同
CONCERNS:
  - SC-13 设计与实现均无纯图标按钮；命中区判据按「承载点击的按钮节点」读声明几何（条按钮与空态按钮 250×48），并对条内控件全扫描，日后加纯图标按钮不声明尺寸即红
  - no-endpoint 的客户端镜像常量落在 instance-quota.ts（不跨半区 import balance 适配层），若提升到 shared/protocol 可改为引用
  - 「无可用读法」文案按需求措辞，设计台屏幕文案是「无公开余额接口」；改辞只动 i18n 两个值
  - 正文色档取值不挂 data-tone（它不是按档着色的取值）；多窗口混合时点取危险档、取值可为危险/暖色两档
  - strip-cover G2 从「四个计算色值」改为「四个宿主 data-state 互异」（点色交宿主承载后的等价判据）
  - readoutTierOf 仍落 panels/instance-strip-card.tsx（2.3 既有落点），本票未搬
NOT_COMMITTED: true
```

## 9. 复现命令

```bash
pnpm install --frozen-lockfile
pnpm -C packages/dsh-cost-panel test        # 80 files / 2008 tests，RC=0
pnpm -C packages/dsh-cost-panel typecheck   # RC=0
pnpm exec oxfmt --check packages/dsh-cost-panel
pnpm exec oxlint --config .oxlintrc.json --deny-warnings packages/dsh-cost-panel
```
