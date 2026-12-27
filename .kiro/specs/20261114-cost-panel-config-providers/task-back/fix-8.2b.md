---
STATUS: READY_FOR_REVIEW
TASK: 8.2 浮层让位给详情（整改轮 2）
RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0
EVIDENCE: task-back/fix-8.2b.log
---

## 变更摘要

评审的 6 项全部处置完毕，全部未提交（`tasks.md` 零改动，`git diff -- tasks.md` 无输出）：

- **B1（Blocker）已修**：落点描述按事实就地改写，文档与上轮回执各改一处，不留新旧两套说法。
- **S2 已修**：`optionalService` 删掉 `as unknown as { get?: ... }` 中转，直接用 `ctx.get(name)`，typecheck 实测 RC=0。
- **S1 已修**：用例名/注释改到当前注入面，补 `openSettings` 正向断言；三条 `undefined` 断言原样保留，未放宽。
- **S4 / S5 / S6 已登记**：`docs/limits/cost-panel.md` 各新增一条，不改行为。
- 六项门禁最终态全绿（50 files / **1305 passed**）；两条变异各在同一用例上红成 `AssertionError`，还原后 `cmp` 逐字节一致。

目录：§1 B1 ｜ §2 S1 ｜ §3 S2 ｜ §4 S4/S5/S6 ｜ §5 改动文件 ｜ §6 变异与还原 ｜ §7 未做事项

## §1 B1 — 落点描述按事实改写（必修项，已改）

**事实**：`pluginNavigation.openBundle(pkg)` 打开的是**侧栏「插件」主面板里该包的详情页**；该页只渲染
`plugins.detail.actions|badge|section`，DSH 与本包都无人注册；本包实例列表卡注册在宿主席位
`settings.plugins.tab`（**Settings 面板**内）。故原句「实例列表那张卡就在该页」「不必再按插件名找一遍」是假的。

**改后落点表述（`docs/limits/cost-panel.md:49`，逐字）**：

> **具体行为**：点击后进入**侧栏「插件」主面板 → 该包（`@heavenzhen999/dsh-cost-panel`）的详情页**。该详情页**不含本包实例列表**——它只渲染宿主提供的 `plugins.detail.actions` / `plugins.detail.badge` / `plugins.detail.section` 三个槽，DSH 与本包都没有向其中注册；本包的实例列表卡注册在**插件设置卡**里，宿主席位是 **Settings → Plugins →「Heaven 插件」页签**。**后果（据实登记，不美化）**：用户点「前往设置」后**还需要自己再进 Settings 的插件页签**才能看到实例列表——这就是按钮文案「设置」的落差，落点比文案多一层；本包也不打开设置面板本身。

同条标题也改成「…把用户带到侧栏「插件」主面板里本插件的详情页（该页不含实例列表）…」。
其余既有措辞全部保留：服务缺席时点击无反应（不抛错、不降级成别的面板、不改任何实例配置）、
`data-static="true"` 静态回落、不修的理由（该落差需宿主侧新增「打开设置并定位页签」的服务才能消除）、
D5/D6/D7/D10 的用例指向。`task-back/fix-8.2.md` 的第 18 行摘要与 §3 第 1 条同口径就地改写（log §3 末两行）。

**同源顺带修正**：同文件 47 行原写「生产侧 `src/client/index.ts` 只传 `{ getStore }`」——8.2 接线后该句已不成立，
改为「只传 `{ getStore, openSettings }`（后者是 8.2 接的设置导航口，与读数无关），`quotaOf` 本身仍缺席」，
并把该条里指向用例名的「生产接线（7.2）」同步为「生产接线（7.2/8.2）」。这是同一事实的失实句，不改语义。

## §2 S1 — 用例名/注释/断言改到当前注入面（已改）

`tests/client/client-inject.spec.ts:332`：

- 用例名：`生产接线（7.2）: 面板注入面只带 getStore，…` → `生产接线（7.2/8.2）: 面板注入面带 getStore 与 openSettings，读数取自 store 快照`。
- 注释块：写明注入面现在是 `{ getStore }`（7.2）+ `openSettings`（8.2），并说明 `quotaOf` 的 `undefined` 断言是「还没接」的反向钉值、不是已废弃旧面。
- 类型面加 `openSettings?: unknown`；**新增正向断言** `expect(typeof face.openSettings).toBe('function')`（:351）。
- **未放宽**：`expect(face.quotaOf).toBeUndefined()` / `getCardConfig` / `getTier` 三条原样保留（现状确实都没接，见 `panels/register.ts:99-102` 的注入面只有三键条件展开）。

## §3 S2 — `optionalService` 去掉不必要的强转（已改）

```ts
function optionalService<T>(ctx: ClientContext, name: string): T | undefined {
  return ctx.get(name) as T | undefined
}
```

