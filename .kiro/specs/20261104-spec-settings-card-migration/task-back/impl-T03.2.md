---
STATUS: READY_FOR_REVIEW
TASK: 3.2
RC: 0
EVIDENCE: task-back/impl-T03.2.log
---

## 变更摘要

1. `cost-panel-settings-card.tsx` 整体换面：卡内 `useSyncExternalStore` / `useMemo` 取当前值 / `buildOps` 包装 / `titleKey` / `descriptionKey` / `savedAt`+`setSavedAt`+`onSaved` 三件套与其 `useEffect` 全部删除；改 `SettingsCardShell<ConfigValues>` + `initialDraft={CONFIG_DEFAULTS}`，children 只解构 `{ value, commit, commitPath, commitOps, statusOf, disabled }`，`translate` 用 `useCallback` 包一层、`scope` 缺席 `return null`。
2. `settings-model.ts`：`applySettingsPathOps` 导入与深路径降级分支、**`toShellScope` 整函数**、`clearTransientDrafts`、`CostPanelDraft` / `ProviderEditState` / 五个 `*TextOf` 中间态读点一并删除；`buildOps` → **`buildProviderOps`**（纯 diff，只产 op 列表、不自发宿主），新增 `thresholdOps` / `rawProviderRowOf` / `withProviderRow`；包内 `DEFAULT_*` 镜像改为引用 `src/shared/config.ts`（一份默认值只有一个名字）。
3. 写入口分流：`refreshMs` 单段 → `commit` → `scope.set`；`providers.<id>.<field>` 3 段深路径 → `commitOps(buildProviderOps/thresholdOps)`（阈值，清空即 `unset`）；`quota.*` / `progress.dimension` 4 段叶子 → `commitPath`；行内状态一律按同一路径 `statusOf([...])` 取。
4. `apiKey` 无「逐字符直写」改造面（v0.7.0 起卡面已无密钥输入、凭据走自动发现）：其暂存清理对象随三件套整体消失，即需求 7.5 的清理语义在实时写入下自然不存在。
5. 阈值文本中间态改为输入框本地 `null` 中间态 + **`onBlur` 提交**（非法值不提交、保留输入并给行内提示），不依赖任何写回回调；进度维度的行内反馈在 `fieldset` 内自绘（role 与 `SettingRow` 同口径）。
6. `provider-panel.tsx` props 面改为 `{ row, statusOf, onThreshold, onQuota, onDimension }`，数字行抽 `NumberInputRow`；私有 4 行 `rowStatusTextOf` 与卡体共用一份；`provider-panel.tsx:118` 一带旧「深路径 op 由 `buildOps` 产出」注释同批改写为实时写口径。
7. `i18n/index.ts`：`KEY` 常量对象 + `CostPanelKey = (typeof KEY)[keyof typeof KEY]` + `zh`/`en` 用 `[KEY.x]` 与 `satisfies`；壳 chrome 8 键与保存/放弃类历史键清零，`settingsTitle`/`settingsHint` 并为 `settings.title`/`settings.description`（覆盖通用层占位）。
8. 注册与类型面：`src/client/index.ts:97` 改 `registerPluginLocale(ctx.locale, NS, { zh, en })`（补 `NOOP` disposer）；`settings/register.ts` 的 `configForms.get<ConfigValues>` 与 `isTranslate` 放宽为 `(key: string) => string`；**TS2724（`applySettingsPathOps` 无导出成员）随导入删除消失**，基线 4 处报错归零。
9. 用例 `tests/client/components/settings/settings.spec.tsx` 按实时写入重写（24 条）：`makeScope` 补齐 `mutate`（rc.2 无 `mutate` 时壳落私有 `write`，mock 缺它即恒 `error`），含任务要求的三条——`refreshMs` 改值 `setCalls` +1 / `mutateCalls` 不增、拨到同值不发写、3 段深路径 `['providers', id, field]` 经 `mutate` 到达；另补 `unset`、4 段叶子、行内 `saved`/`error` 两态、`buildProviderOps` 纯函数、键集 `Object.values(KEY)`。
10. **边界例外（已由控制器追认，见 tasks.md 的「3.2 第六处同类例外」）**：`tests/client/client-inject.spec.ts:266` 原断言 `dicts` 逐字等于 `{ zh, en }`，与需求 3.3 的 `registerPluginLocale` 形态直接冲突；只做一处同义改写为 `{ zh: { ...SHELL_TEXT_ZH, ...zh }, en: { ...SHELL_TEXT_EN, ...en } }`（`toEqual` 未降级）+ 一行注释，未动其他断言。

## 证据明细

- 命令 RC 汇总（原始输出见 `task-back/impl-T03.2.log`）：
  - `typecheck`：**RC=0**，`error TS` 计数 **0**（基线 4 处 → 0，含 TS2724）。
  - `test`：**RC=0**，`Test Files 26 passed (26) | Tests 739 passed (739)`。
  - 四符号 `rg`（`src/client/components/settings/`）：**零命中**，退出码 1（注释同词亦已清除）。
  - 附加：`rg 'toShellScope|applySettingsPathOps|clearTransientDrafts|CostPanelDraft|ProviderEditState' src tests` → rc=1；`rg 'scope\.(set|unset|mutate|write)\(' src/client/components/settings/` → rc=1；`rg 'ctx\.locale\.register\(' src tests` → rc=1。
  - 自检（把 3.4 的 lint/fmt 前移到本包先解）：`pnpm lint` LINT=0；`pnpm fmt:check` 本包零命中；`pnpm -C packages/dsh-cost-panel build` BUILD=0（client 半区 import `src/shared/config.ts` 未破纯度门）。
- RED 阶段：基线 `typecheck` RC=2（4 处：3 条旧草稿坐标 + 1 条 TS2724）、`test` RC=1（`34 failed | 805 passed`，旧 Save/draft 套件整体红）；新用例先写后整文件红于 `TypeError: Cannot read properties of undefined (reading 'settingsQuotaRolling')` —— 即 `KEY` 尚未导出，属**正确原因**（非语法错/非无关错）。
- GREEN：`739/739` 全绿；REFACTOR 仅 `oxfmt` 重排与注释措辞（清除注释里的四符号同词命中），复跑三条验收仍 RC=0 / RC=0 / 退出码 1。
- 未触碰：`src/behaviors/config.ts`（1.3 落定，只读 `CONFIG_DEFAULTS`）、`dsh-plugin-shared`、`dsh-ui-plus`、以及并行包的任何文件；未 `git add` / `git commit`。
