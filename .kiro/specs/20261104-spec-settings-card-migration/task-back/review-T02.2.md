---
VERDICT: APPROVED
TASK: 2.2
---

## Review Verdict

- **VERDICT: APPROVED**
- **TASK: 2.2**
- 评审对象：`packages/dsh-git-worktree` 未提交改动（`git status --porcelain` / `git diff` 实读）
- 改动画像（本包 7 文件，无跨包越界）：`src/client/components/settings/worktree-settings-card.tsx`、`src/client/components/settings/switches.ts`、`src/client/components/settings/register-settings-card.ts`、`src/client/i18n/index.ts`、`src/client/index.ts`、`tests/client/components/settings/settings-register.spec.tsx`、`tests/client/i18n/locales.spec.ts`（第七处例外）。`src/shared/worktree-switches.ts` 零改动（只读引用，符合模板 E 补充二）。批 A 另一包的并行改动（`dsh-figma-mcp`）未纳入本次判定。
- 验证证据：`/tmp/rv22-tc.log` RC=0、`error TS` 计数 0；`/tmp/rv22-test.log` RC=0，40 files / 939 tests 全绿（Duration 33.24s）。

**命门 A — `readWorktreeSwitches` 签名与 fail-open 三态原样不动（需求 7.2）**

| 判据 | 实测 | 结论 |
|---|---|---|
| 签名 | `switches.ts:42` `export function readWorktreeSwitches(scope: SettingsSnapshotRead \| undefined): WorktreeSwitches` | 保持 |
| `SettingsSnapshotRead` 接口 | `switches.ts:18`–`:20` 未变（`getSnapshot(): { readonly status: string; readonly value?: unknown }`） | 保持 |
| 三态口径 | `:43` `scope === undefined` → `{ ...WORKTREE_SWITCH_DEFAULTS }`；`:46` `status === 'ready' ? value : undefined` → 非 ready 全开 | 保持 |
| 4 处行为侧调用零改动 | `client/index.ts:386 / :513 / :544 / :588` 均为 `readWorktreeSwitches(scope)`；`git diff -- packages/dsh-git-worktree/src/client/index.ts` 只有字典注册与 `NOOP` 两处新增，无一处触到这些行（行号相对票面 `:377/:504/:535/:579` 整体 +9，因文件头上方新增 3 行 + 注册段注释） | 零改动 |
| 判据仍是 `!== false` | `project()` 四行全为 `!== false`；全仓 `=== true` 仅命中 `index.ts:252` 的既有 `snapshot.byId[id]?.blank === true`，与本任务无关 | 通过，无 `=== true` 误写 |

**命门 B — `makeFallbackScope()` 只有一处调用**

`git diff` 显示 `makeFallbackScope()` 整函数删除（旧 `:73`–`:85`），其唯一调用点（旧 `:100` 的三元 `scope === undefined ? makeFallbackScope() : …`）随之删除；design 字面的「第二处 `:69`」实为 `readDraft` 体内伪造快照的 `getSnapshot` 构造，实现者按 tasks.md 差异第 6 条把它作为 `readDraft` 这个**另一个对象**整函数删除（旧 `:68`–`:70`），未误删其他既有逻辑 —— 与票面要求一致。连带删除：`SwitchesScope` 接口、`buildOps`、`titleKey`/`descriptionKey`、`readDraft` 派生的 draft 写入通道（`setDraft`）。

**命门 C — 第七处例外（`tests/client/i18n/locales.spec.ts`）合规**

`git diff` 仅 2 组动作：① `'settings.cardTitle'/'settings.cardDescription'` → `'settings.title'/'settings.description'`（原位改名，未动顺序）；② 把 `settings.saveFailed / unsaved / save / discard / loading` 五条 chrome 键从「本包必须有」清单移出，并留一行注释说明「已由 shared 通用层 `SHELL_TEXT` 自持」。红线核验：文件内 `toEqual` 数量未减（`:11` zh/en 键集相等、`:269/:273/:274` 旧键移除断言均原样），无 `toMatchObject` / `expect.any` 新增，`KEY` 集合未改（`KEY` 真源在 `src/client/i18n/index.ts:33`，与本文件无关），无关断言未删。

**其余逐条**

