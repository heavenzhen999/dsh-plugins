# 设计文档

## Overview

**Purpose**：为仓库的规则体系补齐五处安全与判据缺口，让维护者在日常门禁中看到真实、可回归的违规报告，而不是依赖口头约束或失效的旧台账。

**Users**：维护 `docs/standards/**`、`scripts/check/**`、`scripts/oxlint-plugin-dsh/**` 与规则负例的仓库维护者，以及提交代码后依赖 `pnpm check:all` 判断是否合规的贡献者。

**Impact**：新增一条独立凭据安全条款和对应检查；扩展默认值、测试隔离两条既有规则；新增无主作废标注治理检查；为两条已覆盖的判据补入库负例并更正核查登记。不改动插件产品行为、宿主 API 或界面。

### Goals

- 让凭据出口、默认值组合入口、测试文件系统隔离、无主作废标注都有明确条款、机械判据和可执行负例。
- 明确区分“行为要求”和“自动判据能直接证明的范围”，避免把不判形态说成已覆盖。
- 让 N-16 两项已存在判据有回归保护，并消除“未核实/仍在”的旧登记口径。
- 规则改动全部接入既有 `check:*` / `lint` / 规则负例门禁，完成后 `pnpm check:all` 通过。

### Non-Goals

- 不实现完整数据流分析，不追踪任意函数调用链、跨文件别名或复杂字符串拼装。
- 不修改 `R-CONFIG-CREDENTIAL-MASK` 的界面遮蔽行为，不改变宿主持久化配置的存储职责。
- 不处理主计划其余 9 份 spec 的内容，不新增或调整任何屏级 UI。
- 不修复环境中未实测的历史 NO-GO 项，不改写与本次规则无关的旧待办记录。

## Boundary Commitments

### This Spec Owns

- 条款变化：`R-HOST-CREDENTIAL-EGRESS`、`R-HOST-DEFAULT-SCHEMA` 的组合入口约束、`R-TEST-ISOLATION` 的直接形态判据与不判范围、`R-GOV-RETIRED-ANNOTATION`，以及 N-16 涉及的注释引用细则和核查结论回填。
- 判据变化：新增凭据出口检查与无主作废标注检查；扩展默认值 schema 检查与测试隔离 oxlint 规则；不改变已有规则编号和其他判据语义。
- 回归保障：上述规则的 `scripts/rule-cases/*.cases.mjs` 负例、`scripts/check/*/index.mjs` 注册，以及 `docs/门禁规范.md`、`docs/规范维护.md` 中受影响说明。
- 必要合法迁移：如果新增/收紧后的规则报出既有代码，允许在本 spec 内做最小修正或按需求边界调整判定口径；不得顺手重构无关插件。

### Out of Boundary

- 运行时的凭据加密、宿主配置存储、网络请求脱敏和 UI 遮蔽实现；它们只作为规则识别真源或相邻约束被引用。
- 新功能、界面布局、插件发布面与版本号；其他 9 份规格的文档、代码、实测和产品决策。
- 通用数据流引擎、全仓日志重写、统一重构 `scripts/check` 基础设施。
- 修改条款作废解析的退休语义、preview 服务的 `retired` 消费方式，或把非条款标题标注变成退休上一条款的捷径。

### Allowed Dependencies

- 现有基础库：`scripts/base/ast/config-schema.mjs`（`role('secret')`、`ConfigSchema` 分析）、`scripts/base/ast/typescript.mjs`、`scripts/base/ast/estree.mjs`、`scripts/base/core/repo.mjs`、`scripts/base/core/violations.mjs`、`scripts/base/core/report.mjs`。
- 现有门禁机制：`scripts/check/r-host/index.mjs`、`scripts/check/r-gov/index.mjs`、`scripts/oxlint-plugin-dsh/index.mjs`、`scripts/rule-cases/` 与 `R-GOV-RULE-CASE-FILE`。
- 已有工具依赖：TypeScript 编译器 API（已在仓库 devDependencies）、oxlint 本地插件接口；无新增运行时依赖、网络服务或数据库。

### Revalidation Triggers

- `R-GOV-RULE-FILE` 的文件头、`run()`、`addViolation` 调用点或条款细则数量契约变化；新增/改动的规则文件与标准条款需要重新核对。
- `analyzeConfigSchema()` 的 `model.secret` 或配置 schema 路径变化，会影响 N-07 的凭据识别真源。
- `writeJson`、`writeFileAtomic`、`fs.promises.writeFile` 等出口签名或命名变化，会影响 N-07 的出口判定集合。
- `scripts/base/ast/standards.mjs` 的作废标注写法、标题解析规则或 preview 的 `retired` 消费方式变化，会影响 N-10 的边界。
- `R-GOV-RULE-CASE-FILE` 的负例验证语义（只判失败与规则 ID）变化，会影响 N-16 与其他负例的唯一命中防护。

## Architecture

### Existing Architecture Analysis

