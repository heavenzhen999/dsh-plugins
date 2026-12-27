---
STATUS: APPROVED
TASK: 20.1
RC: 0
EVIDENCE: /tmp/review-20.1-test.log
---

# 任务 20.1 · 同 provider 多实例与三面一致性回归 — 独立评审

## 评审结论

通过。本票是回归断言票，`src/**` 零改动（`git status --porcelain -uall | grep -c '^ M packages/dsh-cost-panel/src'` = `0`），唯一改动是 `packages/dsh-cost-panel/tests/client/three-face-consistency.spec.tsx`（`+237 / -0`，760 → 997 行，纯追加，既有 9 例一字未改，故不存在为迁就现状放宽断言的空间）。

三条可观察完成逐条有断言，且断言强度够：① 两实例三面一致 + 读数逐字相等（D1 `toEqual` 全 Record + 字面锚，非弱等价）；② 阈值各自独立（D4 走真 `PATCH /instances/:id` → 一次刷新 → 只 a 的档位翻面、b 的落盘条目 `toEqual(seedB)` 逐字节不变）；③ 增删后一个刷新内三面同步（D5 每次操作各一次 `refreshNow`，随后同屏断言三面条目集合与读数）。

两条变异我都独立复现，红集与实现者报告一致；三次变异均在单次 bash 内 `git checkout --` 还原，事后 `src` 零改动。剩余意见为 Suggestion / FYI，不构成驳回。

## Review Verdict

- VERDICT: APPROVED
- TASK: 20.1
- MECHANICAL_RESULTS:
  - Tests: PASS（`pnpm -C packages/dsh-cost-panel test` → RC=0，60 文件 / 1381 例全绿）
  - TBD/TODO grep: CLEAN（0 命中，改动文件）
  - Secrets grep: CLEAN（0 命中，`sk-*` 模式 0）
  - Static checks: PASS（`pnpm -r typecheck` RC=0，`error TS` = 0；`pnpm fmt:check` RC=0，615 文件）
  - Boundary: WITHIN（仅 `tests/client/three-face-consistency.spec.tsx`；`src/**` 0 改动）
  - Boundary audit: CLEAN
  - RED phase: VERIFIED（独立复现 M1 / M2，并加做单站点 M1）
- FINDINGS: 见下（2 条 Suggestion / 3 条 FYI）
- REMEDIATION: 无
- SUMMARY: 三条可观察完成各有强断言，变异可独立打红，`src` 零改动，判为通过。

## 机械检查实测

| 命令 | 结果 |
|---|---|
| `pnpm -C packages/dsh-cost-panel test` | RC=0，`Test Files 60 passed (60)`、`Tests 1381 passed (1381)` |
| `pnpm -r typecheck` | RC=0，`grep -c 'error TS'` = 0 |
| `pnpm fmt:check` | RC=0，`All matched files use the correct format.`（615 文件） |
| `git status --porcelain -uall \| grep -c '^ M packages/dsh-cost-panel/src'` | 0 |

工作区状态（评审收尾）：`M packages/dsh-cost-panel/tests/client/three-face-consistency.spec.tsx` + 未跟踪 `task-back/handoff-pause.md`、`task-back/impl-20.1.md`、本文件。

## 独立复现的变异（不采信实现者报告）

两处组装点已确认：`buildInstanceViews`（`state.ts:181-193`，服务 `/refresh` 与 `/instances` 回包）与 `/state` 内联 map（`state.ts:341-343`）。基线单文件 14 例全绿。

| 变异 | 做法 | 实测红集（14 例中失败数） |
|---|---|---|
| M1 读数按 provider 别名 | 两处均把 `deps.getInstanceQuota?.(instance.id)` 换成同 `sourceProviderId` 首张实例的 id | 5 红：C4a、C4b、D2、D3、D5（与报告一致） |
| M2 阈值按 provider 别名 | 两处均把传给 `buildInstanceState` 的 `thresholds` 换成同 provider 首张实例的值 | 3 红：D1、D2、D4（与报告一致；D3/D5 与 C4a/C4b 保持绿） |
| M1 仅 `buildInstanceViews` 一处（我加做） | 只改 `state.ts:186-192` | 1 红：**仅 D5** |

结论：D1–D5 不是装饰——两张别名变异都能打红一个不对称子集，且 M1 与 M2 的红集互不重合（D1/D4 只对 M2 敏感，D3/D5 只对 M1 敏感）。

## 可观察完成逐条核对

1. **两张同 provider 实例三面结论一致且读数逐字相等** — D1：`windowTextsOf(stripRoot())` = `settingsReadoutOf('inst-a')` = `windowTextsOf(dialogItemOf('inst-a'))`；跨实例 `settingsB`/`dialogB` 与 A 侧 `toEqual`；另有字面锚 `{rolling:'8%',weekly:'57%',monthly:'33%'}`，面与实例同时退化也能量出。D2 把 b 放轮播首位，补上「额度条这一面读的是 b」。逐字性用 `toEqual` 比全 `Record<string,string>`，不是只比 `status` 或单字段。
2. **阈值各自独立** — D4：真 `PATCH`（`UpdateInstancePayload = Omit<CreateInstancePayload,'sourceProviderId'|'kind'>`，`applyPatch` 只改名称/阈值，且请求体不带 `sourceProviderId`/`kind`，不会被整单拒绝）→ 一次 `refreshNow` → a 的 `dialogDotOf` 由 `warn` 翻 `ok`、a 的落盘阈值等于 `{...DEFAULT_QUOTA_CONFIG, rollingMinAvailablePercent:5}`；b 的落盘条目 `toEqual(seedB)`（含阈值），b 的档位与读数逐字不变；两实例读数仍相等。判档与读数两个维度都钉住了，且明确「阈值只改判档、不改读数」。D1 的 a=`warn` / b=`ok` 是同一判据的第二处采样。
3. **增删后一个刷新内三面同步** — D5：新建同 provider 第三张（真 POST → 落盘 → 设其读数 60%）→ 一次 `refreshNow` → `cardIds` / `stripCount(3)` / `dialogItemIds` 三面同加，新张三面同值且老两张读数逐字不变；再真 DELETE 删中间那张 → 一次 `refreshNow` → 三面同减、`stripInstanceId` 回到首位、存活两张读数与 `persisted()`、`store.getState()` 三者一致。新实例的 `60%` 只能经 refresh 取得，故这一步不是空转。

