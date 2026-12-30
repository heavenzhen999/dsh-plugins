---
STATUS: APPROVED
TASK: 4.1
RC: 1
EVIDENCE: task-back/impl-4.1.log
---

## Review Verdict
- VERDICT: APPROVED
- TASK: 4.1 实现客户端播放桥（_Boundary: PlaybackBridge_；需求 1.1, 1.4, 8.3）
- MECHANICAL_RESULTS:
  - Tests: FAIL（`pnpm -C packages/dsh-session-notification test`，RC=1；`Test Files 1 failed | 26 passed (27)`、`Tests 1 failed | 463 passed (464)`。唯一失败为既有旧红 `settings.spec.tsx:734` 行为入口回落值缺 5 个新配置键——3.3 评审时同一用例已在 455 项中红，本任务净增 9 项全绿，diff 与本任务两个新文件无交集，由 4.3/5.1 承接；新 spec 单跑 `9 passed`、`typecheck` RC=0）
  - TBD/TODO grep: CLEAN（两文件各 0 命中）
  - Secrets grep: CLEAN
  - Static checks: PASS（`oxlint --config .oxlintrc.json --deny-warnings` 两文件 0 warning 0 error；`node scripts/check/r-client/index.mjs` RC=0「扫描 8 项」即未引用任何 host 文件；`node scripts/check/r-test/index.mjs` RC=0）
  - Boundary: WITHIN（工作区仅新增 `src/client/behaviors/playback-bridge.ts`、`tests/client/behaviors/playback-bridge.spec.ts`；`client/index.ts`、`sounds.ts`、`shared/**`、`tasks.md` 未改动；`src/` 下除自身外无 `playback-bridge` 引用，接线留给 4.3）
  - Boundary audit: CLEAN（依赖面仅 `shared/reminder-types.ts` 的角色/端点/帧类型与 `sounds.ts`，与 design.md:571 一致；播放/建连/关闭失败都在桥内吞掉，不给出站状态，不反向依赖、不读会话与配置、不做提醒判定，无越界协作）
  - RED phase: VERIFIED（`task-back/impl-4.1-red.log`：实现前同一 spec 以 `Cannot find module .../playback-bridge.ts` 整文件失败、`no tests`；`impl-4.1-green.log` 同命令 9/9。spec mtime 晚于源文件约 2.6 分钟，与其自述「GREEN 后仅补一行 `expect(play).not.toHaveBeenCalled()`」一致，该行不引入新行为）
- FINDINGS:
  1. （FYI，交控制器裁决）`PlaybackBridgeOptions.endpoint` / `play` 由 design 的必填改为可选缺省（design.md:559-561 vs `playback-bridge.ts:25-29`）。方向是加宽、两条注入路径仍保留且有用例（spec:77-83 覆写端点、spec:97-105 缺省声音链），与任务文本「使用共享角色常量构造 role=play 的事件流连接」及 design.md:452「带 role 的端点由共享常量构造」自洽，故不算静默替换；但 4.2 的通知桥在 design 里同样是必填端点，若照 design 写，4.3 装配会出现「一条免填、一条必填」的不对称。建议裁决一次：4.2 采用同一形态，或本 feature 收口时给 design.md:559-561 补一行。不阻塞。
  2. （Suggestion）`PLAYBACK_ROLE = SINK_ROLES[0]`（`:14`）按数组位置取角色，且 `: SinkRole` 注解把 const 元组推出的 `'play'` 拓宽成联合类型；顺序变更只靠 spec:71 的 URL 断言兜住。改成 `const PLAYBACK_ROLE = SINK_ROLES[0]`（保留字面量类型）或补一个具名共享常量即可去掉位置耦合。
  3. （Suggestion）自加的两条静默分支无用例：建连失败（`:101-107`，报告称「下次 start 再试」）与 `close()` 抛错（`:113-118`）。另 `createSource` 成功而 `addEventListener` 抛错时，`next` 既未赋给 `source` 也未 `close()`，会留下打开的 SSE 且下次 `start()` 再建一条；原生 `EventSource` 下不可达，但既然写了 catch，建议 catch 内 `next?.close()` 并补一条「建连失败后再 start 可重试」用例。
  4. （FYI）报告把 `check:pkg` 红只写成「shared README 消费方清单」，实际 `impl-4.1-pkg.log` 有 4 处：另 2 处是 `shared/config.ts` 的 `R-PKG-SHARED-CONFIG-FILE`（`REPEAT_INTERVAL_MINUTES` 导出与导出顺序），属 1.2/1.5 遗留、非本任务产物。收口按日志全量处置，勿只按报告摘要。`check:code` 已独立复跑，唯一违规仍是 `shared/types/config.ts:11`；`check:repo` 红为既有未跟踪 `.research/`。三处均与本任务 diff 无交集。
  5. （FYI）需求覆盖已核对（只用原始章节号）：1.1 由宿主 SSE 单播（design.md:204/210）叠加桥内 occurrence 去重（`:89-90`，spec:107-120）；1.4 桥只建推送连接、无拉取/游标、`start()` 不发声（spec:73-74）；8.3 播放异常吞掉且不影响后续帧（spec:122-133），`playKindSound` 自身亦有内层静默（`sounds.ts:147-153`）。`EventSourceLike` 形参取 DOM `Event` 的可赋值性由 `defaultEventSourceFactory` 的 `new EventSource(url)` 经 `tsc --noEmit` RC=0 机械证明，CONCERNS 该项成立。
- REMEDIATION: 无（非驳回）
- SUMMARY: 播放桥落在 PlaybackBridge 边界内、按设计行为实现且五项可观察完成均有针对性用例，仅存已披露的接口加宽待 4.2/4.3 对齐，无阻塞项。
