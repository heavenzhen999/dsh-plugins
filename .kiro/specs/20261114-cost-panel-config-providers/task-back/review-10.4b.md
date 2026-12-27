---
- STATUS: APPROVED
- VERDICT: APPROVED
- TASK: 10.4 版本 lockstep 与已知限制登记（整改复评）
- RC: FMT=0 REPO=0 STD=0 TC=0 TEST=0 BUILD=0
- EVIDENCE: task-back/review-10.4b.log
---

- STATUS: APPROVED
- VERDICT: APPROVED

## 变更摘要（控制器必读）

1. **I1 已修且读通**：包 README 抬头 5–11 行现为一个连续段落，无列表项、无半句悬空；渲染拼接为「…一份凭据 + 一组三窗口阈值，同一个 provider 可以有多个实例」的整句。
2. **I2 + S1 已修且核准**：`docs/limits/cost-panel.md` 现存 `v0.7.0` 命中恰 5 行（20/22/29/30/31），其中 20/22/29/31 为沿革刻度（基线内已有）、L30 已按 S1 改为「v0.8.0 收口；凭据写面早在 v0.7.0 已关闭」；L47/51/53/55/56 五条已全部改 `v0.8.0`。抽查两条引入提交（`git log -S` 自跑）与回执一致、且均晚于 v0.7.0 发布提交。
3. **S2 四处引用全部落实**：`:59→:418` 实为 `providerCandidates={state.providerCandidates}`、`:22` 路径存在且与包 README 口径统一、`:35/:52` 九枚编号与 spec 文件实际 `it()` 名逐一对上（含 C4a）、`:63` `commit()` 定义/调用行号与 `refreshOne` 函数名实测相符。
4. **六项门禁全绿**（全包 1354 例）。无 Critical / Important 发现，仅 3 条 FYI。**放行。**

## I1 包 README 抬头（实测）

`read packages/dsh-cost-panel/README.md:5-11` 原文（连续段，无 `- ` / `+ ` 列表项）：

```
DeepSeek Harness Web GUI 的只读用量与余额面板（**host + client** 插件）：配置单位是
**Config Provider 实例**——一个实例 = 一个关联的 DSH provider + 一种额度类型 + 一份凭据 +
一组三窗口阈值，同一个 provider 可以有多个实例。侧边栏 `sidebar.footer.action` 槽常驻
一条实例额度条，设置页本仓「Heaven 插件」Tab 里渲染实例列表，并向模型暴露两个只读工具：
`session_usage`（读当前会话的 token 用量）与 `opencode_go_quota`
（判定 Open Code Go 是否还有空闲额度）。**只做展示与读数**：不落盘会话用量、
不输出任何金额、不发通知、不告警、不拦截额度、不回写账单。
```

判据：主句「配置单位是 Config Provider 实例——一个实例 = A + B + C + D，同一个 provider 可以有多个实例」自洽收尾；行尾无半句悬空（12 行为空行，13 行起 `## 安装`）。**通过。**

**沿革是否被顺带清掉**（自跑）：

| 位置 | 实测 | 判定 |
|---|---|---|
| `packages/dsh-cost-panel/README.md` 内 `0.7.0` 命中 | 恰 1 处（`:194`「以及 v0.7.0 移除的 `enabled` / `forceInCarousel` / `autoDisabledAt` / `autoDisableReason`、顶层 `autoDisable` 与逐家 `progress.show`」，续至 `:198` 透传与零读点口径） | 保留，未丢 |
| 同文件 `:203` | 「面向读数的 v0.4.0 口径：会话用量只进内存、**不落盘**」 | 保留 |
| limits `:20/:22/:29/:31` | 基线提交（见下）内四句全部命中（逐句 `grep -c` 各 = 1） | 该留 4 条在 |
| limits 「新鲜度 / stale 徽标 / 五家一律抓取」沿革 | 仍在 `:20`「该字段已整体删除…卡面因此没有『已过期』徽标」与 `:31`「五家一律抓取、一律进面板」 | 未被当旧口径清掉 |

被 10.4 删掉的 README 旧小节（五家轮播卡形态、`cardHover` 悬停描边、`BalanceView.stale` 徽标链）描述的组件已随 8.2 删除，属旧口径而非沿革丢失；其中仍有解释力的口径（stale 删除、失败不自动禁用）在 limits 文档保留。**通过。**

## I2 + S1 版本戳逐条核准

