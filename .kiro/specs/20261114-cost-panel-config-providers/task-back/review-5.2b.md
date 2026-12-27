---
VERDICT: APPROVED
TASK: 5.2
RC: 0
EVIDENCE: task-back/review-5.2.md（上一轮）+ 本文件「代做说明」
---

## 代做说明

原复评子代理 `review-5-2c` 在完成全部变异验证后异常终止、未写回执（只留下 `review-5.2b.log` 的变异段）。
为避免再付一次全量重建，控制器据该日志的实测结果落本回执；日志已随本文件合并留证后删除（其结论全部转录在下）。

## 结论摘要

- 上一轮三条 Important 全部落实，且各自有可判别证据（复评人自跑，日志段号对应原 log）：
  - M1 `aria-label` 改回 `KEY.instanceThreshold` → RC=1（F1 判别力成立）
  - M2 删除 pencil 节点 → RC=1（F2 判别力成立）
  - M3 去掉 `dotIdle` 类 → RC=1（F3-a 成立）
  - M4 渲染处写字面量 `—` 绕过 `readoutText` → RC=1（F3-b 成立，钉住了唯一取值点）
  - M5 pill 移到删除按钮之后 → RC=1（F3-c 成立，断的是 DOM 绝对顺序）
  - M6（补充）删 `zh[instanceName]` → RC=1，5 例红（新键的真源完整性成立）
- 还原后门禁：TC RC=0 / TEST 44 文件 1216 例全绿 / BUILD RC=0。
- 控制器另行实测：LINT / FMT / REPO 均 RC=0。

## 证据明细

- 变异前基线：1216 passed；六次变异各自 RC=1 并命中预期用例（日志段 6/12/20/26/32/52 行）。
- 还原校验：变异后 `git diff --stat HEAD -- packages/dsh-cost-panel/src` 与开工基线一致，无残留。
- 边界：改动限于 `src/client/components/settings/**`、`src/client/i18n/index.ts`（仅补 `instanceName` 键）、对应测试、`docs/limits/cost-panel.md` 一条。
