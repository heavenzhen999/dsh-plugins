---
- STATUS: CHANGES_REQUESTED
- VERDICT: CHANGES_REQUESTED
TASK: 8.2 浮层让位给详情
REVIEWER: review-8-2
RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0
EVIDENCE: task-back/review-8.2.log
---

# Review — 任务 8.2 浮层让位给详情（整改轮后）

评审对象：`tasks.md` 8.2（含控制器补的第 3 条）、`task-back/impl-8.2.md`、`task-back/fix-8.2.md`，
工作区未提交改动（8 M + 10 D + 2 回执）。只读；变异实验一律 `cp` 备份 / `cp` 还原 / `cmp` 验证。

---

## 1. 删除面（本票最大风险）

### (a) 残留消费点 — 判定：代码面零残留，**文档面两处负例证据未更新**

- `src/`、`tests/`、`scripts/`、`package.json` 的 `exports`/`files`：`balance-footer-card` /
  `balance-row` / `hover-group` / `BalanceFooterCard` / `BalanceHoverGroup` / `BalanceRow` /
  `useAnchoredPosition` / `CLOSE_GRACE_MS` / `panels/anchor` / `panels/tokens` **零命中**
  （`review-8.2.log` §2）；`package.json` 无 `panels/` 子路径导出，无需改 exports。
- `docs/limits/cost-panel.md:50`：有意提及「8.2 删除旧卡」——属沿革说明，非消费点，合理。
- `历史计划归档`：历史计划，按仓库惯例不改。
- **`docs/standards/1-client-locales与样式.md:60`**：实测依据仍写「向 `panels/balance-row.module.css`
  追加 `!important` 报错」「`panels/tokens.ts` 的注释内 1 处 `style={{`」「`balance-row.tsx` 的
  `height: ${CARD_HEIGHT}px` 放行」——三个文件已删，照此复验会失败。
- **`docs/standards/1-client-组件形态.md:48`**：负例写「在 `balance-row.tsx` 内再
  `export function BalanceRowHeader(...)`」——文件已删，负例不可执行。
- 判定：不是代码消费点残留，但**规范落地表的可复验证据随文件删除而失效**，应就地改写
  （Suggestion S3）。

### (b) 既有能力是否被误删 — 判定：无「需求仍要求却无人承接」的能力；一处能力收窄需登记

旧单卡/浮层（`HEAD` 版 399 + 186 + 121 行）承载的行为逐条对照：

| 旧行为 | 需求/设计是否仍要求 | 现状承接 | 判定 |
|---|---|---|---|
| 轮播展示当前成员（5s，多成员） | 需求 5.3 | 新条 `InstanceStripCard` 轮播（`CAROUSEL_MS`），S3/S3b 钉住 | 承接 |
| 双卡同帧滑动动画、hover 描边/阴影 | 无（设计稿是无动画两行条） | — | 视觉简化，非需求项 |
| hover 展开全部可用 provider 浮层 | 需求 5.5 改为「点条开详情」 | `InstanceDialog`（8.1），D1/D8 | 承接（形态替换） |
| 浮层内每行：状态点/名称/更新时间/刷新按钮/进度条或档位/余额/重置时间/三窗 | 需求 6.1 只要求 provider 名、额度类型、额度结论、阈值、最近刷新时间 | 详情弹层按 6.1 逐条给出五项；档位/进度条/重置时间不在 6.1 且设计稿 `detail.html` 未画 | 需求口径内收敛（FYI） |
| 单家刷新 `refreshProvider(providerId)`（行 1 按钮） | 需求 7.4 只要求「定时 + 手动」两类触发，未点名单家粒度；设计稿脚上只有「刷新余额」 | 详情脚「刷新余额」→ `refreshNow()`（D9，全量、纯读）；`refreshProvider` 能力在 store/host 侧**未删**（`store.ts:272`、`balance-scheduler.ts:491`） | **Suggestion S4**：登记「单家刷新入口随旧卡移除，按实例刷新归 9.1」 |
| 空态 gear 占位（旧卡是 div，本不可点） | 需求 5.6 要求给出进入新增的入口 | 新条空态 `<button>` + `onOpenSettings`（D6）；旧卡点击行为本就不存在，无退化 | 承接（且是本票修复的 7.2 退化） |
| `anchor.ts` 定位（fixed + 锚点测量 + 视口 clamp + ResizeObserver） | 无——新弹层是全屏模态遮罩 + 居中 sheet，不需要锚点 | — | 删除合理 |
| rail 窄态首字母圆标 + 角标 | 设计稿无折叠形态 | 7.2 起 `wide=false` 返回 `null`，已登记 `docs/limits` | 既有登记，非本票引入 |
| 首拉 loading 文案（`panelLoading`） | 需求未要求 | 新条按无实例/无数据态渲染 | 7.1/7.2 已定，非本票引入（FYI） |