基线自跑：`git log --oneline -1 e479298` = `chore(cost-panel): v0.7.0 已知限制与五家通道口径收口`；`git show e479298:packages/dsh-cost-panel/package.json` 的 `"version": "0.7.0"`（确认发布点）；`git show e479298:docs/limits/cost-panel.md` = **48 行**，五条关键词（`实例增删改会触发插件重挂` / `无卡面写入面` / `折叠态` / `document.hidden` / `二级下拉`）在该文件**零命中**。

`grep -n 'v0\.7\.0\|v0\.8\.0' docs/limits/cost-panel.md` 全量实测：`v0.7.0` 5 行（20/22/29/30/31）、`v0.8.0` 20 行。逐条：

| 行 | 现文 | 判定 |
|---|---|---|
| 20 | 「失败占位仍不入库（v0.7.0 起已无"禁用占位"这一形态）」「新鲜度口径（v0.7.0）」 | 该留（基线内已有，述旧版变更） |
| 22 | 「v0.7.0 删除的 enabled/forceInCarousel/…」「进度条显隐开关，v0.7.0 起…」「v0.7.0 起这些键已无任何读点」 | 该留（基线内已有） |
| 29 | 「（v0.7.0 起设置卡不再提供密钥 / 网关输入…）」 | 该留（基线内已有） |
| 30 | 「（v0.8.0 收口；凭据写面早在 v0.7.0 已关闭，2026-11-16 裁决）」 | **已改**（S1 落实：起点读作 0.8.0，0.7.0 降为追溯刻度） |
| 31 | 「（v0.7.0 语义变更）」 | 该留（基线内已有） |
| 47 | 「实例增删改会触发插件重挂（**v0.8.0 起**，据实登记）」 | **已改** |
| 51 | 「…无卡面写入面（**v0.8.0 起**，据实登记）」 | **已改** |
| 53 | 「…不显示额度条（**v0.8.0 起**，据实登记）」 | **已改** |
| 55 | 「…而非复用（**v0.8.0 起**，据实说明）」 | **已改** |
| 56 | 「…与设计台 `radius-sm` 方框偏离（**v0.8.0 起**，据实登记）」 | **已改** |

**抽查两条引入提交（不看回执给的号，自己 `git log -S` 求）**：

```
git log --oneline -S'实例增删改会触发插件重挂' -- docs/limits/cost-panel.md | tail -3
  → 4958f8f feat(cost-panel-config-providers): 实例增删改端点
git log --oneline -S'折叠态' -- docs/limits/cost-panel.md | tail -3
  → b4b63d6 feat(cost-panel-config-providers): 额度条挂到既有余额卡位
git merge-base --is-ancestor e479298 4958f8f → RC=0 ； e479298 b4b63d6 → RC=0
```

两条引入提交均在本 spec 分支、且以 v0.7.0 发布提交 `e479298` 为祖先（即晚于发布），故对应版本戳 = `v0.8.0` 正确。**结论：10 处戳全部核准，无一处该改未改、无一处被误改。**

## S2 四处引用（逐处自跑）

| 位置 | 声称 | 实测判据 | 判定 |
|---|---|---|---|
| `limits:59` | `cost-panel-settings-card.tsx:383→:418` | `grep -n 'providerCandidates={state.providerCandidates}'` → `418:` | 落实 |
| `limits:22` | `tests/shared/config.spec.ts` → `tests/behaviors/config.spec.ts` | `ls tests/behaviors/config.spec.ts` 存在；`tests/shared/` 下仅 `protocol-instances.spec.ts` / `types.spec.ts`（旧路径确不存在）；包 `README.md:198` 同用 behaviors 路径，两文档一致；两文档内 `tests/shared/config.spec.ts` / `tests/host/config.spec.ts` / `src/host/config.ts` 残留 **0** 命中 | 落实 |
| `limits:35`、`:52` | `C1 / C2 / C2b / C3 / C3b / C4a / C4b / C5 / C6` | `grep -noE "(it\|test)\(\s*'C[0-9][a-z]?" tests/client/three-face-consistency.spec.tsx` → `C1(:473) C2(:490) C2b(:518) C3(:543) C3b(:572) C6(:610) C4a(:647) C4b(:673) C5(:701)`，**恰 9 例、无裸 C4**，与两处列举逐字对应；`:35` 的「共 9 例」与实数相符 | 落实（上一轮只点 C4b，C4a 确实存在） |
| `limits:63` | 「定义于同文件 `:525`，调用见 `:540` 的 `execute()` 与 `:553` 的 `refreshOne`」 | `grep -n 'const commit = \|return commit(' src/behaviors/balance-scheduler.ts` → `525: const commit = …`、`540: return commit(results)`、`553: return commit(current.map(…))`；`sed -n '547p'` 确认 `553` 位于 `const refreshOne = async (providerId) => {`（:547）体内 | 落实 |

