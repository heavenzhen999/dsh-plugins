# 设计文档

## Overview

**Purpose**：本规格补齐规则治理面的人工判定复核字段元检查（N-06），并统一规格实现进度与验收结论的记录口径、完成除本规格自身外的现有规格逐份审计与回填（N-15）。

**Users**：规则维护者、规格实现者与复核者。前者需要在 `pnpm check:gov` 中看到人工判定字段与已知缺口是否被真实登记；后者需要在 `.kiro/specs/` 中分清「任务做完了」与「验收通过了」。

**Impact**：新增一项 `R-GOV-MANUAL-REVIEW` 机械规则与已知缺口清单；不新增依赖、不改生产代码。规格文件只做元数据、勾选与台账回填，不改变既有验收结论的含义。

### Goals

- 用结构化字段与元检查固定人工判定条款的负例复验口径，把未复核条款显式登记为已知缺口，避免无登记流入或假称已复核。
- 把 `phase`、任务勾选限定为实现进度；把验收结论限定为明确的最终校验/收尾记录；完成除本规格自身外的现有 70 份规格的逐份审计与有证据回填。
- 让后续规格在收口时按同一口径把结论、日期和证据路径写回 `spec.json.validation`。

### Non-Goals

- 不实现 N-05：不新增或改写 `R-DESIGN-*` / `R-CONFIG-*` 的机械判据、判定方式与适用范围，不重放这些人工条款。
- 不重放、不补做、不代签现有 34 条未复核人工条款。
- 不改变任何规格已有的验收结论（GO / NO-GO / MANUAL_VERIFY_REQUIRED 保持），不把技术实现完成改写成验收通过。
- 不新增独立规格门禁或独立脚本，不修改包源码、界面与发布物。

## Boundary Commitments

### This Spec Owns

- 人工判定条款 `**负例复验**` 字段的结构、格式与机械条款字段禁用，及对应的 `R-GOV-MANUAL-REVIEW` 规则和负例。
- 已知未复核人工判定条款清单及其与条款的双向一致性。
- `docs/规范维护.md`、`docs/门禁规范.md`、`docs/standards/10-规则治理与提交.md` 中相关口径的同步。
- `.kiro/specs/**` 现存规格的 `phase`、可执行任务勾选、`validation` 摘要的回填口径与审计台账。
- 后续规格收口所需的任务模板、任务生成规则与仓库工作约定。

### Out of Boundary

- 规则 03 原范围的 N-05（设计类 / 配置类机械判据）另立 spec，本规格仅保持其条款与判定方式不变。
- 现有 `R-CONFIG-*`、`R-DESIGN-*` 与实际人工复核（执行注入并判红）的完成度。
- 任何 `packages/**` 源码、测试、依赖、版本号与发版内容。
- 不新增门禁步骤 `STEPS`；新规则由既有 `pnpm check:gov` 承载。
- 不修改 `docs/todo/` 历史快照文档（`20261205-现状四问盘点.md` 等）；只更新仍用于跟踪状态的汇总台账与新增本次审计台账。

### Allowed Dependencies

- `scripts/base/ast/standards.mjs` 的条款结构解析、`scripts/base/ast/markdown.mjs` 的 Markdown AST 解析、`scripts/base/core/repo.mjs` 的读取工具。
- `scripts/check/r-gov/` 现有 `CHECKS` 注册、`addViolation` / `report` 输出形态与 `pnpm check:rule-cases` 夹具机制。
- `docs/规范维护.md` 作为规则机制与已知缺口清单的长期载体；`docs/门禁规范.md` 作为归属与输出口径说明。
- `.kiro/settings/templates/specs/tasks.md`、`.kiro/settings/rules/tasks-generation.md` 与 `AGENTS.md` 作为未来规格的执行约定。

### Revalidation Triggers

- 变更 `R-GOV-MANUAL-REVIEW` 的条款口径、规则编号、字段语法或清单标题时，必须同步规则头、rule-case、规范维护文档与门禁说明。
- 变更人工判定条款的 `**判定方式**` 首句、复核状态或删除条款时，必须同步已知缺口清单并重跑 `pnpm check:gov`。
- 变更 `.kiro/specs/**` 的收口流程、任务模板、或 `validation` 字段形状时，必须回查未来规格的收口自证条款与审计台账口径。
- 变更 `.kiro/` 目录结构或新增脚本文件类型时，必须按 `AGENTS.md` 检查并同步 `docs/项目结构.md` 与仓库布局门禁。

## Architecture

### Existing Architecture Analysis

- 规则治理面已经形成稳定链路：`docs/standards/*.md` 是条款真源；`scripts/check/r-gov/index.mjs` 静态导入各规则；规则通过 `addViolation` 汇总为 `report()` 输出；每条规则同名的 `scripts/rule-cases/r-*.cases.mjs` 在临时夹具上验证「改坏 → 判红 → 还原」。
- `standards.mjs` 已解析条款标题、固定前缀字段、判定类型、首句与行号，但同名前缀只取首次出现、`negativeStatus` 不暴露原始字段文本，无法支撑「重复字段」「格式错误」检查。扩展模型比另写一套 Markdown 解析更省代码、也避免两套规则口径分叉。
- 规格侧没有运行时组件：`.kiro/specs/**` 是 Markdown/JSON 文件树。`spec.json.phase` 与 `validation` 是元数据，`tasks.md` 勾选是进度，`task-back/validate-full.md`、`closeout-*.md` 是证据。现有 `task-back` 结论文案不统一，不能靠一个机械解析器安全推导全部验收结论。

### Architecture Pattern & Boundary Map

选定模式：**「字段自述 + 双向元检查」**（N-06）+ **「进度与验收双轨 + 逐份审计台账」**（N-15）。

```mermaid
flowchart LR
  A[人工判定条款<br/>docs/standards] --> B[standards.mjs<br/>条款与字段模型]
  B --> C[R-GOV-MANUAL-REVIEW]
  R[已知未复核清单<br/>docs/规范维护] --> C
  C --> D[pnpm check:gov]
  M[机械判定条款] --> C
  S[spec.json phase + tasks 勾选] --> P[实现进度]
  E[task-back 最终校验/收尾记录] --> V[validation 摘要]
  V --> Q[验收结论]
  P -. 不得替代 .-> Q
  A2[审计台账] --> S
  A2 --> E
```

