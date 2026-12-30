---
STATUS: DONE
TASK: 1.4
RC: test=1 typecheck=0
EVIDENCE: task-back/impl-1.4.log, task-back/impl-1.4-red.log
---

# 任务 1.4 评审回执

评审对象：`_Boundary: ConfigReaders_`、`_Requirements: 2.4, 3.1, 4.1, 4.2, 4.3, 4.5_`、`_Depends: 1.2_`。改动集为两文件工作区修改（`src/client/components/menu/register.ts`、`tests/client/components/menu/register.spec.ts`，`git diff` +261/−11），`git diff HEAD` 同此，无提交、无未跟踪源码。

## Review Verdict
- VERDICT: APPROVED
- TASK: 1.4
- MECHANICAL_RESULTS:
  - Tests: PASS（独立复跑 `pnpm -C packages/dsh-open-in-editor exec vitest run tests/client/components/menu/register.spec.ts --maxWorkers=1` RC=0，`Test Files 1 passed (1)` / `Tests 23 passed (23)`；同日独立复跑 `pnpm -C packages/dsh-open-in-editor typecheck` RC=0（`tsc --noEmit` 无输出）。全包套件按落盘证据 `task-back/impl-1.4.log` 为 RC=1：37 文件 / 36 通过、678 用例 / 675 通过，3 条红点全在 `tests/client/components/settings/open-in-editor-fields.spec.ts`（字段数 = 2、字段名表、默认值表对齐四键）。该 spec 只 import `FIELDS` / `CONFIG_DEFAULTS` / i18n（第 6–10 行），与本票两文件无引用关系，结构上无法由本票引入；1.3 评审回执同一组 3 条红点、同承接票 3.2 / 3.3，与本票无因果关系。）
  - TBD/TODO grep: CLEAN（两文件 0 命中 TBD / TODO / FIXME / HACK / XXX）
  - Secrets grep: CLEAN（无 api key / secret / token / password / bearer 字面量）
  - Static checks: PASS（证据内 `oxlint --config .oxlintrc.json --format=unix --deny-warnings` 两文件 RC=0、`pnpm check:repo` RC=0「扫描 6 项」；本次独立复跑 typecheck RC=0。新增导入三行全为 `import type`，`@heavenzhen999/dsh-plugin-shared` 已在 `package.json:76` 声明 `workspace:*`，无运行时敏感新依赖、无 type-only 当值使用）
  - Boundary: WITHIN（2 文件：`src/client/components/menu/register.ts` + 其 spec；`src/client/index.ts`、`src/shared/**`、`src/host/**`、两个菜单贡献、`docs/**`、`tasks.md` 零改动）
  - Boundary audit: CLEAN（读面只做形状校验：未把「名册/已安装」过滤（属 1.3 `EditorPreferenceResolver`）搬进读取层，未把设置卡加载/空/错误态、草稿桥、挂载门搬进来；观察源是 design「ConfigReaders → Contracts」第 321 行的显式导出，非为下游方便新造的共享所有权；无新增跨边界隐藏依赖）
  - RED phase: VERIFIED（`task-back/impl-1.4-red.log`；时序：spec mtime 19:36:08 → 红态 `Start at 19:36:19` → 实现 mtime 19:36:38 → 绿态 `Start at 19:36:44`，先测试后实现。红态 `Tests 14 failed | 9 passed (23)`，14 条签名全为 `TypeError: readShowCopyDirectory / readEditorPreferences / settingsObservableSource is not a function`，既有 9 条同批仍绿；绿态 `Tests 23 passed (23)`）