### (c) 两份删除 spec 覆盖的行为 — 判定：主要行为由 7.1/8.1 的 spec 承接，旧 testid 全集被 D8 反向钉住

- 旧 `panels.spec.tsx`（75 例）覆盖：三态色/阈值、卡面 DOM 契约、轮播与双卡动画、hover 浮层
  几何与层级、刷新按钮、高度/等高、首拉占位、诊断 title。
  - 三态四档、高度 `--dcp-card-h`=48、轮播、无数据不写 0：由 `instance-strip-card.spec.tsx`
    承接（H2/H3、S3/S3b 等）；详情五项：由 `instance-dialog` 的 8.1 spec 承接。
  - 双卡滑动动画、hover 浮层几何（gap/width clamp）、诊断 title：随形态删除，需求未要求。
- 旧 `anchor.spec.ts`（7 例）覆盖的定位钩子已随 `anchor.ts` 删除，无需求承接面 → 合理。
- D8 抄录的 16 个旧 `data-testid` 与被删三文件 `HEAD` 版 `grep` 结果**逐个一致**
  （5 + 9 + 2），且新组件不使用 `data-testid`（走 `data-strip` / `data-dialog-*`）不会误伤；
  反向变异 M2 证明该结构断言会红。

---

## 2. 三条裁决的执行

### 裁决-2（移除 `activeInstanceId`）— 通过

- props 面已恢复：`activeInstanceId`、`data-dialog-active` 在 `src`/`tests` **零命中**（RC=1）。
- `instance-dialog.tsx` 与 `HEAD` **逐字节相同**（`git diff HEAD --stat` 无输出 + `cmp` 通过）。
- D1 已改为「`[data-dialog-item]` id 序列 = `['inst-a','inst-b']`（配置顺序）+ 两段名字文本」。
- 重设计的 M1（`instances={state.instances.slice(0, 1)}`，`sidebar-strip-panel.tsx:157`）实测
  D1 红：`expected [ 'inst-a' ] to deeply equal [ 'inst-a', 'inst-b' ]`（1 failed / 29 passed）。
  → 「弹层只渲染第一个实例」这种真实回归形态可被打红，判别力成立。

### 裁决-3（刷新余额接 `refreshNow`）— 通过，但需登记归属

- D9 断言「恰 1 次 + 不写实例配置」：`refreshNow` ×1；`fetch` / `refreshProvider` / `reload` ×0；
  `instances` 用 `.toBe` 比**同一引用**（改快照也会红）。M6（摘掉接线）→ D9 红（`called 0 times`）。
- 与 9.1 的关系：9.1 要把刷新改为「按实例逐个取数」，`refreshNow` 之后语义会从「全量」变为
  「一轮全部实例」。本票接的是**既有手动刷新口径**，9.1 只需改 store 内部实现、不改详情脚接线
  → 不构成返工债；但 9.1 会引入「按实例各自刷新时间」，届时详情脚按钮文案/语义需再核一次。
  判定：可接受，登记为 S4 的一部分（需在 docs/limits 写明「当前为全量手动刷新，9.1 转按实例」）。

### 裁决-1（`openSettings` → `openBundle`）— 行为可接受，**文档与回执的落点描述失实（Blocker）**

- `docs/limits/cost-panel.md` 已就地改写为具体行为，且写明「服务缺席时点击无反应」。
- D10 钉住「缺席时不抛错、无副作用」：`expect(() => fireEvent.click(empty)).not.toThrow()` +
  `data-static='true'` + 无弹层 + `fetch` 零 + 快照空；M5 使 D7/D10 双红。→ 覆盖成立。
