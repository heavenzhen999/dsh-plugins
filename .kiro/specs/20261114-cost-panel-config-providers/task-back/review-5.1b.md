---
VERDICT: APPROVED
TASK: 5.1（第 2 轮复评：仅 FINDING 1/2/4 + F5 更正）
RC: 0
EVIDENCE: task-back/review-5.1b.log
---

## 结论摘要

1. **F1 真修好**：R5（`settings.spec.tsx:447-448`）断言对象为 `[data-instance-label]`——即 `provider-panel.tsx:174` 的 `instanceSub`，是 `displayName` 的**唯一**对外投影；删掉空名回退 → 恰好 R5 一条转红（`expected '' to be 'DeepSeek'`），还原后 25/25 绿。
2. **F2 真修好**：卡体 `SAVED_HOLD_MS = 2000`（`cost-panel-settings-card.tsx:83`），语义与 shared `settings-card-shell.tsx:134` 同值同纪律（2s 后回 `idle`，`error` 不设驻留）；去掉驻留定时器 → 恰好 W8 一条转红，还原后绿。常量钉在 2000（改 3000 → W8 转红）。
3. **F3 裁决落点未被实现者触碰**：`tasks.md` 与 `docs/limits/cost-panel.md` 的修改时间 **16:37:37**，早于实现者本轮全部源码改动（16:46:01 / 16:46:38）；impl 回执亦自述「本票未触碰」。diff 内容为控制器裁决文本，非实现者笔迹。
4. **F4 收口干净**：卡文件 export 面只剩 `CostPanelSettingsCardProps` / `CostPanelSettingsCard`；8 个名字的外部消费者全为 0。
5. **F5 已更正**：复现 RED 实测 `15 failed | 10 passed (25)`，与 impl 回执第 22/28 行的更正逐字一致。
6. 遗留两处**非阻塞** Suggestion（不改变 APPROVED）：卸载清理无测试守护；卡文件注释对 `SettingsPathOp` 的取用方描述不准。

## 证据明细

### A. 门禁（还原后终态，全部 RC=0）

| 门 | 命令 | RC | 结果 |
|---|---|---|---|
| TC | `pnpm -C packages/dsh-cost-panel typecheck` | 0 | 无输出 |
| TEST | `pnpm -C packages/dsh-cost-panel test` | 0 | 43 files / 1185 tests passed |
| REPO | `pnpm check:repo` | 0 | 18 段 / 9 包通过 |

### B. 两次（实为四次）变异自证

基线：单文件 `settings.spec.tsx` `25 passed (25)`，`BASE_RC=0`。

| 变异 | 改法 | 结果 | 落点 |
|---|---|---|---|
| **A（F1）** | `provider-panel.tsx:167` 删空名回退，改 `const displayName = instance.label` | `MUTA_RC=1`，`1 failed \| 24 passed`；`AssertionError: expected '' to be 'DeepSeek'`，仅 R5 | 精确命中 |
| **B（F2）** | `cost-panel-settings-card.tsx` 删 `markRow` 内 `setTimeout` 驻留块 | `MUTB_RC=1`，`1 failed \| 24 passed`；`expected <span class="_statusSaved_">已更新</span> to be null`，仅 W8 | 精确命中 |
| **C（F2-③）** | 删整个卸载清理 `useEffect` | `MUTC_RC=0`，`25 passed` | **无守护**（见 Suggestion-1） |
| **D（F2-④）** | `SAVED_HOLD_MS` 2000 → 3000 | `MUTD_RC=1`，仅 W8 | 值被钉住 |

无 `-- maxWorkers` 过滤（本仓 `-- <name>` 不生效），单文件口径实际跑全量单文件。

### C. 还原证明（零残留）

四次变异每次均用原文精确 replace 还原，终态：

```
$ git diff --stat HEAD -- packages/dsh-cost-panel/src
 .../settings/cost-panel-settings-card.module.css   | 195 ++++-------
 .../client/settings/cost-panel-settings-card.tsx   | 229 ++++++-----
 .../src/client/components/settings/provider-panel.tsx         | 383 ++++---------------
 .../src/client/components/settings/settings-model.ts          | 223 ++----------
 4 files changed, 339 insertions(+), 691 deletions(-)
```