1. **render prop 面**：卡只解构 `{ value, commit, statusOf, disabled }`（`worktree-settings-card.tsx:162`），为模板 A 六字段的子集 —— 本包四字段全为单段标量，`commitPath`/`commitOps` 按模板 A「按本包是否有非单段字段取用」不取，且与 design §统一卡体骨架 的骨架代码逐字同形。`draft` / `setDraft` 零残留（`rg` 只命中两处注释）；`current` 为 `:103` `switchesOf(value)` 的局部投影，是任务 2.2「卡内取值改 `switchesOf(value)`」指定的新读面，旧 `readDraft(draft)` 派生的 `current` 已消失。
2. **写入口**：`onChange` 与行点击均 `commit(field, next)` / `commit(field, !current[field])`（`:123`、`:133`）；卡内无 `scope.set/unset/mutate/write`（`rg` 仅命中 `:13` 注释）；`scope={scope}` 右值为 `scope` 本身（`:159`），无包装 scope。
3. **行内状态**：每行 `{...row(field)}`（`:126`）= `status: statusOf(field)` + `statusText: rowStatusTextOf(t, statusOf(field))`（`:104`–`:107`），4 行形态与模板 B 逐字一致（`:82`–`:86`，`SHELL_KEY.updated` / `SHELL_KEY.updateFailed`）。
4. **文案**：`i18n/index.ts:33` `export const KEY = { … } as const`、`:180` `WorktreeKey = (typeof KEY)[keyof typeof KEY]`、`:332`/`:473` `satisfies Record<WorktreeKey, string>`（无类型注解）；zh/en 全用 `[KEY.x]` 计算属性键（`rg "^  '[a-zA-Z]"` 零命中）；chrome 键已删（`settings-register.spec.tsx:370` 逐键断言 `key in zh === false`）；`registerPluginLocale` 已换（`client/index.ts:199`–`:203`）。
5. **默认值**：`initialDraft={WORKTREE_SWITCH_DEFAULTS}`（`:160`），指向 `src/shared/worktree-switches.ts:31`，非 `CONFIG_DEFAULTS`（本包无此常量）；`readX(draft)` 与 `?? <字面量>` 均无（`readDraft` 整函数删除、卡内无二次兜底）。
6. **测试三态回归**：`settings-register.spec.tsx:336`–`:342` 覆盖 `readWorktreeSwitches(undefined)` 与 `{ getSnapshot: () => ({ status: 'unavailable' }) }` 均 `toEqual(WORKTREE_SWITCH_DEFAULTS)`；`:344`–`:356` 覆盖 `switchesOf` 的「`undefined` → 开 / `true` → 开 / 仅显式 `false` → 关」；`:294`/`:306` 覆盖行内 `saved`（`role="status"` 显 `SHELL_TEXT_ZH[SHELL_KEY.updated]`）与 `error`（`role="alert"` 显 `updateFailed`）；`:270` 覆盖零写入（`setCalls` 为空）。删改侧：仅删 2 条旧形态用例（`buildOps`/Save 草稿流、fallback 渲染），新增 12 条，注册类 4 条用例原样保留 —— 属模板 F 授权的「整块同批改写」。
7. **注释同步（模板 G）**：卡头与 `switches.ts` 头把「draft / buildOps / 一次提交 / 降级逐 op」整段改写为实时写口径；`i18n` 头新增两层文案模型说明。
8. **回归安全 / 占位符 / 密钥**：`rg 'TODO|FIXME|HACK|XXX|TBD'` 在 `src/client/` 与 `tests/client/components/settings/` 零命中（RC=1）；改动面无密钥模式。
9. **边界**：7 个改动文件全部落在 `_Boundary_` 五处之内，外加票面明确授权的第七处例外；`dsh-plugin-shared` / `dsh-ui-plus` 零改动。
10. **验收命令照抄实测**：`rg -n "INITIAL_DRAFT|UNAVAILABLE_SNAPSHOT|makeFallbackScope|buildOps" …/src/client/components/settings/` RC=1（零命中）；`rg -n 'cardTitle|cardDescription' …/src` RC=1（零命中）。

## 发现

- **F1（CONCERN，非阻塞）** 位置 `src/client/i18n/index.ts:182`–`:188`。票面「其余逐条」第 4 条要求「无 `WORKTREE_KEYS` 数组残留」，实测仍导出 `export const WORKTREE_KEYS: readonly WorktreeKey[] = Object.values(KEY)`。判定为**合规的等价物而非残留**：手写的 `[...] as const` 数组（旧「唯一 key 集源」）已整体删除，现存符号是从 `KEY` 派生的只读别名，文件内明确注释「不再是第二个真源」，`KEY` 为单一真源；新测试的键集断言已改为直接 `Object.values(KEY)`（`settings-register.spec.tsx:365`）。**为什么不删它**：唯一消费者是第七处例外文件 `tests/client/i18n/locales.spec.ts:5` 的导入与 `:399`–`:400` 的 `errorForkWorkspaceFailed` 断言 —— 删符号会迫使改该文件中与本任务无关的断言，正撞票面红线。后果：无功能影响，仅与票面措辞存在字面差。补救（二选一，建议前者）：接受现状并在收口说明中登记；或由控制器登记第八处例外后删别名并同步该断言。

- **F2（FYI，批级）** 位置 `src/client/index.ts:199`–`:203`。`registerPluginLocale` 返回平台的 disposer（`dsh-plugin-shared/src/client/i18n/shell-text.ts:93` 明写「调用方在 `ctx.effect` 内持有」），此处 `void` 丢弃并 `return NOOP`，卸载时不再注销 locale。形态与已 APPROVED 的 2.1 逐字相同，属 6 包统一的批级取舍，不在 2.2 的裁决面内。补救：批级收口时统一决定是否 `return registerPluginLocale(…) as () => void`。

- **F3（CONCERN，非阻塞）** 位置 `tests/client/components/settings/settings-register.spec.tsx:270`–`:276`。「同值不发写」用例实际断的是「渲染 + 展开零写入（`setCalls` 为空）」，未真正驱动「把某个开关 commit 成它当前已有的值 → 不发写」这条路径（该判据由壳比较 `snapshot.value[field]` 持有，卡内已无第二条判据）。模板 F 的字面判据 `setCalls.length === 0` 已满足，故不阻塞。补救（可选）：补一条直接对壳/卡驱动同值 commit 的用例，或在用例名中明示该判据归壳持有（现状注释已含此意）。

- **F4（FYI）** 位置 `worktree-settings-card.tsx:159`。`scope={scope}` 直接交壳后，卡 props 面由旧 `SwitchesScope` 收窄为壳的 `SettingsScopeFace<WorktreeSwitches>`，`register-settings-card.ts:85`–`:86` 相应改 cast 并补注释 —— 属需求 1.9a 的正确落地，非包装 scope。
