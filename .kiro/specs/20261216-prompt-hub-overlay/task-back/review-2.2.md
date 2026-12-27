---
STATUS: APPROVED
TASK: 2.2
RC: 1
EVIDENCE: task-back/review-2.2.log
---

## 变更摘要

- 真实改动面（工作区，未提交）：新增 `src/client/components/panels/delete-confirm-modal.tsx`（56 行）、`delete-confirm-modal.module.css`（51 行）、`tests/client/components/panels/delete-confirm-modal.spec.tsx`（13 例），并在 `tests/stubs/ui-primitives.ts` 追加 `Modal` 忠实替身；未动面板、注册、`tasks.md`。
- 组件与 design.md:487-508 逐行同形：props 七字段一致、`<Modal open onClose={onCancel} title={title} headless className={css.dialog}>`、正文/「删除」/「取消」三处既有测试标识与 `data-modal-autofocus` 位置一致。
- 与改造前一致：对旧自绘弹窗 `prompt-hub-panel.tsx:638-678` 核对，按钮顺序（删除在前、取消在后）、文案键（标题与确认同取 `KEY.panelDelete`、正文 `KEY.formDeleteConfirm`、取消 `KEY.formCancel`）与测试标识逐项相同；CSS 对旧 `.modal/.modalText/.modalActions/.action/.danger` 逐条等价（token 与兜底值全同）。
- 机械面：`pnpm -C packages/dsh-prompt-hub test` RC=1，596 例 594 通过（本任务 13/13 绿；仅 2 条既有 `index.spec` 红，报错在 `prompt-hub-launcher.tsx:45`，与 review-2.1 记录同两条）；`typecheck` RC=2，23 条与 `impl-2.1.log` 同一组、本任务文件 0 条；oxfmt/oxlint RC=0；`check-repo` 7 段 RC=0；占位符与密钥 grep 干净。
- RED 可核：`impl-2.2.log` 中 RED-1 模块缺失致 13 例采集失败，RED-2 骨架 `return null` 时 7/13 红、替身 5 例绿，同一组用例前后对照成立。
- 无自绘遮罩：组件不渲染 backdrop，`[aria-hidden="true"]` 节点由宿主/替身提供且不含 dialog、无 `prompt-hub-delete-modal`；面板旧遮罩按 tasks.md 2.4 承接，未越界。
- Suggestion（不阻塞）：替身未镜像宿主 layer 栈门控、`[inert]/[hidden]` 过滤、composition guard 与 `focusWithoutRing` 标记，2.4 不得依赖这些未镜像行为。
- Suggestion（不阻塞）：插件 `.dialog` 与宿主 `Modal.module.css` 的 `.dialog` 同名同特异度且属性重叠（padding/gap/border/radius/width），最终观感取决于 CSS 注入顺序，视觉收口时需实测。
- FYI：新增组件测试文件未列在 design 目录树（design 把 Modal 确认语义挂在 `prompt-hub-panel.spec.tsx`），属任务「组件测试」的合理落点，不构成边界溢界。

## 证据明细

### 机械检查

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 回归 | `pnpm -C packages/dsh-prompt-hub test` | RC=1；`Test Files 1 failed \| 26 passed (27)`，`Tests 2 failed \| 594 passed (596)`；`✓ tests/client/components/panels/delete-confirm-modal.spec.tsx (13 tests)` |
| 预存在红归因 | 对比 `baseline.log` / `review-2.1.md` | 基线 565 全绿；review-2.1 记录 `2 failed \| 581 passed (583)`；本任务后 583+13=596 且同 2 条红，失败栈在 `prompt-hub-launcher.tsx:45`（2.1 改动面）→ 非本任务回归 |
| 类型 | `pnpm -C packages/dsh-prompt-hub typecheck` | RC=2，23 条；`impl-2.1.log` 同为 23 条同文件（`index.ts` 5、`register.ts` 8、`prompt-hub-panel.spec.tsx` 9、`prompt-hub-panel.tsx` 1）；grep `delete-confirm\|stubs/ui-primitives` = 0 |
| 静态 | `npx oxfmt --check`（4 文件）/ `npx oxlint --config .oxlintrc.json --deny-warnings` | RC=0 / RC=0 |
| 仓库门禁 | `node scripts/check-repo.mjs faces styles tests views docs coordinates imports` | RC=0（7 段 / 9 包） |
| 占位符 | `grep -nE 'TBD\|TODO\|FIXME\|HACK\|XXX'` 4 文件 | 0 命中 |
| 密钥 | `grep -niE 'api[_-]?key\|secret\|token\|password\|Bearer …'` | 仅 CSS 注释中「语义 token」一词，非凭据 |
| 边界 | `git status --porcelain` + `git diff` | 改动仅 4 文件 + `impl-2.2.md`；`_Boundary: DeleteConfirmModal_` 内 |