- `client/index.ts` 的 `optionalService<T>` 用 `as unknown as` 中转读服务：
  **不必要**。cordis 的 `Context` 已声明 `get(name: string, strict?: boolean): any`
  （`cordis/lib/types/reflect.d.ts:14-16`），且 `ClientContext = Context`
  （`dsh-client-runtime/lib/types/client/index.d.ts:55`）；DSH 官方自身就用
  `ctx.get('pluginNavigation')?.openList()`（`ui-entry-customization/src/client/index.ts:45`）。
  实测把该函数改成 `return ctx.get(name) as T | undefined` 后 `typecheck` **RC=0**（还原 cmp OK）。
  → 应走正式类型声明；当前写法不算违反 `R-1-CM-TYPE-2`（只禁 `as never`），且同包
  `src/index.ts:275,283` 有同形态先例，故判 **Suggestion S2**。
- **落点描述与事实不符（Blocker B1，见 §6 发现）**：`openBundle(pkg)` 打开的是侧栏
  「插件」主面板（`PANEL_ID='plugins'`，`ui-plugin-manager/src/client/index.ts:83,157-164`）
  的**包详情页**；该页只渲染 `plugins.detail.actions|badge|section` 三个槽，
  而 DSH 仓库与本包都没有向这三个槽注册任何内容（`rg` 只命中声明与渲染）。本包设置卡
  注册在 `heaven.plugins.settings.item`，宿主页签 `settings.plugins.tab`（Settings 面板内）。
  即：**实例列表卡不在被打开的那一页**。`docs/limits/cost-panel.md` 与 `fix-8.2.md` §3 的
  「实例列表那张卡就在该页，不必再按插件名找一遍」是错的（`impl-8.2.md` §未做 1 的
  「用户要多点一层」反而准确）。

---

## 3. 唯一入口 — 通过

- 原 provider 浮层与旧单卡**节点级**不再渲染：D8 结构断言（旧 16 个 testid 命中 0，开弹层
  前后各验一次）；M2 插回 `<div data-testid="cost-panel-balance-overlay" />` → D8 红
  （`expected [ <div> ] to deeply equal []`），证明是「卸载」不是「隐藏」。
- 无第二套详情入口：`InstanceDialog` 只在 `sidebar-strip-panel.tsx` 一处渲染；`onOpenDetail`
  只由条传给本地 `detailOpen`；`register.ts` 的 `SidebarPanelDeps` 不含任何详情打开口。
- 空态入口只剩「前往设置」（需求 5.6），与详情脚共用 `openSettingsProps`。

---

## 4. 层级与关闭约束 — 关闭行为通过；z-index **不是「保持既有」而是形态换挡后的新值**，需登记

**关闭行为**（对照 `HEAD` 版三文件）：
- 旧 `hover-group` 根本没有「关闭」概念（hover 进出 + `CLOSE_GRACE_MS=120` 宽限收起），
  无 `role`、无 `aria-*`、无 `Esc`、无焦点管理（对 `HEAD` 版 `grep 'role=|aria-|focus'`
  只在 `balance-footer-card` 命中 5 处 `aria-hidden` 装饰图标）。
- 新弹层：`role="dialog"` + `aria-label`、`Esc`（document capture）、仅遮罩点击关闭
  （`target === currentTarget`）、内部点击不关、portal 到 `body`——D2/D3 在真实挂载面验，
  M4 使 D2/D3 双红。→ 关闭约束成立。

**z-index（明确结论）**：
- 旧浮层 `990` 的理由是「低于官方模态 1000、高于 100 级提示层（HoverCard/Tooltip/Menu.list）」，
  它是一层**非模态 hover 信息层**，需要盖住 tooltip。
- 新弹层 `40`：与同包 `credential-dialog.module.css:18`、`add-provider-dialog.module.css:27`
  **同值**，且 `< 1000` 成立（D4 钉住 `<1000` + 与凭据弹层同值；M3 改 990 → D4 红）。
- 判定：**不能称为「照搬既有约束」**——旧的不变量实际是「不压住官方模态」+「高于 100 级提示层」，
  新值只满足前者；`40` **低于 100 级提示层**，弹层打开时若侧栏 tooltip/menu（z=100）同时显示，
  会浮在遮罩之上。它不会压住官方设置模态，也不会被侧栏常规内容（z auto）压住
  （`.overlay` 是 `position:fixed; inset:0`）。因此这是「层级语义换挡 + 一个可观察差异」，
  不是「降到会被侧栏压住」。→ **Suggestion S5**：在 `docs/limits/cost-panel.md` 登记
  「详情弹层取 40（与同包弹层同口径），低于官方 100 级提示层」；若要求盖住 tooltip，
  应改 z 或统一走官方 Modal 层，属另一票。
