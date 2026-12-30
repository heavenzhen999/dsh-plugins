---
STATUS: APPROVED
TASK: 6.1
RC: 0
EVIDENCE: task-back/review-6.1.log
---

## 变更摘要（裁决）

通过。核心争议点（集线器是否真共享、生命周期是否只有一套）都由代码与自写组合用例双向证实，且删除自建分支后改成了类型必填——不是「靠调用方自觉」的软约定。配置现取落在条款点名的 `src/shared/config-runtime.ts`（仓内 `dsh-cost-panel` 同形），未另造抽象。原生通知的 `NavigationPort` 真接进了组合根，平台探测失败静默有例覆盖。非阻塞项三条来自上游任务（README 旧事实、`r-code`/`r-pkg`/`r-repo` 既有红）或设计文档面漂移，已在 FINDINGS 点名归属，不构成 6.1 的驳回理由。

## 机械检查（本轮独立实测）

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 包测试 | `pnpm -C packages/dsh-session-notification test` | RC=0；23 files / 435 tests 全绿 |
| 类型 | `pnpm -C packages/dsh-session-notification typecheck` | RC=0 |
| 宿主门禁 | `node scripts/check/r-host/index.mjs` | RC=0（6 项） |
| 测试门禁 | `node scripts/check/r-test/index.mjs` | RC=0（5 项） |
| 文档门禁 | `node scripts/check/r-docs/index.mjs` | RC=0（12 项） |
| 静态分析 | `npx oxlint --config .oxlintrc.json --deny-warnings packages/dsh-session-notification` | RC=0（140 规则 / 59 文件，0 错 0 警） |
| 占位与密钥 | 改动 5 个源码文件 grep `TBD/TODO/FIXME/HACK/XXX` 与凭据模式 | 0 命中 |
| 边界 | 9 个 `M` 文件 + 1 个新增（`src/shared/config-runtime.ts`） | 与 6.1「Host composition」+ 3.1/3.2/4.3 交接面一致，溢出项见 F3 |
| RED 证据 | `impl-6.1-red.log`（host-entry 8 failed）、`impl-6.1-red-nav.log`（导航变异 3 failed） | VERIFIED（失败形态即「帧到不了连接」「无 volatile 订阅」） |

## 逐项核对（重点面）

1. **集线器共享**：`routes/events.ts` 删掉了 `opts.hub ?? createPlaybackHub()` 自建分支并把 `hub` 升为 `readonly` 必填；`routes/index.ts` 的 `events` 依赖同升必填、`makeRoutes(deps)` 取消空默认，组合根漏注入在编译期即失败。组合用例「一次完成事件经判定引擎与共享集线器投到播放与通知各一条连接」经真实路由 handler 写出 `event: play` / `event: notify` 帧——自建分支下必为 0 帧（RED 即此形态），属真覆盖而非搭架子。
2. **路由面覆盖**：`events.spec.ts` 现有 role 登记、同角色只收一份、notify 不落播放连接、`close`/`error` 两类注销、400/405/403（含跨站）、HEAD 不登记、心跳，另加「经 `makeRoutes` 装配的连接登记进注入集线器」。role/拒绝/断开齐备；「重入」在路由层不存在，等价面（卸载→再装配）由组合用例覆盖。
3. **生命周期**：全部资源（hub、notifier、dispatcher、engine、signal-source、路由）在同一个 `ctx.effect` 内创建并按逆序释放；`loader/volatile-update` 用仓内既有事件名（`dsh-git-worktree` / `dsh-figma-mcp` 同形），监听器在 effect 外、由 fiber 自动解绑（`R-HOST-ON-AUTO-UNBIND` 明令不得包 effect），effect 释放时把 `reload` 清空。卸载→再装配后 `session/event`、`agent/status`、`loader/volatile-update` 各 1 条、路由 2 条；卸载后时钟推进与 volatile 事件都不再产帧，`hub.dispose()` 关掉长连接。
4. **配置现取**：`readConfig()` 每次判定重新 `readConfigValues(config)` → 逐项 `.get()`；`R-HOST-CURRENT-VALUE` 条款正文点名的落点就是 `src/shared/config-runtime.ts`，且 `dsh-cost-panel` 已有同名同形文件，不是为绕门禁新造的槽位。`check:r-host` 与 oxlint 均绿。
5. **系统通知无页面路径**：组合根以 `createNativeNotifier({ navigation: createSessionNavigation() })` 强制接上导航端口（3.2 的必接交接项），能力探测只在装配期一次；客户端 notify 连接在场时走客户端通道（组合用例的 notify 帧即证明）。点击/探测/失败静默新增 5 例。
6. **文档同步**：`docs/limits` 与 `docs/projects/internal-contracts` 均已就地改写为宿主判定 + 9 项配置 + 事件流 role 单播 + 原生通道与点击限制，旧「客户端引擎 / `uiSession.sessionStatus` / 只做声音」描述已删除，未见新旧并存。

