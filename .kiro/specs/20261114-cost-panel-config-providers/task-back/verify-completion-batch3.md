---
STATUS: MANUAL_VERIFY_REQUIRED
CLAIM_TYPE: FEATURE_GO
TASK: 21.2 完成断言（批三）
RC: 0
EVIDENCE: task-back/validate-batch3.md ｜ task-back/validate-batch3.log
---

# 完成断言 · 批三（任务 21.2）

## 断言

`FEATURE_GO` — `20261114-cost-panel-config-providers` 的批三（任务 18.1–21.3）可交付。

## 判定

**MANUAL_VERIFY_REQUIRED**。五要件中四件有新鲜证据，唯一缺口是运行时冒烟——本 worktree 无 `dsh` CLI（全局与 `node_modules/.bin` 均无），构建产物无法在本环境到达第一个可用状态。

按 `kiro-verify-completion` 的规则，「测试通过 + 构建成功」不能替代「运行时能跑起来」；故不判 `GO`，也不判 `NO-GO`（无覆盖缺口、无实现侧设计漂移、无阻塞任务）。

## 要件逐项核对

| 要件 | 证据 | 结论 |
|---|---|---|
| 全量测试套件 | `pnpm check:all` RC=0，9/9 项通过；`dsh-cost-panel` 61 文件 / 1383 例全过（`validate-batch3.log` 末行 `check:all 通过（9 项）`，`validate-batch3.md` 首行 `RC=0 ｜ 失败清单：无`） | 满足 |
| 运行时冒烟 | `command -v dsh` → 无输出；`node_modules/.bin/dsh` 不存在；`pnpm smoke` 在本环境必 RC=1（批一 `task-back/smoke-attempt.log` 同因） | **缺件** |
| 需求覆盖 | 44/44 条验收标准均有实现位与测试位，未满足项 0（`validate-batch3.md` §6；评审 `review-21.1.md` 抽查 14 行逐条对上真实 `it()`） | 满足 |
| 跨任务集成 | 实例五键形状、`broken` 判定、`no-credentials` 档、发现三层供给、版本 0.9.0 五项在实现/测试/文档三处一致（`validate-batch3.md` §4） | 满足 |
| 设计端到端对齐 | `design.md` §Components and Interfaces 六节在代码中均有落点，无架构漂移（`validate-batch3.md` §5） | 满足 |
| 阻塞任务 | `tasks.md` 中无 `_Blocked:_` 标注 | 满足 |

## 新鲜度

证据产生于 `20.3` 提交之后；此后代码零改动（`git status --porcelain -uall | grep -c 'packages/'` = 0），仅新增 `task-back/` 证据与 `tasks.md` 勾选。故本断言用的是当前代码状态的新鲜证据，无需重跑。

## 缺件的补齐方式

在装有 `dsh` CLI 的环境执行：

```bash
pnpm smoke > /tmp/smoke-batch3.log 2>&1; echo RC=$?; tail -n 30 /tmp/smoke-batch3.log
```

并人工核对四项：`/state` 回包的实例字段集合不含凭据键、新增弹窗候选表随 DSH 配置跟随、额度条与详情三面读数一致、损坏态在源 provider 被删后出现且凭据缺失时不误判。

补齐后本断言可升为 `VERIFIED`；在补齐之前，特性的完成状态是「实现与单元/集成证据齐备，运行时待人工核对」。

exit_code=0
