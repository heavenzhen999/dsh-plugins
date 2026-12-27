---
STATUS: DONE
TASK: 5.1
RC: 0
EVIDENCE: task-back/review-5.1.md（本文件）
---

## 评审回执（任务 5.1 配置值面与默认值）

`VERDICT: APPROVED`

任务：`20261113-prompt-hub` 5.1「配置值面与默认值」（`_Boundary: shared/config_`、`_Depends: 1.1_`、`_Requirements: 7.1, 7.6`）。

### 0. 独立复核摘要

改动面（`git diff HEAD --stat`）：`src/shared/config.ts`（+58/−7）、`tests/smoke.spec.ts`（+9/−1），另有新增未跟踪 `tests/behaviors/config.spec.ts`（63 行）。**未改** `src/index.ts`、`src/behaviors/config.ts`、`tasks.md`、`design.md`、`requirements.md`（`git status --porcelain` 实测）。

定向复核（不重跑全量，全量 176 passed 取落盘证据）：

| 检查 | 命令 | 结果 |
|---|---|---|
| 值面文件身份 | `shasum -a 256 src/shared/config.ts` | `c8904e14…d5b3`，与变异日志 `SHA_BEFORE`/`SHA_AFTER` 逐位相同 → 还原确实成立 |
| 定向用例 | `vitest run tests/behaviors/config.spec.ts tests/smoke.spec.ts --maxWorkers=1` | 6 passed，RC=0 |
| 仓门禁（配置段） | `node scripts/check-repo.mjs config` | RC=0，`R-1-HS-CFG-1` 零命中 |
| 格式 | `oxfmt --check`（三个改动文件） | RC=0 |
| lint | `oxlint --config .oxlintrc.json`（三个改动文件） | 0 warnings / 0 errors，RC=0 |
| 占位符 / 裸 `§数字` / 密钥 | grep 三个改动文件 | 全 CLEAN（无匹配） |
| 全量套件 | `impl-5.1.log` | 176 passed / oxfmt / tsc / oxlint 四行均 RC=0 |

### 1. `import type { Volatile }` 的来源判定 —— 不是 schema 依赖（核心结论）

实测链路：`node_modules/.../@deepseek-ai/cordis/lib/types/index.d.ts:16` → `export type { Volatile, VolatileSnapshot } from '@deepseek-ai/cosmokit'`；`.../@deepseek-ai/cosmokit/lib/types/volatile.d.ts:7-9` → `interface Volatile<T> { get(): VolatileSnapshot<T> }`。

三点判定：

1. **不是 schema 库**：`Volatile` 是宿主 config 的**引用面类型**（`{ get(): T }` 单成员接口），无任何校验/解析语义，与 `@deepseek-ai/schemastery` 无调用关系——cordis 的 d.ts 里对 schemastery 没有转出。
2. **无运行期耦合**：`import type` 在编译期擦除；包 manifest 里 `@deepseek-ai/cordis` 只列 `devDependencies` + `peerDependencies`（非 `dependencies`），构不出运行期边。`R-1-HS-CFG-1` 的纯度条只禁 `src/shared/**` 出现 schemastery import，本条不命中（门禁实测 RC=0 佐证）。
3. **与既有样板同形**：`packages/dsh-ui-plus/src/shared/config.ts:21` 即同一行；`design.md:63` 明确把「配置三处咬合（值面 → schema → `configForms.get(entryId)`）」列为复用模式，`design.md:141` 把 `Config` 与 `ConfigValues`/`CONFIG_DEFAULTS` 同置 `shared/config.ts`。

→ **级别 FYI，不需整改**。若将来真要求值面框架无关，可执行路径是把实例面 `Config` 迁到 host 侧类型模块、值面只留 `ConfigValues` + `CONFIG_DEFAULTS`；但那会与 ui-plus 样板分叉、且与 design 的 File Structure Plan 冲突，**不建议在本票做**。

