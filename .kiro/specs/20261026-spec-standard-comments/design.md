# 设计文档：spec-standard-comments

## Overview

**Purpose**：把十个插件包注释里「替读者记账」的成分清掉——变更史、指向一次性计划产物的坐标、缺失的模块首部——使注释只描述代码的当前形态。读者不再需要先读 `历史计划归档` 才能看懂一条注释；计划文档冻结之后，代码里也不会有指向它的死指针。

**Users**：维护这十个插件包的作者与评审者。作者新增注释时按同一套判据判断「该写什么」；评审者看 diff 时只需确认「只改了注释、没动代码」，并按包回滚。

**Impact**：`pnpm lint` 的 `dsh(no-plan-coordinate)` 由 279 个文件（736 个注释块）降为 0，`dsh(no-change-history)` 由 6 处降为 0；注释内 `§` 由 913 块降为 0；88 个模块补齐首部 `@module`。全候选面由 1507 个注释块 / 368 个文件降为「0 未清除 + 已登记的例外」。运行时行为、产物形态、类型、文件路径一律不变。

### Goals

- **坐标清零**：门禁两条规则与注释内 `§` 机械归零；字母加数字编号（`D7`、`R14`、`C2`、`N4.2.3` 等）逐块判定，判为计划产物引用的一律清除。
- **变更史清除**：`v0.x.0 已摘除`、`（终审 L3 就地更正）`、`返工后`、`已迁移` 一类叙述全部改写成现状描述或删除。
- **模块首部补齐**：88 个不合规模块补一句定位 + `@module`，取值沿用仓内既有四形态。
- **处置可复制**：把「整段删除 / 改写为描述当前规则 / 只删坐标保留句子」三类处置写成带判据的判定流程，使十个包的改写口径一致。
- **可核对**：一包一提交，每批有前 → 后的读数，读数只降不升。
- **成功标准**：需求 1–5 的 38 条验收标准全部可复核；其中 1.1 / 1.2 / 1.3 / 4.3 / 4.5 / 5.6 用命令读数，1.4 / 3.3 用清单，其余用 diff 与代码回归。

### Non-Goals

- 不重写注释风格：不追求统一句式、不调整语序、不补「更完整」的解释。只清掉违规内容。
- 不新增解释性长文：`R-1-CM-DOC-4` 要的是「一句话说清它是什么」，不是设计文档。改写后不得长于原注释。
- 不碰 `历史计划归档`：冻结历史原样保留，本 spec 只让代码不再指向它。
- 不碰 `README.md` 与 `docs/limits/**`：已按 `R-1-CM-DOC-5` 收敛，且它们是现行文档，不是范围。
- 不补 `R-1-CM-DOC-3` / `DOC-4` / `DOC-6` / `DOC-7` 的判定器，也不改 `PLAN_PATTERNS` / `HISTORY_PATTERNS`。
- 不做导出符号 TSDoc（`DOC-4`）与 `TODO` 归属（`DOC-7`）：同族但不同判据，属后续批处理。
- 不改代码逻辑、类型、import、文件路径、配置、`.module.css`。

## Boundary Commitments

### This Spec Owns

- **注释文本的最终形态**：`packages/**` 中每个注释块的「写/不写」与「怎么改写」。这是本 spec 唯一有裁决权的产物。
- **三类处置的判据**（本文件「处置判据」一节）：`整段删除` / `改写为描述当前规则` / `只删坐标保留句子` 的判定顺序、反判据、禁止项。它同时是任务卡的执行口径与评审口径。
- **88 个模块首部 JSDoc 的补写范围与 `@module` 取值规则**（四种派生形态）。
- **不持有包根配置文件的注释**：`packages/*/tsdown.config.ts`、`packages/*/vitest.config.ts` 的命中由上游 `spec-standard-config-base` 随整文件改写消除（本轮 5 个文件 / 7 个候选块），本 spec 只按 config-base 之后的树重采基线，不认领这些文件。
- **批次划分与提交留痕**：十个包各一次提交，提交说明携带该批的前 → 后读数与例外清单。

### Out of Boundary

- **判定器的盲区**：`PLAN_PATTERNS` 只认 7 个形态，看不见「`§` 不以两位数字开头」与「字母加数字编号」两类（771 块，占真实面 51%）。修补它属「改判据 / 补待落地门禁段」，roadmap 已划给另一批工作；本 spec 用「候选清单 + 逐块判定」承载这部分验收（需求 1.3 / 1.4），不使用门禁读数作通过判据。
- **`R-1-CM-DOC-3` 条款正文与实际形态的落差**：条款写 `<包名>/<半区>/<模块>`，仓内实际并存四种派生形态。本 spec 按实际形态补写（decision 4），条款文本的修订走 `docs/规范维护.md` §2。
- **`DOC-4` 导出符号 TSDoc**：`export const/function/class/interface/type` 上方的一句说明不在本次范围（brief 的 In 只列注释文本与模块头）。
- **`DOC-6` 注释内路径真实性**：本 spec 会删掉指向 `历史计划归档` 的路径引用，但不去校验保留下来的每条 `docs/limits/**` 路径是否存在——那属 `DOC-6` 的判定器。
- **`pnpm check:all` 全绿**：本 spec 只归零注释三族与 DOC-3。仓库整体仍红（`no-as-never` 179、`no-any` 101 等属 `spec-standard-types`；`config` 段属 `spec-standard-config-base`）。
- **`docs/todo/**` 的登记回写**：盲区与条款落差的登记在本 spec 的报告里，不修改 `docs/todo/20261026-规范落地差距.md`（登记动作属交接，不属执行期改文档）。
- **格式化**：不跑 `pnpm fmt`，不因整文件重排而产生噪声 diff。

### Allowed Dependencies

