---
STATUS: APPROVED
TASK: T32（第二轮，按修订后的 design / 3.2 票面 / 新增 3.5 判）
RC: test 1（18 红，全在 figma 卡 spec → 5.1）/ typecheck 2（22 条：index.ts 1 + register.ts 2 → 4.1；tests 19 → 5.1；卡文件 0 条）/ oxlint 0 / oxfmt 0
EVIDENCE: 控制器转录评审回执正文；评审者自跑全部命令，原始输出未落在入库文件里，读数以本文件为准
---

## 变更摘要

`dsh-figma-mcp` 卡的第二轮整改：状态段改回「只由桥档读数与测试在飞决定」，测试结束重拉读数并经 `liveRef` 守卫写回，`statusBranchOf` 去掉 `result` 形参、`probeBranchOf` 删除，四档码表按桥档 `state` 全枚举闭合。四项必修全部成立且未退步，判 **APPROVED**。

## 机械读数

- **test: FAIL（预期红，全部边界外）**：RC=1，`Test Files 1 failed | 18 passed (19)`，`Tests 18 failed | 451 passed (469)`；18 条全在 `tests/client/components/settings/figma-mcp-settings-card.spec.tsx` → 5.1。失败名集合与 `baseline-t32-test.log` **diff 空**（18/18 同名）。
- **typecheck: FAIL（预期红）**：RC=2，22 条 —— `index.ts` 1 + `register.ts` 2 → 4.1；两张 `tests/**` 19 条 → 5.1；**卡文件 0 条**。`file(line)` 集合与基线 **diff 空**。
- **静态：PASS** —— `oxlint --deny-warnings src tests` RC=0（52 文件）、`oxfmt --check src tests` RC=0（54 文件）；TBD/TODO 0；Secrets 0。
- **Boundary: WITHIN** —— 本轮 figma 包内仅 `figma-mcp-settings-card.tsx`（mtime 00:25:13）；`module.css` mtime 00:01:20 早于整改、确认未动；i18n / `card-api.ts` / `tests/**` / shared / 另两包 0 改动；HEAD 仍 `75241d6d`。
- **Boundary audit: CLEAN** —— `fetch(` / `scope.set` / `scope.mutate` / `actions.save` 代码 0 命中；`probeBranchOf` 0；`error.code` 只余结果行插值；tier 出口仅 `tsx:354,357` 一处。
- **RED phase: VERIFIED** —— 22 / 18 与基线逐文件、逐失败名一致，无新增红点。

## 四项整改核验

1. **B 已闭环**：`statusBranchOf`（`tsx:193-201`）只剩「`testing`→灰 + 读数」，`result` 形参移除；`probeBranchOf` 0 命中、无死映射表；`runTest`（`:256-272`）探测后 `readBridgeStatus()` 并经 `liveRef` 守卫写回 —— 与 `R-2-CL-CFG-19` 一致。
2. **四档码表闭合且与代码一致**：`testing`→灰（`:199`）、`ready`→绿（`:167`）、`plugin-disconnected`→黄（`:169`）、`dependency-missing`→红（`:171`）、`unmounted`+未启用→灰 / 已启用→红（`:173`）、`null`→灰（`:164`）、未就绪→灰（`:163`）、闭集外→灰（`:174-176`）。无第五档、无无档分支。
3. **三段 / 单档取色 / 行容器未退步**：`data-config-section` 依次 parameters(280)→verify(320)→status(351)、无段标题；状态段内「点+徽章」行（352-359）与说明句行（360-364）分两行；徽章与状态点同读 `branch.tier`。
4. **点测试不写盘**：`runTest` 只 `setTesting` / `setResult` / `setBridgeStatus`，`state.value` 只读；`actions.*` 只在字段行 `:299,303`。
5. **批处理理由判真**：React 18.3.1（`package.json:58`）自动批处理成立，`setBridgeStatus` 与 `finally { setTesting(false) }` 同一同步块合并提交；且不承重 —— 即便不合并也不出错档（`statusBranchOf` 里 `testing` 优先）。重拉失败按 `card-api` fail-open 回 `null` → 灰「状态未知」是设计写明的未知态，非错误档位。
6. **A / C / en 三项已由 3.5 承接**：3.5 票面逐项覆盖（新增「桥未启动」独立句、`ready` / `dependency-missing` 说明键须含动作、zh/en 双键、徽章禁分隔符、删 `splitStatusClause`）。