## 顺手一查

- **行尾 `+` 是否读别扭**：不别扭。行尾 `+` **不是** markdown 硬换行符（硬换行需行尾两个空格或反斜杠），它是字面加号，与下一行按软换行拼接为一个空格——实测拼接得「一份凭据 + 一组三窗口阈值」，加号两侧各一个空格、对称，与同段 `A + B + C + D` 的写法一致（见 FYI-2）。**无需改写，不给 Suggestion。**
- **五处版本点位是否仍逐字 `0.8.0`**：`package.json:3` / `src/version.ts:13` / `tests/version.spec.ts:27` / 包 `README.md:3` / `docs/limits/cost-panel.md:3` 五处逐字 `0.8.0`；三份版本文件 diff 只有版本串本身（`0.7.0→0.8.0`，各 1 行），未动坏。
- **`pnpm fmt:check` / `pnpm check:repo` 是否真绿**：自跑均 RC=0（见门禁表）。

## 门禁（自跑，全包）

| 门 | 命令 | RC | 关键输出 |
|---|---|---|---|
| fmt:check | `pnpm fmt:check` | 0 | `All matched files use the correct format.`（614 files） |
| check:repo | `pnpm check:repo` | 0 | 「check:repo通过（扫描 18 段 / 9 包（插件包 8 + 源码直出共享库 1））」 |
| check:standards | `pnpm check:standards` | 0 | 「check:standards通过（19 个族登记）」 |
| typecheck | `pnpm -C packages/dsh-cost-panel typecheck` | 0 | `tsc --noEmit` 无输出 |
| test | `pnpm -C packages/dsh-cost-panel test` | 0 | `Test Files 57 passed (57)` / `Tests 1354 passed (1354)` |
| build | `pnpm -C packages/dsh-cost-panel build` | 0 | host + client 两次 Build complete（client 631.35 kB） |

## 机械检查

- 占位标记：两文档 `grep -cE 'TBD|TODO|FIXME|HACK|XXX'` = 0 / 0。
- 密钥：改动仅文档与版本串，无新增凭据字面量。
- 边界：`git status --porcelain -uall` = 7 tracked 改动，全在 10.4 面内（`docs/limits/cost-panel.md`、包 `README.md`、`package.json`、`src/version.ts`、`tests/version.spec.ts`，加控制器改的根 `README.md` 与 `tasks.md`）；包内**无行为代码**改动；暂存区为空（`git diff --cached` 0 项，未 add 任何 `.log`）。
- 假实现/空壳：N/A（版本与文档类）。
- RED 证据：N/A。

## 发现

无 Critical / Important。

- **FYI-1** 整改回执称「行首写 `+ ` 会被 oxfmt 当作列表项并还原成 `- `，改行尾续 `+` 后通过」——前一句成立（行首 `+ ` 是列表标记），后一句的措辞不严谨：行尾 `+` 并非硬换行符，只是把加号留在上一行行尾，靠软换行拼接。结论不受影响（文件读通、`fmt:check` RC=0），仅记录口径。
- **FYI-2** 抬头段软换行处（如 `:7` 尾「槽常驻」/`:8` 首「一条实例额度条」）渲染后会有一个空格，这是 markdown 软换行的通用表现、全文各段一致，非本轮引入，不改。
- **FYI-3** 上一轮评审只点出「漏 C4a」，本轮按文件实数确认 C4a 存在（`:647`）、共 9 例；回执补列 C4a 属正确扩面，不是新增事实错误。

## 放行结论

I1 读通、沿革未丢；10 处版本戳全部核准（抽查两条引入提交独立复核）；S2 四处引用逐处落实且与代码/用例实数一致；六项门禁全绿。**STATUS/VERDICT = APPROVED，可放行。**

SUMMARY：I1 抬头已合成读通的单段、沿革保留完整，10 处 v0.7.0/v0.8.0 戳逐条核准且抽查两条引入提交独立成立，S2 四处引用（418 行接线 / behaviors 路径 / 9 枚用例编号 / commit 定义与调用）全部落实，六门禁 RC 全 0，放行。
