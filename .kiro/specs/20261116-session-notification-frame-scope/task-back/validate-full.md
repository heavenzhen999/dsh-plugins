RC=0 ｜ 失败清单：无
# 特性级校验（V1）

基线：`worktree/auto-d271968d` @ `5d415ef`；证据为 `pnpm check:all` 一次运行（lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build 九项），RC=0；单包 15 文件 / 213 用例。

## 需求覆盖矩阵

| 需求 | 实现位 | 测试位 | 状态 |
|------|--------|--------|------|
| 1.1 子代理静默 | `status-frame.ts` 成帧过滤 `origin !== 'main'` | `status-frame.spec.ts` 子代理行不入帧；`e2e-playback.spec.ts` R1 | 满足 |
| 1.2 列表外会话静默 | `status-frame.ts` `originOf` → `unknown` 后丢弃 | `status-frame.spec.ts` 列表缺失 / 行值 undefined；R1 含 unknown 行 | 满足 |
| 1.3 同帧只按主会话 | `status-frame.ts` 过滤后成帧 | `status-frame.spec.ts` 一主多子 `toHaveLength(1)` | 满足 |
| 2.1 同请求反复出现不重播 | `engine.ts` `dispatchPending` 查重 | `engine.spec.ts` E17；`e2e-playback.spec.ts` R2 | 满足 |
| 2.2 短暂缺席后同标识重现不播 | `engine.ts` 已播记忆命中即静默 | `engine.spec.ts` E7 / E16b；`e2e-playback.spec.ts` R2 | 满足 |
| 2.3 新标识出现再播 | `engine.ts` 查重未命中即播 | `engine.spec.ts` E19 | 满足 |
| 3.1 主会话停下响完成音 | `engine.ts` `running` true→false 边 | `engine.spec.ts`；`e2e-playback.spec.ts` R4 | 满足 |
| 3.2 同空闲态重复上报不重播 | `engine.ts` `running` 值比较 | `engine.spec.ts`；`e2e-playback.spec.ts` R4 | 满足 |
| 3.3 首帧只基线 | `engine.ts` `baselined` 标志 | `engine.spec.ts`；`e2e-playback.spec.ts` R4 | 满足 |
| 4.1 无状态快照不启动判定 | `client/index.ts:361` 提前返回 | `client-inject.spec.ts` G1d | 满足 |
| 4.2 无列表行全按未知来源 | `status-frame.ts` `originOf` fail-closed | `status-frame.spec.ts` 列表缺失 | 满足 |
| 5.1 文档只描述一种帧语义 | `docs/limits/session-notification.md` 就地改写 | 无自动化测试位，由任务 4 独立评审人工核对 | 满足（人工） |
| 5.2 版本 lockstep 一致 | 六点位 0.7.1 | `tests/version.spec.ts`、`tests/package-assets.spec.ts` | 满足 |

## 跨任务一致性

- 帧范围契约三处一致：`status-frame.ts` 过滤实现、`client-inject` G4/G5 与 `status-frame.spec` 断言、limits 文档表述（「子代理与列表行缺失（`unknown`）的行在成帧时即丢弃」）。
- 判重契约三处一致：`engine.ts` `MAX_PLAY_MEMORY = 10`、`engine.spec.ts` E17–E20、limits 两条新限制（窗口 10、窗口外再播一次、512 淘汰不可达）。
- 版本六点位全为 0.7.1，`README.md:43` 沿革保留 0.7.0。

## 设计端到端对齐

- 四个设计组件均有落点：StatusFrameBuilder（`status-frame.ts`）、TriggerEngine（`engine.ts`）、ClientAssembly（`client/index.ts`，仅验证）、DocsAndVersion（README / limits / 六点位）。
- design 的 System Flows「成帧过滤 → 帧差分 → 判重 → 播放」与 `e2e-playback.spec.ts` R1–R4 的实际链路一致。

## 结论

- **代码级：GO** —— 九项门禁全绿，13 条需求均有实现位，12 条有自动化测试位，5.1 由人工核对覆盖。
- **特性级：MANUAL_VERIFY_REQUIRED** —— 缺两项：(1) 真实 GUI 冒烟（合并后等待回答期间只响一次、揭示/收起不再额外播报、归档会话不引发播报）；(2) 本 worktree 尚未合入 master，使用者当前运行的仍是 0.7.0。
- 未满足需求 ID：无（代码级）。

退出码：0
