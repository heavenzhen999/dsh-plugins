---
STATUS: READY_FOR_REVIEW
TASK: 10（整改 A′）
RC: 0
EVIDENCE: task-back/impl-10-fix.log
---

## 变更摘要

任务 9 阻断项（CFG-5 判定方式行的 `defaultConfig` 三支与实况不符）+ 用户裁决 A′（无默认字段只放行中性空值族）一并落地。

- `scripts/check-repo.mjs:1488-1525`：`checkSecondDefault()` 无 schema 默认字段改按中性空值族两分；常量 `:1404-1411`、helper `:1541-1543`；有默认字段的三条分支逐字未动。
- `docs/standards/1-host-配置与设置.md:60/62`、`docs/门禁规范.md:23/36`、`requirements.md:155/156`、`docs/todo/20261026-规范落地差距.md:229/272` 就地改写同步。
- 探针 `task-back/probes/a18-anchor.mjs` 13 例：RED 失败 4/13 → GREEN 0/13。
- `config` 段 RC=0；两处注入各 1 条、还原后 RC=0 且 `packages/` 干净。

## 证据明细

### 逐条处置

**评审阻断项（`R-1-HS-CFG-5` 判定方式行，`docs/standards/1-host-配置与设置.md:60`）**

1. `ConfigSchema({ ...defaultConfig })` 从「组合入口（带后缀）」移回实况所属的**展开支**：成员读取与展开不限位置、报无后缀消息；组合入口（`ConfigSchema(defaultConfig)`、`??` / `||` 兜底）只在 `apply` 内报、消息带「：组合入口形态（…）」后缀。
2. 删掉原文「成员读取与展开报…」+「`apply` 之外的组合入口不报」的互斥读法，改为三支各自的位置面与消息面；「三支按行去重、同一行只出一条」保留。
3. 补跨行边界：判定按行进行，`ConfigSchema(` 与 `defaultConfig` 分写两行不在判定面。
4. 实测（临时最小仓跑真 `config` 段，`/tmp/dc-clause-check.mjs`，5/5 OK）：A apply 外 `config ?? defaultConfig` 0 条；B apply 外 `ConfigSchema(defaultConfig)` 0 条；C apply 内 `ConfigSchema({ ...defaultConfig })` 1 条、消息**无**组合入口后缀；D apply 内 `ConfigSchema(defaultConfig)` 1 条、消息**带**后缀；E 跨行 0 条。既有 `a10-compose.mjs` 6 例 0 失败。

**A′ 六项（改动清单 a–f）**

| 项 | 落点 | 读数 |
| --- | --- | --- |
| a 判据：无默认字段加中性空值族分支，其余分支不变 | `scripts/check-repo.mjs:1488-1525`（常量 `:1404-1411`、`isNeutralEmptyFallback` `:1541-1543`） | `[]` / `null` / `{ }` → 0 条；`?? [{ id: 'x' }]` → 1 条「在 schema 外再写回退字面量」；`?? FALLBACK` → 1 条「解析不出回退值」 |
| b 条款：读值面两分 + 三支拆准；负例复验追加 A′ 两条实测 | `docs/standards/1-host-配置与设置.md:60`、`:62` | 中性空值 → 0 条；带内容回落 → 1 条（route-domain.ts:246） |
| c 门禁规范：CFG-5 承载描述同步 A′；语法树通道段改准 | `docs/门禁规范.md:23`、`:36` | `apply` body 区间已取自 `applyBodyLineRanges()`，其余逐行形态仍按行判 |
| d requirements 10.4 / 10.5 对齐 A′ + 原口径括注 + 矛盾留痕 | `.kiro/specs/20261206-gate-parity/requirements.md:155`、`:156` | 原 10.4 / 10.5 在 `configProviders ?? []` 三处互相矛盾，2026-12-07 裁决 A′ 收窄为中性空值族 |
| e 缺口账：组合入口行改已闭合 + 残余（跨行不判），不新增行 | `docs/todo/20261026-规范落地差距.md:229`；`:272` 同列表补闭合括注 | 全仓零命中；残余＝跨行书写不判 |
| f 探针：例 11 拆两条 + 新增无默认字段 `?? FALLBACK` 一条 | `task-back/probes/a18-anchor.mjs:204`、`:218`、`:228`（例 4 期望改于 `:137-146`） | 13 例：RED 失败 4/13 → GREEN 失败 0/13 |

### 验收读数表

| 命令 | RC | 读数 |
| --- | --- | --- |
| `node scripts/check-repo.mjs config` | 0 | 0 条；10 处 `configProviders ?? []` 全放行 |
| 注入 `?? [{ id: 'x' }]`（`route-domain.ts:246`） | 1 | 1 条「字段 configProviders 在 schema 外再写回退字面量」 |
| 注入 `?? FALLBACK`（同处） | 1 | 1 条「字段 configProviders 的回退值不是字面量，判定无法执行（解析不出回退值）」 |
| 还原后 config + `git status --porcelain packages/` | 0 | RC=0，空输出 |
| `faces` / `barrel` / `docs` | 0 / 0 / 0 | 全通过 |
| `node scripts/check-standards.mjs` | 0 | 19 族 / 143 条 / 31 规则 |
| `npx oxfmt --check scripts` | 0 | 21 文件格式正确 |
| `pnpm lint` | 0 | 0 warnings / 0 errors |
| `a18-anchor.mjs` RED → GREEN | 1 → 0 | 失败 4/13 → 0/13 |
| `a10-compose` / `a5-cross-fn` / `a5-cache-gap` | 0 / 0 / 0 | 0/6、0/14 失败；零命中 4/4 |
| 条款一致性 5 例 | 0 | 5/5 OK |

### 边界核对

- 判据面只增中性空值族这一条豁免；有 `.default(...)` 字段的三条消息、同源比对、`readValues(…)` 链的判定逻辑、`apply` 区间与按行去重规则均未改。
- 未碰 `packages/**`：注入全部 `cp` 还原，`git status --porcelain packages/` 空输出；未提交任何 `*.log`，未碰他人未跟踪文件 `task-back/review-9.md`。
- 「schema 默认读不到」消息在 A′ 下不再有可达路径（`defaultTokensOf()` 的空表同时覆盖「无 `.default`」与「有 `.default` 但实参读不出」，A′ 要求两者同按「无默认」两分），故该分支随之移除。`design.md:751` / `tasks.md:113` 仍写旧三分法，属 spec 产物、不在本任务改动清单内，未改；口径以 A′ 为准，点名备查。
- `--no-verify` 原因：本提交是规则面改动且位于 spec 中间任务位，pre-commit 钩子跑全量 `check-all`（含 8 包的 test / typecheck，属收尾门）；按 `docs/规范维护.md` §6.4「绕过即视为跳过门禁，须在提交说明里写明原因」登记：本次按任务卡只跑到段级门禁（config / faces / barrel / docs / standards）、格式、lint 与探针，均 RC=0，不跑与被改面无关的包级全量。
