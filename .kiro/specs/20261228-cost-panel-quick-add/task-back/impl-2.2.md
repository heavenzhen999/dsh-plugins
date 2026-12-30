---
STATUS: READY_FOR_REVIEW
TASK: 2.2
RC: test=0；typecheck=0；oxfmt=0；oxlint=0（本包全量 88 文件 / 2066 例全绿）
EVIDENCE: task-back/impl-2.2.log
---

## 变更摘要

- 派发路由：显式 model=`deepseek-v4.1-flash`，reasoning_effort=`high`。
- 键表：`i18n/index.ts` 的 `KEY` 新增 12 个 `quickAdd*` 键（入口 / 弹窗标题 / 引导句 / 空态标题 / 空态引导 / 取消 / 确认 / 创建中按钮文案 / 创建中提示 / 部分失败 / 全部失败 / 失败行标记），`zh` 与 `en` 同步逐键补齐，键集靠 `satisfies Record<CostPanelKey, string>` 编译期对齐。
- 评审裁决补键（2 键）：`quickAddCreatingNotice`（「正在创建选中的 {count} 个实例，请稍候…」，对 SC-2 要点 3 的处理中提示）与 `quickAddFailedTag`（「失败」，对要点 4 的失败行标记）；2.4 边界不含 i18n，故在 2.2 内补齐。
- 占位符：失败摘要用既有 `{name}` 语法，取语义名 `{added}` / `{failed}` / `{channels}`（design 未点名，沿用既有 `{count}` / `{code}` 形态与共享 `fmt`）；创建中提示用 `{count}`（选中数）；全部失败不设 `{added}`，因为成功数恒为零。
- 文案取值：入口「快速添加」、弹窗标题「快速添加」、引导句、空态两句、取消/确认/创建中与部分失败摘要逐字取自 `ui-design.md` SC-1/SC-2 核对要点；全部失败按同一告警位口径改写（失败数 + 失败通道名 + 同一重试引导）；创建中提示与失败行标记按 SC-2 要点 3 / 4 及 07 稿面加载态、错误态补齐。
- 测试：新增 `tests/client/i18n/quick-add-locales.spec.ts`，4 组 6 例（键集合与清单双向相等、zh 逐字、双语占位符齐备、`fmt` 填充中英两侧含 `{count}`）。
- pre-commit lint 整改：`quickAdd*` 前缀过滤由 `/^quickAdd/.test(name)` 改为 `name.startsWith('quickAdd')`（unicorn/prefer-string-starts-ends-with），断言语义不变。
- 未改组件、其它包、`tasks.md` 与 `locale/*.json`（界面文案不进 locale meta）；未提交。

## 证据明细

### 命令与退出码

| 命令 | RC | 输出位置 |
| --- | --- | --- |
| RED：`vitest run tests/client/i18n/quick-add-locales.spec.ts --maxWorkers=1`（实现前） | 1 | `task-back/impl-2.2.log`「RED」段（5 failed） |
| GREEN：同命令（实现后） | 0 | `impl-2.2.log`「GREEN」段（5 passed） |
| `pnpm -C packages/dsh-cost-panel test` | 0 | `impl-2.2.log`「最终验证」段（88 files / 2057 tests passed） |
| `pnpm -C packages/dsh-cost-panel typecheck` | 0 | 同上（`tsc --noEmit` 无输出） |
| `pnpm exec oxfmt --check <2 个改动文件>` | 0 | 同上；首轮曾 RC=1，格式化后复跑 RC=0 |
| `pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings <2 个改动文件>` | 0 | `impl-2.2.log`「lint 整改」段（无输出 = 0 warnings / 0 errors） |

### RED 阶段输出（`impl-2.2.log` RED 段尾部）

```
AssertionError: expected [] to deeply equal [ 'quickAdd', …(9) ]
AssertionError: zh[quickAdd] 与清单不一致: expected undefined to be '快速添加'
TypeError: Cannot read properties of undefined (reading 'matchAll')
TypeError: Cannot read properties of undefined (reading 'replace')
TypeError: Cannot read properties of undefined (reading 'replace')
 Test Files  1 failed (1)
      Tests  5 failed (5)
```

