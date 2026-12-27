---
STATUS: READY_FOR_REVIEW
TASK: 9
RC: 0
EVIDENCE: task-back/impl-9.log
---

## 变更摘要

- 新增组合入口支：`apply` 函数体内出现 `ConfigSchema(defaultConfig)` / `ConfigSchema({ ...defaultConfig })` / `config ?? defaultConfig` / `config || defaultConfig`（左值可为 `cfg` 一类局部名）即报，消息沿用「`defaultConfig` 被当作默认值直接取用（未流入 schema 解析）」并附「组合入口形态」。
- 新增语法树助手 `applyFunctionBody()` / `applyBodyLineRanges()` / `inApplyBody()`：按 `parseOnce()` + `ts` 找名为 `apply` 的函数声明 / 具名函数表达式 / 赋给 `apply` 的箭头或函数表达式 / 方法，取 body 起止行；不用行文本大括号扫描。
- 既有成员读取 / 展开两支不变（不限 `apply`），同一行命中多支只出一条（先命中即 `return`）；`apply` 区间算不出时按失败条目报「AST 解析失败，判定无法执行」（每文件一次）。
- 回填 `R-1-HS-CFG-5` 的 `判定方式` / `负例复验`；`docs/门禁规范.md` §1 CFG 行承载描述加「`apply` 内 `defaultConfig` 组合入口」，并把已不适用的「组合入口」从「按清点表收窄」清单移除。
- 探针 `a10-compose.mjs` 六例（四形态 + 两条反向对照）全 OK；RED 在未实现版本上跑出 3 例失败，GREEN 全过。
- 端到端注入四形态各 1 条、两条反向对照 0 条，逐次 `git checkout --` 还原，`git status --porcelain packages/` 空输出；现网 8 包 `src/index.ts` 零命中，`config` 段 RC=0。

## 证据明细

### 一、实现落点（`scripts/check-repo.mjs`）

| 位置 | 内容 |
| --- | --- |
| `:1437-1442` | `DEFAULT_CONFIG_COMPOSE_ENTRY`（`ConfigSchema(defaultConfig)` 与「标识符 + `??` / `||` + `defaultConfig`」）与 `DEFAULT_CONFIG_COMPOSE_MESSAGE`（同族文案 + 组合入口形态） |
| `:1470-1495` | `isApplyName()` / `isBoundToApply()` / `applyFunctionBody()`：四种 `apply` 承载形态（函数声明、具名函数表达式、赋给 `apply` 的箭头 / 函数表达式、对象 / 类方法） |
| `:1508-1530` | `applyBodyLineRanges()`：`parseOnce()` + `ts` 遍历取 body 起止行，按路径缓存；解析失败缓存 `null` |
| `:1542-1556` | `inApplyBody()`：行是否落在任一 `apply` body 区间；区间不可得时报 `addParseFailure(CFG_DEFAULTS, …)`，同一文件只报一次 |
| `:1568-1579` | `checkDefaultConfigMisuse()`：既有成员读取 / 展开命中即 `return`（按行去重），否则在 `apply` 体内判组合入口；三点签名不变 |
| `:1400-1405` | `checkSecondDefault()` 的 JSDoc 不再声称组合入口「不在条款判定面内」，改指 `checkDefaultConfigMisuse()` 的对应支 |

- 判据面：`ConfigSchema({ ...defaultConfig })` 由既有展开支命中（该支本就不限 `apply`），因此不重复产出第二条；`ConfigSchema(defaultConfig)` 与 `??` / `||` 兜底由新支命中。
- 反向面：`apply` 之外（模块级函数）的组合入口不报；模块级 `export const defaultConfig = …` 由既有声明行豁免（`export const` 行）继续不报。
- 不判面：形参默认值（不在 body 区间内）、注释 / 字符串（`withoutStrings()` 与语法树天然排除）。

### 二、探针与 RED / GREEN（`task-back/probes/a10-compose.mjs`）

