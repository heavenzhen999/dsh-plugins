# 设计文档

## Overview

**Purpose**：把 `dsh-whale-on-desk` 从本仓整体下线，并让所有曾经拿它当「活引用」的位置改为指向仍存在的对象，使读者的每一次按图索骥都落空为零。

**Users**：仓的维护者（执行删除并跑门禁）、后续接手者（检索与按条款复验）。

**Impact**：删除 1 个 workspace 包（94 文件 / 1.2M）、4 个资产脚本、1 份限制档；改动 1 张可执行座位表及其断言、1 份根 README、1 份共享包 README、6 处跨包注释、锁文件；改写 4 处条款举例与负例复验、2 份 limits 计数、1 条变更记录；清理 204 个历史文件中的引用。

### Goals

- 全仓 `grep -ri whale`（排除 `node_modules`、`.git`、`pnpm-lock.yaml`）零命中。
- 每次提交后 `pnpm check:all` 退出码 0；删包后 `pnpm install --frozen-lockfile` 通过。
- 条款的四处举例全部指向仍存在的包与文件，且负例复验按新举例重新实测过。
- 规则面（standards / limits / 规范维护）改动只在一次单独提交中出现；4.3 的计数重校确认后，根 `README.md` 的计数行与 `docs/limits` 的两处计数属同一事实面，随该次提交一同落地（拆开会各带一半错值）。

### Non-Goals

- 不提供桌宠能力的替代品，不做迁移或兼容层。
- 不动本机 DSH profile 的已安装副本、不动 Figma 设计稿（仓外资产）。
- 不改条款编号、判据实现、`check:all` 的 9 项门禁结构。
- 不改其他插件的功能与版本号。

## Boundary Commitments

### This Spec Owns

- `packages/dsh-whale-on-desk/` 的删除，以及 `scripts/whale-*.mjs` 4 个资产脚本、`docs/limits/whale-on-desk.md` 的删除。
- `dsh-plugin-shared` 座位顺序表与断言的删键（唯一可执行引用）。
- 根 `README.md` 的包表行与「画设置卡的插件包」计数（计数真值 9 → 8）。
- 6 处跨包注释的指向重定向或半句删除。
- `docs/standards/` 四处举例与负例复验的改写（不改条款编号与判据）。
- `docs/limits/ui-plus.md`（计数真值 8 → 7）、`docs/limits/plugin-shared.md`（计数真值 9 → 8）的计数与枚举。
- `docs/规范维护.md` 一条变更记录的去标识化。
- `历史计划归档`、`.kiro/specs/**`、`docs/todo/**` 的引用清零，以及仅属于该包的专档与证据文件删除。
- `pnpm-lock.yaml` 的重生成。

### Out of Boundary

- 本机 `~/.dsh/profiles/web` 的挂载块与依赖：用户自行卸载，本 spec 不碰 `~/.dsh`。
- Figma 里的鲸鱼设计稿节点：仓外资产，人工删除。
- 桌宠能力的替代实现、迁移工具、兼容开关。
- 其他插件的源码行为与版本号；`docs/门禁规范.md` 的归属表。
- 在飞 spec `20261125-spec-plugin-config-unified` 的 tasks 与审批状态（只清理其历史提及）。

### Allowed Dependencies

- pnpm workspace 与根 `package.json` 的脚本（`check:all`、`check:repo`、`check:standards`、`lint`、`fmt:check`）。
- `dsh-plugin-shared` 已发布的座位常量与测试设施（不得为删键新增抽象）。
- 现有 gate 脚本的**读取**能力（`grep`/`git ls-files` 判定面），不得为本次改动修改判据实现。
- `docs/规范维护.md` §6.4 的 `--no-verify` 通道（仅当某次提交因顺序问题必红时）。

### Revalidation Triggers

