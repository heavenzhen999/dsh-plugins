---
STATUS: APPROVED
TASK: 4.1
RC: 0
EVIDENCE: task-back/review-4.1.md
---

# review-4.1 — 入口接入模型目录注入与三值门控（对抗评审）

- 基线：`1462657e`（工作区未提交）
- 事实来源：`git diff -- packages/dsh-ui-plus` + `git status --porcelain -uall`；证据 `task-back/impl-4.1.log` / `impl-4.1.md`
- 实际改动面（3 个）：`packages/dsh-ui-plus/src/client/index.ts`（+163/−48 行）、`packages/dsh-ui-plus/tests/smoke.spec.ts`（+283/−? 行）、`task-back/impl-4.1.md`（回执）
- 无新增未跟踪文件（`-uall` 仅 3 条），无删除文件

## Review Verdict

- VERDICT: APPROVED
- TASK: 4.1 入口接入模型目录注入与三值门控
- MECHANICAL_RESULTS:
  - Tests: PASS — `pnpm -C packages/dsh-ui-plus test -- --maxWorkers=1`，GREEN 段 `14 passed (14)` / `203 passed (203)`，RC=0；RED 段 `4 failed | 199 passed (203)`，RC=1，失败原因为功能缺失。证据新鲜：`impl-4.1.log` mtime 19:04:51 晚于最后代码改动 `index.ts` 19:04:32 与 `smoke.spec.ts` 19:03:52，按本仓「证据产生于最后一次代码改动之后」判据有效，未重跑。
  - TBD/TODO grep: CLEAN — 两个改动文件对 `TBD|TODO|FIXME|HACK|XXX` 零命中。
  - Secrets grep: CLEAN — 无新增硬编码密钥/凭据。
  - Static checks: PASS — `typecheck` RC=0；`build` RC=0（`lib/client.js` 93.83 kB）；`oxlint --deny-warnings` 0 warnings / 0 errors；`oxfmt --check` RC=0。
  - Boundary: WITHIN — 仅动 `src/client/index.ts` 与 `tests/smoke.spec.ts`；未碰 `src/shared/config.ts`、`src/behaviors/config.ts`、设置卡、文案、`tasks.md`。
  - Boundary audit: CLEAN — `_Boundary: BadgeSlotGate` 内；session id 面零改动（diff 的 `+` 行中唯一 sid 出现处是测试断言 `session-id-badge` 仍在，属守护而非改动）。
  - RED phase: VERIFIED — `impl-4.1.log` 第 1 段：`4 failed | 199 passed (203)`，失败点与新行为一一对应（旧入口不传 `mode` 故子会话照常渲染、不问目录服务故缺服务仍注册、不传读表器故取不到显示名）。

## FINDINGS

### 判据逐条核实（父控制器点名九项）

