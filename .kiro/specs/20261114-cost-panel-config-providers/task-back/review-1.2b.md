---
VERDICT: APPROVED
TASK: 1.2
RC: 0
EVIDENCE: task-back/review-1.2b.log
---

## 结论摘要

1. 上一轮 5 条 REMEDIATION 逐条落实：①闸门改「键是否已持久化」（`undefined` 才迁移，`[]` 原样返回）；②凭据引用＝明示降级，注释就地改写，不再声称等价搬运；③`hasLegacyWrite` 过滤保留且注释说明利弊；④`kind = id` 保留、注释改为「面板成员面上恒等」；⑤`LEGACY_PROVIDER_CREDENTIAL_REFS` 的测试已从锚 `envKey` 改为按 `PANEL_DISCOVERY_ROUTES` 有无来源分组断言。
2. **闸门真生效（实测，非推理）**：`ConfigSchema({providers, refreshMs})` 的解析结果里 `configProviders` 是**键不存在**（`'configProviders' in parsed === false`），不是「存在且为 `undefined`」；`JSON.stringify` 不含该键；schema 节点 `toJSON` 里该 array 节点为 `"meta":{}`（无 `default`）。故 `dsh-settings` 的 `deepinFreeze(resolve(...))`、脱敏侧车与 `plainConfig` 都不会把 `[]` 塞回去，派生表单里该字段的 fallback 同样是 `undefined`（`dsh-client-ui-settings` 的 `Schema.resolve` 在 `schema.meta.default` 为 `undefined` 时直接返回入参）。JSON 序列化侧安全。
3. **`apply()` 无参入路健康**：`ConfigSchema(defaultConfig)` → keys `["providers","refreshMs"]`，`readConfigValues()` 投影 `configProviders = []`（len 0）、`refreshMs = 300000`，`refreshMs.get()` 正常。`scaffold.spec.ts` 的键集钉值取的是 `Config.dict`（键仍在），**未转红、无需同步**，判断正确。
4. **删空→`unset` 的风险为确证事实，不是猜测，但落在 1.2 边界之外**：宿主 `applyPathOp`（harness `packages/settings/settings/src/index.ts`）在 `head === undefined` 且 `op.op === 'unset'` 时返回 `undefined`，父层随即 `Reflect.deleteProperty` → 键消失 → 闸门重开 → 空态复活；反之 `set` 写 `[]` 会被 `isVolatilePath` 挡住（`configProviders` 未标 volatile）抛 `Config field "configProviders" is not volatile`。即当前**两条删空通路都不成立**。1.2 已声明「不写盘」，写入通道属 3.3，故不据此驳回；已写成 CONCERNS-C1 要求 3.3 承接并补持久化往返断言。
5. 四条门禁自跑复现全绿：TYPECHECK_RC=0 / TEST_RC=0（880 通过、31 文件）/ BUILD_RC=0 / FMT_RC=0（根 `fmt:check`；包内无该脚本，`[ERR_PNPM_RECURSIVE_EXEC_FIRST_FAIL]` 非失败）。占位标记与密钥扫描 CLEAN（测试样例 `sk-legacy-<id>` 为占位串）。
6. 新增 `config-providers-migration.spec.ts` 9 条，含「删空后再读仍 0 条且幂等」「未持久化时迁移生效」「已持久化非空数组原样返回不叠加」三条空态复活用例；反证（闸门回退成「空即未迁移」→ 1 红）已在 impl-1.2.md 留证。
7. **CONCERNS（不阻断本任务，但必须由控制器落一处修订）**：C2 `tasks.md` 1.2 闸门句仍写「有『迁移已完成』标记或实例数组已非空时不再生成」——实现没有标记文件，且闸门是「键已存在（含 `[]`）」而非「已非空」；按字面「已非空才不生成」会与同段验收句「删空后再加载仍为 0 条」直接矛盾。C3 `design.md:153` 仍写 `z.array(instanceSchema).default([])`，与实现（无默认）冲突，属已批准规格待修订。

## 证据明细

### 机械检查

- Tests：PASS（`pnpm -C packages/dsh-cost-panel test`，RC=0，880 passed / 31 files）
- typecheck / build：PASS（RC=0 / RC=0）
- fmt：PASS（根 `pnpm fmt:check` RC=0，577 文件）
- TBD/TODO 扫描：CLEAN（`git diff -U0` 新增行零命中）
- Secrets 扫描：CLEAN（无真实密钥模式；迁移测试的 `sk-legacy-*` 为构造样例）
- Boundary：WITHIN（`src/behaviors/config.ts`、`src/shared/config.ts`、`tests/behaviors/config.spec.ts`、新增 `tests/behaviors/config-providers-migration.spec.ts`；`tasks.md` 改动由控制器产出）
- Boundary audit：CLEAN（迁移入口仍在 shared 投影点，未越界到 credentials / harness-providers；未新增跨边界耦合）
- RED phase：VERIFIED（impl-1.2.md 载整改 RED，RC=1、1 失败 / 876 通过；反证 1 失败 / 879 通过）