**Architecture Integration**：

- 选定模式：规则面扩展现有 `r-gov` 规则链；规格面不新增运行时组件，只以文档规范、模板与台账约束数据。
- 领域边界：`standards.mjs` 负责结构与字段抽取；新规则只负责字段/清单判定与计数；规范维护负责人的可读口径与已知缺口真源；规格元数据与验收证据互不推导。
- 保留既有模式：`R-GOV-RULE-FILE` 的规则头契约、`R-GOV-RULE-CASE-FILE` 的负例契约、`report()` 的 `<文件>[:<行>]: <条款编号>: <消息>` 形态。
- 新组件理由：`r-gov-manual-review.mjs` 是单一职责的新检查，不塞进 `R-GOV-JUDGEMENT-TYPE`；解析器字段扩展是所有规则可复用的共享能力。
- Steering 符合度：`AGENTS.md` 要求规则面改动单独成 spec/提交、条款先于迁移；本设计把条款、夹具、文档与现有条款格式归一放在同一规格；N-05 不越界。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 规则检查脚本 | Node.js ESM（现有运行环境） | 新规则与共享解析器字段扩展 | 不新增依赖 |
| Markdown 解析 | 现有 `mdast` / `remark` 栈（`parseMarkdown`） | 解析已知缺口清单小节与表格 | 沿用 `standards.mjs` 已有解析路径 |
| 规则负例 | 现有 `scripts/rule-cases/*.cases.mjs` + `pnpm check:rule-cases` | 验证八类负例命中新规则 | 夹具只在检查期间临时改写并恢复 |
| 规格元数据 | JSON + Markdown（`.kiro/specs/**`） | `phase`、`tasks.md`、`validation`、审计台账 | 不做运行时接口变更 |

## File Structure Plan

### Directory Structure

```text
scripts/
├── base/ast/
│   ├── standards.mjs                         # 修改：暴露每条规则的负例复验字段行与原始值
│   └── markdown.mjs                          # 复用，不改
├── check/r-gov/
│   ├── index.mjs                             # 修改：注册新规则并汇总人工复核计数
│   └── r-gov-manual-review.mjs               # 新增：N-06 字段与已知缺口检查
└── rule-cases/
    └── r-gov-manual-review.cases.mjs         # 新增：八类违规夹具
docs/
├── standards/
│   ├── 07-客户端运行时与界面.md               # 修改：补 1 条缺字段的未复核说明
│   ├── 08-配置页.md                           # 修改：2 条已复核记录归一格式
│   └── 10-规则治理与提交.md                   # 修改：新增 R-GOV-MANUAL-REVIEW 条款
├── 规范维护.md                                # 修改：口径、已知缺口清单、规格进度/验收分离
├── 门禁规范.md                                # 修改：R-GOV 检查内容登记
└── todo/
    ├── 20270101-规格证据口径与回填台账.md      # 新增：N-15 逐份审计与回填记录
    └── 20261231-todo项状态汇总.md              # 修改：收尾时改判 N-06/N-15，N-05 保持另立
AGENTS.md                                     # 修改：规格收口与验收证据约定入口
.kiro/
├── settings/
│   ├── templates/specs/tasks.md              # 修改：V3 证据写回 validation 规范字段
│   └── rules/tasks-generation.md             # 修改：收尾三票写回口径同步
└── specs/
    ├── */spec.json                           # 修改：缺项回填与 validation 规范化
    └── */tasks.md                            # 修改：有证据的可执行任务回填勾选
```

### Modified Files

- `scripts/base/ast/standards.mjs` — 为每条规则补充全部 `**负例复验**` 字段的出现行与原始值（`negativeFields`），供规则判定重复、缺失与格式；保留现有 `negativeStatus`、`judgement` 等字段的向后兼容。
- `scripts/check/r-gov/r-gov-manual-review.mjs` — 新增 `R-GOV-MANUAL-REVIEW` 规则：按判定类型校验负例复验字段，读取并双向校验 `docs/规范维护.md` 的已知未复核清单，返回人工条款计数；不得修改标准文档。
- `scripts/check/r-gov/index.mjs` — 导入并注册新规则；把人工判定总数、已复核数、已知未复核数并入 `report()` 的成功摘要。
- `scripts/rule-cases/r-gov-manual-review.cases.mjs` — 八类负例夹具：缺字段、状态词非法、已复核格式或日期不合法、未复核说明为空、重复字段、机械条款带字段、未登记未复核、过期缺口条目。
- `docs/standards/10-规则治理与提交.md` — 增加 `R-GOV-MANUAL-REVIEW` 条款，位于 `R-GOV-JUDGEMENT-TYPE` 与 `R-GOV-RETIRED-ANNOTATION` 之间；条款范围覆盖 `docs/standards/*.md`、`!docs/standards/README.md`、`docs/规范维护.md`。
- `docs/规范维护.md` — §1.4-4 改为人工判定负例复验必填与两态规范，补上「已知未复核缺口」小节和 34 条清单；§2.2 同步取消「负例复验可选」的旧句；§6.1 增加「实现进度与验收证据」口径与未来收口要求；不改写历史快照文档。
- `docs/门禁规范.md` — 在 `R-GOV-` 行或承载说明中写明 `pnpm check:gov` 同时检查人工判定负例复验字段与已知未复核清单；不新增门禁步骤或命令。
- `docs/standards/07-客户端运行时与界面.md` — 只为缺字段的 `R-CLIENT-DEPENDENCY-FAILOPEN` 补一条基于其判定步骤的 `未复核——` 说明；不改约定、不声称已复核。
- `docs/standards/08-配置页.md` — 将 `R-CONFIG-ENABLE-GATES` / `R-CONFIG-SECTION-ORDER` 两条已有 `已复核（日期）。` 记录归一为 `已复核——日期：…`；复核事实原样保留，不改判据。
- `AGENTS.md` — 在「工作区约定」补充一段规格收口规则：进度与验收分离、`phase`/勾选不是验收证据、验证结论与证据写回 `spec.json.validation`。
- `.kiro/settings/templates/specs/tasks.md` — V3 的完成条件明确写回 `spec.json.validation` 的 `final_verdict`、`final_closed_at`、`final_closeout`；V1/V2/V3 的证据复用口径不变，并注明勾选只作进度。
- `.kiro/settings/rules/tasks-generation.md` — §3.1 证据复用与 V3 摘要同步，指向上述模板口径，不改变「全量证据只跑一次」规则。
- `docs/todo/20270101-规格证据口径与回填台账.md` — 新增逐份审计台账（审计对象为除本规格自身外的现存规格；基线 70 行，含原/后 phase、可执行任务完成数、未勾项处置、验收结论及证据、动作）；开头记录审计时点、范围与判定规则。
- `.kiro/specs/*/spec.json` — 按台账回填 `phase`；为原记录已明确且有裁决依据的规格补齐/归一 `validation` 三字段；保留既有额外键与原有结论。
- `.kiro/specs/*/tasks.md` — 只回填经证据确认的漏勾可执行任务；不改写任务正文，不把分组标题计入完成数。
- `docs/todo/20261231-todo项状态汇总.md` — 在本规格收尾（任务 6.3）时按实际收口结果将 N-06 / N-15 改判并指向本规格收口证据，保留 34 条未复核缺口与 N-05 另立规格的说明；不得在 V1/V2 证据形成前写成已完成。
- `docs/项目结构.md` / `.repo-lint.yaml` — 只有当前布局门禁要求登记本次新增文件时同步；若既有模式已覆盖，则不动并记录核验结果。

