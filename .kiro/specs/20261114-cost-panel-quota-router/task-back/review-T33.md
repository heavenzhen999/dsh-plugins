---
VERDICT: APPROVED
TASK: T33
RC: 0
EVIDENCE: task-back/review-T33.md
---

## Review Verdict

- VERDICT: APPROVED
- TASK: 3.3 实例限制模式控件（回执 T33）· 第 1 轮评审
- MECHANICAL_RESULTS:
  - Tests: PASS — 评审自跑 `pnpm -C packages/dsh-cost-panel test` RC=0，`Test Files 69 passed (69)` / `Tests 1758 passed (1758)`（`/tmp/t33-test.log`）；较基线 1750 增 8，与「卡 +6 / 卡壳 +2」一致，且本票零新增文案键（无 `locales.spec` ×5 增量）
  - Typecheck: PASS — `pnpm -C packages/dsh-cost-panel typecheck` RC=0（`/tmp/t33-typecheck.log`）
  - Static checks: PASS — `oxlint src/client/settings` RC=0（0 warning / 0 error，8 文件 108 规则）；新增段控件只 value-import `DEFAULT_LIMIT_MODE` / `LIMIT_MODES`（`shared/route.ts:56,64`），无 type-only 当值用；CSS 新增 34 行全走 `--dcp-*` token（`--dcp-accent-soft` 等 8 个引用全部在表内有定义），零字面量色值
  - TBD/TODO grep: CLEAN — 5 个改动文件零命中 `TBD|TODO|FIXME|HACK|XXX`
  - Secrets grep: CLEAN — `sk-*` / `token=` / `api_key=` 零命中
  - Boundary: WITHIN — `git status --porcelain -uall` 实读：M `client/settings/config-provider-card.tsx`、M `client/settings/cost-panel-settings-card.tsx`、M `client/settings/cost-panel-settings-card.module.css`（卡片自身 import 的样式表，`config-provider-card.tsx:78`）、M 两个对应 spec，?? `task-back/impl-T33.md`。`src/client/i18n/index.ts`、`shared/**`、`behaviors/**`、`routes/**`、`provider-panel.tsx`、`design/`、`design.md`、`tasks.md`、版本号零改动
  - Boundary audit: CLEAN — 卡只是多两个纯 props（`limitMode?` 读、`onLimitMode` 写），映射的读（挂载 `GET /route`）与写（`POST …/limit-mode`）都在卡壳；卡壳把同一份 `routeClient` 下发给 `RoutePanel`（`cost-panel-settings-card.tsx:487`），不新造第二套 REST 面、不把 route 状态塞进 store；阈值区代码零改动
  - RED phase: VERIFIED — `impl-T33.log:14-20`：卡侧 RC=1 / `7 failed | 35 passed`，失败点 `实例卡 inst-a 缺少限制模式段控件`（L1–L5）+ C1 首行序列；壳侧 RC=1 / `2 failed | 42 passed`，失败点 `route` 注入点不存在、RoutePanel 走真实 client 取不到行。失败信息与本票验收（未设置按阈值档、切换重渲染、卡壳写入与取新结论）逐条对应，非凑红