对应 `requirements.md` 7.1 / 7.2 / 2.7 与 `design.md`「System Flows → 刷新一致性」（`design.md:183`）口径一致：三面读同一份 store state，不各自缓存；同 provider 两实例各发一次请求、缓存键仍按实例 id，因此「结论相同」是 provider 级凭据链的涌现属性而非共享读数对象。用例没有把这条说成共享对象，注释（D2）也明确写了「读数粒度是实例，不按 provider 合并」。

## 判别力与重复度

- **D5 不算与 C5 重复**：C5 的新增对象是 `deepseek` 金额类（provider 唯一，M1 打不红），只有 D5 用同 provider 的第三张实例把「新实例自己的读数」钉住；单站点 M1 只红 D5，说明 D5 是全套里唯一守住 `/refresh` 路径逐实例键控的用例。
- **D3 与 C4a 高度同形**（见 Suggestion 2）。
- **D1 的「两实例读数互等」在 M1 下恒真**（见 Suggestion 1）。这不削弱站点需求①：两实例的注入读数本就相同（2.7 的前提），「不串到同 provider 另一张」的可判据形态由 D2/D3/D5 承担，D1 的判别力落在阈值分叉（M2 打红）。

## FINDINGS

1. **Suggestion（D1 的读数互等断言在同 provider 下恒真）** — `D1` 的 `expect(settingsB).toEqual(settingsA)` / `expect(dialogB).toEqual(dialogA)` 所比的两侧由同一份注入读数生成，M1（读数按 provider 别名）下 D1 仍绿。建议在 D1 注释里点明「本条的判别力在 ④ 阈值分叉；读数不串由 D2/D3/D5 负责」，或在 D1 的标题里去掉「读数互等」字样，避免读者据此以为 provider 别名已被防住。非阻塞：需求 2.7 的字母面确实要一条「逐字相等」断言，保留无害。
2. **Suggestion（D3 与 C4a 重复度高）** — C4a/C4b 本就用 `percentInstance`（`sourceProviderId: 'opencode-go'`、`kind: 'opencode-go'`），即「同 provider 两张」，D3 是其成功/失败顺序的镜像。M1 下两者同时红，增量只有「失败面不含任何数字」与「失败张 `idle` / 正常张 `warn` 档位」两条。可接受（补的是档位维度，C4a/C4b 未断言），但若后续要压缩用例，D3 是首选合并对象。
3. **Suggestion（`state.ts` 重复组装的归类与登记建议）** — `state.ts:341-343` 与 `buildInstanceViews`（`state.ts:186-192`）逐字段等价的重复组装，**属既有技术债，不是本票缺口**：`git blame` 显示该内联 map 由 `346cc3b`（2026-11-18，「v0.7.0/v0.8.0 额度通道与 Config Provider 多实例」）引入，`1a4ff39`（2026-11-19，「投影与装配面去凭据字段收口」）只是把它压成一行，20.1 未触碰 `src`。**结论：应登记**，理由两条 ——（a）双装配点使回归覆盖天然不对称：单站点 M1 只红 D5，改一处漏一处的回归要靠碰巧命中的用例；（b）`buildInstanceViews` 的 JSDoc（`state.ts:169-174`）仍称「状态视图与实例列表端点共用本函数」，与 `/state` 自己内联 map 的现状不符，注释失真会误导后续改动者。按 AGENTS.md 第 8 条登记到 `docs/todo/<日期>-<主题>.md`（位置 / 标准值 / 现状 / 影响 / 建议），不在本票改实现。行为上两处当前等价，`broken` 派生只由 `/state` 传 `active`，不构成功能缺口。
4. **FYI（D1–D3 只覆盖 `/state` 路径）** — D1/D2/D3 在 `store.reload()` 后即断言，未跨 `refreshNow`；`/refresh`（`buildInstanceViews`）由 D4/D5 覆盖。当前覆盖完整（两条路径各有用例），仅提示后续新增用例时注意别全压在一条路径上。
5. **FYI（工作区遗留未跟踪文件）** — `task-back/handoff-pause.md` 是上一轮暂停留下的文档，非本票产物；`task-back/impl-20.1.md`、`task-back/review-20.1.md` 按 `kiro-heaven-custom` 应随本任务提交，`.log` 不提交。提交时不使用 `git add -A`。

## 证据路径

- `/tmp/review-20.1-test.log`（单包测试全文，RC=0）
- `/tmp/review-20.1-tc.log`（typecheck，`error TS` = 0）
- `/tmp/review-20.1-fmt.log`（fmt:check，RC=0）
- `/tmp/r201-m1.json` / `/tmp/r201-m1.log`（M1 双站点，5 红）
- `/tmp/r201-m2.json` / `/tmp/r201-m2.log`（M2 双站点，3 红）
- `/tmp/r201-m1b.json` / `/tmp/r201-m1b.log`（M1 单站点，仅 D5 红）
- `/tmp/r201-diff.log`（本票 diff，`+237 / -0`）
