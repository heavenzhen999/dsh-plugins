# 差距分析：安全与判据恢复

- 规格：`20261231-security-criteria-guards`
- 分析日期：2026-12-31
- 输入：`.kiro/specs/20261231-security-criteria-guards/requirements.md`、`docs/standards/**`、`scripts/**`、现有规则登记；详细只读取证见 worktree 内 `tmp/entropy-reduction/research/{n07,n08-n09-n10,n16}.md`。

## 1. 分析摘要

- 本 spec 是棕地规则面改造，不新增产品界面、运行时接口或外部依赖。6 条需求覆盖 5 个既有规则缺口，交付物集中在条款、判据、规则负例与登记同步。
- 5 个缺口的形态不同：N-07 是条款与判据双空白；N-08、N-09 是已有条款/判据覆盖不全；N-10 是 AST 解析静默跳过且无报错类别；N-16 已有判据，只欠入库负例与登记回填。
- 仓库已有成熟的落点：`scripts/check/r-host/` 与 `scripts/oxlint-plugin-dsh/` 判规则、`scripts/rule-cases/` 存负例、`R-GOV-RULE-CASE-FILE` 校验负例文件、`docs/门禁规范.md` 登记归属。无需另起规则框架。
- 主要风险不是架构，而是**判据边界与误报**：N-07 的“直接静态判定”形态、N-09 与门禁“判不了按失败计”的衔接、N-10 新报错类别不能改变既有作废语义。N-16 的现役判据已确认覆盖，不应重造。
- 建议采用混合方式：N-07 新建独立判据；N-08/N-09 扩展现有判据；N-10 增加独立检查；N-16 只补负例与登记。下一阶段需要把“新规则落 oxlint 还是 check 脚本”“判不了的口径”“报错类别归属”写成设计决定。

## 2. 现状调查

### 2.1 规则面架构与约定

- 条款集中在 `docs/standards/*.md`，按 `R-<族>-*` 编号；`R-HOST-*` 在 `06-主机运行时.md`，`R-TEST-*` 在 `05-测试与能力降级.md`，`R-DOCS-*` 在 `04-文档与注释.md`，`R-PKG-*` 在 `02-包与发布.md`。
- 规则负载分为四类落点：
  - `pnpm check:host` → `scripts/check/r-host/`：按 TypeScript AST 判（现有 `r-host-default-schema.mjs`、`r-host-config-file.mjs` 等）。
  - `pnpm lint` → `scripts/oxlint-plugin-dsh/`：本地 oxlint 规则（现有 `r-test-isolation.mjs` 等），规则消息带 `dsh(规则)`。
  - `pnpm check:docs` / `pnpm check:gov` / `pnpm check:pkg` → `scripts/check/r-*`：解析标准文本或包入口。
  - `scripts/rule-cases/*.cases.mjs`：入库负例；`R-GOV-RULE-CASE-FILE` 校验规则必须有同名负例文件与负例覆盖，载体只校验“非零退出且输出含规则 ID”。
- 规则改动属于规则面：条款、判据、登记、自测与必要迁移同批完成并保持 `pnpm check:all`；新增条款不能复用退役编号/旧名。
- 已存在机械真源：`role('secret')` 在 `scripts/base/ast/config-schema.mjs` 产出 `model.secret`，全仓目前仅 1 处（`dsh-cost-panel/src/host/behaviors/config.ts`）。
- 现有凭据测试模式可直接借鉴：响应体不含密钥、落盘文本/权限断言、logger 逐行不含环境取值、工具输出键红名单。
- `.kiro/steering/` 当前只有 `roadmap.md`，缺少 `product.md`/`tech.md`/`structure.md`；本分析以仓库 `docs/standards`、`docs/门禁规范.md` 和代码实况为准，不据此推断产品约束。

### 2.2 需求—资产映射与差距

