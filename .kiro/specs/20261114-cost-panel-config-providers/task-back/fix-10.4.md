---
STATUS: READY_FOR_REVIEW
TASK: 10.4 版本 lockstep 与已知限制登记（整改轮）
RC: TC=0 TEST=0 FMT=0 REPO=0 STD=0
EVIDENCE: task-back/fix-10.4.log
---

## 变更摘要

只改两处文档：`packages/dsh-cost-panel/README.md`（I1 抬头合回整段）、`docs/limits/cost-panel.md`（I2 五处戳 + S1 + S2 四处引用）。未改行为代码、未改 `tasks.md`、未动版本号、未 commit。

## I1 抬头合回整段（已修）

改后原文（`packages/dsh-cost-panel/README.md:5-11`，一个连续段落，无列表项）：

```
DeepSeek Harness Web GUI 的只读用量与余额面板（**host + client** 插件）：配置单位是
**Config Provider 实例**——一个实例 = 一个关联的 DSH provider + 一种额度类型 + 一份凭据 +
一组三窗口阈值，同一个 provider 可以有多个实例。侧边栏 `sidebar.footer.action` 槽常驻
一条实例额度条，设置页本仓「Heaven 插件」Tab 里渲染实例列表，并向模型暴露两个只读工具：
`session_usage`（读当前会话的 token 用量）与 `opencode_go_quota`
（判定 Open Code Go 是否还有空闲额度）。**只做展示与读数**：不落盘会话用量、
不输出任何金额、不发通知、不告警、不拦截额度、不回写账单。
```

逐字读通：主句是「配置单位是 Config Provider 实例——一个实例 = A + B + C + D，同一个 provider 可以有多个实例」，再无半句悬空、无列表项混入引言。

**踩到的一个坑（据实记录）**：第一版把「一组三窗口阈值…」写在行首并以 `+ ` 开头，`pnpm fmt`（oxfmt）把它当成 markdown 列表项，原样还原成 `- 一组三窗口阈值…` + 两空格续行——即评审看到的破损形态。改为行尾 `+` 续行（`…一份凭据 +` / 换行 `一组三窗口阈值，…`）后 `pnpm fmt:check` RC=0。**该文件既有句式**经 `git show HEAD:packages/dsh-cost-panel/README.md`（10.4 前版本）核对为「`> 当前版本：**vX.Y.Z**` + 普通引言段落」，故按该句式合成普通段落，未改成 `> ` 引用块（该文件无此先例，评审的整改要求也只写「并入首段、删除误插的 `- ` 标记」）。

## I2 五处戳改 v0.8.0（已修）

`git merge-base --is-ancestor e479298 <c>` 全部返回 0（0 = e479298 是该提交的祖先，即该提交在 v0.7.0 发布提交之后）：

```
4958f8f -> 0   a3cb078 -> 0   b4b63d6 -> 0   b2e11f0 -> 0   f589958 -> 0
```

基线核对（`git show e479298:docs/limits/cost-panel.md | grep -c`）：`实例增删改`=0、`无卡面写入面`=0、`折叠态`=0、`document.hidden`=0、`二级下拉`=0 —— 五条在 v0.7.0 的该文件里零命中，由本 spec 引入。

改动：L47 / L51 / L53 / L56 `（v0.7.0 起，据实登记）` → `（v0.8.0 起，据实登记）`；L55 `（v0.7.0 起，据实说明）` → `（v0.8.0 起，据实说明）`。

## S1 `limits:30` 的戳（已改，附判断依据）

判断：**条目主体属本 spec，戳写 v0.8.0；「凭据写面 0.7.0 已关」降为沿革括注**。依据两条：
1. 基线 `git show e479298:docs/limits/cost-panel.md` 的 L30 原题是「**凭据在卡上没有任何写入面**（v0.7.0 收口）」，只讲设置卡，不含凭据弹层、不含需求 2.7；
2. 现文主体（「需求 2.7 的『显式确认后保存』在本 spec 不实现」+ 凭据只读弹层）由本 spec 的 `6e737b8` 引入（`merge-base --is-ancestor e479298 6e737b8` → 0）。
改后：`（v0.8.0 收口；凭据写面早在 v0.7.0 已关闭，2026-11-16 裁决）`——起点读得出是 0.8.0，0.7.0 只作追溯刻度。

## S2 四处引用（已修 + 复核）