- 上游判据：`docs/standards/1-common-注释与文档.md` 的 `R-1-CM-DOC-1` / `DOC-2` / `DOC-3`、`R-1-CM-DOC-8`（仅用于「跨文件引用写链接/条款编号」的取向）；`docs/门禁规范.md` §2（断言形态）、§4（落盘与退出码）。
- 上游 spec：`spec-standard-config-base`（格式化基线、配置单一真源）、`spec-standard-structure`（文件路径稳定、注释文本原样保留的边界声明）。
- 允许引用的既有实现：仓内 144 个合规模块的首部 JSDoc（`@module` 四种形态的样本）、`packages/**` 内既有的「为什么」类注释写法（如 `dsh-cost-panel/src/client/api.ts` 的幂等说明）。
- 允许的运行工具：`pnpm exec oxlint --config .oxlintrc.json --format=unix`、`node scripts/check-repo.mjs <段>`、`pnpm -C packages/<pkg> test`、`pnpm -r typecheck`、`git`。**不新增依赖，不升级工具链，不跑 `pnpm install` / `pnpm build` / 全量 `pnpm test`。**
- 依赖约束：不得让改动跨出 `packages/**` 的注释行（唯一例外是 `@module` 标签行）；不得为了让注释自洽而改代码。

### Revalidation Triggers

- **`PLAN_PATTERNS` / `HISTORY_PATTERNS` 被修补**（新增 `§` 与字母编号形态）→ 本 spec 的「候选面 1507 块」与「两层验收」结论失效，需按新判定器重放全部批次，且全仓会瞬时变红。
- **`R-1-CM-DOC-3` 判定器落地** → 需求 3.8 的「枚举命令 + 清单」验收可换成门禁读数；同时必须确认判定器认四种 `@module` 派生形态，否则 144 个既有合规文件会被误判。
- **`structure` 实施后路径变化超出预期**（例如 `figma-mcp` 的 `SKILL.md` 位置或 `open-in-editor` 版本常量落点与本稿假设不同）→ 批次边界仍按包成立，但任务卡里的目录级清单需重算。
- **`历史计划归档` 被删除或归档** → 本 spec 的产出（不再引用计划产物）价值不变，但「改写不得引用已删文档」的检查项失去对象，随之调整。
- **`docs/standards/**` 条款正文修订**（尤其 `DOC-2` 的形态清单）→ 处置判据需按新条款重校；本 spec 的执行口径可能比新条款更严或更松。

## Architecture

### Existing Architecture Analysis

注释面没有「组件」，只有一条**判定链**与一批**待判文本**。现状的判定链是：

1. `scripts/oxlint-plugin-dsh/index.mjs` 的 `collectComments()` 把 `/* … */` 与 `// …` 整块取出来；
2. `no-plan-coordinate` 用 `PLAN_PATTERNS` 7 个正则、`no-change-history` 用 `HISTORY_PATTERNS` 4 个正则各扫一遍；
3. 每个文件在**第一处命中**后 `return`，故输出是「文件 → 一行」。

这条链有三处与需求不匹配：

| 断点 | 现象 | 后果 |
| --- | --- | --- |
| 按文件报一次 | 279 个文件对应 736 个注释块 | 读数低估真实工作量 2.6 倍；无法用它核对「块数」 |
| 形态表只覆盖 7 种 | 漏 `§` 不以两位数字开头（913 块里的多数）与字母编号（560 块） | 清完门禁面仍留 771 块指向计划产物 |
| `DOC-3` 无判定器 | `check-repo.mjs` 的 `docs` 段只判 `DOC-5` / `DOC-8` | 模块首部缺口（88 个）没有任何自动信号 |

被处理的技术债因此不是「某段代码写坏了」，而是**判据面与真实面之间的缺口**。本设计不去补判据（roadmap 划界），而是把真实面枚举出来、用一套可复制的判定流程逐块消化，并把缺口写进边界。

### Architecture Pattern & Boundary Map

作业分三层：一次性取证 → 逐块判定 → 批次留痕。三者之间只通过「候选清单」与「读数表」这两种文本产物耦合。

```mermaid
flowchart LR
  subgraph P0["取证（只读）"]
    L["pnpm lint<br/>2 条规则"]
    S["候选面扫描<br/>§ / 字母编号 / 变更史"]
    D["DOC-3 枚举<br/>src 模块首部"]
  end
  subgraph P1["逐块判定（每批）"]
    T["三分类判定<br/>删除 / 改写 / 只删坐标"]
    H["模块头补齐<br/>@module 四形态"]
  end
  subgraph P2["批次留痕"]
    C["一包一提交<br/>前 → 后读数 + 例外清单"]
    G["单调下降门<br/>未降则不得提交"]
  end
  L --> T
  S --> T
  D --> H
  T --> C
  H --> C
  C --> G
  G -->|未下降| T
  G -->|已下降| N["下一包"]
```

**Architecture Integration**：

- **选定模式**：判据驱动的一次性迁移（一次性脚本只做取证，判定靠人读判据）。理由是注释改写本质是语义判断，机械替换会把「为什么这样写」一并抹掉（研究日志 §3）。
- **领域/功能边界**：取证层不修改任何文件；判定层只修改注释行；留痕层只管提交说明与读数，不改文件。
- **保留的既有模式**：`pnpm lint` 作为读数的唯一入口（不自建第二套统计）；`logs/*.log` 落盘 + 终端只回尾部（`docs/门禁规范.md` §4）；一包一提交（`roadmap` 的「一个判定族一个提交」的包级细化）。
- **新组件的理由**：`候选面扫描` 是唯一新增的取证动作——没有它就无法看见 771 块存量。它以**一次性命令**存在（写进任务卡），不落成 `scripts/` 里的新文件（否则等于新增门禁面，撞 roadmap 的 Out）。
- **Steering 符合度**：不改判据、不补条款、不动冻结历史、不新增依赖；门禁能判的面用读数验收，门禁看不见的面用候选清单 + 逐块判定验收，两者不互相替代。