| 需求 | 现有资产 | 差距标签 | 事实依据 |
| --- | --- | --- | --- |
| 需求 1（N-07 凭据安全条款与出口判据） | `R-CONFIG-CREDENTIAL-MASK` 仅判界面遮蔽（`08-配置页.md:129` 明确排除日志/错误响应/明文落盘）；`role('secret')` 可识别凭据；`writeJson` 不脱敏；有日志/落盘/响应的既有测试模式 | **Missing** | 无现行条款、无同名规则、无负例；旧规则原文不可恢复；无已证实泄露实例，只有潜在出口（上游错误文案、明文旧配置、rawConfig/env 表单） |
| 需求 2（N-08 禁止非空 `defaultConfig` 传给 `ConfigSchema`） | `R-HOST-DEFAULT-SCHEMA` 条款及 `scripts/check/r-host/r-host-default-schema.mjs` 只判字段回退与解构默认；`ConfigSchema({})` 现行合法；仓内 `ConfigSchema(defaultConfig)` 实例 0 | **Missing（判据/条款）+ Constraint（旧台账冲突）** | 旧台账一处称已闭合（`20261026`），但 `checkDefaultConfigMisuse()` 已不存在；`docs/规范维护.md:469` 记录分支被移除。须在设计中按现行条款意图对齐，不能再依旧台账“已闭合” |
| 需求 3（N-09 测试文件系统隔离直接形态） | 条款 `05-测试与能力降级.md:90` 已有 tmpdir 要求；`r-test-isolation.mjs` 只判同行 `homedir()`/`~` 与裸写调用，未识别 `fs.*` 成员调用与绝对路径字面量；负例只有 fetch 一项；仓内 26 个测试用 mkdtemp(tmpdir())，无绝对路径写盘命中 | **Partial + Missing** | 条款宽、判据窄；`homedir()` 在仓内只做期望值比对；无 tmpdir/绝对路径负例 |
| 需求 4（N-10 非条款二级标题上的无主作废标注） | `standards.mjs` 的 `clauseBlocks()` 对非条款 h2 直接跳过；无 orphan/form 报错类别；`docs/standards/**` 当前无「作废」标注；唯一现存非条款 h2 在 `05-测试与能力降级.md:161` | **Missing** | 标注在标题行内或紧邻标题上方都无输出；现役无消费者错误类别；不可据旧台账假设已有 `form`/`orphan` |
| 需求 5（N-16 两项既有判据的负例与回填） | 注释引用短名由 `comment-references.mjs` 覆盖；门面一行多声明符由 `module-shape.mjs` + `r-pkg-entry-index-file.mjs` 逐声明符覆盖 | **Coverage 存在、Guard Missing** | 两条判据都有实现，无目标形态的入库负例；旧登记仍写“未核实/仍在”；载体只校验非零退出 + 规则 ID，负例必须让目标支成为唯一可报项 |
| 需求 6（规则面交付与门禁闭环） | `R-GOV-RULE-CASE-FILE`、`docs/门禁规范.md`、`pnpm check:all`、各 `check:*` 入口 | **Constraint** | 新增规则必须同步归属表、判定方式、负例文件；不满足会触发 R-GOV 门禁；规则面不能夹带功能代码 |

### 2.3 关键约束与风险

- **规则载体命名与登记**：一规则一文件；新增条款同时要落到 `docs/standards`、`docs/门禁规范.md`、对应 `scripts/rule-cases/`，并在对应门禁入口注册。
- **N-07 的识别真源固定为 `role('secret')`**：不能按 `apiKey`/`token` 等名字猜；需由设计明确要覆盖的出口形态与无法静态判定的边界，并写入规则说明/登记。
- **N-09 与门禁总则的张力**：`docs/门禁规范.md:76` 要求“判不了按失败计，不得静默放行”，而需求 3.6 允许把无法静态判定的路径列为明确不判范围。设计需要把“规则声明的可判形态”与“运行时遇到不可解析写调用”的失败处理分开，不能静默放过已进入判定面的调用，也不能把整个数据流未跟踪说成已覆盖。
- **N-10 的语义不能改**：现有 `retiredAnnotations()` 对紧邻非条款标题上方的标注采取“不退休上一条款”的保守语义；需求 4 只要求报无主错误，不要求跨小节退休。新增报错不能影响条款内作废语义与预览服务的 `retired` 消费。
- **N-16 误报风险**：负例通过条件只看“非零退出 + 输出含规则 ID”，如果 fixture 里同时含其他违规，目标支未被验证。设计需确保负例文件的 fixture 目标唯一。
- **负例载体的写盘副作用**：`R-GOV-RULE-CASE-FILE` 会把 fixture 写入仓库再还原；设计/实现验证时须考虑工作区干净度和异常路径还原。