- 座位常量改名或取值变化（`PLUGINS_SETTINGS_CARD_ORDER`）。
- 新增/删除插件包导致的「画设置卡包数」「聚合 tab 共处包数」「shared 消费方数」变化。
- 条款编号或判据实现变更（会使本次改写过的负例复验记录失效）。
- `check:all` 步骤增减（会使「每次提交全绿」的验收口径变化）。

## Architecture

### Existing Architecture Analysis

本仓是 pnpm workspace + TypeScript 的单仓插件集合，10 个包，共享层为 `dsh-plugin-shared`。插件包对宿主没有反向依赖；跨包引用只有两类：

1. **可执行**：`dsh-plugin-shared` 的座位常量表被各包读取，是唯一的运行期耦合。
2. **文本**：README 表格、limits 计数、条款举例、历史文档——不影响构建，只影响「可复验性」与「检索可信度」。

`check:all` 9 项门禁按 `packages/*` 与 `git ls-files` 动态取面，删包不需要改判据；`check-standards` / `check-repo` 不校验文档中引用路径是否存在，因此文档面与规则面的改动可以独立提交而不引起门禁红。

### Architecture Pattern & Boundary Map

**选定的模式**：一次性镜像删除（单向内收）——删包为原子动作，引用面按「可执行 → 文档 → 规则 → 历史」四层由内向外收拢，每层内部按依赖顺序提交。

```mermaid
graph LR
  subgraph 被删对象
    P[packages/dsh-whale-on-desk]
    S[scripts/whale-*.mjs]
    L[docs/limits/whale-on-desk.md]
  end
  subgraph 可执行引用
    SEAT[dsh-plugin-shared 座位常量表 + 断言]
    LOCK[pnpm-lock.yaml]
  end
  subgraph 文档面
    README[根 README 包表/计数]
    SREAD[shared README 常量表]
    CMT[6 处跨包注释]
  end
  subgraph 规则面
    STD[docs/standards 4 处举例]
    LIM[docs/limits 2 处计数]
    MAINT[docs/规范维护.md 1 行]
  end
  subgraph 历史面
    PLANS[历史计划归档 107 文件]
    SPECS[.kiro/specs 94 文件]
    TODO[docs/todo 3 文件]
  end
  P --> SEAT
  P --> LOCK
  P --> README
  P --> SREAD
  P --> CMT
  P --> STD
  P --> LIM
  P --> MAINT
  P --> PLANS
  P --> SPECS
  P --> TODO
  S --> PLANS
  L --> LIM
```

**Architecture Integration**：

- 领域/功能边界：本 spec 只拥有「删除与该包的引用」，不拥有存活插件的任何行为。
- 保留的既有模式：座位常量单一真源（各包不自写数值）、limits 的「按包一份」约定、条款举例必须可复验。
- 新组件：无。本次不新增任何代码模块，只有删除与文本重定向。
- Steering 符合度：沿用 `docs/standards/` 的「同一事实只存一处」——计数只在 limits/README 各一处，条款举例只引用包与文件路径，不复制取值。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 运行时 | Node 20 + pnpm workspace | 锁文件重生成与包删除 | 无新增依赖 |
| 语言 / 构建 | TypeScript 5.x + tsdown | 删包后按包构建与类型检查 | 只读引用，无代码新增 |
| 测试 | vitest | 座位表断言、包级测试 | 单包测试 `pnpm -C packages/<pkg> test` 恒跑全包 |
| 门禁 | `scripts/check-*.mjs`（9 项） | 每次提交的验收 | 不改判据 |
| 文档 | Markdown（中文） | 条款、limits、README、历史记录 | 本次主要工作面 |

## File Structure Plan

### Directory Structure

```
删除（不保留空目录）
packages/dsh-whale-on-desk/                      # 整个包：94 文件、1.2M、含 assets 精灵图
scripts/whale-scan-sheet.mjs                     # 精灵图切图/网格工具
scripts/whale-process-sprites.mjs
scripts/whale-measure-scales.mjs
scripts/whale-make-test-grid.mjs
docs/limits/whale-on-desk.md                     # 包限制档
历史计划文档                 # 该包过程档专档（00_总体规划 起共 6 份 + tasks/）
历史证据文件   # 仅该包证据（3 份）
```

