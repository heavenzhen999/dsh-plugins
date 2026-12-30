---
STATUS: MANUAL_VERIFY_REQUIRED
TASK: 7.2
RC: 0
SMOKE_RC: 0
EVIDENCE: task-back/smoke-7.2.log
CANONICAL_SMOKE: task-back/smoke-7.2-canonical.log（RC=1）
---

## 断言

被校验的断言：**`FEATURE_GO`** —— 本 feature（`20261229-session-notification-host-playback`，`dsh-session-notification@0.1.2`）可交付。

结论：**`MANUAL_VERIFY_REQUIRED`**。可自动化的五项要件全部有新鲜证据支撑（§3）；缺的是设计 `§E2E/UI 测试` 三项与 7.1 §5 五项**人工可观测的运行时交互面**，无任何任务执行过（§5）。按 `kiro-verify-completion`「必需的人工验证步骤无法执行」判据，不以「测试通过 + 冒烟启动成功」替代它们。

## 1 新鲜证据判定

- 当前 HEAD = `b74551b`（`git rev-parse HEAD`），工作树干净（`git status --porcelain` 空；本报告与两份冒烟日志是本任务唯一新增）。
- 最后一次改代码的提交 = `e466ddb`（2026-12-30 02:53:18 +0800，7.1 整改）。
- `git diff --stat e466ddb..HEAD -- packages/ docs/ scripts/ package.json pnpm-lock.yaml` 输出为空 → 自证据代码态以来，**代码、文档、脚本、锁文件零改动**。
- `b74551b` 只动三个文件：`task-back/review-7.1.md`、`task-back/validate-full.md`、`tasks.md`（`git show --name-only b74551b`），均属报告与勾选，不参与运行。
- 故 `task-back/validate-full.md` 的 `pnpm check:all` 证据仍新鲜，**未重跑第二遍**（重跑成立的唯一条件是代码有改动）。
- 更硬的一层：`b74551b` 的 pre-commit 钩子于 03:09 又跑了一遍全量门禁，`task-back/commit-7.1.log:907` 记 `check:all 通过（15 项）`——即**当前 HEAD 本身**有一份全量绿证据；本包 24 文件 / 452 用例全过（`commit-7.1.log:737-738`）。
- 构建产物 `lib/index.js` / `lib/client.js` mtime = 03:09:19，晚于最后一次源码改动（02:53），冒烟（03:11）用的是新产物。

## 2 逐要件核对

| 要件 | 一线证据 | 判定 |
| --- | --- | --- |
| 全量套件与构建 | `validate-full.md:11-13`（15 项逐项 ok）+ `validate-full.log:900-914`；`commit-7.1.log:907` 于 HEAD 复跑仍绿。套件 `RC=0`，9 包 295 文件 / 5858 用例全过，失败清单为空 | 满足 |
| 运行时冒烟 | §3：真 dsh 进程 boot 到 URL + 零未激活，`RC=0`；但覆盖面只到「加载与启动」 | **部分满足**（交互面见 §4） |
| 需求覆盖 45/45 | 脚本从 `requirements.md` 抽取的 8 组验收标准 ID 共 **45 条**，与 `validate-full.md §2` 表格行 ID 集合**完全相等**（缺 0、多 0）；逐行有实现位与测试位 | 满足 |
| 跨任务集成（6.2 等） | `task-back/` 下 22 份评审回执全部 `STATUS: APPROVED`（含 `review-6.2.md`）；`tasks.md` 22 项已勾，仅 7.2/7.3 未完成；`validate-full.md §3` 七个契约在实现/测试/文档三处一致；集成点 `host/index.ts:59-86` 单 `ctx.effect` 装配与反向释放 | 满足 |
| 设计对齐 | `validate-full.md §4`：design `§Components and Interfaces` 12 个组件逐项点名落点，加运行时前置四项（无新依赖、`SYSTEM_TIMERS` unref、能力探测一次、权限不主动申请） | 组件与契约层满足；**E2E/UI 层缺**（§4） |

## 3 运行时冒烟（两次 RC 都记）

**(a) 仓内标准命令 `pnpm smoke`：`RC=1`**（`task-back/smoke-7.2-canonical.log`）

```
$ node scripts/install/smoke.mjs
dsh 0.2.2-rc.5；临时 DSH_HOME 与仓内 profile 隔离
[dsh-plugins] 未找到 packages/ 目录：<worktree>/scripts/packages
```

失败点在**步骤 0（发现插件包）**，未触及任何 `lib/` 产物或插件加载。根因在脚本自身：`scripts/base/install/shared.mjs:32` 写 `REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..')`，而该文件位于 `scripts/base/install/`，`../..` 只退到 `scripts/`，少一级（应为 `../../..`）。master 同一行同样写法（`git show master:scripts/base/install/shared.mjs`），且该文件自 `04444c3 first commit` 未再改动 → **仓级既有缺陷，非本 feature 引入**。按任务约束未改源码。

**(b) 脚本逐字未改的镜像根重跑：`RC=0`**（`task-back/smoke-7.2.log`）

做法：`cp -R scripts /tmp/dsh-smoke-mirror/scripts`（内容零改动），再 `ln -s <worktree>/packages /tmp/dsh-smoke-mirror/scripts/packages`，使 `REPO_ROOT` 落到镜像根；随后 `node /tmp/dsh-smoke-mirror/scripts/install/smoke.mjs`（PATH 前置 DSH CLI）。