- FINDINGS:
  1. 设计契约逐字对齐：design「ConfigReaders → Contracts」（第 317–321 行）五条签名逐一落地——`readShowMenuItems(scope: SettingsScopeLike | undefined)`、`readWorkspaceMenuConfig(scope: SettingsSnapshotRead)`、`readShowCopyDirectory(scope: SettingsSnapshotRead | undefined)`、`readEditorPreferences(scope: SettingsSnapshotRead | undefined): readonly EditorPreference[]`、`settingsObservableSource(scope: SettingsScopeLike): ContextMenuObservableSnapshot<unknown>`；落点为 `src/client/components/menu/register.ts`，与 File Structure Plan 第 165 行一致。`SettingsScopeLike` 补 `subscribe` 后精确对应宿主 `SettingsScope` 的窄面（`dsh-client-runtime/lib/types/client/contract/settings-scope.d.ts:53-61`：`getSnapshot` + `subscribe`，且注释明确「stable reference until the next change」），交叉验证下契约无误。
  2. 需求逐条有可观察行为与用例承载：2.4「默认开启、仅显式关闭」→ 用例「ready 且字段缺失 → true」「非法布尔按默认开启处理（`'false'` / `0` / `1` / `null` / `{}` / `[]`）」；3.1「默认空数组 + 形状校验」→ 用例「缺 scope / 非 ready / ready 但无值 → 空数组」「值非数组 → 空数组」「合法条目只保留 `{ id, visible }`」「非法条目被过滤」；4.5「缺省/未就绪按默认」→ 两个读取函数的非 ready 组用例（含「不看值」形态：`loading` 下即使配置为关也按开）；4.1/4.2「作用收窄」在读取层的可验证部分成立——`readShowMenuItems` 只读自身键、`readWorkspaceMenuConfig` 返回面仍只含 `enabled`（既有「返回面只含 enabled」用例保持绿）、复制行开关由独立函数读取，三者互不牵连；4.3「变化后按新值生效」→ 观察源用例「subscribe 直通 + disposer 退订」「设置变化 → 观察源触发，按最新快照重新解析开关与偏好」。
  3. 语义细节的读法正确、非机械照抄：`readEditorPreferences` 的 `seen.add(id)` 在字段校验之后，因此「非法首现」不会遮蔽「后现的合法同 id 条目」——与 design 第 307 行「过滤…条目；重复 id 以首次出现为准」的先后语序一致，也避免丢配置；非法条目不产生空壳、结果对象逐项重建（不改写输入，冻结输入用例已证）。
  4. 测试非空架子：删除三个新导出即 14 条全红且既有 9 条仍绿（真实红态）；进一步按变异推理——去掉 `status === 'ready'` 判断会在两个「非 ready」用例红，去掉 `!== false` 会丢「仅显式 false 关闭」判定，`seen` 去重失效会在「重复 id」用例红，返回输入数组本身会在「不返回输入数组本身，也不改写输入」用例红，退订不透传会在「disposer 退订」用例红。
  5. （Suggestion，非阻塞）`EMPTY_EDITOR_PREFERENCES` 是 `Object.freeze([])` 共享单例：类型已是 `readonly`、语义与「默认 `[]`」无偏离，且能挡下游误改；但严格模式下若 2.3 / 3.1 / 3.3 对默认值做 `sort` / `push` / `splice` 会直接抛 `TypeError`。建议下游接线时对返回值取副本（`[...prefs]`），不改本票。
  6. （Suggestion，非阻塞）`SettingsScopeLike` 现含 `subscribe` 后，`src/client/index.ts:42` 的 `SettingsScopeOf<T> = SettingsScopeLike<T> & { subscribe }` 已成恒等交叉，且 `readShowMenuItems` 声明了它从不使用的 `subscribe`（其既有测试第 15–16 行仍用 `as unknown as SettingsScopeLike` 伪造）。这是 design 让 317 行与 321 行共用同一类型名的直接后果，本票照契约实现正确；建议 4.1 接线时顺带收敛 `SettingsScopeOf`，不必在本票越界。
  7. （Suggestion，非阻塞）观察源用例未断言 `source.getSnapshot()` 与 `scope.getSnapshot()` 为同一引用（identity 直通）。宿主契约已保证快照引用稳定，直通即保持，风险为零；补一条 `toBe` 断言可把这条不变式钉住。
  8. （FYI）红态为「导出缺失型」（14 条全 `is not a function`），属新 API 任务的固有形态，能证测试非空转但不能证明断言选得对；断言有效性由发现 4 的变异推理补足。
  9. （FYI）design 组合根节（第 657 行）写「新增内部 `settingsObservableSource(scope)` 适配」，ConfigReaders 契约把它列为 `register.ts` 导出——实现按组件契约落在 `register.ts`；建议 4.1 直接 import 这一份，不在 `index.ts` 另拷适配器，避免同一事实两处（与 `docs/规范维护.md` 的单一事实源口径同向）。
  10. （FYI）`tasks.md` 的 1.4 行仍为 `- [ ]`，按「评审通过后由控制器置勾」的流程位；本次评审未改代码、未改 `tasks.md`、未提交。
- REMEDIATION: 无（Suggestion 项可择期补，或按本回执建议在下游票里顺手收口）
- SUMMARY: 读取层与观察源是设计契约的逐字实现，六条需求在读取层各有可观察行为与用例承载，红绿时序真实、边界与静态门禁干净；全包 3 条红点仍在 `fields.spec`、分属 1.2 扩键遗留并由 3.2 / 3.3 承接，与本票无因果关系。