- **a11y（明确结论）**：旧浮层**没有**焦点陷阱／关闭后焦点归还（它是 hover 层，键盘用户
  无法打开），所以「未自创」**不等于丢失既有 a11y 行为**——这条对得上。但新弹层是
  `role="dialog"` 的模态，缺焦点陷阱、`aria-modal`、关闭后焦点归还是**现存缺口**（8.1 遗留，
  本票未恶化也没修）。→ **Suggestion S6**：在 8.3 或后续票补焦点管理，并在 docs/limits 登记。

---

## 5. 测试判别力（D1/D2/D6/D7/D8/D9/D10）

| 用例 | 断的是什么 | 为何非恒真 | 变异可打红 |
|---|---|---|---|
| D1 | 点条 → overlay 进文档；`[data-dialog-item]` 序列 = 配置顺序；两段名字 | 顺序与「全部实例」都可被切片/倒序打破 | M1 → 红（1 failed） |
| D2 | Esc 关闭：overlay 消失、条仍在、`fetch`/`refreshNow` 零、快照相等 | 关不上即红；顺手写配置也会红 | M4 → 红（2 failed，含 D3） |
| D6 | 空态 `data-static='false'` + 点击 `openSettings` ×1 | 未接线即红 | M5 → 红（D7/D10 同组） |
| D7 | 未接 `openSettings` → `data-static='true'` | 若塞空回调即红 | M5 → 红 |
| D8 | 旧 16 个 testid 命中 0（开弹层前后各一次） | 插回任一旧节点即红 | M2 → 红 |
| D9 | `refreshNow` ×1、`fetch`/`refreshProvider`/`reload` ×0、`instances` 同引用 | 接线缺失或改写快照即红 | M6 → 红 |
| D10 | 缺席时点击不抛错、`data-static='true'`、无弹层、`fetch` 0、快照空 | 同上 | M5 → 红 |

- 实现者报告「4 条变异全红」，我独立复现并扩展为 **6 条全红**（M1–M6，全部 `AssertionError`，
  无 PARSE_ERROR 冒充），其中 M1/M4/M5/M6 与实现者 M1/M3/M4/M2 一一对应。
- D4 是**源文本静态断言**（读 `.module.css` 取 `z-index`），不是运行时层级测量——它能钉
  「<1000 且与凭据弹层同值」，但钉不住「真实渲染层级」。M3 证明它可被打红，判别力可接受；
  这一局限与 §4 的 z-index 判断分开看（已给 S5）。
- D2 里 `expect(store.getState().instances).toEqual(holder.store.getState().instances)` 用的是
  同一个 store 函数（spread 复制了方法），严格说这条单独看接近恒真；但 D2 的主判据是
  「关不上即红」，且 D9 用 `.toBe` 同引用守住了「刷新顺手改快照」，故不构成实质缺陷。

---

## 6. 变异实验表（我自己跑的 6 条）

| # | 文件:行 | 原片段 → 改后片段 | 红掉 | 失败数 |
|---|---|---|---|---|
| M1 | `sidebar-strip-panel.tsx:157` | `instances={state.instances}` → `instances={state.instances.slice(0, 1)}` | D1 | 1 / 30 |
| M2 | `sidebar-strip-panel.tsx:153` 前 | 插 `<div data-testid="cost-panel-balance-overlay" />` | D8 | 1 / 30 |
| M3 | `instance-dialog.module.css:53` | `z-index: 40` → `990` | D4 | 1 / 30 |
| M4 | `sidebar-strip-panel.tsx:160-162` | `onClose={() => { setDetailOpen(false) }}` → `onClose={() => {}}` | D2、D3 | 2 / 30 |
| M5 | `sidebar-strip-panel.tsx:140` | `openSettings === undefined ? {} : { onOpenSettings }` → `{ onOpenSettings: openSettings ?? noop }` | D7、D10 | 2 / 30 |
| M6 | `sidebar-strip-panel.tsx:163-165` | `onRefresh={() => { void getStore()?.refreshNow() }}` → `onRefresh={() => {}}` | D9 | 1 / 30 |

失败原因逐条核对均为 `AssertionError`（原文见 `review-8.2.log` §3），无语法/解析错误冒充。

