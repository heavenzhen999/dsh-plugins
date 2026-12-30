---
STATUS: APPROVED
TASK: 6.2
RC: 0
EVIDENCE: task-back/review-6.2.log
---

## 变更摘要（裁决）

本轮通过。上一轮的唯一致驳项（新增 `tests/integration/` 越出布局表）已修：用例移到 `packages/dsh-session-notification/tests/host/routes/host-playback-notification.spec.ts`（10 条用例与断言逐行未变，`../../../src/` import 与 `@module` 路径同步），`tests/integration/` 已不存在，`pnpm check:repo` 从两处红回到只剩 `.research` 一处既有红。测试内容仍成立：真实组合根、真实 SSE 路由、真实引擎/分派器、真实两桥，10 例全绿，两次变异证据在移动后重跑仍分别 2 failed / 4 failed；`src/` 未改，`tasks.md` 未动，未提交。

## 机械检查（本轮 reviewer 自跑，移动后复验）

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 包测试 | `pnpm -C packages/dsh-session-notification test` | RC=0；445 tests 全绿（含本票 10 条） |
| 类型 | `pnpm -C packages/dsh-session-notification typecheck` | RC=0 |
| 测试门禁 | `node scripts/check/r-test/index.mjs` | RC=0（5 项） |
| 静态分析 | `oxlint --deny-warnings <新路径>`、`oxfmt --check <新路径>` | RC=0 / RC=0 |
| 布局门禁 | `pnpm check:repo` | RC=1，但只剩 `.research`（既有，mtime 2026-12-29，早于本 spec）；本票目录红已消失 |
| 代码门禁 | `pnpm check:code` | RC=1，仍是 `src/shared/types/config.ts:11`（5.1 带入，本任务未碰） |
| 占位/密钥 | 新 spec grep | 0 命中 |
| 边界 | `git status --porcelain` | 无 `M`；新增仅新路径 spec 与 task-back 报告 |
| 位置合规 | `.repo-lint.yaml` tests 段、`docs/项目结构.md` 速查树 | `tests/host/routes/` 为既定子目录，`R-TEST-IMPORT-FACE` 归属（import 跨 host/client 多面，落 face 目录）由 `check:test` 机判通过 |
| RED/敏感性 | `impl-6.2-red.log`、`-mutation1.log`、`-mutation2.log`（01:41 移动后重跑） | VERIFIED（10/10 首跑绿；2 failed / 4 failed，失败测试名与断言差异与改动点一致） |

## FINDINGS

- **F1（Important，已关闭）** 原 `tests/integration/` 越出布局表、`check:repo` 新增红；现已改落 `tests/host/routes/`，目录红消失，用例与断言未稀释。
- **F2（Important，移交 7.1，不计 6.2）** `pnpm check:code` 的 `R-CODE-SHARED-TYPES-CONFIG-FILE`（`src/shared/types/config.ts:11`，5.1 带入）与 `check:repo` 的 `.research/`（环境遗留，需控制器裁决删除或登记布局表）仍为非绿项，`check:all` 在 7.1 会因此 NO-GO，须在 7.1 前关闭。
- **F3（Suggestion）** 第 3 例标题称「按角色投递」，但每页只开一条对应角色的桥，hub 同角色广播也不失败（变异 1 只有第 1、2 例红）；跨角色投递又被客户端 `type` 校验吸收，集成层无法证伪。role 隔离现由 `events.spec.ts` 单测守护，建议标题收窄或补「同页两条 notify 连接只收一份」断言。
- **F4（Suggestion）** 组 B–D 直连 `createSystemNotifier({ hub, native })`，`host/index.ts` 的原生装配只在组 A 装配、未在无页面路径上驱动；实现者 CONCERNS 已如实登记，若要整链证据宜在 7.1 补一条经 `apply` 的原生回退例。
- **F5（Suggestion）** 5.7 的「无页面仍执行重复提醒」只覆盖完成提醒（重复提醒由引擎单测守护）。
- **F6（FYI）** 第 7 例「不产生未处理拒绝」依赖 vitest 全局 unhandledRejection 捕获，无显式断言；第 10 例只断言无原生通知与无导航，未断言声音面（无页面时本无 sink，风险低）。

## REMEDIATION

无（通过）。F2 的两处非绿随 7.1 关闭，F3–F6 为非阻塞改进项。
