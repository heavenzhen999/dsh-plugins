# impl-3.1 · 新旧入口并存校验

## 1. 判据 → 实现位 → 用例表

判据取自需求 1.2 / 1.3 / 1.4 与 design.md「1.1–1.2 / 1.3」行（design.md:246-247）、design.md:37（聚合面与 `PLUGINS_SETTINGS_CARD_ORDER` 保留到最后一批）。

| # | 判据（可观察） | 实现位（真实注册路径） | 下判用例 |
| - | -------------- | ---------------------- | -------- |
| C1 | 三个已迁包在聚合子槽 `heaven.plugins.settings.item` 注册为零，且不读该槽声明 | `dsh-cost-panel` `registerSettingsCard`（经 `registerBundleConfigPage`）；`dsh-open-design-mcp` `registerConfigPage`；`dsh-session-notification` `apply`（`src/client/index.ts:286`） | **CP** `settings.spec.tsx:1248` G4（新）；**ODM** `register.spec.tsx`「同一提交内卸旧」（既有，`specReads` 为空 + 零条目）；**SN** `client-inject.spec.ts` G1b（既有，`slots.specCalls` 为空 + 唯一注册 = bundle） |
| C2 | 五个未迁包仍注册进聚合子槽（一条卡，id/order/locale 取既有常量），且**按包配置槽零注册**（同一配置项不在两处渲染） | `registerPluginsSettingsCard` 调用点：figma `settings/register.ts:57`、git-worktree `register-settings-card.ts:86`、open-in-editor `client/index.ts:249`、prompt-hub `settings/register.ts:88`、ui-plus `settings/register.ts:75` | **figma** `register.spec.ts:65`；**git-worktree** `settings-register.spec.tsx:230`；**open-in-editor** `client-index.spec.ts:381`；**prompt-hub** `index.spec.ts:758`；**ui-plus** `register.spec.ts:131`（均为新） |
| C3 | 需求 1.3（只在一处渲染）：已迁包 =「按包槽一条 / 聚合侧零（含零读声明）」，未迁包 =「聚合侧一条 / 按包配置槽零」 | 同上 | 上面 C1（CP）与 C2 五条：每条用例都在同一 harness 里同时断言「渲染侧条数 = 1」与「另一侧 = 0」，失败信息直接点名哪一侧多出一条 |
| C4 | 需求 1.4（两处同源）：注册项命名空间 = profile 条目 id，**期望值写成字面量**（不引用包内 `NS` 常量自证） | 三包注册项的 `locale` = `NS`（profile 条目 id）、槽 `key` = 包名；五包包卡的 `locale` = `NS` | CP G4 `locale: 'heavenzhen999-dsh-cost-panel'`；ODM「注册进 plugins.bundle.config」`locale === 'heavenzhen999-dsh-open-design-mcp'`；SN G1b `locale === 'heavenzhen999-dsh-session-notification'`；figma / gw / OIE / PH 新用例各按字面量断言；ui-plus 另有 `expect(NS).toBe('heavenzhen999-dsh-ui-plus')`（该包此前无第二处钉值） |

落点理由（为什么不新建 8 份用例文件）：

- 每条判据都要跑**各包真实注册函数**，而各包 `tests/` 里已有承载真实注册路径的 fake slots harness（CP `makeCtx`/`makeScope`、ODM `makeCtx`、SN `mountPlugin`、figma `fakeCtx`、gw `makeCtx`、OIE `makeCtx`、PH `makeHarness`、ui-plus `makeCtx`）。新建文件要么复制这套 harness（8 份近乎重复），要么放宽替身；就地扩写既有文件是成本最低且判别力不降的写法。
- ODM 与 SN 的 C1 已由既有用例逐条覆盖（`specReads`/`specCalls` 为空 + 零旧槽条目），本任务**不重复新增**；CP 原用例只断言 `injectCalls` 相等，缺「零读旧槽声明 + locale 逐字」判据，故补 G4 一条。

## 2. RED 输出（变异驱动）

本任务是校验用例，无待实现代码：五包的聚合注册今天就在，「聚合注册仍在」一条**首跑即绿**（预期中的首跑红未出现，这本身就是五包仍走聚合面的证据，见 §4）。能让它红的形态是把某个未迁包的聚合注册摘掉——按任务书要求做了该变异。

变异：`packages/dsh-ui-plus/src/client/components/settings/register.ts` 的 `return registerPluginsSettingsCard(...)` 整条替换为 `return undefined`（临时，跑完立即从 `/tmp/register-uiplus-orig.ts` 还原，`git status` 已确认该文件零残留）。