### Modified Files

| 文件 | 改动 | 对应需求 |
| --- | --- | --- |
| `packages/dsh-plugin-shared/src/client/behaviors/plugins-settings-seat.ts` | 删 `'whale-on-desk': 50`；注释「10 张卡」改「8 张卡」（现表内实为 9 条，既有不一致一并纠正） | 2.1 |
| `packages/dsh-plugin-shared/tests/client/behaviors/plugins-settings-seat.spec.ts` | 断言表同步删该条；新增「座位短名归一后的键集 == `packages/dsh-*` 排除 `dsh-plugin-shared`」断言 | 2.2, 2.3 |
| `README.md` | 删包表行；「7 个画设置卡的插件包」→ 8 并补枚举项（`dsh-open-design-mcp`、`dsh-prompt-hub`）。该引号值是文件当时的陈旧值（座席真值 9）：C1 按删项落 6，C3 计数重校为 8 | 3.1 |
| `packages/dsh-plugin-shared/README.md` | 6 行常量表的消费方单元格删该包名 | 3.3 |
| `packages/dsh-figma-mcp/src/client/index.ts` | 注释「照抄该包 src/client/index.ts」→ 指向 `dsh-ui-plus` 或 `dsh-cost-panel` 的同名文件 | 3.2 |
| `packages/dsh-figma-mcp/tests/behaviors/config.spec.ts` | 注释同上，改指 `dsh-git-worktree` / `dsh-cost-panel` 的同名 spec | 3.2 |
| `packages/dsh-figma-mcp/src/client/i18n/index.ts` | 注释里消费者枚举删该包名 | 3.2 |
| `packages/dsh-session-notification/tests/client/components/settings/settings.spec.tsx` | 注释「模板取自 ui-plus / 该包」删该包名 | 3.2 |
| `packages/dsh-open-in-editor/src/client/index.ts` | 注释「与 figma-mcp / git-worktree / whale 同款」删该包名 | 3.2 |
| `packages/dsh-open-design-mcp/src/client/i18n/index.ts` | 注释里的包与键数枚举删该包条目 | 3.2 |
| `pnpm-lock.yaml` | 由 `pnpm install` 重生成 | 1.4 |
| `docs/standards/2-common-插件包骨架.md` | 负例复验主例改 `dsh-session-notification` 并重跑；`dsh-open-in-editor` 半保留 2026-12-01 原复核 | 4.1, 4.2, 4.3 |
| `docs/standards/1-client-locales与样式.md` | 行内样式边界举例改 `dsh-plugin-shared/src/client/components/base/select.tsx` 的 `LABEL_STYLE` / `CHEVRON_STYLE`；`R-1-CL-I18N-2` 负例复验的改写对象为 `dsh-ui-plus` 的 `enabledLabel` | 4.1, 4.2, 4.3 |
| `docs/standards/2-common-跨包共享与复制.md` | 「逐字镜像」对照改 `dsh-figma-mcp` vs `dsh-cost-panel` | 4.1 |
| `docs/limits/ui-plus.md` | 「与其他 6 个插件包」→ 7，补枚举项。该引号值已陈旧（真值 8）：C1 曾落 5，C3 计数重校为 7 | 4.4 |
| `docs/limits/plugin-shared.md` | 「消费方为 7 个插件包」→ 8（该引号值已陈旧，真值 9；C1 曾落 6）、「9 包共用一条 Tab」→ 8，补枚举项 | 4.4 |
| `docs/规范维护.md` | 该条变更记录去标识化（保留判定事实，删包名与文件名） | 4.5 |
| `历史计划归档`（107 文件） | 行级删除含包名的句子/行；专档整删 | 5.1, 5.2, 5.3, 5.4 |
| `.kiro/specs/**`（94 文件） | 同上；在飞 spec 只清理提及，不动其 tasks/审批 | 5.1, 5.4 |
| `docs/todo/**`（3 文件） | 同上 | 5.1, 5.4 |

