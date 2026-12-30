---
VERDICT: APPROVED
TASK: 2.4 快速添加弹窗组件（_Boundary: QuickAddDialog_；_UI: SC-2_）
RC: 0（独立复跑：新 spec 单文件 9 tests RC=0；本包 `test` 90 files / 2127 tests RC=0；`typecheck` RC=0；`oxfmt --check` / `oxlint --deny-warnings`（5 文件）RC=0；`check:repo` RC=0）
EVIDENCE: task-back/impl-2.4.md、task-back/impl-2.4.log、`git status --porcelain`、`src/client/components/settings/quick-add-dialog.tsx`、`quick-add-dialog.module.css`、`tests/client/components/settings/quick-add-dialog.spec.tsx`、`tests/stubs/ui-primitives.ts` 与 `copy-audit.spec.ts` 的 diff、ui-design.md SC-2、design.md §QuickAddDialog、真机 `node_modules/@deepseek-ai/dsh-client-ui-primitives/lib/{types/Checkbox.d.ts,index.js}`、稿子 `~/Workspaces/open-design-workspace/dsh-plugins/07-cost-panel.html`（E 区五个 SC-2 样张）
---

## FINDINGS

### 整改复核（上轮 F1）

上轮唯一 Important（空态仍渲染选前引导句）已修好，逐条核对如下：

| 项 | 结论 | 依据 |
| --- | --- | --- |
| 引导句随 `empty` 条件渲染 | 成立 | `quick-add-dialog.tsx:118-121` 为 `{!empty && <p className={css.lead} data-quick-add-lead="">…}`；空态分支（`:145-150`）只留标题与引导，不再有任何位置渲染该句 |
| 空态官方口径 | 与契约一致 | `design.md:378`「空候选时只显示空态文案与引导」；稿子 `#quick-add-title-empty` 正文即「暂无可快速添加的通道」+「请通过手动添加配置实例。」，无引导句 |
| 非空态不受牵连 | 一致 | `#quick-add-title-default-* / -loading / -error` 三个样张均含引导句；实现 `!empty` 才渲染，故默认、加载中、错误态照旧显示（J1 仍 `must('[data-quick-add-lead]')` 钉住默认态存在） |
| 防退化断言 | 双保险 | J4（`spec:190-204`）新增① `query('[data-quick-add-lead]')` 为 null；② 整窗 `dialog().textContent` 不含 `t(KEY.quickAddLead)`——后者防止别处再渲染一遍同一句 |
| RED→GREEN | 真实 | `impl-2.4.log:85-94`：整改前同一 spec `1 failed \| 8 passed (9)`（J4 失败），整改后 9 passed；本评审自己复跑单文件 9 passed RC=0 |
| 报告口径 | 已对齐 | `impl-2.4.md:12` 引导句描述已带状态条件，`:16-18` 记录了整改与「原 J4 漏网原因」，不再与实现两套说法 |

### 机械检查（自己读 diff、自己复跑）

