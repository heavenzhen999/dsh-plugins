---
STATUS: DONE
TASK: 5.3 注册点与包入口切换
VERDICT: APPROVED
EVIDENCE: task-back/impl-5.3.md ｜ /tmp/t53-red.log、/tmp/t53-green2.log、/tmp/t53-full2.log、/tmp/t53-typecheck2.log、/tmp/t53-fmt2.log、/tmp/t53-lint.log、/tmp/t53-repo.log
---

## 变更摘要

- 本票 6 文件改动（`git diff --name-only`）：`src/client/index.ts`、`settings/register.ts`、`figma-mcp-settings-card.tsx`（仅 `export` 一行）、`tests/client/components/settings/register.spec.ts` 重写，删 `figma-mcp-component-page.tsx` 与其 `.module.css`。`git status --porcelain` 另有未跟踪 `task-back/impl-5.3.md`（交付物）。
- 注册点四必填项逐项对 `BundleConfigPageOptions`：`packageName` = `PLUGIN_PACKAGE_NAME` = `PACKAGE_NAME` = `@heavenzhen999/dsh-figma-mcp`（与 `package.json` 的 `name` 逐字相等）；`namespace` = `NS` = `ENTRY_ID` = `heavenzhen999-dsh-figma-mcp`，严格 ≠ 包名；`fields` = `FIELDS` 恰一项 `ENABLED_FIELD`（`kind:'boolean'`、`field:'enabled'`、`defaultValue:true`，与 `CONFIG_DEFAULTS`、zod `.default(true)`、票面三处口径一致）；`card` = 5.2 的 `FigmaMcpSettingsCard`。
- `inject` = `['locale','slots','configForms']` 恰三项含 `slots`；共享实现经 `ctx.slots.inject/register` 落注册项、经 `ctx.configForms?.get(namespace)` 取 scope，两个服务都在 `inject` 内，`registerBundleConfigPage(` 在 `src/client` 恰 1 处（`register.ts:51`）。
- 三条零命中的检索面按票面口径限 `packages/dsh-figma-mcp/src/client`：`component-page` / `plugins.row.config` / `registerRowConfigPage` 各 0 命中（`rg -c` RC=1）；全仓 `registerComponentPage`、`FigmaMcpComponentPageDeps` 零命中。
- `index.ts` 行槽七处陈述（设计 :159 点名的 `:32`、`:9-19`、`:38`、`:40`、`:52`、`:62`、`:74-77`）整体改写为整包槽口径，文件内 `行槽` / `row.config` / `组件页` 零命中，无新旧并存；取数面单例与 `getApi` 随组件页退场。
- 判定：本票验收口径全部成立，无阻断项；`check:repo` 与 `fmt:check` 的两处红均非本票引入，按既有承接安排处理（见下）。

## 证据明细

### 机械检查

| 项 | 命令 / 依据 | 结果 |
| --- | --- | --- |
| 回归安全 | 读 `/tmp/t53-full2.log`（15:40:12，晚于末次改动 15:40:04） | RC=0，`18 files / 466 tests` 全过 |
| 本票用例 | 读 `/tmp/t53-green2.log` | RC=0，`4 passed` |
| RED | 读 `/tmp/t53-red.log` | RC=1，4 条全 `AssertionError`（行槽 vs 整包槽 ×2、`FIELDS` undefined、`inject` 两项），无收集期失败 |
| 类型检查 | 读 `/tmp/t53-typecheck2.log` | RC=0 |
| 静态检查 | 读 `/tmp/t53-lint.log`（0 字节） | RC=0 |
| TBD/TODO/FIXME/HACK/XXX | 四个改动文件 `rg` | 0 命中（RC=1） |
| 硬编码密钥 | 同上 | 0 命中（RC=1） |
| 边界 | `git diff --name-only` 与 `_Boundary: figma package entry / settings register / tests_` | WITHIN；`figma-mcp-settings-card.tsx` 仅加 `export`（见 FYI-2） |
| 边界审计 | 依赖方向 | CLEAN：注册点由「组件页 + 取数面座位」改为「卡 + 字段表」，入口删掉 `card-api` 依赖，无新增隐藏耦合 |
| RED 阶段 | 落盘 `/tmp/t53-red.log` + `impl-5.3.md` EVIDENCE 行 | VERIFIED |

### 六处重点核对