### 处置判据

本 spec 的核心裁决。**按顺序问三个问题，命中即停**：

```mermaid
flowchart TD
  A["取一个注释块，记下它的全部计划坐标与变更史短语"] --> B["Q1 剥掉这些短语后，剩下的文字是否与<br/>标识符/类型/断言同义，或只剩一个标题？"]
  B -->|是| D1["D-1 整段删除<br/>连同 /** … */ 一起删"]
  B -->|否| C{"Q2 剩下的文字里是否含一条<br/>代码读不出来的判断？<br/>（阈值/默认值来源、顺序、降级口径、<br/>为何不那样做、外部约束）"}
  C -->|是| D2["D-2 改写为描述当前规则<br/>保留判断，删掉出处"]
  C -->|否| E["D-3 只删坐标保留句子<br/>坐标是括号旁注或「见…」从句"]
  D2 --> F{"Q3 该判断是否有可核对依据？<br/>（代码常量 / 类型 / 测试断言 / 现行文档）"}
  F -->|无| F1["只保留能核对的部分<br/>不得凭记忆补写"]
  F -->|有| F2["按依据写成陈述现状的句子"]
```

#### D-1 整段删除

**判据**：剥掉坐标/变更史后，剩下的文字满足以下任一条——①与标识符、类型名、prop 名同义（读者看签名即知）；②只宣布了「这是某某计划的第几项产物」；③只剩一个标题（`XX 模块`、`ticket NN`、空的「说明：」）。三条都不成立的，不得走 D-1。

**处置**：连同 `/** … */` 或整行 `//` 一起删；不留空注释块、不留 `/** */`、不留孤立的 `*`。若注释块里还有 `@param` / `@returns` 等标签行，先判断这些标签是否仍在描述当前签名——是则保留标签块（只删叙述段），不是则整块删。

**样例**：

| 位置 | 原文 | 处置 |
| --- | --- | --- |
| `dsh-git-worktree/src/client/components/base/reuse-select.tsx` | `/** 05 模块 refreshWorktrees 结果（00 §3.1 WorktreeListItem）。 */` | 删整段：只剩「这是 refreshWorktrees 的结果」，与 prop 名同义 |
| `dsh-cost-panel/src/host/usage/usage-index.ts` | `/** 归因到该 route 的 usage 上报次数（需求书 §4.3 routes[].r…）。 */` | 删整段：「归因到该 route 的上报次数」与字段名同义 |
| `dsh-session-notification/src/client/custom-audio.ts` | `/** 存取值结构（00 §3.3.2）。 */` | 删整段：类型本身即结构 |

#### D-2 改写为描述当前规则

**判据**：剩下的文字含一条**代码读不出来**的判断。四类常见判断都必须留：

1. **阈值/默认值的来源与单位**（`剩余百分比` 而非 `绝对值`、`0 表示不开启`、`epoch ms 定死为 number`）；
2. **顺序与时机**（`先注册字典再取 configForms`、`必须在首次 serve 之前扫一遍`）；
3. **降级与失败口径**（`缺 configForms 时 fail-open`、`解码失败由播放路径降级内置音`）；
4. **为何不那样做**（`不能直接取 keyof typeof zh，会形成 TS2456 循环`、`不依赖 transitionend，jsdom 不触发`）。

**处置**：保留判断，删掉出处；句子改写成陈述现状（不写「已改为」「原先」）。**Q3 是硬门槛**：改写只能引用代码里现存的常量、类型、测试断言或现行文档；查不到依据就退到「只保留能核对的部分」，不得补断言。改写后行数不得增加。

**样例**：

| 位置 | 原文 | 改写 |
| --- | --- | --- |
| `dsh-cost-panel/src/client/components/panels/view.ts` | `/** 轮播间隔（00 §3.5：多家 = 每 5s 切换）。 */` | `/** 轮播间隔：多家余额时每 5s 切换一张卡。 */` |
| `dsh-cost-panel/src/host/usage/rollup.ts` | `/** epoch ms（需求书 §4.3 定死为 number） */` | `/** epoch ms（定死为 number，不做单位换算）。 */` |

#### D-3 只删坐标保留句子

**判据**：坐标是**插入性旁注**——出现在括号里（`（00 §3.5：…）`、`（D7）`、`（R6）`）、跟在「见 / 参见 / 口径见」之后、或作为句末的 `（规格 §5.2）`；删掉它之后句子其余部分语法完整、指向明确、不产生歧义。这是**覆盖面最大**的一类（`§` 面 913 块里绝大多数是这种括号旁注）。

**反判据**：若坐标是这句话的**唯一指向**（删掉后读者不知道「按什么口径」「哪个表」「哪种状态」），则不得走 D-3，改走 D-2——把坐标承载的那层含义写成一句话，例如 `（00 §3.3 ProviderState）` → 补出「按 `ProviderState` 逐家降级」。同理，`（见 00 §3.1 冻结表）` 这类没有坐标就无内容的句子，按 D-2 补齐或按 D-1 删除，不允许留下「见…」的空指针。

**处置**：只删坐标短语本身（含它外面的那对括号），其余一字不动；若删完括号里什么都不剩，则整个括号一并删。

**样例**：

| 位置 | 原文 | 结果 |
| --- | --- | --- |
| `dsh-cost-panel/src/host/usage/usage-index.ts` | `// 顶层计数/seq 始终只反映本会话（规格 §5.1）。` | `// 顶层计数/seq 始终只反映本会话。` |
| `dsh-cost-panel/src/client/components/panels/styles.ts` | `/** 进度条轨道（D7）。 */` | `/** 进度条轨道。 */` |
| `dsh-cost-panel/src/client/api.ts` | `* 约定（00 §3.4）：` | `* 约定：` |