## System Flows

### N-06 字段与登记判定

```mermaid
flowchart TD
  A[读取全部条款结构] --> B{判定类型}
  B -->|人工| C[收集负例复验字段出现项]
  C --> D{恰有一条?}
  D -->|否| X[报告缺失或重复]
  D -->|是| E{状态}
  E -->|已复核| F{规范日期与非空消息?}
  F -->|否| X
  F -->|是| G[计入已复核]
  E -->|未复核| H{非空说明?}
  H -->|否| X
  H -->|是| I[计入未复核集]
  E -->|其他| X
  B -->|机械| J{无负例复验字段?}
  J -->|否| X
  J -->|是| K[不检查]
  A --> L[解析规范维护的已知缺口表]
  I --> M[与清单双向比对]
  L --> M
  G --> N[清单不得含已复核/不存在条款]
  M --> N
  N -->|不一致| X
  N -->|一致| O[输出总数/已复核/已知未复核]
```

关键决策：未知或缺失的判定类型不由本规则重复判定，交给 `R-GOV-JUDGEMENT-TYPE`；本规则只处理人工与机械两类。清单小节缺失或不是表格时按「判定无法执行」报出，不静默放行。

### N-15 规格收口与证据流

1. 实现过程只改写 `tasks.md` 的可执行任务勾选；全部可执行任务完成后，`phase` 才能回填 `implementation-complete`。
2. V1 出最终校验结论，V2 核对 `FEATURE_GO` 断言；只有 V3 把已有明确结论、日期与证据路径写入 `spec.json.validation`，不为没有明确结论的规格补造。
3. 历史回填先逐份读取原 `spec.json`、`tasks.md` 与 `task-back` 证据，再写审计台账，最后才改文件；容器标题的勾选状态原样保留。

## Requirements Traceability

| 需求 | 设计落点 | 验证方式 |
| --- | --- | --- |
| 1.1 | C1 字段模型、C2 人工判定分支 | `pnpm check:gov` 在缺字段/重复字段夹具判红；真实标准通过 |
| 1.2 | C2 违规输出 | rule-case 缺字段、重复字段、非法状态；违规含文件/行/条款 |
| 1.3 | C2 已复核语法与真实日期校验 | rule-case 合法与非法日期（如 2026-02-30）；现有 4 条归一后通过 |
| 1.4 | C2 已复核校验 | rule-case 缺失日期/空消息段判红 |
| 1.5 | C2 机械判定分支 | 全量 `pnpm check:gov` 通过；标准中无机械条款带该字段 |
| 1.6 | C2 机械条款禁用分支 | rule-case 机械条款追加负例复验字段判红 |
| 2.1 | C2 已知缺口读取、C3 清单 | 初始清单 34 条，与真实未复核集合相等；`pnpm check:gov` 通过 |
| 2.2 | C2 双向比对 | rule-case 未登记未复核、重复登记、已复核/不存在条目判红 |
| 2.3 | C2 未复核非空说明校验 | rule-case 空说明判红 |
| 2.4 | C2 统计返回、C2 index 汇总 | `pnpm check:gov` 通过时摘要含「人工判定 38 条（已复核 4、已知未复核 34）」；违规退出 1 |
| 3.1 | C2 规则、C3 标准条款 | 规则编号/标题/范围与标准一致；`pnpm check:gov` 执行该规则 |
| 3.2 | C3 规范维护与门禁说明 | 人工检查相关小节含必填、两态、清单位置、已删旧句 |
| 3.3 | C4 八类 rule-case | `pnpm check:rule-cases` 全绿，八个夹具各自命中 `R-GOV-MANUAL-REVIEW` |
| 3.4 | C3 现有条款归一 | `git diff` 只改字段说明/格式，不改判定类型或步骤；已复核仍为 4 条（其中 2 条格式归一） |
| 3.5 | C2/C3/C4 | `pnpm check:gov`、`pnpm check:all` RC=0 |
| 4.1 | C5 规范维护 §6.1、AGENTS | 文档检查：明确 phase/勾选只表示进度，非验收证据 |
| 4.2 | C5、C6 台账 | 台账保留既有 `NO-GO` + `implementation-complete` 行，不强制改判成 GO |
| 4.3 | C5 口径、C6 审计 | 仅从明确最终记录回填；缺记录行写「验收未登记」；无推断句 |
| 4.4 | C6 审计算法、C5 模板说明 | 临时统计脚本与台账均按可执行任务口径；容器标题未勾不报未完成 |
| 5.1 | C6 审计台账 | 台账覆盖除本规格自身外的全部现存规格（基线 70 行），字段完整 |
| 5.2 | C6 逐份处置 | 每个未勾可执行任务（当前 1 个）在台账有漏勾/豁免/待验收结论与证据 |
| 5.3 | C6 phase 回填 | 回填后全部可执行任务完成且证据充分的规格为 `implementation-complete`；例外在台账说明 |
| 5.4 | C6 validation 回填 | 仅对三要素可确认的记录回填；所有 `validation` 的 closeout 路径实际存在 |
| 5.5 | C6 数据修改 | 全部 `spec.json` 可解析；旧结论值逐份核对未改写；台账与重算结果一致 |
| 5.6 | C6、验证 | `pnpm check:all` RC=0 |
| 6.1 | C5 文档/模板/AGENTS | 检查三处均有收口写回 `spec.json.validation` 的要求 |
| 6.2 | C5 字段定义、C6 归一 | 新写/回填字段符合枚举、日期、相对路径；旧缺项未推断（台账记明） |
| 6.3 | C3/C6 收尾 V3 记录与审计台账 | V1/V2 完成后据收口证据改判汇总台账 N-06/N-15，保留已知缺口与 N-05 另立事实，并复核文档；V1/V2 不把该 V3 回写视为未满足项 |
| 6.4 | 边界守护 | 最终 diff 中无 `R-DESIGN-*` / `R-CONFIG-*` 条款、规则或适用范围改动；未重放人工条款 |

