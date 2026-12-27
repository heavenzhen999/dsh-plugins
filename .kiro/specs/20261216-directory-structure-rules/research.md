# 20261216-directory-structure-rules 差距分析

> 方法：按 `.kiro/settings/rules/gap-analysis.md` 执行；语言 zh；日期 2026-12-16。分析对象：本 spec 的 7 条需求（40 条验收标准）与现行条款、门禁、仓库实物。
> 上下文限制：`.kiro/steering/` 仅有 `roadmap.md`，没有 `product.md`、`tech.md`、`structure.md`；以下以 `AGENTS.md`、`docs/standards/**`、`docs/门禁规范.md`、`docs/规范维护.md`、`scripts/**` 与 2026-12-16 盘点实测为依据。

## 1. 现状调查

### 1.1 现有规则与判定资产

| 领域 | 现行条款 / 文档 | 现行判定 |
| --- | --- | --- |
| 命名、布局、深度、barrel | `1-common-命名与目录.md` 的 `NAME-1`～`NAME-7` | `check-repo` 的 `barrel` / `halves` / `faces` / `oxlintrc` 段、`oxlint` 的 `dsh(max-path-depth)` 等本地规则、`scripts/lib/src-scan.mjs` 的 `FACE_DIRS` / `DELIVERY_FACE_DIRS` / `NODE_FACE_DIRS` / `SHARED_LIB_DIRS` / `CLIENT_TABLE_DIRS` |
| 包骨架与包根 | `1-common-工程基线.md` 的 `RT-2` / `RT-10` / `RT-11` / `RT-12` / `RT-13` / `RT-14`；`2-common-插件包骨架.md` 的 `PKG-1`～`PKG-8` | `check-repo` 的 `packages` / `package-json` / `root` / `scripts` / `halves` / `faces` / `shared` / `artifacts` 段 |
| tests 与替身 | `1-common-测试形态.md` 的 `TEST-1`～`TEST-8` | `check-repo` 的 `tests` 段；替身表在 `scripts/lib/vitest.base.ts` |
| 文档、脚注与 `.kiro` | `1-common-注释与文档.md` 的 `DOC-1`～`DOC-9`；`docs/规范维护.md`、`docs/门禁规范.md`、`AGENTS.md` 的流程约定 | `check-repo` 的 `docs` / `todo` / `limits` / `coordinates` / `spec` 段；`check-standards.mjs` 的六组元断言；`oxlint` 本地规则 |
| 配置、路由、类型、槽位与样式 | `1-host-配置与设置.md`（`CFG-1` 等）、`1-host-路由与端面.md`（`ROUTE-2` 等）、`1-common-类型与依赖.md`（`TYPE-6` 等）、`1-client-*`、`2-common-跨包共享与复制.md` | `check-repo` 的 `config` / `imports` / `routes` / `locales` / `slots` / `styles` / `shared` 段与 `oxlint` 本地规则 |