### 裁决补键（评审 APPROVED 后追加）

- 新增键：`quickAddCreatingNotice`（`{count}` 插值）、`quickAddFailedTag`（无插值），`KEY` / `zh` / `en` 三处同步。
- RED（先补断言、后补键）：`vitest run tests/client/i18n/quick-add-locales.spec.ts --maxWorkers=1` → RC=1，`Test Files 1 failed (1)` / `Tests 4 failed | 2 passed (6)`。
- GREEN：同命令 → RC=0 / `Tests 6 passed (6)`；随后 `oxfmt` 写回，再跑全包 test / typecheck / `oxfmt --check`，见 `impl-2.2.log`「裁决补键后最终验证」段。

```
AssertionError: expected [ 'quickAdd', …(9) ] to deeply equal [ 'quickAdd', …(11) ]
AssertionError: zh[quickAddCreatingNotice] 与清单不一致: expected undefined to be '正在创建选中的 {count} 个实例，请稍候…'
 Test Files  1 failed (1)
      Tests  4 failed | 2 passed (6)
```

### lint 整改（pre-commit 拦截项）

- 拦截：`packages/dsh-cost-panel/tests/client/i18n/quick-add-locales.spec.ts:43:78` 触发 `unicorn(prefer-string-starts-ends-with)`（`--deny-warnings` 下判失败）。
- 改法：`/^quickAdd/.test(name)` → `name.startsWith('quickAdd')`；断言语义不变（同一前缀过滤，键集合断言仍靠 Q1 对清单）。
- 验证（`impl-2.2.log`「lint 整改」段）：`oxlint --deny-warnings` RC=0（无输出）、`oxfmt --check` RC=0、全包 test RC=0（88 文件 / 2066 例）、`typecheck` RC=0。

### 实现锚点

- `src/client/i18n/index.ts:150`（`quickAdd*` 键块，含分组 JSDoc、两个失败摘要与创建中提示的占位说明）、`:151-166`（12 条键）、`:303-318`（zh 12 条）、`:450-470`（en 12 条）。
- `tests/client/i18n/quick-add-locales.spec.ts:10`（`DESIGN_KEYS` 清单）、`:32`（`PLACEHOLDER_KEYS` 契约）、`:45-93`（Q1–Q4 四组断言）。

### 覆盖对照

| 任务判据 | 用例 |
| --- | --- |
| 中英文键成对存在 | Q1 `quickAdd*` 键集合与清单双向相等（无多余、无漏键）；既有 `locales.spec` L1 键集一致 / L4 无空值 / L3 全键占位符一致作为兜底 |
| 中英双语真翻译 | 既有 `locales.spec` L2（en ≠ zh、en 无 CJK）覆盖新键；新键无白名单需求 |
| 占位符填充成功数/失败数/失败通道名 | Q4 部分失败 `{added:2, failed:1, channels:'OpenRouter'}`、全部失败 `{failed:2, channels:…}`，中英各一条逐字断言 |
| 占位符不丢（丢则填充静默失效） | Q3 两侧占位符集合等于契约 |
| 创建中提示与失败行标记（评审补键） | Q2 逐字（`正在创建选中的 {count} 个实例，请稍候…` / `失败`）、Q4 的 `{count:3}` 填充与标记直取 |
| 界面文案不进 locale meta | 未触碰 `locale/zh.json` / `locale/en.json`；既有 `tests/locale-meta.spec.ts:39-43` 精确锁内容仍全绿 |

### 设计依据

- `design.md:427-441`（i18n 文案键：新增入口/标题/引导/空态/取消确认创建中/部分与全部失败，使用 `fill` 占位；不写 locale meta）。
- `ui-design.md:47-50`（SC-2 第 1/2/3/4 点：标题、引导句、空态两句、按钮「取消」「添加选中项」、创建中「添加中…」、部分失败摘要样张措辞）。
- `ui-design.md:24-37`（SC-1：实例区「快速添加」入口与手动入口并存）。
- `requirements.md:50-55`（需求 4.3/4.4/4.5）。

