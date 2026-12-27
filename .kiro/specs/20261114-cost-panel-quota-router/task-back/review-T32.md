---
VERDICT: APPROVED
TASK: T32
RC: 0
EVIDENCE: task-back/review-T32.md
---

## Review Verdict

- VERDICT: APPROVED
- TASK: 3.2（回执 T32）· 第 1 轮评审
- MECHANICAL_RESULTS:
  - Tests: PASS — 评审自跑 `pnpm -C packages/dsh-cost-panel test` RC=0，`Test Files 69 passed (69)` / `Tests 1750 passed (1750)`（`/tmp/review-t32-gate.log`）
  - Typecheck: PASS — `pnpm -C packages/dsh-cost-panel typecheck` RC=0（同一次调用，`TYPECHECK_RC=0`）
  - TBD/TODO grep: CLEAN — 7 个改动/新增文件 `TBD|TODO|FIXME|HACK|XXX` 零命中
  - Secrets grep: CLEAN — `sk-*` / `api_key=` / `bearer …` 零命中
  - Static checks: PASS — 新模块只 value-import 既有导出（`messageOf`、`Select`、`PROVIDER_LABELS/KINDS`、`fill`、`createRouteApi`），无 type-only 当值用；`route-panel.module.css` 零字面量色值（`tokens.spec` 随全量绿）
  - Boundary: WITHIN — 6 文件：新 `src/client/components/settings/route-panel.tsx`、`route-panel.module.css`、`tests/client/components/settings/route-panel.spec.tsx`；改 `client/settings/cost-panel-settings-card.tsx:415-418`（挂载 5 行）、`design/cost-panel-sidebar/route.html:180-193`、`tests/client/i18n/route-locales.spec.ts`（3 处）。`src/client/i18n/index.ts`、`routes/`、`tools/`、`docs/`、`design.md`、`tasks.md`、版本号零改动（`git status --porcelain -uall` 实读 6 项 + `task-back/impl-T32.md`）
  - Boundary audit: CLEAN — 组件自持读面/写面（不把 route 状态塞进设置卡的 store 或装配层），判定只消费 `verdict.recommended/skipped` 而不在 UI 侧推算原因；挂载只下发 `t` 与 `disabled`，无新共享所有权
  - RED phase: VERIFIED — `impl-T32.log:20-22` 段 1：实现缺席时 `Failed to resolve import "…/route-panel.tsx"`、`Tests 1739 passed`、`RC=1`；`impl-T32.log:28-31` 段 2：首轮挂载 3 例回归（`role=alert` 污染 `queryByRole('alert')===null` 断言）+ TS2322，修复点与失败一一对应。RED 与验收标准（渲染、挂载）直接相关，非凑红