- 规则面分为条款（`docs/standards/*.md`）、规则实现（`scripts/check/r-*/r-*.mjs` 或 `scripts/oxlint-plugin-dsh/r-*.mjs`）、门禁入口（`scripts/check/*/index.mjs`、`.oxlintrc.json`）、负例（`scripts/rule-cases/r-*.cases.mjs`）与登记（`docs/门禁规范.md`、`docs/规范维护.md`）。
- `scripts/check/r-host/` 的检查是跨文件 AST 扫描：可读取包内 schema、再遍历包内源文件；`scripts/oxlint-plugin-dsh/` 的规则以单文件语法面为主。
- `R-GOV-RULE-FILE` 对 check 规则有强契约：规则文件头与条款一致、`run()` 内直接调用 `addViolation`/`addUnableToJudge`、调用点数量与条款细则一致、不得用数组收集报错项。`R-GOV-RULE-CASE-FILE` 要求每条规则有同名负例文件，且负例载体以“非零退出 + 输出含规则 ID”判命中。
- `docs/standards` 的块解析与作废语义由 `scripts/base/ast/standards.mjs` 持有；修改其返回值可能影响 check、预览与治理检查，因此新的作废标注报错独立于该解析器。

### Architecture Pattern & Boundary Map

采用“现有基础设施 + 按判定面分离”的规则扩展模式：新规则复用现有入口，不建立新框架。N-07 需要跨文件识别 schema 真源，落在 host check 脚本；N-09 是单文件语法判断，扩展现有 oxlint 规则；N-10 是标准文件文本的治理检查，落在 r-gov 脚本；N-16 只扩展负例与登记。

```mermaid
flowchart TB
  HostGate[check host] --> DefaultRule[默认值规则]
  HostGate --> CredentialRule[凭据出口规则]
  LintGate[lint] --> IsolationRule[测试隔离规则]
  GovGate[check gov] --> RetiredRule[无主作废规则]
  BaseAst[共享 AST 与配置模型] --> DefaultRule
  BaseAst --> CredentialRule
  BaseAst --> IsolationRule
  CaseGate[rule cases] --> HostGate
  CaseGate --> LintGate
  CaseGate --> GovGate
```

**Architecture Integration**：选定模式为“扩展现有规则层”；领域边界按条款编号族与判定机制划分（host check、oxlint、gov check）；保留现有规则文件命名、负例契约和门禁入口；仅为具备独立职责的 N-07 与 N-10 新建规则文件。

### Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 源码分析 | TypeScript Compiler API（仓库现有依赖） | N-07、N-08 的 AST 扫描 | 不新增依赖 |
| Lint 规则 | oxlint 本地 JS 插件（仓库现有） | N-09 的直接形态判定 | 沿用 `scripts/oxlint-plugin-dsh` |
| 治理检查 | Node.js ESM `.mjs` | N-10 的标准文件标题/标注扫描 | 沿用 `scripts/check/r-gov` |
| 门禁与负例 | `pnpm check:*`、`pnpm lint`、`scripts/rule-cases` | 规则执行与回归 | 不新增测试框架 |
| 数据与运行时 | 无新增 | 不引入数据库、网络、UI | 规则只读仓库文件 |

## File Structure Plan

### Directory Structure

```text
scripts/
├── check/
│   ├── r-host/
│   │   ├── index.mjs                         # 注册 N-07；既有入口扩展
│   │   ├── r-host-default-schema.mjs         # 扩展 N-08 组合入口判据
│   │   └── r-host-credential-egress.mjs      # 新建 N-07 规则
│   └── r-gov/
│       ├── index.mjs                         # 注册 N-10
│       └── r-gov-retired-annotation.mjs      # 新建 N-10 规则
├── oxlint-plugin-dsh/
│   ├── r-test-isolation.mjs                  # 扩展 N-09 直接形态判据
│   └── r-docs-comment-references.mjs         # 仅同步条款头注释（N-16 文档口径）
└── rule-cases/
    ├── r-host-credential-egress.cases.mjs    # 新建 N-07 负例
    ├── r-host-default-schema.cases.mjs       # 补 N-08 负例
    ├── r-test-isolation.cases.mjs            # 补 N-09 负例
    ├── r-gov-retired-annotation.cases.mjs    # 新建 N-10 负例
    ├── r-docs-comment-references.cases.mjs   # 补 N-16 跨包短名负例
    ├── r-docs-comment-references-style.cases.mjs # 补 N-16 跨包短名负例
    └── r-pkg-entry-index-file.cases.mjs      # 补 N-16 多声明符负例
docs/
├── standards/
│   ├── 04-文档与注释.md                      # N-16 短名细则
│   ├── 05-测试与能力降级.md                  # N-09 直接判据与不判范围
│   ├── 06-主机运行时.md                      # N-07 新条款、N-08 扩展条款
│   ├── 08-配置页.md                          # 界面遮蔽条款指向新凭据条款
│   └── 10-规则治理与提交.md                  # N-10 新治理条款
├── 门禁规范.md                               # 新规则归属与 AST 检查说明
├── 规范维护.md                               # §2.6 作废位置口径同步
└── todo/20261206-S1范围重算.md               # N-16 A15①/A17 核查结论回填
```

### New Files