| 例 | 期望 | 实得 | 判定 |
| --- | --- | --- | --- |
| 1 `ConfigSchema(defaultConfig)` | 1 条，含「组合入口」 | 1 条，组合入口形态 | OK |
| 2 `ConfigSchema({ ...defaultConfig })` | 1 条，既有展开支文案 | 1 条，同族文案（无组合入口后缀） | OK |
| 3 `config ?? defaultConfig` | 1 条，含「组合入口」 | 1 条，组合入口形态 | OK |
| 4 `cfg || defaultConfig`（左值局部名） | 1 条，含「组合入口」 | 1 条，组合入口形态 | OK |
| 5 反向：模块级 `export const defaultConfig = …` | 零命中 | 零命中 | OK |
| 6 反向：`apply` 之外的组合入口 | 零命中 | 零命中 | OK |

- 探针不导入 `check-repo.mjs`（它是入口脚本）：每例在临时目录搭最小仓库（`packages/dsh-fixture` + `git init`），以真实 `node scripts/check-repo.mjs config` 跑，只收集该文件的 `R-1-HS-CFG-5` 条目，用后即删；不触碰本仓文件。
- RED（实现前版本）：例 1 / 3 / 4 各「命中 0 条（期望 1）」，例 2 仍由既有展开支命中、例 5 / 6 零命中；`impl-9.log` §1。GREEN（实现后）：`失败 0 条 / 共 6 条`，`impl-9.log` §2。
- 解析失败不静默：手工构造语法错误 + `config ?? defaultConfig` 的临时仓库，得到 `R-1-HS-CFG-5: AST 解析失败，判定无法执行：'}' expected.`，RC=1。

### 三、端到端注入复验（`impl-9.log` §3）

在 `packages/dsh-session-notification/src/index.ts` 的 `apply` 内逐次注入，每次跑 `node scripts/check-repo.mjs config` 后 `git checkout --` 还原：

| 例 | 注入 | 结果 |
| --- | --- | --- |
| 形态 1 | `const cfg = ConfigSchema(defaultConfig)` | RC=1，`:58` 组合入口形态消息 |
| 形态 2 | `const cfg = ConfigSchema({ ...defaultConfig })` | RC=1，`:58` 既有展开支消息 |
| 形态 3 | `const cfg = config ?? defaultConfig` | RC=1，`:58` 组合入口形态消息 |
| 形态 4 | `const cfg = config || defaultConfig` | RC=1，`:58` 组合入口形态消息 |
| 反向 1 | 模块级 `export const defaultConfig = { refreshMs: 1 }` | RC=0，无 CFG-5 条目 |
| 反向 2 | `apply` 外的 `composeOutside(config) { return config ?? defaultConfig }` | RC=0，无 CFG-5 条目 |

每次还原后 `git status --porcelain packages/` 空输出。

### 四、验收读数（末次改动之后）

| 命令 | RC |
| --- | --- |
| `node scripts/check-repo.mjs config` | 0（9 包：插件包 8 + 共享库 1） |
| `pnpm check:repo config` | 0 |
| `node scripts/check-standards.mjs` | 0（19 族 / 143 条 / 31 条登记） |
| `npx oxfmt --check scripts` | 0 |
| `pnpm lint` | 0 |
| 探针 `a10-compose.mjs` | 0（6/6） |
| 探针 `a5-cross-fn.mjs` / `a5-cache-gap.mjs` | 0（14/14、4/4 零命中） |

- 零命中面：`grep -rn defaultConfig packages/*/src/index.ts` 为 0 行；仍导出 `defaultConfig` 的包（`dsh-session-notification` 的 `behaviors/config.ts` / `shared/config.ts`）在 `ownsDefaults` 豁免面内，模块级导出合法。
- 边界：改动面 = `scripts/check-repo.mjs`、`docs/standards/1-host-配置与设置.md`（CFG-5 的 `判定方式` / `负例复验` 两行）、`docs/门禁规范.md` §1 CFG 行、新增探针 `a10-compose.mjs`、本回执与 `.log`；`packages/**` 零改动，条款正文与编号未改，`tasks.md` 未改。