## Components and Interfaces

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖 | 契约 |
| --- | --- | --- | --- | --- | --- |
| C1 StandardsFieldModel | 共享解析 | 暴露每条标准的全部负例复验字段 | 1.1–1.6 | 现有 mdast 条款模型 | 内存模型 |
| C2 ManualReviewCheck | 规则治理 | 校验字段、双向校验已知缺口并返回统计 | 1.1–2.4, 3.1, 3.5 | C1, C3, 规则框架 | 规则导出/报告 |
| C3 RegistryAndGovernanceDocs | 规则治理文档 | 承载清单、条款与口径同步 | 2.1, 2.2, 3.1–3.5, 6.3 | 现有规范体系 | 文档契约 |
| C4 NegativeCaseSuite | 规则测试 | 以夹具验证八类违规命中 | 1.1, 1.2, 1.3, 1.4, 1.6, 2.2, 2.3, 3.3 | C2, rule-case 框架 | 夹具数组 |
| C5 SpecEvidenceConvention | 规格治理 | 定义进度与验收分离、写回字段和后续自证 | 4.1–4.4, 6.1, 6.2 | AGENTS、模板、规范维护 | 文档/模板契约 |
| C6 AuditLedgerAndBackfill | 规格治理 | 逐份审计、处置与回填现存规格 | 4.2–4.4, 5.1–5.6, 6.2, 6.3 | C5, 已存规格与证据 | 审计台账 + 数据修改 |

### 规则治理层

#### C1 StandardsFieldModel

| 字段 | 细节 |
| --- | --- |
| Intent | 在不复制 Markdown 解析器的前提下，为规则提供每条条款全部负例复验字段的行号和文本。 |
| Requirements | 1.1, 1.2, 1.5, 1.6 |
| Owner | `scripts/base/ast/standards.mjs` |

**Responsibilities & Constraints**

- 在 `clauseBlocks` 产出的 `block.body` 上收集所有 `**负例复验**` 前缀行；每条规则暴露 `negativeFields: { line: number, value: string }[]`，`value` 为冒号后原文（去掉外部空白但保留正文），`line` 为 1-based 原始行号。
- 保持 `negativeStatus` 仍代表首次出现的状态词，不改变既有调用方；`negativeFields` 为空数组而非 `undefined`。
- 只处理条款块正文，不把代码块、注释与其它章节误当字段（沿用已有屏蔽/过滤）。

**Contracts**：State [x]

```ts
interface StandardNegativeField {
  line: number
  value: string
}

interface StandardRuleBase {
  // 既有字段保留...
  negativeFields: readonly StandardNegativeField[]
}
```

**Implementation Notes**：校验在 C2 读取后完成；共享模型不包含阈值、格式判断与文案。

#### C2 ManualReviewCheck

| 字段 | 细节 |
| --- | --- |
| Intent | 以一条 `R-GOV-MANUAL-REVIEW` 规则把人工/机械判定条款的字段纪律与已知缺口登记变成可执行门禁。 |
| Requirements | 1.1–2.4, 3.1, 3.5 |
| Owner | `scripts/check/r-gov/r-gov-manual-review.mjs`、`scripts/check/r-gov/index.mjs` |

**Responsibilities & Constraints**

- 只处理 `type === '人工'` 与 `type === '机械'` 的条款；`type === null` 留给 `R-GOV-JUDGEMENT-TYPE`，不重复报同一问题。
- 对人工条款：应恰有 1 条 `negativeFields`；状态只能是 `已复核` 或 `未复核`；`已复核` 必须匹配 `^已复核——(\d{4}-\d{2}-\d{2})：(\S.*)$` 且日期为真实日历日，消息段非空；`未复核` 必须匹配 `^未复核——(\S.*)$`（去掉 em dash 后非空），否则分别报违规。缺失与重复分别报出，重复时不再对该块做状态格式判定，避免同一根因重复刷屏。
- 对机械条款：`negativeFields.length > 0` 即报违规；不要求机械条款写任何复核字段。
- 读取 `docs/规范维护.md` 中标题为 `#### 已知未复核的人工判定条款` 的小节内第一张表格，取每一行第一列的 `R-...` 编号作为清单。小节或表格缺失时报「判定无法执行」；不静默通过。
- 双向校验：每个 `未复核` 人工条款必须恰好出现在清单一次；清单条目不重复，且必须是现存、人工、当前状态为 `未复核` 的条款。
- 返回统计：`manualRules`、`manualReviewed`、`manualKnownUnreviewed`（清单元数据以真实登记为准；若有违规仍返回实际读数供摘要使用）。规则导出 `name` 与 `check`，由 `index.mjs` 按 `CHECKS` 导入。
- `index.mjs` 将统计拼入成功摘要，例如 `...、人工判定 38 条（已复核 4、已知未复核 34）`；违规时仍由 `report()` 输出标准违规行与退出码 1。

**Contracts**：Service [x]

```ts
// r-gov-manual-review.mjs
export const name: 'R-GOV-MANUAL-REVIEW'
export const check: {
  name: string
  run(): { manualRules: number; manualReviewed: number; manualKnownUnreviewed: number }
}

// index.mjs
const CHECKS = [
  rGovClauseConcise,
  rGovClauseScope,
  rGovJudgementType,
  rGovManualReview,
  rGovRetiredAnnotation,
  rGovRuleFile,
  rGovRuleCaseFile,
]
```

