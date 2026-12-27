---
VERDICT: APPROVED
TASK: 1.2
RC: 1
EVIDENCE: task-back/review-1.2.md
---

## 变更摘要

1.2 的交付全部成立：值面/schema/默认值真源三处同步收敛为 `showMenuItems` / `showWorkspaceMenu` / `showWorkspaceEditorRows` 三键、默认值全 `true`、schema 每键 `.default(CONFIG_DEFAULTS.x).volatile()` 咬合，旧两键在三处真移除，旧键残留 fail-open 有实证。包级 `RC=1`（24 项）与 typecheck `RC=2`（31 条）全部落在 3 / 6.1 / 10.1 / 10.2 的边界内，属预期中间态；但 `tests/smoke.spec.ts` 与 `tests/behaviors/index.spec.ts` 两个红点未被任何任务文本**点名**，只靠 10.1/10.2 的收口式可观察完成兜底（Important，改 tasks.md 列举即可，不动 1.2 代码）。

## 证据明细

### 机械检查（本次实测，工作区 f06f71b + 3 文件未提交改动）

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 包内测试 | `pnpm -C packages/dsh-open-in-editor test` | RC=1；`Test Files 2 failed/27 passed`，`Tests 24 failed/478 passed`；目标文件 `✓ tests/behaviors/config.spec.ts (8 tests)` |
| typecheck | `pnpm -C packages/dsh-open-in-editor typecheck` | RC=2；31 条（10 settings-card.tsx / 2 index.ts / 1 behaviors/index.spec.ts / 18 settings-card.spec.tsx） |
| 占位标记 | `grep -E 'TBD\|TODO\|FIXME\|HACK\|XXX'` 三改动文件 | 零命中 |
| 硬编码密钥 | 三改动文件 | 零命中 |
| 静态检查 | `oxlint --deny-warnings` + `oxfmt --check` 三改动文件 | 均 RC=0 |
| 边界 | `git status --porcelain -uall` | 仅 `src/shared/config.ts` / `src/behaviors/config.ts` / `tests/behaviors/config.spec.ts`（+ 未跟踪回执），WITHIN `ConfigSchema, ConfigValues` |
| RED 证据 | `/tmp/t12-red.log`（22:54） | 存在；7 项 config.spec 失败，与验收面同源（schema 未变时既有四键） |

### 逐条核实（不采信实现者结论）

- 键名逐字：`Config` 接口、`CONFIG_DEFAULTS`、schema dict 顺序（`showMenuItems` → `showWorkspaceMenu` → `showWorkspaceEditorRows`）、测试 `KEYS` 四者一致，与 tasks.md 第 14 行的三个中文名一一对应。
- 默认值全 `true`：schema `meta.default` 三键实测均为 `true`（测试「三键 schema default 全为 true」），`CONFIG_DEFAULTS` 恰三键全 `true`（新增断言 `toEqual` 全等，非子集）。
- schema 咬合：三键均为 `z.boolean().default(CONFIG_DEFAULTS.x).volatile()`，无遗漏 volatile（`meta.volatile===true` 逐键断言）。
- 三处真移除：值面 `Config`/`ConfigValues`、schema、`CONFIG_DEFAULTS` 均已无旧两键；`CustomCommandEntry` 的 import 同文件内删净；`grep '四键'` 在改动文件零残留（注释同批改口径）。
- fail-open 是真跑过：`parse(legacy)` 以 `customCommands:[{...args}]` + `workspaceMenuItems:['app:vscode','cmd:build']` 为真实输入，断言 `not.toThrow()`；`legacyPlus` 再证 `showWorkspaceMenu:false` 生效而其余两键仍 `true`，即「不报错 + 不阻断其余键」。解析入口就是 loader 走的同一个 `Config(value)`，非替身。
- 越界引用实现者列了 `tests/routes/index.spec.ts:77`，但实测该文件 `✓ (7 tests)` 且 typecheck 无此文件错误 —— 该条为报告误列（FYI）。

### 关键判断：包级红灯是否全部有承接方

- 23 项 `settings-card.spec.tsx` 渲染失败 ← 6.1（可观察完成点名该文件）+ 10.1「迁移受影响的既有断言：…设置卡…」。承接明确。
- 10 条 `settings-card.tsx` + 2 条 `src/index.ts:87` ← 6.1（`_Boundary: SettingsCard_`）与 3（「包入口的注册调用」「移除自定义命令运行时」）。承接明确。
- 18 条 `settings-card.spec.tsx` 字面量 ← 6.1 + 10.1。承接明确。
- **1 项 `tests/smoke.spec.ts > apply is callable and validates config shape`（四键 schema 契约断言）**：tasks.md 全文 `smoke` 零命中；10.1 的列举（路由表、设置卡、菜单、工作区行、文案键集、服务面）不含它，只能被 10.1 可观察完成「包内测试全绿」兜住。
- **1 条 `tests/behaviors/index.spec.ts:77`（`makeConfig` 构造旧两键）**：同样零点名，只被 10.2「退出码为 0」兜住。
- 结论：**不存在技术上无人承接的红点**（10.1/10.2 是任务图收口节点，其完成判据本就要求全绿/RC=0，否则 10.1→10.2→11.1 自阻塞），但两项「收口兜底」的承接弱于其余任务的点名称谓，存在清单外红点被漏看的风险 → Important（补 tasks.md 列举，非改 1.2 代码）。

### 发现

1. **Important**（spec 侧，非 1.2 缺陷）：tasks.md 10.1 的「迁移受影响的既有断言」清单与 10.2 的可观察完成，均未点名 `packages/dsh-open-in-editor/tests/smoke.spec.ts:52-53` 与 `tests/behaviors/index.spec.ts:77` 的旧键契约断言。建议在 10.1 该条追加这两处，使承接从「兜底」变为「点名」。
2. **FYI**：实现者回执把 `tests/routes/index.spec.ts:77` 列入未改的越界引用，实测该文件绿、typecheck 无错误，属误列；实际未点名红点是上述两个文件。
3. **FYI**：`src/shared/protocol.ts:19` 的 `CustomCommandEntry` 在 1.2 后仍有 4 处引用（`behaviors/core/command.ts:11,49,81`、`commands/shared/open-input.ts:9,15`、`commands/shared/command-face.ts:9,19`、`src/index.ts:27`），均属 3「删除自定义命令运行时与命令族」的边界，非本任务遗漏；design.md:158 要求 protocol.ts 删除该线类型，tasks.md 未点名，可在 3 或 10.2 顺手清理（无运行时影响）。
4. **Suggestion**：`config.spec.ts` 的 `onlyLegacy` 分支（`parse(legacy)` 再断言三键全 `true`）与 `legacyPlus` 前两项重复，唯一新增信息是「无任一开关键时也全 true」，与上文「缺省输入」用例重叠，可合并。
