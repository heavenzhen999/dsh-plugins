---
VERDICT: APPROVED
TASK: 3.2
---

## Review Verdict

评审对象：`packages/dsh-cost-panel` 设置卡按模板 A–H 迁移（特殊点 5），改动未提交（工作区）。
评审依据：`git diff` 与源码事实、独立复跑的验收命令。凭证：`/tmp/rv32-tc.log`、`/tmp/rv32-test.log`。

### 机械检查（独立复跑）

| 检查 | 命令 | 结果 |
|---|---|---|
| typecheck | `pnpm -C packages/dsh-cost-panel typecheck > /tmp/rv32-tc.log 2>&1; echo RC=$?; grep -c 'error TS'` | **RC=0，`error TS` 计数 0**（基线 4 处含 TS2724 已清零，需求 8.4 满足） |
| test | `pnpm -C packages/dsh-cost-panel test > /tmp/rv32-test.log 2>&1; echo RC=$?` | **RC=0，26 files / 739 tests 全绿** |
| 四符号 | `rg -n "INITIAL_DRAFT\|UNAVAILABLE_SNAPSHOT\|makeFallbackScope\|buildOps" packages/dsh-cost-panel/src/client/components/settings/` | **零命中，退出码 1**（需求 8.6） |
| 命门 A | `rg -n 'toShellScope\|scope\.(set\|unset\|mutate\|write)\(' packages/dsh-cost-panel/src/client/components/settings/` | **零命中，退出码 1**；全包复测同一式仍为 1 |
| 占位符 | `rg -n 'TBD\|TODO\|FIXME\|HACK\|XXX' <8 个改动文件>` | CLEAN（rc=1） |
| 密钥 | 同批 8 文件正则抽查 | 仅 `settings.spec.tsx:608` 的 `apiKey: 'sk-live-plaintext'`——脱敏用例的假值，非凭据 |
| 静态抽查 | 无包级 lint 脚本（`package.json` 只有 build/typecheck/test/watch）；按 diff 定向抽查 type-only import、值 import、命名空间 import | SPOT_CHECKED，未见运行期敏感形态（`registerPluginLocale` / `SHELL_KEY` / `SHELL_TEXT_*` / `messageOf` 均为值 import） |
| 边界 | `git status --porcelain` | 8 个改动文件 = 5 处文件面（`src/client/components/settings/` ×4、`src/client/i18n/index.ts`、`src/client/index.ts`、`tests/client/components/settings/settings.spec.tsx`）+ 授权的第六处例外 `tests/client/client-inject.spec.ts`；另有 spec 文件 `tasks.md` 改动（见 F3） |
| RED 证据 | `task-back/impl-T03.2.md:29` | VERIFIED（基线 typecheck RC=2/4 错、test 34 红；新用例先红于 `KEY` 未导出=正确原因） |

### 命门 A — `toShellScope` 整体删除

- 全包 `rg 'toShellScope'` 零命中（rc=1）：函数体、`clearTransientDrafts`、`CostPanelDraft` / `ProviderEditState` 一并消失，未改名留存。
- `cost-panel-settings-card.tsx:236` 是 `scope={scope}`——右值即 `scope` 本身，无 `to*Scope(...)` 调用；children 解构面（`:239`）严格 6 字段 `value/commit/commitPath/commitOps/statusOf/disabled`，`draft`/`setDraft`/`current`/`buildOps` 在 `src/client/components/settings/` 全零命中。
- 卡内无 `scope.set/unset/mutate/write`（需求 1.9a）；`useSyncExternalStore` 只出现在文件头注释（`:11`）。

### 命门 B — `buildOps` → `buildProviderOps`

- `settings-model.ts:255` 导出 `buildProviderOps(base, next): readonly SettingsPathOp[]`，纯 diff、无 scope/无宿主调用（`:245` 注释与实现一致）；`thresholdOps:306` 复用同一份 diff 产出 op 列表。`applySettingsPathOps` 全包零命中（需求 7.5 / 8.4）。
- `provider-panel.tsx:10-12` 旧「深路径 op 由 `buildOps` 产出」注释已同批改写为 `buildProviderOps` 口径（该项本来会被四符号判据击中）。

### 命门 C — `onSaved` 三件套与阈值文本

- `savedAt` / `setSavedAt` / `onSaved` 及其 `useEffect`：`rg` 零命中（仅剩文件头 `:20-22` 的禁令说明）。
- 阈值文本中间态改由 `provider-panel.tsx` 的 `NumberInputRow:108-131` 本地 `null` 中间态持有、**`onBlur` 提交**（`:126-131`），非法值不提交并保留输入 + 行内 `invalid` 提示；不依赖任何写回回调。进度维度（非 `SettingRow` 行）的行内反馈由 `ProgressStatus:347` 自绘，`role` 与 `SettingRow` 同口径。