- `scripts/check/r-host/r-host-credential-egress.mjs` — N-07 独立规则：读包 schema 的 `role('secret')` 真源，扫描日志、错误详情/消息、持久化写数据实参的直接凭据引用；按 check 规则契约导出 `name` 与 `check`。
- `scripts/rule-cases/r-host-credential-egress.cases.mjs` — N-07 负例：覆盖日志、错误响应、明文落盘三类直接形态，fixture 只制造目标违规。
- `scripts/check/r-gov/r-gov-retired-annotation.mjs` — N-10 治理规则：扫描标准文件非条款二级标题及其紧邻上方行，报告无主作废标注；不修改条款块解析结果。
- `scripts/rule-cases/r-gov-retired-annotation.cases.mjs` — N-10 负例：覆盖标题行内与紧邻标题上方两种位置。

### Modified Files

- `scripts/check/r-host/index.mjs` — 导入并注册 N-07 检查函数（加入 `CHECKS`）。
- `scripts/check/r-host/r-host-default-schema.mjs` — 在现有包/源文件循环中新增 `ConfigSchema(<非空实参>)` 组合入口扫描；保留现有回退判据与导出契约；条款头注释与标准同步。
- `scripts/check/r-gov/index.mjs` — 导入并注册 N-10 检查函数（默认检查集自动包含；`R-GOV-RULE-CASE-FILE` 分片逻辑不变）。
- `scripts/oxlint-plugin-dsh/r-test-isolation.mjs` — 扩展写调用识别（成员调用）与路径实参直接形态扫描；新增绝对路径消息；保持网络判定与既有用户目录判定；条款头注释同步。
- `scripts/oxlint-plugin-dsh/r-docs-comment-references.mjs` — 只改规则头注释的条款文字，与 `04-文档与注释.md` 新增的跨包短名细则一致；不改判据实现。
- `scripts/rule-cases/r-host-default-schema.cases.mjs` — 追加 `ConfigSchema(defaultConfig)` 负例；保留原字段回退负例。
- `scripts/rule-cases/r-test-isolation.cases.mjs` — 追加用户目录、`~`、绝对路径字面量与 `fs.*` 成员写调用负例；保留原 `fetch` 负例。
- `scripts/rule-cases/r-docs-comment-references.cases.mjs`、`scripts/rule-cases/r-docs-comment-references-style.cases.mjs` — 各补一条 `dsh-<包>/...` 跨包短名负例，确保该支为目标唯一违规。
- `scripts/rule-cases/r-pkg-entry-index-file.cases.mjs` — 追加一条一行多声明符 fixture，使第二个非白名单声明符成为目标违规；fixture 同时提供合法的 `inject`、`apply`、`Config` 与根入口，避免靠缺失导出或其他违规令载体失败。
- `docs/standards/04-文档与注释.md` — 在 `R-DOCS-COMMENT-REFERENCES` 的格式细则中写明跨包路径须写 `packages/<包>/...`，短名 `dsh-<包>/...` 属非全路径；不改判定方式。
- `docs/standards/05-测试与能力降级.md` — 在 `R-TEST-ISOLATION` 中明确文件系统写盘应使用 `os.tmpdir()` 派生目录，自动判据只覆盖直接形态（用户目录、明显非临时目录绝对路径、成员写调用），并列出变量传递/函数返回值等不判范围。
- `docs/standards/06-主机运行时.md` — 新增 `R-HOST-CREDENTIAL-EGRESS` 条款；在 `R-HOST-DEFAULT-SCHEMA` 条款中追加“不得把非空 `defaultConfig` 传给 `ConfigSchema`，空对象合法”的约束及判定方式说明，并写明带字段对象字面量（含 tests 解析夹具）不在判定面。
- `docs/standards/08-配置页.md` — 把 `R-CONFIG-CREDENTIAL-MASK` 的排除句改为指向独立凭据出口条款，不改界面遮蔽行为。
- `docs/standards/10-规则治理与提交.md` — 新增 `R-GOV-RETIRED-ANNOTATION` 条款（按名称排序插入），明确标题行内/紧邻上方两种违规及不退休语义。
- `docs/门禁规范.md` — 在 R-HOST AST 检查说明中列入 `R-HOST-CREDENTIAL-EGRESS`，登记该规则与 `R-TEST-ISOLATION` 的不判范围；R-GOV/R-TEST 的既有归属行继续覆盖新检查与规则。
- `docs/规范维护.md` — §2.6 的非法标注位置说明加入“非条款二级标题行内”，并指向 `R-GOV-RETIRED-ANNOTATION`。
- `docs/todo/20261206-S1范围重算.md` — 将 A15①、A17 的核查结论更新为已核实覆盖（跨包短名由 `package-path` 支覆盖；多声明符由 `module-shape.mjs` 逐声明符读取），并同步落点至现行脚本路径；不改写无关条目。