| 项 | 结论 | 依据 |
| --- | --- | --- |
| 回归安全 | PASS | `pnpm -C packages/dsh-cost-panel test` → `90 passed / 2127 passed`，RC=0；`typecheck` → RC=0 无诊断；单文件 `quick-add-dialog.spec.tsx` → `9 passed`，RC=0；与 `impl-2.4.log` 整改后段落同数同码 |
| 无残留占位标记 | CLEAN | 5 个改动文件 `TBD\|TODO\|FIXME\|HACK\|XXX` 0 命中 |
| 无硬编码密钥 | CLEAN | 密钥模式 0 命中；唯一 `secret/password` 命中是替身既有 `SettingsSecretField` 名称与 `type="password"`，非明文凭据 |
| 运行时敏感静态检查 | PASS | `oxlint --config .oxlintrc.json --format=unix --deny-warnings`（5 文件）RC=0、0 warning/error；`oxfmt --check`（5 文件）RC=0；`check:repo` → `扫描 6 项` RC=0；`tsc --noEmit` RC=0 ⇒ 无「type-only 当值用」「限定名缺命名空间」类启动期问题；`QuickAddSuggestion` / `ChannelId` / `ConfigProviderKind` 均 `import type` |
| 边界遵守 | WITHIN | `git status --porcelain` 仅 5 项：新增 `quick-add-dialog.tsx`、`quick-add-dialog.module.css`、`quick-add-dialog.spec.tsx`；改 `tests/stubs/ui-primitives.ts`（任务正文点名「在宿主组件测试替身中补齐复选框忠实替身」）、`tests/client/i18n/copy-audit.spec.ts`（见发现 5）。`settings-card.tsx` / `settings-card.module.css` / `settings.spec.tsx` 零改动（3.1 接线面未被提前动）；`tasks.md` 2.4 仍为 `[ ]`；未提交 |
| 边界审计 | CLEAN | 组件只入向 `suggestions` / `t` / `submitting` / `failure`，出向 `onConfirm(selected)` / `onCancel`；无 `api` / `store` / 路由导入，无请求、无持久化，未把 3.1 的创建编排吸进弹窗；`PROVIDER_LABELS`（品牌名真源）与 `fill`（共享 `fmt` 别名）属 design 与实现备注明示的允许依赖 |
| RED 阶段证据 | VERIFIED | 初轮 `impl-2.4.log:3-32`：`Failed to resolve import ...quick-add-dialog.tsx`、`Tests no tests`、RC=1（新增模块类任务以「模块不存在」为 RED 成立）；整改轮 `log:85-94`：行为级真 RED（J4 因引导句在场失败），证明新断言确实守护该约束。行为敏感度另经反向推演：默认全选→默认全不选 J1 红；`canSubmit` 去掉 `selected.length > 0` J3 红；`submitting` 不参与禁用 J5 红；`onConfirm` 传全部候选 J8 红。断言读可观察 DOM 与回调实参，不读内部 state |

### 判断检查

| 检查 | 结论 | 依据 |
| --- | --- | --- |
| 7 真实性 | PASS | 真生产组件：宿主 `Modal` 作壳、`Checkbox` 作候选行、`Button` 作脚部；无桩、无空壳、无留待 3.1 的空实现 |
| 8 验收标准覆盖 | PASS | SC-2 核对要点 1–8 逐条可落：标题/关闭钮/引导句、五行候选与默认勾选、底部两枚按钮（要点 1）；空态两句 + 无提交钮（要点 2，整改后引导句缺席）；提交中列表可见全禁用 + 数量提示 + 「添加中…」（要点 3）；失败摘要 + 失败行保留勾选带标记 + 可重试（要点 4）；行内只有通道名与方案名、无凭据/阈值/地址字段（要点 5）；未勾选禁用（要点 7）；取消/关闭无创建、确认才逐条创建且提交中阻止重复（要点 8，创建编排属 3.1）。要点 6 的宽 480 属宿主 `Modal` 形态与 3.2 观感核对 |
| 9 requirements 一致性 | PASS | 1.3 展示候选（J1）、1.4 取消不创建（J4/J5b）、3.1 行含通道名与方案名（J1 逐行文本）、3.2 默认全选（J1）、3.3 取消/重选（J2）、3.4 空态无提交且只留空态文案（J4）、3.5 未选中禁用（J3）、3.6 只交回选中项（J8）、4.3 提交中不重复提交（J5 + `tsx:60,79`）、4.4/4.5 失败摘要与失败标记（J6/J7） |
| 10 design 一致性 | PASS | `design.md:376-380` 六条职责全部落地：宿主 Modal 壳 + 关闭钮 + 脚部两钮、按 providerId 保留仍存在项的选择模型、空候选不渲染提交钮且只显示空态文案与引导、提交中全禁用 + 文案切换 + 关闭请求忽略、失败摘要与失败行保留可重试、不自行发请求。`QuickAddFailure` 形状为 design 未规定处的实现自定（见发现 2），不构成替换强制选项 |
| 10.5 边界审计 | CLEAN | 未把下游行为（创建、刷新、成功剔除、失败来源）推入弹窗：`failure` 由调用方给，弹窗只负责展示与失败行标记，不自己算成功/失败；跨节疑点仅剩文案组装位置（发现 2），为满足「失败行带标记」必须拿到 `providerId` 列表，属合理落地 |
| 11 测试质量 | PASS | 9 例一一对应任务点名 7 项，且整改后 J4 与 J1 构成「空态无引导句 / 默认态有引导句」正反一对。期望串虽用 `fill(KEY.quickAddPartialFailure, …)` 重建，但键、参数名与取值各不相同（`added:4 / failed:1`），错键或错参即红，非镜像断言。可选缺口：`suggestions` 缺省（undefined）与 `failure.failed` 为空数组两条边界未单独锁 |
| 12 错误处理 | PASS | 无网络、无副作用可吞；提交期间 `close()` 拦下关闭请求（`tsx:64-67`），确认在 `!canSubmit` 时二次拦截（`:79`）；失败摘要按 `failure.failed.length` 守卫，空失败列表不渲染告警位，不出现「已添加 N 项，0 项失败」这类空告警 |