### 只读调用面（不改动）

| 文件 | 角色 | 对应组件 |
| --- | --- | --- |
| `scripts/check-all.mjs` | 每次提交的 9 项门禁入口（只调用，不改判据） | C8 |
| `scripts/check-repo.mjs` | 消费方与 README/limits 面的判定来源（只读） | C3、C8 |
| `scripts/check-standards.mjs` | 条款格式与负例复验栏的判定来源（只读） | C5、C6、C8 |
| `AGENTS.md` | 规则面单独立项与提交边界（只读依据） | C8 |

## System Flows

提交顺序与校验挂点：

```mermaid
sequenceDiagram
  participant Impl as 实现者
  participant Repo as 工作区
  participant Gate as check:all
  Impl->>Repo: C1 删包/脚本/限制档 + 座位表 + lockfile + README + 注释
  Impl->>Gate: pnpm install --frozen-lockfile && pnpm check:all
  Gate-->>Impl: 退出码 0（否则回修）
  Impl->>Repo: C1 提交
  Impl->>Repo: C2 历史清零（plans/specs/todo）
  Impl->>Gate: grep -ri whale 零命中 + check:all
  Gate-->>Impl: 退出码 0
  Impl->>Repo: C2 提交
  Impl->>Repo: C3 规则面 + 计数重校 + spec 面
  Impl->>Gate: 负例复验 4 次实测 + check:all
  Gate-->>Impl: 退出码 0
  Impl->>Repo: C3 提交
```

流程层决策：C1 必须自包含全部可执行引用（否则中间态红）；C2 与 C3 之间不存在依赖，顺序只由「一次提交只装一类改动」决定，故 C3 放最后，天然满足——4.3 的计数重校要同时改根 `README.md` 的计数行与两份 limits（拆开会让先后两个提交各带一半错值），而本 spec 的 `requirements.md` / `design.md` / `tasks.md` 与 `task-back/**` 回执必须与该次提交的落值一起入库，否则已入库的 spec 面仍是 6 / 5 / 6 的旧文本，与实际落库的 8 / 7 / 8 / 8 互相矛盾。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 / 契约 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1 | 包目录不存在 | C1 | `test ! -d packages/dsh-whale-on-desk` | C1 提交 |
| 1.2 | 4 个脚本不存在 | C1 | `ls scripts/whale-*` 无输出 | C1 提交 |
| 1.3 | 限制档不存在 | C1 | `test ! -f docs/limits/whale-on-desk.md` | C1 提交 |
| 1.4 | 锁文件无条目且 frozen install 成功 | C1 / C8 | `pnpm install --frozen-lockfile` RC=0；`grep -c whale pnpm-lock.yaml`=0 | C1 提交 |
| 2.1 | 座位表不含该条目 | C2 | `grep -c "'whale-on-desk'" plugins-settings-seat.ts`=0 | C1 提交 |
| 2.2 | 共享包测试通过且断言不含该名 | C2 | `pnpm -C packages/dsh-plugin-shared test` RC=0 | C1 提交 |
| 2.3 | 聚合设置 tab 只列存活包、顺序不变 | C2 | 座位短名按 `dsh-` 归一后的键集 == `packages/dsh-*` 排除 `dsh-plugin-shared`；其余包 order 与删键前快照一致；键数 8（`plugins-settings-seat.spec.ts`） | C1 提交 |
| 3.1 | 根 README 无该行且计数为 8 | C3 | `grep -c '8 个画设置卡的插件包' README.md`=1 且 `grep -c '9 个画设置卡' README.md`=0 | C3 提交 |
| 3.2 | 6 处注释指向文件存在 | C4 | 逐个 `test -f <指点路径>` | C1 提交 |
| 3.3 | shared README 消费方单元格不含该名 | C3 | `grep -c whale packages/dsh-plugin-shared/README.md`=0 | C1 提交 |
| 4.1 | 四处举例指向仍存在的对象 | C5 | 4 处路径 `test -f` 通过；条款编号 diff 为空 | C3 提交 |
| 4.2 | 负例改坏命中、还原零命中 | C5 | 4 次实测记录（命令 + RC + 消息） | C3 提交 |
| 4.3 | 复验记录写明日期与消息 | C5 | 负例复验栏文本核对 | C3 提交 |
| 4.4 | 四处计数等于实际包数 | C6 | `grep` 四处计数 = 8 / 7 / 8 / 8 | C3 提交 |
| 4.5 | 变更记录去标识化且保留事实 | C6 | 该行含「tests/index.spec.ts」不含包名 | C3 提交 |
| 5.1 | plans/specs/todo 零命中（排除本 spec 目录） | C7 | `grep -rIl -i whale 历史计划归档 .kiro/specs docs/todo --exclude-dir=20261202-remove-whale-on-desk` 无输出 | C2 提交 |
| 5.2 | 专档与证据文件不存在 | C7 | `test ! -d 历史计划文档` | C2 提交 |
| 5.3 | 整条只为它的记录被删 | C7 | 抽检 10 个文件人工对照 | C2 提交 |
| 5.4 | 含其他事实的行只删句子、计数不变 | C7 | 抽检行前后 diff，计数列不变 | C2 提交 |
| 6.1 | 每次提交 check:all RC=0 | C8 | `pnpm check:all >/tmp/gate.log 2>&1; echo RC=$?` | 三次提交 |
| 6.2 | 规则面改动单独一次提交 | C8 | `git show --stat C3` 只含「规则面 + 计数重校面 + 本 spec 面」路径 | C3 提交 |
| 6.3 | 收尾 grep 零命中（仅允许 spec 目录名本身） | C8 | `grep -ri whale`（排除三类与本 spec 目录）除 spec 目录名外无输出；其原始结果经 `grep -v 20261202-remove-whale-on-desk` 过滤后必须为空 | 收尾 |