## Components and Interfaces

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖（P0/P1） | 契约 |
| --- | --- | --- | --- | --- | --- |
| CredentialEgressRule | host check | 识别直接凭据出口 | 1.1–1.7, 6.1–6.4 | `analyzeConfigSchema`（P0）、`parseFile`（P0） | check module |
| DefaultSchemaRule | host check | 扩展默认值组合入口判定 | 2.1–2.3, 6.1–6.4 | `analyzeConfigSchema`（P0）、已有回退扫描（P0） | check module |
| TestIsolationRule | oxlint | 扩展文件系统写盘直接形态判定 | 3.1–3.6, 6.1–6.4 | ESTree walker（P0） | oxlint rule |
| RetiredAnnotationRule | gov check | 报告非条款标题上的无主作废标注 | 4.1–4.4, 6.1–6.4 | `trackableFiles`/`readText`（P0） | check module |
| RuleCaseSuite | 规则负例 | 为五组规则提供可执行负例 | 5.1–5.4, 6.1 | `R-GOV-RULE-CASE-FILE`（P0） | case array exports |
| StandardsAndRegistry | 文档 | 条款、范围、登记与边界说明 | 1.1, 1.6, 1.7, 3.5, 3.6, 5.4, 6.2 | 现有标准结构（P0） | Markdown |

### Host Check Rules

#### CredentialEgressRule

| 字段 | 细节 |
| --- | --- |
| Intent | 在带配置 schema 的包中，找出凭据值直接流向日志、错误响应详情/消息或持久化写数据的直接形态。 |
| Requirements | 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 6.1, 6.2, 6.3, 6.4 |

**Responsibilities & Constraints**

- 只依赖包内 `src/host/behaviors/config.ts` 的 schema 模型：递归收集 `model.secret === true` 的字段名作为 `secretFields`；不从字段名列表猜测凭据。
- 对每个非 shared 包，若 schema 文件缺失或 AST 解析失败，按 `R-GOV` 的失败口径调用 `addUnableToJudge`；若 `secretFields` 为空，该包通过，不产生违规。
- 直接凭据引用：扫描子树内的标识符、属性访问或字符串字面量下标访问，名字命中 `secretFields`。只在被禁止出口的实参/初始化式中命中时报告；未在任何出口出现的凭据声明本身不报告。
- 禁止出口只认三类直接形态：日志调用（`ctx.logger.<method>(...)` 或 `logger.<method>(...)` 的任意方法，含可选链）的实参；对象字面量 `detail` / `message` 属性的初始化式；持久化写入调用（`writeFileAtomic`、`writeFileAtomicSync`，以及 `fs` 模块的 `writeFile`/`writeFileSync`/`appendFile`/`appendFileSync`）的数据实参（这些 API 的 data 参数位于索引 1；`fs` 模块含 `node:fs` / `node:fs/promises` 的具名、默认与命名空间导入及 `fs.promises`；`FileHandle.writeFile(data, …)` 与流对象方法调用不判）。
- 不追踪经中间变量、解构重命名、跨文件传值或模板/JSON 拼装后的凭据；`FileHandle` 与流对象的方法调用也不判；这些形态写入条款、规则头与 `docs/门禁规范.md` 的“不判范围”，不得声称自动拦截。
- 规则文件遵循 `R-GOV-RULE-FILE`：头注释与 `06-主机运行时.md` 的条款一致，`run()` 内直接调用 `addViolation`/`addUnableToJudge`，违规报告只经单一 `addViolation` 调用点并携带文件、行、字段与出口类别。

**Dependencies**

- 入向：`scripts/base/ast/config-schema.mjs` — `analyzeConfigSchema` 提供 schema 模型（P0）；`scripts/base/ast/typescript.mjs` — `parseFile`（P0）。
- 入向：`scripts/base/core/repo.mjs` — `packages`、`srcFiles`、`readText`、`REPO_ROOT`（P0）；`scripts/base/core/violations.mjs` — `addViolation`/`addUnableToJudge`（P0）。
- 出向：由 `scripts/check/r-host/index.mjs` 调用 `check.run()`（P0）。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

##### Service Interface

```typescript
interface HostCheckRuleModule {
  readonly name: 'R-HOST-CREDENTIAL-EGRESS'
  readonly check: {
    readonly name: 'R-HOST-CREDENTIAL-EGRESS'
    run(): void
  }
}
```

- 前置条件：`REPO_ROOT` 指向当前工作区；非 shared 包具备 `src/host/behaviors/config.ts` 且可被 TypeScript 解析。
- 后置条件：每个直接命中的禁止出口产生一条含文件、行、字段名与出口类别的违规；无法解析的 schema/AST 产生无法判定条目；未命中不输出。
- 不变量：凭据字段集合只从 `model.secret` 派生；不修改文件；不新增规则值导出。

**Implementation Notes**

- 集成：复用 `analyzeConfigSchema` 的模型遍历获取叶子 secret 字段；扫描逻辑本地实现，不新增共享抽象。日志/错误/写入出口按 AST 节点类型识别，不对任意字符串做子串搜索。
- 校验：负例覆盖三类禁止出口；合法代码与无 secret 字段包必须零违规；`pnpm check:rule-cases` 与 `pnpm check:host` 验证。
- 风险：同名字段可能出现跨对象误报；以 schema `role('secret')` 为唯一真源并在条款中固定口径，后续如需跨文件数据流另行立项。

#### DefaultSchemaRule

| 字段 | 细节 |
| --- | --- |
| Intent | 在现有默认值真源判据上增加 `ConfigSchema` 组合入口约束，防止默认值出现第二个来源。 |
| Requirements | 2.1, 2.2, 2.3, 6.1, 6.2, 6.3, 6.4 |