#### 禁止项（三类都适用）

1. **不得引入新形态**：改写后不得出现 `§`、`NN §`、`D\d`、`R\d`、`C\d`、`J\d`、`N\d`、`S\d`、`W\d`、`Q\d`、`P-\d`、`TBD\d`、`ticket NN`、`模块 NN`、`波 X`。改写完对该文件重跑候选扫描，命中数必须降。
2. **不得写变更史**：不写「已删除」「已改为」「原先」「此前的做法」；只写现状。
3. **不得变长**：改写后行数 ≤ 原行数；不得把一个括号旁注扩成两句解释。
4. **不得臆造**：依据只能来自代码常量/类型/测试断言/现行文档（Q3）。
5. **不得动非注释 token**：字符串字面量（含 `description` 文案、locale 字典、错误消息）不是注释，一字不改。
6. **不得跨文件统一句式**：本 spec 不追求风格统一，只清违规内容。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 静态检查 | `oxlint@^1.89.0` + `scripts/oxlint-plugin-dsh`（本地 JS 插件） | 门禁两族的唯一读数来源 | `--format=unix`；有违规退出码 1 |
| 自封装检查 | `node scripts/check-repo.mjs <段>` | 确认本轮未触碰 `halves` / `deps` / `docs` 等段 | `docs` 段不含 `DOC-3`（待落地） |
| 取证脚本 | `node -e`（一次性、不落库） | 候选面扫描（`§` / 字母编号 / 变更史）与 DOC-3 枚举 | 只读；输出 ≤ 40 行 |
| 测试 | `vitest`（各包 `pnpm -C packages/<pkg> test`） | 证明「只改了注释」 | 通过与跳过数须与基线一致 |
| 编译 | `tsc`（`pnpm -r typecheck`） | 证明注释改动没有破坏模块解析 | 退出码 0 |
| 版本控制 | `git` | 一包一提交；diff 只含注释行 | 不用 `--no-verify`（`pre-commit` 只跑快档） |

## File Structure Plan

本 spec **不新建任何仓库内文件**。取证与枚举都以一次性 `node -e` 命令执行，不落成 `scripts/` 下的新文件——落成文件就等于新增门禁面，撞 roadmap 的 Out。唯一会新建的文件是 `logs/*.log`（`gitignore` 已忽略）与提交对象本身。

### Directory Structure

```text
packages/<pkg>/
├── src/
│   ├── <half>/…            # 处置单元：清坐标 + 清变更史 + 补 @module
│   ├── index.ts            # @module <包名>
│   └── version.ts          # @module <包名>/version
└── tests/…                 # 处置单元：清坐标 + 清变更史（不补模块头）
```

### Modified Files

改动**按目录分组**描述（草稿阶段的路径会因上游 `structure` 落地而漂移，故不逐个列举文件；执行期按任务 1 的枚举命令生成逐文件清单）：

| 处置单元 | 覆盖范围 | 改什么 | 不动什么 |
| --- | --- | --- | --- |
| `src/<half>/**` | `packages/*/src/{host,client,shared}/**` | 坐标与变更史处置（D-1/D-2/D-3）+ 缺 `@module` 的模块补标签行 | 代码、类型、import、导出面 |
| `src/index.ts`、`src/version.ts` | 十包的入口与版本常量 | 同上（`@module` 取 `<包名>` / `<包名>/version`） | 版本号字面量 |
| `tests/**` | `packages/*/tests/**` | 坐标与变更史处置 | spec 标题、断言、fixture 语义 |

**组件 ↔ 文件落点**（`C1` / `C2` / `C3` 是流程契约而非代码模块，故不新增文件；它们作用在下列文件组上）：

| 组件 | 落点 | 说明 |
| --- | --- | --- |
| `C1 CommentDisposition` | 上表三行的全部文件（`src/**`、`src/index.ts`、`src/version.ts`、`tests/**`） | 只改注释 token；每文件一次过 |
| `C2 ModuleHeaderFill` | `packages/*/src/**` 下的 `.ts` 与 `.tsx`（232 个模块，其中 88 个待补） | 只追加/补写首部 JSDoc 与 `@module` |
| `C3 BatchLedger` | 不改任何仓库文件；产物是 `logs/*.log`（已忽略）与 git 提交说明 | 读数、例外清单、单调下降门 |

## System Flows

### 单文件处置（每个文件跑一遍）

```mermaid
flowchart TD
  A["读文件：代码先读一遍，标出每个注释块要说明的对象"] --> B["对每个候选注释块跑 D-1/D-2/D-3 判定"]
  B --> C{"该块所属模块缺 @module 或缺首部？"}
  C -->|是| D["补标签行或补首部（定位句只写可核对事实）"]
  C -->|否| E["跳过"]
  D --> F["重跑候选扫描：该文件命中数必须降"]
  E --> F
  F --> G{"命中数未降？"}
  G -->|是| B
  G -->|否| H["完成该文件"]
```

### 批次流水线与单调下降门

```mermaid
sequenceDiagram
  participant E as 执行者
  participant R as 读数（lint / 候选扫描 / DOC-3）
  participant G as 单调下降门
  participant C as git 提交
  E->>R: 批前读数（该包）
  R-->>E: 文件数 / 块数 / 模块头缺口
  E->>E: 逐文件处置（D-1/D-2/D-3 + 模块头）
  E->>R: 批后读数（该包 + 全量 lint）
  R-->>G: 前 → 后
  G->>G: 两条规则与候选面必须严格下降；其余规则不得上升
  alt 未下降或上升
    G-->>E: 拒绝提交，就地修
  else 已下降
    G-->>C: 允许提交（提交说明携带读数与例外清单）
  end
  C-->>E: 下一包
```