- `check-repo.mjs` 当前 25 段（`packages`、`package-json`、`config`、`root`、`scripts`、`barrel`、`halves`、`faces`、`styles`、`imports`、`shared`、`deps`、`locales`、`slots`、`docs`、`todo`、`limits`、`tests`、`routes`、`views`、`degrade`、`coordinates`、`artifacts`、`oxlintrc`、`spec`），`scripts/lib/gates.mjs` 登记 9 步 `check:all`（`lint`、`fmt:check`、`check:repo`、`check:standards`、`check:gate`、`check:git`、`typecheck`、`test`、`build`）。本 spec 不新增门禁步骤。
- `check-standards.mjs` 校验 `docs/standards/README.md` 的 §1 登记/区间、条款结构、判定方式首句（`人工判定。` / `机械判定。`）、`docs/门禁规范.md` 的承载归属与 oxlint 规则消息的条款编号；修改条款编号、新增条款或改判定方式时必须同步这些登记。
- 没有独立的 `check-repo` 进程内单测框架；现存负例验证靠临时注入违规文件/文本 → 跑段 → 恢复 → 复跑，证据回填条款或交付材料。
- 目录规则当前分布：`NAME-6` 允许插件包 `src/` 六个一级目录（五个面 + `shared/`），`PKG-3` 固定 `client/` 十二项二级目录，`NAME-5` 允许包入口、面根与 client 二级目录根的 barrel；`TEST-1` / `TEST-7` 判 tests 镜像；`RT-11` 判仓库根；`RT-13` 规则文本写仓库脚本 `.mjs`，实现额外放行 `scripts/lib/` 中被包构建/测试配置导入的 `.ts` 工厂。
- 2026-12-16 盘点实测：`node scripts/check-repo.mjs` 在规则改动前为 25 段 / 9 包通过。本工作区另因 discovery 新增了迁移 spec 的 `brief.md`（尚未 init，无 `spec.json`），此后跑 `spec` 段会报该项缺件，这不是本 spec 的规则差距。

### 1.2 与新增要求直接相关的实物状态

- 包：9 个包（8 个插件 + 1 个源码直出共享库）。插件包 `src/` 目前是 `client/`、`shared/` 与 `behaviors/` / `tools/` / `commands/` / `routes/` 同级；共享库已是 `src/host/` + `src/client/`。`src/behaviors/` 下存在 `balance/`、`usage/`、`core/` 二级目录，多个包的面下有 `shared/` 辅助目录；`src/client/<类别>/` 已平铺。
- 包根：插件包除 7 个必备文件外，均有 `locale/zh.json` + `locale/en.json`；`dsh-figma-mcp` 另有 `SKILL.md` 与 `scripts/verify-skill-bundle.mjs` + `.d.mts`；`dsh-session-notification` 另有 `assets/`；7 个包存在包级 `.gitignore`（`dsh-open-design-mcp`、`dsh-plugin-shared` 无）；共享库无 `lib/`。
- tests：`tests/` 顶层随 `src/` 一级目录镜像并有 `stubs/`；`tests/stubs/` 实际同时有宿主替身（`ui-primitives.ts` 等）、fake（`fake-indexeddb.ts`、`model-catalog.ts`）、装配助手（`session-notification-assembly.ts`）与替身自检 spec（`segmented-control.spec.tsx`）；非 spec 辅助文件另有与 spec 同目录的形态。
- docs/scripts/.kiro：`docs/` 根有 2 篇维护层文档 + `standards/`、`limits/`、`todo/`、`projects/`、`plans/`；`scripts/` 根平铺 9 个 `.mjs` 入口 + `lib/` + `oxlint-plugin-dsh/`；`.kiro/` 根只有 `settings/`、`specs/`、`steering/`。

## 2. 需求-资产映射与差距标记