**Responsibilities & Constraints**

- 保留 `collectFallbacks()` 的字段 `??`/`||` 回退与解构默认判据不动。
- 新增组合入口检查：扫描包内源文件（沿用现有排除 schema/shared config 的路径），识别被调用名为 `ConfigSchema` 的调用；首参去掉类型包裹后若是标识符 `defaultConfig`，则按非空组合入口报告；首参为空对象字面量 `{}` 不报告。带字段的对象字面量是正常配置解析实参（现有 `tests/**` 的 4 处非空对象调用即此形态），不在本规则判定面；规则范围保持 `packages/*/src/**`，不扫描 tests。
- 不解析 import 别名/String 数据流；被调用名不是 `ConfigSchema` 的其他调用不判，并在条款/规则注释中保持该口径。
- 复用现有唯一的 `addViolation` 调用点，消息按“非空 defaultConfig 组合入口”与既有字段回退区分；标准条款保持单段综述形态，不拆成列表，从而与 `R-GOV-RULE-FILE` 的细则计数一致。

**Dependencies**

- 入向：`analyzeConfigSchema`、`parseFile`、`packages`/`srcFiles`（均为现有，P0）；`unwrap` 等 AST 助手（P0）。
- 入向：`scripts/check/r-host/index.mjs`（P0）。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

##### Service Interface

```typescript
interface HostCheckRuleModule {
  readonly name: 'R-HOST-DEFAULT-SCHEMA'
  readonly check: {
    readonly name: 'R-HOST-DEFAULT-SCHEMA'
    run(): void
  }
}
```

- 前置条件：现有包 schema 可解析；扫描源文件的 AST 可解析。
- 后置条件：非空组合入口报告违规；空对象组合入口与既有合法代码通过；既有字段回退判据结果不回归。
- 不变量：schema 仍是默认值唯一来源；不新增导出；不改变该规则编号与其他规则。

**Implementation Notes**

- 集成：把组合入口命中合并进现有按文件报告循环；错误文案包含调用名与行号；不要用正则代替 AST。
- 校验：新增负例使用 `ConfigSchema(defaultConfig)`；`pnpm check:host` 全仓零违规；现有字段回退负例仍命中；带字段对象字面量（含 tests 内 4 处）不按本规则报告。
- 风险：`ConfigSchema` 可能是导入别名；本 spec 以仓库现行调用名口径为准，别名改写留待未来扩展。

#### RetiredAnnotationRule

| 字段 | 细节 |
| --- | --- |
| Intent | 将写在非条款二级标题行内或紧邻上方的“状态：已作废”作为无主作废标注报错，同时不改变条款退休语义。 |
| Requirements | 4.1, 4.2, 4.3, 4.4, 6.1, 6.2, 6.3, 6.4 |

**Responsibilities & Constraints**

- 只扫描 `docs/standards/*.md`（排除 README）；识别二级标题行（`## ` 开头）且不匹配条款标题格式的行。
- 违规位置：非条款二级标题行内出现完整的 `**状态：已作废**` 形态，或该标题的紧邻上一行出现该形态；报告行取标注所在行，消息包含标题内容/位置信息。
- 条款条目内部的作废标注不报告；有作废标注的条款块继续由现有解析/预览逻辑处理；本规则不调用退休 API、不改变 `clauseBlocks()` 结果。
- 只做一个 `addViolation` 调用点（按 `R-GOV-RULE-FILE` 与无列表条款的细则数量一致），文本解析局部完成，不新增解析器状态。

**Dependencies**

- 入向：`scripts/base/core/repo.mjs` 的 `trackableFiles`/`readText`/`REPO_ROOT`（P0）；`scripts/base/core/violations.mjs`（P0）。
- 入向：`scripts/check/r-gov/index.mjs`（P0）。

**Contracts**：Service [x] / API [ ] / Event [ ] / Batch [ ] / State [ ]

##### Service Interface

```typescript
interface GovCheckRuleModule {
  readonly name: 'R-GOV-RETIRED-ANNOTATION'
  readonly check: {
    readonly name: 'R-GOV-RETIRED-ANNOTATION'
    run(): void
  }
}
```

- 前置条件：标准目录中存在可读取的 Markdown 文件。
- 后置条件：每个无主作废标注恰好产生一条违规，文件与位置可据以修正；条款内的作废标注保持零违规。
- 不变量：不改写文件；不退休任何条款；不改变 `standards.mjs` 或 preview 的 `retired` 值。

**Implementation Notes**

- 集成：在 `scripts/check/r-gov/index.mjs` 导入并加入 `CHECKS`；文件头按 `R-GOV-RULE-FILE` 写规则名/条款/范围。
- 校验：负例覆盖行内与紧邻上方两种位置；`pnpm check:gov` 当前标准零违规；条款内标注场景用现有仓库文件或负例外的回归确认。
- 风险：行号与“紧邻上方”的空白判定须与标准文字一致；仅认无空行紧邻，不把空行后上一条款标注算作无主。

### Oxlint Rules

#### TestIsolationRule