### 流程层决策

- **批前必采读数**：不采就无法证明「严格下降」；批前读数也用作「上游落地后是否需要重算」的核对（需求 5.8）。
- **批后全量 `pnpm lint`**：只看该包不够——改写可能把坐标改到别的包（例如共享常量注释被复制）。
- **拒绝提交是硬门**：读数为平或升，说明该批引入了新形态或漏了处置；不允许「先提交、下批再补」。
- **提交说明必须带例外清单**：字母编号面里判为「普通文本」的块，没有清单就无法复核判定质量。

## Requirements Traceability

| 需求 | 概要 | 组件 | 判据 / 命令 | 批次 |
| --- | --- | --- | --- | --- |
| 1.1 | `no-plan-coordinate` 归零 | C1 判定 / C3 留痕 | `pnpm lint` 计数（279 文件 → 0） | C-B1–C-B10 各批 + 收尾 |
| 1.2 | `no-change-history` 归零 | C1 判定 | `pnpm lint` 计数（6 → 0） | C-B1（4 处）、C-B2（2 处） |
| 1.3 | 注释内 `§` 归零 | C1 判定 / C3 留痕 | 候选扫描（913 块 → 0） | C-B1–C-B10 + 收尾 |
| 1.4 | 字母编号逐块判定 + 例外登记 | C1 判定 / C3 留痕 | 候选扫描（560 块 → 全部判定） | C-B1–C-B10，清单进提交说明 |
| 1.5 | 信息已被代码表达则整段删 | C1 判定（D-1） | diff 复核 | C-B1–C-B10 |
| 1.6 | 只删出处、保留规则句 | C1 判定（D-3 / D-2） | diff 复核 | C-B1–C-B10 |
| 1.7 | 不臆造，只用可核对依据 | C1 判定（Q3） | diff 复核 | C-B1–C-B10 |
| 1.8 | 新形态同批修掉 | C3 留痕（单调下降门） | 批后候选扫描 | 每批 |
| 1.9 | 跨文件引用形态 | C1 判定（禁止项 1） | 候选扫描无 `§`、无 `历史计划归档` 路径 | 每批 |
| 2.1 | 变更史改写或删除 | C1 判定 | `pnpm lint` + diff | C-B1、C-B2 |
| 2.2 | 版本号锚点一并删 | C1 判定 | diff 复核 | C-B1、C-B2 |
| 2.3 | 保留仍在生效的规则 | C1 判定 | diff 复核 | C-B1、C-B2 |
| 2.4 | 与坐标同批处置 | C1 判定 / C3 留痕 | 同上 | C-B1、C-B2 |
| 2.5 | 版本常量与非注释文件不变 | C2 约束 | `git diff --stat` 只含注释行 | C-B1、C-B2 |
| 3.1 | 每个 `src` 模块有首部 + `@module` | C2 补齐 | DOC-3 枚举 | 各批（含缺口者：C-B1/C-B2/C-B3/C-B4/C-B6/C-B7/C-B9/C-B10） |
| 3.2 | `@module` 四形态 | C2 补齐 | 枚举结果与样本比对 | 同上 |
| 3.3 | 不合规 88 → 0 | C2 补齐 / C3 留痕 | DOC-3 枚举 | 同上 + 收尾 |
| 3.4 | 只追加标签、不改定位句 | C2 补齐 | diff 复核 | 同上 |
| 3.5 | 补首部时只写可核对事实 | C2 补齐 | diff 复核 | C-B1、C-B9（4 个无首部文件） |
| 3.6 | 同文件同批完成清坐标 + 补标签 | C1 + C2 同批 | diff 复核 | 同上 |
| 3.7 | `@module` 与真实路径一致 | C2 补齐 | 枚举后路径比对 | 同上 |
| 3.8 | 用枚举命令而非门禁读数 | C2 补齐 / C3 留痕 | DOC-3 枚举命令 | 任务 1 + 各批 |
| 4.1 | 非注释 token 一字不变 | C2 约束 / C3 留痕 | `git diff` 逐行复核 | 每批 |
| 4.2 | 注释不变长 | C1 判定（禁止项 3） | diff 行数复核 | 每批 |
| 4.3 | 全量 lint 只降不升 | C3 留痕 | 批后全量 `pnpm lint` | 每批 |
| 4.4 | 包测试通过与跳过数一致 | C3 留痕 | `pnpm -C packages/<pkg> test` | 每批 |
| 4.5 | `pnpm -r typecheck` 退出码 0 | C3 留痕 | 收尾跑一次 | 收尾 |
| 4.6 | 不改判据与标准文档 | 边界约束 | `git diff --stat` | 收尾 |
| 4.7 | 不跑 install/build/全量 test | 边界约束 | 提交说明声明 | 全程 |
| 4.8 | 需改代码则停下报告 | C1 判定（Q3 兜底） | 报告 | 每批 |
| 5.1 | 按包分批、共十批 | C3 留痕 | 提交列表 | 全程 |
| 5.2 | 提交说明带读数与例外清单 | C3 留痕 | 提交说明模板 | 每批 |
| 5.3 | 未下降不得提交 | C3 留痕（单调下降门） | 批后读数比对 | 每批 |
| 5.4 | 每批三项只读核对 | C3 留痕 | 三条命令 | 每批 |
| 5.5 | 收尾四项同时成立 | C3 留痕 | 收尾复核 | 收尾 |
| 5.6 | 输出 ≤ 40 行 + 退出码 | C3 留痕 | 命令形态 | 每批 |
| 5.7 | 包根配置的命中由上游 config-base 消除 | 边界声明 | 重采基线时核对 | 无（不在本 spec 批次内） |
| 5.8 | 上游未落地则重采基线 | C3 留痕 | 任务 1 重采 | 任务 1 |