| 位置 | 改前 | 改后 | 复核输出 |
|---|---|---|---|
| `limits:59` | `cost-panel-settings-card.tsx:383` | `:418` | `sed -n '418p'` → `providerCandidates={state.providerCandidates}`；383 行是 `任务 5.5 判别力 1` 的注释行 |
| `limits:22` | `tests/shared/config.spec.ts` | `tests/behaviors/config.spec.ts` | `ls` → `packages/dsh-cost-panel/tests/behaviors/config.spec.ts EXISTS`；`tests/shared/` 下只有 `protocol-instances.spec.ts` / `types.spec.ts`，包 `README.md:198` 用的也是 behaviors 路径，两文档现已一致 |
| `limits:35`、`:52` | `C1–C6（与 C2b）` | `C1 / C2 / C2b / C3 / C3b / C4a / C4b / C5 / C6`（35 行补「共 9 例」） | `grep -oE "it\('C[0-9][a-z]?"` → `C1 C2 C2b C3 C3b C6 C4a C4b C5`，恰 9 例、无裸 `C4`；注意评审只点了 C4b，**C4a 确实存在**（`:647`），故一并列出 |
| `limits:63` | `（同文件 `:520-528`）` 称 `commit()` 只在 `execute()` 里被调用 | `（定义于同文件 `:525`，调用见 `:540` 的 `execute()` 与 `:553` 的 `refreshOne`）` | `grep -n 'const commit = \|return commit('` → `525: const commit = …`、`540: return commit(results)`、`553: return commit(current.map(…))`；并修正原句「只在 `execute()` 里被调用」——`:553` 的调用在 `refreshOne`（对外名 `refreshProvider`，见同文件 `:752`）里 |

## 改后 v0.7.0 / v0.8.0 逐条标注

`grep -noE '.{0,14}v0\.[78]\.0[^|）]{0,16}' docs/limits/cost-panel.md` 的全部命中（20 条 v0.8.0 行内命中 + 8 个 v0.7.0 命中，按行聚合）：

| 行 | 内容 | 判定 |
|---|---|---|
| 3 | `> 对应当前版本：**v0.8.0**` | 该留（留头） |
| 20 ×2 | 「失败占位仍不入库（v0.7.0 起已无"禁用占位"这一形态）」「新鲜度口径（v0.7.0）」 | **该留**（v0.7.0 时已在，述旧版变更非本条起点） |
| 22 ×3 | 「以及 v0.7.0 删除的 enabled / forceInCarousel / autoDisabledAt / autoDisableReason」「进度条显隐开关，v0.7.0 起进度条恒按 progress.dimension」「v0.7.0 起这些键已无任何读点」 | **该留** |
| 29 | 「（v0.7.0 起设置卡不再提供密钥 / 网关输入…）」 | **该留** |
| 30 | 「（v0.8.0 收口；凭据写面早在 v0.7.0 已关闭，2026-11-16 裁决）」 | **已改**（S1：原「（v0.7.0 收口 + 2026-11-16 裁决）」，0.7.0 只留作沿革括注） |
| 31 | 「（v0.7.0 语义变更）」 | **该留** |
| 45 | 节标题「## 实例化的已知限制（v0.8.0 收尾）」 | 该留 |
| 47 | 「实例增删改会触发插件重挂（**v0.8.0 起**，据实登记）」 | **已改**（原 v0.7.0） |
| 48、49、54、57、58、59、60、61、62、63、64 | 本 spec 既有 v0.8.0 条目 | 该留（未动） |
| 51 | 「…无卡面写入面（**v0.8.0 起**，据实登记）」 | **已改** |
| 52 | 「…两条限制已闭合（v0.8.0 收口，9.1 + 10.1）」 | 该留（C 编号已另改） |
| 53 | 「…不显示额度条（**v0.8.0 起**，据实登记）」 | **已改** |
| 55 | 「…而非复用（**v0.8.0 起**，据实说明）」 | **已改** |
| 56 | 「…与设计台 radius-sm 方框偏离（**v0.8.0 起**，据实登记）」 | **已改** |

一致性核对：`（v0.8.0 起` 现 15 处 = 改前 10 处 + 本轮 5 处；`v0.7.0` 仅剩 L20/L22/L29/L30(沿革)/L31 五条行，均为该留。

## 门禁（全包，自跑，输出全文在 `fix-10.4.log`）

| 门 | 命令 | RC | 关键输出 |
|---|---|---|---|
| fmt:check | `pnpm fmt:check` | 0 | `All matched files use the correct format.` |
| check:repo | `pnpm check:repo` | 0 | `check:repo通过（扫描 18 段 / 9 包…）` |
| check:standards | `pnpm check:standards` | 0 | `check:standards通过（19 个族登记）` |
| typecheck | `pnpm -C packages/dsh-cost-panel typecheck` | 0 | tsc 无输出 |
| test | `pnpm -C packages/dsh-cost-panel test` | 0 | `Test Files 57 passed (57)` / `Tests 1354 passed (1354)` |

## 未做事项

- 未改行为代码、未改 `tasks.md`（含勾选）、未改设计台、未动 `README.md` 根文件（本票无需要改的引用）。
- 未 commit、未 `git add` 任何 `.log`；`.md` 回执与文档改动留在工作区。
- 未做 `git checkout/restore/stash/reset`；本轮无需变异还原。
