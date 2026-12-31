---
STATUS: DONE
TASK: 7.1
RC: 0
EVIDENCE: task-back/impl-7.1.md
---

## 变更摘要

- 核对型任务（第 1 轮整改后）。本轮按评审裁决就地改写 `docs/todo/20261231-todo项状态汇总.md:44`（N-12 行）一处，使「三处二级页引用已改稿文件名＋失效标注」与任务 6 的落库事实一致；其余既有文档未动。
- C1 落位句：命中恰为六份文件、合计 8 处（cost-panel 1 / open-in-editor 2 / git-worktree 1 / open-design-mcp 2 / figma-mcp 1 / 配置页整包配置槽契约 1）；逐字子句同为 8 处。
- 旧落位句在 `docs/limits/**`、`docs/projects/**` 为 0；判定集合外的残留见观测项 O-8。
- 被改条目内 `待落|未实现|未复核` 合计 0；两份 MCP 的 Connectors 句归一包名后逐字一致。
- 全仓锚点：`docs/` 侧 0 命中；`docs/`+`.kiro/specs/` 原始 53 处全部落在本 spec 目录（本回执与 review-7.1.md 的判据复述 + 其它取证），按规则剔除后剩余 0。
- 组合判据 12 项（10 项带 PASS 判定 + 2 项读数登记）`GATE_FAIL=0`、`RC=0`；`node scripts/check/r-docs/index.mjs` RC=0（`check:docs通过（扫描 12 项）`）。
- `git status --porcelain` 本次只有一处文档改动 + 本回执。

## 证据明细

### 判据口径（取自 design `Testing Strategy`）

判定集合固定为六份：`docs/limits/{cost-panel,open-in-editor,git-worktree,open-design-mcp,figma-mcp}.md` 与 `docs/projects/配置页整包配置槽契约.md`。`docs/limits/ui-plus.md`（非规则 07）与 `docs/limits/plugin-shared.md`（非规则 02）若出现同一措辞只登记观测项。

### R1 第 1 轮整改（评审 REJECTED → 就地改写）

- **问题**：`docs/todo/20261231-todo项状态汇总.md:44`（N-12 行）仍写「`ui-design.md:17-19` 三处锚点仍按原样引用，其失效标注由本 spec 锚点任务承接」，而任务 6 已使该三行带失效标注（`grep -c '该锚点已失效'` = 3），构成需求 7.1 禁止的新旧并存。
- **整改**：只改该行「事项 / 证据」两列——事项改为「Figma 两级页旧台账与二级页锚点均已按撤回改判」；证据改为「三处二级页引用已改为稿文件名＋『该锚点已失效：原二级页由 `20261211-config-page-basics` 撤回』，并同处指向替代真源 `.kiro/specs/20261211-config-page-basics/design.md`，不再保留原二级页节锚点」；来源列补该 ui-design 文件；建议列「须另立 spec」原样保留。其它编号行未动。
- **复核**：`grep -c '由本 spec 锚点任务承接' docs/todo/20261231-todo项状态汇总.md` = 0；`grep -c '该锚点已失效' .kiro/specs/20261203-config-migration-mid/ui-design.md` = 3；`git diff --numstat` 仅 `1 1 docs/todo/20261231-todo项状态汇总.md`（一行内改，行数不变）。
- 该行改写未引入裸锚点文本，故 `docs/` 侧锚点计数仍为 0（见 V6）。

### V1 单条组合命令与读数

命令：`bash /tmp/impl-7.1-verify.sh`（组合 `grep`，日志 `/tmp/impl-7.1-verify.log`），整改后重跑，`RC=0`，输出 13 行：

```
C1 命中总处数           expect=8   actual=8   PASS
C1 命中文件数           expect=6   actual=6   PASS
C1 复述处 open-design-mcp expect=2   actual=2   PASS
C1 复述处 open-in-editor  expect=2   actual=2   PASS
旧落位句 docs/limits/**  expect=0   actual=0   PASS
Connectors 句逐字一致   expect=IDENTICAL actual=IDENTICAL PASS
被改条目 待落|未实现|未复核 expect=0   actual=0   PASS
被改 limits 条目 待落类词 expect=0   actual=0   PASS
#组件详情页 剔除后剩余 expect=0   actual=0   PASS
#组件详情页 原始命中 expect=46  actual=53  (46 为剔除本回执/评审回执复述后的口径)
#包详情页+配置节 判定面 expect=0   actual=0   PASS
#包详情页+配置节 docs/todo全量 expect=0   actual=3   观测项(20261203台账)
GATE_FAIL=0
```

