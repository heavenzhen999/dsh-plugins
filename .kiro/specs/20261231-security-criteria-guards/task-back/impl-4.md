---
STATUS: DONE
TASK: 4
RC: 0
EVIDENCE: task-back/impl-4.md
---

## 变更摘要

- 扩展 `scripts/oxlint-plugin-dsh/r-test-isolation.mjs`：保留网络判定与单/双路径写调用名单，新增命名空间成员写调用识别；检查路径实参子树中的零参 `homedir()` / `*.homedir()`（含 `os.homedir()`）、`~` 开头字符串/无插值模板字面量、`/` 或 Windows 盘符开头的绝对路径字面量，并按行去重报告 `homeDir` / `absolutePath`。
- 同步 `docs/standards/05-测试与能力降级.md` 的 `R-TEST-ISOLATION` 条款与规则头，保留 `os.tmpdir()` 行为要求，并在条款、规则头、`docs/门禁规范.md` 登记直接判据与不判范围（变量赋值、函数返回值、条件推导等间接来源不被自动保证；期望值比较中的 `homedir()` 不报）。
- 在 `scripts/rule-cases/r-test-isolation.cases.mjs` 增加用户目录、`~`、绝对路径字面量、`fs` 成员写调用四类负例，并补充 `os.homedir()` 成员调用负例，保留原网络负例。

## 证据明细

- `pnpm lint`：RC=0（全仓现有临时目录测试与期望值比较中的 `homedir()` 零违规）
- `pnpm check:gov`：RC=0（规则头与条款一致）
- `pnpm check:docs`：RC=0（扫描 12 项）
- `pnpm check:rule-cases`：RC=0（规则负例 110 个文件；新增四类逐条命中）
- `pnpm fmt:check`：RC=0（All matched files use the correct format）
