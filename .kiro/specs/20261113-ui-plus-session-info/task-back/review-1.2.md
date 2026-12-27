---
STATUS: DONE
VERDICT: APPROVED
TASK: 1.2 (P) 扩展本包测试替身
RC: 0
EVIDENCE: task-back/impl-1.2.log
---

## Review Verdict
- VERDICT: APPROVED
- TASK: 1.2 (P) 扩展本包测试替身
- MECHANICAL_RESULTS:
  - Tests: PASS — `pnpm -C packages/dsh-ui-plus test` RC=0，14 文件 / 154 条全绿（既有 136 条零改动）；证据新鲜（`impl-1.2.log` 18:30:21 晚于最后一次代码改动 18:30:06，其后 `git status` 无新增改动）→ 未重跑
  - TBD/TODO grep: CLEAN（4 个改动文件）
  - Secrets grep: CLEAN
  - Static checks: PASS — `tsc --noEmit` RC=0；包 tsconfig `include` 含 `tests/**`，新增替身与规格在类型覆盖内；`oxfmt --check` RC=0
  - Boundary: WITHIN — 改动全在 `packages/dsh-ui-plus/tests/stubs/`（1 改 3 新增）+ `task-back/impl-1.2.md`；`git diff` 对 `src/` 零改动，未越界改生产代码
  - Boundary audit: CLEAN 详见下节「同形核对」
  - RED phase: VERIFIED — RC=1，`Tests 9 failed | 136 passed`，失败成因为替身缺能力（`Element type is invalid` = `SegmentedControl` 未导出；`Cannot find module './model-catalog.ts'`）
- FINDINGS:
  1. Suggestion — 官方 `SegmentedControl` 在 `value` 变化后有一条把焦点挪到选中段的 `useEffect`（`ui-primitives/src/SegmentedControl.tsx:88-94`），替身未镜像，而替身注释的省略清单只写了「样式类与指示条位置」。后果：将来若有设置卡用例断言 `document.activeElement`，替身与真实控件结论会不同。当前 1.3 按回调驱动，故不阻断。
  2. Suggestion — `segmented-control.spec.tsx:82-85` 的 alias 同实例断言在导出缺失时真空通过（导出为 `undefined` 时两边都是 `undefined`）：RED 日志里它正是唯一通过的那条。建议补 `expect(typeof aliasedStub.SegmentedControl).toBe('function')`。
  3. FYI — 需求 4.5 / 4.7 的驱动面来自**既有**的 `writeClipboard` 三路径替身（`__setWriteClipboardImpl` 可挂起在途 → 4.7；配合假定时器 → 4.5）；本票新增的三选一控件与目录快照服务的是 3.x / 5.x 面。`tasks.md:18` 的 `_Requirements: 4.5, 4.7_` 与本次增量不严格对齐，但票面「可观察完成」已满足。
  4. FYI — 目录替身与 design 一致：`subscribeCatalog` 对应 `design.md:141` 的注入面（`readCatalog` / `subscribeCatalog`），`...Like` 类型与 `design.md:285-309` 逐字同形（仅去生产前缀）。`subscribeCatalog` 的签名 `(listener) => () => void` 目前无生产侧对照物，2.1 / 3.2 落地时若不一致会被 `tsc` 拦下（结构性保险，非缺陷）。
- REMEDIATION: 无（以上均为非阻塞项）
- SUMMARY: 两个替身与官方控件 / design 契约同形，零生产代码改动，全包 154 条全绿且 RED 证据有效，准予通过。

## 同形核对（逐条对官方与 design 复核）

对照物：npm 包 `@deepseek-ai/dsh-client-ui-primitives@0.1.7-rc.2` 的 `lib/types/SegmentedControl.d.ts`（作者权威类型面，与 DSH 检出源码一致）及 design 的 CatalogLookup 接口块。

- props 面：`id` / `value` / `options` / `onChange` / `label` / `disabled` / `className` 全部一致；`className?: string` 与官方 `string | undefined` 等价（本仓 tsconfig 未开 `exactOptionalPropertyTypes`）。
- DOM 与可访问性：`div[role=tablist][aria-label]` + 每段 `button[role=tab]`、`id=<id>-<value>`、`aria-controls=<id>-<value>-panel`、选中 `aria-selected` / `tabIndex=0`、`disabled || option.disabled` 合并 —— 逐条一致。
- 交互语义：点击仅非选中段回调；`walk` 的方向键步长、`mode` 环绕取模、Home / End 取首末**未锁**段，与官方 `walk` 逐行同义。
- 明确省略（已注明）：指示条 `<span aria-hidden>`、`clsx(css.control, className)` 合并；未注明：焦点跟随 `useEffect`（见 FINDINGS 1）。
- 目录替身：`ModelProviderGroupLike` / `ModelCatalogModelLike` / `ModelReasoningLike` / `ModelReasoningEffortLike` / `ModelCatalogReader` 与 design 接口块同名同形；`makeModelCatalog` 按叶子深拷贝（用例隔离成立），`makeCatalogStore` 全程纯内存（规格以 `fetch` 桩自证零网络）。

## 验收标准覆盖（tasks.md:14-18）

- 「替身补三选一控件与模型目录快照的同形实现」：`tests/stubs/ui-primitives.ts`（+105 行）与 `tests/stubs/model-catalog.ts`（新增 150 行）已交付。
- 「现有用例不受影响」：136 → 154，既有 12 个文件零改动全绿。
- 「新替身可被 badge 与 settings 用例导入且不触网」：alias 用例证明设置卡以生产 specifier `@deepseek-ai/dsh-client-ui-primitives` 取到的是替身（`SegmentedControl` 同一实例）；目录替身以 `fetch` 桩自证零网络。
- 未做（也不该在本票做）：`src/` 任何改动、`tasks.md` 勾选、提交 —— 均未发生。
