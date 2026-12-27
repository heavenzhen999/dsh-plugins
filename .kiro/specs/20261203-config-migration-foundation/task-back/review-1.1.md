---
STATUS: APPROVED
TASK: 1.1
RC: 0
EVIDENCE: task-back/impl-1.1.log
---

## 变更摘要

- 判定 APPROVED：任务 1.1 的可观察完成项全部成立，未发现功能破损、越界或无效验证；无 Important/Critical 发现。
- 新槽常量 `PLUGINS_BUNDLE_CONFIG_SLOT = 'plugins.bundle.config'` 落于唯一字面量落点并从共享包 client 入口转出；旧子槽常量未动。
- 两处计数与真值一致：`slot-names.ts` 12 条常量（头注释 12）、`index.ts` 官方槽名块 9 条（注释 9）。
- 注册入口四件事收敛在 `registerBundleConfigPage`：`configForms.get(namespace)` → `new SettingsFormModel` → 包装成 `{state,actions,t}` → `slots.inject(PLUGINS_BUNDLE_CONFIG_SLOT, slots.register)`；槽 key 取包名、取数与 `locale` 取命名空间，映射只出现在该函数内。
- 注册项只含 `name` / `key` / `locale`，无 `order` / `priority`；同 ctx 同包重复注册由 `WeakMap` 早退幂等，stub 按宿主 keyed 语义对同 key 抛错，证明去重责任确实在注册器。
- 剩余三条为 Suggestion（README 第三处计数仍少 2 条、`ConfigFieldKind` 注释称八形态实为 7、不可用态空实现需 1.2 替换），不阻塞。
- 未重跑门禁：实现者证据晚于最后一次代码改动（见证据明细 1），按「新鲜」判据直接采信。

## 证据明细

1. **证据新鲜度**（决定采信而不重跑）
   - 改动文件 mtime：`plugins-config-slot.ts` / 其 spec / `tests/stubs/ui-primitives.ts` = 12:07:16；`README.md` = 12:07:33；`impl-1.1.log` = 12:08:43（`stat -f '%Sm'`）。
   - 日志末段 `=== FINAL GATE retry: pnpm check:all ===`（第 1121 行）晚于上述全部改动；其 `test` 段（第 1165 行起）在第 1190-1191 行给出 `tests/client/behaviors/plugins-config-slot.spec.ts (5 tests)`、`Test Files 18 passed (18)`、`Tests 185 passed (185)`；第 2087-2091 行 `ok typecheck` / `check:all 通过（9 项）`。故代码在证据产生后无改动，按 session-hygiene §2 与 kiro-heaven-custom「新鲜」判据采信，未重跑。