`git status --porcelain -uall` 与开工首条命令的清单**逐行一致**（7 M + 2 ??：tasks.md、limits、4 个 src、settings.spec.tsx、impl-5.1.md、review-5.1.md），无残留临时文件、无 stash 残留（RED 复现用的 `git stash push/pop` 已 `Dropped`）。

### D. F3 落点未被动

- `tasks.md` mtime `Nov 16 16:37:37`，`docs/limits/cost-panel.md` mtime `Nov 16 16:37:37`；
- 实现者本轮源码 mtime `16:46:01`（provider-panel）/ `16:46:38`（settings-card）；
- impl-5.1.md:18-19、:51-52 自述「本票未触碰 `tasks.md` 与 `docs/limits/**`」。
- 二者 diff 均为控制器裁决文本（`范围外（由控制器裁决）` 段 + limits 新增条目），实现者未改写。

### E. F4 grep 结论（全仓 `src` + `tests`，排除 `settings-model.ts` 自身）

| 名字 | 外部消费者 | 模型内自用 |
|---|---|---|
| `PROGRESS_DIMENSIONS` | 0 | 1 |
| `parseWarnThreshold` | 0 | 1 |
| `parseLowThreshold` | 0 | 3 |
| `numberField` | 0 | 2 |
| `ThresholdField` | 0 | 1 |
| `ProviderRowValue` | 0 | 2 |
| `CostPanelSettings` | 0 | 1 |

对照组（仍活）：`PROVIDER_IDS` 21、`DEFAULT_WARN_THRESHOLD` 6、`DEFAULT_LOW_THRESHOLD_PERCENT` 5、`DEFAULT_PROGRESS` 4、`CURRENCIES` 3。

- **① 卡文件转出已全部删除**：`cost-panel-settings-card.tsx` 的 `export` 面只剩 `CostPanelSettingsCardProps`（:57）与 `CostPanelSettingsCard`（:278），无 `export {…} from './settings-model.ts'`。
- **② 模型模块仍被正常消费**：`provider-panel.tsx:33` 取 `parseQuotaThreshold`/`NumberField`/`ThresholdKey`，卡体 :44 取 `REFRESH_MS_OPTIONS`/`fill`/`ThresholdKey`，测试 `settings.spec.tsx:42` 与 `instances-locales.spec.ts:16` 径自 import 模型模块——符合「消费者径自 import 模型模块即可」，不算缺陷。
- **③ 注释与现状**：主注释（:47-54）「唯一外部消费者 `register.ts` 只 import `CostPanelSettingsCard`」经核 `register.ts:48` 逐字成立。

### F. 遗留 Suggestion（非阻塞）

- **S-1（Suggestion｜测试缺口）** 卡体卸载清理（`cost-panel-settings-card.tsx:118-126`）真实存在且 `liveRef` 守卫到位（:134/:144），但**无测试守护**：变异 C 删掉整块后 `25 passed`。当前无 W 用例在 2s 驻留窗口内卸载。行为正确、风险低，建议 5.2 补一条「驻留期内卸载不告警」的用例。
- **S-2（Suggestion｜注释精度）** 卡文件 :52 写「测试取 `fill` / `SettingsPathOp`」，实测 `SettingsPathOp` 由 `settings.spec.tsx:23-28` 从 `@heavenzhen999/dsh-plugin-shared/client` 直接引入，**不经** `settings-model.ts` 的转出（该转出 `settings-model.ts:91` 现外部消费者为 0）。表述应删去 `SettingsPathOp` 或改为「测试取 `fill`」。
- **S-3（FYI｜与控制器表述的差异）** 控制器要求「复用同值常量而不是另写一个不同的数」：shared 的 `SAVED_HOLD_MS` 是 `settings-card-shell.tsx:134` 的**模块私有常量**，未进 `client/index.ts` 导出面，技术上无法 import 复用。实现选择「镜像 2000 + 注释写明同值理由」，值一致且被变异 D 钉住，判为可接受；若要真正单源，需 shared 先导出该常量。