### 发现

1. **已关闭｜上轮 Important 全部修完**：空态引导句偏差已按 design 措辞与 SC-2 空态样张修正，并补了节点缺席 + 正文不含双断言；非空三态（默认/加载中/错误）行为未受影响。本轮无 Critical / Important 残余。
2. **Suggestion｜`QuickAddFailure` 的形状与「失败摘要由谁 `fill` 拼」需在 3.1/4.1 定稿**：`design.md:423`（SettingsCard）写「失败信息使用 `fill` 与新增 i18n 键拼装」，实现把 `fill` 放在弹窗（`tsx:128-141`），卡侧只给 `{ added, failed[] }`。实现有硬理由（失败行标记与摘要同源、摘要不得依赖列表当前内容），但该取舍目前只在回执 CONCERNS 里。建议 3.1 直接 `import type { QuickAddFailure }`、不另立同名类型、不重复拼串，并在 4.1 覆盖矩阵写一句「失败摘要组装归 QuickAddDialog」。
3. **Suggestion｜`suggestions` 声明为可选，漏传会静默进空态**：`tsx:25-26,52` 用 `suggestions?` + `?? []`，design 把 `suggestions` 列为 P0 入向；3.1 若漏接线，类型检查不报错，用户看到的是「暂无可快速添加的通道」。与既有 `add-provider-dialog.tsx`（`unavailable ?? []`、`onConfirm?`）风格一致，故不阻塞；收紧可在 3.1 调用点保证必传。
4. **Suggestion（已登记，不改判）｜失败标记不进复选框可访问名**：design 明确 label 只含「通道名 — 读数方案名」，故「失败」只能作行尾可见文字（`tsx:159-163`，仍在同一 `li` 内，屏幕阅读器随行可读到）。已记入 `impl-2.4.md:63` CONCERNS ④ 并写明「若要求并入可访问名需先改 design 的 label 口径」，属正确的上报姿态；后续要改走 spec 修订，不在本任务私改。
5. **FYI｜`copy-audit.spec.ts` 分母 95→106 是合理锁步调整**：弹窗首次使用 2.2 已登记的 11 个 `quickAdd*` 键（title / lead / emptyTitle / emptyHint / cancel / confirm / submitting / creatingNotice / partialFailure / allFailed / failedTag），`KEY`、中英字典与 `locale/*.json` 未动（`git status` 无 `i18n/index.ts`）；95+11=106 与实测一致，同用例仍断言 `missingZh/missingEn/cjkEn = []`、`numerator == denominator`、`textCount = 0`，未把新增中文字面量塞进分母。代价是后续每个「首次使用已登记键」的任务都要同步快照：3.1 用到入口键 `KEY.quickAdd` 后会再 +1（→107）。
6. **FYI｜`Checkbox` / `Modal` 替身忠实**：对照真机 `lib/types/Checkbox.d.ts` 与 `lib/index.js`，替身恰好六键（`checked` / `onChange(next: boolean)` / `label` / `disabled` / `title` / `className`）、无 `...rest`、DOM 为 `label > input[type=checkbox] + span(label)`、`onChange` 交回 `event.target.checked`；唯一差异是真机给 `label` 合宿主皮肤类 `css.checkbox`，不影响行为断言。`Modal` 替身的 `role="dialog"` + `aria-modal="true"` + `aria-label` + 关闭钮 `aria-label` + Esc/遮罩走 `onClose` 与真机实现一致，故 `spec:48-52` 的 `dialog()` 取点不是替身专属形态。
7. **FYI｜候选行单行形态与样张两行式不同，但 design 已定**：样张每行为「DeepSeek」+ 次行「读数方案：DeepSeek」；`design.md:376` 主动定为「label 为「通道名称 — 读数方案名」」的单一可访问名，实现照 design，ui-design 核对要点 1 只要求两者都显示，故不判违规；留给 3.2 观感核对统一口径（改回两行属改 design 契约）。
8. **FYI｜样式面无新 token**：新 CSS 只有局部类，无 `:global`、无裸元素/属性选择器、无 `!important`、无字面量色值（`tokens.spec.ts:302-340` 扫 `src/client` 全部 `.css/.tsx/.ts`，本包 RC=0 即证明零命中）；取色全引 `--dcp-*`（载体 `settings-card.module.css`）、字号/圆角引宿主 `--dsw-font-*` / `--dsw-radius-*`；`0.5px` 边框与 `line-height: 18px / 1.65` 与 `route-panel.module.css` / `add-provider-dialog.module.css` 同档，未引入新刻度。

