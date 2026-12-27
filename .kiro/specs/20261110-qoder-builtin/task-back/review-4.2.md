---
VERDICT: APPROVED
TASK: 4.2 集成任务：名册与文案同步（AppLabels + LocaleDict）
RC: 0
EVIDENCE: 本文件「证据明细」节；测试日志 /tmp/review-4.2-test.log，typecheck 日志 /tmp/review-4.2-tsc.log
---

## 变更摘要

改动面 = 4 个文件（2 src + 2 tests），全部落在 `_Boundary: AppLabels, LocaleDict_` 内：名册 34→35（`qoder` 末位追加）、`KEY.appQoder` + `APP_PRODUCT_NAMES` 一处真源（zh/en 同时展开）、两处 spec 断言同步。官方 34 项 id/顺序/显示名经 `git diff` 与 `git show HEAD:` 逐项机械比对确认零改动；`error.*` 键集仍为 10 键；未触碰 React 组件、槽注册、host、`builtin-editors.ts`。测试 443 全绿、typecheck RC=0。

## 证据明细

**改动面（`git status --porcelain`）**

```
 M packages/dsh-open-in-editor/src/client/i18n/index.ts
 M packages/dsh-open-in-editor/src/client/components/menu/app-labels.ts
 M packages/dsh-open-in-editor/tests/client/i18n/locales.spec.ts
 M packages/dsh-open-in-editor/tests/client/components/menu/app-labels.spec.ts
?? .kiro/specs/20261110-qoder-builtin/task-back/impl-4.2.md
```

无 React 组件（`open-in-app-menu.tsx` / `rows.tsx` / `mount.tsx`）、无槽注册、无 host（`src/behaviors/**` / `src/routes/**`）、无 `client/menu/builtin-editors.ts` 改动。

**机械检查**

- Tests：`pnpm -C packages/dsh-open-in-editor test` → RC=0，`Test Files 28 passed (28)` / `Tests 443 passed (443)`。
- typecheck：`pnpm -C packages/dsh-open-in-editor typecheck` → RC=0（`tsc --noEmit` 无输出）。
- TBD/TODO/FIXME/HACK/XXX：改动 4 文件 grep 全部 CLEAN。
- 硬编码密钥：改动文件 CLEAN（无 api_key/secret/token/password/PRIVATE KEY 模式）。
- Boundary：WITHIN。
- RED：VERIFIED（impl-4.2.md 列出 8 条新断言在实现前失败，并明确 L1h 在 RED/GREEN 均绿属回归锁，与本次改动性质相符）。

**逐条核查结论**

1. **官方 34 项未被污染 — 通过（机械比对，非只看回执）**
   - `git show HEAD:…/app-labels.ts` 与工作区各取 `APP_LABEL_KEY_IDS` 数组，id 序列 `diff` 结果仅为 `34a35 > 'qoder'`；HEAD 34 项、现行 35 项。
   - `TERMINAL_FAMILY` 段 `diff` 与 HEAD 完全一致（`TERMINAL_FAMILY_UNCHANGED`），8 项与 `TERMINAL_ROW_ID` 未动。
   - `src/client/i18n/index.ts` 的 `APP_PRODUCT_NAMES` 相对 HEAD 只有 `[KEY.appQoder]: 'Qoder'` 一行新增；zh/en 两字典中既有的 34 项产品名与 4 条中文专名（finder/explorer/filemanager/terminal）均无改动。
   - 测试侧 `OFFICIAL_IDS` 期望表与 HEAD 逐项一致（`TEST_OFFICIAL_IDS_UNCHANGED`），且与源名册前 34 项顺序逐一相等（`SOURCE_MATCHES_TEST_ORDER`）——即期望清单不是被改成迁就实现。