1. **零命中检索面**：`rg -c '<term>' packages/dsh-figma-mcp/src/client` 三项各 RC=1（0 命中），面未扩大未缩小。
2. **四必填项**：见变更摘要；`namespace` 用 `NS`（= `ENTRY_ID`），`packageName` 用 `PLUGIN_PACKAGE_NAME`（= npm 包名），两者不同名且槽 key 逐字等于包名，与 shared 文件头契约一致；`fields` 恰一项、布尔、默认 `true`。`register.spec.ts` 以字面量钉住 `key`/`locale` 与「`locale` ≠ 包名」，以 `params` 段开关 `aria-checked="true"` 钉住字段默认值经注册器投影到卡（回退分支 `defaultValuesOf(fields)` 派生，`fields: []` 会使该断言变红，故该断言对字段表有实际约束力）。
3. **`inject` 恰三项含 `slots`**：`['locale','slots','configForms']`；代码内 `ctx.locale`（字典）、`ctx.slots`（共享注册器）、`ctx.configForms`（共享取 scope）三个访问面都在数组内，无「访问了未声明服务」的 fiber 运行时抛错面。
4. **删文件无悬空引用**：全仓 `component-page` 仅剩 `packages/dsh-plugin-shared/README.md` 3 处（`:59`、`:78`、`:89`）与 `docs/todo/20261126-配置聚合待迁移.md` 2 处（`:83`、`:98`）；figma 包内 `src` / `tests` / stub / 注释零命中，无残留 import。上述 5 处是**文档路径引用**，且被设计 :146（逐行点名 `:59`/`:78`/`:89`）与 tasks 8.2（逐份点名该 README「六处」与该 todo「两处」）显式登记为票 8.2 收口，属计划内中间态，不构成 5.3 的阻断。
5. **行槽陈述**：设计 :159 的七处逐处改写，`index.ts` 全文无 `行槽` / `plugins.row.config` / `组件页` / 取数面单例残留；注释与代码同口径（`plugins.bundle.config`、槽 key = 包名、命名空间 = `NS`）。
6. **`tests/tools/index.spec.ts` 的 fmt 红归属**：不在本票 `git diff --name-only`（6 文件不含它）；该文件末次改动是 `758186dc`（票 4，`git log -- packages/dsh-figma-mcp/tests/tools/index.spec.ts`），且漂移点正是该提交新增的 `listeners.set(event, (...).filter(...))` 一行（/tmp 副本 `oxfmt` 后 diff 仅此 1 hunk，`/tmp/rev53-fmtdiff.log`）。**判定：非本票阻断**——本票文件 `oxfmt --check` 零差异（`/tmp/t53-fmt2.log` 仅剩该文件），5.3 验收口径只要求 test + typecheck 全过；但它是本批既有缺陷（票 4 用 `--no-verify` 提交时跳过 `fmt:check`），`fmt:check` 是 `scripts/lib/gates.mjs` 的 9 项门禁之一，**必须留到 5.4 收口前修掉**（`oxfmt packages/dsh-figma-mcp/tests/tools/index.spec.ts` 一把），否则 9.1 的 `pnpm check:all` 无法 GO。

### FINDINGS

1. **FYI** — 文档面残留 `component-page` 5 处（shared README ×3、docs/todo ×2）：已由设计 :146 与 tasks 8.2 逐行承接，本票不改，不判 violation。
2. **FYI** — `check:repo` 6 条 `R-2-CM-SHARE-4`（`/tmp/t53-repo.log`）：其中 2 条（`PLUGINS_ROW_CONFIG_SLOT` 消费方为「无」、`registerBundleConfigPage` 消费方加 figma）由本票导入面变化触发，4 条为 5.2 起既有；六条全在 `packages/dsh-plugin-shared/README.md`，设计 :146 明确「漏这两处 `check-repo` 必红」并交 8.2，与中间提交 `--no-verify` 惯例一致，非本票阻断。
3. **Suggestion** — `figma-mcp-settings-card.tsx` 的 `ENABLED_FIELD` 由 `const` 改 `export const`（一行）技术上触及 5.2 的文件面，理由成立（注册表与卡共用标签键与默认值单一真源，避免两份字面量漂移），卡本体零改动；建议后续让「注册字段表取自卡内常量」成为显式约定，避免下次被当作越界。
4. **Suggestion** — `src/client/i18n/index.ts` 头部仍有 3 处「组件页」措辞（含「组件页无字段、无保存」），已被 5.2/5.3 证伪；该文件属票 5.1 文件面、不在本票边界，建议随 8.2 的「三类陈述零命中」一并改写（实现者已列为 CONCERN，判断正确）。
5. **FYI** — 已删除的「同 ctx 同包重复注册返回同一 disposer」用例由 shared `plugins-config-slot.spec.ts:196` 覆盖，本票删去不造成覆盖面净损失；视图两分支（`page` 四处段位 / `summary` 只一行）仍由 `register.spec.ts` 断言。

### REMEDIATION

无（APPROVED）。非阻断整改建议：5.4 收口前跑一次 `oxfmt packages/dsh-figma-mcp/tests/tools/index.spec.ts` 清掉票 4 留下的 `fmt:check` 红；8.2 按设计 :146 收口 shared README 六处与 docs/todo 两处。
