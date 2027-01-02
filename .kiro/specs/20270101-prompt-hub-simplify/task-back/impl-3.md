---
STATUS: DONE
TASK: 3
RC: 0
EVIDENCE: task-back/impl-3.log
---

## 变更摘要

- 配置面收口为两布尔：`Config` schema、`CONFIG_DEFAULTS`、`ConfigValues`/`Config` 均只剩 `promptButtonEnabled`、`clipButtonEnabled`；删除 `src/shared/clip-anchor.ts`、`src/shared/types/clip-anchor.ts` 及 `types/index.ts` 的 `ClipAnchorDirection` 出口。
- 设置面：`FIELDS` 两项布尔（删 `CLIP_ANCHOR_FIELD`/`ANCHOR_LABEL_KEYS`/`CLIP_ANCHOR_OPTIONS`），`readPromptHubConfig` 只读两布尔、旧键一律忽略；删 6 个 `settings.clipAnchor*` 字典键（zh/en），`settingsDescription` 与 `settingsClipButtonHint` 改为两项／网页端为宿主引用选区胶囊内的动作；`settings/register.ts` 的 JSDoc 由「三项字段」改「两项字段」（仅注释一处）。
- 单测：`config.spec.ts`（两键、旧键不是 schema 字段且解析不报错、删除文件不存在）、`fields.spec.ts`、`switches.spec.ts`（旧键忽略、保存后重读即时生效）、`settings-card.spec.tsx`（两行/两枚「恢复默认」/无下拉/无「已覆盖」/宿主推回新值实时反映）、`locales.spec.ts`（无 `clipAnchor` 残留键、两条说明口径）、`register-render.spec.ts`（两项字段齐出）。
- 本任务定向验收：同一命令 RED 39 failed → GREEN 292 passed（RC=0）。
- `typecheck` RC=2：8 条错误全属后续任务文件（`clip-action.ts` 3、`clip-action-capture.ts` 1、`client/index.ts` 1、`tests/index.spec.ts` 2、`tests/client/components/panels/clip-action.spec.ts` 1），配置/设置/字典零残留。
- 全量 `test` RC=1：3 条失败全属后续任务文件（`tests/index.spec.ts` 1 条方向热更新夹具＝5.3；`clip-action.spec.ts` 2 条浮标落点＝5.1 删除）。本任务相关文件全绿。
- 第 1 轮评审整改：唯一阻塞项（`settings/register.ts:14` JSDoc「三项」）已改为「两项字段」，未改实现逻辑；定向 vitest 仍 292 passed（RC=0）、改动文件 oxlint RC=0。
- 未触碰：`tests/index.spec.ts` 夹具（归 5.3）、`tasks.md`、共享包、文档面（归任务 7）、后续任务文件（`clip-action*.ts`、`client/index.ts`）；未创建提交。

## 证据明细

- RED：`pnpm exec vitest run tests/host/behaviors/config.spec.ts tests/client/components/settings tests/client/i18n/locales.spec.ts --maxWorkers=1` → `Test Files 6 failed (6)` / `Tests 39 failed | 277 passed (316)`，RC=1（impl-3.log 第 1 段）。
- GREEN：同命令 → `Test Files 6 passed (6)` / `Tests 292 passed (292)`，RC=0（impl-3.log 第 2 段；中间一次跑出 1 条失败，原因是测试替身的 `state.field` 未随宿主推回的新值同步草稿，修替身后全绿，未改实现）。
- 配置 schema 旧键不报错：`src/host/behaviors/config.ts` 的 `configForm` 只有两个 `z.boolean()`；schemastery 非 strict 把注入的 `clipAnchorDirection` 原样保留成普通值（无 `.get`），`tests/host/behaviors/config.spec.ts`「旧 clipAnchorDirection 键不是 schema 字段」「注入值残留旧键 %j 时被忽略且不报错」逐值断言。
- 读取面忽略旧键：`src/client/components/settings/switches.ts` 只取两键，`tests/.../switches.spec.ts` 对 `up/down/left/right/diagonal/''/42/null/undefined` 九种残留值断言结果恒等于两键对象；「保存后再次读取立即反映新值」用可变 snapshot 证明读取面无缓存。
- 设置卡两行：`tests/.../settings-card.spec.tsx` 断言 `[data-settings-field-row]` 2、`[role=switch]` 2、`[data-settings-select]` null、`[data-settings-reset]` 2 且文案为字典「恢复默认」、文本不含「已覆盖/保存/已更新」；`register-render.spec.ts` 在宿主表单内同样断言两行、无下拉。
- 字典键集：`tests/client/i18n/locales.spec.ts` 对 `KEY` 取值 + zh/en 键集做 `/clipanchor/i` 反向过滤为 `[]`，并断言 `settingsDescription` 不含「锚点」/`anchor`、`settingsClipButtonHint` 含「引用」「胶囊」（en: `quote`/`pill`）。
- 删除面：`git status` 显示 `src/shared/clip-anchor.ts`、`src/shared/types/clip-anchor.ts` 为删除；源码剩余 `clipAnchorDirection` 仅 3 处且在后续任务文件（`clip-action.ts:191,268`、`client/index.ts:280`）；`clip-anchor` 模块路径仅在本任务 config.spec.ts 的「文件已删除」负向断言里作路径字面量出现。
- 命令原始输出：`task-back/impl-3.log`（RED / GREEN / oxlint / typecheck / 全量 test 五段完整输出）。
- oxlint：`pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings <16 个改动文件>` → RC=0、无任何告警行（含 `settings/register.ts`）。
