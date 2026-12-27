结论：MANUAL_VERIFY_REQUIRED

# 任务 5.2 完成断言（收尾判断票）

- feature：`20261116-open-design-mcp`
- 任务：5.2 完成断言（`tasks.md:228–232`），用例 `FEATURE_GO`
- 执行日：2026-11-18
- 工作区：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-f24aa968`
- 边界：**本票只产出本文件**——未改 `tasks.md`、未改任何代码 / 测试 / 文档、未提交、未重跑 `pnpm check:all`（复用已落盘证据）。

## 一、新鲜证据判定（先判证据能不能用）

判据（`tasks.md:230`）：证据产生之后代码无改动；有改动则重跑后再判。

| 项 | 实测 |
| --- | --- |
| `git log --oneline f4cc1fe..HEAD` | 仅 1 条：`3b66231 chore(open-design-mcp): 全量校验与覆盖矩阵` |
| `git show --stat 3b66231` 的文件面 | 6 个文件，**全部 `.md`**：`design.md`、`tasks.md`、`packages/dsh-open-design-mcp/README.md`、`task-back/{impl-5.1,review-5.1,validate-full}.md` |
| 代码 / 测试改动 | **零**——无 `.ts` / `.tsx` / `.json` / `.css` / `design/**/*.html` |
| 工作区状态 | `git status --porcelain -uall` 空（建本文件之前） |
| 证据源 | `task-back/logs/validate-full.log` = 提交 `f4cc1fe`（`feat(open-design-mcp): 端到端冒烟与版本下限登记`）的 pre-commit `pnpm check:all` 运行（772 行） |

**判定：证据可用。** 唯一一处需要交代的限制是 `validate-full.md:21` 自己写明的：那次 9/9 的运行**不对当前树新增 md 后的 `fmt:check` / `check:repo` 背书**；5.1 已同批补跑 `fmt:check` / `check:repo` / `check:standards` / 本包 `test`，全 RC=0（`validate-full.md:21`）。代码面零改动使 `typecheck` / `test` / `build` 的结论继续成立（md 不进这些门禁面）。另：提交 `3b66231` 能落地即说明其 pre-commit 9 项当时通过（仓检钩子强制），但该次运行**无落盘日志**，故只作为间接佐证，不计入本票证据链。

## 二、五要件逐项核对（每项各附一线证据）

### 要件 1：全量套件结果

**判定：满足。**

一线证据：

- `task-back/logs/validate-full.log:762–770` 九行判定行逐项 `ok`：`lint`(762) / `fmt:check`(763) / `check:repo`(764) / `check:standards`(765) / `check:gate`(766) / `check:git`(767) / `typecheck`(768) / `test`(769) / `build`(770)；
- `task-back/logs/validate-full.log:772` = `check:all 通过（9 项）`（末行）；
- RC：**日志内没有字面 `RC=` 行**（`grep -n 'RC=' validate-full.log` 零命中）。RC 的记录位在 `task-back/validate-full.md:1`（`RC=0　失败清单：无`）与 `:167`（`退出码：0`），由「9 项全 ok + 末行 通过（9 项）」闭合，非杜撰；
- 本包测试计数（`validate-full.md:24` 引日志 `:289–292`）：`packages/dsh-open-design-mcp test: Test Files 20 passed (20) / Tests 224 passed (224)`。

判据说明：`tasks.md:221` 要求「首行给出 `RC` 与失败清单，末行为退出码」，上述三点在位，无失败项。

### 要件 2：运行时冒烟

**判定：部分满足——「连接面」有真实读数，「装进宿主」段无证据。本要件在本票判为未完成，见 §四。**

一线证据（连接面，真实读数）：

- `task-back/e2e-smoke.md:86` 运行命令与 `RC=0`；
- `task-back/e2e-smoke.md:97–113` 实测 JSON：`"ok": true`、`"toolCount": 22`、`toolNames` 22 项（`collect_brief` … `list_agents`）、`"endpoint": "/var/folders/.../od-sidecar-501/2c8aed90933f3fe8a7d97ce765ace5d3.sock"`、`"durationMs": 517`、`wallClockMs=525`、`RESULT: OK`；
- 首跑失败未被掩盖：`e2e-smoke.md:91` 记 `RC=3`、`stage=connect`、`Cannot find package '@deepseek-ai/dsh-scope'`，处置见 `:92–93`（改用宿主解析口径的 `@deepseek-ai/dsh-mcp-client@0.2.2-rc.2`，握手与 `tools/list` 仍由官方 `probeServer` 完成）。

一线证据（适用范围，「装进宿主」这一段明确排除）：

- `e2e-smoke.md:119`「上面两项实测（握手、工具清单）只覆盖「连接面」，不覆盖「装进宿主」这一段。三件事要连起来读」；
- `:121–122` (a) 本次握手由 rc.2 完成，本包声明下界 rc.4 **从未真跑过**；
- `:124–141` (b) `evaluatePluginCompatibility` 实测判 `exempted=false` 不兼容，`dsh plugin add` 必然 exit 1（**本票未实跑**，退出码非亲测，` :141`）；
- `:143–149` (c) 三条去路并列，本票不替任何人选。

### 要件 3：需求覆盖

**判定：满足（25 条全覆盖、无未满足项）；其中 3.1 的运行期观察面属未验证。**

一线证据：

- `task-back/validate-full.md:32–58` = 25 行覆盖矩阵，逐条给「实现位（`文件:行`）+ 测试位（`测试文件:用例名`）+ 判定」，条数口径见 `:28`（1.1–1.4 / 2.1–2.5 / 3.1–3.5 / 4.1–4.4 / 5.1–5.4 / 6.1–6.3 共 25 条，并就地纠正派发 prompt 的「24 条」笔误）；
- `:60–62` 「未满足项：**无**」——25 条均有可指认的实现位与测试位；
- `:66–69` 未验证项（非未满足）：`3.1` 的 `mcp__open-design__` 前缀运行期观察面；`6.3` 的 7 项经裁定遗留；
- 抽样核对（本票自核，非转述）：`requirements.md` 与 `tasks.md:226` 的需求 ID 串确为 25 个；矩阵首行 1.1 的实现位 `src/shared/paste.ts:112` 与测试位 `tests/shared/paste.spec.ts:49` 体例与全文一致。

### 要件 4：跨任务集成

**判定：满足。**

一线证据（跨组件三路径，`packages/dsh-open-design-mcp/tests/behaviors/cross-component.spec.ts`）：

- `:243` `describe('① 注册失败保留配置且状态 failed（需求 3.4）')` + `:244` 用例名；
- `:278` `describe('② 停用后状态回 idle 并注销（需求 3.3）')` + `:279`（写 `enabled=false`）、`:299`（清空原文）两条用例；
- `:316` `describe('③ 探测失败不改注册状态（需求 4.2）')` + `:317` 用例名。

一线证据（一致性核对节，`task-back/validate-full.md` §三 `:71–121`）：

- `:75–84` 路由常量 `/api/dsh-open-design-mcp/*` 三面一致，旧口径全仓零命中；
- `:86–95` `CardModel.parsed` 归属一致（3.5 写、3.6 不写）；
- `:97–106` `ProbeOutcome` 失败支无 `endpoint` 三面一致（类型 / design / 字典无死键）；
- `:108–115` 【Important】包内 README 功能面陈旧，本批已就地修正；
- `:117–121` 【Suggestion】`design.md` 目录树缺 3.x 新文件，本批已补注且未插行（38 处行号引用未漂移）。

一线证据（设计 → 代码落点，§四 `:123–142`）：12 个组件 / 契约面（PasteParser / ServerShape / ConfigSchema / PluginEntry / Service Interface / AutoDetect / Registration / StatusFeed / Probe / 路由端面 / SettingsCard / SeatRegistration）逐项有落点，**无落空项**；`design/open-design-mcp/` 七件产物实存。

### 要件 5：设计对齐

**判定：未闭合。** 核对已完成、每条都有稿 / 实现 / 去路三段证据，但 `design-alignment.md:15–28` 的逐行结论里有 5 处明确写「未对齐」——`:17` 已连接摘要、`:18` 空态按钮集、`:19` 已停用按钮、`:21` 连接中摘要与按钮、`:28` 窄屏五项；`:55–63` 的 #1–#7 又全部标 `MANUAL_VERIFY_REQUIRED` 且未裁。「核对完成」不等于「对齐完成」，要件名是「设计对齐」，故本要件不判满足。

一线证据（逐屏表，`task-back/design-alignment.md:15–28`）：

- 12 行「屏 · 状态 / 稿 / 实现（真实渲染）/ 结论 / 去路」，覆盖 `card-collapsed.html`·已连接、`card-states.html` 六态（空态 / 已停用 / 无法解析 / 连接中 / 已连接 / 连接失败）、`card-expanded.html`·展开态、`card-testing.html` 三态、`card-mobile.html`·窄屏；
- 逐行结论具体到差异项（如 `:17` 「徽标与按钮对齐；**摘要未对齐**」、`:24` 「**对齐**」、`:28` 窄屏五项未对齐），复核方法两侧均为真实渲染（`:7–11`）。

一线证据（7 条遗留均标 `MANUAL_VERIFY_REQUIRED`）：

- `task-back/design-alignment.md:55–63` 汇总表 #1–#7 的「标记」列**全部**为 `MANUAL_VERIFY_REQUIRED`；
- `docs/todo/20261118-open-design-mcp-设计稿对齐.md:8,14,20,26,32,38,44` 七个条目标题逐条带 `(MANUAL_VERIFY_REQUIRED)`；`:5–6` 说明分类口径与依据（`tasks.md:206`）。

## 三、两项已知未验证 / 受阻事实（点名，不含糊）

1. **工具前缀 `mcp__open-design__` 未运行期验证。** 只有静态来源（`src/shared/server.ts:18` 的 `SERVER_NAME = 'open-design'` + 宿主 `mcp-client/src/tools.ts:92` 的 `mcp__${serverName}__${rawName}`，见 `validate-full.md:43`）与注册链单测（`tests/behaviors/registration.spec.ts:136`）。真实观察面缺证——`e2e-smoke.md:154` 已写明「本票未覆盖运行期观察」。对应需求 **3.1**。
2. **本包 peer 下界 `>=0.2.2-rc.4`，当前宿主 `0.2.2-rc.2` 被 `evaluatePluginCompatibility` 拒绝 → `dsh plugin add` 装不上。** 声明位 `packages/dsh-open-design-mcp/package.json:47–49`（`dependencies`）与 `:67–69`（`peerDependencies`）；判定实测见 `e2e-smoke.md:124–141`（`requirements` 三项均未满足、`exempted=false`，拒绝路径 `plugin-manager/src/operations.ts:524–526` → `ManagementFailure('incompatible-version')`，CLI 退出码断言 `apps/cli/tests/plugin-compatibility.expected.e2e.ts:39`）；同口径登记在 `docs/limits/open-design-mcp.md:14`（「DSH 运行时版本下限」行）。**注意：`dsh plugin add` 本身未实跑，exit 1 属三段证据链推断，非亲测退出码。**

## 四、结论与理由

**`MANUAL_VERIFY_REQUIRED`**

- **不判 `FEATURE_GO`**：`FEATURE_GO` 要求五要件同时齐备。要件 1、3、4 齐；要件 5 **核对完成但未闭合**（7 条待裁）；**要件 2（运行时冒烟）只到「连接面」，缺「装进宿主」这一段**——而要件 3 的 3.1 正是以这一段为观察面。上面的第 2 条事实使该段在本机不可达（装不上），不是本票选择不做。
- **不判 `NOT_GO`**：`NOT_GO` 的判据是「有验收标准未满足」或「有实现缺陷 / 测试失败」，两者都不成立——25/25 需求有实现位与测试位（`validate-full.md:60–62`）、全量门禁 9/9 RC=0（`logs/validate-full.log:762–772`）、224 例测试全过、真实 MCP 握手成功（22 工具 / 517 ms）。装不进宿主是**发版口径与宿主版本的区间不匹配**，不是功能缺失。
- **「装不上」这一阻断已于 2026-11-18 解除**：用户裁决把本包下界收窄到 `>=0.2.2-rc.2`（核实依据见 `e2e-smoke.md` 第四节 (a)：三包 rc.2/rc.4 的 `lib/` 逐字节相同），当前宿主满足该区间，交付路径不再被兼容性校验阻断。要件 2 因此只余第 1 条事实：前缀 `mcp__open-design__` 仍缺一次运行期观察（需求 3.1），缺口由「两件事」收窄为「一件」。
- 设计对齐（要件 5）**判未闭合，不判满足**：`design-alignment.md:15–28` 逐行表里有 5 处明确未对齐（`:17/:18/:19/:21/:28`），`:55–63` 七条全标 `MANUAL_VERIFY_REQUIRED` 且未裁。要件名即「设计对齐」，核对不等于对齐，故它是与要件 2 **并列的第二处缺口**（裁什么、谁裁、怎么落盘见 §五）。

## 五、若为 `MANUAL_VERIFY_REQUIRED` 则缺什么 + 谁能补

### 缺哪个要件（点名）

**缺要件 2「运行时冒烟」的「装进宿主」段**，它同时是**要件 3 中需求 3.1 的运行期观察面**（`mcp__open-design__` 前缀出现在会话可调用工具列表）。缺的是一份「所需环境下的一次运行期观察记录」，不是实现证据；「装不上」的原阻断已随下界收窄解除（§二），故现在只缺这一次观察本身。

**缺要件 5「设计对齐」的闭合**：`docs/todo/20261118-open-design-mcp-设计稿对齐.md` #1–#7 全部标 `MANUAL_VERIFY_REQUIRED` 且**未裁**，`design-alignment.md:15–28` 的 5 处明确未对齐项（`:17/:18/:19/:21/:28`）因此没有处置结论；对应需求 **6.3**（稿为实现真源）。这条缺的是**裁决**，不是证据。裁决方是**控制器 + 用户**；落盘方式二选一：裁「不阻断交付」须写明依据并留在本文件（本节末追加裁决段，不另开文件）；裁「阻断」则按条开票——#1 / #2 / #4 / #5 / #6 开**改稿票**、#3 开**契约票**（`StatusView` 增 `endpoint`）、#7 开改稿票或并入 #5 的布局票。

**与要件 2 互不替代**：要件 2 缺的是宿主上的一份运行期观察记录（装前阶段），要件 5 缺的是稿与实现的对齐裁决（装成功了也不会自动产生）——补齐任何一条都不能替另一条；两处都补齐才谈得上五要件齐备。

### 谁能补

1. **去路已裁（2026-11-18）：收窄本包 `peerDependencies` 下界到 `>=0.2.2-rc.2`**，依据见 `e2e-smoke.md` 第四节 (a)；同节 (c) 记有另外两条未采纳的去路（授精确豁免 / 升宿主）。
2. **由具备 profile 写权限的会话执行**（本票硬约束禁写 profile）：按 `e2e-smoke.md:157–180` 的五步——构建 → `dsh plugin add` → 重启 `dsh web`（GUI home 是 `~/.dsh-plugins-workspace`）→ 设置区自动填充 + 保存 + 连接测试（预期 22 个工具）→ 看会话工具列表是否出现 `mcp__open-design__collect_brief` 等 → 撤回并恢复原状。
3. **转 `FEATURE_GO` 的最小动作**：上述人工步骤跑通并把日志落盘（工具清单截图 / 会话 `tools/list` 输出）→ 要件 2 的宿主装载段与需求 3.1 的运行期面同时补齐；设计 7 条由控制器裁定「不阻断」或另开票后，即可判 `FEATURE_GO`。
4. **若控制器改判 `NOT_GO`**：唯一可能是决定「不接受版本区间不匹配作为可延后的发版面」——那属裁决，不是本票证据能得出的结论。

### 收口裁决（2026-11-18，控制器记录）

- **peer 下界**：用户裁决采「收窄本包 `peerDependencies` 下界到 `>=0.2.2-rc.2`」，已落地（`package.json` 六处、`pnpm-lock.yaml`、本包 `README`、`docs/limits`）。只读实测：宿主 `0.2.2-rc.2` 下 `evaluatePluginCompatibility` 返回 `undefined`（无不兼容项）；`0.2.2-rc.1` 下返回 `incompatible`（下界仍生效）。
- **运行期冒烟**：用户裁决**不做**（不写 profile），故要件 2 的前缀运行期观察保持未覆盖，本特性以 `MANUAL_VERIFY_REQUIRED` 收口；人工步骤见 `e2e-smoke.md` 第六节。
- **设计对齐 7 条**：用户未裁决，维持 `docs/todo/20261118-open-design-mcp-设计稿对齐.md` 的登记与 `MANUAL_VERIFY_REQUIRED` 标记。

本文件不含可回放的退出码：本票未运行任何门禁（只读既有证据），全部判定取自已落盘证据，不依赖本票新产生的 RC。