## Components and Interfaces

三个作业单元都不是代码模块，而是**流程契约**：每个都有明确的输入、输出与不可违反的约束，任务卡的 `_Boundary:_` 直接引用它们的名字。

| 组件 | 层级 | 意图 | 覆盖需求 | 关键依赖 | 契约形态 |
| --- | --- | --- | --- | --- | --- |
| `C1 CommentDisposition` | 判定 | 把每个候选注释块判成 D-1/D-2/D-3 并执行 | 1.1–1.9, 2.1–2.4, 4.2, 4.8 | 候选扫描、代码阅读 | 判据 + 样例表 |
| `C2 ModuleHeaderFill` | 补齐 | 给 88 个模块补一句定位与 `@module` | 3.1–3.8, 2.5, 4.1 | DOC-3 枚举、144 个合规样本 | 派生规则 + 枚举命令 |
| `C3 BatchLedger` | 留痕 | 批前/批后读数、例外清单、单调下降门 | 1.8, 4.3–4.7, 5.1–5.8 | `pnpm lint`、包测试 | 命令集合 + 提交说明模板 |

### C1 CommentDisposition

| 字段 | 细节 |
| --- | --- |
| Intent | 把「这条注释该不该留、怎么留」从个人口味变成可复现的判定 |
| Requirements | 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 2.1, 2.2, 2.3, 2.4, 4.2, 4.8 |
| Owner | 每批的执行者；评审者按同一判据复核 diff |

**Responsibilities & Constraints**

- 输入：一个文件（不是一条注释）。必须先把文件里的代码读一遍，标出每个注释块要说明的对象，再逐块判定——脱离代码判定会误删「为什么」类信息。
- 输出：改好的注释文本 + 该文件处置记录（哪些块走 D-1/D-2/D-3、哪些块被登记为例外）。
- 边界：只改注释 token；字符串字面量、模板串、locale 字典一律不动。
- 不变量：处置前后文件的可执行语义完全相同（由 `pnpm -C packages/<pkg> test` 与 `pnpm -r typecheck` 反向确认）。

**Contracts**

- 判定顺序不可交换（Q1 → Q2 → Q3）：先问「是否整段删」，再问「是否改写」，最后才落到「只删坐标」。理由：D-3 是最低成本的兜底，若先走 D-3，会把 D-1 该删的空壳留下来。
- Q3 无依据 → 只保留可核对部分，并在处置记录里标「依据缺失」，不得升级为「凭印象补写」。
- 一个注释块里若含 `@param` / `@returns` / `@module` 等标签行，须区分「叙述段」与「标签段」分别处置。

**Implementation Notes**

- 集成：与 `C2` 在同一文件内协作——首部 JSDoc 里的坐标由 `C1` 清、缺的 `@module` 由 `C2` 补；两者在同一批次完成（需求 3.6）。
- 校验：每改完一个文件，重跑候选扫描确认该文件命中数下降；未降说明引入了新形态。
- 风险：括号嵌套的坐标（`（00 §3.5：多家 = 每 5s 切换）`）容易只删一半，留下空括号或断句——改完通读该句。

### C2 ModuleHeaderFill

| 字段 | 细节 |
| --- | --- |
| Intent | 让每个 `src` 模块的首部回答「我在读哪个包的哪个半区的哪个模块」 |
| Requirements | 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 2.5, 4.1 |
| Owner | 各批执行者；收尾复核者 |

**Responsibilities & Constraints**

- 输入：`packages/*/src/**/*.ts|tsx`（232 个模块），其中 4 个无首部、84 个缺 `@module`。
- 输出：88 个补齐后的首部；其余 144 个一字不动。
- 边界：只追加 `@module` 标签行（84 个）或补「一句定位 + `@module`」（4 个）。已有定位句不改写（需求 3.4）。
- 不变量：`@module` 取值必须与文件真实路径一致；不得照抄上游 `structure` 搬动前的旧路径。

**`@module` 派生规则**

| 文件位置 | `@module` 取值 | 仓内样本 |
| --- | --- | --- |
| `src/index.ts` | `<包名>` | `@module dsh-cost-panel` |
| `src/version.ts` | `<包名>/version` | `@module dsh-figma-mcp/version` |
| `src/<half>/index.ts` | `<包名>/<half>` | `@module <包名>/client` |
| `src/<half>/…/x.ts` | `<包名>/<half>/…/x`（去扩展名） | `@module dsh-cost-panel/host/usage/rollup` |

`<包名>` = `@heavenzhen999/` 之后的名称（如 `dsh-cost-panel`）；`<half>` ∈ {`host`, `client`, `shared`}。

**Contracts**

- 没有首部的 4 个模块：补一句定位时必须写该模块的可核对事实（职责、输入输出边界、禁止事项），不得复述文件名，不得写「本模块用于…」这类空句。
- 只缺 `@module` 的 84 个模块：在既有首部 JSDoc 末尾追加空行 + `@module …` 行，其余行一字不动。
- 首部里同时含坐标的，先按 `C1` 清坐标，再补标签（同一批次、同一文件）。

**Implementation Notes**

- 集成：与 `C1` 同文件协作；`tests/**` 不补模块头（`DOC-3` 只约束 `src/**`）。
- 校验：枚举命令输出「包 → 不合规模块数」；收尾时全为 0。
- 风险：`src/index.ts` 与半区 `index.ts` 的取值容易混（前者无半区），枚举后按路径逐条比对。

### C3 BatchLedger

