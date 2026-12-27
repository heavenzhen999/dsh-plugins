---
VERDICT: APPROVED
TASK: 18.1 补齐五家凭据发现目标
RC: 0
EVIDENCE: task-back/review-18.1.md（第二轮自跑：/tmp/review-18.1-test.log RC=0、/tmp/review-18.1-tc.log RC=0）
---

## 评审结论

**结论：APPROVED**——第一轮唯一的 Important 已消除；本票与 spec 逐条相符、机械验证全绿、改动在边界内。

### 复审范围（第二轮）

只复评第一轮那条 Important：`tests/behaviors/config-providers-migration.spec.ts:82-83` 的旧口径死注释（「按有没有 DSH 路由发现来源分两组」）。核查方式：`git diff` 该文件 + 读当前行段 + 重跑票面两条命令。

- 现状（:82-84）：「…常量自我确认。第一个循环断言五家迁移引用名非空且合法，第二个循环断言五家发现目标表 / 均非空；五家都有发现来源，故不再分组。」——旧判据已删净，改后陈述与 :85-89、:92-94 两个循环逐一对应，无新旧并存。
- 断言未动：两处 `expect` 组与第一轮复审时逐字相同（非空 + `isCredentialRefName`；`PANEL_DISCOVERY_ROUTES[id].length > 0` 覆盖五家）。
- 标题未动：「凭据引用是占位名：五家都非空且合法（发现目标表五家齐全）」（:81），与注释新陈述一致。
- 改动面未扩：本轮 diff 不含该文件以外的任何新增改动。

### 机械检查（第二轮实测）

| 项 | 结果 |
| --- | --- |
| 测试 | PASS —— `pnpm -C packages/dsh-cost-panel test` RC=0，`Test Files 63 passed (63)`、`Tests 1428 passed (1428)` |
| typecheck | PASS —— `pnpm -C packages/dsh-cost-panel typecheck` RC=0（`tsc --noEmit` 无输出） |
| 占位标记 / 密钥 | CLEAN（第一轮已核，本轮改动仅为注释两行） |

### 沿用第一轮已核实的事实

- requirements 1.3 / 4.6：候选第三判据由 provider 级解析链承载（`credentials.ts:390-396` 按数组顺序短路）；本票未触碰 known / `broken` 派生，4.6「凭据不可解析不改变 provider 存在判定」不受影响。
- design 139 行：只要求 `PANEL_DISCOVERY_ROUTES` 补齐五家——源码 10 行 diff 正好只改表体与注释。
- design 166–171 行逐字相符：`deepseek` = `llm-pi-ai.deepseek-official` + `llm-deepseek` 根（官方直连在前）；`opencode-go` / `openrouter` / `command-code` / `open-design` = `llm-pi-ai.providers.<同名键>`，与 `HARNESS_TO_PANEL` 同名恒等一致。
- design 245 行不变量「五家齐全」：`toEqual` 逐家钉值 + 表键集合等于 `PANEL_PROVIDERS`，双重钉住。
- tasks 362 行可观察完成：DeepSeek 两条有序（位置敏感 + 双场景短路）、其余四家各一条、Command Code「移出→null / 移回→可解析」齐备。
- RED 证据有效：`/tmp/impl-18.1-red.log`，`Tests 3 failed | 1425 passed`，三条失败均由新契约未实现引起。

### 沿用第一轮的非阻塞项（不阻断接受）

1. **Suggestion** —— `tests/behaviors/harness-providers.spec.ts:229-236` 的 `discoverRefOf` 在用例内复刻生产短路循环（真相在 `credentials.ts:390-396`）；18.3 新建 `provider-credential-source.spec.ts` 时必须用真实 provider 级入口断言顺序，不得两处各维护一份判据。
2. **FYI** —— 越界面实测比授权口径宽（含用例标题与「三家」循环扩为五家），方向与授权理由（断言的正是 `PANEL_DISCOVERY_ROUTES` 形状）同向，判 WITHIN；建议控制器把授权口径记成「整个表形状断言块」。
3. **FYI** —— design 54 行 Revalidation Trigger：「凭据不可解析」说明行的条目集合随发现目标变化需重核，该项归 18.4 收口。