## 3. 实施方式选项

### 方案 A：扩展现有组件

- **做法**：扩展现有 `r-host-default-schema.mjs`、`r-test-isolation.mjs`、`standards.mjs`/`r-gov` 与负例集；N-07 新增规则也挂到既有 `r-host` 或 oxlint 体系；不新增基础框架。
- **改动面**：`docs/standards/{02,04,05,06,08}-*.md`、`scripts/check/r-host/*` 或 `scripts/oxlint-plugin-dsh/*`、`scripts/base/ast/standards.mjs`、`scripts/check/r-gov/*`、`scripts/rule-cases/*`、`docs/门禁规范.md`、`docs/规范维护.md`（如规则登记需要）。
- **优点**：沿用现有模式与治理门禁；新增基础设施最少；实现与测试路径成熟。
- **缺点**：`standards.mjs` 已被多处消费，改解析数据结构可能带来回归；`r-test-isolation` 若直接改成数据流会扩大误报；N-07 塞进过大的通用脚本会降低独立可维护性。
- **兼容性**：不破坏现有公开入口；需保持 26 个 tmpdir 测试零违规、既有 field-level 默认判据继续运行。

### 方案 B：新建组件

- **做法**：为 N-07、N-10 或规则负例分别新建独立检查脚本与独立注册入口，不复用既有 `standards.mjs` 解析或 oxlint 插件链。
- **改动面**：新增多个 `scripts/check/r-*` / `scripts/oxlint-plugin-dsh/*` 文件、新入口、新负例与登记；可能新增包内测试。
- **优点**：关注点最清晰，N-07 凭据检测可独立迭代与关闭；N-10 报错逻辑不碰现有解析器。
- **缺点**：新增规则载体需重复登记与接入；N-08/N-09 重写已有规则会重复造轮子；新增文件数量增加治理成本，不符合最小实现偏好。
- **兼容性**：新入口不影响旧入口，但必须保证 `check:all` 与 R-GOV 负例门禁能看到它们。

### 方案 C：混合方式（推荐在设计中评估）

- **组合策略**：
  - **N-07 新建独立规则**：以新条款/新规则文件独立存在，复用 `role('secret')`、AST 扫描基础设施与既有测试模式，不改 `R-CONFIG-CREDENTIAL-MASK` 的界面判定面；只把 `08-配置页.md:129` 的排除表述与索引同步为指向新条款。
  - **N-08 扩展现有 `r-host-default-schema.mjs` 与条款**：保留字段回退判据，补 `ConfigSchema(defaultConfig)` 组合入口支与负例；把旧台账冲突写入核查说明。
  - **N-09 扩展现有 `r-test-isolation.mjs` 与条款**：补直接形态的用户目录/绝对路径/成员调用识别；把不判范围写法写进条款与登记；补齐 homeDir/tmpdir/absolute 负例。
  - **N-10 在治理检查层新增独立 `orphan` 报错**：复用现有标准解析输出，不改变 `clauseBlocks()` 的退休语义，也不新建整套解析器；具体是新增 `r-gov` 检查还是扩展现有检查，留待设计定。
  - **N-16 只补负例与登记回填**：在既有注释引用与 package 入口负例集中加目标 fixture；不新增判据分支。
- **分阶段**：先定规则编号/载体/登记表（设计）；再按“N-16 负例 + 登记回填（最小）→ N-08/N-09 判据扩展 → N-10 报错 → N-07 新规则”实施；每步可单独验证、同批保持门禁。
- **取舍**：兼顾复用与隔离；比纯扩展多一个 N-07 独立规则，比全新建少重复框架；代价是设计阶段需要明确规则 IDs、载体与错误类别映射。

## 4. 工作量与风险

