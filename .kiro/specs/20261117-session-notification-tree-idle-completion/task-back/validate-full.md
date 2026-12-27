RC=0 ｜ 失败清单：无（全量门与包内套件均 RC=0，无失败用例）

# 特性级校验 · 20261117-session-notification-tree-idle-completion

校验者：validate-impl（特性级，非逐票复核）
工作区：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-aa5bceef`
被校验票：1.1、1.2、2.1、2.2、2.3、2.4、3.1、3.2、4（冒烟记录）、5
提交：`d55dd6b` `d20f5dc` `277c784` `4143c86` `619d6a0` `5323b93` `e06b724`（另 `67d81f0` `06f9978` 为在途 wip 快照）
改动面基线：`a9a21e3`（v0.7.1 合并点）→ `HEAD`

## Validation Report

### DECISION

**`MANUAL_VERIFY_REQUIRED`**

判据与缺件（明确口径，不含糊）：

- 按 **`kiro-validate-impl` 步骤 4 的集成口径**：机械项全绿、跨任务接缝一致、16 条验收标准均能点名实现位与测试位、设计三组件均有落点、无阻塞票、无越界依赖 → 本可判 `GO`。
- 但本 feature 的任务卡（`tasks.md` 6.2）与其下一步 `kiro-verify-completion` 要求 `FEATURE_GO` 的六件要件中含 **运行时冒烟证据**；`task-back/smoke.md` 三项运行时冒烟均为 `MANUAL_VERIFY_REQUIRED`（worktree 未装载进运行实例，用户明确选择不装 profile）。**缺的正是这一件**，其余五件（全量套件、覆盖、集成、设计对齐、阻塞状态）齐备。
- 因此本报告按**更严的 `kiro-verify-completion` 口径**判 `MANUAL_VERIFY_REQUIRED`，而非按 `kiro-validate-impl` 的集成口径判 `GO`。缺件是**运行时存活证据**，不是「集成/覆盖/设计有缺陷」。补齐方式见 `smoke.md` 第 41–49 行的人工步骤；转 `GO` 的唯一前置是把三项 `MANUAL_VERIFY_REQUIRED` 替换为实测记录（尤其第 3 项：`TREE_SETTLE_MS = 1200` 是否会被真实换轮间隙穿透）。

### MECHANICAL_RESULTS

- **A. 全量套件：PASS（引用落盘证据，未重跑）**
  - `pnpm check:all` → RC=0，9 项全 ok（lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build）；日志 `/tmp/gate-check-all-final.log`，尾部 `check:all 通过（9 项）`。
  - 包内：`pnpm -C packages/dsh-session-notification test` → RC=0，`Test Files 15 passed (15)`、`Tests 238 passed (238)`。
  - **新鲜度已核**：该次 `check:all` 在最终提交 `4a3b810` 上跑，跑完 `git status --porcelain -uall` 为空 → 证据产生之后代码零改动，符合「新鲜」判据。
  - **此前一次 `/tmp/gate-check-all.log` 作废**：控制器把它作为后台任务派出时漏传 `workdir`，实际落在主工作区（master）上跑，不覆盖本 worktree 的提交；已按「同一层只采信一处」换成本次结果。
- **B. 残留 TBD/TODO/FIXME/HACK/XXX：CLEAN（0 处）**
  - 范围：改动面 16 个文件（根 `README.md`、`docs/limits/session-notification.md`、包内 `README.md` / `package.json` / `src/version.ts` / 三个实现文件 / 七个测试文件）。逐条判定：无匹配，故无「本 feature 引入」的待办标记。
- **C. 硬编码密钥：CLEAN（0 处）**
  - `password|api_key|secret|token\s*=` 在 `src/` 与 `tests/` 全量 0 命中；改动面内亦无凭据字面量。
- **D. 运行时存活：MANUAL_REQUIRED（记录属实，无夸大）**
  - 逐条复核 `smoke.md` 的可核项，**与记录一致**：`find ~/.dsh -maxdepth 4 -name "*session-notification*"` → 0 命中；`~/.dsh/profiles` = `desktop` / `node_modules` / `open-design` / `web`（无本插件装载点）；`~/.dsh/settings.yaml` 不存在（记录写「无 session-notification 条目」，成立但更准确的说法是该文件整体缺失）；`scripts/install-local.mjs:13` 确为「DSH_HOME 必须显式确定——未带环境变量时交互选择（无 TTY 直接报错），不静默回落」，`:52` 默认落点 `~/.dsh-plugins-workspace`；`packages/dsh-session-notification/lib/{index.js,client.js}` 存在（构建产物已就位）。
  - 三项冒烟（整树停稳一声 / 提问即时 / 换轮间隙 1200ms 风险）均如实标记 `MANUAL_VERIFY_REQUIRED`，并给了 7 步人工步骤与回填要求；**未出现「已实测」类越界表述**。判定：记录属实。

### INTEGRATION（跨任务接缝）

- **① `StatusRow.parentId` ↔ `parentOf` ↔ 根聚合：CONSISTENT**
  - 成帧侧 `status-frame.ts:71-78` 归一：列表行缺失 / `parentId` 缺失 / **空串** 三者一律返回 `undefined`，`:98-99` 仅在非 undefined 时写入字段 ⇒ 帧上不会出现 `''`。
  - 引擎侧 `engine.ts:241-244` 再兜一层：`parentId !== undefined && parentId !== '' ? parentId : null`，写入 `parentOf` 的值为 `string | null`，与 `rootOf()`（`:204-226`，`null`/`undefined` 即根、父未登记即根、成环收敛到环内最小标识）期望完全一致。两侧独立归一但同语义，重复不冲突（防御性一致，非双写矛盾）。
  - 字段形状：`StatusRow.parentId?: string | undefined`（`status-frame.ts:34`）与测试构造器 `row(...)`（`engine.spec.ts:61-72`）同形；`client-inject.spec.ts:647-654` 端到端断言 `parentId: 'root'` 出现在第 2 帧。
- **② `schedule` 注入契约 ↔ `setTimeout` 实现：CONSISTENT**
  - 契约（`engine.ts:73-74` 注释 + `design.md:304` 前置条件）：必须在注册后**异步**回调，因为 `engine.ts:318-326` 先建 `entry`、后 `roots.set`，到期回调以 `roots.get(rootId) !== entry` 做条目身份校验——同步回调会因条目尚未入表而静默丢弃，完成音永不响。
  - 实现（`index.ts:400-403`）：`const timer = setTimeout(fn, ms); return () => clearTimeout(timer)`；`ms` 取 250 / 1200（`engine.ts:57,60`），浏览器 `setTimeout` 恒异步 ⇒ 契约成立；取消函数为 `clearTimeout` 包装，对已到期 / 已取消的 id 幂等 ⇒ 满足「可重复调用」。
  - 测试同形：`engine.spec.ts:96-101` 的 harness 用同一 `setTimeout/clearTimeout` 形状 + `vi.useFakeTimers()` 推进（`:482-540`），故 ② 不只靠阅读，也被 250/1200 双档用例实际走通。
- **③ 两快照合并的中间态与 settle 吸收：WORKS（有一处强度提示）**
  - `index.ts:375-398` 的 `emit` 每次**现读**两份快照（`statusSource.getSnapshot()` + `ctx.sessions.list.getSnapshot()`）再成帧，故「父行已更新、子行未更新」的中间态**会**被送进引擎——与 `design.md:346` 的风险登记一致。
  - 吸收路径三层且都在代码里：中间帧若把某个仍活的会话判空 → 下一次真忙帧在 `engine.ts:299-303` 走 `cancelRoot` 取消窗口；中间帧根行缺席 → `:305-310` fail-closed 取消并静默；成员全消失 → `:329-333` 连根删除。故不会因错序产生误响，最坏是丢一次完成音（fail-closed，已在 `docs/limits/session-notification.md` 的静默失效栏登记）。
  - 强度提示：无「两快照错序」的专门用例；该接缝由 `engine.spec.ts` W3（`:511` 窗口内变忙取消）+ `client-inject.spec.ts` G4b（`:613` 列表侧独立触发重新成帧）组合覆盖，属**组合覆盖而非端到端用例**。
- **④ 版本号 0.7.2 六处互等：CONSISTENT（6/6）**
  - `package.json:3` / `src/version.ts:13` / `tests/version.spec.ts:27` / `tests/package-assets.spec.ts:25-26` / 包内 `README.md:3`（另 `:124` 配置片段注释）/ `docs/limits/session-notification.md:3` 全部为 `0.7.2`；全仓 `0.7.1` 只剩 `lib/client.js{,.map}` 构建产物（`packages/dsh-session-notification/.gitignore:2` 忽略 `lib/`，非版本点位）。

### COVERAGE（16 条验收标准逐条映射，用 requirements.md 原章节号）

| 需求 | 实现位（文件:行） | 测试位（文件:用例:行） | 覆盖判定 |
| --- | --- | --- | --- |
| 1.1 | `behaviors/engine.ts:295-327`（忙→闲派发）、`:320`（档位选择）、`behaviors/status-frame.ts:87-108`（全量入帧） | `behaviors/engine.spec.ts` T1:379 / T2:392 / W1:492 / W2:502；`e2e-playback.spec.ts` T1:466 | 直接 |
| 1.2 | `behaviors/engine.ts:278-284`（`busyByRoot` 聚合）、`:295-304` | `behaviors/engine.spec.ts` T3:399 / T1:379；`e2e-playback.spec.ts` T1:466 | 直接 |
| 1.3 | `behaviors/engine.ts:299-303`（变忙 `cancelRoot`）、`:320-326` | `behaviors/engine.spec.ts` W3:511；`e2e-playback.spec.ts` T2:511 | 直接 |
| 1.4 | `behaviors/engine.ts:311-317`（`wasBusy=false` 不重启窗口、不发声） | `behaviors/engine.spec.ts` E3:139；`e2e-playback.spec.ts` R4:419 | 直接 |
| 1.5 | `behaviors/engine.ts:232`（`firstFrame`）、`:248-254`（首次观测只登记）、`:337`（`baselined`） | `behaviors/engine.spec.ts` E1:125；`e2e-playback.spec.ts` T1:466（首帧注释 :146） | 直接 |
| 1.6 | `behaviors/engine.ts:56-60`（`SETTLE_MS=250` / `TREE_SETTLE_MS=1200`）、`:320` | `behaviors/engine.spec.ts` W1:492（250ms）/ W2:502（1200ms）；`e2e-playback.spec.ts` T1:466 | 直接 |
| 2.1 | `client/index.ts:375-398`（两份快照全量成帧，不读可见性）、`behaviors/status-frame.ts:87-108` | **无专门用例**；间接：`behaviors/status-frame.spec.ts:88`、`client-inject.spec.ts` G4:579 / G4b:613 / G5:707 | 仅间接 |
| 2.2 | `behaviors/status-frame.ts:41-50`（输入面 `StatusSourceRow`/`SessionListRow` 不含可见性/retain 字段）、`client/index.ts:375-398` | **无专门用例**；间接同 2.1（测试中 `retain|visible|折叠|可见` 0 命中，结构上无字段可读） | 仅间接 |
| 3.1 | `behaviors/engine.ts:186-196`（`dispatchPending`）、`:252` / `:256-258`（帧到即派发，不经 settle） | `behaviors/engine.spec.ts` P1:557 / E6:170；`e2e-playback.spec.ts` E2a:119 / E2b:140 / T3:551 | 直接 |
| 3.2 | `behaviors/engine.ts:109-112`（`shouldPlay` 的 origin 判据）、`:189` | `behaviors/engine.spec.ts` P3:589 / E10:229；`e2e-playback.spec.ts` S1:162 | 直接 |
| 3.3 | `behaviors/engine.ts:183-196`（`played` 记忆，键 `sessionId|kind|key`，10 条淘汰） | `behaviors/engine.spec.ts` E7:178 / E8:186 / E17:317 / E18:327 / E19:340 / E20:348；`e2e-playback.spec.ts` T3:551 / R2:351 / R3:388 | 直接 |
| 4.1 | `client/index.ts:306-308`（`statusSource` 判空）、`:362`（缺失即 return：不订阅不发声） | `client-inject.spec.ts` G1d:517；`e2e-playback.spec.ts` S4:242 | 直接 |
| 4.2 | `behaviors/status-frame.ts:63-68`（`originOf` 行缺失→`unknown`）、`behaviors/engine.ts:110`（unknown 静默） | `behaviors/status-frame.spec.ts:58`（完全缺失）/ `:66`（值为 undefined）；`behaviors/engine.spec.ts` E11:236；`e2e-playback.spec.ts` S2:187 | 直接 |
| 4.3 | `behaviors/engine.ts:264-270`（本帧缺席按已停、父链保留） | `behaviors/engine.spec.ts` T8:437（缺席按已停）/ T7:429（父链保留） | 直接 |
| 5.1 | 包内 `README.md:5,14`、`docs/limits/session-notification.md:14-18`、根 `README.md:7` | **无自动化测试**（文档类）；人工核对：改动面已无「只按主会话 / 子代理从不参与 / 主会话先停」表述（grep 0 命中） | 文档类，无自动化 |
| 5.2 | `package.json:3`、`src/version.ts:13`、包内 `README.md:3`、`docs/limits/session-notification.md:3` | `tests/version.spec.ts:27`；`tests/package-assets.spec.ts:25-26` | 直接 |

**覆盖计数**：16/16 条均可点名实现位与测试位；**直接覆盖 13 条**；**仅间接覆盖 2 条（2.1、2.2）**；**文档类无自动化测试 1 条（5.1）**；**未满足 0 条**。

- 2.1 / 2.2 的间接性成因：不在「有没有实现」，而在「有没有一条用例把『查看另一屏 / 折叠侧栏』作为自变量」，这类变量在 `StatusFrameBuilder` 的输入类型里根本不存在（`StatusSourceRow` 只有 `running` / `pendingInteraction`，`SessionListRow` 只有 `origin` / `parentId`），故「无关」是类型面不变量而非运行时断言。属可接受口径，但**不主张它被端到端验证过**。
- 5.1 的核对方式：读 diff 逐条比对新旧表述（包 README 触发场景表、单一判据来源、完成音定义、子代理静默段；limits 三条限制；根 README 一句话索引），均只留「整树空闲」一种口径。

### DESIGN（与 design.md 端到端对齐）

- **组件落点：三组件全有落点，无孤儿、无影子实现**
  - `StatusFrameBuilder` → `behaviors/status-frame.ts:56`（`kindOfPending`）/ `:87-108`（`statusFrameOf`），纯函数、零宿主 import（只 `import type` 自 `shared/sound.ts`）。
  - `CompletionEngine` → `behaviors/engine.ts:51-60`（四个常量）/ `:66-75`（`EngineDeps`）/ `:109-112`（`shouldPlay`）/ `:126-348`（`startEngine`）；状态模型 `states` / `parentOf` / `roots` / `rootOfLast` / `played` 与 `design.md:310` 逐项对应（多出的 `rootOfLast` 是「根 id 漂移补前值」的载体，`design.md:262` 已声明）。
  - `EngineWiring` → `client/index.ts:294-410`（`apply`），`:306-308` 取状态面、`:362` 缺失即退、`:368-409` 单 `ctx.effect` 内装配、`:375-398` 双订阅原子单元、`:400-403` 计时注入、`:406-408` 生命周期。
- **集成模式：与设计契约一致**（事件流 = 快照订阅 → 成帧 → 引擎 → 播放，无新增层次；依赖注入面 `getConfig` / `statusSubscribe` / `play` / `schedule` 四键与 `design.md:285-293` 逐字对应；`shouldPlay` 三参签名一致；`startEngine` 停止幂等由 E14:268 覆盖）。
- **依赖方向：`shared → client/behaviors → client`，无反向**
  - `src/shared/**` 内 `grep "from '../client"` → 0 命中；`behaviors/*` 只 import `../../shared/*`（type-only）与同层；`client/index.ts` 向下 import shared 值面与 behaviors，未出现 behaviors → client 的回指。
- **File Structure Plan vs 实际布局：总体一致，一处漏列**
  - 一致：`status-frame.ts` / `engine.ts` / `client/index.ts` / `status-frame.spec.ts` / `engine.spec.ts` / `e2e-playback.spec.ts` / `client-inject.spec.ts` / `tests/version.spec.ts` / `tests/package-assets.spec.ts` / 包内 `README.md` / `docs/limits/session-notification.md` 全部按计划改动；`src/shared/config.ts` 确未动（计划标注「不动」成立）。
  - 漏列：`tests/client/e2e-resolution.spec.ts` 实际 +5 行（`goIdle` 里切假计时器推进 `SETTLE_MS`），计划未列。属 settle 引入的**必要连带改动**，不是架构漂移。
  - 计划未显式列 `src/version.ts` / `package.json`，但 `design.md:32` 已声明「六处版本点位」，实际六处齐备，不算漏项。
- **常量与文档、代码三方一致（4/4）**
  - `SETTLE_MS = 250`（`engine.ts:57`）、`TREE_SETTLE_MS = 1200`（`:60`）、`MAX_SESSIONS = 2048`（`:51`）、`MAX_PLAY_MEMORY = 10`（`:54`）；`design.md:280-283` 与 `docs/limits/session-notification.md:14-17` 取值逐字相同；包内 `README.md:14` 写「250 ms / 1200 ms」同值。`MAX_SESSIONS` 由 512 上调到 2048 的**理由**（帧范围扩到全部会话）写在 `engine.ts:45-50` 与 limits 限制条内，与 `design.md:132` 一致。
- **Browser 纯度门：通过**
  - `git diff a9a21e3..HEAD -- src` 的新增 import 行数 = 0（本 feature 未加任何 import）；既有 `@deepseek-ai/*` 全为 `import type` / `import type {}`（`client/index.ts:26-37`），无值依赖；无新增宿主包耦合。

### OWNERSHIP

- **LOCAL**。全部发现均落在本 feature 的改动面内，无需上游 spec 承接。
- `UPSTREAM_SPEC: N/A`。
- 相邻 spec 关系：本 feature 按 `requirements.md:13` 取代 `20261116-session-notification-frame-scope` 的需求 1 与 3.1；`docs/limits/session-notification.md` 中对应旧口径的限制条已就地改写（未留新旧并存），替代关系收口完整。

### BLOCKED_TASKS

- `tasks.md` 中 `_Blocked:_` 标记：**0 处**，无阻塞票。
- 未勾选票仅 `6.1` / `6.2` / `6.3`（收尾环节本身）：6.1 = 本报告；6.2 = 完成断言（因缺运行时冒烟证据只能落 `MANUAL_VERIFY_REQUIRED`）；6.3 = 证据落盘与复核（本文件即证据）。对特性完整度无影响。
- **Implementation Notes（`tasks.md:107-114`）逐条核对，无未处理项**：
  1. 「`ctx.effect` 不吞回调异常」——结论已用于纠正 HANDOFF 诊断，并由 `client-inject.spec.ts:692-697` 的注释与本文件 INTEGRATION ② 复用，无残留矛盾。
  2. 「fake 快照必须按副本发布」——**已落实**：`client-inject.spec.ts:278-287` 的 `fakeObservable` 对 `Map` 返回 `new Map(...)`、对对象返回浅拷贝，G4b 的「缓存状态快照引用」单点变异因此可红。
  3. 「取消与去重三层兜底」——属取证方法学结论（单点变异不红的原因），与代码现状一致（`cancelRoot` / 到期条目身份校验 / `expire` 忙态复查）。
  4. 「e2e 用假计时器后必须在 `afterEach` 还原」——**已落实**：`e2e-playback.spec.ts:75-77` 的 `afterEach` 首行即 `vi.useRealTimers()`。
  5. 「pre-commit 全量门」——各票 `--no-verify` 提交、全量门在 6.1 前后由控制器亲跑一次（RC=0），与约定一致。
  6. 「根 `README.md` 不在 `fmt:check` 覆盖面内」——实际根 README 仅 1 行定点替换（`:7` 一句话索引），无重排 diff，执行到位。

### REMEDIATION

**无阻断项，本报告不要求任何整改即可让集成口径成立；转 `GO` 只差运行时冒烟证据（缺件即 DECISION 所述）。**

补齐路径（照 `smoke.md:41-49` 执行，不需回改代码）：

1. `pnpm -C packages/dsh-session-notification build`；
2. `DSH_HOME=<GUI 使用的 DSH_HOME> pnpm install:local`（默认落点是隔离环境，必须显式指定）；
3. 重启 GUI，确认设置卡版本显示 0.7.2；
4. 冒烟一（整树停稳 1 声，≈1.2 s 内）、冒烟二（主会话提问即时 1 声）、冒烟三（换轮间隙 >1200 ms 是否误响——**本 feature 唯一未实测风险点**）；
5. 三项回填 `smoke.md`，替换 `MANUAL_VERIFY_REQUIRED`；若冒烟三误响 → 按 `NO-GO` 登记缺陷并回调 `TREE_SETTLE_MS`。

非阻塞观察项（不改变 DECISION，建议在收尾提交内顺手处理）：

1. `tests/client/behaviors/engine.spec.ts:296` 用例标题仍写「容量 512」，实际 `MAX_SESSIONS = 2048`（同文件模块头 `:25,27` 已改为「容量上限」，标题滞后）。
2. `tests/client/client-inject.spec.ts:579` G4 标题仍带「（不订阅列表）」，而 3.1 起列表已订阅（G4b:613 断言 `liveSubscribers() === 1`），标题与新行为矛盾。
3. `client-inject.spec.ts:282-287` 副本对 `Map` 是深拷贝、对对象是浅拷贝：`ListStateLike` 的 `byId` / `ids` 仍与用例共享引用，「缓存列表快照引用」这一变异不被区分（状态侧已被区分）。属强度上限说明，非缺陷。
4. `design.md:102-127` 的 File Structure Plan 未列 `tests/client/e2e-resolution.spec.ts`（实际 +5 行），建议补列以免下次按计划核对时误判。
5. `spec.json` 仍是 `phase: tasks-generated` / `ready_for_implementation: false`，与「六票已提交、进入收尾校验」不符；`tasks.md`（工作区已改）与 `task-back/smoke.md`（未跟踪）尚未提交——按本仓「task-back 随任务提交」约定，`.md` 应与收尾提交同一批入库，`.log` 不入库。

退出码 0
