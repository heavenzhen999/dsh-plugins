---
STATUS: DONE
TASK: T4.1
RC: 0
EVIDENCE: task-back/impl-T4.1.log
---

## 变更摘要

- `docs/standards/2-client-配置页形态.md` 两条立据核查栏原地改写（`-7` 与 `-11` 各 1 行，`git diff --stat` = 1 file / 2 行，两个 hunk）。
- `R-2-CL-CFG-7` 立据：日期 `2026-12-04`、包名 `@heavenzhen999/dsh-cost-panel`、与任务 1.1 同一条 awk 命令、首末锚点（`:319` / `:390`）与 72 行、`config:` 子树 diff 0 行结论，外加插件行新增键 `disabled: false`（`:391`）属 `config:` 之外的说明；配置页读数分两段——迁移前聚合卡已核到凭据位 5 条与路由 5 条逐字段零差异；随包配置页当日记未核过，2026-12-04 16:56 在 3081 实例（`DSH_HOME=~/.dsh-plugins-workspace`）重放后回填：Provider 六行与源逐字段一致，额度路由段的空态读数属数据面（五条 `instanceId` 与现 `configProviders[].id` 空交、被读取投影剔除），移出条款立据、记入 `docs/todo/20261203-配置页迁移差异.md` 的 `D-14`，读数见 `task-back/replay-T4.1.log`。
- `R-2-CL-CFG-11` 立据：改记 `2026-12-04 未核过`，给出 `grep -rn '工具未注册'` 的 0 行读数、`未注册` 7 行的归类，与两条差距（`dsh-open-design-mcp` 的提示位只有 `hintPluginRowOff`；`dsh-cost-panel` 的 `CONFIG_FIELDS` 无启用字段）。
- 未动条款栏、派生约束、判定方式、负例复验；未动 `packages/**`、`scripts/**`、其它 `.md`；`tasks.md` 仅勾选 4 / 4.1 两行。

## 证据明细

- 用户级动作：插件列表里 `heavenzhen999-dsh-cost-panel` 行由用户本人关一次、开一次（本回合两次操作的读数即由此得来），未由助手改写配置源。
- 逐字段比对：基线 `task-back/baseline-T01.log` 第 1 段（72 行，`319`–`390`）与开回后重读（73 行，`319`–`391`）`config:` 子树 diff **0 行**，md5 同为 `4de6d5b38e2b075aeaa7edd1415bef29`；唯一新增行 `disabled: false`（`:391`）是插件行开关键、落在 `config:` 子树之外，按本条口径不计入。
- 遮蔽扫描：`apiKey|token|secret|password|Authorization|Bearer|sk-` 在重读输出里 0 命中，无需遮蔽。
- 三条待归零检索（全文件）：`仍可打开|照常渲染|先在插件列表启用` 0 行、`停用态下整页的可读性|其它字段的停用态` 0 行、`四种组合` 0 行；锚定 `-7` 段内 `R-2-CL-CFG-11` 0 行。两条新立据正文未引入上述三词，也未复述旧检索词。
- 结构门：`pnpm check:standards` 退出码 0（19 个族登记、143 条条款、31/31 规则登记）。
- 随包配置页回填的依据：3081 实例 `node_modules/@heavenzhen999/dsh-cost-panel` 软链到 worktree `auto-ac14e97b` 的 `packages/dsh-cost-panel`（v0.13.0，`lib/` 16:27），进程 16:48:39 起；详情页配置区按「描述 → 配置 → 包含的组件」顺序渲染，`GET /api/dsh-cost-panel/route` 回 `config.entries: []`（源有 5 条，`instanceId` 与本 profile 的 `configProviders[].id` 空交）。
- 路径：`.kiro/specs/20261204-client-config-gate/task-back/impl-T4.1.log`（185 行）。