### 判断检查

1. **真实性**：组件为生产代码（宿主 `Modal` headless 封装，非桩）；替身为可运行的 portal + 焦点/Esc 实现。
2. **验收标准覆盖**：任务四段逐项可观察——headless 封装与标题作可读名（`aria-label`）、取消回调（`onClose`）、正文/顺序/文案键/测试标识、`data-modal-autofocus`、样式 token 还原；替身六项（open/onClose、遮罩点击、role/aria-modal/可读名、初始焦点标记、Esc、关闭后焦点恢复）齐备；组件测试四类齐备；无自绘遮罩。
3. **requirements 一致性**：5.1 宿主提供遮罩/焦点/ARIA 且文案与顺序保留；5.2 落焦取消 + Tab 循环（替身覆盖）；5.3 Esc→`onCancel`（面板侧两段顺序归 2.4）；5.4 遮罩即取消；5.5 关闭后焦点回原节点；7.3 无硬编码文案，全部由面板按既有键传入（`src/client/i18n/index.ts:31/40/42、114/122/123、173/181/182` 确认键在 zh/en 均有值）。
4. **design 一致性**：组件接口、渲染片段、样式口径、`data-modal-autofocus` 归位与 design.md:487-513 一致；Data Models 未改；Testing Strategy 中 `DeleteConfirmModal` 条目的组件面已落地（面板删除流归 2.4）。
5. **边界审计**：未跨相邻边界（面板/注册/文档均未改），未新增隐藏依赖（仅新增 `Modal` 导入，属 design 允许的宿主依赖）。
6. **测试质量**：RED 前后对照成立；破坏实现（去 `data-modal-autofocus`、互换按钮、去 `aria-label`）会分别命中落焦/顺序/语义断言。
7. **错误处理**：本任务为纯展示组件，无异步与失败分支；`open=false` 返回 null 并有断言。

### 佐证（评审者自查，不采信实现者报告）

- 旧实现：`packages/dsh-prompt-hub/src/client/components/panels/prompt-hub-panel.tsx:638-678`（自绘 `modalBackdrop` + `role="dialog"` + `deleteCancelRef`）。
- 旧样式：`prompt-hub-panel.module.css:204-225`（`.modalBackdrop`/`.modal`）、`:141-164`（`.action`/`.danger`）与 `:227-238`（`.modalText`/`.modalActions`）。
- 宿主真身：`node_modules/@deepseek-ai/dsh-client-ui-primitives/lib/index.js:5010`（Modal 的 `role="presentation"` 根 + 兄弟 mask + `aria-label=title`、`clsx(css.dialog, className)`）与 `:3668`（`useModalLayer` 的 `data-modal-autofocus` 落焦、Esc 的 `repeat`/`shiftKey` 门控、Tab 循环、关闭回焦）；`lib/Modal.module.css` 的 `.dialog` 与插件 `.dialog` 属性重叠见「变更摘要」第 8 条。
- 替身接线：`scripts/lib/vitest.base.ts:28-33` 将 `@deepseek-ai/dsh-client-ui-primitives` 别名到 `tests/stubs/ui-primitives.ts`，故组件与替身测试跑在同一替身上；`tsconfig.json` 无 paths 映射，typecheck 走真实包类型（组件对 `headless: true` 的用法由此被真类型验证，0 报错）。
- 日志：`task-back/review-2.2.log`（本次全量 test 输出）、`impl-2.2.log`（RED/GREEN）。

---

model: deepseek-v4.1-flash；reasoning_effort: high