| 需求 | 既有资产 | 差距标签 | 说明与证据 |
| --- | --- | --- | --- |
| 需求 1：`src/host/` 容器、四面、`client/` / `shared/` 布局 | `NAME-3` / `NAME-5` / `NAME-6`、`PKG-1` / `PKG-3` / `PKG-7` / `PKG-8`、`TYPE-6`；`src-scan.mjs`、`check-repo` 的 `barrel` / `halves` / `faces` / `imports` | **Missing** | `allowedTopDirs()` 仍按插件包六个一级目录；`halfOf()` / `resolveImporterTarget()` / `isAllowedBarrel()` / `checkFaceBarrelCrossRefs()` / `checkActionFaceFiles()` / `checkClientOnlyForm()` / `checkNodeSideForm()` 都以旧 `src/<面>` 为路径前提，必须按 `src/host/<面>` 重写或适配。`host/` 根禁文件、四层内禁子目录、`shared/` 平铺与无 `index.ts` 目前无判据。 |
| 需求 1：共享库例外、`src/` 根文件、深度 6 | `SRC_ROOT_FILES`、`SHARED_LIB_DIRS`、`NAME-3`、oxlint `dsh(max-path-depth)` | **Constraint** | 深度上限 6 的现有规则已覆盖扫描面；新增 `host/` 多占一段，因此存量 Node 面下二级目录（`balance/usage/core`、`shared/`）必须先拍平才能合规（由迁移 spec 执行）。共享库的 `src/host/ + src/client/` 已存在，只需保持并让其继续豁免插件四面子目录规则。 |
| 需求 2：包目录名与包根允许集 | `PKG-2`、`checkPackages()`（4/7 个必备文件与共享库例外） | **Missing** | 目前没有包目录名与 `package.json.name` 去 `@heavenzhen999/` 的等集检查；也没有包根完整允许集（`.gitignore` 禁止、`assets/`/`SKILL.md`/包内 `scripts/` 可选、`lib/`/`node_modules/` 生成忽略、白名单外条目禁止）。 |
| 需求 2：locale 必备与 `files` / `exports` 联动、`files` 完整性 | `RT-2`、`RT-10`、`checkPackageJson()`（已有 `./locale/*.json` 条件判据与 files 允许集） | **Missing** | 现有 `checkPackageJson()` 只在包内存在 `locale/` 时要求导出，不要求插件包必备 `locale/zh.json` / `en.json`，也不检查 `assets/` / `SKILL.md` 存在时是否进 `files`；需收紧并同步条款。 |
| 需求 2：包根禁止 `.gitignore`、包内 `scripts/` 形态 | 无专门条款/判据；`checkScripts()` 只判 `scripts/` 与包 `scripts` 字段对仓库级命令的引用 | **Missing** | 7 个现存包级 `.gitignore` 会在新判据下落红，迁移 spec 删除；包内 `scripts/` 的目录位置、扩展名（`.mjs` / 同名 `.d.mts`）与不进 `files` 目前无判据。 |
| 需求 3：tests 镜像到 `host/` 且平铺、stubs 定义与替身表 | `TEST-1` / `TEST-3` / `TEST-7` / `TEST-8`、`checkTests()`、`specFaces()`、`checkTestAttribution()`、`checkStubNames()`、`checkPackageStubs()`、`checkStubCrossImport()`、`vitest.base.ts` 替身表 | **Missing / Constraint** | `checkTestAttribution()` 已有深层镜像逻辑，但按旧 `src/<面>` 计算 `specFaces()`，需改为识别 `src/host/<面>`；`TEST-1` 条款写「面与二级目录」而入口检查只认 `actualTopDirs()`，新布局的 `tests/host/...` 不通过。`TEST-3` 条款仍写 `dsh-<被替身包名>.ts`，实现同时接受前缀与包名尾段并使用替身表；需把 broaden 的 stubs 定义写进条款，并决定 `checkStubNames()` 的名称派生规则是否保留为唯一表口径。非 spec 辅助文件与跨包 stubs import 已有实现基础（前者目前仅由无判据放行，后者已有判据）。 |
| 需求 4：仓库根、`docs/`、`docs/projects` / `docs/plans`、`scripts/` 子目录、`.kiro/` 根与 spec 日期 | `RT-11`、`RT-13`、`DOC-8`、`checkRoot()`、`checkScripts()`、`checkDocs()`、`checkSpec()`、`check-standards` 元断言、`规范维护.md` | **Missing / Constraint / Unknown** | 仓库根 `root` 段已有；`docs/` 根白名单、`docs/projects` 一主题一文件、`.kiro/` 根白名单、`scripts/` 子目录白名单（现只查文件命名/后缀）都没有判据；`docs/plans` 冻结目前只有维护层人工约定；`checkSpec()` 只判 `feature_name` 与目录同名，不判 `<YYYYMMDD>` 前缀。`RT-13` 正文 `.mjs` 与实现的 `.ts` 工厂例外不一致。**Unknown**：这些目录规则的新增条款/元断言归属与 `docs/门禁规范.md` 承载行如何登记，需要 design 定。 |
| 需求 5：条款与示例路径同步、单一来源 | 全部 `docs/standards/**`、`docs/规范维护.md`、`docs/门禁规范.md`；`@module` 规则（`DOC-3`）、`CFG-1`、`ROUTE-2`、`PKG-1/3/7`、`TEST-1/3/7` 等 | **Missing** | 实测 18 份 `docs/standards` 下的文件与 `docs/规范维护.md`、`docs/门禁规范.md` 中多数均引用 `src/client`、`src/shared` 或旧面目录/五面表述；需逐个核对旧 Node 面路径、示例和 `@module` 示例；`check-standards` S1/S3/S5 会校验改动后的条款区间、判定方式首句与承载行。不能改历史 `docs/plans/**` 与既收口 spec 的正文。 |
| 需求 6：规则与判据/负例/索引/门禁文档同步 | 上述各段与 `check-standards`；`docs/standards/README.md` 索引；`docs/门禁规范.md` 归属表；`docs/规范维护.md` | **Missing / Constraint / Unknown** | 新目录规则多数无判据，`README.md` 无「按目录查」入口；改动条款会影响区间与承载行。**Constraint**：无门禁单测框架，负例只能走临时注入；`check-standards` 对新增条款的编号/判定方式/归属表有形式要求。**Unknown**：新增/改写的条款 ID、判定方式首句（机械/人工）与门禁承载段的具体分配由 design 定。 |
| 需求 7：只改规则面、存量红由迁移 spec 收口 | `AGENTS.md`、`docs/规范维护.md` §6.4、本 spec `brief.md`、下游 `20261216-directory-structure-migration` | **Constraint** | `packages/**`、`docs/limits/**`、版本、UI、`docs/plans/**` 与既有 spec 不改；规则判据先行命中旧路径属预期中间态。无新增缺口；执行时须按规则/代码分开提交，必要时 `--no-verify` 并在提交说明写明承接。 |