1. **依赖作用域注入语义 — 符合**。`index.ts:161-195` 的 `mountModelBadge` 只经 `injectSeam.inject(['modelDirectories'], mountModelBadge)` 进入（`index.ts:192-195`）；静态白名单仍是 `slots`/`locale`/`configForms`（`INJECTABLE_SERVICES` 未改）。样式修正（第 3 步 `installUiPlusStyles`，`index.ts:284`）与设置卡注册（第 6 步）均在注入作用域之外的顶层执行，缺目录服务时二者不被连坐。服务缺失时 `readCatalog` 兜底空目录且 `apply` 不抛（`index.ts:98-107`），fake ctx 的 `inject` 替身对「服务缺席」直接 `return` 不执行回调，与 cordis 语义同向。
2. **门控判据 — 严格符合**。`index.ts:167`：`switches.enabled && switches.modelBadge !== 'never'`，未见 `||` 或额外允许项。三种显示方式 × 总闸两态：`always`/`mainOnly` + 开 → 挂（`smoke.spec.ts:426` 用例「三种显示方式在槽内的注册结果」）；`never` + 开 → 零注册；`always` + 关 → 不挂（`smoke.spec.ts:315` 旧用例「总闸关闭时两枚都不挂」）；`mainOnly` + 关 → 不挂（新增用例「总闸关闭不挂，翻回后按原值重挂」）。`never` + 关 未单测，但 `never` 在开关开时已不挂，逻辑上无独立风险。
3. **摘挂只在取值翻转时 — 符合**。复用 `gateBadgeSlot`（`index.ts:229-251`）的 `mountedValue` 布尔比较，`enabled === mountedValue` 即 `return`，不重注册；scope 每次快照广播都走 `mount()` 但同值不动作。用例「显示方式改为『仅主会话』后不重挂」（`smoke.spec.ts:546` 起）以 `headerMounts(injected)` 前后相等断言「不重挂」，未漏同值路径。
4. **槽内注册结果可观察 — 符合**。新用例断言的是 `modelBadgeIds(registered)` 的 **id 数组**（`always`/`mainOnly` → `['model-badge']`，`never` → `[]`），不是布尔；缺服务用例断言 `['model-badge']` 为空而 `session-id-badge` / `ui-plus` 仍在。
5. **目录读取器与订阅器都传入 — 符合且被证据覆盖**。`index.ts:176-186` 同时透传 `readCatalog`、`subscribeCatalog`（均来自 `createCatalogAccess` 的稳定引用）与 `mode`。用例「入口把目录读取器与目录变化订阅器接到徽章上」先断言渲染出目录显示名（`DeepSeek 官方`/`DeepSeek Chat`，证明读表器接通）、`fake.requested` 含槽 props 的 `sessionId`（证明按会话取值），再 `fake.catalog.push(...)` 断言徽章自愈为「官方改名/对话模型」（证明订阅器接通）。两项缺一即该用例失败，具有区分力。
6. **客户端 bundle 边界 — 符合**。`grep -rn 'behaviors/config' packages/dsh-ui-plus/src/client/` 零命中；本票新增 import 仅 `./badge/contracts.ts` 的类型与既有 `../shared/config.ts`。新增类型面全部为本地结构声明（`InjectSeam`/`UiPlusInjectedScopeLike`/`ModelDirectoriesLike`/`ModelDirectoryHandleLike`/`ModelDirectoryStoreLike`/`CatalogAccess`，`index.ts:104-172` 区段），未新增平台类型包 import。build 产物 `client.js` 93.83 kB 未见 schemastery 膨胀迹象。
7. **不越界 — 符合**。session id 面的配置键（`showSessionIdBadge`）、设置卡行、文案键、槽内 sid 条目全部未动；`index.ts:5b` 段仅注释改为「本 spec 范围外的遗留面（4.2 整条下线）」。测试中 `expect(... 'session-id-badge' ...)` 是守护断言，证明 4.1 未顺带误删。
8. **顺手项已做 — 符合**。`smoke.spec.ts:259` describe 标题与 5 条 it 编号由旧 `5.1–5.4 / 5.6` 刷为 `3.1 / 3.4 / 3.6`（diff 逐行可核），session id 面标为「4.2 下线」；`git diff` 中删除的 5 条 it 全部为同一批标题改写，无断言删除（`grep -cE '^- +expect' = 0`）。
9. **既有用例未减少或放宽 — 符合**。`25 tests`（旧 19 + 新 6），全包 203 = 基线 197 + 6；无 `-` 断言行、无 `skip`/`todo` 新增。

### 非阻断发现

- **Suggestion（资源释放）**：`createCatalogAccess` 内 `stores.set(store, store.subscribe(notify))`（`index.ts:93-96`）保存的 disposer 从未调用，注入作用域/fiber reload 后旧 store 仍持有指向已废弃 `listeners` 的 `notify` 闭包。建议把各 store 的 `unsubscribe` 收进 `injected.effect` 的 disposer 一并释放（当前泄漏量级小：每 fiber reload 每会话一次，且 listener 集合已空，不影响行为）。
- **Suggestion（用例措辞与证据对齐）**：用例「显示方式改为『仅主会话』后不重挂也即时生效」（`smoke.spec.ts:546` 起）的重渲染由测试自身 `view.rerender(props)` 提供；生产路径上 scope 变更只驱动门控判断（同值不重挂），并不驱动徽章重渲染——徽章 `mode` 依赖宿主对槽的下一次渲染。用例证明「不重挂 + 重渲染即取新值」成立，但标题的「即时生效」略超证据。建议改述为「重渲染后立即按新值生效（不重挂）」，或在 7.2 完成断言里补一条真实宿主下的观察点，避免 5.2 的「即时」被默认为已证。
- **Suggestion（静默降级）**：`mountModelBadge` 在 `typeof injected.effect !== 'function'` 时直接 `return`（`index.ts:162`），无任何可诊断痕迹；若宿主方言的回调参数不含 `effect`，徽章会静默不挂且全套仍绿。建议至少留一处可观测痕迹或由类型面对齐保证。
- **FYI**：`impl-4.1.md` 的 `EVIDENCE` 写成仓根相对路径（`.kiro/specs/.../impl-4.1.log`），按 kiro-heaven-custom 应为 spec 相对路径（`task-back/impl-4.1.log`）。不影响裁决。
- **FYI**：`src/client/index.ts:25` 仍有既有的 `import type { ClientContext } from '@deepseek-ai/dsh-client-runtime/client'`（基线 `1462657e` 已存在，本票未新增；type-only，且该包在 devDependencies）。若「不得 import 平台类型包」按字面从严适用于全包，属独立口径修订，不在本票边界内。

## REMEDIATION

无（APPROVED）。上列 Suggestion/FYI 不构成接受前必修项，可在 4.2 或 7.2 收尾时顺带处理。

## SUMMARY

入口已把模型徽章整段移入 `ctx.inject(['modelDirectories'], …)` 依赖作用域并严格按「总闸开且显示方式不为不显示」门控，目录读取器与订阅器双双透传且有可观察用例佐证，边界内无越界、无占位标记，证据新鲜且全绿，予以放行。