### 命门 D — 4 段叶子（重点核实）

- 真实路径**确是 4 段**：`settings-model.ts:270` `['providers', id, 'progress', 'dimension']`、`:284` `['providers', id, 'quota', key]`；类型面 `ProviderRowValue.progress?: { dimension }`（`:81`）、`quota?: ProviderQuotaConfig`（`:86`）自证是嵌套两层。
- Host 侧佐证：`src/behaviors/config.ts:60-61`「仅 `dimension` 标 volatile：它必须落在 volatile 子树内，卡的深路径写入（`['providers', id, 'progress', 'dimension']`）才能过 `isVolatilePath`」、`:75-95` 三个 quota 叶子各自 `.volatile()`。
- 入口正确性：`settings-card-shell.tsx:325-330` 的 `commitPath` 把 `path` **原样**包成 1 条 `set` op；`:156-164` `leafOf` 逐段下钻，任意深度；`:188-212` `pickWriter` 按「op 数 + 段数」分流，4 段走 route 2 `mutate`。故用 `commitPath` 处理 4 段**正确**。
- 实现者 3 段/4 段分工与源码一致：`refreshMs` 单段 `commit`（`cost-panel-settings-card.tsx:162`）→ `scope.set`；阈值 3 段经 `commitOps(thresholdOps(...))`（`:198`，清空要 `unset`，`commitPath` 只发 `set`，选择合理）；进度/quota 4 段 `commitPath`（`:202`、`:206`）。**没有**把 3 段写成 4 段或反之。
- 结论：spec 记载不全（design 写入口裁决表 / tasks.md H 只记 3 段），属实测差异 → 记 CONCERNS（F1），不判 REJECTED。

### 命门 E — 第六处例外

`tests/client/client-inject.spec.ts` 的 diff 只有三行形态：新增 `SHELL_TEXT_EN/EN` 值 import、一行注释、以及 `:267` 的单条断言改写为 `toEqual({ zh: { ...SHELL_TEXT_ZH, ...zh }, en: { ...SHELL_TEXT_EN, ...en } })`。**`toEqual` 未降级**，未动其他断言（`:263` `toHaveLength(2)`、`:265` ns、`:269` 共享 NS 断言原样）。

### 其余逐条

1. render prop 面 6 字段、`draft`/`setDraft`/`current` 零残留 ✓（`:239`；`rg` rc=1）。
2. 行内状态按同一路径取：`provider-panel.tsx:177-179` `pathOf`/`feedbackOf`，阈值行 `:238`/`:256`、进度 `:287`、三条 quota `:305`/`:320`/`:336`；卡体 `refreshMs` `:144`。每行都接 `status` + `statusText`（`NumberInputRow:113`、`SettingRow` 卡体 `:152-153`）✓（需求 5.4）。
3. 文案：`i18n/index.ts:33` `KEY` 对象 + `:101` `(typeof KEY)[keyof typeof KEY]` + `:165`/`:229` 双 `satisfies Record<CostPanelKey, string>`；`rg 'settings.(updated|updateFailed|loading)|saveFailed|saveSucceeded|unsaved|cardTitle|cardDescription' packages/dsh-cost-panel/src` 只剩两处**注释**说明其不在本层 ✓；注册点 `src/client/index.ts:101-105` 换 `registerPluginLocale` + `NOOP` disposer（与批 B 同门同形）✓。
4. 默认值：`initialDraft={CONFIG_DEFAULTS}`（`:237`）直连 `src/shared/config.ts`（1.3 落定），无 `INITIAL_DRAFT` 别名、无 `readX(draft)`；`register.ts` 的 `configForms.get<ConfigValues>` 与 `isTranslate` 收窄到 `(key: string) => string` 与壳 `t` 面一致 ✓。
5. 注释同步 ✓（见命门 B）。
6. 测试三条俱在且真：`settings.spec.tsx:363` W1（`setCalls` 单条 `{field:'refreshMs',value:900_000}` 且 `mutateCalls` 0）、`:376` W2（单段选回当前值 `setCalls` 0；阈值填当前有效值 `mutateCalls` 0）、`:390` W3（`mutateCalls[0].ops` 逐字 `{op:'set',path:['providers','deepseek','warnThreshold'],value:9}` 且 `setCalls` 0）；另有 W4 `unset`、W5 4 段叶子、W6 行内两态、W7 纯函数。`makeScope:155-228` 提供 `set` + `mutate`（`mutateCalls` 记录 `:197`），缺 `mutate` 时会落私有 `write` 的坑已被规避 ✓。
7. typecheck 0 错误、`applySettingsPathOps` 零命中，TS2724 已清 ✓。