## 3. 实施方式选项

### 方案 A：扩展现有条款与既有 `check-repo` 段

- **扩展面**：
  - 条款：就地改 `1-common-命名与目录.md`、`2-common-插件包骨架.md`、`1-common-测试形态.md`、`1-common-工程基线.md`、`1-common-类型与依赖.md`、`1-common-注释与文档.md`、`1-host-配置与设置.md`、`1-host-路由与端面.md` 等命中条款，不新增并行目录规范。
  - 判据：在 `scripts/lib/src-scan.mjs` 与 `check-repo.mjs` 既有段内适配 `host/` 路径模型；包根、docs、scripts、`.kiro` 白名单落到最近的既有段（`packages` / `package-json` / `docs` / `scripts` / `root` / `spec` / `tests`）；同步 `docs/standards/README.md`、`docs/门禁规范.md`、`docs/规范维护.md`。
- **兼容性**：不新增 `check:all` 步骤，不新增并行标准文档；`src-scan` 导出被多处共用，接口变化需同步全部调用方；`check-standards` 的条款区间、判定方式首句与承载行随条款改动同步。
- **取舍**：
  - 优点：新增文件最少；沿用既有段归属与负例验证方式；与「规则面单独立项、条款与判据同批」一致。
  - 缺点：`check-repo.mjs` 体量继续增长；不同白名单可能分散在同文件多段；回归面大，需逐项注入负例确认旧段不误判。
- **适用性**：需求 1–6 都能落在既有主题/段内，最贴合当前仓库结构。

### 方案 B：新建独立布局段/组件