```
$ pnpm -C packages/dsh-ui-plus test        # 变异态
 FAIL  tests/client/components/settings/register.spec.ts > registerUiPlusSettingsCard（本仓聚合 Tab 子槽） > 并存校验：聚合子槽恰一条、按包配置槽零注册（同一配置项只在一处渲染）
AssertionError: expected [] to deeply equal [ 'heaven.plugins.settings.item' ]

- Expected
+ Received

- [
-   "heaven.plugins.settings.item",
- ]
+ []

 ❯ tests/client/components/settings/register.spec.ts:136:54
    134|     registerUiPlusSettingsCard(ctx, { scope: ctx._scope })
    136|     expect(ctx._injected.map((entry) => entry.slot)).toEqual([PLUGINS_…
       |                                                      ^
137|     ctx._injected[0]!.register()

      Tests  7 failed | 185 passed (192)
```

还原后复跑：`dsh-ui-plus exit=0 Tests 192 passed`。

## 3. 各包 test / typecheck 读数

| 包 | test（全包） | typecheck |
| -- | ------------ | --------- |
| dsh-cost-panel | 2040 passed | exit 0 |
| dsh-open-design-mcp | 296 passed | exit 0 |
| dsh-session-notification | 239 passed | exit 0 |
| dsh-plugin-shared | 319 passed | exit 0 |
| dsh-ui-plus | 192 passed（基线 191，+1） | exit 0 |
| dsh-figma-mcp | 457 passed（基线 456，+1） | exit 0 |
| dsh-git-worktree | 905 passed（基线 904，+1，最慢套件 ~33s） | exit 0 |
| dsh-open-in-editor | 638 passed（基线 637，+1） | exit 0 |
| dsh-prompt-hub | 535 passed（基线 534，+1） | exit 0 |

CP 新用例逐条执行证据（文件名过滤 + verbose reporter，全量文件内 53 条）：

```
✓ tests/client/components/settings/settings.spec.tsx > 09 registerSettingsCard — 宿主按包配置槽注册（切槽） > G4 并存校验：按包配置槽一条、聚合子槽零注册且零读声明（同一配置项只在一处渲染） 0ms
      Tests  53 passed (53)
```

## 4. 改动文件与 diffstat

| 文件 | 本任务净增 |
| ---- | ---------- |
| packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx | +37（1 用例 34 行 + 2 import + 1 空行） |
| packages/dsh-figma-mcp/tests/client/components/settings/register.spec.ts | +39 / -1（import 块展开） |
| packages/dsh-git-worktree/tests/client/components/settings/settings-register.spec.tsx | +20 |
| packages/dsh-open-in-editor/tests/client/client-index.spec.ts | +22 |
| packages/dsh-prompt-hub/tests/client/index.spec.ts | +20 |
| packages/dsh-ui-plus/tests/client/components/settings/register.spec.ts | +20 |

合计 6 个文件、0 个新文件、约 +158 行，全部落在 `tests/**`。

注：`git diff --numstat` 对 CP `settings.spec.tsx` 显示 +623/-282，其余为先前任务（1.x/2.x）在同一 worktree 里的既有改动；本任务只贡献上表所列的 +37。

格式化：`pnpm exec oxfmt` 对上述 6 个文件跑过（`Finished in 9ms on 6 files`，无重排）。

## 5. 边界核对

- 未改五个未迁包 `src/**`：`git status --porcelain` 对五个 `src/` 目录为空。
- 未改三个已迁包 `src/**`：本任务零 `edit` 落在 src；变异用的 ui-plus 文件已还原（该包 src 目录 `git status` 为空）。
- 未改 `docs/**`、`scripts/**`、`tasks.md`、spec 正文、共享包 `src/**`。
- 未放宽替身：既有 harness 原样复用；新用例的假 ctx 只实现被调用的 `spec`/`inject`/`register`，不吞任意属性。
- 无 `.only` / `.skip` / `it.todo` / `TBD` / `TODO` / `FIXME` / `HACK` / `XXX`（对 6 个改动文件 grep 为空）。
- 未创建提交。

## 6. CONCERNS

