---
STATUS: READY_FOR_REVIEW
TASK: 2.2
RC: 0
EVIDENCE: task-back/impl-T02.2.log
---

## 变更摘要

1. `src/client/components/settings/worktree-settings-card.tsx`：换 render prop 面（`{ value, commit, statusOf, disabled }`），删假 scope 工厂整函数与其**唯一**调用点、删 `readDraft`（伪造 `{ status: 'ready', value: draft }` 快照）、删 `buildOps`、删 `titleKey` / `descriptionKey`；值改 `switchesOf(value)`，每行接 `status` / `statusText`（私有 4 行 `rowStatusTextOf`），行序取 `WORKTREE_SWITCH_KEYS`（不另抄一份），`initialDraft={WORKTREE_SWITCH_DEFAULTS}`，`scope` 缺席 → `return null`。
2. `src/client/components/settings/switches.ts`：`readWorktreeSwitches(scope)` 的**签名、`SettingsSnapshotRead`、fail-open 三态口径全部未动**；`!== false` 判据抽为私有 `project(value)`，新增导出 `switchesOf(value)` 复用同一判据（未出现 `=== true`）。
3. `src/client/i18n/index.ts`：`WORKTREE_KEYS` 数组改 `KEY` 常量对象（126 键，`as const`）+ `WorktreeKey = (typeof KEY)[keyof typeof KEY]` + `zh`/`en` 用 `[KEY.x]` 与 `satisfies`；`settings.cardTitle` / `cardDescription` → `settings.title` / `description`；删壳 chrome 8 键（saveFailed/saveSucceeded/saveFailedMark/saveRejected/unsaved/save/discard/loading）。`WORKTREE_KEYS` 保留为 `Object.values(KEY)` 派生值（唯一外部读点是边界外的 `tests/client/i18n/locales.spec.ts` 反向断言），不再是第二个真源。
4. `src/client/components/settings/register-settings-card.ts`：Seat 包装的 scope 收窄改指向 `SettingsScopeFace<WorktreeSwitches>`（原 `SwitchesScope` 假读面已随卡删除）。
5. `src/client/index.ts:195`：`ctx.locale.register(...)` → `registerPluginLocale(ctx.locale, NS, { zh, en })`（`NOOP` disposer 补齐 `ctx.effect` 契约）；**4 处行为侧 `readWorktreeSwitches` 调用（`:377/:504/:535/:579`）零改动**。
6. 用例 `tests/client/components/settings/settings-register.spec.tsx`：新增三态回归（`undefined` / `status:'unavailable'` → 全开）、`switchesOf` 的「仅显式 false 才关」（`undefined`/`true` → 开、`false` → 关）、零写入、「同值由壳短路」、行内 `saved`（role=status）/`error`（role=alert）两态、`scope` 缺席 → `null`、字典键集 = `Object.values(KEY)` 且不含壳 chrome 键。
7. **越界一处的披露（需评审裁决）**：`tests/client/i18n/locales.spec.ts` 不在本票 `_Boundary`（只有 `tests/client/components/settings/`），但它在 `NEW_KEYS` 里硬断言 `settings.cardTitle` / `saveFailed` / `unsaved` / `save` / `discard` / `loading` 齐备，与需求 3.1 + 3.5 直接冲突，不改则该包 `test` 必红（实测 RED-2）。只做了 7 行同义改写（2 处改名 + 5 条 chrome 键出列），其余未动。**请把该文件追加进 `_Boundary`**（同 2.1 已加的第六处例外形态）。
8. `src/shared/config.ts` **未改**：本包无 `CONFIG_DEFAULTS` / `ConfigValues`，默认值真源是 `src/shared/worktree-switches.ts:31` 的 `WORKTREE_SWITCH_DEFAULTS`（文件面外，只读引用）；`WorktreeSwitches` 四字段原本已是必填，类型面无需收敛（模板 E 无适用项）。

## 证据明细

- 命令 RC 汇总（原始输出见 `task-back/impl-T02.2.log`）：
  - `typecheck`：**RC=0**，`error TS` 计数 **0**。
  - `test`：**RC=0**，`Test Files 40 passed | Tests 939 passed (939)`。
  - 四符号 `rg`（`src/client/components/settings/`）：**零命中**，退出码 1。
  - `rg 'cardTitle|cardDescription' src`：**零命中**，退出码 1。
  - 附带：`rg 'ctx\.locale\.register\(' src` → rc=1；`rg 'scope\.(set|unset|mutate|write)\(' src/client/components/settings/` → rc=1。
  - `oxfmt --check packages/dsh-git-worktree` RC=0、`oxlint --deny-warnings packages/dsh-git-worktree` RC=0（把 2.4 的 lint/fmt 前移到本包先解）。
- RED 阶段（实现前）：迁移基线该套件已有 6 条红（旧草稿契约）；改写用例后先红于 `TypeError: Cannot read properties of undefined (reading 'showSessionBadgeLabel')` —— 即 `KEY` 尚未存在，属正确原因（非语法错 / 非无关错）。实现落地后剩 1 条红，为上述越界文件断言旧键（`zh.settings.cardTitle should exist`），同义改写后归零。
- GREEN：`939/939` 全绿（含新增与改写用例）；REFACTOR 只改注释措辞（清除注释里的 `makeFallbackScope` / `cardTitle` 同词命中）与 `oxfmt` 重排，复跑仍 RC=0。
