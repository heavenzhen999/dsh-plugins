---
STATUS: MANUAL_VERIFY_REQUIRED
CLAIM_TYPE: FEATURE_GO
RC: 0
EVIDENCE: task-back/validate-full.md
---

## 断言
`CLAIM`：本 feature（`20261117-session-notification-tree-idle-completion`）可交付（`FEATURE_GO`）。

## 结论
**`MANUAL_VERIFY_REQUIRED`** —— 不判 `GO`，也不判 `NO-GO`。

## 要件逐项核对（各附一线证据）
| 要件 | 结论 | 一线证据 |
| --- | --- | --- |
| 全量套件 | 满足 | `pnpm check:all` RC=0，9 项 ok（lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build），日志 `/tmp/gate-check-all-final.log`（最终提交 `4a3b810` 上跑） |
| 需求覆盖 | 满足 | `task-back/validate-full.md` 覆盖矩阵 **16/16**，未满足 0 条（弱覆盖 3：2.1/2.2 为间接覆盖、5.1 属文档类无自动化） |
| 跨任务集成 | 满足 | 同一份报告：四道接缝一致（`parentId` 形状与空串归一、`schedule` 异步契约、双快照中间态被 settle 吸收、六处 0.7.2 互等） |
| 设计端到端对齐 | 满足 | 同一份报告：三组件均有落点，依赖方向仍 `shared → client/behaviors → client`，browser 纯度门 0 新增 import |
| 阻塞任务 | 无 | `tasks.md` 无 `_Blocked:_` |
| **运行时冒烟** | **缺** | `task-back/smoke.md`：worktree 未装载进运行实例，三项冒烟均 `MANUAL_VERIFY_REQUIRED` |

## 缺失要件（必须补齐才能转 GO）
`task-back/smoke.md` 的「人工执行步骤」1–7 未执行，缺的是**真实扬声器出声**这一环：
1. 整树停稳只响一声（需求 1.1 / 1.6）；
2. 主会话提问音仍即时（需求 3.1）；
3. 换轮间隙超过 1200ms 时是否中途误响（`TREE_SETTLE_MS` 取值的唯一未实测风险，需求 1.3 的反面）。

这三项无法用单测替代：238 条用例只证明调度与播放调用链，不证明扬声器出声，也不证明真实轮次间隙下窗口取值合适。
补齐后由人工回填 `smoke.md` 并将本文件结论改为 `GO`；若冒烟三实测中途误响，改判 `NO-GO` 并回改 `TREE_SETTLE_MS`。