## FINDINGS

- **F1（Important，移交 6.3/7.1，不阻断 6.1）** `packages/dsh-session-notification/README.md` 仍写「只做声音：不产生系统通知」且只列 4 个配置键，`README.en.md` 同；design 的 Modified Files 要求「README 同步配置说明」，但 tasks.md 无票承接。属 spec 面的漏票，不能长期留旧事实与实现并存。
- **F2（Important，移交各自任务或 7.1，不阻断 6.1）** `r-code`/`r-pkg`/`r-repo` 三条红经复核确认落在本任务 diff 之外：`R-CODE-SHARED-TYPES-CONFIG-FILE`（`shared/types/config.ts`）、`R-PKG-SHARED-CONFIG-FILE`（`shared/config.ts`）、`R-PKG-SHARED-USAGE`×3（`dsh-plugin-shared/README.md` 使用方清单）、`R-REPO-LAYOUT`（`.research/`，目录 mtime 2026-12-29 11:51，早于本 spec）。前四项由 1.2/3.1/5.1 带入、不是 master 基线红——7.1 的 `check:all` 会因此 NO-GO，须在 7.1 之前关闭；`.research/` 需控制器裁决（删除或登记布局表）。
- **F3（Suggestion）** 设计文档面漂移两处：`src/shared/config-runtime.ts` 与 `system-notifier.ts` 的 `createSessionNavigation` 都未出现在 design 的 File Structure Plan / Modified Files。实现理由成立（条款点名 + 3.2 交接项），建议 7.1「设计端到端对齐核对」时补记，或由控制器决定是否回改 design。
- **F4（Suggestion）** 原生点击只走 `dsh://open?session=<id>` 深链：design 允许「宿主会话打开能力**或**深链」，但「优先宿主会话打开能力」与「Web 宿主用已知会话 URL」两条都没实现，平台命令桥本身无点击回调。已如实登记进 limits；6.2 验点击路径时须以「尽力跳转」为判据（本机 DSH app `Info.plist` 已注册 `dsh` scheme，深链前提成立）。
- **F5（Suggestion）** 组合测试替身的 `unload()` 整体 `listeners.clear()`，使「订阅清零」「只有一套订阅」两条断言部分证明的是替身行为（真实解绑由 fiber 承担）。若要让断言证明实现侧不累积，可让替身只移除 apply 期间登记的监听。
- **F6（FYI）** `void source.snapshot().then(...)` 无 catch：`snapshot()` 内部兜底不 reject、`engine.ingest` 有 disposed 守卫，风险低；但快照在增量信号之后落地时 `ingestSnapshot` 会用目录值覆盖运行态（只同步不触发）。将来若出现「首帧后漏响」先查此处。
- **F7（FYI）** 直接连调 `apply` 两次（不卸载）会得到两套订阅与两套引擎：与仓内既有组合根同形，受 `R-HOST-ON-AUTO-UNBIND` 约束，生产路径由 loader 先释放旧 fiber，不判违规；组合测试按「卸载→再装配」建模是对的建模。
- **F8（FYI）** 实现者自述的 CONCERNS 处置：`#1`（双 apply）按 F7 不成立为缺陷；`#2`（深链尽力）见 F4；`#3`（README）见 F1；`#5`（SSE 写仍在 `event-stream.ts`）维持 3.1 的 Suggestion，不属本票。

## SUMMARY

集线器真共享、生命周期只有一套、配置现取与导航端口接入均有独立实测与 RED→GREEN 证据；剩余问题均不落在此票边界内。