| 字段 | 细节 |
| --- | --- |
| Intent | 扩展单文件 lint 规则，识别文件系统写调用的用户目录与明显临时目录外绝对路径直接形态。 |
| Requirements | 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 6.1, 6.2, 6.3, 6.4 |

**Responsibilities & Constraints**

- 保留网络判定；保留写调用名单，并扩展到成员调用形式（`fs`/命名空间对象上的 `writeFileSync` 等，按方法名匹配）。
- 按写 API 的路径参数位置检查路径实参：沿用现有 `FS_WRITE_CALLEES` 里的单路径 API（`writeFile`、`writeFileSync`、`appendFile`、`appendFileSync`、`mkdir`、`mkdirSync`、`rm`、`rmSync`、`rmdir`、`rmdirSync`、`unlink`、`unlinkSync`、`createWriteStream`、`outputFile`、`outputFileSync`）查第 0 个实参；双路径 API（`cp`、`cpSync`、`copyFile`、`copyFileSync`、`rename`、`renameSync`）查第 0、1 个实参；只检查路径实参，不检查写入的数据内容。
- 直接违规信号：路径实参子树内的零参 `homedir()` 调用、起始为 `~` 的字符串/无插值模板字面量、起始为 `/` 或 Windows 盘符的字符串/无插值模板字面量。
- 合法放行：`tmpdir()` 派生表达式、`mkdtemp(join(tmpdir(), …))` 等不出现上述直接信号；不把只用于期望值比较的 `homedir()` 报为写盘。
- 不追踪变量赋值/函数返回值/条件推导；这些在条款、规则头与 `docs/门禁规范.md` 中列为不判范围。每个命中调用按消息类别报告一次，不重复报告同行的相同命中。

**Dependencies**

- 入向：`scripts/base/ast/estree.mjs` 的 `walkEstree`/`lineOf`（P0）；`scripts/oxlint-plugin-dsh/index.mjs` 的统一插件装载（P0）。
- 出向：`.oxlintrc.json` 已有 `dsh/R-TEST-ISOLATION` 启用项（无需新增开关）。

**Contracts**：Service [ ] / API [ ] / Event [ ] / Batch [ ] / State [x]（现有 oxlint rule 对象）

**Implementation Notes**

- 集成：改写 `isFsWriteCall`、路径实参扫描和消息表；保持规则名 `R-TEST-ISOLATION` 与文件头同步；网络 `messageId` 不变，新增/更新绝对路径消息。
- 校验：新增负例覆盖 `writeFileSync(homedir()...)`、`~` 路径、绝对路径字面量、`fs.writeFileSync('/etc/...')`；全仓现有测试的 tmpdir 用法与期望值 `homedir()` 必须保持零违规。
- 风险：方法名白名单可能匹配同名自定义方法；遵循现有 lint 规则口径，必要时仅在成员对象为已知 fs 命名空间时匹配；本 spec 不引入类型解析。

### Rule Cases and Documentation

#### RuleCaseSuite

| 字段 | 细节 |
| --- | --- |
| Intent | 以入库负例证明每条新增/调整的判据会对目标形态报错，并防止后续回归。 |
| Requirements | 5.1, 5.2, 5.3, 5.4, 6.1 |

**Responsibilities & Constraints**

- 新增两个负例文件（N-07、N-10）与扩展四个既有负例文件；每条负例 fixture 只制造目标形态，避免其他违规掩盖目标规则。
- N-16 的三条负例分别覆盖：TS 注释短名、CSS 注释短名、包入口一行多声明符；对应规则实现不改。
- 负例文件使用 `export default [...]`，仅含 `files`/`append` 字段；不引入外部依赖或网络。

**Dependencies**

- 入向：`R-GOV-RULE-CASE-FILE` 载体与 `scripts/check/r-*/index.mjs` 过滤执行（P0）。

**Contracts**：Service [ ] / API [ ] / Event [ ] / Batch [x] / State [ ]

**Implementation Notes**

- 集成：每个负例同时在对应规则文件/标准条款中保持可定位的验证依据；不通过修改 `R-GOV-RULE-CASE-FILE` 来放宽检错。
- 校验：`pnpm check:rule-cases` 全量命中；每新增文件纳入现有分片检查。
- 风险：载体会把 fixture 临时写入仓内并在结束后恢复；实现阶段避免并行改写其它工作区文件。

#### StandardsAndRegistry

| 字段 | 细节 |
| --- | --- |
| Intent | 让维护者在条款、规则头注释与门禁归属中看到一致的范围与边界说明。 |
| Requirements | 1.1, 1.6, 1.7, 3.5, 3.6, 5.4, 6.2 |

**Responsibilities & Constraints**

- 条款正文、规则文件头、`docs/门禁规范.md`、`docs/规范维护.md` 与 `docs/todo/20261206-S1范围重算.md` 的相关文字同步；在 `docs/门禁规范.md` 登记 N-07/N-09 的不判范围，不把新的结论复写进无关历史文档。
- `R-HOST-CREDENTIAL-EGRESS` 与 `R-GOV-RETIRED-ANNOTATION` 按现有前缀归入 `06-主机运行时.md` 与 `10-规则治理与提交.md`，按名称排序插入。
- 只在既有标准/治理文件内改写；不新增 `docs/` 页面，不引入外部链接。