## Components and Interfaces

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖（P0/P1） | 契约 |
| --- | --- | --- | --- | --- | --- |
| C1 包与资产删除 | 仓库结构 | 删包、脚本、限制档并重生成锁文件 | 1.1–1.4 | pnpm（P0） | 命令验收 |
| C2 座位注册表 | 共享包代码 | 删座位键与断言，修正注释计数 | 2.1–2.3 | `PLUGINS_SETTINGS_CARD_ORDER`（P0） | 常量表 |
| C3 文档计数面 | 根/共享文档 | 根 `README.md` 的计数行（包表行已在 C1 落地）、共享 README 的消费方单元格 | 3.1, 3.3 | 无 | 文本 |
| C4 注释指向面 | 各包源码注释 | 6 处指向重定向或删半句 | 3.2 | 目标文件存在性（P0） | 文本 |
| C5 条款举例与复验 | 规则面 | 4 处举例改写 + 实测复验 | 4.1–4.3 | 判定命令（P0） | 负例复验栏 |
| C6 规则面计数与记录 | 规则面 | limits 计数、变更记录去标识化 | 4.4, 4.5 | 无 | 文本 |
| C7 历史清零 | 历史记录 | plans/specs/todo 零残留 | 5.1–5.4 | 无 | 行级删除清单 |
| C8 门禁与提交编排 | 交付 | 三次提交与每次验收 | 6.1–6.3 | `check:all`（P0） | 提交说明 |

### 删除与文本面（C1、C3、C4、C7）

| 字段 | 细节 |
| --- | --- |
| Intent | 把该包及其非规则面引用从仓内移除 |
| Requirements | 1.1–1.4, 3.1–3.3, 5.1–5.4 |

**Responsibilities & Constraints**

