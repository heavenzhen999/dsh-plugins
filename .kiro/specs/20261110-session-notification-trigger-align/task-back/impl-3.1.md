---
STATUS: READY_FOR_REVIEW
TASK: 3.1
RC: 0
EVIDENCE: /tmp/t31-red-typecheck.log /tmp/t31-red-test.log /tmp/t31-green-typecheck.log /tmp/t31-green-test.log /tmp/t31-named.log
---

# impl-3.1 · 事件值域、配置面、设置卡、文案与用例收为三类

## 变更摘要

**值域与配置面（`eventKinds` / `CONFIG_DEFAULTS` / 值面类型 / 进程侧 schema）**

- `src/shared/sound.ts`：`eventKinds` 由四值收为 `['completed', 'question', 'approval']`，`EventKind` 随之收为三类。
- `src/shared/config.ts`：`Config` / `ConfigValues` / `HostConfig` 与默认值真源 `CONFIG_DEFAULTS` 一律删 `failed` 行（三行，每行仍只含 `{ enabled: boolean }`）；注释「四行 → 三行」。
- `src/behaviors/config.ts`：schema 去 `failed: eventRow.default(…)`、`defaultConfig` 去 `failed` 行，`.default(…)` 由四个变三个（仍逐个指向 `CONFIG_DEFAULTS`）；注释同步。
- 未恢复 `sound` / `SoundChoice`；存量 `settings.yaml` 的 `failed` 行与 `sound` 键继续按未声明键透传（不校验、不投影、不回写）。

**设置卡与文案真源**

- `src/client/components/settings/notifications-section.tsx`：`EVENT_KINDS` 与 `KIND_KEY` 收为三项；每行控件集合维持既有形态（开关 + 试听 + 上传），行内状态仍取 `[kind, 'enabled']` 两段深路径；模块头注与卡体注释「四类/四行 → 三类/三行」。
- `src/client/i18n/index.ts`：删 `KEY.failed` 与 zh / en 两份字典的失败文案；`satisfies Record<NotificationsKey, string>` 编译期锁两侧仍在（tsc RC=0 即证明键集合闭合）；卡描述改为「完成 / 提问 / 授权」（zh / en 同步）。
- `src/client/components/settings/notifications-section.module.css`：C-BTN 契约注随三行同步为「5 个按钮（3 个「试听」+「上传」+「还原」）」（仅注释，无样式改动）。

**播放素材 / 语音缓存 / 装配层（无行为变化）**

- `src/client/behaviors/custom-audio.ts`：模块头注的 kind 清单收为 `completed | question | approval`。
- `src/client/behaviors/voice-cache.ts`：缓存上限注释 `≤ 8（4 kind × 2 lang）` → `≤ 6（3 kind × 2 lang）`。
- `src/client/index.ts`：`configOf` 投影面去 `failed: row('failed')`；fail-open 注释改为「completed 不受影响」。引擎判定、路由白名单、版本号、README 均未触碰。

**用例同步改写**

- `tests/behaviors/config.spec.ts`：`ParsedFace` 去 `failed`；`hostKeys` / 配置面键集 / 默认值键集收为 `volume + 三行`；`eventKinds` 断言改 3 项；**新增 C5「带 failed 行的存量配置解析不报错，且该行不进 schema 面（被忽略）」**（不抛错 + `Config.dict.failed` 缺席 + 值面/默认值不含 `failed` + 三行默认照旧补齐）。
- `tests/client/components/settings/settings.spec.tsx`：`EVENT_KINDS` / `KIND_LABELS` 收为三类；默认渲染改为「三行事件 + 3 个 Switch + 3 个上传槽 + 音量控件」，并显式断言 `queryByText('失败')` 为 null、`getAllByRole('group')` 为 3（卡内只渲染三个事件行）；`data-last` 行数 5 → 4；折叠态 Switch 数 4 → 3；原用 `failed` 行做的上传报错 / 试听用例改用受支持的 `approval` 行。
- `tests/client/behaviors/custom-audio.spec.ts`：kind 隔离、校验拒绝、存量记录、覆盖语义等用例的 `failed` 键改用受支持类别（`approval`），语义不变。
- `tests/client/behaviors/sounds.spec.ts`：删除与 `approval` 重复的「failed 事件」单源用例；其余 `playKindSound` / `previewKindSound` 的 `failed` 改用 `approval`，URL 断言改为 `kind=approval&lang=en`。
- `tests/client/client-inject.spec.ts`：G6（locale URL 用例）改由 `play('approval')` 驱动，断言 `kind=approval&lang=en`；G8 播放参数断言保持「只含类别与音量」（`cfg` 恰为 `{ volume: 40 }`，键集 `['volume']`）。G9 的存量 `failed` 行保留为「存量未声明行不迁移不写」的旁证。
- `tests/stubs/ui-primitives.ts`：注释「设置卡四行事件」→ 三行。
- 说明：任务卡提到的「engine.spec.ts 的 G6」实际位于 `tests/client/client-inject.spec.ts`（2.2 已重写 engine.spec.ts，其中无 `failed` / locale URL 用例），故改写落在 client-inject。