`ctx.get` 是 `@deepseek-ai/cordis` 的正式读取口（`reflect.d.ts:11-16`：「Read a service from the store **without
the inject requirement**」「returns the service value, or `undefined` when not (yet) provided」），与官方
`ui-entry-customization` 的用法一致。语义不变：缺席 → `undefined` → 调用方降级（`openSettingsSurface` 的 `?.`）。
doc 块同步改写（不再提 `unknown` 中转）。`optionalService` 是唯一调用点，无第二处强转。typecheck 实测 RC=0。

## §4 S4 / S5 / S6 — 各登记一条（不改行为）

`docs/limits/cost-panel.md` 的「已知功能缺口（不修的理由）」区新增三条（:52 / :53 / :54）：

- **S4**：「手动刷新现为全量，单家刷新入口随旧卡删除」——详情脚「刷新余额」接 `refreshNow()`（全量、纯读，D9 钉住）；`refreshProvider` 能力仍在（`src/client/behaviors/store.ts:88,272`、`src/behaviors/balance-scheduler.ts:140,491`），当前无界面入口；按实例刷新归 9.1，并明确提醒「本版没有单家刷新按钮」。
- **S5**：「详情弹层 `z-index: 40` 是与同包弹层对齐的新口径，不是旧浮层的 990」——`.overlay` 40 与凭据弹层、新增实例弹层同值（三处 CSS 实测均 40）；旧不变量「低于模态 1000」仍满足、「高于 100 级提示层」不再满足；`.overlay` 是 `fixed; inset: 0` 整屏遮罩，不参与侧栏层叠上下文，故不被压住；D4 只钉 `<1000` 与同值，不钉真实顺序。
- **S6**：「详情弹层缺焦点管理」——`role="dialog"` 已声明（`instance-dialog.tsx:279`），无焦点陷阱 / 无 `aria-modal` / 关闭不归还焦点；旧浮层本来也没有，故不是 8.2 删掉的既有能力，作 a11y 已知缺口登记，建议 8.3 补。

## §5 改动文件清单（本轮）

修改（3 + 2 份回执）：

- `docs/limits/cost-panel.md` —— B1 落点句 + 同条标题；S4/S5/S6 三条新增；47 行同源失实句与用例名引用修正。
- `packages/dsh-cost-panel/src/client/index.ts` —— 仅 S2：`optionalService` 函数体 + 其 doc 块。
- `packages/dsh-cost-panel/tests/client/client-inject.spec.ts` —— S1：用例名、注释块、类型面、+1 正向断言。
- `task-back/fix-8.2.md` —— B1：第 18 行摘要 + §3 第 1 条就地改写。
- `task-back/fix-8.2b.md` / `fix-8.2b.log` —— 本轮回执与证据。

未触碰：`tasks.md`（`git diff` 空）、8 个 `D` 删除、其余 8.2 代码与用例、`src/client/` 目录结构、i18n 文案
（本轮无新增文案）。未 `git add` 任何 `.log`，未 commit。

## §6 变异实验与还原证明

| # | 变异点（`src/client/index.ts` 的 `registerSidebarPanel` 调用） | 红掉的用例 | 判定 |
|---|---|---|---|
| M1 | 删去 `openSettings` 键（模拟导航口没接上） | `client-inject.spec.ts:332` 生产接线（7.2/8.2） | `AssertionError: expected 'undefined' to be 'function'`；`Test Files 1 failed \| 49 passed`、`Tests 1 failed \| 1304 passed` |
| M2 | 加回 `quotaOf: () => 'mutant-quota'`（模拟 9.1 读数投影被提前接上） | 同一条用例 | `AssertionError: expected [Function quotaOf] to be undefined`；`Tests 1 failed \| 1304 passed` |

还原：每次 `cp /tmp/mut-8-2c/index.ts.bak → src/client/index.ts`，随后 `cmp` 逐字节验证：
`RESTORE_M1_BYTE_IDENTICAL`、`RESTORE_M2_BYTE_IDENTICAL`（见 log §2）。还原后按六项门禁重跑一遍，
最终态 `TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0`（log §1）。全程未用 `git checkout/restore/stash/reset`。

## §7 未做事项

1. 评审 B1 修法第 3 点（在 `plugins.detail.actions` 槽注册「打开设置」按钮，让落点真正可用）**未做**——属另立一票的宿主面能力，不在 8.2 范围；本轮只按票面把事实登记准确。
2. 评审 **S3**（`docs/standards/1-client-locales与样式.md:60`、`1-client-组件形态.md:48` 的负例仍指向已删文件）**未做**——本轮整改清单只含 B1/S1/S2/S4/S5/S6，且文件面约束里不含 `docs/standards/`；需控制器另行派票。
3. S6 只登记，未补焦点管理；`instance-dialog` 行为本轮零改动。