2. **35 项断言真实性 — 通过**
   - `tests/client/components/menu/app-labels.spec.ts`：`ROSTER_IDS = [...OFFICIAL_IDS, QODER_ID]` 是 34 条字面 id + `qoder` 的实打实成员清单（独立重抄，不从源 import），断言 `expect(Object.keys(APP_LABEL_KEY)).toEqual([...ROSTER_IDS])` 连顺序一起锁，另断言 `keys[keys.length-1] === 'qoder'`。
   - 复核 `locales.spec.ts` L1e/L1f 的 `toHaveLength(35)` 不是唯一判据：L1e 逐个 key 查 zh/en 存在，L1f 断言 `keys.filter(k => k==='app.qoder')` 恰 1 项且两侧值为 `'Qoder'`；L1d 用聚合全集（既有表 + CARD + MENU + 官方 34 项表 + `LOCAL_APP_NAMES`）双向比对，仍构成键集锁。

3. **zh/en 成对与键锁 — 通过**
   - 一处真源：`APP_PRODUCT_NAMES` 被 `zh`（:262）与 `en`（:319）同时展开，`app.qoder` 无 per-locale 覆盖，故两侧必然同值，`satisfies Record<OpenInEditorKey, string>` 编译期锁保证任一侧缺键即 tsc 报错。
   - 既有键锁测试真跑通过：`34 项 app.* 文案逐字镜像官方 zh/en`（:239，OFFICIAL_APP_ZH/EN 全量逐字）+ `L1d` 键集终态 + `zh/en key 集完全一致（双向）` 均在 443 绿内。
   - 「切换语言后 Qoder 行文案即时更新」：见 FINDINGS 第 1 条（Suggestion，不阻塞）。

4. **错误文案复用 — 通过**
   - `error.*` 键集合与 HEAD `diff` 为空（`ERROR_KEYS_UNCHANGED`，两侧均 10 键），本次未新增任何 `error.*` 键；`grep 'error.(ssh|qoder)'` 在 src/tests 均 NONE。
   - SSH 与启动失败确实复用既有键：`src/behaviors/core/editors.ts:101` SSH → `launch-failed` + `{reason:'ssh-session'}`，`:107` 观察窗早退同码；`src/routes/open-editor.ts:12,51` 注释与状态码表一致；失败提示沿用 `open.error` / `open.workspaceError`（L1h 断言两者非空）。符合 design.md 错误码复用表与需求 3.3 / 3.4。

5. **边界 — 通过**：见「改动面」；名册注释显式声明「可见位置替代归 client 合并层 `mergeBuiltinEditors`，不在名册改顺序语义」，未把下游行为推入 AppLabels（符合 design.md「使用点（摘要级）」的分工）。

## FINDINGS

1. **Suggestion** — `tests/client/i18n/locales.spec.ts` L1g（:289 起）标题为「语言切换后 Qoder 行文案即时更新」，但实现是测试内自建 `labelOf(table) => table[key] ?? key` 去读两张常量表；因 `app.qoder` 在 zh/en 同值 `'Qoder'`，「切换」在该层无法产出可判别差异，用例实际只锁「两表都命中该键、不回落键原文」。它仍具备破坏敏感度（任一侧丢键即失败），故不阻塞；若要更贴题，建议改为走生产解析链（`rows.tsx` 的 `appDisplayName('qoder', t)`，`t` 由 zh/en 表构造），或在标题/注释里显式写明「反应性归组件任务（需求 2.4 的 renderer 订阅侧，不在 4.2 边界）」。
2. **Suggestion** — `src/client/i18n/index.ts` 文件头注释未与本次改动同步：:17 仍写「以及 34 项 `app.<id>`」，与同文件 :132 已改为「35 项 app 文案」自相矛盾；:25「34 项 `app.<id>` 的 zh/en 值逐字镜像官方」语义仍成立（指官方 34 项），可保留但最好补一句本包追加项。纯文档异味，不影响行为。
3. **FYI** — :17/:36 的「`error.*` 九码」与实际 10 键不符，属本次改动之外的既有陈述（该行未在 diff 内），不计入本任务。
4. **FYI** — L1h 在 RED 阶段即绿，实现者已自述其为回归锁（断言「既有键足够、不得新增 SSH/Qoder 专属键」），对任务 4.2 的「复用既有键」这一点是正确的锁形态。
