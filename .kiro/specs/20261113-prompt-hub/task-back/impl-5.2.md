---
STATUS: READY_FOR_REVIEW
TASK: 5.2
RC: 0
EVIDENCE: .kiro/specs/20261113-prompt-hub/task-back/impl-5.2.log
---

# 5.2 (P) i18n 字典与键类型 — 回执（第 2 轮，含评审整改）

## 变更摘要

- `packages/dsh-prompt-hub/src/client/i18n/index.ts`：`NS`（= profile 条目 id）、`KEY` 常量对象、
  `PromptHubKey`（`KEY` 的取值联合）、`zh` / `en` 双侧 `satisfies Record<PromptHubKey, string>`，
  外加 `ERROR_KEY_BY_CODE`（错误码 → 文案键，编译期咬合）。
- 键值按分区加前缀，分区固定 7 段：`panel.` / `form.` / `clip.` / `polish.` / `settings.` / `error.` / `empty.`。
- 整改①：新增 `panel.launcherLabel`（zh「提示词」/ en「Prompts」），注释写明消费方是
  `panels/prompt-hub-launcher.tsx` 的槽位 `name`；**未**复用 `panel.title`，故无需改 7.1 票面。
- 整改②：**删除** `formTitleFallback`——需求 4.6 的兜底是「正文首行前 40 字符」（由正文派生、不入库），
  不再保留与需求相反的「（无标题）」键。
- 整改③（可选已做）：`ERROR_KEY_BY_CODE satisfies Readonly<Record<PromptHubErrorCode, PromptHubKey>>`，
  协议侧错误码增删改名或映射到不存在的键，`tsc` 立刻报错；另加 3 条运行期咬合用例。
- 测试 `tests/client/i18n/locales.spec.ts`：双向差集、`KEY` 取值覆盖、分区、真翻译、占位符、非空、
  错误码咬合；真翻译/占位符/非空三组先断言键存在再取值，缺键报 `AssertionError` 而非 `TypeError`。
- `src/client/index.ts` 改为从 i18n 模块 import 字典（英文注释）；`contracts/css-modules.d.ts` 中文注释改英文
  （越界理由已获认可）。未改三份 spec 文档，无提交。

## 证据明细

### 整改对照（评审第 1 轮两条 Important）

| 裁决 | 处置 | 落点 |
|---|---|---|
| 缺「提示词」启动按钮键 | 新增 `panel.launcherLabel`（zh「提示词」/ en「Prompts」），注释标注消费方为启动按钮槽位 `name` | `KEY` 面板段首、`zh` / `en` 面板段首 |
| `formTitleFallback` 语义与需求 4.6 相反 | 删除该键（4.6 的兜底由正文首行前 40 字符派生）；`KEY` / `zh` / `en` 三处同时移除 | 无残留（`rg formTitleFallback` 零命中） |
| `error.*` 与错误码无咬合（可选） | 已做：`ERROR_KEY_BY_CODE` + `satisfies` 编译期咬合；运行期另比码表键集 | i18n 模块 + `locales.spec.ts` 错误码咬合组 |

### RED（断言失败，非文件缺失）

`task-back/impl-5.2-red.log`（首轮在 en 段故意缺 2 键时先跑）：

```
RC=1
 FAIL > zh 与 en 键集双向相等（两侧差集为空）
AssertionError: en 缺这些键：clip.truncated, settings.modelUnset: expected [ 'clip.truncated', …(1) ] to deeply equal []
 FAIL > KEY 的每个取值在 en 里都有键
AssertionError: en 缺 KEY 取值的键：clip.truncated, settings.modelUnset
 Failed Tests 8
```

### 变异自检（`task-back/impl-5.2-mutant.log`，本轮新跑）

```
MUTATED_1: removed en[panel.launcherLabel]
$ pnpm -C packages/dsh-prompt-hub exec vitest run tests/client/i18n/locales.spec.ts --maxWorkers=1
AssertionError: en 缺这些键：panel.launcherLabel
MUTANT1_RC=1
RESTORED_1_OK
MUTATED_2: removed timeout from ERROR_KEY_BY_CODE
$ pnpm exec tsc -b packages/dsh-prompt-hub
error TS1360: … does not satisfy the expected type 'Readonly<Record<PromptHubErrorCode, PromptHubKey>>'.
  Property 'timeout' is missing …
MUTANT2_TSC_RC=1
RESTORED_2_OK
RESTORED_TSC_RC=0
RESTORED_VITEST_RC=0        ← 276 passed
```

### 分区与键数清单（共 65 键）

| 分区 | 键数 | 内容 |
|---|---|---|
| `panel.` | 14 | 启动按钮槽位名（`launcherLabel`）、面板标题/可读名称、搜索占位、关闭、加载骨架、标签区标题、「清除筛选」、「插入」、「覆盖」及确认、编辑、删除、新建、插入回落提示 |
| `form.` | 13 | 标题/正文/标签标签、保存/取消、删除确认（含不可恢复）、标题/正文必填、标签上限与单标签长度、来源角色两项、采集时间（标题兜底键已按需求 4.6 移除） |
| `clip.` | 4 | 「存为提示词」、「已存为提示词」、「请先选中文字」、截断提示 |
| `polish.` | 9 | 「润色」、「润色中…」、「替换草稿」、「复制结果」、「放弃」、「已复制」、「取消」、「重试」、结果面板可读名称 |
| `settings.` | 8 | 卡标题/描述、模型行、「提示词」按钮行、「润色」按钮行、provider 标签、model 标签、未选择兜底 |
| `error.` | 13 | 与 `PromptHubErrorCode` 13 支一一对应（`ERROR_KEY_BY_CODE` 咬合） |
| `empty.` | 4 | 零条目引导态、零命中空态、文件缺失引导态、文件损坏只读提示（`{path}`） |

### 票面验证（`task-back/impl-5.2.log`，晚于末次源改动）

- `pnpm -C packages/dsh-prompt-hub test` → `RC=0`，11 个文件 / 452 用例全通过（本票 276 例）。
- `pnpm exec oxfmt --check packages scripts` → `RC=0`。
- `pnpm exec tsc -b packages/dsh-prompt-hub` → `RC=0`（`satisfies` 收口：缺键/多键/悬空映射编译期报错）。
- `node_modules/.bin/oxlint --config .oxlintrc.json packages/dsh-prompt-hub` → `RC=0`。
- `rg -n "[\u4e00-\u9fa5]" packages/dsh-prompt-hub/src/client --glob "!**/i18n/**"` → **零命中**；
  退出码 `RC=1` 是 rg 无匹配时的正常退出码，非失败。中文文案只存在于 `src/client/i18n/**`。