### 三点独立核实

**① 闸门真生效** — 临时 vitest 用例（已删）：

```
PROBE keys= ["providers","refreshMs"]
PROBE in= false val= undefined      → 键不存在，非「存在且 undefined」
PROBE json= false                   → JSON 序列化不含该键
PROBE metaDefault= undefined hasOwn= true
PROBE entryJsonDefault= {"uid":59,"type":"array","meta":{},"inner":58}
```

`meta.default = undefined` 是**就地删除了默认语义**而非「设成 undefined 值」：`Schema.resolve` 用 `isNullable(fallback)` 判定，`undefined` 与缺键同判，故不会回落到 `[]`。三条影响面均无污染：`dsh-settings` 的 `resolve()` 走 `schema(mergeLayers(base, section))`（无默认即不补键）、脱敏侧车只读 `meta.role`、派生表单 `volatileForm` 对该子树本就返回 `undefined`（非 volatile）。

**② 删空会不会变 unset** — 确证会，但通路本身当前不可用：

- harness `packages/settings/settings/src/index.ts` `applyPathOp`：`head === undefined → op.op === 'set' ? op.value : undefined`，父层 `if (child === undefined) Reflect.deleteProperty(result, head)` → 键消失 → 闸门重开。**`unset` 整键 ⇒ 空态复活**，机制成立。
- 写 `set ['configProviders'] = []` 需过 `isVolatilePath(schema, ['configProviders'])`；该字段无 `.volatile()`，`instanceSchema` 内也无 volatile 字段 ⇒ 抛 `Config field "configProviders" is not volatile`。
- 结论：删空的两条写通路当前都堵着，持久化往返属 3.3。**未凭猜放行**——本任务是「不写盘的投影迁移」，其验收句里的「删空后再加载」由测试直接注入 `[]` 模拟，已覆盖闸门语义；真实往返要求见 CONCERNS-C1。

**③ `defaultConfig` 去掉预填后** — `apply()` 无参入路实测：

```
A keys= ["providers","refreshMs"]
A cp= undefined in= false
A refreshGet= 300000
A readCP= [] len= 0
A explicitEmpty= []
```

`readConfigValues()` 输出恒为数组，消费面（`getConfig()`、调度器、凭据链）不受「可选键」影响。`scaffold.spec.ts:29-33` 钉的是 `Config.dict` 的键集（`configProviders` / `providers` / `refreshMs`），键仍在 ⇒ 无需改。

### 关于 `LEGACY_PROVIDER_CREDENTIAL_REFS` 的测试锚点

已改：断言分两组——五项均 `isCredentialRefName` 且非空；`deepseek` / `opencode-go` / `openrouter` 断言 `PANEL_DISCOVERY_ROUTES[id].length > 0`；`command-code` / `open-design` 断言为空数组。源码中已无 `CHANNELS[i].envKey` 断言（仅注释里说明为何不锚它）。符合控制器裁决①「明示降级」口径。

### CONCERNS

- **C1（Important，落 3.3）**：`configProviders` 无 volatile ⇒ Host 拒绝任何写入；而整键 `unset` 会让键回到 `undefined` 使空态复活。3.3 必须：① 以 `set` 写 `[]` 表达删空、禁止整键 `unset`；② 先为写入通道补 volatile（或在端点侧走 `configEditor.edit` 的等价通路）并同步 `design.md` 与 `docs/limits/`；③ 补一条持久化往返断言（写 `[]` → 重读 → 0 条；再重启 → 仍 0 条）。
- **C2（Important，tasks.md 文本）**：1.2 闸门句「有『迁移已完成』标记或实例数组已非空时不再生成」与实现不符，且与同段验收句矛盾。建议改为「实例数组键已存在（含空数组）时不再生成；键不存在才扫旧行」。
- **C3（Important，design.md 文本）**：`design.md:153` 的 `z.array(instanceSchema).default([])` 应改为「无默认值：未持久化为 `undefined`，已删空为 `[]`」，与 1.2 实现同口径。

model: deepseek-v4.1-flash ｜ reasoning_effort: 未显式指定（继承子代理默认）