**Implementation Notes**：所需违规消息至少涵盖：缺少字段、重复字段、非法状态、已复核格式/真实日期不合法、未复核说明缺失、机械条款带字段、未复核条款未登记、清单重复条目、清单条目过期。违规行用 `addViolation(RULE_NAME, file, message, line)`，文件/行采用条款或 `docs/规范维护.md` 的位置；消息不含文件名与规则编号重复。

#### C3 RegistryAndGovernanceDocs

| 字段 | 细节 |
| --- | --- |
| Intent | 在规范维护文档中保留一份可见、可核对的已知未复核清单，并同步规则治理的条款、门禁与现有字段。 |
| Requirements | 2.1, 2.2, 3.1–3.5, 6.3 |
| Owner | `docs/规范维护.md`、`docs/门禁规范.md`、`docs/standards/10-规则治理与提交.md`、`docs/standards/07-客户端运行时与界面.md`、`docs/standards/08-配置页.md` |

**Responsibilities & Constraints**

- `docs/规范维护.md` §1.4-4 下新增固定标题 `#### 已知未复核的人工判定条款` 与表格，首列是 `\`R-...\`` 条款编号，另两列可写所在文件与缺口说明；初始登记当前 34 条（07 的 1 条、08 的 26 条、09 的 7 条）。清单是机器与人都可读的唯一登记真源。按 §6.7 的计数纪律，规范维护正文只列条目、不写死数量；数量由检查摘要动态输出，审计台账里的数量是带日期的快照读数。
- 同步 §1.4-4 与 §2.2：人工判定的 `**负例复验**` 不再可选；两种状态与格式按 C2；说明「已复核只表示录下复核记录、不等同当前 HEAD 全绿」，并删除「复核状态没有门禁判据」旧句；替换为指向 `R-GOV-MANUAL-REVIEW` 的检查说明。
- 在 `docs/standards/10-规则治理与提交.md` 按 `R-GOV-MANUAL-REVIEW` 新增机械条款：条款正文列明字段要求、对机械判定的禁用、已知缺口的双向登记与不重复；范围写 `docs/standards/*.md`、`!docs/standards/README.md`、`docs/规范维护.md`；判定方式按既有短句写法并指明 `pnpm check:gov`。规则头由实现照 `R-GOV-RULE-FILE` 同步。
- `docs/门禁规范.md` 的 `R-GOV-` 行或其对应说明写明 `pnpm check:gov` 现在包含人工复核字段与已知缺口检查；不新增 `STEPS` 项。
- 现有条款归一：
  - `07-客户端运行时与界面.md` 的 `R-CLIENT-DEPENDENCY-FAILOPEN` 补 `**负例复验**：未复核——<基于现有判定步骤的注入与期望说明>`，不写已复核。
  - `08-配置页.md` 的 `R-CONFIG-ENABLE-GATES`、`R-CONFIG-SECTION-ORDER` 两条已复核记录把 `已复核（2027-01-01）。` 改为 `已复核——2027-01-01：`，其余原文保留。
  - 其余 33 条 `未复核` 只核对其登记；不重放、不改写为已复核。
- `docs/规范维护.md` §6.1 的规格证据口径由 C5 负责；C3 不改历史快照（如 `docs/todo/20261205-现状四问盘点.md`）。

**Contracts**：文档契约 [x]

```markdown
### 1.4 引用边界

#### 已知未复核的人工判定条款

| 条款 | 所在文件 | 缺口说明 |
| --- | --- | --- |
| `R-...` | `docs/standards/...` | ... |
```

**Implementation Notes**：清单表只增删真实状态变化对应的行；复核一条后同时从清单移除并在其条款写入合法 `已复核——日期：消息` 记录。表格不包含会误导为已完成人工复核的文案。

#### C4 NegativeCaseSuite

| 字段 | 细节 |
| --- | --- |
| Intent | 证明新规则对八类错误形态确实判红，并让负例成为规则契约的一部分。 |
| Requirements | 1.1, 1.2, 1.3, 1.4, 1.6, 2.2, 2.3, 3.3 |
| Owner | `scripts/rule-cases/r-gov-manual-review.cases.mjs` |

**Responsibilities & Constraints**

- 导出非空数组，每个范例只使用 `files` 或 `append`，路径为仓库相对路径；由 `pnpm check:rule-cases` 驱动 `scripts/check/r-gov/index.mjs R-GOV-MANUAL-REVIEW`，临时修改后恢复。
- 至少包含以下可区分违规（每类至少一个范例）：
  1. 在标准文件末尾追加一条人工判定条款，缺少 `**负例复验**` 字段。
  2. 追加一条人工判定条款，写非规范的 `已复核（2027-01-01）。…` 或非法日期（如 `已复核——2026-02-30：…`）。
  3. 追加一条人工判定条款，写两条 `**负例复验**` 字段。
  4. 追加一条机械判定条款，带 `**负例复验**` 字段。
  5. 追加一条人工判定条款，写 `未复核——…` 但不在已知缺口清单中。
  6. 使已知缺口清单包含一个已复核、已删除或非人工的条款编号，构成过期条目；夹具必须保证测试焦点是 stale 条目（清单覆盖真实未复核集合后只多出该条）。
  7. 追加一条人工判定条款，状态词不在两态之内（例如 `待复核——…`）。
  8. 追加一条人工判定条款，写 `未复核——` 且说明为空，或缺少非空说明。
- 每个范例的载体应以 `R-GOV-MANUAL-REVIEW` 违规结束；测试目标不是验证其他规则。
- 追加/覆盖文件用临时夹具完成后必须恢复，不留下新条款或测试清单。

**Contracts**：Service [x]

```js
export default [
  { append: { 'docs/standards/10-规则治理与提交.md': '...' } },
  // 其余七类...
]
```

**Implementation Notes**：`R-GOV-RULE-CASE-FILE` 会对范例字段、默认导出和载体命中逐项校验；实现前先看同目录现有 `r-gov-*.cases.mjs` 的写法，不伪造未支持的 `patch` 字段。

### 规格证据层

#### C5 SpecEvidenceConvention