- C1 删除动作不可部分执行：包目录、后代引用与锁文件必须同一次提交。
- C3 的计数以座位表键集为唯一真源（`PLUGINS_SETTINGS_CARD_ORDER`，排除 `dsh-plugin-shared` 自身）；`ls packages | wc -l` 会把 shared 算进去（9），不得据此取数。
- C4 的重定向目标必须是仍有相同形态的文件；无替代时删该半句而不是留悬空。
- C7 只做删除与枚举项收缩，不改写历史句的语义、不重算历史计数。

**Dependencies**：入向 pnpm（C1）；出向无。外部：无。

**Contracts**：State [ ] / Event [ ] / API [x]（仅命令行验收契约，见可追溯表）/ Batch [ ]

**Implementation Notes**

- 集成：C1 完成后再跑 C3/C4，避免「注释指向已删文件」的中间态。
- 校验：C2 的断言文件必须与常量表同一批改，否则共享包测试红。
- 风险：历史文件行删除可能误伤多包枚举行（见 Error Handling）。

### 规则面（C5、C6）

| 字段 | 细节 |
| --- | --- |
| Intent | 让条款举例可复验、计数与包数一致、变更记录不含已删包名 |
| Requirements | 4.1–4.5 |

**Responsibilities & Constraints**

- 只换举例与计数，条款编号、判据、`check:all` 结构零改动。
- 每处负例复验必须留「改坏 → 命中 → 还原 → 零命中」的实测输出与日期。
- `R-1-CL-I18N-2` 若在共享包上实测不成立，按三分支第 3 条登记 `docs/todo/`，不得编造记录。

**Dependencies**：入向 `check-repo.mjs` 的 `locales` 段与 `check-standards` 的格式断言（只读）；出向无。

**Contracts**：State [ ] / Event [ ] / API [x]（判定命令）/ Batch [ ]

**Implementation Notes**

- 集成：C5 依赖 C1 之后的终态包数（用于计数校验），但举例改写本身与包是否已删无关。
- 校验：改完后 `pnpm check:all` 必须绿；`docs/standards` 的条款编号 diff 为空。
- 风险：替代举例可能不被同一条判定命中（见 Error Handling）。

### 交付编排（C8）

**Responsibilities & Constraints**

- 三次提交：C1（删包 + 可执行引用 + 文档面）、C2（历史清零）、C3（规则面 + 计数重校面 + 本 spec 面）。
- 每次提交前跑 `pnpm check:all`，输出落盘、只回退出码与尾部 30 行。
- C3 的提交面 = 三面：① 规则面 —— `docs/standards/**`（3 文件）、`docs/limits/**`（2 文件）、`docs/规范维护.md`；② 计数重校面 —— 根 `README.md`，只允许其计数行（第 122 行的 6 → 8 与补枚举项）；③ 本 spec 面 —— `.kiro/specs/20261202-remove-whale-on-desk/` 下的 `requirements.md` / `design.md` / `tasks.md` / `task-back/**`，以及 `.kiro/steering/roadmap.md`。
- C3 的提交不得包含 `packages/**`、`历史计划归档`、`docs/todo/**`。
- 三面同批落地的理由：根 README 与两份 limits 描述的是同一个计数事实，拆到两个提交会让先后两个提交各带一半错值；本 spec 面的文本与回执若不随本提交入库，已入库的 spec 仍是 6 / 5 / 6 的旧值，与落库的 8 / 7 / 8 / 8 互相矛盾。
- `.kiro/specs/**/logs/` 被 `.git/info/exclude` 的 `logs/` 规则排除，日志不入库；证据以 `task-back/**` 回执正文里的读数为准（`*.log` 只是本地过程留档）。
- `docs/limits/whale-on-desk.md` 与该包 4 个资产脚本随 C1 提交。口径依据（需求 6.2）：该限制档是包专属产物、4 个脚本不是判据实现，二者都不构成 AGENTS.md 所约束的「规则修改」；这是对既有枚举的窄口径解释，`AGENTS.md` 原文不做任何修改。

**Dependencies**：`check:all`、`pnpm install --frozen-lockfile`（P0）。

## Error Handling

### Error Strategy