- 新建 `layout` 段（注册到 `SEGMENTS`）或独立 helper 模块承载 `src/host` 布局、包根、docs/scripts/`.kiro` 白名单；条款仍在既有主题改写。
- **取舍**：
  - 优点：新目录约束集中一处、边界清晰、单段运行回归成本低；既有段可只做路径模型所需的最小适配。
  - 缺点：需在 `SEGMENTS` 与 `docs/门禁规范.md` 新登记承载行；`faces` / `halves` / `tests` 与 `src-scan` 已有的路径归属逻辑仍须改，同一规则会出现两个持有者；增加新段/helper 文件。
- **边界**：若同时新建 `docs/standards` 文件或新的 `check:all` 步骤，则与需求 5.5（无并行规范）及 brief「不改门禁框架」冲突，不可取；仅新建内部段可作备选。

### 方案 C：混合——既有段 + 共享白名单/路径助手

- 路径模型改造放 `src-scan.mjs`；确有复用的允许集（如包根条目与 `files` 键、docs/scripts/`.kiro` 一级白名单）提升为共享只读常量或小助手，由 `packages` / `package-json` / `docs` / `root` / `spec` 等既有段消费；不新建门禁步骤或文档。
- **取舍**：
  - 优点：同一白名单只写一次，避免 `packages` 与 `package-json` 或 `root` 与 `docs` 两段漂移；便于负例覆盖。
  - 缺点：多一层抽象与维护面；若某白名单只用一段则得不偿失，需先证明复用。
- **适用性**：在方案 A 的基础上按需采用；不预先建通用抽象。

**比较摘要**：推荐方案 A；若设计发现同一白名单确由两段以上共用，采用方案 C 中最小范围的共享常量；不建议方案 B 的独立段迁移。

## 4. 复杂度与风险

- **工作量：M（3–7 天）**。理由：7 条需求、40 条验收标准覆盖多份标准/维护文档的条款、示例与交叉引用，外加 `src-scan` / `check-repo` 多条既有段和 `check-standards` / 索引 / 承载表同步、逐条负例注入；不涉及包内业务实现或外部集成，但改动面广。
- **风险：中**。理由：（1）`src-scan` 与 `barrel` / `halves` / `faces` / `imports` / `tests` 共享路径解析，一处改动影响多段，易误报或静默漏判；（2）规则落地后，现存 7 个包级 `.gitignore`、旧 Node 面路径、面内二级目录与测试镜像会持续触发红项，须等迁移 spec 处理，不能为绿而弱化判据；（3）无门禁进程内单测框架，负例靠临时注入后恢复，遗漏恢复会污染工作区；（4）`check-standards` 对条款区间、判定方式首句、归属表校验严格。无外部依赖、无性能/安全新面，非高或 XL。

## 5. 面向设计阶段的建议

### 建议方向

- 采用**方案 A**；设计先定 `src/host/` 路径模型（共享 `src-scan` 解析、Node/client/shared 归属与 barrel 放行），再按段补包根、docs/scripts/.kiro、tests 白名单。
- 设计先产出三张清单：受影响条款清单（文件 + 条款 ID + 改法）、判据承载清单（段/helper/消息/条款编号）、负例注入清单（每条机械判据至少一正一负）；清单放设计产物或任务，不新建并行索引文件。
- 保持现有 `docs/standards` 主题结构，不改既有条款族前缀；新约束优先并入已有条款（`NAME-*` / `PKG-*` / `TEST-*` / `RT-*` / `DOC-*`），若必须新增编号，同批登记 README 区间、`docs/门禁规范.md` 承载行与 `check-standards`。
- 判定方式按需求 6.2 分层：机械判据落恰好的一段；不可可靠机械判定的条目（`docs/plans` 冻结、`assets`/`SKILL.md` 的语义适用、部分人工语义）在条款判定方式写 `人工判定。` 并保留步骤，不伪装门禁覆盖。
- 不新增门禁步骤或并行标准文档；包内 `scripts/` 的 `.ts` 工厂例外只改条款并按现状补判；包迁移、路径引用清理、`.gitignore` 删除与测试搬迁明确留给下游 spec。

