---
STATUS: DONE
TASK: 4.1
RC: targeted=0 typecheck=0 lint=0 fmt=0 full-package=1
EVIDENCE: task-back/impl-4.1.log, task-back/impl-4.1-red.log
---

# 任务 4.1 评审回执

评审对象：`_Boundary: ClientCompositionRoot_`、`_Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 6.2, 6.4, 6.5_`、`_Depends: 2.3, 2.4, 3.2, 3.3_`。改动集为 4 个 tracked 文件、零暂存零提交（HEAD 仍为 `cc30c66`，`tasks.md` 的 4.1 行仍为 `- [ ]`，由控制器置勾）：`src/client/index.ts`（+57/−13，271 行：OR 挂载门、`readSettings`/`settingsSource` 接线、`SettingsScopeOf` 收敛）、`src/client/components/menu/session-menu-contribution.ts`（+6/−9，`DEFAULT_SETTINGS` 改引 `CONFIG_DEFAULTS`）、`tests/client-index.spec.ts`（23 例）、`tests/client/components/menu/menu-service-integration.spec.tsx`（8 例）。`git status --porcelain` 其余未跟踪项全为 `.kiro/specs/**` 规格产物与 `task-back/*`。

## Review Verdict
- VERDICT: APPROVED
- TASK: 4.1
- MECHANICAL_RESULTS:
  - Tests: PASS（本票面独立复跑 `pnpm -C packages/dsh-open-in-editor exec vitest run tests/client-index.spec.ts tests/client/components/menu/menu-service-integration.spec.tsx --maxWorkers=1` → RC=0，`Test Files 2 passed (2)` / `Tests 31 passed (31)`；`pnpm -C packages/dsh-open-in-editor typecheck` → RC=0，仅 `$ tsc --noEmit`。全包 `pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` → RC=1，`1 failed | 39 passed (40)` / `2 failed | 773 passed (775)`，2 条红点全在 `tests/locale-meta.spec.ts`，为 4.2 改描述引入的既有红点，见发现 5）
  - TBD/TODO grep: CLEAN（4 个改动文件 0 命中 TBD / TODO / FIXME / HACK / XXX）
  - Secrets grep: CLEAN（无 key / token / secret / password 字面量；新增内容只有挂载门、设置读取闭包与断言）
  - Static checks: PASS（`pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings` 4 文件 RC=0、0 诊断；`pnpm exec oxfmt --check` 4 文件 RC=0。运行时敏感面抽查：`src/client/index.ts` 对 `ClientContext`、`ContextMenuObservableSnapshot`、`SessionMenuSettings`、`WorkspaceMenuSettings`、`ConfigValues` 全为 `import type`，新增值导入只有 `CONFIG_DEFAULTS`（`src/shared/config.ts` 为纯常量模块，无副作用）；`readEditorPreferences` / `readShowCopyDirectory` / `settingsObservableSource` 全是 1.4 已落地的值导出，未新增运行时依赖）
  - Boundary: WITHIN（4 个文件。`session-menu-contribution.ts` 在字面 boundary 之外，改动为 2.3 评审发现 1 的公开建议（`DEFAULT_SETTINGS` 两开关默认值改引 `CONFIG_DEFAULTS`）在本票的落地，含同源化的偏好字段；行为值不变，无新增耦合。未改共享包、host、官方插件、`docs/**`、`README*`、`src/client/components/menu/register.ts`、两个贡献的接线面、`tasks.md`）
  - Boundary audit: CLEAN（挂载门、`readSettings`、`settingsSource`、设置卡注册点全部留在 `src/client/index.ts`；贡献侧仍只做「读设置 → 门判定 → 路径解析 → 探测 → 交构造器」，`readSettings`/`settingsSource` 是 2.3/2.4 已批准的可选依赖字段，本票只做填充而非改契约。未跨相邻边界制造隐藏依赖：设置卡包装仍由 3.2 的 `registerSettingsCard` 内部闭合，组合根只保留既有单次 `ctx.effect(() => registerSettingsCard(ctx), …)`（`index.ts:174`），无第二处调用、无二次包装，符合 review-3.2 发现 4 与 review-3.3 发现 7 的约束。任务本身不是集成任务，但也未伪装成集成任务：未把下游（会话/工作区/卡片）语义推入组合根，只做读值与门控）
  - RED phase: VERIFIED（`impl-4.1-red.log` 首段：实现前同命令 RC=1、`Test Files 2 failed` / `8 failed | 22 passed (30)`，失败文本全为旧形状 `expected [ 'openWith', 'copy-path' ] to deeply equal [ 'openWith' ]` 与 `[ 'editor:zed', … ]`；与本票两项行为变更（顶层复制行、OR 门）逐条对应，非空壳证据）
