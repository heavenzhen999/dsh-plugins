---
VERDICT: APPROVED
TASK: 2.1
---

## Review Verdict

改动面（`git diff --stat`）：`src/client/i18n/index.ts`、`src/client/index.ts`、`src/shared/config.ts`、`tests/client/components/settings/register-render.spec.tsx`、`tests/client/client-inject.spec.ts`（票面第六处例外）。`git status --porcelain` 无其它包改动；`git diff -- .kiro/specs` 只有 2 行新增（控制器补的第六处例外），实现者未写 tasks.md。

2. **写入口 — 通过**。`:128` `commit(field.key, next)`，`FIELDS`（`:48`）两键 `chineseThinking` / `defaultExpanded` 皆单段标量，无 `commitPath` / `commitOps` 误用；`grep -n 'scope\.\(set\|unset\|mutate\|write\)'` 只命中文件头注释（`:10` 的禁令说明），无实际调用（需求 1.9a）。
3. **行内状态接线 — 通过**。`:105`–`:107` 的 `row()` 同时给 `status: statusOf(field)` 与 `statusText: rowStatusTextOf(t, statusOf(field))`，两行覆盖在两字段的 map 内（`:110`–`:131`），不存在「已 commit 但未接状态」的行（需求 5.4）。`rowStatusTextOf`（`:85`–`:89`）为模板 B 的 4 行形态：`saved` → `SHELL_KEY.updated`、`error` → `SHELL_KEY.updateFailed`、其余 `undefined`，未上提 shared。
4. **文案两层 — 通过**。`i18n/index.ts:41` `export const KEY = {...} as const`（6 键，含 `title` / `description` 覆盖位）；`:57` `ThinkZhKey = (typeof KEY)[keyof typeof KEY]`（非 `keyof typeof KEY`）；`:67` / `:78` 的 `zh` / `en` 全用 `[KEY.x]` 计算属性并 `satisfies Record<ThinkZhKey, string>`（无类型注解）；旧 `zh` 的 8 个壳 chrome / 保存类键（`saveFailed` / `saveSucceeded` / `saveFailedMark` / `saveRejected` / `unsaved` / `save` / `discard` / `loading`）整体删除；`KEYS = [` 数组零残留；注册点 `client/index.ts:135` 换 `registerPluginLocale(ctx.locale, NS, { zh, en })`，`:11` 注释同批改（需求 3.1 / 3.3 / 3.4）。
5. **默认值纪律 — 通过**。`initialDraft={CONFIG_DEFAULTS}`（`:156`）直连；卡内 `??` 零命中、`read[X](draft)` 零命中；`rg "type \w+Settings = ConfigValues"` RC=1；`CONFIG_DEFAULTS` 保持 `as const` 单真源（`src/shared/config.ts:44`），未新造别名（需求 4.1 / 4.2 / 4.3 / 4.4）。
6. **类型面 — 通过**。`src/shared/config.ts` 两字段 `?:` → 必填，三判据实测成立：① `CONFIG_DEFAULTS`（`:44`）两键皆有；② `src/behaviors/config.ts:39`–`:40` 逐键 `.default(CONFIG_DEFAULTS.x)`；③ 卡内已无「未写入 vs 假值」区分。`value[field.key]` 直读无 `boolean | undefined` 报错（typecheck RC=0）。未越界改 `src/behaviors/config.ts`。
8. **测试 — 通过**。`register-render.spec.tsx` 的 `makeScope(initial, onSet)` 带 `set` 记账（`setCalls`）与 `push`，本包无非单段字段故未提供 `mutate`，符合模板 F；键集断言走 `Object.values(KEY)`（用例 ⑦）；`saved` 态（④，`role="status"` + `SHELL_TEXT_ZH[SHELL_KEY.updated]`）与 `error` 态（⑤，`role="alert"` + `updateFailed`）各一条；旧 `buildOps` / `save` / `unsaved` / `draft` 断言**整块**重写而非删单条——`grep -rn "buildOps|setDraft|unsaved|saveFailed" src tests` RC=1。
9. **第六处例外（client-inject.spec.ts）— 判为同义改写，未削弱**。三处 `expect(harness.localeCalls[0]).toEqual({ ns: NS, dicts: {...} })` 均保留 `toEqual`（无 `toMatchObject` / `expect.any` / 省键），期望值改为 `{ zh: { ...SHELL_TEXT_ZH, ...zh }, en: { ...SHELL_TEXT_EN, ...en } }`，仍是对 `ns` + 两份 dicts 的**全等**断言：少垫通用层、多出额外键、ns 不符任一情形仍会红。
10. **边界 — WITHIN**。六处改动全部落在 `_Boundary` 五处 + 票面补的第六处例外内；`dsh-plugin-shared` / `dsh-ui-plus` / 其余七包零改动。

## 发现

**F1（CONCERNS，需控制器裁决，不阻断本任务）** — `src/client/components/assistant/labels.ts:17` / `:23` 的 `CARD_META` / `FIELD_COPY` 已成为死代码：卡改用 `FIELDS` + `KEY` 后，`grep -rn "CARD_META\|FIELD_COPY" src` 只命中定义文件自身，唯一消费者是 `tests/client/components/assistant/labels.spec.ts`。后果：需求 3.2 点名的「`CARD_META.title` 一类标题常量」在包级仍存活，且「字段 → 键」映射现在写成两份（`FIELDS` 与 `FIELD_COPY`），未来改键名存在漂移而不被任一用例抓住。**这不是实现的越界**：`src/client/components/assistant/labels.ts` 与 `tests/client/components/assistant/labels.spec.ts` 都在 `_Boundary` 五处之外，删它反而越界。补救：由控制器决定是否把这两个文件追加为第七处例外（删 `CARD_META` / 逐字段 `FIELD_COPY`，或把 `FIELD_COPY` 收敛为 `FIELDS` 的单一真源并同步其 spec），或登记为后续清理项。

**F2（Suggestion，不阻断）** — 用例 ②b「快照推入与当前相同的值 → 仍零写入」在卡级并不触发任何 `commit` 通路（Switch 恒翻转，卡内无法构造「同值拨动」），因此它是「无交互 → 无写」的重述；需求 5.5 的同值短路由壳持有、由 `dsh-plugin-shared` 套件覆盖，本卡的措辞已在文件头写明。若控制器要求机械可验的「同值不发写」，可加一条「拨动后推回原值快照 → 再拨同一控件，断言 `setCalls` 仍为该 1 条」以覆盖壳的短路面，但属加固而非缺口。

**F3（FYI）** — 注册 effect 体写成 `void registerPluginLocale(...); return NOOP`（`client/index.ts:134`–`:137`），丢掉了旧形态里 `ctx.locale.register` 返回的 disposer。这不是回归：`registerPluginLocale` 的签名返回 `unknown`（`dsh-plugin-shared/src/client/i18n/*.ts:95`），无法直接交给 `ctx.effect`；而已迁移样板 `dsh-ui-plus/src/client/index.ts:78`–`:83` 是逐字同一形态并注明「平台自带字典回收」。建议仅把该注释放进本包，便于后来者不误判。

**F4（FYI）** — 回执 `impl-T02.1.md` 称「Body 面 6 字段 props」，实为 5 个（`t` / `value` / `commit` / `statusOf` / `disabled`）。措辞误差，不影响任何判据。