```
dsh 0.2.2-rc.5；临时 DSH_HOME 与仓内 profile 隔离
[1/6] 产物齐全：8 个 bundle 包 × lib/index.js（声明 dsh.client 的双半区包另含 lib/client.js）
[2/6] 临时 profile 就绪：.../dsh-smoke-P4Dv0r/profiles/smoke
[3/6] bundle 挂载：8 个包已链入 profile
[4/6] 组合校验：8 个条目均在 roster 中
[5/6] 服务已启动：http://127.0.0.1:53721/?token=***，零未激活条目
[6/6] HTTP 可达：根路径 303
验证证据：启动冒烟（8 插件真 boot）｜ RC=0 ｜ 失败清单=无
```

- **是否出现 URL**：出现，`http://127.0.0.1:53721/`（端口 `--port 0` 随机）。
- **是否零未激活 / 零导入失败**：是。判据不是「起得来」而是 `smoke.mjs:40` 的 `DEGRADED = /did not activate|failed to import/i`——dsh 对插件 import 失败只降级为 warning 并照旧启动，故「零未激活」才具判别力。
- **本包在覆盖范围内**：8 个 bundle 为 `dsh-cost-panel, dsh-figma-mcp, dsh-git-worktree, dsh-open-design-mcp, dsh-open-in-editor, dsh-prompt-hub, dsh-session-notification, dsh-ui-plus`；本包为双半区（`package.json` 声明 `dsh.client.platform=web`，`lib/index.js` 与 `lib/client.js` 均已产出并链入）。

**smoke 实际做到什么**：真实 dsh CLI 进程 → 临时 `DSH_HOME` 与独立 `smoke` profile → 8 个 bundle 挂载进 `dsh.profile.bundles` → 真实 boot web 服务 → 打印可访问 URL → HTTP 根路径 303 可达；证明构建产物能加载到达第一个可用状态，含浏览器侧半区。

**smoke 没做到什么**：只断言「条目激活 + 服务可达 + 零降级」，不驱动任何业务行为。对本 feature 的可见行为（响一声、系统通知弹出、点击回会话、权限拒绝、设置页交互）**零覆盖**；也不覆盖声音、通知、权限等任何 OS 侧观测点。

## 4 未覆盖的运行时交互面（缺的要件）

设计 `design.md:687-691` 的 `§E2E/UI 测试` 三项，与 7.1 §5 转交的五项，合并去重后为下列五条。**无任何任务执行过**，本会话同样不可执行：

| # | 交互面 | 出处 | 为何本会话不可执行 |
| --- | --- | --- | --- |
| 1 | 真实系统通知弹出，点击回到对应会话 | design:691、7.1 §5-2 | 需桌面 GUI 与 OS 通知中心作为观测点；冒烟宿主在无常驻 GUI 的进程里，通知是否弹出、点击是否被平台回调都无断言面 |
| 2 | 完成事件「恰好响一声」 | design:690、7.1 §5-2 | 声音的可听性属人工观测；代码只输出播放帧，没有音频输出可断言 |
| 3 | 两个真实浏览器页面同时在线只响一次 | design:690 | 需两个真实页面 + 一次真实完成事件 + 声音观测；现有证据只到单播规则的单元/集成层（`validate-full.md §2` 需求 1.1 行、`host-playback-notification.spec.ts:385`） |
| 4 | 通知权限被拒绝后声音仍播放、控制台无未捕获错误 | design:691、7.1 §5-5 | 需真实浏览器权限交互（拒绝态无法在无 GUI 会话中稳定构造） |
| 5 | 设置页 9 字段可交互、保存生效 | design:689、7.1 §5-1 | DOM 层由 `settings.spec.tsx` 覆盖，但真机渲染与「保存后即时生效」的端到端回写未在真实 GUI 核 |

这些不是「测试没跑」，是**本环境没有对应观测面**。因此 `FEATURE_GO` 的「运行时冒烟 + 设计端到端对齐」两项只到自动化可及的部分，不宣称整体达成。

## 5 结论

**`MANUAL_VERIFY_REQUIRED`**。

- 已有新鲜证据支撑：全量套件与构建（15/15，`RC=0`）、需求覆盖 45/45、跨任务集成（22 份评审全 APPROVED）、设计对齐（组件与契约层）、运行时冒烟的加载与启动层（真 boot + URL + 零未激活）。
- **缺的要件**：§4 的五条人工可观测交互面。在人工过完这五条之前，不宣称 `FEATURE_GO`。
- **另需独立处置（不阻断本断言，但影响可复现性）**：`scripts/base/install/shared.mjs:32` 的 `REPO_ROOT` 少一级，致 `pnpm smoke` 在 HEAD 与 master 均 `RC=1`；建议单开一票修（一行改动）。修好后 §3(b) 的镜像根做法即可退回标准命令。
- **最小人工核对清单**（桌面 DSH，约 5 分钟）：① 装包后插件无报错加载，设置页出现「声音提醒」卡与 9 个字段；② 触发一次主会话完成 → 恰好一声 + 一条系统通知；③ 点击通知 → 回到对应会话；④ 关掉全部页面再触发 → 走宿主原生通知仍提醒；⑤ 拒掉通知权限 → 声音照旧、控制台无未捕获错误；另加 ⑥ 两个页面同时在线触发一次 → 只响一声、只弹一条。

本任务未改源码、未改 `tasks.md`、未提交。