- FINDINGS:
  1. （Suggestion，不阻断）`DEFAULT_SETTINGS` 改引 `CONFIG_DEFAULTS` 后，`preferences` 直接指向共享且**未冻结**的数组（`session-menu-contribution.ts:67-72` → `src/shared/config.ts:16-21` 的 `editorPreferences: [] as readonly EditorPreference[]`），原实现里 `EMPTY_PREFERENCES = Object.freeze([])` 的冻结护栏与「共享只读实例」注释一并消失。方向是对的（消除第二份默认值真源），当前无实际变异路径（`resolveEditorPreferences` 已声明不改输入，`register.ts:94,104` 另有一个冻结空数组），但共享给 schema 默认值、卡初始草稿与菜单缺省三处的数组失去写保护，任一处未来误改会污染全局默认。建议在 `src/shared/config.ts` 把 `editorPreferences` 冻结（或在本文件 `Object.freeze(CONFIG_DEFAULTS.editorPreferences)` 后引用）。
  2. （Suggestion，不阻断）工作区贡献的 `observe` 是否含设置源没有直接断言：会话侧有 `expect(observe).toHaveLength(3)` 三源锁（`client-index.spec.ts:727`），工作区侧只有集成用例的间接证据（`menu-service-integration.spec.tsx:870` 起「只关工作区开关仍保留复制行贡献」能证 `readSettings` 已接线——漏接线时贡献会回落到 `CONFIG_DEFAULTS` 两开、该断言必红）。review-2.4 发现 1 要求的两件事（接线可观察断言 + 复制行仍在）只落实了第二件。补一条 `activeFor('workspace')` 的 `observe` 源数断言即可，属加固项。
  3. （FYI）任务卡第 2 条「设置卡注册传入包装 scope 与草稿控制」在代码里不是组合根动作：包装与 `draftControl` 注入在 `settings/register.ts:56-82` 内部闭合（3.2/3.3 已交付），组合根保持单次 `registerSettingsCard(ctx)` 调用（`index.ts:174`）。这与 design「ClientCompositionRoot」（`design.md:647`）的措辞有表述差，但按 design 的**意图**（保存经包装 scope、卡拿同一草稿控制）已满足，且避免 3.2 发现 4 记的「包装后的 ctx 是新对象、去重键按身份失效」风险被二次触发。核实为唯一调用点，不构成静默替换。
  4. （FYI）`menu-service-integration.spec.tsx` 的 7 条断言改写形式上是 4.3 的测试面（`_Boundary: dsh-open-in-editor tests_`），但由 review-2.3 发现 2 与 review-2.4 发现 4 显式交接给 4.1 并附「改写不删除」条件；本票按条件执行：用例数 30 → 31（client-index 22→23 新增 1 例、集成保持 8 例），无删除、无 `skip`，改写方向与两票的附加要求逐条对齐（顶层 `['openWith','copy-path']`、编辑器行移入 `openWith.children`、挂载门拆成「入口关且复制关 → 整块消失」+「复制行开 → 贡献仍在」）。
  5. （FYI）全包 RC=1 的 2 条红点归属核实为 4.2 引入、非本票：`tests/locale-meta.spec.ts` 期望串仍是旧 `meta.description`（该文件自 7c0a59b 未改，`package.json` 由 5eb5049 改描述）；构造性依据为本票 4 个文件不含 `package.json`/locale 元数据、用例只 import 设计值与包清单；事件性依据为 review-3.3 发现 5 在 4.1 开工前已把这 2 条计入基线（当时 10 条红点之一）。承接方 4.3，回执已如实登记。
  6. （FYI）跨面顺序分叉在用例注释与断言中显式区分：贡献侧子项按 `resolveEditorPreferences` 的生效顺序（未写偏好 = 名册顺序，`menu-service-integration.spec.tsx:576-586` 用 `EDITOR_ORDER` 推导），跨插件服务面仍按服务端顺序。这是 design 的已批准边界（`design.md:43` 明确 `OpenInAppMenu` 的 props/服务面在界外，需求 6.2 只要求行为不变），非本票漂移；待 5.1 的跨任务一致性核对确认「测试标题从『同列表/顺序』改为『同列表子集』」与文档表述无矛盾（`impl-4.1.md` 承接与待办第 2 条已留档）。
  7. （FYI）生命周期语义核对：OR 门只决定挂/摘，`mountedEnabled` 记录 OR 结果而非单开关值（`index.ts:206-213`、`236-243`），细粒度开关变化不重挂、由 `resolve` 现取快照承接；这正是 design「菜单解析与分隔线」的关键决策（`design.md:200`）与需求 4.3 的实现形态，且避免了宿主 keyed 槽的重复 id。观察源侧 `settingsObservableSource` 为 identity 直通（`menu/register.ts:111-115`），宿主 `SettingsScope.getSnapshot` 契约保证「下次变更前引用稳定」（1.4 评审已据 `dsh-client-runtime` 类型交叉验证），无 `useSyncExternalStore` 抖动风险。
