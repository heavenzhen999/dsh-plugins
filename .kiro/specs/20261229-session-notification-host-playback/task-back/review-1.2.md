---
STATUS: APPROVED
TASK: 1.2
RC: 1
EVIDENCE: task-back/impl-1.2.log
---

## 变更摘要

评审结论：APPROVED（本任务验收项全达标；包级 `test` 的 3 条红经独立核实属后续任务承接，非本任务缺陷）。

- 边界：改动仅 3 个 `shared/**` 文件 + 新增 `tests/shared/config.spec.ts`，全部落在 `_Boundary: ConfigModel_` 内；未碰 host schema、client entry、i18n、`tasks.md`。
- 九字段覆盖：`CONFIG_DEFAULTS` 9 键（4 旧 + 5 新，值 `true/true/10/true/''`）、`Config` 9 键全 `Volatile`、`CONFIG_FIELD_TABLE` 9 行（滑块 → 三事件 → 两开关 → 下拉 → 系统提醒 → 文本），顺序与 design ConfigModel 表一致。
- 需求 7.2/7.3/7.4 的默认值与「五选项、默认 10、0=关闭」逐条命中；7.1 既有四键原位未动；7.6 旧键并入后新键取默认值。
- 机械面：`typecheck` RC=0；`lint` RC=0；改动文件无 TODO/FIXME 占位、无密钥；无 schemastery 进 shared，默认值字面量仍唯一在 `CONFIG_DEFAULTS`。
- `check:repo` RC=1 唯一报错 `.research: R-REPO-LAYOUT`，该目录时间戳 11:50（早于本任务 19:4x 开工）且未被本次改动触及，属工作区既有状况。

## 证据明细

### 1. 机械检查

| 检查 | 命令 | 结果 |
|---|---|---|
| 包级测试 | `pnpm -C packages/dsh-session-notification test` | RC=1，`Tests 3 failed \| 279 passed (282)`，`Test Files 2 failed \| 17 passed (19)` |
| 类型检查 | `pnpm -C ... typecheck` | RC=0（`tsc --noEmit` 无输出） |
| lint | `pnpm lint` | RC=0（oxlint `--deny-warnings`） |
| 占位标记 | grep `TBD\|TODO\|FIXME\|HACK\|XXX` 于 4 个改动文件 | 0 处 |
| 密钥 | grep `api_key\|secret\|token\|password\|sk-*` | 0 处 |
| 仓门禁 | `pnpm check:repo` | RC=1，仅 `.research` 布局告警（既存） |

### 2. 3 条红的独立归属核实（未采信实现者报告）

| 失败断言 | 失败根因 | 承接任务与判据（独立核对） |
|---|---|---|
| `tests/host/behaviors/config.spec.ts` C0「defaultConfig 可赋给严格值面」 | `Object.keys(typed)` 断言 4 键，与 1.2 强制的 9 键默认值直接冲突 | 1.5「扩展宿主配置 schema 与校验」，其验收写明「配置 schema 测试通过」；design `File Structure Plan` 第 144 行明列该文件为「修改：新字段 schema 与默认值」。成立 |
| 同文件 C1「配置面零开关：恰为 volume + 三行事件」 | 同上；另含 `parse({})` 四键断言，待 1.5 落 schema 后同批改写 | 同上。成立 |
| `tests/client/components/settings/settings.spec.tsx`「行为入口的回落值与 CONFIG_DEFAULTS 逐键相同」 | 真因在 `src/client/index.ts:84 configOf` 只投影 4 键（`_Boundary` 属 Client entry） | 4.3「切换客户端入口并移除旧引擎」（删除旧页面内判定引擎即删除 `getConfig`）；5.1 亦明列该 spec 的改写入面（「配置页测试断言 9 个字段顺序、默认值」）。成立 |

补充判据：三条红在任何实现路径下都无法在本边界内消绿——C0/C1 的根因是 `CONFIG_DEFAULTS` 必须增键；settings 一条的根因是 `configOf` 只投影四键（若把五键设为必填，`configOf` 的返回字面量会先在 typecheck 阶段失败于边界外文件）。故不属本任务缺陷，也不阻塞 1.2 收口。

### 3. 类型面取舍核实

`ConfigValues` 五项新键声明为可缺省。核实结论：设计未规定该接口必填性（design ConfigModel 只写「`ConfigValues` 与 `Config` 增加对应字段」）；唯一全量构造点 `client/index.ts:84 configOf` 属边界外；`client/behaviors/engine.ts` 既有消费口径本就是 `Readonly<Partial<ConfigValues>>`。故可选化是与既存约定一致的边界内解法，非静默改写设计。留待 4.3/5.1 收口时统一收紧（见 Suggestion-1）。

### 4. 测试质量

- 新 spec 10 用例断言的是真实取值（9 键顺序、五项默认值、取值域、字段形态/默认值指向常量、下拉五选项与字典键、文案位无成品文案），破坏实现即失败。
- 「旧键兼容」一条采用 `{ ...CONFIG_DEFAULTS, ...legacy }` 的模拟合并，非生产合并路径（真实合并发生在 1.5 的 schema 默认值）；其绑定力只在「默认值被删除即失败」，7.6 的最终证据应以 1.5/6.3 为准。

### 5. Findings

1. **Suggestion** — `src/shared/types/config.ts` 的五键可选化只由注释承载，缺少强制收紧点；建议 4.3 改写 `configOf` 时同批把五键收回必填（或在 5.1 收口时加一条 9 键构造点断言），避免可选面长期化。
2. **Suggestion** — RED 输出仅以节选形式内联在 `impl-1.2.md`，未按回执约定把完整输出落到 `impl-1.2.log`（该 log 只含 GREEN 后的全包套件）。RED 结论本身可核实（失败文本「未登记的配置字段：repeatIntervalMinutes / waitForBackground」与失败面 8/10 自洽），不影响裁决。
3. **FYI** — design ConfigModel 用 `kind:'text'` 表述，代码沿用既有判别字段名 `shape`（`shape:'slider'|'boolean'` 已是仓内约定）；语义一致，属措辞差异，建议后续在 design 或代码 JSDoc 中统一口径，不在本任务改设计。
4. **FYI** — 共享 `Config`（Host 形状）已声明 9 键 `Volatile`，而 `src/host/behaviors/config.ts` 的 schema 仍只有 4 键，中间态类型与现实不齐，由 1.5 补齐；当前无消费方读取新键，无运行期风险。
5. **FYI** — design `Modified Files` 列的文档同步（`docs/projects/internal-contracts/**`、`docs/limits/**`、README）在 `tasks.md` 中无对应任务行，属上位任务图缺口，不影响本任务裁决，建议由控制器在 7.1 覆盖矩阵中显式点名。