> 备注：脚本内 `expect=46` 一行是「原始命中」的展示行，不计入 `GATE_FAIL`；实测值随本回执与评审回执自身的判据复述而变（详见 V6 分解），恒定判据是「剔除后 0」。

### V2 逐文件读数（C1）

```
$ grep -rc 'Settings 页签、Components 之前' <六份文件>
docs/limits/cost-panel.md:1
docs/limits/open-in-editor.md:2
docs/limits/git-worktree.md:1
docs/limits/open-design-mcp.md:2
docs/limits/figma-mcp.md:1
docs/projects/配置页整包配置槽契约.md:1
合计 8 处 / 6 个文件

$ grep -rc '由宿主渲染在包详情页 Settings 页签、Components 之前' <六份文件>
1 / 2 / 1 / 2 / 1 / 1  →  合计 8 处、6 个文件（与上式一一对应）
```

### V3 旧落位句归零

```
$ grep -rn '描述与行列表之间\|简介与行列表之间' docs/limits docs/projects
（无输出）  RC=1（grep 无匹配）  → 计数 0
```

### V4 两份 MCP 的 Connectors 句

原文 `figma-mcp.md:131` 与 `open-design-mcp.md:45` 只差本包服务名（`` `figma` 服务 `` / `` `open-design` 服务 ``）。把包名归一为 `PKG` 后 `diff`：

```
$ diff /tmp/impl-7.1-c-figma.txt /tmp/impl-7.1-c-od.txt
（无输出）  CONNECTORS_DIFF=IDENTICAL   SENTENCE_LEN=516
```
整句与 design 契约 C4 逐字相符：`官方 Connectors 页只列出 profile 中模块为 @deepseek-ai/dsh-mcp-manager/server 的配置行，不列运行时 mcpManager.register() 注册的服务器，也不提供工具白名单过滤`，后接「覆盖面只到按模块名登记的条目 / 本包由 apply() 注册的 PKG 服务不在其中 / 无白名单开关 / 后果：评估口径偏差」四段。

### V5 被改条目内 `待落|未实现|未复核` 归零

条目范围取自 `git diff -U0 26f6d28^..HEAD` 的四个台账 hunk，展开到条目块（整改后行号不变）：

| 文件 | 条目区 | 计数 |
| --- | --- | --- |
| `docs/todo/20261126-配置聚合待迁移.md` | `198-199`（§6 SC-01） | 0 |
| `docs/todo/20261126-配置聚合待迁移.md` | `220-262`（§7 八行） | 0 |
| `docs/todo/20261205-现状四问盘点.md` | `138-145`、`214-224`、`236-242` | 0 |
| `docs/todo/20261206-补漏清单.md` | `74-92`（A-01）、`210-226`（B-01） | 0 |
| `docs/todo/20261231-todo项状态汇总.md` | `44-45`（N-12、N-13） | 0 |
| 六份 limits / 契约的被改行 | cost-panel `132,135`；figma-mcp `115,120-121,129,131`；prompt-hub `57` | 0 |

同文件其它包条目仍带该状态词（`20261126:207/208/212/213` 的 SC-10/12/15/16、`20261205:57` 人工核验族、汇总表 `20261231:34-38` 的 N-02/N-04/N-05/N-06），按其条目归属不在本 spec 判定面。

### V6 全仓锚点汇总（需求 5.5）

```
$ grep -rn '#组件详情页' docs/ .kiro/specs/ | wc -l
53
  分解：docs/ 侧 0 处；
        本回执 5 处 + 同目录 review-7.1.md 2 处（均为判据命令与读数复述）；
        本 spec 其它文件 46 处：design.md 4 / requirements.md 3 / research.md 9 / tasks.md 8 /
          task-back impl-5.1 3、impl-5.2 2、impl-5.3 4、impl-6 5、review-5.1 2、review-5.2 1、review-5.3 3、review-6 2

$ grep -rn '#组件详情页' docs/ .kiro/specs/ | grep -v '^\.kiro/specs/20261231-docs-ledger-corrections/' | grep -v '/task-back/'
（无输出）  → 剔除后剩余 0
```
裸模式同时覆盖 `xx.html#组件详情页` 与 `20261206:228`、汇总台账 N-12 行的裸写法；`20261203-config-migration-mid/ui-design.md` 内为 0。**注意**：原始读数是会随回执自身复述变化的量（初版读数为 46，评审消息读数为 52，本次为 53），恒定判据只有「剔除后剩余 0」与「`docs/` 侧 0」。

