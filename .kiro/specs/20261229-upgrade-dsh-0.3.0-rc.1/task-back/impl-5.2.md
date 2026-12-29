# impl-5.2 清理共享包旧槽位常量与类型导出

- 任务：5.2（_Boundary: ClientRuntimeSurface_；_Requirements: 3.4, 4.5_）
- 规格：`.kiro/specs/20261229-upgrade-dsh-0.3.0-rc.1`（requirements 3.4 / 4.5；design「Client / ClientRuntimeSurface」、「File Structure Plan / New Files、Modified Files」）
- 日志：`task-back/impl-5.2.log`（全部命令输出，含 RED / GREEN / 门禁 / 第二轮登记维护）
- 未创建提交；未改 `tasks.md`、`package.json`、`pnpm-lock.yaml`

## Task Brief

- 验收：共享包不再导出 `SETTINGS_PLUGIN_ITEM_SLOT` / `SettingsPluginItemOwnerProps`；`slot-names.ts` 只剩 12 条官方槽名；`src/client/contracts/settings-slot.ts` 删除；共享包测试断言 12 条集合；全仓源码、测试与清单无旧标识 / 旧座位镜像残留；配置页仍走 `plugins.bundle.config`。
- 完成定义：`src/client/contracts/slot-names.ts`、`src/client/index.ts`、`src/client/contracts/settings-slot.ts`（删除）、两个 spec 断言更新；共享包 typecheck 与 test RC=0。
- 设计约束：删除的是常量 / 类型 / 镜像导出三件套，不新增桥接层；`registerBundleConfigPage` 与 `ConfigSlotContext` 结构面不动。
- 验证：`pnpm -C packages/dsh-plugin-shared typecheck`；`pnpm -C packages/dsh-plugin-shared exec vitest run --maxWorkers=1`；`rg` 扫描；`node scripts/check/{r-pkg,r-client,r-code,r-docs}/index.mjs`、`node scripts/check/r-gov/index.mjs R-GOV-RULE-CASE-FILE`。

## RED（先改测试、后改实现）

1. 仅改两个 spec 到 12 条集合（`12 个槽名两两不同`、`槽名模块只导出这 12 条常量`、`client 入口只导出当前 12 条槽名常量`）。
2. `pnpm -C packages/dsh-plugin-shared exec vitest run tests/client/contracts/slot-names.spec.ts tests/client/contracts/client-entry.spec.ts --maxWorkers=1` → RC=1，2 失败：
   - `AssertionError: expected [ 'CONTEXT_MENU_ICON_SLOT', …(12) ] to deeply equal [ 'CONTEXT_MENU_ICON_SLOT', …(11) ]`（两处，源模块仍导出旧常量）。
3. 改前全仓扫描（packages/，非 md）残留：`slot-names.ts:7-8` 常量 + 座位注释、`settings-slot.ts` 全文件、`index.ts:45-46` 导出与注释。

## GREEN

- `pnpm -C packages/dsh-plugin-shared typecheck` → RC=0
- `pnpm -C packages/dsh-plugin-shared exec vitest run --maxWorkers=1` → 22 文件 / 322 用例全通过，RC=0（原 323 例，删除旧常量取值用例 1 条）
- 扫描 `packages/`（`-g '!*.md'`）：`SETTINGS_PLUGIN_ITEM_SLOT|SettingsPluginItemOwnerProps|settings\.plugin\.item|settings-slot|slot-contract` → 0 命中（RC=1）
- `find packages` 无 `slot-contract.ts` / `settings-slot.ts`
- 配置页面未动：`src/client/behaviors/plugins-config-slot.ts:72,75` 仍 `ctx.slots.inject(PLUGINS_BUNDLE_CONFIG_SLOT, …)`；9 个包的 `register` 仍经该注册器

## 变更文件

- `packages/dsh-plugin-shared/src/client/contracts/slot-names.ts`：删常量与座位注释；头部 13 条 → 12 条；`SIDEBAR_FOOTER_ACTION_SLOT` 注释去掉已删 `slot-contract.ts` 指称
- `packages/dsh-plugin-shared/src/client/index.ts`：删 `settings-slot.ts` 导出行，槽名注释改为「12 条上游官方槽名」
- `packages/dsh-plugin-shared/src/client/contracts/settings-slot.ts`：删除
- `packages/dsh-plugin-shared/tests/client/contracts/slot-names.spec.ts`、`client-entry.spec.ts`：集合 13 → 12，删旧常量断言
- `packages/dsh-plugin-shared/README.md`、`README.en.md`：仅删旧槽位条目（导出使用方清单行、`SETTINGS_PLUGIN_ITEM_SLOT` 消费位条目、「十二条官方槽名」表述）；版本区间等其余文档同步留 5.3
- `scripts/check/r-pkg/r-pkg-mirror-register.mjs`：按父级裁决删除登记清单中 `**文件**：client/contracts/slot-contract.ts` 的整条（文件 / 为什么不能进共享包 / 移除条件 / 伴随断言四字段）。依据是该规则自身条款「不再构成多包逐字镜像的登记项必须删除」：镜像文件已由已提交的 4.3 / 4.5 / 4.7（`06d54a3` / `95e4ad9` / `6126912`）删除，`git ls-files 'packages/*/src/client/contracts/slot-contract.ts'` 为 0 条。只删登记项，未改条款、判据与其它登记项（`slot-seat` 仍为受支持的伴随断言类型）

## 门禁（第二轮，全部 `node scripts/check/...` 直跑）

| 命令 | RC | 说明 |
| --- | --- | --- |
| `node scripts/check/r-pkg/index.mjs` | 0 | `check:pkg通过（扫描 25 项）`；删除登记项前该检查报 1 处 `R-PKG-MIRROR-REGISTER` |
| `node scripts/check/r-client/index.mjs` | 0 | 8 项通过 |
| `node scripts/check/r-code/index.mjs` | 0 | 3 项通过 |
| `node scripts/check/r-docs/index.mjs` | 0 | 12 项通过 |
| `node scripts/check/r-gov/index.mjs R-GOV-RULE-CASE-FILE` | 0 | 规则负例 109 个文件通过 |
| `pnpm check:repo` | 0 | 6 项通过（第一轮） |
| `pnpm fmt:check` | 0 | 1064 文件格式通过 |
| 锁文件 | 未变 | `git diff --stat pnpm-lock.yaml` 为空，check 系列未触发自动安装 |

## 边界与遗留

- 未扩到行为改动；`settings.plugin.item` 仍以规则载体 / 历史文档 / 待 5.3 同步的文档形式出现：`scripts/check/r-client/r-client-slot-contract-file.mjs`、`scripts/oxlint-plugin-dsh/r-client-slot-constants.mjs`、`scripts/rule-cases/r-client-slot-contract-file.cases.mjs`、`docs/standards/07·08`、`docs/limits/plugin-shared.md`、`docs/projects/internal-contracts/*`、`docs/todo/*`、`THIRD-PARTY-NOTICES.md:55`。其中 limits / internal-contracts / 包 README 属 5.3（DocsSync）；`R-CLIENT-SLOT-CONTRACT-FILE` 判据因无镜像文件而空跑（`check:client` 通过），其去留随规则面另议；`THIRD-PARTY-NOTICES.md` 属发布面，归属待父级裁决。