### 待设计阶段确认（Research Needed）

1. **条款落点与编号**：新包根/白名单/`.kiro` 日期等约束是并入现有条款（如 `PKG-2`、`RT-10`/`RT-11`/`RT-13`、`TEST-1`/`TEST-3`）还是新增条款编号；对应的 `docs/standards/README.md` 区间、判定方式首句与 `docs/门禁规范.md` 承载行如何同步。
2. **机械/人工归属**：`docs/` 根与 `.kiro/` 根白名单、`docs/projects` 一主题一文件、包内脚本「构建/校验用途」、`assets` / `SKILL.md` 适用条件、`tests` 非 spec 辅助文件放置，哪些由哪段判、哪些人工，须在设计定清（不得出现条款写机械但无段承载）。
3. **路径解析共享边界**：`src/host/<面>` 是否由 `src-scan.mjs` 提供统一的归属解析助手；`checkFaceBarrelCrossRefs` / `checkActionFaceFiles` / `checkFaces` / `specFaces` / `checkTestAttribution` 如何共享同一解析，避免各段各写一套 `node` 判断。
4. **stubs 与替身表**：`TEST-3` 改为替身表唯一定义后，`checkStubNames()` 的派生命名断言（现兼容尾段）是保留、收窄还是改为表内自洽检查；须用负例证明不误杀现有替身与自检 spec。
5. **测试镜像与共享库**：`tests/host/<面>`、`tests/client/<类别>` 的镜像判定与共享库规则如何落实；`specFaces()` 更新后 `tests` 根 spec 的 0/≥2 面留根规则是否保持原读数。
6. **负例矩阵与证据落点**：需求 6.3 的注入负例如何组织（注入 → 跑段 → 恢复 → 复跑）、结果写条款的哪个字段或回执，是否每条机械判据一组；不得留下注入残留。
7. **门禁文档同步范围**：`docs/规范维护.md` §6.4、`docs/门禁规范.md` 归属表、`AGENTS.md` 是否需同步（仅在不改产物前提示的范围内），以设计的「文件 → 改动」清单为准。
8. **`@module` 与 CFG/ROUTE 路径示例**：`DOC-3` 的省略规则、标签示例与 `CFG-1` / `ROUTE-2` 的路径写法如何改才不触发 `checkDocRefs` 与路径链断言；实际源码改写按需求 7 留迁移 spec。

## 6. 界外事项

- 不分析、不规划 `packages/**` 的实际迁移、`docs/limits/**` 路径引用更新、包级 `.gitignore` 删除、测试文件搬迁或 `@module` 源码改写：均归下游 `20261216-directory-structure-migration`。
- 不分析 UI、运行期行为、依赖升级、版本发布或 `docs/plans/**` 历史改写。
- 文中的 2026-12-16 实测计数（25 段 / 9 包等）是分析时快照；迁移 spec 尚未 init，`spec` 段当前可能报缺 `spec.json`，与本 spec 的规则无关。

---

## 7. 设计阶段的综合与决策（kiro-spec-design）