| 字段 | 细节 |
| --- | --- |
| Intent | 让每一批的成果可核对、可回滚、可追责 |
| Requirements | 1.8, 4.3, 4.4, 4.5, 4.6, 4.7, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8 |
| Owner | 每批执行者；收尾复核者 |

**Responsibilities & Constraints**

- 批前读数：该包的门禁文件数、候选块数、DOC-3 缺口、`pnpm -C packages/<pkg> test` 的通过与跳过数。
- 批后读数：同上 + 全量 `pnpm lint` 的其余规则计数（证明只降不升）。
- 单调下降门：两条规则与候选面必须严格下降；任一持平或上升 → 拒绝提交。
- 例外清单：字母编号面里判为「普通文本」的块逐条登记（文件 + 原文片段 + 判为普通文本的理由）。

**读数命令（形态固定，输出 ≤ 40 行 + 退出码）**

```sh
# 仓库根
# 门禁两族（全量，落盘 + 只回尾部）
pnpm exec oxlint --config .oxlintrc.json --format=unix packages scripts > logs/comments-lint-<批号>.log 2>&1; echo "exit=$?"
# 单族计数（终端口径）
grep -c 'dsh(no-plan-coordinate)' logs/comments-lint-<批号>.log; grep -c 'dsh(no-change-history)' logs/comments-lint-<批号>.log
```

```sh
# 仓库根
# 候选面（一次性命令，不落库）：注释内的 § / 字母编号 / 变更史
node -e 'const{readdirSync,readFileSync,statSync}=require("node:fs");const{join,relative}=require("node:path");const R=process.argv[1];const SKIP=new Set(["node_modules","lib","dist","coverage",".git"]);const walk=(d,o=[])=>{for(const n of readdirSync(d)){if(SKIP.has(n))continue;const f=join(d,n);statSync(f).isDirectory()?walk(f,o):o.push(f)}return o};const P=[/\bP-\d{2}\b/,/\bTBD-?\d+\b/,/\b\d{2}\s?§\d/,/\b模块\s?\d{2}\b/,/\b任务\s?\d{2}\b/,/\b波\s?[A-Z]\b/,/§/,/\b(?:P|TBD|D|R|C|J|N|S|A|W|V|Q)\d{1,3}\b/,/v\d+\.\d+\.\d+[^\n]{0,12}已(?:摘除|删除|移除|迁移|改名)/,/（\s*终审[^\n）]*更正\s*）/,/\b返工(?:后|时)?\b/,/\b已迁移(?:到|至)\b/];let n=0,f1=0;for(const f of walk(R)){if(!/\.(ts|tsx|mjs)$/.test(f)||f.endsWith(".d.ts"))continue;const re=/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g;let m,k=0;const t=readFileSync(f,"utf8");while((m=re.exec(t))!==null){if(P.some(p=>p.test(m[0])))k++}if(k){n+=k;f1++}}console.log("候选块="+n+" 文件="+f1)'
```

```sh
# 仓库根
# DOC-3 枚举（src 模块首部 + @module）
node -e 'const{readdirSync,readFileSync,statSync}=require("node:fs");const{join,relative}=require("node:path");const SKIP=new Set(["node_modules","lib","dist","coverage",".git"]);const walk=(d,o=[])=>{for(const n of readdirSync(d)){if(SKIP.has(n))continue;const f=join(d,n);statSync(f).isDirectory()?walk(f,o):o.push(f)}return o};const m=new Map();for(const f of walk(process.argv[1])){if(!/\/src\/.*\.(ts|tsx)$/.test(f)||f.endsWith(".d.ts"))continue;const pkg=relative(process.argv[1],f).split("/")[1];const t=readFileSync(f,"utf8");const ok=t.replace(/^\uFEFF/,"").trimStart().startsWith("/**")&&/@module\s+\S+/.test(t);if(!ok){m.set(pkg,(m.get(pkg)??0)+1)}}let s=0;for(const[k,v]of m){console.log(k+"\t"+v);s+=v}console.log("合计="+s)'
```

```sh
# 包目录（packages/<pkg>）
pnpm test > ../../logs/comments-test-<pkg>.log 2>&1; echo "exit=$?"
```

**Contracts**

- 提交说明模板（固定四段）：批号与包名（`C-B<n>`）/ 前 → 后读数（门禁文件数、候选块数、DOC-3 缺口）/ 例外清单 / 声明「只改注释行、未跑 install/build/全量 test」。
- 读数放终端时只回条数或尾部 10 行；全文落 `logs/`（不入库），故**关键读数必须写进提交说明**，否则不留痕。
- 非注释 token 的证明：`git diff --stat` + 逐文件 `git diff -U0 <file>` 只看 `//` 与 `/* */` 行。

## Testing Strategy

本 spec 没有新增测试。验证方式是「注释改动不改变行为」的反向证明 + 读数核对。

### 单元/包级（证明只改了注释）

- 每批：`pnpm -C packages/<pkg> test` 的通过与跳过数与该批前读数一致（需求 4.4）。十个包各一次。
- 负向用例：若某处改写误删了代码 token，`typecheck` 或该包测试应当立刻红——这是本 spec 唯一的自动化保护。
- 说明：`tests/**` 里的 spec 也在处置范围内，但**断言与 fixture 不动**；改完 spec 注释后该包测试必须全绿。

### 读数级（证明在收敛）

- 每批：门禁两族的文件数下降、候选块数下降（需求 5.3）。
- 收尾：全量 `pnpm lint` 的其余规则计数与基线逐项比对，不得上升（需求 4.3）；`pnpm -r typecheck` 退出码 0（需求 4.5）。
- 收尾：四项终态同时复核（需求 5.5），不接受以一项通过代替其余项。

### 判定质量（证明判得对）

