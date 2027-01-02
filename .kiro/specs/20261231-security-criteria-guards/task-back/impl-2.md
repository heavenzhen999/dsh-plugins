---
STATUS: DONE
TASK: 2
RC: 0
EVIDENCE: task-back/impl-2.md
---

## 变更摘要

- 新增 `scripts/check/r-host/r-host-credential-egress.mjs`，按包读取 `config.ts` 的 `role('secret')` 字段并扫描日志调用、对象字面量 `detail`/`message` 初始化式、持久化写数据实参中的直接凭据引用；持久化写识别覆盖 `fs` / `node:fs` / `node:fs/promises` 的具名、默认与命名空间导入及 `fs.promises`。
- 在 `scripts/check/r-host/index.mjs` 注册新规则，并新增 `scripts/rule-cases/r-host-credential-egress.cases.mjs` 三类负例。
- 在 `docs/standards/06-主机运行时.md` 新增 `R-HOST-CREDENTIAL-EGRESS` 条款，在 `docs/standards/08-配置页.md` 的凭据遮蔽条款同步交叉指向，在 `docs/门禁规范.md` 登记规则与不判范围。

## 证据明细

- `pnpm check:host`：RC=0（扫描 7 项）
- `pnpm check:gov`：RC=0（151 条规则）
- `pnpm check:docs`：RC=0（扫描 12 项）
- `pnpm check:rule-cases`：RC=0（规则负例 110 个文件）
- `pnpm fmt:check`：RC=0（All matched files use the correct format）
- 负例覆盖：`ctx.logger` 与裸 `logger` 日志实参、错误 `detail`/`message` 初始化式、`writeFileAtomicSync`、`fs.writeFileSync`、`node:fs` 具名导入别名与 `fs.promises.appendFile` 数据实参。
- 不判范围已同步：`FileHandle` 与流对象的方法调用、中间变量、解构重命名、跨文件传值与拼装后改变引用形态的流向；`docs/门禁规范.md` 同批登记。