## 发现

**F1（CONCERN，spec 记载不全 — 请父控制器补文档）**
位置：`design.md:328`（写入口裁决表 cost-panel 行「3 段」）、`design.md:517`；`tasks.md:34`（H 逐包字段路径形状）、`:201`（3.2 条目「provider 行一律 3 段」）、`:101`（每包差异清单「`providers.*` 3 段」）、`:253` 一带。
问题：`providers.<id>.progress.dimension` 与 `providers.<id>.quota.<window>` 是 **4 段**叶子，两处文档只记 3 段，且未登记「3 段走 `commitOps`/`commitPath`、4 段走 `commitPath`」这一分工。
后果：后续包照抄该表会遗漏 4 段字段；`isVolatilePath` 只认叶子这一约束无处可查（现仅存于本包 `behaviors/config.ts:60/75` 注释）。
补救：父控制器在 design 写入口裁决表补 cost-panel 的 4 段行，并同步 tasks.md H 与 3.2 条目、每包差异清单的「字段路径形状」列。**按评审约定，属实测差异，不判 REJECTED。**

**F2（Suggestion）注释里的「3 段」口径与 4 段事实并存**
位置：`tests/client/components/settings/settings.spec.tsx:8`、`:471`（「`providers.<id>.<field>` 是 3 段深路径」/「段数恒为 3」）、`settings-model.ts:221`（`leafOp` 的 `@param path - 叶子路径（3 段…）`）。
问题：`buildProviderOps` 实际会产出 4 段 op（progress/quota）；`settings-model.ts:8` 文件头已括注「progress/quota 的叶子是 4 段」，但上述三处仍写死 3 段。W7 的循环断言因该用例数据只含 3 段 op 而不假。
后果：后来者据注释断言「段数恒为 3」，一旦给 W7 补 progress/quota 用例即假红。
补救：三处措辞改为「卡面可写叶子：3 段（阈值）或 4 段（progress/quota）」。

**F3（CONCERN — 归属待父控制器确认）spec 文件 `tasks.md` 被改动**
位置：`git diff -- .kiro/specs/.../tasks.md` 两个 hunk：新增「3.2 的第六处同类例外」整段；同时改写行「2.1 的第六处例外」，删去原有「已实测排查：`rg -ln 'localeCalls' …` 只命中这一个文件」一句，换成「检索教训」。
问题：`_Boundary` 只列包内路径，不含 spec 文档；实现者回执 `impl-T03.2.md:19` 称「已由控制器追认」。前一处内容与授权一致（`toEqual` 不降级、仅一处），后一处改写了已完成任务 2.1 的注记。
后果：若由实现者所写，属文档面越界；2.1 的那条调查结论被替换后，原检索证据（`localeCalls` 拼写盲区）只剩「教训」侧表述。
补救：父控制器确认归属；若需保留 2.1 的原始调查句，请并回。

**F4（FYI）i18n 顺带清理了 10 个死键**
位置：`git diff -- packages/dsh-cost-panel/src/client/i18n/index.ts` 删除段中的 `settingsTitle` / `settingsHint` / `settingsUnsupportedReason` / `settingsCredentialRefHint` / `settingsCredentialWrite` / `settingsCredentialClear` / `settingsCredentialWriteFailed` / `settingsProviderStatus` / `settingsStatusUsable` / `settingsStatusUnconfigured`。
核对：`git grep <这些名字> HEAD -- packages/dsh-cost-panel` 无输出，即迁移前已零引用；现有 `src` `tests` 亦零引用，`typecheck`/`test` 全绿。
判断：需求 3.1 只要求删壳 chrome 键，这些属无害死键清理，仍在 `src/client/i18n/index.ts` 这一处文件面内，不构成越界；登记以免后续误以为丢键。

**F5（FYI）任务的「`apiKey` 逐字符原文直写」无改造面**
位置：`provider-panel.tsx` 凭据区（`:197-224`）只有只读展示（徽标/来源/掩码/引用名），无密钥输入框；`settings-model.ts:241-243` 明确 `apiKey` / `baseUrl` 不在 diff 覆盖列。
判断：需求 7.5 的实质意图（无跨渲染暂存草稿）已由三件套整体删除达成；「逐字符直写」无对应控件可改，实现者的登记（`impl-T03.2.md:4`）成立。

**SUMMARY**：命门 A–E 与其余七条判据逐项成立，`typecheck` / `test` / 四符号判据独立复跑全绿，4 段叶子用 `commitPath` 的处理经壳实现与 schema `volatile` 声明双向佐证正确；无 Critical / Important 级发现，APPROVED。
