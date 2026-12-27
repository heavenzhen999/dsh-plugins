---
STATUS: DONE
TASK: 10.1
RC: 0
EVIDENCE: task-back/review-10.1.md
---

## 变更摘要

复评（第 3 轮，仅核上轮 REMEDIATION 三条）。**三条全部成立 → VERDICT: APPROVED**。

我自跑机械比对（脚本解析 `design.md:127-199` 的目录树按缩进重建路径）：
`树 src = 37 | 实际 src = 37 | 遗漏 0 | 幽灵 0` —— D2 真实关闭。
`DECISION: MANUAL_VERIFY_REQUIRED` 与实际相符：本地整改项（D1/D2/D3/B1）全清，剩余仅两类缺环境前置。

## 证据明细

### 1. D2 关闭（已核，命令可复跑）

我自写的解析脚本（按 `│ ├ └` 前缀宽度 / 4 算层级、复合路径如 `i18n/index.ts` 拆开、剥掉注释）：

```
树 src: 37 | 实际 src: 37
遗漏: 0
幽灵: 0
```

对照上轮我指出的两处真实残留，两行均已入树：

- `design:167` `panels/entry-form.module.css`
- `design:169` `panels/prompt-hub-launcher.module.css`

控制器声称的机械自查（37 文件逐一比对、遗漏 0）**复核成立**。

### 2. 报告已无相反表述（已核）

`grep -n 'D2\|route-face\|switches\|残留' validate-full.md`：

- line 26：「D1 / D2 / D3 / B1 全部关闭」+「Directory Structure 与 `src/**` 实际布局 37/37 一致」
- line 166：「**D2 关闭（机械核对）**：实际 37 个文件，逐一比对 `design:125-197`，37/37 全部在树内，遗漏 0、幽灵 0。控制器本轮补的正是上一轮遗留的四处：`routes/shared/route-face.ts`（`design:154`）、`settings/switches.ts`（`design:179`）、`panels/entry-form.module.css`（`design:167`）、`panels/prompt-hub-launcher.module.css`（`design:169`）」
- line 211 / 330：同口径

全篇**没有**「route-face / switches 仍是残留」这类与现实相反的句子。上轮用「仍未列 route-face/switches」的错误清单已彻底替换。

### 3. DECISION 与实际相符（已核）

line 214：「机械项全绿、52/52 有实现位、跨任务契约 6/6、设计对齐无漂移（Directory Structure 37/37）、边界无溢漏、阻塞任务 0 —— 本轮的本地整改项（D1/D2/D3/B1）已全部关闭，**没有具体失败可供 NO-GO 驱动**。剩下的只有两类「必需校验无法完成」：① 包未装载进运行 profile（同宽贴合 ≤2px / 真实 Tab 序列 / 真实 `mousedown` 折叠选区）；② 未与上游同装（真机并存截图）。二者已登记 `manual-verify.md`，属缺环境前置而非本地可整改缺陷。」

- 判据落点正确：`kiro-validate-impl`「必需校验无法完成时返回 MANUAL_VERIFY_REQUIRED」；且已明说本地整改清单清零，**没有**把 D 类文档项塞回 MANUAL 充当挡箭牌。
- 证据过期声明同步到位：line 32/35 与 line 117 都写明本轮 `polish-action.spec.tsx` 晚于全量证据、`verify-full.md` 已过期、须 10.3 重跑（预计 4148 passed），**10.2 不得据此报 `FEATURE_GO`**。
- 覆盖计数自洽：line 23/208 已从「50/52」更新为「51/52 有自动化测试位（50 完整 + 9.2 部分自动化），9.3 纯静态」，与新增 keydown 用例一致。
- 上一轮 Critical 保持关闭：28/34 实数 + 六票点名 + 82% 降级声明（line 59）仍在。

### 4. 一处行号偏差（Suggestion，不影响结论）

报告 line 21 / 165 称「B1 已由 `design:212` 登记」，实际那行是 shared 的槽名钉值 spec；`docs/todo/20261113-路由面门禁落差.md` 的登记在 **`design:216`**。内容成立（B1 确已入 Modified Files），仅行号差 4 行，建议顺手改。

### 5. 本轮未做

- 未重跑 `pnpm check:all`（证据已声明过期，按纪律归 10.3）；未重跑单包测试（上轮已抽样 typecheck RC=0，此后代码改动仅新增一条测试）。
- 未复核 2.2/2.3 补核正文（沿用上轮判定，只确认其存在与限度声明）。