| 字段 | 细节 |
| --- | --- |
| Intent | 用一份可被规格执行者读到的约定把「实现进度」与「验收结论」分开，并定义未来收口写回格式。 |
| Requirements | 4.1–4.4, 6.1, 6.2 |
| Owner | `docs/规范维护.md` §6.1、`AGENTS.md`、`.kiro/settings/templates/specs/tasks.md`、`.kiro/settings/rules/tasks-generation.md` |

**Responsibilities & Constraints**

- `docs/规范维护.md` §6.1 增加「实现进度与验收证据」子节，至少写清：
  - `spec.json.phase` 与 `tasks.md` 勾选只记录实现进度；`implementation-complete` 只表示实现任务完成，不表示验收通过，也不与 `NO-GO` / `MANUAL_VERIFY_REQUIRED` 矛盾。
  - 验收结论只能来自该规格 `task-back` 中明确的最终校验/收尾记录，或据其写入的 `spec.json.validation`；无记录即「验收未登记」，不得从 `phase` 或勾选推断。
  - `validation` 的规范字段为 `final_verdict`（`GO` / `NO-GO` / `MANUAL_VERIFY_REQUIRED`）、`final_closed_at`（真实 `YYYY-MM-DD`）、`final_closeout`（相对规格目录、位于 `task-back/` 下的存在文件）；旧记录缺少任一项且原记录不能确认时不补造，台账说明。
  - 可执行任务口径：叶子 `N.M` 与无子任务的顶层 `N.` 计为可执行任务；带 `N.M` 子任务的顶层 `N.` 只作分组容器，其勾选不计完成度也不要求回勾。
- 在 `AGENTS.md` 的「工作区约定」加一段短文，放在规则面/验证约定附近，把同一条收口纪律变为进入仓库的必读入口。
- `.kiro/settings/templates/specs/tasks.md` 的 V3 完成条件写明：将已有最终 `verdict`、日期与证据路径写回 `spec.json.validation`（`final_verdict`、`final_closed_at`、`final_closeout`），不把 `phase` 或任务勾选当验收证据；`.kiro/settings/rules/tasks-generation.md` §3.1/§3.3 同步同一表述。V1 出结论、V2 判断言、V3 落证据的三票分离与「同一份证据只跑一次」保持不变。
- 不修改用户级 `~/.agents/skills/kiro-*` 技能正文，也不在此规格引入新自动化门禁；约定靠仓库文件与现有 kiro 模板生效。

**Contracts**：State [x]

```ts
type FinalVerdict = 'GO' | 'NO-GO' | 'MANUAL_VERIFY_REQUIRED'

interface SpecValidation {
  final_verdict: FinalVerdict
  final_closed_at: string // YYYY-MM-DD
  final_closeout: string // task-back/<existing>.md，相对规格目录
}
```

**Implementation Notes**：模板与规范中的措辞要说明 `phase` 的进度语义，不要写成「phase 无意义」；也不要把 `validation` 写成门禁强制字段导致旧规格大面积失败。`AGENTS.md` 的补充保持一两句，避免复制整段规范。

#### C6 AuditLedgerAndBackfill

| 字段 | 细节 |
| --- | --- |
| Intent | 对除本规格自身外的现存全部规格逐份形成可追溯的审计结论，只按证据回填进度、勾选与验收摘要，并留下未决项。 |
| Requirements | 4.2–4.4, 5.1–5.6, 6.2, 6.3 |
| Owner | `docs/todo/20270101-规格证据口径与回填台账.md`、`.kiro/specs/*/spec.json`、`.kiro/specs/*/tasks.md`、`docs/todo/20261231-todo项状态汇总.md` |

**Responsibilities & Constraints**

- **基线采集（从实现时重新重扫）**：先列出 `.kiro/specs/` 下所有含 `spec.json` 的目录，解析 JSON 与 `tasks.md`；记录审计日期、当前 HEAD 与规格总数。2027-01-01 在 `worktree/auto-b1203fc3@2bdd946` 的基线为 **70 份**：58 份 `implementation-complete`、12 份 `tasks-generated`；42 份无 `validation`、28 份有；1 个可执行任务未勾（`20261211-config-page-basics-rules` 的第 8 项），其余未勾是容器标题。上述数字是基线，不是硬编码验收常数；审计时以重扫为准。**审计对象排除本规格 `20270101-rule-review-spec-evidence` 自身**：它在实现期才出现，由本规格的收尾任务按新口径自证，不纳入存量回填；因此当前目录虽然因它多了一份，台账仍不把它计入。
- **任务计数**：先收集每个顶层 `N.` 的 `N.M` 子项；有子项的顶层 `N.` 是容器，不计数；没有子项的顶层 `N.` 本身就是可执行任务。叶子 `N.M` 与这种顶层任务共同构成 `executable_total`；`[x]`/`[X]` 计入完成。容器未勾的数量单列但不作未完成；任务正文、`_Blocked:_`、`_Accepted:_` 等只在归因时读取，不改写。
- **未勾可执行任务处置**：对每个未勾可执行任务，在台账写 `漏勾 / 豁免 / 待验收` 之一并给证据；只有证据表明工作已完成时才把它勾上。证据不足时保持未勾，写明缺什么。当前基线只有 1 个可执行未勾项：若 `20261211-config-page-basics-rules` 的最终收尾记录能证明其任务 8 的提交/门禁/文本回归已完成，可归为漏勾并回填；否则列为待验收。
- **phase 回填**：不把 `implementation-complete` 改成别的值，不因验收为 `NO-GO` / `MANUAL_VERIFY_REQUIRED` 回退既有状态。对 `tasks-generated` 的规格，仅当全部可执行任务已勾且存在明确的最终验证/收尾记录（验证结论可以是 `GO`、`NO-GO` 或 `MANUAL_VERIFY_REQUIRED`）时回填为 `implementation-complete`；否则保持原值并在台账写原因。基线中 12 份 `tasks-generated` 的可执行任务均完成且各有验证记录，其中 `20261229-session-notification-host-playback` 的明确结论为 `NO-GO`，这不妨碍其实现阶段的回填；不得把它的验收结论改成 GO。
- **validation 回填与归一**：
  1. 已有 `validation` 的规格，若三字段齐全且合法则保留；若像 `20261111-figma-tools-context-slim` 只有 `result` / `evidence` / `assert` / `audit` 等旧键，只有能从记录或最终证据明确确认结论、日期、证据路径三者时才新增/归一 `final_*` 三字段（可保留原额外键）；任何一项不能确认则保留旧记录原样，台账注明不足。
  2. 无 `validation` 的规格，只有在某份明确标注为最终校验/收尾的记录中同时具备结论、日期与证据路径时，才写入 `final_verdict` / `final_closed_at` / `final_closeout`，其中 `final_verdict` 只取原结论，`final_closeout` 为相对规格目录、位于 `task-back/` 下且存在的文件。原记录只有 V1 中间结论而 V2 为 `MANUAL_VERIFY_REQUIRED` / 收尾改判时，以最终记录为准（如 host-playback 以 `NO-GO` 为准）。
  3. 没有明确三要素的规格保持无 `validation`，台账在验收栏写「验收结论未登记」并列出查到的证据文件名；不把文件日期、提交日期、复选框或 phase 冒充最终结论日期。
