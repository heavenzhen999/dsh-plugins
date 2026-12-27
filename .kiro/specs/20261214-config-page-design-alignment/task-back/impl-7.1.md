---
STATUS: DONE
TASK: 7.1
RC: 0
EVIDENCE: task-back/validate-full.md, task-back/validate-full.log
---

# 回执：7.1 V1 整改（第 1 轮）与重跑

## 整改内容

- lint：删除 `packages/dsh-cost-panel/src/client/components/settings/config-provider-card.tsx` 未使用的 `DEFAULT_QUOTA_CONFIG` 导入，删除 `packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx` 未使用的 `UPDATE_FAILED_LABEL` 声明；同时消掉 `cost-panel-settings-card.tsx` 4 处 `unicorn/no-useless-fallback-in-spread` 警告（展开空对象回落不再必要），使 `lint`（`--deny-warnings`）归零。
- 文档口径：design.md:124 / :194 改为「保留可选 `title` prop 以兼容调用方，但不在渲染树输出」；design.md:212 与 tasks.md 4.1 补写 `forkInherit` 配置为 volatile，运行期监听 `loader/volatile-update` 按新值重新挂/摘继承处理器。
- `task-back/validate-full.md`：9.2 测试位补 `tests/behaviors/fork-inherit.spec.ts:80` 行为主断言（父归属命中：bind 恰调用 1 次，createdBy 为子会话 id）；删除无依据的「与 5 个任务级回执读同一份证据」表述；按本轮新证据更新读数与剩余项。

## 当前验证结果（HEAD `3e76c33d` 后 r3 重跑）

- 全量测试：`pnpm -r --workspace-concurrency=1 test` → RC=0，9 包 275 文件 / 5507 用例全过，失败清单为空。
- 仓门禁：`pnpm check:all` → RC=0，9/9 全过（含 check:git）。
- 证据落盘：`task-back/validate-full.log`（首行 `RC=0 | failure-list: none | full-suite ... RC=0`，末行 `exit code: 0`）；采集时间 2026-12-15T12:15:48+08:00，晚于 HEAD `3e76c33d` 提交时间 2026-12-15T12:12:21+08:00。
- 报告更新：`task-back/validate-full.md` 覆盖矩阵未满足项只剩 12.1 / 12.2 / 12.3（用户裁决延后，任务 3.5 带 `_Blocked:_`，实现仅在 `git stash@{0}`）；跨任务一致性与设计对齐按 HEAD 状态复核，已改的 design.md / tasks.md 口径已反映。
- 结论：**NO-GO**，未满足需求 ID：**12.1、12.2、12.3**（受规则面 `R-1-CM-RT-2` / `R-1-CM-RT-10` 阻塞）；机械门禁 9/9 全绿，无其它可修项。
- 约束遵守：未改源码、未改 `tasks.md`、未建提交、未 `git stash pop`。

## 7.3 收尾

- 证据复跑与形态复核见 `task-back/evidence-recheck.md`；证据路径已写回 `spec.json` 的 `evidence` 字段。