2. **新槽常量值**：`packages/dsh-plugin-shared/src/client/contracts/slot-names.ts:21` = `'plugins.bundle.config'`；与宿主声明一致：`~/Workspaces/deepseek-harness/packages/client/ui-plugin-manager/src/client/slot-contract.ts:159`（`kind: 'keyed'; scope: 'root'`），宿主用例同目录 `config-ledger.ts:61` 以 `options.key` 登记。
3. **导出面**：`src/client/index.ts:32-45` 的 re-export 块含该常量（块内 9 名）；注册入口与类型在 `index.ts:46-60` 转出；验收断言见 `tests/client/behaviors/plugins-config-slot.spec.ts:197-201`（`client.PLUGINS_BUNDLE_CONFIG_SLOT` 与 `typeof client.registerBundleConfigPage`）。
4. **计数真值（数出来的，不看注释）**：`grep -c 'export const ' slot-names.ts` = 12，逐条列名 12 条（含新常量），头注释第 2 行「12 条」；`index.ts` 块内名字 9 个（CONVERSATION ×6 + SIDEBAR ×2 + PLUGINS_BUNDLE ×1），注释「上游官方 9 条…本仓自持的 3 条」与 12-3=9 自洽。第三处计数 `README.md` 的「七条上游官方槽名」实测应为 9 条（漏 `CONVERSATION_INPUT_LEFT_SLOT`、`CONVERSATION_CHAT_TEXT_INTERACTION_SLOT`）——该行改动前即漏 2 条（原「六条」），本次 6→7 未纠错，非本票引入的新错误，记 Suggestion。
5. **四件事与单点映射**：`behaviors/plugins-config-slot.ts:152-181`——第 161 行 `ctx.configForms?.get(namespace)`、第 162 行 `new SettingsFormModel(scope, hostFieldSpecsOf(fields))`、第 163 行 `makePageComponent`、第 164-174 行 `inject(PLUGINS_BUNDLE_CONFIG_SLOT, () => register({name,key:packageName,locale:namespace}, page))`。包装组件（第 239-291 行）只接收 `scope` 与 `model`，不再出现包名/命名空间；全仓 `grep 'plugins.bundle.config' packages/*/src` 仅命中 `slot-names.ts`（字面量）与该文件/`index.ts` 注释。
6. **`t` 座位链路**：宿主仅在注册项声明 `locale` 时合成 `t` 且「rendering requires an installed locale face」（`~/Workspaces/deepseek-harness/packages/client/ui-slots/src/index.ts:881-884`）；三包的字典 NS 与配置命名空间确为同一常量（`dsh-cost-panel/src/client/i18n/index.ts:25`、`dsh-open-design-mcp/src/client/i18n/index.ts:38`、`dsh-session-notification/src/client/i18n/index.ts:28`，cost-panel 注册点 `settings/register.ts:96` 亦用同一 `NS`），故 `locale: options.namespace` 成立，非静默替换。
7. **无排序字段**：注册元数据字面量仅 `name` / `key` / `locale`（第 165-171 行），全文无 `order` / `priority` 字段（仅第 10 行注释提及「不带」）；测试第 124-125 行以 `Object.hasOwn` 双向断言。
8. **幂等**：第 143 行模块级 `WeakMap<ConfigSlotContext, Map<string, dispose>>`，第 158-159 行早退返回既有 disposer；测试第 130-145 行断言条目数 1 且 `configForms.get` 只调用一次；测试桩第 79-86 行按平台语义对同 key 第二条注册抛错，故测试不是靠宿主吞掉重复而通过的。
9. **测试证明行为而非脚手架**：删 `key` → 第 122 行红；改取数命名空间 → 第 127 行红；删 `locale` → 第 123 行红；删去 `group`/`readonly` 过滤 → 第 161 行红；删幂等 → 桩抛错。模型由 `tests/stubs/ui-primitives.ts` 替身承接（该包 `lib` 带 CSS，vitest alias 指向替身，仓内既有约定），`bind<S>` / `shell` / `actions` / `field` / `dispose` 与真实 d.ts 同形（`node_modules/@deepseek-ai/dsh-client-ui-primitives/lib/types/settings-form/form-model.d.ts:150-229`），store 的 `getSnapshot` / `subscribe` 为闭包（`~/Workspaces/deepseek-harness/packages/client/store/src/index.ts:130-134`），`useSyncExternalStore` 传裸方法无 `this` 丢失风险。
10. **RED 证据**：`impl-1.1.log:8` 起 `=== RED: …`，第 44-45 行 `Cannot find module '../../../src/client/behaviors/plugins-config-slot.ts'`，第 59-60 行 `expected undefined to be 'plugins.bundle.config'`，第 79-80 行 `Test Files 2 failed | 16 passed (18)` / `Tests 1 failed | 179 passed (180)`——失败原因与本任务新增面直接相关，非无关红。
11. **占位符与密钥**：对 7 个改动文件 `grep -E 'TODO|FIXME|TBD|HACK|XXX|sk-[A-Za-z0-9]{10}'` 零命中；`configForms` 依赖已在包 `package.json`（`^0.1.7-rc.1`，dependencies 与另一处声明各一行），无新增未声明运行时依赖。
12. **边界与越界口径**：改动全部在 `packages/dsh-plugin-shared`（`git status --porcelain` 的 5 改 2 新）；未触聚合 Tab、席位模块、`docs/standards/**`、`scripts/**`。`_Boundary` 的 `registerBundleConfigPage` 与 `PLUGINS_BUNDLE_CONFIG_SLOT` 均已落地。摘要视图未实现（合规）；`UNAVAILABLE_STATE` / `UNAVAILABLE_ACTIONS`（第 114-128 行）是注册期 `configForms` 缺失时的最小守卫（否则无法构造模型），不是 1.2 的「按字段默认值渲染 + 范围说明」，按任务口径不计缺失，但需 1.2 替换该分支，勿并行第二份不可用态。
13. **未覆盖项（均非本票要求）**：返回的 disposer 无测试（不可观察完成项）；`pnpm install --frozen-lockfile` 证据在日志首 5 行（`Scope: all 10 workspace projects` / `Already up to date` / `Done in 274ms`），未打印 `RC=`；`task-back/` 尚为未跟踪目录（由控制器在提交时纳入 `.md`）。

### 发现（按严重级别）

- Suggestion 1：`packages/dsh-plugin-shared/README.md` 的「上游官方槽名常量表」行写「七条」，而 `slot-names.ts` 现有 9 条官方槽名常量；该行改动前已漏 2 条，本次扩写未纠。建议改成「九条」并补齐 `CONVERSATION_INPUT_LEFT_SLOT` / `CONVERSATION_CHAT_TEXT_INTERACTION_SLOT`，或删掉具体条数只保留「唯一字面量落点」。
- Suggestion 2：`plugins-config-slot.ts:31` 注释「八种字段形态（需求 8.1）… / 不可用态」与 `ConfigFieldKind` 的 7 个取值不符（design §304 同为 7；不可用态是 `disabledReasonKey` 叠加态）。建议注释改为「七种形态 + 不可用态叠加」。
- Suggestion 3：不可用态由空动作 + `{}` 取值承接（第 114-128 行、第 244-253 行），与 1.2 的「默认值 + 范围说明」是两套口径；1.2 落地时必须替换而非并存。
- Suggestion 4（证据形态）：`pnpm install` 只留了完成行未留 `RC=`；下次预检按门禁形态 `<cmd> > log; echo RC=$?` 落盘。
- FYI：包装组件与文件划分是 `behaviors/plugins-config-slot.ts` 内的 `BundleConfigPage`，design §130/§146 规划的是 `settings/plugin-config-page.tsx` 的 `PluginConfigPage`；本票「一个注册入口完成四件事」要求如此，1.2 承接时应迁出而非原地再加一层。