1. **五包是否仍全走聚合面（核实结论）**：是。五个包的 `src/**` 对 `PLUGINS_BUNDLE_CONFIG_SLOT` / `registerBundleConfigPage` 零引用，注册函数仍只调 `registerPluginsSettingsCard`；三个已迁包的 `src/**` 对 `PLUGINS_SETTINGS_ITEM_SLOT` / `registerPluginsSettingsCard` / `ensurePluginsSettingsTab` 零引用（仅注释与 `i18n/index.ts:117` 的注释文字提到旧槽名）。**没有「其实已迁」的包，也没有「残留聚合注册」。**
2. `PLUGINS_SETTINGS_CARD_ORDER` 仍保留三包条目（`session-notification: 30`、`cost-panel: 70`、`open-design-mcp: 90`），三包已不读它。这不是注册残留，且 design.md:37 明确该表须活到最后一个包迁完、本 spec 只停止引用——按设计保留，不在本任务处理。
3. 五包新用例的一半判据（按包槽零注册）今天是「恒真」的：它守护的是将来误加第二条路径，不靠变异不会红。判别力来自断言形状（`injectSlots` 全等 + 注册名全等），而不是当前实现的风险点。
4. 「两处读同一份已保存配置」今天没有真实的并存样本（没有任何包同时挂两个入口），故 C4 只能以「注册项命名空间 = profile 条目 id 的**字面量**」登记：这是当前唯一可执行的正向判据，但不等于实测两处取值一致——后者要等末批前的并存期才能直接观测。C3（只在一处渲染）与 C4（两处同源）因此分列，不用前者当后者的证据。

## 7. 整改（评审后）

评审 `review-3.1.md`：VERDICT REJECTED，唯一阻断项 B1（C4 命名空间断言自证），另有一条承接项 S1（PH 零侧形状偏弱）。

| 编号 | 原发现 | 改法 | 自证 |
| ---- | ------ | ---- | ---- |
| B1-a | 六条新用例写成 `locale: NS`，输入与期望同源，等于自证 | 六处期望改字面量：CP `'heavenzhen999-dsh-cost-panel'`、figma `'heavenzhen999-dsh-figma-mcp'`、gw `'heavenzhen999-dsh-git-worktree'`、OIE `'heavenzhen999-dsh-open-in-editor'`、PH `'heavenzhen999-dsh-prompt-hub'`、ui-plus `'heavenzhen999-dsh-ui-plus'` | M3 见下（变红） |
| B1-b | CP G4 与 ODM / SN 既有 C1 用例靠别处钉值传递 | CP G4 `locale` 字面量；ODM `entry.meta.locale` 字面量；SN `page.locale` 字面量——三条不再依赖跨文件传递链 | 三包套件绿（读数见下） |
| B1-c | ui-plus 全仓无第二处钉值，`NS` 漂移后 192/192 全绿，需求 1.4 零守护 | ui-plus 新用例外加 `expect(NS).toBe('heavenzhen999-dsh-ui-plus')` 作为字面量锚点 | **现在会红**：`expected 'heavenzhen999-dsh-ui-plus-WRONG' to be 'heavenzhen999-dsh-ui-plus'` |
| S1 | PH 的 harness 不记 `inject` 槽名，零侧只滤旧子槽，`plugins.row.config` 可逃逸 | PH 用例零侧改为「配置类槽（旧子槽 / `plugins.bundle.config` / `plugins.row.config`）条目合计 = 1」（比重写 harness 记录槽名更小的改动，且直接咬住第三槽） | 随套件绿；未做独立变异 |

M3 自证（`packages/dsh-ui-plus/src/client/i18n/index.ts` 的 `NS` 改 `'heavenzhen999-dsh-ui-plus-WRONG'`，`cp → 改 → 跑 → cp 回 → md5`）：

```
$ pnpm -C packages/dsh-ui-plus test        # 变异态
 ×  并存校验：聚合子槽恰一条、按包配置槽零注册（同一配置项只在一处渲染）
 FAIL  tests/client/components/settings/register.spec.ts > registerUiPlusSettingsCard（本仓聚合 Tab 子槽） > 并存校验：聚合子槽恰一条、按包配置槽零注册（同一配置项只在一处渲染）
AssertionError: expected 'heavenzhen999-dsh-ui-plus-WRONG' to be 'heavenzhen999-dsh-ui-plus' // Object.is equality
      Tests  1 failed | 191 passed (192)
```

复原核对：`md5sum packages/dsh-ui-plus/src/client/i18n/index.ts` 前后同为 `b54db0dfeee253f5c2cd3a86eb4918e0`（与评审记录同值）；复原后复跑 `192 passed`。

整改后读数（全量套件，逐包）：