## 证据明细

**RED（先改测试）**

- `pnpm -C packages/dsh-session-notification typecheck` → `RC=2`
  - `tests/behaviors/config.spec.ts(91,16): TS7053 … Property 'failed' does not exist on type 'ParsedFace'`（另 91/93/124/181 同源）
  - `tests/client/components/settings/settings.spec.tsx(219,7): TS2741: Property 'failed' is missing in type '{ completed; question; approval }' but required in type 'Record<"completed" | "failed" | "question" | "approval", string>'`
- `pnpm -C packages/dsh-session-notification test` → `RC=1`，`Tests 7 failed | 183 passed (190)`，失败关键行：
  - `expected [ 'volume', 'completed', …(3) ] to deeply equal [ 'volume', 'completed', …(2) ]`（配置面仍四行）
  - `expected [ 'completed', 'failed', …(2) ] to deeply equal [ 'completed', 'question', 'approval' ]`（eventKinds 仍四值）
  - `expected [Function schema] to be undefined`（C5：`Config.dict.failed` 仍在）
  - `expected <span class="_title_…"></span> to be null`（卡内仍渲染「失败」行）
  - `expected 5 to be 4`（`data-last` 行数）/ `expected [ … ] to have a length of 3 but got 4`（Switch 数）

**GREEN（再收实现）**

- `pnpm -C packages/dsh-session-notification typecheck` → `RC=0`（`tsc --noEmit`，两侧 `satisfies` 键锁闭合）
- `pnpm -C packages/dsh-session-notification test` → `RC=0`，`Test Files 13 passed (13)` / `Tests 190 passed (190)`
- 命名证据（`/tmp/t31-named.log`，verbose 复跑 config + settings 两文件，42 passed）：
  - `✓ tests/behaviors/config.spec.ts > … > C3 叶子导出 > eventKinds has exactly 3 entries`
  - `✓ tests/behaviors/config.spec.ts > … > C5 存量失败行（需求 4.3：忽略且不报错） > 带 failed 行的存量配置解析不报错，且该行不进 schema 面（被忽略）`
  - `✓ tests/client/components/settings/settings.spec.tsx > … > 默认渲染 — 卡头标题/描述 + 三行事件 + 音量 + 3 官方 Switch + 三个上传槽；无任何写`

**残留检查**

- `grep -rn failed src/` → 仅剩 3 处无关命中：`voice-cache.ts` 的 `voice request failed` 错误消息、`client/index.ts` 的 subscriber 注释、i18n 的 `uploadError: 'Upload failed: {msg}'`。
- `grep -rn '四类|四行|4 kind' src/ tests/` → 仅 `tests/routes/voice.spec.ts:130` 的「白名单若放宽到四类」反证注释（任务 2.x 已落的白名单用例，本次不改）。

**范围与约束**

- 未改引擎判定（`engine.ts` 未触碰）、未改路由白名单（`src/routes/**` 未触碰）、未改版本号 / README / `docs/limits`（属 5.x）。
- `git status` 仅 15 个文件（9 实现 + 6 测试），未提交。