- **工作量：M（3–7 天）**——5 个既有规则/条款缺口，跨 4 份标准、至少 4 个判据落点、5 组负例与多份登记；无新外部依赖，但有 AST/资源扫描与负例载体集成。
- **风险：中**——
  - 误报/漏报边界（N-07 直接出口形态、N-09 路径来源）若不先定口径，规则可能在存量代码上不稳定；
  - N-10 新增报错类别与既有解析/预览消费者存在隐式耦合；
  - 规则编号、归属表与负例门禁的联动容易漏项，`R-GOV-RULE-CASE-FILE` 会强制暴露缺失；
  - 旧台账对 N-08/N-16 的“已闭合/已覆盖”叙述与现役代码有冲突，必须以现役代码和本次需求为准。

## 5. 面向设计阶段的建议与待调研项

- **偏好的实施边界**：采用方案 C；每条需求只改对应规则面，不把 N-01 之外的插件代码或 UI 纳入本 spec。
- **设计阶段必须落定的决定**：
  1. N-07 的规则载体（oxlint 还是 `scripts/check/r-host`）、规则编号、允许判定的出口形态与明确不判清单；如何避免把 `rawConfig/env` 或同名字段误当凭据。
  2. N-09 “判不了按失败计”与“不判范围”的边界；成员写调用要覆盖哪些方法名；绝对路径字面量与 `tmpdir` 派生路径的 AST 判定规则。
  3. N-10 新报错类别归属（`r-gov` 的哪条判据/新判据）、报错位置（标题行/相邻行归属）、对现有 preview 消费 `retired` 是否零影响。
  4. N-16 负例要覆盖哪一个/哪些规则面（`R-DOCS-COMMENT-REFERENCES` 与 STYLE 是否都需加），以及更正哪几处旧登记。
  5. 规则编号与 `docs/门禁规范.md`、`docs/规范维护.md`、`docs/standards/README.md` 的同步清单；负例文件命名与载体唯一目标支的写法。
- **Research Needed（带入设计，不要在本阶段猜）**：
  - N-07 的旧规则名称是否仅作历史参考、新规则编号具体取什么；
  - N-09 现有 26 个 tmpdir 测试在新判据下的具体读数（本阶段未跑改后判据）；
  - N-10 解析输出中是否已保留“非条款标题上方紧邻行”信息，若无需要在哪里补一行上下文而不改变既有块语义；
  - 规则负例载体执行时对工作区的写盘/还原边界与并行安全。

---

## 6. 设计发现与综合

- **Discovery 类型**：轻量发现（`design-discovery-light`）。本 spec 是既有规则与门禁的扩展，无新外部依赖、无运行时接口；读取 `.kiro/settings/rules/design-principles.md`、`design-discovery-light.md`、`design-synthesis.md` 与 `design-review-gate.md` 后，按边界、职责与既有模式完成设计。
- **采用的既有机制**：复用 `scripts/base/ast/config-schema.mjs` 的 `role('secret')` 模型、`scripts/base/scans/module-shape.mjs` 的 AST 扫描约定、`scripts/check/r-host/` 的 check 模块契约、oxlint 本地规则接口、`scripts/rule-cases/` 与 `R-GOV-RULE-CASE-FILE` 负例门禁。未引入新库或新框架。

### Design Decisions

