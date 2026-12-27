---
STATUS: READY_FOR_REVIEW
TASK: 2.4
RC: 0
EVIDENCE: task-back/impl-2.4.log
---

## 变更摘要
- `dsh-figma-mcp/src/client/index.ts:9` → 装配面改指 `dsh-ui-plus/src/client/index.ts`（registerPluginLocale + `settings/register.ts` 子槽卡 + 本地结构面同形）。
- `dsh-figma-mcp/tests/behaviors/config.spec.ts:9` → 断言纪律改指 `dsh-git-worktree/tests/behaviors/config.spec.ts`（schema 形状 + volatile + 默认值真源同形）。
- `dsh-figma-mcp/src/client/i18n/index.ts:129` → 删该包名，留「与 ui-plus 同款」（控制器已二次裁定不在本 spec 面内，未动）。
- `dsh-session-notification/tests/client/components/settings/settings.spec.tsx:84` → 「ui-plus / 该包」删该包名。
- `dsh-open-in-editor/src/client/index.ts:61` → 「figma-mcp / git-worktree / whale」删该包名。
- `dsh-open-design-mcp/src/client/i18n/index.ts:12-16` → 重写键值形态枚举为本机实测真值（全点分 3 包：figma-mcp 18 / open-in-editor 60 / prompt-hub 47；其余 5 包逐包给出点分与裸驼峰分布），删 `dsh-think-zh-expand`。
- **第 2 轮整改（本轮）**：只在该段首句加口径限定词「仓内 8 个插件包中」（`:12`），`dsh-plugin-shared` 不进列表；`:14-16` 的枚举与数字未动、未重排。
- 两处重定向目标 `test -f` 通过且文件内该包名零命中；`HITS_RAW=0`、`REPO_RC=0`、`PKG_RC=0`（20 文件 / 224 测试）。

## 实测读法（可复算）
逐包解析 `packages/<pkg>/src/client/i18n/index.ts` 的 `export const KEY = {…}` 块，取其字面量键字符串（`[KEY.x]` 字典的键集即该组值），按是否含 `.` 分「点分 / 裸驼峰」；每包键值均无重复（清单长度 = 去重长度），故计数即键数。读数：

| 包 | 键数 | 点分 | 裸驼峰 | 备注 |
| --- | --- | --- | --- | --- |
| `dsh-figma-mcp` | 18 | 18 | 0 | 全点分（18 个 `settings.*`） |
| `dsh-open-in-editor` | 60 | 60 | 0 | 全点分（8 个 `settings.*` + 10 个 `error.*` + 其余点分） |
| `dsh-prompt-hub` | 47 | 47 | 0 | 全点分（3 个 `settings.*` + 8 个 `error.*` + 其余点分） |
| `dsh-git-worktree` | 128 | 20 | 108 | 10 个 `settings.*` + 10 个 `error.*`，其余裸驼峰 |
| `dsh-cost-panel` | 102 | 2 | 100 | 仅 `settings.title` / `settings.description` |
| `dsh-session-notification` | 20 | 2 | 18 | 仅 `settings.title` / `settings.description` |
| `dsh-ui-plus` | 10 | 8 | 2 | 裸驼峰为 `badgeCopyDone` / `badgeCopyFailed` |
| `dsh-open-design-mcp`（本包） | 64 | 2 | 62 | 仅 `settings.title` / `settings.status.idle` |

注：`dsh-plugin-shared` 的 `SHELL_KEY` 5 键亦全点分，但该包是共享库（`check:repo` 口径「插件包 8 + 共享库 1」），按方案 a 只把句子限定在「8 个插件包」域内，不扩列表。

## Status Report
- STATUS: READY_FOR_REVIEW
- TASK: 2.4
- TASK_BRIEF: 六处跨包注释的指向重定向或删名；所指文件存在；全仓储 `whale` 命中归零且 `pnpm check:repo` 通过。
- FILES_CHANGED: packages/dsh-figma-mcp/src/client/index.ts, packages/dsh-figma-mcp/tests/behaviors/config.spec.ts, packages/dsh-figma-mcp/src/client/i18n/index.ts, packages/dsh-session-notification/tests/client/components/settings/settings.spec.tsx, packages/dsh-open-in-editor/src/client/index.ts, packages/dsh-open-design-mcp/src/client/i18n/index.ts
- REQUIREMENTS_CHECKED: 3.2
- DESIGN_CHECKED: design.md Modified Files（第 5–10 行）、Requirements Traceability 3.2 行、Components > 删除与文本面（C4）
- RED_PHASE_OUTPUT: N/A — 纯注释文本改动，无可先行失败的测试；改动前该段落含 1 个不存在包（`dsh-think-zh-expand`）与 4 处错误计数，第 2 轮前句子缺口径限定词（「仓内」使 `dsh-plugin-shared` 5 个全点分键落在句域内却不被枚举）。
- TESTS_RUN: `grep -rn 'whale' packages/*/src packages/*/tests --include=*.ts --include=*.tsx | wc -l` → 0（无 `grep -v` 过滤）；`pnpm check:repo` → REPO_RC=0（23 段 / 9 包）；`pnpm -C packages/dsh-open-design-mcp test -- --maxWorkers=1` → PKG_RC=0（20 文件 / 224 测试）。原始输出见 `task-back/impl-2.4.log`。
- CONCERNS: ① 本轮限定词为「仓内 8 个插件包中」，与 `packages/dsh-*` 插件包总数一致，「实为 3 个」+「其余 5 包」= 8 自洽，3 个均实测全点分。② `dsh-plugin-shared` 按方案 a 未进列表、未改「3 个」；同段 `:14-16` 数字（20=10+10、102、20、`dsh-ui-plus` 8+2）与枚举顺序均未动。③ 同段后续 52/51/8 键沿革句未动（历史计数不重算，C7 口径），与 64 键总量的差额来自该段未列举的早期键，属原文沿革。
- BLOCKER: 无
- BLOCKER_REMEDIATION: N/A
- MISSING: N/A
- EVIDENCE: `task-back/impl-2.4.log`（HITS_RAW=0 / REPO_RC=0 / PKG_RC=0）；重定向目标 `packages/dsh-ui-plus/src/client/index.ts`、`packages/dsh-git-worktree/tests/behaviors/config.spec.ts` 均 `test -f` 通过且 `grep -c whale`=0；被点名 8 个包目录均 `test -d` 通过。