以「先内收、后外扩」的顺序使每个提交点都自洽：任何一次提交失败，回退该次提交即可，不污染前一次已绿的终点。

### Error Categories and Responses

- **中间态门禁红**（座位表删了、包还在，或反之）：把两者并回同一次提交；若因顺序无法避免，用 `--no-verify` 并在提交说明写明原因与承接提交（`docs/规范维护.md` §6.4）。
- **替代举例不成立**（判定不命中）：换第二个候选；两次都不成立则登记 `docs/todo/<日期>-条款举例缺口.md`，条款负例复验栏写「当前无可复验举例」并指向登记。
- **历史清零漏网**：收尾 `grep -ri whale` 非空即不回退文档，按输出逐个补删；禁止用 `.gitignore` 或排除规则掩盖。
- **锁文件冲突**：删除包后用 `pnpm install`（非 `--lockfile-only`）重生成，再以 `--frozen-lockfile` 复验。

### Monitoring

无运行期监控。可观测面为三道命令：`grep -ri whale` 零命中、`pnpm check:all` 退出码、`pnpm install --frozen-lockfile` 退出码。

## Testing Strategy

### 单元 / 包级测试

1. `pnpm -C packages/dsh-plugin-shared test`：座位表删键后断言仍绿（对应 2.2）。
2. `packages/dsh-plugin-shared/tests/client/behaviors/plugins-settings-seat.spec.ts`：删键后座位短名按 `dsh-` 归一后的键集等于 `packages/dsh-*` 排除 `dsh-plugin-shared`，其余包 order 相对顺序与删键前快照一致（2.3）。

### 集成 / 门禁测试

1. `pnpm check:all`：三次提交各跑一次（6.1），只回退出码与尾部。
2. `pnpm install --frozen-lockfile`：锁文件与 workspace 一致（1.4）。
3. `pnpm check:repo` 的 README/limits 段不因删包出现新违规（3.1、4.4）。
4. 运行时冒烟：本 spec 交付物是仓库形态，无运行期行为可冒烟；该要件的等价证据为「共享包全量测试 + `pnpm install --frozen-lockfile` RC=0」，逐项附证落 `task-back/`，收尾判据不由本行改写。

### 负例复验（实测，对应 4.1–4.3）

1. `R-2-CM-PKG-8`：对 `dsh-open-in-editor` 摘 `dsh.client` → 期望报该条 → 还原零命中。
2. 「逐字镜像」：以 `dsh-figma-mcp` 与 `dsh-cost-panel` 的 `slot-contract.ts` 作对照，确认不判为镜像。
3. `no-inline-style`：以 `dsh-plugin-shared/src/client/components/base/select.tsx` 的常量对象 `style` 确认在判定面外。
4. `R-1-CL-I18N-2`：先试 `dsh-plugin-shared/src/client/i18n/shell-text.ts`；不成立则按分支 3 登记。

### 收尾验收

1. `grep -ri whale --exclude-dir=node_modules --exclude-dir=.git --exclude-dir=20261202-remove-whale-on-desk --exclude=pnpm-lock.yaml` 零命中（6.3）；未过滤前的结果中，除 spec 目录名字符串外不得有其它命中。
2. `git show --stat` 核对 C3 只含「规则面 + 计数重校面 + 本 spec 面」路径（6.2）。

## Migration Strategy

无数据迁移。交付即「仓库形态迁移」，回滚点即提交点：

```mermaid
graph LR
  A[C1 删包+可执行引用+文档面] --> B[C2 历史清零]
  B --> C[C3 规则面+计数重校+spec面]
  C --> D[收尾验收]
```

- 阶段校验点：每次提交前 `check:all` RC=0；C2 前额外跑一次残留 grep。
- 回滚触发条件：C1 后共享包测试红 → 回退 C1 修好再提交；C3 的负例复验无法成立 → 按 Error Handling 登记，不阻塞 C1/C2。

## Supporting References

无。调研与设计决策的完整记录见 `research.md`。