**Dependencies**

- 入向：现有标准结构与 `docs/规范维护.md` 的规则维护流程（P0）。

**Contracts**：Service [ ] / API [ ] / Event [ ] / Batch [ ] / State [ ]

**Implementation Notes**

- 集成：每次条款正文改动同时同步对应规则文件头的条款段落，否则 `R-GOV-RULE-FILE` 会报规则头不一致。
- 校验：`pnpm check:gov`、`pnpm check:docs` 与 `pnpm check:repo` 检查登记/条款/头注释；`pnpm check:all` 终验。
- 风险：新增 R-GOV 条文本身要满足 `R-GOV-CLAUSE-*` 与 `R-GOV-RULE-FILE` 的格式约束，需按门禁反馈定点修正。

## Data Models

本 spec 不新增持久化数据模型；只引入规则运行时的内存中间结构。

### Domain Model

- **SecretFieldSet**：从包 schema 模型递归收集的 `role('secret')` 字段名集合；不持久化。字段声明是唯一真源。
- **EgressFinding**：`{ file, line, sink: 'log' | 'error' | 'file', field }`；由扫描 helper 返回，`run()` 逐条转为违规，不跨文件共享。
- **RetiredAnnotationFinding**：`{ file, line, reason: 'inline' | 'above' }`；由无主作废规则扫描返回，`run()` 转为违规。
- **CaseFixture**：`{ files?: Record<string, string>; append?: Record<string, string> }`；沿用 `R-GOV-RULE-CASE-FILE` 的既有负例结构，不新增字段。

### Data Contracts & Integration

- 无 API、事件、数据库或跨服务契约变化。唯一外部面是现有命令输出：违规行继续使用 `<文件>[:<行>]: <规则编号>: <消息>`（check 规则）和现有 oxlint 消息格式。

## Error Handling

- **AST 或 schema 无法解析**：N-07、N-08 在 `run()` 内调用 `addUnableToJudge`，消息写明无法执行与可解析改法；不静默放行该包/文件。
- **无 secret 字段或无 schema 的 shared 包**：N-07 对 shared 包不扫描；对非 shared 包 schema 缺失/解析失败报无法判定；无 secret 字段时正常通过。
- **路径无法静态解析**：N-09 只对直接写在写调用路径实参中的形态判定；变量/函数返回值等不判形态在条款与登记中说明，不把静态判不出当作已拦截。对进入判据面但 AST 结构异常的 EOF/节点，按现有 oxlint 报告机制聚焦节点位置处理，不静默丢弃命中。
- **无主作废标注**：N-10 每条命中一行，列出文件与标注位置；行内与上方位置走同一消息语义；不改变条款退休或预览结果。
- **规则头/条款不一致**：由 `R-GOV-RULE-FILE` 作为交付门禁拦截，实现阶段在提交前修复，不新增豁免。

## Testing Strategy

- **N-07 负例**：三个独立 fixture 分别把 `role('secret')` 字段放入日志调用、错误 `detail`/`message` 初始化式、持久化写数据实参；每个 fixture 的 schema 与调用单独构成，确保只触发目标规则；同时验证无 secret 字段或同名非 secret 字段不产生该规则违规（由全量门禁与阶段验证覆盖）。
- **N-08 负例**：扩展 `r-host-default-schema.cases.mjs`，fixture 含 `ConfigSchema(defaultConfig)`；现有字段回退负例继续通过；`ConfigSchema({})` 的合法写法由仓库现役调用和 `check:host` 零违规验证；既有 `tests/**` 4 处非空对象调用作为解析实参不属规则范围，不报告。
- **N-09 负例**：扩展 `r-test-isolation.cases.mjs`，覆盖 `homedir()` 写入、`~` 路径、绝对路径字面量、`fs.writeFileSync('/etc/...')` 成员调用；`pnpm lint` 必须对 26 个 tmpdir 测试与 `homedir()` 期望值保持零违规。
- **N-10 负例**：`r-gov-retired-annotation.cases.mjs` 分别构造非条款二级标题行内、紧邻上方两个 fixture；每个 fixture 只放一个标注，验证文件/行输出；条款内部标注不在该规则范围。
- **N-16 负例**：`r-docs-comment-references.cases.mjs`、`r-docs-comment-references-style.cases.mjs` 各增加 `dsh-<包>/src/...` 注释 fixture；`r-pkg-entry-index-file.cases.mjs` 增加一行多声明符且仅第二声明符在白名单外的 fixture；验证命中消息指向目标分支。
- **验证命令**：阶段验收运行 `pnpm check:host`、`pnpm lint`、`pnpm check:gov`、`pnpm check:rule-cases`；交付前在改动全部完成后运行一次 `pnpm check:all`，不得因新规则无命中而跳过负例检查。
- **不在本 spec 的测试**：插件运行期行为、UI、宿主配置持久化、真实凭据出境探测均不新增测试；规则负例只验证静态判据。

## Security Considerations