- REMEDIATION: 无（本票通过）。发现 1 / 2 为可选加固，可在 4.3 一并处理或留作后续；发现 3 / 4 / 5 / 6 为规格表述差异、交接边界与承接事项的留档，不阻断置勾。
- SUMMARY: 两个贡献的挂载门改为 OR、`resolve` 经 `readSettings` 现取最新快照、`observe` 并入设置源、设置卡保持早退前单次注册；9 条需求均有可观察断言承载，31/31 目标用例与 typecheck 独立复跑通过，全包仅余 4.2 引入、4.3 承接的 2 条 locale-meta 红点，未溢出边界。

## 证据明细

- 独立复跑命令与 RC（评审时点 00:31 之后，晚于 4 个源文件最后改动 00:28:12 与证据 00:29:13，新鲜度成立）：`vitest run tests/client-index.spec.ts tests/client/components/menu/menu-service-integration.spec.tsx --maxWorkers=1` → RC=0（2 文件 / 31 用例）；`typecheck` → RC=0；全包 `test -- --maxWorkers=1` → RC=1（`2 failed | 773 passed`，红点清单见发现 5）；`oxlint --deny-warnings` 4 文件 → RC=0；`oxfmt --check` 4 文件 → RC=0。
- 需求逐条落点（行号取当前工作区）：
  - 4.1 `showMenuItems` 收窄为只控会话入口：门 `readSessionSettings()`（`index.ts:184-188`）→ `enabled = openEntry || copyEntry`（`:207-208`）；贡献侧 `openEntry` 只喂父项、`copyEntry` 只喂顶层复制行（`session-menu-contribution.ts:108,117-128`）；用例「设置变化只重解析不重挂」（`client-index.spec.ts:819`）断言 `['openWith','copy-path'] → ['openWith'] → ['copy-path']` 且 `registrations` 恒 3。
  - 4.2 `showWorkspaceMenu` 收窄为只控工作区入口：`index.ts:189-193`、`:237-238`；`workspace-menu-contribution.ts:83-85,94-95`；用例「工作区 OR 门：只关工作区开关仍保留复制行贡献」（`menu-service-integration.spec.tsx:870`）断言 `['copy-path']` 且 `separatorBefore` 为 true。
  - 4.3 三开关互不影响：`client-index.spec.ts:522`（连续切换不撞重 id、活动贡献与 OR 门一致）、`:819`（只改复制行不生新注册，`sessionRecord.dispose` 未调用）。
  - 4.4 全关时注销贡献、设置卡仍可访问并可重新开启：`client-index.spec.ts:593-625`（`registrations` 归零、`cardInject` 仍在、重开两贡献恢复）、集成用例同段（`:929-941` 三开关 `aria-checked` 全 `false`、点击点位 `showMenuItems`、回开后贡献与 resolve 恢复）。
  - 4.5 缺省与未就绪按默认开启：读取面 fail-open（`menu/register.ts:42-105`，`status !== 'ready'` 视同无值），门在快照未就绪时仍挂载（`index.ts:207-208` 取默认 `true`）。
  - 4.6 标签与恢复默认：3.3 已交付字段表与卡；本票只保证注册点未变（`index.ts:173-174`）。
  - 6.2 跨插件服务出口与官方共存不变：`components/menu/service.ts`、`open-in-app-menu.tsx` 零改动；「同 order 500 的官方风格贡献与本包会话贡献同时注册」用例仍绿（集成文件末段，关会话步骤已按 OR 门补 `showCopyDirectory: false`）。
  - 6.4 宿主菜单扩展缺席 fail-open：`contextMenusOf` 判空 + `ctx.inject(['contextMenus'])`（`index.ts:262-270`）未动；「服务缺失 / 服务残缺」既有用例仍绿。
  - 6.5 摘除/重挂与幂等注销：两个 effect 的清理函数先 `stop()` 再 `disposeContribution?.()`（`:224-229`、`:253-258`），贡献侧 `disposed` 门（`session-menu-contribution.ts:150-154`、`workspace-menu-contribution.ts:110-114`）；「卸载清理幂等」用例仍绿。
