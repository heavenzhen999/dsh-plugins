---
VERDICT: APPROVED
TASK: 1.2
---

## 核查摘要

- 改动面（`git status --porcelain`）：`src/behaviors/config.ts`、`src/routes/shared/instance-ops.ts`、四个测试文件，另 `tasks.md` 勾选；全部落在 design.md:156-171 的 Modified Files 内，无越界（无发现 / 凭据 / 读数 / 路由投影 / client 展示改动）。
- 读取面：`instanceSchema.sourceProviderId` 由五家 union 改为 `z.string().min(1)`，`kind` 仍为 `CONFIG_PROVIDER_KINDS` 五套 union（design.md:401-402）；值面投影与迁移分支未见任何按五家过滤实例的逻辑（`shared/config.ts:294-313`）。
- 写入面：`draftFromBody` 只剩「非空字符串 + 方案属五套」，`isPanelProvider` / `panelChannelOf` / `isCompatiblePair` 与 `unknown-provider` / `incompatible-kind` 两条拒绝路径已删除，src 内无残留引用；空串 / 非字符串 / 非法 kind / 缺键 / 越界键仍各自被拒。
- 机械：test RC=0（72 文件 / 1837 用例全过，见 impl-1.2.log:85-86）；fmt:check RC=0（647 文件合规）；typecheck RC=2，10 条 TS 全部落在 balance-scheduler / harness-providers / index.ts / route.ts / state.ts / route-integration.spec.ts，属 2.x–5.x 承接，不在本任务文件内。
- RED：impl-1.2.red.log 记 9 条先红，覆盖本任务新增断言（仅 D5 默认名回落先绿——旧实现本就回落原名，见发现 3）。
- 证据新鲜度：最后一次源码 / 测试改动 12:52:30–12:53:43，日志 12:54 生成，晚于全部改动，按落盘证据采信，未复跑。
- 占位符 / 凭据 / `any`：改动文件内 grep 全清（RC=1）；测试为行为断言（状态码、写缝载荷、`/state` 再读出逐字节相等），非搭架子。

## 发现明细

1. **Suggestion** — `defaultLabelFor` 的基名表取 `PROVIDER_LABELS`（方案域表），对通道 `deepseek-official` 会落到「回落原名」分支，得到 `deepseek-official` 而非 `CHANNEL_LABELS` 的 `DeepSeek`（`shared/types.ts:66-80` 明示两表不可互换）。本任务验收不覆盖默认命名，且 `opencode-go-2` 回落原名正确；建议由任务 6.2 决定基名该查哪张表（或两表合并查），不在 1.2 内改。
2. **FYI** — 客户端测试仍以已删除的码 `incompatible-kind` 做 mock / 注释（`tests/client/behaviors/api.spec.ts:265-272`、`tests/client/components/settings/add-provider-dialog.spec.tsx:145`）。属 5.x / 6.x client 面收口，非本任务越界。
3. **FYI** — D5 用例在 RED 阶段即绿：旧 `defaultLabelFor` 已按 `?? sourceProviderId` 回落，故它只守护「回落不被移除」，不构成本任务的 RED 信号；D1–D4 已足够证明校验放宽。
4. **FYI** — `isChannelId` 与 schema 均为「长度 > 0」，只含空白的通道 id（如 `'   '`）仍被接受，两处判据一致；与任务原文「通道非空」字面相符，如需收紧为「非空白」属后续规格决定。