## FINDINGS（非阻断，收口前落账）

- **S1 回执未就地改写**：`impl-T32.md` 里第一轮「码表：状态段四档」（probe 码→档）与第二轮「新四档码表」并存，旧 `CONCERNS-2`「状态段由最近一次探测覆盖」与新实现相反，旧 REQUIREMENTS 表仍指向已删的 `probeBranchOf` 行号 → 同一事实两份。**待办**：回执重写为一版（旧节删除，不留「第一轮，已作废」）。
- **S2 重拉失败降级**：`tsx:266-267` 重拉回 `null` 会覆盖上一份有效读数（绿/黄/红 → 灰）。可用 `setBridgeStatus(prev => refreshed ?? prev)` 保留旧读数；保留现行为也可以，但须在回执写明是取舍。**待办**：并入回执重写。
- **S3 结果行先于 `testing` 复位**：`:264` 先 `setResult` 再 `await readBridgeStatus`，窗口内结果行已显示而按钮仍禁用；`/status` 挂起则按钮一直禁用（`card-api` 无超时）。**待办**：并入回执重写，写明「结果先出」是有意取舍。
- **S4 空徽章守卫两处残留**（不可达，现有 5 句）：`cut <= 0` 回落整句时句首分隔符会留在徽章里；`clause.badge === ''` 只挡了 `Tag`，`data-status-badge` 的 span 仍渲染。**已落票**：写进 3.5 票面「删 `splitStatusClause` 时连带清掉」。
- **S5 结果行自持色**：`module.css:62-68` 的 `.testResultOk` / `.testResultFail` 未动、未挂账；`CFG-20` 不判（结果行不是档位载体），但会出现「黄档徽章 + 红色结果行」。**已落票**：写进 3.5 票面（改中性取色）。
- **S6 保存 / 启用后不重拉**：`CFG-19` 点名「保存、启用、清除」，卡内没有保存信号（宿主持有），要补需宿主钩子或共享面，不在 3.2 边界。**已落票**：写进 8.1 未满足清单固定项，必须有承接票，否则 8.1 的 GO 少一条证据。
- **S7 覆盖矩阵未含 3.5** —— **已改**：`8→3.1、3.2、3.5、5.1、7.3`，`FigmaMcpSettingsCard` 行补 3.5。
- **S8 design 与 3.2 的时间性** —— **已改**：`design.md:281` 末句加「双键化由 3.5 落地，3.2 期的按分隔符切分是过渡态，不得据此判 3.2 与本节冲突」。
- **S9 5.1 票面未承接新可观察项** —— **已改**：5.1 增一条「状态段只认读数：点测试后取重拉读数（探测结果不回填）；`dependency-missing` 与 `unmounted`+已启用两支红各渲染一次且文案可分辨」。
- **S10 一次性核验日志无逐条名**：`verify-t32-rework.log` 857 B 仅 `Tests 9 passed (9)`；9 条覆盖仍属自述，永久证据落 5.1。**承接**：5.1 落地后由 5.1 日志承担。

## FYI

- **F1** 探测与重拉读数可能互相矛盾（临时桥 `ok` vs 常驻桥 `dependency-missing`）→ 按 `CFG-19` 分区后会同屏并列「桥已连接」与「依赖未安装」，8.1 观察措辞。
- **F2** 4.1 改座位时须保持 `api` 实例稳定（现 `register.ts:52` 在注册期建一次），否则卡的 `useEffect([api])` 会随父渲染反复重拉。**已写进 4.1 派发要求**。
- **F3** 规约面（design / tasks）改动的 git 归属在同一工作区无法区分，按控制器说明接受。

## 结论

四项必修全部落地且未退步，机械读数与归属逐条属实，A / C / en 由 3.5 完整承接；仅 S4 / S6 两条遗漏需落票（已当场落进 3.5 与 8.1）、S1–S3 需在回执重写时收口。判 **APPROVED**，本票可标 `[x]`（已标）。
