---
VERDICT: APPROVED
TASK: 2
RC: 0
EVIDENCE: task-back/review-2.md
---

## 变更摘要

- 上轮唯一阻塞项（持久化出口识别面窄于已交付口径、设计点名的不判形态未登记）已按方案 ① 修复并复验通过：`node:fs` / `node:fs/promises` / `fs` 的具名（含别名）、默认、命名空间导入与 `promises` 命名绑定全部纳入，裸导入别名调用实测命中。
- `FileHandle` 与流对象的方法调用现已在条款、规则头、`docs/门禁规范.md`、design 四处登记为不判，并标注「未被自动拦截」，需求 1.6 落实。
- 顺带修掉一处旧的过宽判定：`fs` 不再「名字叫 fs 就认」，改为必须是 fs 模块的导入绑定；实测本地 `const fs = {…}` 不再误报。
- 五道门禁与两条结构/代码门禁实测全绿；7 个改动文件全部落在任务边界内，无占位标记、无硬编码密钥、无临时夹具残留。

## 目录

- 上轮阻塞项复核（临时夹具 `packages/dsh-rv-probe`，用后即删，工作区已复原）（24 行起）
- 机械核对（本次评审实际执行）（38 行起）
- 需求与设计契约（52 行起）
- 非阻塞意见（59 行起）

## 证据明细

### 上轮阻塞项复核（临时夹具 `packages/dsh-rv-probe`，用后即删，工作区已复原）

| 形态 | 期望 | 实测 |
| --- | --- | --- |
| `import { writeFileSync, appendFile } from 'node:fs'` 后裸调用 | 命中 | 命中 2 处（行 6、7） |
| `import fsd from 'node:fs'` → `fsd.writeFileSync` | 命中 | 命中（行 8） |
| `import fsd from 'node:fs'` → `fsd.promises.appendFile` | 命中 | 命中（行 9） |
| `import { promises as fsp } from 'node:fs'` → `fsp.writeFile` | 命中 | 命中（行 10） |
| `import * as fsn from 'node:fs/promises'` → `fsn.appendFile` | 命中 | 命中（行 11） |
| `handle.writeFile(凭据)`、`stream.write(凭据)` | 不判（已登记） | 通过，无违规 |
| 本地 `const fs = { writeFileSync }` 后 `fs.writeFileSync(凭据)` | 不判（非模块导入） | 通过，无违规 |
| `ctx.logger.info`、裸 `logger.debug`、`config['provider']['apiKey']`、`{ detail }` | 命中 | 命中 3 处（行 2、3、4） |
| 包内 schema 无 `role('secret')` 的同名普通字段 | 不报 | 通过（上轮已验，本轮代码路径未变） |

### 机械核对（本次评审实际执行）

| 项 | 结果 |
| --- | --- |
| `node scripts/check/r-host/index.mjs` | RC=0，扫描 7 项 |
| `node scripts/check/r-gov/index.mjs` | RC=0，151 条规则（含 `R-GOV-RULE-FILE`：头注释与条款文字逐字一致、1 处 `addViolation`） |
| `node scripts/check/r-docs/index.mjs` | RC=0，扫描 12 项 |
| `node scripts/check/r-gov/index.mjs R-GOV-RULE-CASE-FILE` | RC=0，110 个负例文件（三条 fixture 均命中目标规则） |
| `npx oxfmt --check` | RC=0，1109 个文件 |
| `TBD/TODO/FIXME/HACK/XXX` grep | 0 命中（7 个改动文件） |
| 凭据模式 grep | 0 命中 |

改动面 7 个文件：新增 `scripts/check/r-host/r-host-credential-egress.mjs`、`scripts/rule-cases/r-host-credential-egress.cases.mjs`；修改 `scripts/check/r-host/index.mjs`、`docs/standards/06-主机运行时.md`、`docs/standards/08-配置页.md`、`docs/门禁规范.md`、`design.md`（2 行口径同步）。工作区另有三个未跟踪 spec 目录，属既有产物，与本任务无关。

### 需求与设计契约

- 1.1–1.5、1.7：独立条款、三类出口实测命中并带文件与行号、真源只认 `role('secret')`（真实包 `dsh-cost-panel` 解出 `['apiKey']`）、行为要求保留。
- 1.6：不判范围现有两档，流程形态（中间变量、解构重命名、跨文件传值、拼装后改变引用形态）与出口形态（`FileHandle`、流对象方法调用）均写明「未被自动拦截」，条款、规则头、`docs/门禁规范.md`、design 四处一致。
- 6.1–6.4：三类出口各有负例、登记与计数随门禁动态生成、全量门禁无未处理违规、无需迁移既有代码。
- 边界审计：判据只在 `scripts/check/r-host/` 落地，未新增共享抽象，未把下游行为推入上游；`fs` 绑定跟踪为单文件局部解析，不读文件系统。

### 非阻塞意见

1. **（Suggestion）`fs/promises`（无 `node:` 前缀）不在 `FS_MODULE_SPECIFIERS`**：`import fsp from 'fs/promises'` 后 `fsp.writeFile(凭据)` 不判。本仓 TS 源码实测无此形态，条款点名的也是 `node:fs` / `node:fs/promises`，口径与实现一致；若要彻底收口，可把 `fs/promises` 补进集合，或在条款写明只认 `node:` 前缀。
2. **（Suggestion）负例分支覆盖仍小于判据分支数**：`import * as fs`、`node:fs/promises`、`import { promises as … }` 三条新分支无 fixture；`R-GOV-RULE-CASE-FILE` 只判「载体非零退出 + 输出含规则编号」，同一 fixture 内多个形态只需一个生效即通过，删掉其中一条分支不会被门禁发现。
3. **（FYI）design.md 在 design 已批准后被修改 2 行**（`spec.json` 的 `approvals.design.approved` 仍为 `true`）。本次修订是评审驱动的口径收窄，内容与条款一致；建议在提交说明或回执中记录「评审驱动的批准内修订」并由作者确认，避免已批准文档被静默改动。
4. **（FYI）同名字段跨对象误报仍在**：包内 schema 有 `role('secret')` 时，`const apiKey = source; logger.info(apiKey)` 与 `logger.debug(mask(config.provider.apiKey))` 都会报。design 215 行已作为已知取舍记录（以 schema 声明为唯一真源 + 子树扫描），条款文字与实现一致。
5. **（FYI）错误出口按对象字面量 key 判定，不限于错误信封**：任何 `{ message: 凭据 }` 都会报。与条款字面一致且偏安全。