1. **N-07 新建 `scripts/check/r-host/r-host-credential-egress.mjs`，不放进 oxlint 单文件规则**：凭据字段真源在包的 `config.ts` schema，检查需要跨文件读取 schema 模型再扫描该包源文件；oxlint 规则只适合单文件语法面。新规则按 `scripts/check/r-host/` 的 `run()` 契约扫描包，复用 `analyzeConfigSchema()` 的 `model.secret`，并以独立条款 `R-HOST-CREDENTIAL-EGRESS` 落在 `06-主机运行时.md`。旧规则编号 `R-HOST-CREDENTIALS-SAFE` 不复用。
2. **N-07 只判直接形态**：判据扫描日志调用实参、`detail`/`message` 属性初始化式与持久化写调用数据实参中的直接凭据引用（`secretFields` 的成员访问/字符串下标）；不追踪中间变量、解构重命名与 `JSON.stringify` 组合的数据流，这些在标准与规则说明中列为不判范围。识别只依赖 `role('secret')`，不按字段名猜测。
3. **N-08 扩展现有 `r-host-default-schema.mjs`**：在现有 `collectFallbacks()` 与包循环旁新增组合入口扫描函数，识别 `ConfigSchema(defaultConfig)` 并复用同一 schema 模型/包遍历；不改现有字段回退判定。带字段的对象字面量是正常配置解析实参（tests 有 4 处非空对象调用），不按本规则报告，也不扫描 tests。条款 `R-HOST-DEFAULT-SCHEMA` 只追加组合入口约束，保持空对象 `ConfigSchema({})` 合法。
4. **N-09 扩展现有 `r-test-isolation.mjs`**：沿用 oxlint 单文件规则，增加 `fs.*` 成员写调用识别与写路径实参的子树扫描；把用户目录、`~`、明显非临时目录的绝对路径字面量作为直接违规，合法的 `tmpdir()`/`mkdtemp(tmpdir())` 与仅作期望值比较的 `homedir()` 不受影响。标准保留 `os.tmpdir()` 行为要求，但明确自动判据只负责直接形态，变量传递与函数返回值等不判范围登记在条款中。
5. **N-10 新建独立 `R-GOV-RETIRED-ANNOTATION` 检查**：只读取 `docs/standards/*.md` 的二级标题与紧邻上一行，发现非条款二级标题行内或其紧邻上方的作废标注即报无主错误；不改 `clauseBlocks()` 的块归属与退休语义，不改 preview 对 `retired` 的消费。新检查按 `scripts/check/r-gov/` 的 check 契约注册并配 `scripts/rule-cases/` 负例。
6. **N-16 不新增业务判据**：在两份注释引用负例与 package 入口负例中补目标形态用例，在 `docs/standards/04-文档与注释.md` 补齐跨包短名细则并更新旧核查登记；现有判据实现不改。
7. **规则编号与登记**：新增规则使用新编号 `R-HOST-CREDENTIAL-EGRESS`、`R-GOV-RETIRED-ANNOTATION`，旧编号不复用；同步 `docs/门禁规范.md` 的 R-HOST 行特殊判定说明、`docs/规范维护.md` §2.6 的作废位置说明与各条款/规则头 JSDoc。N-16 涉及的旧登记 `docs/todo/20261206-S1范围重算.md` 的 A15①/A17 更新为已核实覆盖；不改写 `docs/todo/20261231-todo项状态汇总.md` 的盘点快照，除非实施验收需要单独登记新结论。

### 简化与取舍

- 不引入通用数据流引擎，也不把 N-07 做成跨包配置解析服务；直接复用现有 AST 工具，限制在“包内 schema 真源 + 三类直接出口”的可验证范围。
- 不修改 `standards.mjs` 的既有块解析结果来传递文本位置给 N-10；独立治理检查从标准原文提取标题与相邻标注，降低对解析器与预览消费者的耦合。
- N-08、N-09、N-16 都使用现有规则文件与负例文件路径，不新增包、不新增测试框架；新增的 N-07/N-10 规则文件是必要的独立判定单元，且都走现有门禁入口。

### 残余风险与缓解

- **凭据直接形态之外的漏报**：中间变量/解构/字符串拼装不判；以标准与规则说明明示不判范围，要求作者不要以“门禁通过”替代人工安全评审。
- **误报存量合法测试**：N-09 需保持 26 个 `mkdtemp(tmpdir())` 测试与仅作期望值比较的 `homedir()` 调用零违规；全量 `check:all` 作为回归门。
- **规则治理契约**：新规则文件必须满足 `R-GOV-RULE-FILE` 的 header/`run()`/`addViolation` 位置与条款细则一致性约束；由 `pnpm check:gov` 与 `pnpm check:rule-cases` 验证，不靠手工登记绕过。
- **负例唯一命中**：`R-GOV-RULE-CASE-FILE` 只校验失败输出含规则 ID，不校验命中分支；每个 N-07/N-08/N-09/N-10/N-16 负例的 fixture 需只制造目标形态，避免其他违规掩盖目标支。