- **Discovery 类型**：扩展（既有规则与门禁管道）→ 轻量 discovery（`design-discovery-light`）。已加载并遵循 `kiro-heaven-custom`、`session-hygiene`、`design-principles`、`design-synthesis`、`design-review-gate` 与设计/调研模板；复核 `brief.md`、`requirements.md`、本档前六节、`docs/standards/**`、`scripts/**`。无新外部依赖与外部服务，未发起 Web 检索。
- **泛化**：三类目录问题（`src/host`、包根、文档/脚本/`.kiro`）统一归入「只读布局投影 + 段内判定」；不按目录各写一套路径解析。规则文本仍按既有主题分挂，索引与承载行作为唯一查找入口。
- **采纳与自建**：采纳既有 `check-repo` 25 段、`listTrackableFiles()` 可入库面、`add` 输出、`check-standards` 元断言与现有 oxlint 路由规则；自建仅限于既有 `src-scan.mjs` 内新增 `srcPositionOf` 投影并重写 `isAllowedBarrel`/`resolveImporterTarget`。不新增库、脚本段、门禁步骤或主题文件。
- **简化**：删除 `stubNameDerivedFrom` / `checkStubNames` 的独立派生命名断言，改为替身表唯一真源；不建持久化门禁测试框架，以隔离夹具注入验证；不新增 `DOC-11`，把 `docs/projects` / `docs/plans` 人工口径留在维护层，避免框架层人工条款违例；不预先抽出未证明复用的白名单模块。
- **主要设计决策**：
  1. **D1 布局模型**：`PLUGIN_TOP_DIRS` 三级与共享库两级；新增 `srcPositionOf(srcRel, isShared)`，`resolveImporterTarget()` 返回 `srcRel` 并移除旧 `srcTop` 依赖；`halves`/`barrel`/`faces`/`imports`/`tests` 共用。
  2. **D2 条款落点**：改写既有条款；新增 `R-2-CM-PKG-9`（包目录名，机械）、`R-2-CM-PKG-10`（可选条目语义，人工）、`R-1-CM-RT-16`（`.kiro` 与 spec 命名，机械）、`R-1-CM-DOC-10`（`docs/` 根白名单，机械）。业务层允许人工判定，框架层不设人工判定；维护层人工巡检写 `docs/规范维护.md`。
  3. **D3 包根与清单**：`PKG-2` 承载包根完整允许集、必备/可选/禁止与 locale 文件；`RT-2` / `RT-10` 承载 locale 导出与 `files` 允许集/完整性；`RT-13` 承载仓库/包内脚本与 `.ts` 工厂例外；`PKG-9` 归属 `packages` 段。
  4. **D4 tests 与 stubs**：`TEST-1` 新增非 stubs/非根测试文件的父目录必须镜像存在于 `src/`；`specFaces` 采用 `host/<面>`（插件）与 `node`（共享库）面键；`TEST-3` 只保留表解析、包声明命中、文件存在与跨包 import 禁令，移除派生命名检查。
  5. **D5 文档/脚本/`.kiro`**：`docs` 根白名单归 `DOC-10` 与 `docs` 段；`.kiro` 根与 spec 目录日期/`feature_name` 归 `RT-16` 与 `spec` 段；仓库脚本与包内脚本归 `RT-13` 与 `scripts` 段；不新增段或步骤。
  6. **D6 路径同步边界**：现行条款、示例、判定面与 `门禁规范` / `规范维护` 同步；带日期的历史负例/立据证据保留事实；`能力降级` 服务读取点表与 `规则集承载` 静默账的源码路径引用随代码迁移刷新，列入迁移边界。
  7. **D7 验证方式**：系统临时目录中的独立 git 夹具运行原 `scripts/check-repo.mjs <段>`，不改本仓 `packages/**`；每项机械判据至少一正例一负例，恢复后确认增量条目消失；结果 dated 回填条款 `负例复验`，不留夹具/日志。
  8. **D8 交付切片**：切片 A（投影与既有路径判定面）与切片 B（新增白名单/登记/人工口径）；每个切片条款、判据、索引/承载与负例同批，避免矛盾中间态；整仓红留迁移 spec 收口。
- **验证前置与风险缓解**：实现前需 `pnpm install --frozen-lockfile`（worktree 无 `node_modules`）；风险由隔离夹具（避免触碰 `packages/**`）、切片化原子提交（避免条款/判据错位）与 `pnpm check:standards` / `pnpm lint` / `pnpm fmt:check` 分别缓解；整仓 `pnpm check:all` 9/9 只在迁移 spec 后验收。
- **仍未决事项**：无阻塞设计的事项；具体消息文案与夹具最小骨架由实现按 `design.md` 的 `add` 约定与 Testing Strategy 落定，并在负例复验中回归。
