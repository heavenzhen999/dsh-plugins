---
STATUS: APPROVED
TASK: 2.1
RC: 0
EVIDENCE: task-back/impl-2.1.md
---

## 变更摘要

- 结论 APPROVED（无阻塞项）。新增 `src/behaviors/storage-domain.ts` 与 `tests/behaviors/storage-domain.spec.ts`，改 `package.json` / `pnpm-lock.yaml`。
- 领域身份与 design 逐字一致：`COST_PANEL_DOMAIN_NAME = 'cost_panel'`（匹配 `UNIT_NAME_RE`）、`COST_PANEL_DOMAIN_VERSION = 1`、`STATE_TABLE = 'state'`、`STATE_KEY = 'current'`、单表声明、无 `invalidRecords`（默认 open 拒绝 `invalid-record`）。
- 三态语义成立：`configProviders` / `route` 均无 `.default()`，`{}` 解析结果无该键（`Object.hasOwn` false），`[]` / 空映射与已有数据各自保留；类型亦为 `?: … | undefined`。
- 字段语义镜像 `behaviors/config.ts` 既有 schema：`label` 默认 `''`、`sourceProviderId` `min(1)`、`kind`/`window`/`limitMode` 封闭枚举、三窗口阈值默认且 `0..100`、`reasoningEffort` 可选、孤儿限制模式键原样保留、未知键剥离；同一份 schema 兼任 `domainTable` 值 schema 与类型推断来源。
- 校验入口 `parseCostPanelDomainState()` 单点；非法形状抛 ZodError（`issues[].path`），2.2/2.3 可映射 `invalid-record` / `write-failed`。
- 独立复跑（当前树、全绿，见证据明细）：typecheck / 全包 test（87 文件 1936 用例）/ build / `node scripts/check-repo.mjs` / `pnpm fmt:check` / oxlint / `pnpm install --frozen-lockfile` 全 RC=0。
- 依赖补齐确属必要：宿主 `dsh-storage-domain` 的 `lib/index.js:2` 值导入 `@deepseek-ai/dsh-storage`，其 `peerDependencies` 精确要求 `0.2.2-rc.5`，未安装时模块加载即失败；lockfile 变动仅 1 个包条目 + 1 个 snapshot + storage-domain 快照重键，无版本漂移。
- `import { z as zod }` 为同一对象与类型命名空间（运行期由测试实证），未改规则面（`scripts/**`、`docs/**` 零改动）。

## 证据明细

### 机械检查（在 worktree 内对该任务自跑，均落盘 `/tmp/r21/*.log`）

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 回归安全 | `pnpm -C packages/dsh-cost-panel test --maxWorkers=1` | RC=0；`Test Files 87 passed` / `Tests 1936 passed`（含新增 12 例） |
| 类型 | `pnpm -C packages/dsh-cost-panel typecheck` | RC=0，无诊断 |
| 构建 | `pnpm -C packages/dsh-cost-panel build` | RC=0（host + client 产物完成） |
| 仓库门禁 | `node scripts/check-repo.mjs` | RC=0（25 段 / 9 包），`R-1-HS-CFG-1` 零命中 |
| 格式 | `pnpm fmt:check` | RC=0（768 files） |
| 静态抽查 | `pnpm exec oxlint <两个新文件>` | RC=0，0 warnings / 0 errors |
| 依赖面 | `pnpm install --frozen-lockfile` | RC=0，`Lockfile is up to date`（package.json 与 lock 自洽） |
| 占位标记 | `grep -nE 'TBD\|TODO\|FIXME\|HACK\|XXX'` 两个新文件 | CLEAN |
| 密钥 | `grep -niE 'api[_-]?key\|secret\|token'` 两个新文件 | CLEAN（无命中） |

### 独立核实要点（不采信实现者自述）