- **待办台账**：N-06、N-15 的最终状态改判与收口证据指针留到任务 6.3，在 V1/V2 形成本规格的最终证据之后把汇总台账 `docs/todo/20261231-todo项状态汇总.md` 对应项改判为已完成并引用 `task-back/validate-full.md` 等收口证据；N-06 的 34 条已知未复核缺口保留可见（不能通过改判消失），N-05 保持「另立规格」而不是关闭。历史快照 `20261205-现状四问盘点.md` 不改写。
- **审计台账格式**：见 Data Models。先落台账，再改数据；修改后重跑计数并与台账逐行比对。审计用的一次性只读脚本不提交。不得重写任何 requirements/design/task-back 报告或改写既有 verdict。

**Contracts**：State [x]

```ts
interface SpecAuditRow {
  spec: string
  phaseBefore: 'implementation-complete' | 'tasks-generated' | string
  phaseAfter: string
  executableDone: number
  executableTotal: number
  uncheckedDisposition: '无' | '漏勾' | '豁免' | '待验收'
  acceptance: string // 已登记 verdict + 证据，或「验收结论未登记」+ 已查证据
  action: string
}
```

**Implementation Notes**：先做 N-06 的清单/规范与 N-15 的口径文档，再做逐份审计与回填，避免规则生效后遇到同名文档冲突；最终验证只在审计和台账都自洽后运行。若实现过程中新出现规格，必须纳入台账并重新计算基线，不能沿用旧总数。

## Data Models

### Domain Model

- **已知复核缺口**：一条人工判定、当前 `未复核` 的条款编号，必须与规范维护清单相等集合。它不是失败例外，而是公开债务。
- **复核记录**：人工判定条款的 `已复核` 或 `未复核` 字段；`已复核` 含真实日期与消息段，`未复核` 含非空说明，不代表已复核。
- **规格实现进度**：`phase` + 可执行任务勾选；只表达是否完成实现工作。
- **规格验收结论**：最终校验/收尾记录的 verdict，必要时汇总进 `spec.json.validation`；与实现进度独立。

### Logical Data Model

**已知未复核清单行**

```ts
interface KnownReviewGap {
  id: string          // R-... 条款编号
  file: string        // 所在标准文件（供人读，检查只校验 id）
  note: string        // 缺口说明
  line: number        // 计算得到的表格行号，用于报错
}
```

**validation 规范 JSON 形状**（保持原有的额外键；下面只列规范三字段）

```json
{
  "validation": {
    "final_verdict": "GO",
    "final_closed_at": "2026-12-31",
    "final_closeout": "task-back/closeout-20261231.md"
  }
}
```

**审计台账行**（Markdown 表格，六列）：

| 规格 | phase 前→后 | 可执行任务（完成/总数） | 未勾可执行任务处置 | 验收结论与证据 | 本轮动作 |
| --- | --- | --- | --- | --- | --- |
| `20270101-...` | `tasks-generated`→`implementation-complete` | `10/10` | 无 | `NO-GO`，`task-back/closeout-20261231.md`（示例） | 回填 phase；不改验收 |

### Data Contracts & Integration

- `R-GOV-MANUAL-REVIEW` 通过 `readStandardStructure()` 读取每条规则的 `type`、`negativeFields`、`negativeStatus`、`id`、`file`、`line`；不再读原始标准文件做第二遍正则。
- 已知缺口清单通过 `docs/规范维护.md` 的固定 `#### 已知未复核的人工判定条款` 标题定位，用 `parseMarkdown` 取其后第一张表；表头首列为条款，单元格可含反引号。标题或表格缺失即失败，不猜测别处的同名表格。
- `spec.json.validation` 由规格收口写入、由人工/审计读取；本规格不为它新增仓库机械门禁，不改变 `.kiro/settings` 的审批语义。
- 审计台账是记录性文档（`docs/todo`，不作规范依据）；它引用 `.kiro/specs` 且不进入规范条款的引用范围。

## Error Handling

### Error Strategy

- 规则面「判不了按失败计」：标准或清单缺失、无法解析、标题/表不存在时产出违规/无法判定项，不静默通过；每处违规一行含文件、行号、规则编号与消息。
- 数据面「证据不足则不动」：规格 JSON 解析失败、证据路径不存在、日期非法、最终结论矛盾时，停止改写该规格并在台账说明；不回退或编造。
- 不把中间 V1 结论当最终验收：同一记录同时存在 V1 GO 与 V2/closeout NO-GO 时取最终记录；若无法判断哪份是最终记录，台账写未登记/待确认，不改写既有 verdict。

### Error Categories and Responses

| 场景 | 输出/处置 |
| --- | --- |
| 人工条款缺/重复 `负例复验` | `R-GOV-MANUAL-REVIEW` 违规，文件/行/条款，退出 1 |
| `已复核` 格式或日期非法 | 同上；不把记录归一为已复核通过 |
| 机械条款带 `负例复验` | 同上 |
| 未复核条款未登记/清单 stale/重复 | 同上，消息含对应条款编号 |
| 清单小节或表格缺失 | 报判定无法执行，退出 1，不跳过 |
| spec.json 无法解析或 validation 字段类型不符 | 停止处理该规格，台账记录，不写回 |
| 验收证据缺日期/路径/结论 | 不生成 validation，台账写未登记及已查证据 |
| 规格计数与台账不一致 | 重跑只读审计并修正台账/数据后再进行最终验证 |

### Monitoring