- FINDINGS:
  1. **Important（spec 冲突，不是本票实现缺口）— 需求 4.3 在整张任务图里没有界面承载者**。证据：`design.md:259` 把 4.3 钉在 `route-config`（行为层，只保证「改一条不动其他」）；`design.md:440` 的 `route-panel` Requirements 不含 4.3；`design.md:519` 列表行只有「上移 / 下移 / 删除」；原型 `route.html:110-190` 同样无编辑入口；`design.md:535` 文案键清单无编辑相关键；而 `tasks.md:84` 把 4.3 列进 3.2 的 `_Requirements`，任务卡「可观察完成」只列五种情形（不含编辑）。实现侧 `behaviors/route-api.ts:70` 已有 `update` op，组件未接。**裁定：spec 冲突（票面要求界面承载 / 设计不给入口），不是实现者漏做**——实现对得起已批准 design，且补编辑入口必须改 `src/client/i18n/index.ts`（边界外），本票无法在边界内修。**控制器须二选一收口（不得留在 CONCERNS）**：① 立新票承载行内编辑（模型 + 等级），配 2–3 个新键（如 `routeEdit`/`routeEditSave`）并改 `design.md:519/535` 与 `route.html` 原型，同时把 4.3 从 3.2 的 `_Requirements` 移到该票；② 不做界面编辑，则把 `requirements.md` 4.3 改为行为层措辞（「当条目的模型或等级被改动时…」）、从 3.2 `_Requirements` 删除 4.3，并在 design 需求映射显式注明「无界面编辑入口，只能删除后新增」。任一方向都要在 spec 落一次，否则特性级校验必然掉 4.3。
  2. **Important（spec 缺口，非本票可修）— 上移 / 下移退化为 `↑` / `↓`，与原型文字不一致**。原型五处写的是文字「上移」「下移」（`route.html:118-119,132-133,146-147,160-161,174-175`），`design.md:519` 也写「上移 / 下移 / 删除」，但 `design.md:535` 文案键清单没有这两个键，本票边界不含 i18n 源文件 → 实现改用 `route-panel.tsx:420,431` 的 `↑`/`↓` 并注明理由。后果：与「原型唯一来源」的视觉口径不一致，且按钮无 `aria-label`（读屏只念「上箭头」）。建议随 F1 的新票一起立 `routeMoveUp`/`routeMoveDown`（或至少给两个箭头按钮加 `aria-label`），并同步 `design.md:519/535` 与原型；若控制器决定以箭头为准，须改原型与 design 文字，让唯一来源自洽。
  3. **Suggestion — 思考等级用自由文本输入，与原型下拉不一致（但有 design 授权）**：原型 `add-route.html:81-89` 是带 chevron 的下拉，实现为 `route-panel.tsx:551-560` 的文本输入。`design.md:577` Open Questions 明确「拿不到候选时 UI 退化为自由输入，判定按默认档」，属授权降级而非静默替换；但 `design.md:530` 仍写「取模型能力声明」、原型仍画下拉，三处口径未收口。建议定案后回写 `design.md:530` 与原型（选择器 / 输入框择一），并写明「自由文本接受任意字符串（拼错也照存）」这一后果。
  4. **Suggestion — 结论里缺席的条目判定位为空串**：`route-panel.tsx:370-374`，行仍渲染但判定位无文案（例如结论与配置非同源的中间帧）。design 未规定该帧，属可接受空档；若要加强判别力，可给「尚未判定」态一个中性点 + 文案（需新键）。
  5. **Suggestion — 「挂在实例列表之后的同一卡片内」只有 diff 目检**：成立性由 `cost-panel-settings-card.tsx:325` 的 `div.card` 包夹 `:414` 的 `[/data-instance-list]` 与 `:418` 的 `<RoutePanel>` 证明，但无自动化断言。建议在设置卡测试补一条「`[data-instance-list]` 在 `[data-route-panel]` 之前且同祖先卡」的 DOM 顺序断言（不需要新增注入面）。
  6. **FYI — 需求 5.3（定时刷新）未接，须显式认领**：面板只在挂载时取一次（`route-panel.tsx:174-190`），写后用响应更新；5.3 不在 3.2 的 `_Requirements`（5.1/5.2/5.4），design 亦未要求接线。请让 3.3 或卡壳/store 面的票显式承接，避免特性级校验掉 5.3。
  7. **FYI — 逐条核实成立、不构成问题的部分**：① 行结构对 `design.md:519`——序号灰度靠 `.first .idx`（`module.css:72-84`），实例名 13px/600（`:94-100`），次行「模型 · 等级 · 时段」（`route-panel.tsx:393-403`），右侧判定 + 三操作（`:405-444`）；② 推荐行左缘 2px 竖线、无底色（`module.css:58-70`：基态 transparent，`.recommended` 只换 `border-left-color`，全类无 `background`）；③ 空态不渲染表头——列表容器仅在 `entries.length > 0` 时出现（`route-panel.tsx:271-288`），R3 断言 `[data-route-list]` 与 `th/[role=columnheader]/[data-route-head]` 皆无（`spec:300-314`）；④ 六值直出——`SKIP_KEYS` 以 `Record<RouteSkipReason,…>` 穷举六值（`route-panel.tsx:88-95`），文案取自字典且与 `design.md:535` 逐字一致（`i18n/index.ts:278-283`），R2 逐条 `toBe` + 六句互不相同（`spec:270-292`）；⑤ 按 `entryId` 定位——判定表以 `entryId` 为键（`:114-122`），行 key 与写载荷都用 `entry.id`（`:275,417,426,439`），R4 用「顺序已换 + 结论已换」的响应证明按下标贴原因会错位转红（`spec:322-353`）；⑥ 写响应同源整体替换——`setSnapshot` 同时换 `config` 与 `verdict`（`:215-217`），R4/R5/R6b 断言换序后顺序、判定、序号、首末边界同步；⑦ 新增四步 + 无模型禁用——按实例 `sourceProviderId` 过滤模型（`:483-485`），`routeNoModels` 直出且 `disabled={!ready}`（`:528-532,593`），R6 另断言禁用时点击 0 次写请求（`spec:427-430`）；⑧ 原型三条同步真落地——`route.html:180-193` 第 6 行「可用但优先级低」、`route-locales.spec.ts:74` 收入 `routeSkipLowerPriority`、注释「8 条→7 条」与「17→18」（`:9,50`），全量 1739→1750 = 10 例 + 原型对账 1 例。
- REMEDIATION: 本票无须整改（APPROVED）。控制器侧必须收口两件：F1（4.3 的 spec 归属，二选一）与 F2（上移/下移文案键或原型改口径），并给 F6 的 5.3 一个显式承接票。若控制器改判为「要求本票补齐界面编辑」，则本票回到 REJECTED，整改面为：行内编辑入口 + 4.3 的组件用例 + 相应文案键（届时须放开 `client/i18n/index.ts` 边界）。
- SUMMARY: 实现与已批准 design 逐条对齐（行结构、推荐竖线、空态无表头、六值直出、`entryId` 定位、同源写响应、四步新增与无模型禁用、挂载位置、原型三条同步），门禁与测试判别力均自验通过；唯二实质问题是上游产物互相矛盾——需求 4.3 无界面承载者、上移/下移文案键缺失——判为 spec 冲突而非本票实现缺口，交控制器在 spec 侧收口。