**还原证明**：每条跑完立即
`cp /tmp/mut-8-2/sidebar-strip-panel.tsx.bak <src>` / `cp /tmp/mut-8-2/instance-dialog.module.css.bak <src>`，
`cmp <bak> <src>` 逐字节退 0（日志 `cmp TSX OK` / `cmp CSS OK`）；全轮结束后
`git status --porcelain -uall | wc -l` 仍为 **20**，`tasks.md` 仍未改动（0 行）。

另有一条**验证性变异**（非判别力）：`client/index.ts` 的 `optionalService` 改为
`return ctx.get(name) as T | undefined` → `typecheck` **TC=0**，还原后 `cmp` 通过
（证明 §2 裁决-1 的「as unknown as 不必要」成立）。

---

## 7. 门禁（自跑，还原后再跑一遍）

| 命令 | 结果 |
|---|---|
| `pnpm -C packages/dsh-cost-panel typecheck` | **RC=0** |
| `pnpm -C packages/dsh-cost-panel test --maxWorkers=1` | **RC=0**，50 files / 1305 passed |
| `pnpm -C packages/dsh-cost-panel build` | **RC=0** |
| `pnpm lint` | **RC=0** |
| `pnpm fmt:check` | **RC=0** |
| `pnpm check:repo` | **RC=0** |
| 全部变异还原后复跑 `test` | **RC=0**，1305 passed |

与实现者回执（`fix-8.2.md` TC/TEST/BUILD/LINT/FMT/REPO 全 0、1305 例）一致。

---

## 8. 机械检查

- `R-1-CM-TYPE-2`（无 `as never`）：`check:repo` 绿；改动文件无 `as never`。`as unknown as`
  见 §2 裁决-1（S2）。
- `R-1-CL-I18N-4`：无新增样式文件、无 `!important`、无运行期注入；`check:repo` 绿。
- `R-2-CM-PKG-3`：`src/client/` 下无新增二级目录；`panels/` 仍是落点表内目录；`check:repo` 绿。
- `R-1-HS-CFG-6`：本票不写配置；`PLUGIN_PACKAGE_NAME` 是包名字面量，非凭据。
- 文案零硬编码：改动 5 个源文件的字符串字面量中文命中 **0**（python 扫描，排除注释）；
  `locales.ts` 未改动 → 未新增 i18n 键（实现者「零新增」属实）。
- 新样式字面色值：`panels/*.module.css` 与 `credential-dialog.module.css` 的 `#hex`/`rgb`/`hsl`
  命中 **0**；`tokens.spec.ts` 的扫描面**未收窄**（仍递归 `.ts`/`.tsx`/`.css`），
  `LITERAL_DEBT` 清空后测试仍绿 → 无漏检（实现者改动该文件只是清空登记表，判据保留）。
- 新增 TBD/TODO/FIXME/HACK/XXX：**0 命中**。
- `tasks.md` 勾选：**未被实现者改动**（`git status` 空，8.2 仍 `- [ ]`）。
- `.log` 未 `git add`：工作区 20 行与起点一致，无 `.log` 进入暂存区。

---

## 9. 严重级别发现

### Blocker

**B1 · 裁决-1 的落点描述与事实不符（文档 + 整改回执）**
- 定位：`docs/limits/cost-panel.md` 的「『前往设置』/『打开设置』…」条；`task-back/fix-8.2.md` §3。
- 事实：`pluginNavigation.openBundle(pkg)` 打开侧栏「插件」主面板（`PANEL_ID='plugins'`）的
  **包详情页**（`ui-plugin-manager/src/client/index.ts:83,157-164`）；该页只渲染
  `plugins.detail.actions|badge|section`，**DSH 与本包都没有向这三个槽注册**（`rg` 仅命中
  声明与渲染）。本包实例列表卡注册在 `heaven.plugins.settings.item`，宿主页签
  `settings.plugins.tab`（Settings 面板内）→ **卡片不在被打开的那一页**。
- 后果：文案「实例列表那张卡就在该页，不必再按插件名找一遍」会让用户按文档去找而找不到；
  且需求 5.6 的可观察完成「打开设置面」实际是「打开插件管理面板的包详情页」，
  用户仍需切到 Settings → Plugins →「Heaven 插件」。
