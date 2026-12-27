---
STATUS: DONE
TASK: 6.1
RC: 0
EVIDENCE: task-back/review-6.1.md
---

## Review Verdict
- VERDICT: APPROVED
- TASK: 6.1 全量测试套件与覆盖矩阵
- MECHANICAL_RESULTS:
  - Tests: PASS（未重跑全量，按覆盖层「新鲜」判据读 `task-back/validate-full.log` 段 1：`pnpm --workspace-concurrency=1 -r test` RC=0，9/9 包 / 299 文件 / 5747 用例 / 失败 0；独立核对 9 包磁盘 `*.spec.ts(x)` 计数 88/21/45/25/34/23/30/19/14 与日志逐包 `Test Files` 逐一相同，`skipped` 零命中）
  - TBD/TODO grep: CLEAN（`validate-full.md`、`tasks.md` 各 0）
  - Secrets grep: CLEAN（0）
  - Static checks: PASS（独立重跑 `node scripts/check-repo.mjs` RC=0；落盘段 2 八项 `RC[lint|fmt:check|check:repo|check:standards|check:gate|check:git|typecheck|build]=0`、零 `FAILED=`；消费包 src 内两槽名字面量零命中、`src/client/components/legacy/` 不存在、`document.body` 仅 `searchable-select.tsx:266`、两包版本点位 0.17.0、槽名 13 条、`worktree-switches.ts` 五键、degrade 登记行 79/80 实指 `client/index.ts:331/158`）
  - Boundary: WITHIN（唯一改动 = 未跟踪 `task-back/validate-full.md`；`validate-full.log` 被 `.gitignore:15 *.log` 覆盖；无源码/测试/配置/`tasks.md` 改动、无提交）
  - Boundary audit: CLEAN（5.1 日志丢失、`d5cb5181` 使 5.1 证据过期两处均如实登记，段 2 补跑未触碰前置 spec 与产品源码；未把上游缺陷修进本 spec）
  - RED phase: N/A（收尾验证任务，无行为变更）
- FINDINGS:
  1. `Suggestion`（须在提交前修正）覆盖矩阵 4.2 行的**实现位**写成 `fork-entry-actions.ts:125/198/251`，该文件全文仅 139 行，198/251 不存在；实际点位为 `showError(t('errorForkNoWorkspace'))`:80/90、`errorActivateFailed`:115、`errorForkFailed`:127。三个数字与同行**测试位** `fork-entry-actions.spec.ts:125/198/251` 完全相同，属列间串写。语义（三条失败分支存在）正确，且该行判定已是「未满足」，故不改判决；但证据指针对不上行号即不可复核，须改为实际行号。
  2. `FYI` §2.2 称段 2「339 行」，实测 `validate-full.log:756-1096` 为 341 行；RC 与 8/8 结论不受影响。
  3. `FYI` 结论口径核验通过：`MANUAL_VERIFY_REQUIRED` 明确点名 `2.6`、`4.2` 未满足并另列 `1.2`/`1.4`/`4.3`/`4.4`/`8.1` 五项部分，§3.1 单设「不得计通过」段，未以套件全绿掩盖；`2.6` 反例（`client/index.ts:199` 只判 `matched`，宿主 handler 级 `kind:"error"` 被放行 → 面板 `title` 不出现）与源码逐行对上，`4.2` 未以单测替代。
  4. `FYI` 40 条需求 ID 在 §3 矩阵中逐条齐全（1.1–1.6 / 2.1–2.7 / 3.1–3.6 / 4.1–4.4 / 5.1–5.5 / 6.1–6.3 / 7.1–7.5 / 8.1–8.4），无空洞；抽查 30 余处行号引用（`client-index.spec.ts` 889/908/1314/1326/1335/1645/1757/1773/1786/1837/1869/1909、`panel.spec.tsx` 173/358、`hero-arming-slot.spec.tsx` 73/103/145/165、`manager-modal-state.spec.ts` 18/80、`fork-entry-contribution.spec.ts` 202/310/383、`slot-names.spec.ts` 63/91、`manager-modal.spec.tsx` 1251/1269/1317）均逐行命中，唯 4.2 实现位一处失准。
  5. `FYI` 5.1/5.2 引用准确性核验通过：`impl-5.1.log` 确不在盘上且被 `*.log` 忽略；`review-5.1.md:31` 取证 HEAD 确为 `803f5d86`；`d5cb5181` 确改 `fork-entry-contribution.ts`/`workspace-menu-contribution.ts` 与两 spec，段 2 补跑理由成立；`impl-5.2.md` 逐项表确为 25 行（1.1–1.6、2.1–2.6、3.1–3.6、4.1–4.4、7.5、8.1、8.3），`review-5.2.md` 「21 个 ID」确为计数偏差且已按文件行数校正。
  6. `FYI` 跨任务一致性与设计对齐成立：`run` 守卫在实现（`workspace-menu-contribution.ts:59-63`、`fork-entry-contribution.ts:86-99`：`resolve` 读 `signal`、`run` 只判 `disposed`）、测试（`fork-entry-contribution.spec.ts:383`、`workspace-menu-contribution.spec.ts:166/176`）、`tasks.md:122` Implementation Notes 三处同判据；`design.md:287-299` 的 9 个组件在代码/测试均有落点，`design.md:547` 的 V1 唯一跑全量约定与段 1/段 2 形态一致；槽条目身份（id/order/locale）在 `README:52/75`、`docs/limits/git-worktree.md:12/24` 与注册代码一致。
- REMEDIATION: 无（APPROVED）。提交前建议：① 4.2 行实现位改为 `fork-entry-actions.ts:80/90/115/127`；② §2.2「339 行」改为 341 行。二者均为文档改字，不触发重跑。
- SUMMARY: 全量证据、40 条需求矩阵、5.1/5.2 引用与跨任务/设计对齐均经机械复核成立，`MANUAL_VERIFY_REQUIRED` 与 `2.6`/`4.2` 未满足的点名符合验收规则；仅 4.2 行实现位行号串写与段 2 行数一处笔误需改字。

长证据与逐行核对输出见 `task-back/review-6.1.log`。
