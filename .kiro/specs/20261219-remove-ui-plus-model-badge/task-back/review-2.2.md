---
STATUS: APPROVED
TASK: "2.2"
RC: 0
EVIDENCE: task-back/impl-2.2.log, task-back/red-2.2.log
---

## 变更摘要

- 独立复跑任务级验证命令：`pnpm -C packages/dsh-ui-plus exec vitest run tests/client/settings tests/client/i18n --maxWorkers=1` → RC=0，5 文件 / 53 用例全过，与回执一致。
- 真 diff 为纯删减：`ui-plus-fields.ts` 删 `MODEL_BADGE_OPTIONS` 与 `modelBadge` 行，`UIPLUS_FIELDS` 剩 `enabled` 一项；设置卡以 `BooleanRowSpec`（`Extract<ConfigFieldSpec,{kind:'boolean'}>`）收单行，`draftSpecOf` 假态说明、复位按钮、`setUiPlusStylesEnabled` effect 均保留，`actions.edit` 只交布尔；`i18n/index.ts` 删 5 个 `modelBadge*` 与 `badgeCopyDone/badgeCopyFailed` 的键与 zh/en 文案，键集余 7 项。
- 测试先行可核：5 个测试文件 mtime 19:55:46–19:56:37，RED 日志 19:56:47（13 failed / 40 passed，失败文案即新断言），src 三件 19:57:12 才落盘，GREEN 19:57:25。
- zh/en 键集一致（`locales.spec.ts` 断言 `KEY` 值集 = zh 键集 = en 键集，且值非键名/非空），已删 7 键在三处均零命中；zh 文案无「模型徽章」、en 无 `/model badge/i`。
- 静态面：改动 8 文件 oxlint 0 warning / 0 error；包级 typecheck 的 19 条错误全在 `src/client/index.ts`、`src/client/badge/contracts.ts`、`tests/smoke.spec.ts`（2.3 承接），2.2 边界内文件零错误。
- 边界：`git status` 仅 8 个票面文件被修改，另有本任务 `task-back/impl-2.2.md` 与 task 1 的 `baseline.sha` 两个未跟踪件；未触碰 `src/client/index.ts`、`src/client/badge/`、`tests/smoke.spec.ts`。
- 已知中间态如派发所述未计入：`register.ts:29` 注释仍写「两字段卡」（2.3 顺带处理）；`badge/model-badge.tsx:191` 仍以裸串取已删的两个 `badgeCopy*` 键，该文件由 2.3 整目录删除，`tests/client/badge` 现仍 75/75 全过，无隐藏回归。

## 证据明细

- GREEN：`/tmp/review-2.2-green.log`（评审侧自跑，非实现者日志）5 passed / 53 passed，RC=0。
- RED：`red-2.2.log` 第 9–58 行为失败项标题，第 69–93 行为 `KEY 仍含 settings.modelBadge.label` 等断言原文；13 条失败覆盖字段表项数、卡面行数/无 select、键集不含已删键、源码面不含 `modelBadge|MODEL_BADGE` 四类。
- 类型检查：`pnpm -C packages/dsh-ui-plus typecheck` RC=2，19 条错误按文件分布 1/3/15，全在 2.3 的删除面上。
- lint：`pnpm exec oxlint <8 个改动文件>` RC=0，Found 0 warnings and 0 errors。
- 残留检索（`packages/dsh-ui-plus/src`、`tests`，`modelbadge|badgecopy`）：改动文件里仅剩负向断言（card spec:193 的 `'settings.modelBadge'` 禁词表、fields spec:75 的正则守卫）；其余命中集中在 2.3 待删文件与 2.1 的残留键用例。
- 需求对照：2.1 → 卡面 rows=1 且标签逐字 `启用侧栏样式修正`、无 select；2.2 → 中英字典无徽章文案/未翻译键；2.3 → 样式同步 describe 与保存载荷双向用例保留；2.4 → 默认值 = `CONFIG_DEFAULTS.enabled`、复位按钮常驻、缺键回落；2.5 → 行数 = 字段表项数、无空白行；3.1 → 字段表与配置面均无 `modelBadge` 项。
