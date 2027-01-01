---
STATUS: READY_FOR_REVIEW
TASK: 5.1
RC: 0
EVIDENCE: task-back/impl-5.1.log
---

## 变更摘要
- 只改测试面，5 个 spec 文件共 +150 行新增 6 条用例；未改 `src/host/**`、`tasks.md`、旧 test 或其它包，未 commit。
- `usage-fold.spec.ts`（19）：补 `seq` 乱序时按事件到达顺序折叠（不按 seq 排序）。
- `usage-projection.spec.ts`（86）：补缓存读取只读性（深冻结快照、返回独立四桶对象）。
- `turn-usage.spec.ts`（19）：补 route 的 `model` 为空、`provider/model` 非字符串、缺键时整体省略 `routes`。
- `usage-reader.spec.ts`（46）：补 `readLog` 缺失/返回 undefined/null/非对象/缺 `events`/`events` 非数组/null → 事件不可读并由可用投影兜底；补 `liveSession` 返回非对象句柄被忽略并回退缓存投影。
- `install.spec.ts`（8）：补 `session` 为 `null`/`undefined` 时忽略且不抛错。
- 所有测试为纯内存替身，不访问真实 `~/.dsh`、真实持久化或网络，不写盘、不依赖宿主私有测试导出；未发现实现与 design 契约不符（无 CONCERNS/BLOCKER）。

## 证据明细

### 覆盖矩阵（design Testing Strategy 第 1–4、6 项）
| 契约 / spec | 覆盖点（用例数） |
| --- | --- |
| 1. `usage-fold.spec.ts`（19） | v1 `data.usage` 与 v2 stream 尾 usage 等价（89/96/126，含宿主 wire-view fixture）；同键同值不重复计（162）；同键替换（170）；`llm/retry-started` 命中/未命中关槽（209/223）；`assistant/attempt` finish 关槽与同值关槽、message finish 不关槽、finish 缺样本不关槽（237/263/276）；乱序按到达序（新增 386 前）；畸形跳过（290）；幂等/不改入参（352）；单槽常数状态（386）；窗口 turns/steps/usageReports/reasoningReports 与 seq 下标兜底（408–553） |
| 2. `usage-projection.spec.ts`（86） | live 正常/只读/全 0 有效/键集合/类型形状（105–178）；缓存命中/不传 `acceptLowerFormatVersion`/只读（新增 196 前）/未命中 undefined/null（196）；惰性求值（207）；不调 readSession/openLog（227）；服务缺失/null/抛错（248–269）；方法缺失/非函数/抛错（271–310）；快照形状、values、缺 tokenUsage、meta.error、asOfSeq 非有限、四桶缺失/非法值矩阵（312–419） |
| 3. `turn-usage.spec.ts`（19） | 真实 derive 完整轮 reasoning 求和+routes 去重保序（94）；同 provider 不同 model/首次顺序（119）；reasoning=0 视为上报（141）；混合轮缺 reasoning 整体省略（158）；混合轮缺 routes 整体省略（175）；route provider 空（192）与新增 model 空/非字符串/缺键整体省略（新增）；未闭合/被 turn/start 截断/无匹配 turn/end（204/227）；derive undefined/总量矛盾/抛错降级（251/280/307/334）；越界带用量轮去重（348/371）；reasoningState 三态（reported：94/141；none：395/406；unreported：158/334）；空日志（406）；derive 仅收完整段原始切片（425）；幂等/不改事件（456） |
| 4. `usage-reader.spec.ts`（46） | live 投影主路径 `seqFrom:0/seqTo`（112）；缓存命中与 header 优先级 live→log→resolveHeader（155/189/209/226）；水位滞后回退缓存/事件（243/267/288）；无投影服务/无快照走事件（314/334）；服务惰性重求值（351）；事件不可读+live/cache 投影 `events-unavailable`（370/409/619）；全部不可读 `unreadable-session`/`seqTo:-1`（439）；空日志 complete（466）；空 sessionId 跳过 seams（539）；全部 seam 抛错/投影方法抛错/resolveHeader 抛错（580/649/679）；新增 `readLog` 缺失与 6 种畸形兜底（新增）；新增 `liveSession` 非对象回退缓存（新增）；meta.error（496/512）；sort by seq 且不改入参/缺 seq 下标（835/876）；reasoning 省略与 ratio 条件（696/735/779/800）；幂等与无常驻事件副本（901）；delta 首次/后续/空窗口/基线缺失（926/953/990/1017/1133/1174/1213/1242）；delta 不消耗游标与后代不推进（1046/1084）；delta complete/gaps（1259）；异常样本不抛（1304）；重复 delta 幂等（1344）；256 上限 LRU 淘汰与刷新重置（1366）/累计不刷新 LRU（1412） |
| 6. `install.spec.ts`（8） | 仅订阅一次 `session/event` 与无事件 undefined（51）；接口类型（62）；同步/异步 disposer（73）；订阅失败不抛（86）；有效 id 覆盖（100）；非法 id 忽略保留上次值（113）；新增 null/undefined session 忽略（新增）；handler 只读 `session.id`、不触碰 event/其它字段（125） |
| 补充 `event-source.spec.ts`（19，未改） | 随同验证运行，全部通过 |

### 验证命令与结果
- 聚焦测试：`pnpm -C packages/dsh-cost-panel exec vitest run tests/host/behaviors/usage-fold.spec.ts tests/host/behaviors/usage-projection.spec.ts tests/host/behaviors/turn-usage.spec.ts tests/host/behaviors/usage-reader.spec.ts tests/host/behaviors/install.spec.ts tests/host/behaviors/event-source.spec.ts --maxWorkers=1`
  - RC=0；Test Files 6 passed（6）；Tests 197 passed（197）；0 failed。
  - 原始输出：`task-back/impl-5.1.log`。
- 类型检查：`pnpm -C packages/dsh-cost-panel exec tsc --noEmit`
  - RC=2；共 12 条错误，全部为任务 5.2 承接的旧中间态（`src/host/behaviors/usage-index.ts` 8、`tests/host/behaviors/usage-index.spec.ts` 2、`tests/host/behaviors/usage.spec.ts` 2）；本任务 5 个 spec 与 `event-source.spec.ts` 为 0 条。
- 变异判别验证（临时改动 5 个生产文件、跑完即 `git checkout --` 还原，未提交）：
  - 变异：fold 按 seq 排序；projection 返回共享 view 对象；turn-usage 去掉 model 校验；reader 将非数组 events 归一为空数组；reader 接受非对象 live 句柄；install 去掉 session 可选链。
  - 结果：RC=1，11 failed / 167 passed；6 条新增用例全部失败（`seq 乱序时按事件到达顺序折叠`、`不修改宿主缓存快照对象`、`route 的 model 为空或 provider/model 非字符串时整体省略 routes`、`readLog 缺失或返回畸形形状…`、`liveSession 返回非对象句柄…`、`session 为 null 或 undefined…`），另有既存 projection 只读/live 用例同时失败。
  - 还原后 `git status --porcelain` 仅 5 个测试文件为 M，最终聚焦测试复跑 RC=0（197 passed）。
- 范围核对：`git diff --stat` 仅 5 个测试文件（+150 行）；未改 `tasks.md`，未 `git commit`。