- 任务 1.2 的预演：在正式批之前，从三类处置各取 2 处真实注释改成样本，由第二人（或独立复核）按判据复判；判据有歧义时先修判据再批量执行。
- 例外清单复核：每批提交说明里的例外清单，评审者抽查 ≥ 3 条，确认确实是普通文本而不是漏清的计划坐标。

## Supporting References

### 附 A · 逐包逐目录候选块读数（生成期实测）

| 包 | 目录 | 文件 | 候选块 |
| --- | --- | --- | --- |
| `dsh-cost-panel` | `src/host` 顶层 | 10 | 72 |
| | `src/host/balance` | 6 | 17 |
| | `src/host/usage` | 4 | 27 |
| | `src/client` 顶层 | 5 | 23 |
| | `src/client/panels` | 7 | 64 |
| | `src/client/settings` | 4 | 25 |
| | `src/shared` | 2 | 29 |
| | `src` 根（`index.ts` / `version.ts`） | 2 | 20 |
| | `tests` | 24 | 98 |
| `dsh-git-worktree` | `src/host` 顶层 | 7 | 50 |
| | `src/host/core` | 3 | 11 |
| | `src/client` 顶层 | 12 | 58 |
| | `src/client/components` | 2 | 24 |
| | `src/client/{legacy,settings}` | 5 | 6 |
| | `src/shared` | 2 | 11 |
| | `src` 根 | 2 | 10 |
| | `tests` | 29 | 120 |
| `dsh-open-in-editor` | `src/client` 顶层 | 5 | 25 |
| | `src/client/menu` | 6 | 33 |
| | `src/client/{settings,workspace-menu}` | 3 | 12 |
| | `src/host` + `src/host/core` | 4 | 6 |
| | `src/shared` + `src` 根 | 2 | 5 |
| | `tsdown.config.ts` † | 1 | 1 |
| | `tests` | 22 | 72 |
| `dsh-session-notification` | `src/client` | 8 | 72 |
| | `src/host` + `src/shared` + `src` 根 | 5 | 13 |
| | `tests` | 13 | 33 |
| `dsh-figma-mcp` | `src/host` | 5 | 18 |
| | `src/{client,shared}` + `src` 根 | 6 | 9 |
| | `vitest.config.ts` † | 1 | 2 |
| | `tests` | 6 | 11 |
| `dsh-plugin-shared` | `src/client` | 8 | 23 |
| | `src/host` + `src` 根 | 2 | 3 |
| | `tests` | 4 | 5 |
| `dsh-ui-plus` | `src/client`（含 `settings`） | 5 | 12 |
| | `src` 根 | 1 | 2 |
| | `tsdown.config.ts` † + `vitest.config.ts` † | 2 | 3 |
| | `tests` | 5 | 8 |

† 该行是包根配置文件（共 5 个文件 / 7 个候选块）：上游 `spec-standard-config-base` 把它们整文件改写为单行工厂调用，旧注释随之消失，故这些行**按 config-base 落地之后重采**，不计入本 spec 的批后终态。

（表内其余行同为生成期读数；执行期按任务 1 重采，路径随上游 `structure` 落地而变。）

### 附 B · 例外登记格式

```text
例外清单（<包> / 批 <批号>）
- <相对路径>:<行>  「<原文片段>」  判为普通文本：<理由>
```

理由只接受两类：「该处不是计划产物编号，是代码常量名/分位数/规格名」与「该处已改写为可核对事实，编号仅作示例」。其余一律视为漏清。

### 附 C · 批次表

| 批号 | 包 | 门禁文件 | 候选块 | 候选文件 | DOC-3 缺口 | 变更史 | 前置 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| C-B0 | 全仓取证 | 279 | 1507 | 368 | 88 | 6 | 上游落地后重采 |
| C-B1 | `dsh-cost-panel` | 60 | 375 | 64 | 2 | 4 | C-B0 |
| C-B2 | `dsh-git-worktree` | 43 | 290 | 62 | 18 | 2 | C-B1 |
| C-B4 | `dsh-open-in-editor` | 29 | 154 | 43 | 20 | 0 | C-B3 |
| C-B6 | `dsh-session-notification` | 20 | 118 | 26 | 4 | 0 | C-B4 |
| C-B8 | `dsh-figma-mcp` | 3 | 40 | 18 | 0 | 0 | C-B7 |
| C-B9 | `dsh-plugin-shared` | 11 | 31 | 14 | 12 | 0 | C-B8 |
| C-B10 | `dsh-ui-plus` | 9 | 25 | 13 | 5 | 0 | C-B9 |
| C-B11 | 收尾复核 | 0 | 0 | 0 | 0 | 0 | C-B1–C-B10 |

「门禁文件」= 该包在 `dsh(no-plan-coordinate)` 下的报数（每文件至多一处），是批后**必须严格下降**的那一列；「候选块」= 注释块口径（含门禁看不见的形态），是内容面。批后核对同时看两列：门禁文件数降到该包应减量、候选块数降到 0。

两列都含 4 个包根配置文件（`dsh-open-in-editor` / `dsh-ui-plus` 的 `tsdown.config.ts`，`dsh-figma-mcp` / `dsh-ui-plus` 的 `vitest.config.ts`，共 6 个候选块）：上游 `spec-standard-config-base` 落地后这些文件被整文件改写，三包的候选块起始值会相应各低 1（`dsh-open-in-editor`）/ 2（`dsh-figma-mcp`）/ 3（`dsh-ui-plus`），门禁文件数各低 1、1、2（`dsh-ui-plus` 两个配置文件都命中），合计 6 个候选块与 4 个门禁文件；**以开工重采值为准**，本表不复算。

批号一律带 `C-` 前缀（`C-B1` … `C-B10`），与 `spec-standard-types` 的 `T-B*`、`spec-standard-shared-surface` 的 `SS-B*` 区分。

批次顺序按候选块体量降序。