- FINDINGS:
  1. **【裁定·损坏卡不渲染段控件】与需求 8.4 不冲突，且不是 3.3 的漏项**。核实按原始章节号：`requirements.md:63`（5.4）讲的是「条目状态变化时只更新该行、不重排」，与损坏展示无关；「损坏实例实例名弱化 + 原因出『实例已损坏』」的真源是 `requirements.md:93`（8.4）+ `design.md:523`（`### 列表行`，route-panel 原文）+ `tasks.md:118`，其归属票是 **4.2**（`tasks.md:116-123`：`_Boundary: client/route-panel_`、`_Depends: 3.2, 3.3_`、`_Requirements: 4.4, 5.1, 5.2, 5.4, 8.4_`）。故实现者「损坏卡整块不渲染」（`config-provider-card.tsx:410` 的 `{!broken && …}`，报告里的 `:289` 实为 `shownLimitMode` 定义行，属报告行号笔误）只落在**设置卡的写面收敛**上：与同卡既有 `!broken` 判据（状态点 `:334`、铅笔 `:384`、额度类型 `:402`、改名失败提示）同族，符合 config-providers 既定的「损坏卡唯一可写面 = 删除」。设置卡面本身已满足「实例名弱化」（`:342` `instanceNameMuted`）+「已损坏」徽标（`:325-329`）。**结论：8.4 未被本票消费也未被本票吞掉，4.2 必须交付路由行的弱化 + `routeSkipBroken` 文案，不得因本票 APPROVED 而视为已达成**。
  2. Suggestion — 挂载期两次 `GET /route`（卡壳取映射 + `RoutePanel` 自持取结论，C2），且 `settings.spec.tsx` F1 把「恰 3 次 GET」写死。判别力成立（证明确有一次新读发生在写之后），但若 4.x 去重挂载读，该断言会多余转红；建议 4.2 收口时同步改断言形态（如断言「写之后至少一次读」+ 顺序）。
  3. Suggestion — 挂载读失败被静默吞（`cost-panel-settings-card.tsx` 挂载 effect 的空 `catch`）：此时若持久口径实为 `unavailable`，卡面会显示「阈值限制」而路由按「不可用限制」判定——降级路径上的界面/落库口径可能短暂不一致，唯一提示是 `RoutePanel` 自己的「重读失败」说明（`route-panel.tsx:157,297`）。与 `R-2-CM-DEGRADE-3` 保守侧一致，不阻塞；待 `src/client/i18n/index.ts` 进边界时补一个读失败提示键更稳。
  4. Suggestion — 写失败无提示面（C3，空 `catch`）与 3.2 既定口径一致（`route-panel.tsx:157-158`：删除失败有文案，其余写操作持原状不提示），本票沿用；建议随文案键一起在 3.4/4.x 收口，勿长期停留。
  5. FYI — `design.md:87`（`UI2 config-provider-card.tsx 限制模式控件 --> API`）与 `design.md:292`（依赖列 `route-api(P1)`）把卡画成直连 route-api 的边，而票面 3.3 与实现都是「卡纯 props、卡壳承接」。票面更具体且更晚（tasks 是执行契约），实现跟票面成立；但设计图与代码已不一致，建议在 4.x 或 design 同步时把这处画成 `config-provider-card --props--> cost-panel-settings-card --route-api-->`，以免后票据旧图把 REST 调用塞回卡里。
  6. FYI — 段控件样式落在共享的 `cost-panel-settings-card.module.css`（C4，已披露）。该表是卡片自身 import 的样式表，按「卡的文件面」计在边界内；token 化、无字面量色值，与 `route-panel.module.css` 时段段控件同族。
  7. 核实点逐条（无偏差点）：①首行位置——落在 `[data-instance-head]` 内、额度类型之后删除之前，C1/P3b/C19 三处首行序列断言已就地更新为 7 段；②读映射 / 唯一默认值——卡面 `props.limitMode ?? DEFAULT_LIMIT_MODE`（`:289`）是唯一展示兜底，卡壳原样投影 `limitModes[instance.id]`，不再造第二层「未设置」语义；③纯 props 与受控幂等——无存储读、无请求、无副作用，点已选中档 `candidate === shownLimitMode` 即 return（L3 钉住回调次数 1），`disabled/broken` 走 `locked`（L4）；④顺序可证——`postLimitMode().then()` 内才 `setLimitModes` + `setRouteEpoch+1`，`RoutePanel key={routeEpoch}` 重挂触发新读，F1 用调用序日志断言 `log[-2]='postLimitMode'`、`log[-1]='getRoute'`；⑤写失败——不翻档、不 bump epoch、不重读，F2 钉住（GET 仍为 2 次、推荐行仍在）；⑥阈值裁剪零改动——`THRESHOLD_COLUMNS` / `usableWindowsOf` / `PROVIDER_WINDOWS` 无一行增删（diff 定向 grep 零命中），src 侧无 `provider === 'opencode-go'` 分支（7.2），L5 反向钉「绝对余额类实例仍只有金额一列、无数字输入」（7.3）；⑦用例判别力——L1（缺省）/L2（反向喂 `unavailable`，排除「恒选阈值档」）/L3（本地翻转即红）/L3b（受控重渲染双向）/F1（顺序 + 新结论）/F2（失败不伪造）；既有 6 处按钮闭集与首行序列断言按新落点同步，无弱化（`C13`/`C15b` 仍是精确集合）
- REMEDIATION: 无（APPROVED）。上述 2–4 为后续票的收口项，须随 4.2 / 3.4 或首个触及 `src/client/i18n/index.ts` 的票处理，不在本票边界内。
- SUMMARY: 限制模式段控件落在实例卡首行且取值纯由 props 投影（缺省唯一兜底 `DEFAULT_LIMIT_MODE`）、受控幂等，卡壳「先写配置再重读取新结论」顺序可证且写失败零副作用，阈值裁剪口径零改动、无单 provider 分支，门禁自跑 typecheck/test/lint 全 RC=0；「损坏卡不渲染段控件」经核对属设置卡写面收敛（8.4 的展示归 4.2，未被吞掉），无偏差，准予通过。