- 修法（改措辞，不改行为——裁决-1 已接受落点）：
  1. `docs/limits/cost-panel.md` 与 `fix-8.2.md` §3 改成：「点击后进入**侧栏『插件』主面板 →
     已安装 → 该包详情页**；该页不含本包实例列表（本包未在 `plugins.detail.*` 注册）；
     实例列表在 **Settings → Plugins →『Heaven 插件』页签**，用户还需切换过去。」
  2. 恢复 `impl-8.2.md` §未做 1 的准确表述（「用户要多点一层」）。
  3. 若要让落点真正可用，可另立一票在 `plugins.detail.actions` 注册「打开设置」按钮
     （该槽 DSH 已提供、当前无注册者），不属 8.2 范围。

### Suggestion

- **S1** `tests/client/client-inject.spec.ts:333` 的用例名与注释「生产接线（7.2）: 面板注入面
  只带 getStore」已与事实不符（现在带 `openSettings`），且没有覆盖新键。修法：改名并补
  `expect(typeof face.openSettings).toBe('function')`（生产接线断言），或至少更新注释。
- **S2** `src/client/index.ts:114-117` 的 `optionalService`：`ctx.get(name)` 是 cordis 正式
  API（`reflect.d.ts:14-16`，`ClientContext = Context`），官方自用先例
  `ui-entry-customization/src/client/index.ts:45`。修法：`return ctx.get(name) as T | undefined`，
  删 `as unknown as` 中转（已实测 typecheck RC=0）。
- **S3** `docs/standards/1-client-locales与样式.md:60`、`docs/standards/1-client-组件形态.md:48`
  的负例证据仍指向已删文件（`panels/tokens.ts`、`balance-row.module.css`、`balance-row.tsx`）。
  修法：就地改指现存文件（如 `instance-strip-card.module.css` 作 `!important` 负例载体），
  或注明「该文件已随 8.2 删除，负例改用 X」。按仓库「就地改写、不新旧并存」口径处理。
- **S4** 单家刷新（`refreshProvider`）入口随旧卡移除：需求 7.4 未点名单家粒度、设计稿
  `detail.html` 脚上只有「刷新余额」，故属可接受收窄；但应在 `docs/limits/cost-panel.md`
  登记「手动刷新现为全量（`refreshNow`），单家刷新按钮随旧卡删除，按实例刷新归 9.1」，
  避免下一轮实现者以为还有单家入口。
- **S5** z-index 40 的语义换挡（见 §4）：在 `docs/limits` 登记「详情弹层 40 = 同包弹层口径、
  低于官方 100 级提示层，旧浮层 990 曾高于它」；D4 只钉 `<1000` 与同值，不钉真实层级。
- **S6** a11y 焦点管理：`instance-dialog` 为 `role="dialog"` 但无焦点陷阱／`aria-modal`／
  关闭后焦点归还（8.1 遗留）。旧浮层本无焦点管理，故不是 8.2 删掉的既有能力；建议 8.3
  补并在 docs/limits 登记。

### FYI

- 旧 hover 浮层的信息面（计费档、进度条、重置时间、诊断 `title`）不在需求 6.1 内，
  详情弹层按 6.1 收敛，不算误删。
- rail 折叠态不显示额度条是 7.2 起既有登记（`docs/todo/20261117-cost-panel-strip-collapsed.md`）。
- `view.ts` 收窄后只剩 `CAROUSEL_MS`/`formatClock`/`formatPercent`，均仍被
  `instance-strip-card` / `sidebar-strip-panel` 消费，无死导出。
- `register.ts` 的 `SidebarPanelDeps` 与 `sidebar-strip-panel.tsx` 的 `SidebarStripPanelFace`
  字段重复定义（结构相同）；属既有分工（注册面/注入面），可留。

---

## 10. 结论

- 删除面：代码零残留、无需求级能力被误删；两份旧 spec 的主要行为由 7.1/8.1 spec 承接，
  D8 反向钉住旧节点全集。
- 三条裁决：裁决-2 完全落地（instance-dialog 与 HEAD 逐字节相同、M1 可打红）；裁决-3 落地
  且 D9 有效，需登记 9.1 口径；裁决-1 的行为（openBundle）可接受，但**落点描述失实（B1）**。
- 唯一入口、关闭行为、节点级卸载：成立。
- 六项门禁全绿，机械检查干净，`tasks.md` 未被改动。
- **CHANGES_REQUESTED**：B1 一处措辞修正（不涉代码/行为改动）；S1–S6 可随同一轮或后续票处理。
