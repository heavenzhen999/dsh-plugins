STATUS: DONE
TASK: 2.1
RC: 0
EVIDENCE: task-back/impl-2.1.md

## 变更摘要

- 新增 `packages/dsh-cost-panel/src/behaviors/storage-domain.ts`：领域常量（`COST_PANEL_DOMAIN_NAME = 'cost_panel'`、`COST_PANEL_DOMAIN_VERSION = 1`、`STATE_TABLE = 'state'`、`STATE_KEY = 'current'`）、zod 记录 schema（实例 / 路由 / 状态）、类型 `CostPanelDomainState`、写入前与导入前共用校验入口 `parseCostPanelDomainState()`、领域声明 `costPanelDomainSpec`（`defineDomain` + `domainTable<typeof STATE_KEY, CostPanelDomainState>`，未声明 `invalidRecords`，存量非法即拒绝打开）。
- 记录语义镜像 `behaviors/config.ts` 既有实例/路由字段：`label` 默认 `''`、`sourceProviderId` 非空、`kind` / `window` / `limitMode` 枚举、三窗口阈值默认且 `0..100`、`window` 默认 `both`、`reasoningEffort` 可选、条目数组顺序与 `limitModeByInstance` 的孤儿键原样保留；未知键按 zod 默认剥离。三态：`configProviders` / `route` 都是**无默认值的 optional**——字段缺失保持缺失（不填默认值），`[]` / 空映射原样保留，与已有数据在类型与运行期均区分。
- 新增 `packages/dsh-cost-panel/tests/behaviors/storage-domain.spec.ts`（12 例，RED→GREEN 自验）：**归属任务 2.4 的正式单测**（design 的 `tests/behaviors/storage-domain.spec.ts` 首组「schema/常量」），2.4 在同一文件上扩展生命周期与写入语义；本任务只落这一组，未另建测试文件、未触碰 2.2/2.3 的行为。
- 依赖补齐（任务书授权项）：`packages/dsh-cost-panel/package.json` 增 `devDependencies["@deepseek-ai/dsh-storage"] = "0.2.2-rc.5"` 并更新 `pnpm-lock.yaml`。理由：宿主 `@deepseek-ai/dsh-storage-domain` 的运行时 `lib/*.js` 直接 import 该 peer，未安装时实测 `ERR_MODULE_NOT_FOUND: Cannot find package '@deepseek-ai/dsh-storage'`；只影响本包测试/构建解析，不新增其它依赖。**FILES_CHANGED**：`src/behaviors/storage-domain.ts`、`tests/behaviors/storage-domain.spec.ts`、`package.json`、`pnpm-lock.yaml`。
- 未改 `tasks.md`、未建提交；未落 lifecycle（2.2）/写入链（2.3）/写面/投影/组合根；未改任何规则面文件（`docs/standards/**`、`scripts/**`）。

## 门禁处置（已按裁决落地）

- 事实：`R-1-HS-CFG-1` 的落点判据① 按字面 `/z\.object\(/` 匹配，主体却是 `Config` schema（schemastery）；本文件的 zod 记录 schema 由 design 明确落在 `behaviors/storage-domain.ts`（design.md:123、298、571），此前本包 `src` 无 zod 使用，故是该判据首次误报。
- 处置（按裁决选 ② 变体）：zod 改为具名别名 `import { z as zod } from 'zod'`，文件内全部调用改 `zod.xxx(`（含 `zod.infer`，语义等价）；文件内加一行说明该别名的原因与归属。**不改 `scripts/check-repo.mjs`、不改 `docs/**`**，领域/schema 语义零变化。
- 后续建议（规则面，另立 spec）：把判据① 收窄为「只在值导入 `@deepseek-ai/schemastery` 的文件内判 `z.object(`」，届时可去掉本文件的别名与说明，恢复 `z.` 调用。

## 证据明细

| 命令（仓根） | 退出码 | 结果 |
| --- | --- | --- |
| `pnpm -C packages/dsh-cost-panel exec vitest run tests/behaviors/storage-domain.spec.ts --maxWorkers=1`（RED，实现前） | 1 | `Cannot find module '../../src/behaviors/storage-domain.ts'`（Test Files 1 failed, no tests） |
| 同上（GREEN，实现后） | 0 | 12 tests passed |
| `pnpm -C packages/dsh-cost-panel typecheck` | 0 | 无诊断 |
| `pnpm -C packages/dsh-cost-panel test` | 0 | 87 files / 1936 tests passed |
| `pnpm -C packages/dsh-cost-panel build` | 0 | lib 与 client 产物构建完成 |
| `node scripts/check-repo.mjs` | 0 | check:repo 通过（25 段 / 9 包） |
| `pnpm fmt:check` | 0 | 768 files 全部符合格式 |
| `pnpm exec oxlint <两个新文件>` | 0 | 0 warnings / 0 errors（2 files / 119 rules） |

原始输出见 `task-back/impl-2.1.log`（各命令落盘日志的尾部与退出码）。

### 覆盖与边界核对（2.1 可观察完成条件）

- 「领域声明可被宿主 `defineDomain` 接受且域名符合宿主命名约束」：`defineDomain` 在模块加载即校验名称/版本，测试用宿主真实 `UNIT_NAME_RE` 断言 `cost_panel` 合法，且 spec 只声明 `state` 一张表（`Object.keys(tables) === ['state']`）。
- 「非法实例/路由记录被校验拒绝」：缺 `id`、`kind` 非枚举、`sourceProviderId` 空串、阈值 `-1` / `101`、`window` 非枚举、`limitMode` 非枚举、条目缺 `instanceId` 各有用例，全部 `parse` 抛错。
- 「缺失 / `configProviders: []` / 已有数据在类型与运行期均保持区分」：缺失字段解析结果里无该键（`Object.hasOwn` 为 false），`[]` 解析后键存在且值为空数组；类型上两字段均为 `?: … | undefined`，无默认值填充。
- 「合法记录可往返解析，字段顺序/数组顺序不丢失」：两次 `parse` 结果深等，实例与条目数组顺序、限制模式键序均保持。
- 写入前/导入前共用入口：`parseCostPanelDomainState()` 单点（design 的 `stateSchema` 语义），2.2 打开导入与 2.3 写入前校验都走它；非法形状抛 zod 错误（`issues[].path` 可直接映射领域错误 / `write-failed`）。
