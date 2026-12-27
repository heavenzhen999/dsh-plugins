---
STATUS: READY_FOR_REVIEW
TASK: T4.2
RC: 0
EVIDENCE: task-back/impl-T4.2.log
---

## 变更摘要

- `docs/standards/2-client-配置页形态.md` 只改 `R-2-CL-CFG-11` 的立据核查一行（`git diff --stat` 1 file / 1 insertion / 1 deletion，单 hunk `-140 +140`）；其余四栏与 `R-2-CL-CFG-7` 全块零改动。
- 补读配置源（需求 3.2）：沿用 `R-2-CL-CFG-7` 同一条按包条目 awk、只换目标包 `dsh-open-design-mcp`；首行锚点 `- id: heavenzhen999-dsh-open-design-mcp`（`:440`）、末行 `}`（`:461`，`rawConfig` 收口）、共 22 行，`config:` 子树 `:442`–`:461` 共 20 行。
- 逐字段比对：条目内 `name`（`:441`）/`config.enabled`（`:443`，`true`）/`config.rawConfig`（`:444`–`:461`，单 server `open-design`）对照 `packages/dsh-open-design-mcp/src/client/components/settings/fields.ts` 的 `FIELDS`（`rawConfig`、`enabled` 两项）——字段名集合一致、取值逐字相等，**差异 0 行**；凭据遮蔽扫描 0 命中，无需替换为 `<...>`。
- 保留代码检索读数作需求 2.3 的旁证：`grep -rn '工具未注册' packages scripts` = 0 行；`grep -rn '未注册' packages/*/src` = 7 行（figma-mcp 网络层注释与共享包 locale 兜底），无一行是启用字段说明文案。
- 需求 2.3 的差距写实：说明位机制已有（假态渲染 `hintEnabled` 字典值，`parameters-section.spec.tsx:353` 断言到此），该值（`src/client/i18n/index.ts:211`）为「开启后把 Open Design 的 MCP 工具注册给模型；关掉即从工具列表移除。」，无「未注册」措辞、未点名「把启用字段打开并保存」。
- 补重放步骤 ①–⑤（需求 3.4），每步给期望读数；「实现面落地后须按判定方式重放」这类无步骤表述 0 命中。
- 状态仍记「未核过」（需求 3.3）：文案措辞与条款不符；配置源读数已核，重放到 ④ 通过且 ⑤ 文案到位后据读数改判。

## 证据明细

- 读数全量：`.kiro/specs/20261204-client-config-gate/task-back/impl-T4.2.log`（§1 awk 22 行原文、§2 检索、§3 归零、§4 栏内核验位、§6 需求核验位、§7 结构门）。
- 需求 3.2 核验位（`awk '/^## R-2-CL-CFG-11 /{f=1} …'` 取该块后逐项计数）：awk 2 命中、首锚点 1、末锚点 1、行数 1、差异行 1、日期 1、包名 1。
- 需求 3.4 核验位：`重放步骤与期望读数` 1 命中、「期望」8 处、旧无步骤表述 0 命中。
- 结构门：`pnpm check:standards` → `RC=0`，输出 `check:standards通过（19 个族登记、143 条条款、31 条规则登记 / 31 条启用）`。
- 5.1 归零判据（全文件各 0）：`仍可打开` / `照常渲染` / `先在插件列表启用` / `停用态下整页的可读性` / `其它字段的停用态` / `四种组合` 全部 0；新正文未引入这些词。
- 配置源口径：读的是 `~/.dsh/profiles/web/cordis.patch.yml`（497 行），条目 `:440`–`:461`；插件行开关 `disabled:` 在该条目内缺省（行开着），与 `config.enabled` 分处两个键——两面取值互不写入在配置源上可读。
- 未做：关/开插件行与配置页说明位的实机重放（属用户环境动作，本任务按「未核过 + 重放步骤」记，不编造读数）；未改 `tasks.md`、未 `git add`、未提交。
- 回执口径：`model=deepseek-v4.1-flash`、`reasoning_effort=high`。