### 2. 默认值单一真源 —— 成立

全包 `src/` + `tests/` grep 四项键与默认字面量：默认值声明只在 `src/shared/config.ts:42-47`（`provider: ''` :43、`model: ''` :44、两开关 `true` :45-46）。

- `src/behaviors/config.ts` 仍是 `z.object({})` 空 schema，只在头注点名四个键名，无默认值字面量。
- 设置卡尚未创建（5.4），无第三处。
- `tests/smoke.spec.ts:50-53` 的 `{ get: () => '' }` / `{ get: () => true }` 是 **`Config` 实例 stub**（`Volatile` 形状垫子），不是默认值声明；它不因默认值改动而需要改，语义上不构成第二真源（判 **Suggestion**：若想避免「读起来像第二份默认值」，可让 stub 由 `CONFIG_DEFAULTS` 派生，但会引入测试对默认值的耦合，非必需）。

### 3. 键名稳定性 —— 与 1.1 骨架注释逐字一致，5.3/5.4 无需改名

- `src/behaviors/config.ts:28` 注释钉值：`provider` / `model` / `promptButtonEnabled` / `polishButtonEnabled`；本票四键逐字相同。
- `tasks.md:148`（5.3）要求 `.default(CONFIG_DEFAULTS.x).volatile()` → 扁平键逐键可用；`tasks.md:156`（5.4）「单段字段 `commit(field, next)`」→ 扁平一致。**无返工风险。**
- 唯一措辞噪音：`design.md:517` 举例 `commitPath(['polish','provider'], next)`，暗示嵌套 `polish` 组，与扁平键不一致。该行是写 API 能力举例（先例 `dsh-cost-panel`），而 requirement 7.1 把 provider+model 归为「一行」而非嵌套对象 → 判 **FYI**，不阻塞；建议 5.4 落卡时以扁平 `commit('provider', …)` 为准，并顺手订正 design 该行措辞。

### 4. 零 IO —— 成立

`src/shared/config.ts` grep `process.` / `fs` / `node:` / `require(` / `console.` / `fetch(` 零命中；文件内容只有 `ConfigValues`、`CONFIG_DEFAULTS`、`Config` 三件 + 一条 `import type`。无环境变量、无副作用、无 schema 定义。

### 5. `tests/smoke.spec.ts` 的票外改动 —— 必要且最小，不降覆盖

- **必要性**（类型层面可判定）：`apply(_ctx: Context, _config: Config)` 的第二参是 `Config`，其四字段全为必填（`src/shared/config.ts:56-65`，无 `?`），故 `{}` 不再可赋值——`tsc -b` 必然报错，改动是被类型系统逼出的；`impl-5.1.log:33` 的 `tsc -b` RC=0 是该改动之后的实证。
- **最小性**：+9/−1，只把第二参换成四条 `Volatile` stub（`{ get: () => … }` 与 cosmokit 定义的单成员接口吻合）；断言仍是 `expect(...).toBeUndefined()`，用例数仍为 1，未删断言、未降覆盖。
- 边界判定：属 **forced by type change 的可接受外延**（理由明确且最小），不构成 Boundary Violation。

### 6. RED / 变异 / 门禁 —— 证据链完整

- **RED 是断言级**（`impl-5.1-red.log`）：4 failed，失败点分别是 `expected undefined to be type of 'object'`、`Cannot read properties of undefined (reading 'promptButtonEnabled'/'provider')`、`expected 0 to be greater than 0`；同文件另 1 条当时通过、包内既有 172 条全绿 → 模块解析正常，不是「模块缺失」型红。用例用命名空间访问（`valueFace.CONFIG_DEFAULTS`）正是为了让失败落在断言层，设计正确。
- **变异**（`impl-5.1-mutation.log`）：一跑内两处变异（`promptButtonEnabled: true → false`、删 `model` 键）→ 3 failed，红点恰好是「键集全等」「开关默认开」「model 空串」三条对应断言，无一误伤；`SHA_BEFORE == SHA_AFTER == c8904e14…`，且我实测当前文件仍为该 sha → 还原**逐位一致**；还原后复跑 RC=0。
- **门禁**：四项（test 176 / oxfmt / tsc / oxlint）RC=0 取落盘证据；我另独立复核 oxfmt / oxlint / `check-repo.mjs config` 三项均 RC=0。
- 未改 `src/index.ts`、`tasks.md`、`design.md`、`requirements.md`（实测）。

