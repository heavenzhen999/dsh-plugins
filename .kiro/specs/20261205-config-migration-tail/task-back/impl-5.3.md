---
STATUS: DONE
TASK: 5.3
RC: 0
EVIDENCE: task-back/logs/impl-5.3-summary.log; 整改: task-back/logs/impl-5.3-fix.log
---

## 变更摘要（9 文件，50+/50−；含「整改」一节的两文件修改）

禁词面：五包 `src/**` + `tests/**` 内 `PLUGINS_SETTINGS_ITEM_SLOT` / `SETTINGS_PLUGINS_TAB_SLOT` / `registerPluginsSettingsCard` / `ensurePluginsSettingsTab` / `SettingsCardShell` / `PluginsSettingsTab` / `heaven.plugins.settings.item` / `settings.plugins.tab` 全部归零（含注释）。

**断言口径的执行选择（重要）**：票面正文说「直接用字符串字面量断言槽表里没有该键」，但验收与需求 1.3 / `tasks.md` 的判定口径又要求同一批字面量在五包 `src`+`tests` **0 命中**，且 `R-1-CL-SLOT-1` 禁止包内写槽名字面量。两者不能同时满足，故统一改用**白名单等式**（`toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])`）：它比「负向 contains」更强（多注册任何槽都红），且不引入任何旧槽名字面量。凡原断言属「迁移后不再注册旧槽」的，都按此就地改写；确实与他处白名单等式完全重复的（cost-panel / session-notification 各一条）才删除，并在下方逐条注明「由上条等式覆盖」。无一条恒真空断言，无一条断言被删空。

1. `packages/dsh-cost-panel/tests/client/components/settings/settings.spec.tsx`
   - 删 import `PLUGINS_SETTINGS_ITEM_SLOT`。
   - 删 `expect(registered.some((meta) => meta['name'] === OLD)).toBe(false)`：同一用例上一条已是 `expect(registered.map((meta) => meta['name'])).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])`，旧子槽零注册由该等式覆盖（更强）；注释改为指向该等式。保留 `expect(specCalls).toEqual([])`（零声明探测）。

2. `packages/dsh-figma-mcp/src/shared/config.ts`（:45 注释）
   - `③ …`SettingsCardShell` 已把未就绪的快照回落到 `initialDraft`` → `③ …未就绪时配置页按字段默认值成页`，保留原意（未写入与值为假不必区分、卡内直读 `value.enabled`），不引用已删卡壳。

3. `packages/dsh-figma-mcp/tests/client/components/settings/register.spec.ts`
   - import 只剩 `PLUGINS_BUNDLE_CONFIG_SLOT`。
   - 「并存校验」用例：`injected…not.toContain(OLD)` → `expect(injected.map((item) => item.slot)).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])`；`entries.some(…OLD)…toBe(false)` → `expect(entries.map((entry) => entry.meta['name'])).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])`。保留 `specCalls` 空断言。

4. `packages/dsh-git-worktree/tests/client/client-index.spec.ts`
   - import 只剩 `PLUGINS_BUNDLE_CONFIG_SLOT`。
   - `ctx._injectedSlots.some((s) => s.slot === OLD)).toBe(false)` → `expect(ctx._injectedSlots.map((s) => s.slot)).toEqual(['conversation.session.header.utilities', PLUGINS_BUNDLE_CONFIG_SLOT])`（该调用点注入面 = 顶层 utilities 探针 + settings card effect 的按包槽，恰两条）。

5. `packages/dsh-git-worktree/tests/client/components/settings/settings-register.spec.tsx`
   - 删 import `PLUGINS_SETTINGS_ITEM_SLOT`。
   - 「并存校验」用例两条负向断言 → 注入面 / 注册面各一条白名单等式（同 3）。保留 `specCalls` 空断言。

6. `packages/dsh-open-design-mcp/tests/client/components/settings/register.spec.tsx`
   - 头注里 `不再往聚合 Tab 的自有子槽 \`heaven.plugins.settings.item\` 注册` → 去掉字面量，句意不变。
   - 删 import `PLUGINS_SETTINGS_ITEM_SLOT`。
   - `makeCtx` 的 `spec` 替身原靠 `name === OLD` 才返回 `{ kind: 'list' }` 来模拟「旧槽已声明」；改为恒返回 `undefined` 并记录任何探测（注释注明「探测到任何槽名都判红」）。判据仍是 `expect(harness.specReads).toEqual([])`，语义不弱化——注册器若去读 `spec`，任何返回值都已被 `specReads` 捕获。
   - `expect(harness.entries.some((entry) => entry.meta.name === OLD)).toBe(false)` → `expect(harness.entries.map((entry) => entry.meta.name)).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])`。
   - `oxfmt --check` 要求下，该 import 块被格式化为单行（`PLUGINS_BUNDLE_CONFIG_SLOT, type ConfigSlotContext`）；已按 oxfmt 结果落盘并复跑测试。

