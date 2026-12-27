---
DECISION: MANUAL_VERIFY_REQUIRED
FEATURE: 20261114-cost-panel-config-providers
SCOPE: 批三（任务 18.1–21.3）
HEAD: fdc0bae+
---

## Validation Report

- DECISION: MANUAL_VERIFY_REQUIRED
- MECHANICAL_RESULTS:
  - Tests: PASS（`pnpm check:all` RC=0，9/9 项；`dsh-cost-panel` 61 文件 / 1383 例全过；证据 `task-back/validate-batch3.log`，未重跑——代码自证据产生后零改动）
  - TBD/TODO grep: CLEAN（2 处命中均为 `docs/todo/…` 路径引用，非待办标记）
  - Secrets grep: CLEAN（5 处命中全为测试哨兵值 `sk-*` / `amr-ctl-*`，用于「明文不得泄漏」负向断言）
  - Smoke boot: MANUAL_REQUIRED（本 worktree 无 `dsh` CLI：`command -v dsh` 无输出、`node_modules/.bin/dsh` 不存在，`pnpm smoke` 必 RC=1，与批一/批二同根因）
- INTEGRATION:
  - Cross-task contracts: PASS（实例五键形状 / `broken` 判定 / `no-credentials` 档 / 发现三层供给 / 版本 0.9.0，在实现、测试、文档三处一致；20.1 与 20.2 的回归用例跨面覆盖）
  - Shared state consistency: PASS（`/state` 与 `/refresh` 共用 `buildInstanceViews` 投影，store 用回包覆盖不冲掉 `broken`）
  - Boundary audit: PASS（两处溢出已登记 override：18.4 的 12 文件类型连带、19.3 的 4 处删除连带；其余票均在 `_Boundary` 内；无未声明的新依赖）
- COVERAGE:
  - Requirements mapped: 44/44（`requirements.md` 实为 44 条，此前「43」为计数笔误）
  - Coverage gaps: 无
- DESIGN:
  - Architecture drift: 无（`design.md` §Components and Interfaces 六节均有代码落点；凭据链终态契约由 18.4 接住）
  - Dependency direction: 无违规（host → routes → client 方向未反转）
  - File Structure Plan vs actual: 一致；新增文件 `tests/behaviors/provider-credential-source.spec.ts`、`tests/routes/state-credential-follow.spec.tsx`、`docs/todo/20261119-cost-panel-config.md`
- OWNERSHIP: LOCAL
- UPSTREAM_SPEC: N/A
- BLOCKED_TASKS: 无（tasks.md 无 `_Blocked:_` 标注）
- REMEDIATION: 不适用（非 NO-GO）

## 缺失的校验步骤

唯一缺件是**运行时存活**，须在装 `dsh` CLI 的环境执行：

```bash
pnpm smoke > /tmp/smoke-batch3.log 2>&1; echo RC=$?; tail -n 30 /tmp/smoke-batch3.log
```

并人工核对四项：`/state` 回包实例字段集合不含凭据键、新增弹窗候选表随 DSH 配置跟随、额度条与详情三面读数一致、源 provider 被删时出现损坏态而凭据缺失时不误判。

补齐前本特性不得当作已完成；补齐且核对通过后可升为 `GO`。

## 与 21.1 / 21.2 的证据一致性

三处读的是同一份证据（`task-back/validate-batch3.md` + `.log`），未各跑一次全量：`validate-batch3.md`（21.1 覆盖矩阵）、`verify-completion-batch3.md`（21.2 断言）、本文件（特性级集成校验）均引用同一日志的 RC 与末行。

exit_code=0