## REMEDIATION

无（上轮 F1 已修复并复核通过；发现 2–4 为建议项，可在 3.1 / 4.1 收口，发现 4 已有 CONCERNS 登记且需 spec 修订才动，不在本任务私改）。

## Review Verdict

- VERDICT: APPROVED
- TASK: 2.4 快速添加弹窗组件（_Boundary: QuickAddDialog_；_UI: SC-2_）
- MECHANICAL_RESULTS:
  - Tests: PASS（单文件 `quick-add-dialog.spec.tsx` → 9 passed RC=0；`pnpm -C packages/dsh-cost-panel test` → 90 files / 2127 tests RC=0；`typecheck` RC=0）
  - TBD/TODO grep: CLEAN（0 matches）
  - Secrets grep: CLEAN（0 matches，命中项为既有 `SettingsSecretField` 名称）
  - Static checks: PASS（oxlint `--deny-warnings` RC=0、0 命中；oxfmt `--check` RC=0；`check:repo` RC=0）
  - Boundary: WITHIN（5 个改动文件全部在任务声明面内；`settings-card.*` / `settings.spec.tsx` 零改动；`tasks.md` 未勾、未提交）
  - Boundary audit: CLEAN（无 api/store/路由导入，未把创建编排提前吸进弹窗）
  - RED phase: VERIFIED（初轮模块缺失 RC=1；整改轮行为级 RED `1 failed | 8 passed`，修复后 9 passed）
- FINDINGS:
  1. 上轮 Important（空态仍渲染选前引导句）已修复：引导句改为 `{!empty && …}`，空态只留「暂无可快速添加的通道」+「请通过手动添加配置实例。」，与 `design.md:378` 及稿子 `#quick-add-title-empty` 样张一致；J4 补节点缺席 + 整窗正文不含双断言，J1 保留默认态存在断言，形成正反一对。
  2. Suggestion：`QuickAddFailure` 形状与「摘要由谁 `fill` 拼」需在 3.1/4.1 定稿并单一定义，避免卡与弹窗各拼一遍。
  3. Suggestion：`suggestions` 可选 + `?? []` 会让 3.1 漏接线静默进空态。
  4. Suggestion：失败标记不进复选框可访问名，受 design 的 label 口径约束，已按 CONCERNS 登记，改动须走 spec 修订。
  5. FYI：`copy-audit` 分母 95→106 = 11 个 2.2 已登记键首次使用，字典与 locale meta 未动（3.1 后会再 +1）。
  6. FYI：`Checkbox` / `Modal` 替身与真机 `d.ts` + `index.js` 逐条一致。
  7. FYI：候选行单行「通道名 — 方案名」与样张两行式不同，但 design 已主动定形态，留给 3.2 观感核对。
  8. FYI：样式无新 token、无字面量色值、无裸选择器，与既有 CSS 同档。
- REMEDIATION: 无
- SUMMARY: 弹窗的候选展示、默认全选、空态、提交中、失败摘要与失败标记均与 requirements / design / SC-2 八条要点对齐，空态引导句偏差已修并加断言锁定，门禁与证据可复现，建议项不阻塞接受。