- `pnpm check:gov` 成功摘要显示人工判定总数、已复核数与已知未复核数，任何变化可从摘要直接看到。
- 审计台账的汇总段列出规格总数、phase 回填数、可执行任务回填数、validation 补记数与未登记数；最终 `validate-full.md` 写明复跑方法与读数。

## Testing Strategy

### N-06 规则与文档

- 先在临时夹具上跑新规则：缺字段、非法状态词、非法已复核格式/日期、未复核说明为空、重复字段、机械条款带字段、未登记未复核、stale 清单条目，各自应得到 `R-GOV-MANUAL-REVIEW` 违规并按检查器退出 1。
- 运行 `pnpm check:gov`，期望 RC=0 且成功摘要含真实人工判定计数（基线 38 条：4 已复核、34 已知未复核，实施时重扫为准）；核对清单与标准人工条款集合相等、无 stale/重复。
- 运行 `pnpm check:rule-cases`，确认新规则同名负例文件被装载，八个案例全部命中；不要用 `--shard` 跳过本规则的验证。
- 运行 `pnpm fmt:check` 与 `pnpm check:docs`，确认标准/规范文档格式与链接通过；新规则头符合 `R-GOV-RULE-FILE`，新条款符合 `R-GOV-CLAUSE-CONCISE` / `R-GOV-CLAUSE-SCOPE`。

### N-15 规格审计与回填

- 用一次临时只读脚本重算每个规格的可执行任务与 `phase`/`validation` 状态，确认：台账行数与现存规格数减一（排除本规格自身）一致；每个规格的 phase 与“全完成且有最终记录”的条件一致；所有修改过的 JSON 可解析；所有 `final_closeout` 路径存在；无既有 verdict 被改写；剩余未勾可执行任务只有台账登记的待验收/豁免项。
- 任务 6.3 是 V1/V2 之后的 V3 收口动作：V1 覆盖矩阵与 V2 完成断言在评估实现和证据时，把需求 6.3 的台账回写记为「由任务 6.3 承接」且不列为缺件；任务 6.3 完成后以自身可观察结果与 `pnpm check:docs` 复核记录自证，避免验收与改判互相等待。
- 人工抽查 3–5 份有代表性的规格：一份 `implementation-complete` + `NO-GO`（如 `20261203-config-migration-mid`）、一份有 legacy validation 的 `20261111-figma-tools-context-slim`、一份 `tasks-generated` + GO、一份 `tasks-generated` + NO-GO（`20261229-session-notification-host-playback`）、以及唯一未勾可执行任务的 `20261211-config-page-basics-rules`；确认审计结论对证据的来源与取值正确。
- 检查规范维护 §6.1、`AGENTS.md`、`tasks.md` 模板与 `tasks-generation.md` 四处口径一致；抽查链接/标题/路径存在。
- 全量门禁只在所有编辑完成后运行一次 `pnpm check:all`，记录 RC、失败清单与证据路径到本 spec 的 `task-back/validate-full.md`；不在每次小改后重复全量。

### Default gates

- 不新增测试命令、不修改 `package.json`、不触碰 `scripts/check-all/gates.mjs`；最终成功必须由 `pnpm check:all` 的完整结果支持。失败时先修复受影响的最小面（`check:gov` / `check:rule-cases` / `check:docs` / `fmt:check`），再重跑全量一次。

## Migration Strategy

1. 在 worktree 先跑依赖安装与改动前基线（`pnpm install --frozen-lockfile`、`pnpm check:all`），记录初始读数。
2. 完成 N-06：C1 字段模型 + C2 规则 + C3 标准条款/规范维护/清单与现有条款归一 + C4 负例，作为一个规则面整体验证 `check:gov`、`check:rule-cases`、`fmt:check`、`check:docs`。
3. 完成 N-15 的约定与模板（C5）；以 C6 的逐份审计生成台账，再回填除本规格自身外现存规格的 `spec.json` 与 `tasks.md`。汇总台账中的 N-05 另立与未复核缺口事实可同步，但 N-06 / N-15 的完成状态不在这一步改判。
4. 收尾 V1/V2/V3：本规格自己的收口也按新口径把 `validation` 写入自己的 `spec.json`，不把 `phase` 或勾选当验收证据；待 V1/V2 的收口证据形成后，在任务 6.3 改判汇总台账的 N-06/N-15，再只重跑 `pnpm check:docs` 并记录，N-05 不进入本规格实现范围。

## Risks & Open Questions

- **旧结论抽取有歧义**：部分旧 `validate-full` 既有 V1 结论段又有后续改判；审计只认明确标记为最终/收尾且与 validation 摘要一致的结论，不明确时写「未登记」，不强行补 GO。
- **计数漂移**：人工条款数、已知缺口数、spec 数在实现前可能因其他合并变化；所有基线数字在开工时重扫，台账记录审计时点。
- **清单与条款同步成本**：复核一条人工条款后必须同时更新条款字段与清单行，漏改任一边都会让新规则报错；这是有意的双向约束。
- **规则用例夹具写坏真实文件**：所有夹具通过既有框架备份/恢复；实现时不在测试中直接改库内文件，跑完必须 `git status --porcelain` 确认无夹具残留。
- **不扩大到 N-05**：`R-DESIGN-*` / `R-CONFIG-*` 的判定方式及负例不在本规格范围；如评审或实现中遇到其条款格式问题（例如 08 的两条已复核格式），只按 N-06 做字段归一，不改判据。

## Supporting References

- [`docs/规范维护.md`](../../../docs/规范维护.md) — 规则机制与规格产物机制。
- [`docs/门禁规范.md`](../../../docs/门禁规范.md) — 归属表、断言形态与输出。
- [`docs/standards/10-规则治理与提交.md`](../../../docs/standards/10-规则治理与提交.md) — 规则头/条款写法与既有 `R-GOV-*`。
- [`scripts/base/ast/standards.mjs`](../../../scripts/base/ast/standards.mjs)、[`scripts/check/r-gov/index.mjs`](../../../scripts/check/r-gov/index.mjs)、[`scripts/check/r-gov/r-gov-judgement-type.mjs`](../../../scripts/check/r-gov/r-gov-judgement-type.mjs) — 现有解析与规则接入。
- [`docs/todo/20261231-todo项状态汇总.md`](../../../docs/todo/20261231-todo项状态汇总.md) §3.1 — N-05/N-06/N-15 的登记。