- 凭据真源固定为 schema `role('secret')`；例如现有 `dsh-cost-panel` 的 `apiKey` 字段，不按环境变量、文档或普通字段名猜测。
- 新增检查是**静态检测**：只保证直接形态的违规可被门禁报出；不替代运行期脱敏、日志审查或授权控制。对不判的间接形态，开发者仍须遵守行为条款。
- 负例与规则文件不放置真实凭据值；fixture 使用假值，测试只验证 AST/文本判据。
- 新增规则不读取网络、不写文件、不持久化数据；仅 N-09 的负例载体沿用既有 `R-GOV-RULE-CASE-FILE` 的 fixture 写入与还原机制。

## Requirements Traceability

| 需求 | 概要 | 组件 | 接口 | 流程 |
| --- | --- | --- | --- | --- |
| 1.1 | 独立凭据安全条款 | StandardsAndRegistry | 条款 `R-HOST-CREDENTIAL-EGRESS` | `06-主机运行时.md` 条款 |
| 1.2 | 日志出口违规 | CredentialEgressRule | `check.run()` | AST 扫描日志调用实参 |
| 1.3 | 错误响应详情/消息违规 | CredentialEgressRule | `check.run()` | AST 扫描 `detail`/`message` 初始化式 |
| 1.4 | 明文持久化文件违规 | CredentialEgressRule | `check.run()` | AST 扫描写调用数据实参 |
| 1.5 | 凭据只按 `role('secret')` 识别 | CredentialEgressRule | `SecretFieldSet` | 读 schema 模型，不按名猜 |
| 1.6 | 不判范围登记 | StandardsAndRegistry | 条款/规则说明 | 条款与规则头列出不判形态 |
| 1.7 | 行为要求不因判据收窄而放宽 | StandardsAndRegistry | 条款 `R-HOST-CREDENTIAL-EGRESS` | 条款正文保留禁止行为 |
| 2.1 | 非空组合入口违规 | DefaultSchemaRule | `check.run()` | AST 扫描 `ConfigSchema` 调用 |
| 2.2 | 空对象组合入口合法 | DefaultSchemaRule | `check.run()` | 跳过 `{}` 首参 |
| 2.3 | 既有字段回退判据继续生效 | DefaultSchemaRule | `check.run()` | 保留 `collectFallbacks()` |
| 3.1 | 用户目录写盘违规 | TestIsolationRule | oxlint rule | 路径实参子树识别 `homedir()`/`~` |
| 3.2 | 临时目录外绝对路径字面量违规 | TestIsolationRule | oxlint rule | 路径实参子树识别绝对字面量 |
| 3.3 | 成员写调用违规 | TestIsolationRule | oxlint rule | 成员调用 + 路径实参扫描 |
| 3.4 | 合法 tmpdir/期望值调用不误报 | TestIsolationRule | oxlint rule | 只扫写调用路径实参 |
| 3.5 | 保留 tmpdir 行为要求并明确判据范围 | StandardsAndRegistry | 条款 `R-TEST-ISOLATION` | 标准条款改写 |
| 3.6 | 路径不判范围登记 | StandardsAndRegistry | 条款/规则头 | 列出变量/函数返回值不判 |
| 4.1 | 标题行内无主作废标注报错 | RetiredAnnotationRule | `check.run()` | 扫描非条款 h2 行内 |
| 4.2 | 紧邻上方无主作废标注报错 | RetiredAnnotationRule | `check.run()` | 扫描非条款 h2 上一行 |
| 4.3 | 条款内部作废语义不变 | StandardsAndRegistry / RetiredAnnotationRule | 条款 `R-GOV-RETIRED-ANNOTATION` | 不改条款块退休逻辑 |
| 4.4 | 无标注位置不误报 | RetiredAnnotationRule | `check.run()` | 仅匹配标注形态 |
| 5.1 | 跨包短名注释负例 | RuleCaseSuite | case array | 两个注释引用规则负例 fixture |
| 5.2 | 一行多声明符门面负例 | RuleCaseSuite | case array | package entry 负例 fixture |
| 5.3 | 负例命中目标规则分支 | RuleCaseSuite | case array | fixture 只制造目标违规并跑规则负例门禁 |
| 5.4 | 覆盖结论回填 | StandardsAndRegistry | 标准/核查登记 | 更新 `04-文档与注释.md` 与旧登记 |
| 6.1 | 条款/判据/负例对应 | RuleCaseSuite + 四个规则组件 | check/oxlint contracts | 每个判据有规则实现与负例 |
| 6.2 | 登记与计数同步 | StandardsAndRegistry | 文档登记 | `检查`/门禁登记与规则头同步 |
| 6.3 | 全量门禁通过且合法代码无未处理违规 | 四个规则组件 + RuleCaseSuite | `pnpm check:all` | 交付前一次全量验证 |
| 6.4 | 被新规则命中的既有代码同批修正 | 四个规则组件 | 规则报告 → 最小迁移 | 实现阶段按违规报告修正或调整边界 |

## Supporting References (Optional)

- 差距分析：`.kiro/specs/20261231-security-criteria-guards/research.md`（现状、资产映射与方案对比）。
- 原始只读调研：`tmp/entropy-reduction/research/{n07,n08-n09-n10,n16}.md`（仅作背景，不作为实现规格）。