7. `packages/dsh-session-notification/src/client/index.ts`（:10 注释）
   - `不再注册聚合 Tab 子槽 \`heaven.plugins.settings.item\`` → `不再注册聚合 Tab 的自有子槽`（保留「需求 1.2：同一配置项只出现一处」）。

8. `packages/dsh-session-notification/src/client/i18n/index.ts`（:121 注释）
   - `// —— 设置卡（本仓自有 list 子槽 heaven.plugins.settings.item）——` → `// —— 按包配置页的自有文案层 ——`；下一行改为「聚合 Tab 已废除：Tab 文案（label / empty）随共享 NS 一并删除，本包不持有 settingsTab* 三键」，保留「本包不持三键」这一仍成立的事实。

9. `packages/dsh-session-notification/tests/client/client-inject.spec.ts`
   - `fakeSlots` 头注：`spec` 是宿主席位协商（`registerPluginsSettingsCard` → `spec(子槽)`）的读面 → `spec` 是槽声明探测的读面；切槽后注册器不应读它（G1b 断言零调用）。
   - G1b 删 `expect(slots.injectCalls).not.toContain('settings.plugins.tab')`：上一条已是 `expect(slots.injectCalls).toEqual([PLUGINS_BUNDLE_CONFIG_SLOT])`，由该等式覆盖。**保留**下一行的 `not.toContain('settings.plugin.item')`——那是官方 keyed 槽名、不在本票禁词面内，属既有内容，未越界改动。
   - G3b 注释：`切槽后本包不再调用 \`ensurePluginsSettingsTab\`` → `切槽后本包不再代注册聚合 Tab 的共享 NS：聚合席位随聚合入口一并删除`。

## 五包命令读数（原始行摘自日志）

日志：`task-back/logs/impl-5.3-summary.log`（汇总）、`impl-5.3-<pkg>-{test,typecheck}.log`（逐包全量），`impl-5.3-hygiene.log`（零命中 + 格式 + lint）。

| 包 | test | typecheck |
| --- | --- | --- |
| dsh-git-worktree | `RC=0`；`Test Files  40 passed (40)` / `Tests  913 passed (913)` | `RC=0`；`$ tsc --noEmit` |
| dsh-open-design-mcp | `RC=0`；`Test Files  25 passed (25)` / `Tests  323 passed (323)`（oxfmt 后复跑同读数） | `RC=0`；`$ tsc --noEmit` |
| dsh-figma-mcp | `RC=0`；`Test Files  19 passed (19)` / `Tests  475 passed (475)` | `RC=0`；`$ tsc --noEmit` |
| dsh-cost-panel | `RC=0`；`Test Files  82 passed (82)` / `Tests  2065 passed (2065)` | `RC=0`；`$ tsc --noEmit` |
| dsh-session-notification | `RC=0`；`Test Files  17 passed (17)` / `Tests  260 passed (260)` | `RC=0`；`$ tsc --noEmit` |

零命中（`src` + `tests`，含注释；grep `RC=1` = 无行）：

```
pkg=dsh-git-worktree hits=0 grep_rc=1
pkg=dsh-open-design-mcp hits=0 grep_rc=1
pkg=dsh-figma-mcp hits=0 grep_rc=1
pkg=dsh-cost-panel hits=0 grep_rc=1
pkg=dsh-session-notification hits=0 grep_rc=1
```

改动文件（9 个）的格式与 lint：

```
## oxfmt --check
All matched files use the correct format.
RC=0
## oxlint
RC=0
```

## 边界

- 改动只落 5 包的 `tests/**` 与 3 处 `src` 注释（共 9 文件），加 `task-back/**`；`git diff --stat` 与该 9 文件一一对应，无第 10 个文件。
- 未碰 `dsh-ui-plus`（含 `badge.module.css:16`，归 9.3）、`dsh-prompt-hub`（6.1 / 6.2）、`dsh-plugin-shared`（5.2 作业面）；未改 `tasks.md`；未 `git add` / `git commit`。
- 未改任何界面结构、字段表与取值；差价只涉及 import 行、断言与注释。
- **取证时点**：本票开工时 5.2 尚未落盘；上表五包读数为**5.2 落盘后（`impl-5.2.md` 已写 `STATUS: DONE`、共享包 src/tests 旧槽名 0 命中）在当期树上复跑**的读数，不是开工初次的读数——两轮读数一致（首轮 17:42-17:44、复跑 17:45-17:46）。5.2 对共享包 `src`/`tests` 的删改非本票所为，我未触碰。
- 本票五包 test 不跑共享包 tests，两者互不影响；共享包 5.2 的 `test` 读数见 `task-back/impl-5.2.md`。