## Status Report

```
- STATUS: READY_FOR_REVIEW
- TASK: 2.2
- TASK_BRIEF: 在既有 i18n 键表与中英字典补齐快速添加入口、弹窗引导、空态、取消/确认/创建中、部分失败与全部失败文案，并按评审裁决补创建中提示与失败行标记，补双语一致性与占位符填充测试；界面文案不写入 locale meta。
- FILES_CHANGED: packages/dsh-cost-panel/src/client/i18n/index.ts、packages/dsh-cost-panel/tests/client/i18n/quick-add-locales.spec.ts（新增）、.kiro/specs/20261228-cost-panel-quick-add/task-back/impl-2.2.md（回执）、同目录 impl-2.2.log（命令原始输出，不跟踪）
- REQUIREMENTS_CHECKED: 1.1, 1.3, 3.1, 3.4, 4.3, 4.4, 4.5
- DESIGN_CHECKED: design.md:427-441（i18n 文案键）、ui-design.md:24-37（SC-1 入口）、ui-design.md:39-54（SC-2 核对要点，含 :49-50 处理中提示与失败行标记）、requirements.md:50-55（4.3/4.4/4.5）、design.md:374-380（弹窗文案落点：标题/引导/空态/创建中/失败摘要）
- RED_PHASE_OUTPUT: 先写测试后写实现。`vitest run tests/client/i18n/quick-add-locales.spec.ts --maxWorkers=1` → RC=1，`Test Files 1 failed (1)` / `Tests 5 failed (5)`（键缺失导致 `KEY.quickAdd` 为 undefined，`:matchAll` / `:replace` 直接抛 TypeError）；实现后同命令 → RC=0 / `Tests 5 passed (5)`。评审裁决补键阶段先补断言 → RC=1（`Tests 4 failed | 2 passed (6)`），补键后 RC=0（`Tests 6 passed (6)`）。全文见 task-back/impl-2.2.log（RED / GREEN / 最终验证三段）。
- TESTS_RUN: `pnpm -C packages/dsh-cost-panel test` → RC=0（`Test Files 88 passed (88)` / `Tests 2066 passed (2066)`）；`pnpm -C packages/dsh-cost-panel typecheck` → RC=0；`pnpm exec oxfmt --check packages/dsh-cost-panel/src/client/i18n/index.ts packages/dsh-cost-panel/tests/client/i18n/quick-add-locales.spec.ts` → RC=0（首轮 RC=1，格式化后复跑通过，最终验证段在格式化之后重跑）；`pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings <2 个改动文件>` → RC=0（无输出 = 0 warnings / 0 errors）。
- CONCERNS: ① design.md:436 未点名键名与占位符名：键名取 `quickAdd*` 前缀（与既有 `route*` / `limitMode*` 分组同形），占位符取 `{added}` / `{failed}` / `{channels}` 语义名，插值沿用既有 `{name}` 语法与共享 `fmt`（`fill` 的唯一实现）。② 入口键 `quickAdd` 与弹窗标题键 `quickAddTitle` 取值同为「快速添加」，分键沿用既有 `instanceAdd` / `instanceAddTitle` 形态。③ ui-design SC-2 要点 3 / 4 的处理中提示与失败行标记已按评审裁决在本任务补键（`quickAddCreatingNotice` / `quickAddFailedTag`）；2.4 边界不含 i18n，故落在此处。④ 新键目前无 `src/client` 消费点（2.3/2.4 才接线）；`copy-audit` 的分母扫源码而非字典，故新增键不影响其 95 条读数，本包全量仍全绿。⑤ `locale/zh.json` / `locale/en.json` 未改，"不把界面文案放进 locale meta" 由既有 `tests/locale-meta.spec.ts:39-43`（精确等值断言）继续锁定。
- BLOCKER: 无
```
