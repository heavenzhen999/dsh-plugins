## Review Verdict
- VERDICT: APPROVED
- TASK: 4
- MECHANICAL_RESULTS:
  - Tests: PASS（`pnpm exec vitest run prompt-hub-panel.spec.tsx prompt-hub-overlay.spec.tsx prompt-hub-overlay-source.spec.ts --maxWorkers=1` → RC=0，3 files / 72 tests 全绿；相邻范围 `tests/client/components/panels tests/client/behaviors` → RC=1，18 files 中唯一红项是 `clip-action.spec.ts`（2 例，`浮标落点…`/`实测高度参与垂直回退…`），该 spec 只导入 `clip-action.ts`/`clip-action-capture.ts`/`i18n`/共享类型，与任务 4 零交集，属任务 3 移除 `CONFIG_DEFAULTS.clipAnchorDirection` 后任务 5.1 待删模块的残留）
  - TBD/TODO grep: CLEAN（11 个改动文件 0 命中）
  - Secrets grep: CLEAN（仅 CSS 注释里的 token 字样，无凭据）
  - Static checks: PASS（`oxlint` 6 个 ts/tsx 改动文件 0 warnings 0 errors；`pnpm -C packages/dsh-prompt-hub typecheck` RC=2，8 条错误全在 `clip-action.ts`/`clip-action-capture.ts`/`client/index.ts:280`/`clip-action.spec.ts`/`tests/index.spec.ts:1351,1355`，无一来自本任务文件，且 tasks.md 开头已明许任务 3/4/5.1/5.2 收口时整包 typecheck 暂红）
  - Boundary: WITHIN（改动=panel.tsx / panel.module.css / overlay.tsx / overlay.module.css(删) / behaviors/panel-anchor.ts(删) / panel-anchor*.spec.ts(删) / panel、overlay、overlay-source 三份 spec / tests/stubs/ui-primitives.ts；`tests/index.spec.ts`、`tasks.md`、`register.ts`、`client/index.ts`、`clip-action*` 均未触碰，与任务原文「tests/index.spec.ts 由 5.3 重写」一致）
  - Boundary audit: CLEAN（新增依赖仅 design 声明的宿主 hook `useAnchoredMaxHeight`；槽内锚定依赖宿主 `.overlayAnchor` 为定位祖先，这是 design Implementation Notes 与 research.md:28 明确登记的宿主契约，不算隐藏耦合；无跨边界共享所有权）
  - RED phase: VERIFIED（impl-4.md §RED 给出 RC=1、`Test Files 3 failed` / `Tests 71 failed | 1 passed (72)` 与代表失败 `Cannot read properties of undefined (reading 'measure')` 及源码守卫断言失败，内容与验收标准相关；.log 只留 GREEN 尾部）
- FINDINGS:
  1. 旧定位链彻底清零（逐项核对，非采信报告）：`git diff` 与全包 grep 显示源码已无 `panel-anchor`/`createPanelAnchor`/`PanelAnchorApi`/`createPortal`/`panelPlacement`/`viewport`/`rect` 状态/`VIEWPORT_EDGE`/`PANEL_MIN_HEIGHT`/`data-panel-placement`；`prompt-hub-panel.tsx` 关闭态只 `if (!snapshot.open) return null`，无任何几何判空分支，`data-prompt-hub-surface` 的注入点已随 portal 一并消失。
  2. 签名与 maxHeight 写入与 design 逐字一致：`prompt-hub-panel.tsx:157 const maxHeight = useAnchoredMaxHeight(panelRef, PANEL_MAX_HEIGHT, snapshot.open)`，根节点 `ref={panelRef}` + `style={{ maxHeight }}`（不再写 left/width/bottom）。独立核实真实 hook 存在且签名吻合：已安装 `@deepseek-ai/dsh-client-ui-primitives@0.4.0-rc.2` 的 `lib/types/client/index.d.ts:45` 声明 `(ref, cap, signal, margin?)`，`lib/client.js` 内有 `exports.useAnchoredMaxHeight` 实现且 `ref.current === null` 时直接 return（关闭态调用不抛错），并在 resize/scroll(capture) 上重算 → 需求 1.3/1.4 的收口与随动由宿主承接；测试替身 `tests/stubs/ui-primitives.ts` 为同形签名（含 `margin?`）。
  3. CSS 与 z-index 合规：`.panel` 改为 `position:absolute; bottom:calc(100% + 8px); left:0; right:0; z-index:90`，`position:fixed`/`z-index:990` 已删除，其余视觉 token 未动；对照 research.md:28 的宿主 `.overlayAnchor { position:absolute; inset:0 0 auto; height:0 }`，绝对定位锚点成立，层级 90 低于同槽 slash 菜单 100。
  4. 测试口径真实覆盖行为（非搭架子）：新增「没有几何对象时照常渲染：所有元素矩形都是零值」（需求 1.2）、「把 hook 返回的高度写到根节点行内 maxHeight」/「hook 拿到 cap 与打开态作信号」/「高度跟随 hook 值变化」（1.3）、「位置与宽度交给样式表：不再写行内 left/width/bottom」、「就地渲染、不经 portal」「无 data-panel-placement / 无 data-prompt-hub-surface」；源码守卫另加 `.panel` 定位取值与 `useAnchoredMaxHeight(panelRef, PANEL_MAX_HEIGHT, snapshot.open)`/`PANEL_MAX_HEIGHT = 10000` 的钉值断言——回退实现任一处都会红。焦点/Esc/外点/回焦用例全部保留并通过（打开落焦、Tab 循环、Esc 回焦、外点关闭、卸载控件不算外点、宿主 Modal 让渡、删除后落焦）。
  5. requirement 1.7/6.1 的关闭态复位未回归：`prompt-hub-panel.tsx:214-221` 仍在 `!snapshot.open` 时清 `notice`/`pendingDelete`，本任务未改动。
  6. FYI（不阻塞）：`impl-4.log` 仅保留 GREEN 尾部，RED 全量输出未落盘（task-back.md 要求完整输出进 `.log`）；RED 结论本身在 impl-4.md 中具体可核。建议下次把 RED 运行一并写入 `.log`。
  7. FYI（不阻塞）：`PANEL_GAP = 8`（panel.tsx:19）已无仓内消费者（测试改读 `PANEL_MAX_HEIGHT`），间距事实同时存在于常量与 CSS `calc(100% + 8px)`；design Task 明确要求「继续导出、CSS 同值」，照设计保留。
  8. FYI（不阻塞）：`data-prompt-hub-surface` 字面量仍存在于 `clip-action.ts:21` 与 `client/index.ts:141`，属任务 5.1/5.3 待删模块，实现者已在 impl-4.md 末节披露；本任务的面板/浮层源码已不引用。宿主 `.overlayAnchor` 定位祖先与根 specifier 运行期解析（与 `Modal` 同为 client 导出面）按 design 风险条归任务 6.1 真机核对。
- REMEDIATION: 无需（仅 6–8 为建议/备注）。
- SUMMARY: 面板与浮层已完成槽内 CSS 锚定迁移，探针/portal/panelPlacement/几何分支与旧测试夹具彻底删除，`useAnchoredMaxHeight` 接线、maxHeight 写入、层级与焦点/关闭语义均与 design 一致，测试为真实行为证据。
