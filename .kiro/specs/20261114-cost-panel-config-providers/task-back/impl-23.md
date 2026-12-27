---
STATUS: DONE
TASK: 23.1-23.4
RC: 0
EVIDENCE: task-back/impl-23.log
---

## 变更摘要

- 23.1：`shared/types.ts` 新增 `PROVIDER_WINDOWS`（deepseek/openrouter 空、command-code 与 open-design 两窗）；详情阈值行与设置卡阈值列按它裁剪。
- 23.2：Command Code 读 `credits.monthlyCredits` → `BalanceView.monthlyRemaining` → `InstanceQuotaView` → 读数行尾部「月 41.75 credits」；不设阈值、不着色。
- 23.3：`--dcp-ok` / 设计台 `--ok` 改取标准 `success`（深 #22C55E / 浅 #15803D）。
- 23.4：`formatPercent` 改截断取整（`Math.trunc`）。
- 四票同批实现：四票的文件面高度重叠（同一批 client 显示层文件），逐票提交会互相承载同一处改动，故合并一次提交。

## 证据明细

- `pnpm -C packages/dsh-cost-panel test --maxWorkers=1`：RC=0，61 文件 / 1388 用例全过（新增 5 例：月度档适配器、月度档渲染、阈值裁剪对照等）。
- `pnpm -C packages/dsh-cost-panel typecheck`：RC=0。
- 新增/改动用例：`tests/behaviors/balance/command-code.spec.ts`（月度 credits 只读剩余金额）、`tests/client/components/panels/instance-dialog.spec.tsx`（读数行尾部 credits + 阈值行无月）、`tests/client/i18n/locales.spec.ts`（`unitCredits` 入单位白名单）。
- 失败与修复：import 逗号拼接错误 1 次、阈值行用例签名同步 2 处、i18n 白名单插入位置错误 1 次（均已在提交前修掉）。
