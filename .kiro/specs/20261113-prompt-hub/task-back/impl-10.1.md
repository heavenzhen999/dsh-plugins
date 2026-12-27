---
STATUS: DONE
TASK: 10.1
RC: 0
EVIDENCE: task-back/validate-full.md
---

## 变更摘要

- 本轮是第 1 轮评审 REJECTED 后的整改：只改报告结论 + 补两处可自动化缺口；按票面**未重跑** `check:all`、未跑整仓 test。
- **DECISION: `MANUAL_VERIFY_REQUIRED`**：本地整改项（D1/D2/D3/B1）已全部关闭，没有具体失败可驱动 NO-GO；剩余只有两处缺环境前置（真机浏览器交互、真机并存）与一条过期证据收口。
- **四处 drift 全部关闭**：D1 `PanelAnchorRect.source`（`design:459`）、D3 `ClipAction` 三文件 + 目录树（`design:169-172` / `:310`）、B1 `docs/todo` 入 Modified Files（`design:212`）、**D2**——控制器本轮补齐 `routes/shared/route-face.ts`（`design:154`）、`settings/switches.ts`（`design:179`）、`entry-form.module.css`（`design:167`）、`prompt-hub-launcher.module.css`（`design:169`）；我按 **37 个 src 文件逐一比对 Directory Structure：37/37 在树内，遗漏 0、幽灵 0**。
- **§1 评审覆盖度改实数**：`review-*.md` 实测 **29 份**（28 份对应实现票 3.1–9.3 + 1 份 `review-10.1.md`）；34 张叶子票 **28/34** 有评审，缺 **1.1 / 1.2 / 1.3 / 2.1 / 2.2 / 2.3** 六票（逐票点名；其中 1.1 / 1.2 连 `impl-*.md` 都没有，`task-back/` 下无任何文件），补「评审覆盖度降低（≈82%）」声明。
- **补核 2.2 / 2.3**（报告 §1.2）：2.2 的 8.5 原子落盘有判别力证据（inode 变化、旧 inode 句柄读到完整旧文档、无 `.tmp` 残留、并发串行）；2.3 的 4.2–4.4 满足且 4.1/4.6 口径有设计依据（`design:534`）；两票边界干净（提交面只碰各自实现/测试 + `tasks.md`）。
- **9.2/9.3 改标注为「满足（静态）＋已知可自动化缺口」**，并把 9.2 的可自动化缺口补成真用例：`tests/client/components/panels/polish-action.spec.tsx:505` 从真实挂进文档的 `input` 派发 `a`/`Backspace`/`Enter`/`Escape`，断言 `defaultPrevented` = `[false, false, false, true]`（普通键放行、只有 Esc 拦），并断言运行中 Esc 只关结果（请求 `aborted`、草稿逐字不变、`submit` 0 次）。
- **报告瑕疵一并改掉**：§2 新鲜度时态改为「证据产生时刻工作区干净，但本轮测试改动后已不新鲜」；4147 注明是**逐包相加**（`verify-full.log` 无聚合行）；design 引用改为章节名（行号只作补充）。
- **新鲜度**：`verify-full.md` 的全量证据早于本次测试改动 → **已过期**，须在 10.3 收口时重跑一次 `pnpm check:all` 覆盖（预计 4148 passed）；**在这之前 10.2 不得报 `FEATURE_GO`，只能报「缺环境前置的完成断言」**（报告 §2、§8 已写死）。

## 证据明细

| 项 | 读数 | 落盘 |
| --- | --- | --- |
| 单包 test（改后） | **RC=0**，710 passed / 0 failed / 23 文件（较全量证据 +1 = 本轮新用例） | `task-back/impl-10.1.log` |
| 单包 typecheck | **RC=0**，`tsc --noEmit` 无输出 | `task-back/impl-10.1.log.typecheck.log` |
| 全仓 lint | **RC=0**，oxlint 0 警告 | `task-back/impl-10.1.log.lint.log` |
| 变异自检（新用例的鉴别力） | 删掉 `polish-action.tsx:391` 的 `if (event.key !== 'Escape') return` 守卫后 **RC=1**，仅新用例 1 failed / 25 passed；源文件已还原（`git status --porcelain` 对该文件无输出） | `task-back/impl-10.1-mutation.log` |
| 报告 | 52 行覆盖矩阵完整保留，结论 / 声明 / 计数按本轮整改更新 | `task-back/validate-full.md` |

**改动面**：`tests/client/components/panels/polish-action.spec.tsx`（+1 用例、头注两行）；`validate-full.md`、`impl-10.1.md`。**未改**：`src/**`、`tasks.md`、`requirements.md`、`design.md`（design 本轮由控制器改）。

**未做的校验（不掩饰）**：① 未重跑 `pnpm check:all` 与 `pnpm smoke`（票面明令不跑；全量证据已按 §2 标为过期）；② 未补核 1.1 / 1.2 / 1.3 / 2.1 四张缺票（仍是无对抗核验面）；③ 未做真机浏览器与真机并存复核（环境前置仍缺）。