## 疑点

1. **票面正文与验收口径互斥**（已按验收执行）：字面量负向断言会让同一字面量在 `tests` 内非零命中，违反需求 1.3、`tasks.md` 判定口径与 `R-1-CL-SLOT-1`。故统一用白名单等式，强度不低于原负向断言；若评审坚持要「字面量负向断言」，需同时修订五包 0 命中的验收口径，两者不可兼得。
2. **open-design `spec` 替身返回值收敛**：原替身只在旧槽名上抛 `{ kind: 'list' }`，其余返回 `undefined`。既然注册器不应读 `spec`，返回值不参与判据；改为恒 `undefined` 后，`specReads` 非空即红，判据不变。
3. **槽名字面量（已在整改中按评审要求收口）**：session-notification G1b 原有的官方槽字面量 `'settings.plugin.item'`，与 git-worktree `client-index.spec.ts` 中既有的 `utilities` / `actions` 槽名字面量，均按 `R-1-CL-SLOT-1` 条款正文（tests 同样管）改为 import 常量；详见「整改」一节。这不是本票禁词面（非已删符号），属同文件内的既有违规就地修正。

## 整改（评审要求：`R-1-CL-SLOT-1` 条款正文同样约束 tests）

评审认可白名单等式口径，但指出条款正文「插件包内的注册点、镜像文件与测试一律 import 引用该常量」管 tests，本票新引入的槽名字面量踩线。已就地整改，只动这两个 tests 文件（原票边界内），界面/字段/取值未动。

1. `packages/dsh-git-worktree/tests/client/client-index.spec.ts`
   - 白名单等式里的 `'conversation.session.header.utilities'` → 常量 `CONVERSATION_SESSION_HEADER_UTILITIES_SLOT`（shared 桶转出，import 引入）。
   - **同文件既有字面量一并收口**：评审指定的 grep（`'conversation\.session\.header\.utilities'` 与 `'settings\.plugin\.item'`）要求 0 行，而该文件另有 6 处既有 `utilities` 字面量与 10 处既有 `'conversation.session.header.actions'` 字面量；只改我新引入的那一处无法达成 0 行。故 6 处 `utilities` 迁 `CONVERSATION_SESSION_HEADER_UTILITIES_SLOT`、10 处 `actions` 迁 `CONVERSATION_SESSION_HEADER_ACTIONS_SLOT`（值逐字相同、纯常量替换，行为等价）。均属既有违规的就地修正，不是本票禁词面（这两个槽名都是官方槽，不是已删符号）。
   - 保留 `'conversation.input.'`：那是 `startsWith` 前缀匹配，不是槽名；该处注释本就说明「用前缀匹配，避免在仓库中写入完整槽名字面量」。

2. `packages/dsh-session-notification/tests/client/client-inject.spec.ts`
   - 既有违规 `expect(slots.injectCalls).not.toContain('settings.plugin.item')` → `not.toContain(SETTINGS_PLUGIN_ITEM_SLOT)`（shared 桶转出，import 引入）。同上：既有违规的就地修正，不是本票禁词面（`settings.plugin.item` 是官方 keyed 槽，非已删符号）。

### 整改后复跑读数（两包，日志 `task-back/logs/impl-5.3-fix.log` 及 `impl-5.3-<pkg>-{test,typecheck}-fix.log`）

```
===== dsh-git-worktree test (整改后) =====
RC=0
 Test Files  40 passed (40)
      Tests  913 passed (913)
===== dsh-git-worktree typecheck (整改后) =====
RC=0
$ tsc --noEmit
===== dsh-session-notification test (整改后) =====
RC=0
 Test Files  17 passed (17)
      Tests  260 passed (260)
===== dsh-session-notification typecheck (整改后) =====
RC=0
$ tsc --noEmit
```

```
## 0-hit grep 8 组禁词（两包 src+tests，含注释）
pkg=dsh-git-worktree hits=0
pkg=dsh-session-notification hits=0

## lead 指定 grep（应 0 行）
grep_rc=1        # 无输出 = 0 行，达成

## oxfmt --check
All matched files use the correct format.
RC=0
## oxlint
RC=0
```