- 契约逐字核对：`SettingsScopeLike` 由恒等交叉收敛为 `SettingsScopeLike<T>`（`index.ts:53`）后仍含 `getSnapshot` + `subscribe`（`menu/register.ts:31-34`），与宿主 `SettingsScope` 窄面一致；`settingsObservableSource(scope)` 返回值形状与 `ContextMenuObservableSnapshot` 一致（`:111-115`）；`SessionMenuSettings` / `WorkspaceMenuSettings` 字段名与 2.3 / 2.4 已批准契约一致，本票只是新增读取闭包，未改字段。
- 判别力抽查：`client-index.spec.ts:819` 同时锁「不重挂」（`registrations` 恒 3、`dispose` 未调用）与「重解析」（resolve 输出随快照变化），任一实现退化成「按开关重挂」或「resolve 读注册期缓存」都必红；`:593` 把「全关仍可访问设置卡」锁成 `injectCalls` 与 `cardInject.factory()` 双证据，删掉早退前注册即红；`:727` 的 `observe` 三源断言把「设置源并入观察」钉住，删掉 `settingsSource` 立即变 2 源。集成用例 `:870` 三步 `setValue` 分别对应「只关入口」「全关」「只关复制行」，把 2.4 发现 4 要求的拆分逐条覆盖。
- 边界核对：`git status --porcelain` 只有上述 4 个 `M` 与 `.kiro/specs/**` 的未跟踪文件；`tasks.md` 未改、无提交、无暂存；未触碰 `packages/dsh-plugin-shared/**`、`src/host/**`、`docs/**`、`README*`、官方 `open-in-app` 与宿主源码。