`#包详情页 + 配置节`：本 spec 12 个被改文件内 0；`docs/todo/**` 全量 3 处均在 `20261203-配置页迁移差异.md`（观测项 O-5）；全仓含历史 spec 共 37 处，均在历史 spec 的稿面/取证与上述旧台账，不在判定面。

### 观察项（不在本 spec 改动面，只登记不改写）

- **O-1** `docs/limits/ui-plus.md` 与 `docs/limits/plugin-shared.md`：C1 措辞均为 0，无需登记违规；两文件本次未改。
- **O-2** `docs/todo/20261205-现状四问盘点.md:20`（三处落差含「figma 两级组件页」）、`:22`（「figma-mcp 两级页（稿新于实现）」）、`:207`（表行「不同步（结构）」）仍以「缺口/不同步」口径描述两级页；本 spec 判定面只到 `:141`、`:219-220`、`:240`，这三行属跨 spec 旧口径遗留。
- **O-3** `docs/todo/20261231-todo项状态汇总.md:138`、`:146`（汇总表「未实现/待复核残留」列仍列 N-12、N-13）、`:161`（正文把 N-12/N-13 读作再清理对象）：与已回填的 `:44-45` 并存，属该文件其它列/段落；本轮只允许改 `:44`，未扩面。
- **O-4** `docs/todo/20261117-cost-panel-strip-width.md:19`、`:21`、`:29` 仍写「额度条已加 `max-width: 100%` 自家护栏」「当前不溢出」，与 C8 现行口径（`width: 100%` 跟随槽位、无 `max-width` 护栏）矛盾；该文件不在本 spec 文件清单。
- **O-5** `docs/todo/20261203-配置页迁移差异.md:112/136/153` 三处 `` `xx.html#包详情页 + 配置节` `` 复合锚点：该台账不在本 spec 改动面，未处理。
- **O-6** 历史 spec（`20261125-spec-plugin-config-unified`、`20261203-config-migration-foundation`、`20261205-config-migration-tail`）的 `ui-design.md` / `research-*.md` / `task-back/**` 内保留 `#包详情页 + 配置节` 引用，属当时稿面与取证记录。
- **O-7**（评审 FINDINGS 2 补登）`docs/todo/20261230-0.4.0-限制升级调查.md:24` 含 C1 措辞「`bundle.config` 落在 Settings 页签、Components 之前」——这是仓内第 7 处 C1 形态表述，但该台账是「0.4.0 限制升级调查」的现状记录，不在六份判定集合内，按 design「一致性判据」只登记、不计违规；补该处会让总数为 7，故判据仍按六份文件计 8 处。
- **O-8**（评审 FINDINGS 2 补登）旧落位句残留 4 处，均按 design 口径不计违规（判定面只到 `docs/limits/**` 与 `docs/projects/**`，且这三处属 README / 台账面）：
  - `packages/dsh-figma-mcp/README.md:32`「一级包详情页里、描述与行列表之间的那张卡」
  - `packages/dsh-open-design-mcp/README.md:24`「一级包详情页里、描述与行列表之间的那张卡」
  - `docs/todo/20261206-补漏清单.md:88`（结账段复述「整包节由宿主渲染在包描述与行列表之间」）
  - `docs/todo/20261203-配置页迁移差异.md:149`（同一复述形态）

### 交付面

- 修改：`docs/todo/20261231-todo项状态汇总.md`（仅第 44 行 N-12 行内改，一行进一行出）。
- 新增：`.kiro/specs/20261231-docs-ledger-corrections/task-back/impl-7.1.md`（本回执，覆盖同名旧版）。
- 未改：`tasks.md`、其它 spec 文档、其它 `docs/**`、`packages/**`、`scripts/**`、`docs/standards/**`。
- 未提交（按派发要求）。