- **diff 面**：`git status --porcelain` 只有 `M packages/dsh-cost-panel/package.json`、`M pnpm-lock.yaml`、两个新文件、`task-back/impl-2.1.md`；未提交、未改 `tasks.md`、未碰规则面。
- **design 逐字核对**：`design.md:297`（四个常量）、`:298`（schema 语义清单）、`:571-574`（Data Contracts 写入前校验 schema）、`:538-560`（Data Models 三态与单记录布局）、`:104-113`（Technology Stack：domain `cost_panel` v1 / 单表 `state` / 键 `current` / zod 4.6.6）、`:115-165`（File Structure Plan 的两个文件路径）全部对得上。
- **宿主 API 核对**：`domainTable<K,V>(schema: ZodType<V>)`、`defineDomain<S extends DomainSpec>(spec: S)` 签名（`lib/types/spec.d.ts`）与调用一致；`layout` 缺省 `single`、`invalidRecords` 缺省即 open 拒绝，正合 design「不启用备份跳过」。
- **既有 schema 对拍**（`src/behaviors/config.ts:72-102`）：实例/路由逐字段等价——含 `thresholds` 三数与 `entries`/`limitModeByInstance` 的默认口径；`zod.enum` 与 schemastery 的 `union(const)` 同为封闭集，无放宽。
- **类型可赋值性**：`ChannelId = string`、`ReadingSchemeId = PanelProviderId`，schema 推导出的实例/路由形状可直接赋给 `ConfigProviderInstance`/`RouteConfig`，2.3 的 `writeConfigProviders(next: ConfigProviderInstance[])` 不需要断言或 `any`。
- **RED 证据**：`impl-2.1.log:2-31`，实现前 `Cannot find module '../../src/behaviors/storage-domain.ts'`（`Test Files 1 failed`、0 test），属新模块的合法 RED。
- **真实产物**：`storage-domain.ts` 为真实声明代码（86 行，无桩、无空壳、无推迟项），`costPanelDomainSpec` 在模块加载即被 `defineDomain` 校验，测试直接消费该导出。

### Findings（均非阻塞）

1. `Suggestion` — 证据日志的段落顺序不反映真实执行顺序：`===== pnpm add devDependency =====` 落在 typecheck / test / build / check-repo 之后，读者无法据日志判断全量套件是否跑在最终代码（含 zod 别名改动）上。本次评审已独立复跑覆盖（全 RC=0），故不阻塞；建议后续把安装段前置或标注执行时刻。
2. `Suggestion` — 命名漂移（仅散文面）：design 的 `Implementation Notes`（`:355`）称该 schema 为 `stateSchema`，实现导出为 `costPanelDomainStateSchema` + `parseCostPanelDomainState`。design 的 Service Interface 未把该名列入契约，不构成违规；但 2.2/2.3 实现者按 design 检索 `stateSchema` 会落空，建议在 2.2 任务卡或 design 注里对齐一次。
3. `FYI` — `package.json` 新增 `devDependencies["@deepseek-ai/dsh-storage"] = "0.2.2-rc.5"` 不在 design 的 `Allowed Dependencies`（`:47-53` 只列 `dsh-storage-domain` + `zod`）与任务 1.2「仅上述新增依赖」清单内，属控制器授权的 peer 补齐；建议在设计/任务书回注一行，避免收尾复核时按 design 判为漂移。
4. `FYI` — `thresholds` 用 `zod.number().min(0).max(100)`，未加 `.finite()`；design 的 Data Contracts 也只写 `min/max`，与既有 schemastery schema 同口径（`Infinity` 经 JSON 序列化会变 `null`，使下次 `open` 报 `invalid-record`）。属设计层既有缺口，不属本任务偏差。
5. `FYI` — 12 例测试落在 `tests/behaviors/storage-domain.spec.ts`（design 归属 store 语义 + 降级标记的文件），实现者声明正式归属 2.4 并在同文件扩展；2.4 `_Depends_: 2.1` 串行执行，无并行写冲突。
6. `FYI` — zod 别名为「绕过 `R-1-HS-CFG-1` 落点判据①字面 `/z\.object\(/`」的处置，留下同一判据的长期误报面（任何 kebab 之外的新 zod schema 文件都需重复此写法）；规则面收窄（判据①只在该文件值导入 schemastery 时生效）需另立 spec，与本任务隔离的正确性已确认。

### 边界审计

- 改动 4 文件：`src/behaviors/storage-domain.ts`（新增，Boundary `CostPanelDomainStore` 的声明面）、`tests/behaviors/storage-domain.spec.ts`（新增，任务「可观察完成」的证据面）、`package.json` + `pnpm-lock.yaml`（控制器授权的 peer 补齐）。
- 无跨边界行为：文件不读 Cordis Config、不调 `configEditor`、不触碰路由/调度器/组合根，依赖方向 `behaviors → shared` 单向，与 design `:99` 的领域层边界一致；无隐藏共享状态、无新增 `ctx` 耦合。
- 未出现「把下游特有行为推入上游边界」或「局部任务变成集成任务」的迹象。

### 复评动作

无需整改。建议控制器在收口提交时：① 打勾 `tasks.md` 2.1；② 在 design/tasks 侧回注 `@deepseek-ai/dsh-storage` devDependency 一行（Finding 3）；③ 收尾轮次处理 Finding 1/2 的两处文档面小账。