| 包 | test | typecheck |
| -- | ---- | --------- |
| dsh-cost-panel | 2040 passed | exit 0 |
| dsh-open-design-mcp | 296 passed | exit 0 |
| dsh-session-notification | 239 passed | exit 0 |
| dsh-plugin-shared | 319 passed | exit 0 |
| dsh-ui-plus | 192 passed（变异态 1 failed） | exit 0 |
| dsh-figma-mcp | 457 passed | exit 0 |
| dsh-git-worktree | 905 passed | exit 0 |
| dsh-open-in-editor | 638 passed | exit 0 |
| dsh-prompt-hub | 535 passed | exit 0 |

格式化与洁净度：`pnpm exec oxfmt` 8 个改动文件 → `Finished in 9ms on 8 files`；`.only` / `.skip` / `it.todo` / `TBD` / `FIXME` / `HACK` / `XXX` 在 8 文件 0 命中；未创建提交。

## Status Report

```
STATUS: READY_FOR_REVIEW
TASK: 3.1 新旧入口并存校验（整改后）
TASK_BRIEF: 断言三个已迁包在聚合子槽注册为零（且不读该槽声明）、五个未迁包的聚合注册仍在、同一配置项只在一处渲染、两处读同一份已保存配置（注册项命名空间 = profile 条目 id 的字面量）；只加校验用例，不改任何 src。
FILES_CHANGED:
  - packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx (+37 用例，locale 期望改字面量)
  - packages/dsh-open-design-mcp/tests/client/components/settings/register.spec.tsx (locale 期望改字面量)
  - packages/dsh-session-notification/tests/client/client-inject.spec.ts (locale 期望改字面量)
  - packages/dsh-figma-mcp/tests/client/components/settings/register.spec.ts (+39/-1，locale 字面量)
  - packages/dsh-git-worktree/tests/client/components/settings/settings-register.spec.tsx (+20，locale 字面量)
  - packages/dsh-open-in-editor/tests/client/client-index.spec.ts (+22，locale 字面量)
  - packages/dsh-prompt-hub/tests/client/index.spec.ts (+24，locale 字面量 + 配置类槽合计=1)
  - packages/dsh-ui-plus/tests/client/components/settings/register.spec.ts (+24，locale 字面量 + NS 钉值断言)
REQUIREMENTS_CHECKED: 1.2, 1.3, 1.4
DESIGN_CHECKED: design.md:246-247（注册点与槽 key 映射、聚合 Tab 期间仍可用）、design.md:37（聚合面与卡 order 表保留到最后一批）
RED_PHASE_OUTPUT: 首轮：变异摘掉 ui-plus 聚合注册 → 新用例红（expected [] to deeply equal [ 'heaven.plugins.settings.item' ]，7 failed | 185 passed）。整改后：M3（ui-plus 的 NS 改 '…-WRONG'）从「192/192 全绿」变为 **1 failed | 191 passed**，报 `expected 'heavenzhen999-dsh-ui-plus-WRONG' to be 'heavenzhen999-dsh-ui-plus'`；复原 md5 b54db0dfeee253f5c2cd3a86eb4918e0。
TESTS_RUN:
  - pnpm -C packages/dsh-cost-panel test → 2040 passed
  - pnpm -C packages/dsh-open-design-mcp test → 296 passed
  - pnpm -C packages/dsh-session-notification test → 239 passed
  - pnpm -C packages/dsh-plugin-shared test → 319 passed
  - pnpm -C packages/dsh-ui-plus test → 192 passed（变异态 1 failed）
  - pnpm -C packages/dsh-figma-mcp test → 457 passed
  - pnpm -C packages/dsh-git-worktree test → 905 passed
  - pnpm -C packages/dsh-open-in-editor test → 638 passed
  - pnpm -C packages/dsh-prompt-hub test → 535 passed
  - 上述 9 包 typecheck 全部 exit 0
  - pnpm exec oxfmt <8 个改动文件> → Finished in 9ms on 8 files
CONCERNS: 五包确仍全走聚合面、三包无残留注册；PLUGINS_SETTINGS_CARD_ORDER 三包条目为设计保留的死条目（design.md:37）；C4 无并存样本，正向证据 = 命名空间字面量钉死（ui-plus 的 NS 漂移现在会红），两处取值一致性仍须留给末批前的并存期实测。
EVIDENCE: 新用例与整改点：CP settings.spec.tsx G4 / ODM register.spec.tsx「注册进 plugins.bundle.config」/ SN client-inject.spec.ts G1b / figma register.spec.ts / gw settings-register.spec.tsx / OIE client-index.spec.ts / PH index.spec.ts / ui-plus register.spec.ts；M3 红日志见 §7；各包读数见 §3 与 §7；五个未迁包 src 目录 git status 为空，ui-plus i18n 文件 md5 与评审记录同值。
```