### 7. 测试质量

5 条用例：3 条默认值（键集 `toEqual([...4])` 全等、两开关 `true`、`provider`/`model` 空串）+ 2 条纯度（无 `@deepseek-ai/schemastery` 且不匹配 `z.object(`/`z.boolean(`/`z.string(`；每条 import 行都含 `import type`、无 `node:`）。

- 键集用 `toEqual` 而非 `toMatchObject` → 多键/少键都会红，是本票最强的守门断言；变异实测也正好打在它身上。
- 剥注释后再扫字面量（`stripComments` :28-30）是对的：值面头注里**写着**被禁库名用于解释「为什么不许」，不剥会把自己的说明当违规。
- **Suggestion**：`:59` 的 `expect(importLines.length).toBeGreaterThan(0)` 是对「值面存在类型导入」的代理钉值，属实现细节；5.3 会在同文件继续扩用例，若届时 `Config` 迁出或导入面变化，这条会误红——建议 5.3 顺手改为对 `Config` 声明存在性的直接断言，或降级为注释说明。
- **FYI**：纯度用例证明的是「import 行全为 type-only」，不是「无 IO」本身；零 IO 由代码面 grep + `R-1-HS-CFG-1` 门禁兜住，量级足够。

### 8. 与 requirements / design 的一致性

- 需求 7.1（只三项配置：模型 = provider+model 一行、两个按钮开关）→ 四字段一一对应，未多出第四项配置面（provider/model 是同一「模型」项两段）。
- 需求 7.6（两开关默认开、模型默认未选、默认值三处同源）→ 单点声明成立，消费面留给 5.3/5.4。
- `design.md:141` 三件（`ConfigValues` / `CONFIG_DEFAULTS` / `Config`，零 IO）齐备；`design.md:518`「默认值全部取 `CONFIG_DEFAULTS`，卡内不复制字面量」方向未破。
- `design.md:145`（`behaviors/config.ts` = schemastery schema `.volatile()`）本票未越界触碰。

### 9. 发现清单

1. **FYI** — `Volatile` 来源为 `cordis → cosmokit` 的宿主 config 引用类型（非 schema 库），`import type` 无运行期耦合；与 ui-plus 样板同形。**无需整改**。
2. **Suggestion** — `tests/smoke.spec.ts:50-53` 的 stub 与默认值字面量同形；可选由 `CONFIG_DEFAULTS` 派生（非阻塞，且会引入测试-默认值耦合）。
3. **Suggestion** — `tests/behaviors/config.spec.ts:59` 的 `toBeGreaterThan(0)` 属实现细节钉值，5.3 扩用例时留意。
4. **FYI** — `design.md:517` 的 `commitPath(['polish','provider'], …)` 举例与扁平键不一致，建议 5.4 收口时订正措辞。
5. **FYI** — 规范正文 `R-1-HS-CFG-5` 写「真源在 schema 的 `.default(...)`」，而既裁决（`behaviors/config.ts` 头注、ui-plus 样板、`design.md:518`）是「schema 引用 `CONFIG_DEFAULTS`」；本票按既裁决执行正确，属规范正文与既裁决的措辞落差，非本票问题。

**一句话**：值面三件齐备、默认值单点、键名与 1.1 骨架一钉到底、无 schema 库耦合与 IO；证据链（断言级 RED + 双变异 + 逐位还原 + 四门禁 + 定向复跑）完整 → **APPROVED**。
