# 需求文档

## 引言

本 spec 在规则面重做全仓目录结构规范：把已拍板的目标目录模型（Node 侧面统一收进 `src/host/`、路径深度保持 6 且面内平铺、包根允许集、`tests/` 镜像与 stubs 定义、`docs/` / `scripts/` / `.kiro/` 一级落点）写进现行条款与仓库门禁，并完成对应判据、负例复验、索引与门禁/维护文档同步。本 spec 不改 `packages/**`、运行期行为、版本或界面；源码、测试与路径引用的迁移由下游 `20261216-directory-structure-migration` 承接。

## 边界上下文（可选）

- **范围内**：`docs/standards/**` 中受影响的条款正文、判定方式与负例复验；`docs/standards/README.md` 的索引与「按目录查」入口；`docs/门禁规范.md` 与 `docs/规范维护.md` 的判定归属/落点口径；`scripts/**` 中承载目录判据的实现与必要验证；触碰 spec 命名或规则入口时的 `AGENTS.md` 同步。
- **范围外**：`packages/**` 的 `src/host` 迁移、`tests/` 镜像搬迁、源码与测试路径引用、`@module` 标签的实际改写、包级 `.gitignore` 删除；`docs/limits/**` 的路径引用更新；功能新增、缺陷修复、运行期行为、版本发布与 UI 设计；`docs/plans/**` 与既有已收口 spec 的规格产物；新增一份并行的《目录结构规范》文件。
- **相邻期望**：规则 spec 落库后，因存量仍停留在旧布局产生的 `check:repo` 违规属预期中间态，不应当靠弱化判据消除；下游迁移 spec 完成迁移后把 `pnpm check:all` 收回到 9/9。

## 需求

### 需求 1：Node 侧面收进 `src/host/` 且面内平铺

**目标：** 作为插件包作者与规范维护者，我希望标准把 Node 侧面四个面统一收在 `src/host/` 下，并明确各层只允许哪些目录、文件与深度，以便按目录名可预期地找文件且门禁可判定。

#### 验收标准

1. 当插件包组织 `src/` 时，标准文档应当只允许 `host/`、`client/`、`shared/` 三个一级目录和位于 `src/` 根的 `index.ts`、`version.ts`，且 `host/` 与 `client/`、`shared/` 同级。
2. 当 Node 侧面代码放入 `src/host/` 时，标准文档应当只允许其下 `behaviors/`、`tools/`、`commands/`、`routes/` 四个面目录；`behaviors/` 必备，其余三面按包实际需要存在；`host/` 根不应当放文件或 `index.ts`。
3. 当 `src/host/<面>/` 或 `src/client/<类别>/` 存放文件时，标准文档应当要求文件直接平铺在该目录下，不应当在其下再建子目录。
4. 当 `src/client/` 设置二级目录时，标准文档应当继续只允许 `settings/`、`panels/`、`components/`、`menu/`、`workspace-menu/`、`legacy/`、`usage/`、`badge/`、`assistant/`、`behaviors/`、`i18n/`、`contracts/` 十二类，且 `client/` 根只允许 `index.ts`。
5. 当 `src/shared/` 存放两侧共用代码时，标准文档应当要求文件平铺且不应当有 `index.ts`。
6. 当源码直出共享库组织 `src/` 时，标准文档应当保留只允许 `host/`、`client/` 两个目录与 `index.ts`、`version.ts` 两个根文件的例外，不适用插件包的四个 Node 面子目录表，也不应当出现 `src/shared/`。
7. 当计算源码与测试文件的路径深度时，标准文档应当保持自仓库根起不超过 6 段并把 `host/` 计入层级；`src/host/<面>/<文件>` 与 `tests/host/<面>/<文件>` 都必须落在该上限内。

### 需求 2：包目录名、包根允许集与清单联动

**目标：** 作为插件包作者与规范维护者，我希望标准明确包目录与包根的允许集、locale 必备及 `files` / `exports` 联动、可选目录与禁止项，以便新增包根条目只能按规则进行。

#### 验收标准

1. 当在 `packages/` 下建立包目录时，标准文档应当要求目录名与包名去掉 `@heavenzhen999/` 前缀后逐字相同，`packages/` 下只允许放包目录；源码直出共享库目录固定为 `dsh-plugin-shared`。
2. 当插件包组织包根时，标准文档应当要求公共必备条目为 `package.json`、`README.md`、`tsconfig.json`、`vitest.config.ts`、`src/`、`tests/`，插件专属必备条目为 `cordis.patch.yml`、`tsconfig.build.json`、`tsdown.config.ts`、`locale/zh.json`、`locale/en.json`；共享库只要求公共必备条目并保留不生成 `lib/` 等例外。
3. 当插件包缺少 `locale/zh.json` 或 `locale/en.json` 时，仓库门禁应当报违规。
4. 当插件包的 `package.json` 的 `files` 未列出 `locale`，或 `exports` 未声明指向 `./locale/*.json` 的 `./locale/*.json` 键时，仓库门禁应当报违规。
5. 当包根放置可选条目时，标准文档应当只允许 `assets/`（仅随包静态资源）、`SKILL.md`（仅随包技能）与 `scripts/`（仅包内构建/校验脚本，文件为 kebab-case `.mjs`，可带同名 `.d.mts`）；包内 `scripts/` 不应当被列入 `files`。
6. 当 `package.json` 声明 `files` 时，标准文档应当只允许 `lib`、`locale`、`cordis.patch.yml`、`README.md`、`assets`、`SKILL.md`，且 `assets/` 或 `SKILL.md` 存在时对应条目应当列入；包含其它条目时仓库门禁应当报违规。
7. 当包根出现 `.gitignore` 时，标准文档应当禁止该条目且仓库门禁应当报违规；只保留仓库根 `.gitignore`。
8. 当包根出现 `lib/` 或 `node_modules/` 时，标准文档应当把它们界定为生成且被忽略的目录，不纳入源码允许集、不要求入库；除上述必备与可选条目外的包根条目不应当出现。

### 需求 3：`tests/` 镜像与 `tests/stubs/` 定义

**目标：** 作为测试作者与门禁维护者，我希望 tests 目录与 src 保持镜像、stubs 的职责与命名来源明确，以便测试放置与替身命名不再依赖惯例。

#### 验收标准

1. 当测试目录组织时，除 `tests/stubs/` 与按现行归属条件留根的 spec 外，标准文档应当要求 `tests/` 按 `host/`、`client/`、`shared/` 镜像 `src/` 的对应目录，`host/` 下镜像四个面、`client/` 下镜像十二类别，并在这些镜像目录内平铺、不再建子目录；`tests/` 根 spec 的保留条件沿用现行归属规则。
2. 当 `tests/` 下出现测试文件时，仓库门禁应当检查它落在 `tests/` 一级镜像与面/类别下的正确层级，不应当把错误层级的文件当作通过。
3. 标准文档应当把 `tests/stubs/` 定义为「测试替身与测试辅助」：宿主包替身、fake、装配助手与替身自检 spec 均可放置于此，且不要求迁移现有 `tests/stubs/` 文件。
4. 当 `tests/stubs/` 提供宿主包替身时，标准文档应当把 `scripts/lib/vitest.base.ts` 的替身表作为唯一真源来确定替身名与被替换包名，不再保留 `dsh-<被替身包名>.ts` 的独立命名要求。
5. 如果测试文件 import 其他包的 `tests/stubs/`，那么仓库门禁应当报违规。
6. 当测试作者放置非 spec 测试辅助文件时，标准文档应当允许它与对应 spec 同目录（kebab-case、非 `.spec.*`）或放 `tests/stubs/`，且不应当要求它为无归属的镜像目录另建层级。

### 需求 4：仓库根、`docs/`、`scripts/` 与 `.kiro/` 的一级落点

**目标：** 作为规范维护者与仓库使用者，我希望仓库根与三个文档/脚本/规格入口的一级条目都有确定落点与判定方式，以便新增内容不会散落成新的顶层目录。

#### 验收标准

1. 当组织仓库根与 `docs/` 时，标准文档应当保持仓库根现行一级白名单（五个目录与十个根文件）不增删，并要求 `docs/` 根只允许 `规范维护.md`、`门禁规范.md` 两个文件与 `standards/`、`limits/`、`todo/`、`projects/`、`plans/` 五个目录；仓库门禁应当校验仓库根与 `docs/` 根的一级白名单。
2. 当在 `docs/projects/` 列项目说明时，标准文档应当要求一主题一文件；`docs/plans/` 应当保持冻结只读，冻结由人工判定且历史内容不应当被回改。
3. 当组织 `scripts/` 时，标准文档应当要求仓库级入口脚本平铺在 `scripts/` 根且为 kebab-case `.mjs`，子目录只允许 `lib/`（共享模块；允许被包构建/测试配置直接导入的 `.ts` 工厂）与 `oxlint-plugin-dsh/`；`R-1-CM-RT-13` 条款正文应当明确该 `.ts` 工厂例外与包内 `scripts/` 的分工。
4. 当 `.kiro/` 建立条目时，标准文档应当只允许 `settings/`、`specs/`、`steering/` 三个一级目录，`settings/` 与 `steering/` 维持工具布局；仓库门禁应当对 `.kiro/` 根一级白名单报违规。
5. 当在 `.kiro/specs/` 下建立 spec 目录时，仓库门禁应当要求目录名匹配 `<YYYYMMDD>-<feature-name>` 且 `spec.json.feature_name` 与目录名逐字相同；spec 目录内的既有阶段与审批自洽判据应当保持不变，不应当新增封闭文件清单限制。

### 需求 5：既有条款与示例路径口径同步

**目标：** 作为规则读者，我希望所有受影响的现行条款、标题、示例与交叉引用同步成新布局，以便仓库中只存在一套合法的目录口径。

#### 验收标准

1. 当条款规定落点或给出路径示例时，标准文档应当把指向旧 Node 面路径（`src/behaviors/...`、`src/tools/...`、`src/routes/...`、`src/commands/...`）的落点与示例改为对应的 `src/host/...`；`src/client/...`、`src/shared/...`、`src/index.ts`、`src/version.ts` 的落点保持现行口径。
2. 当条款涉及 `Config` schema 与值面时，标准文档应当要求 schema 落 `src/host/behaviors/config.ts`、值面落 `src/shared/config.ts`，并保留模块根原样再导出的形态。
3. 当条款规定模块首部 `@module` 时，标准文档应当要求 Node 面模块的标签包含 `node` 路径段（如 `dsh-cost-panel/host/behaviors/config`），而根入口与版本模块保持无面路径。
4. 当条款、索引或示例引用 `docs/`、`scripts/`、`.kiro/`、包根或 `tests/` 的目录时，标准文档应当同步其命名与允许/禁止口径，不应当再把已被本 spec 取消的形态写作合法（Node 面内二级目录、包级 `.gitignore`、旧 stub 命名）。
5. 当改写一条或多条现行条款时，标准文档应当就同一约束改写正文与判定方式，不应当新增一份并行的目录规范文档，也不应当保留与现行规则冲突的旧描述（规范条款修订允许的原口径括注除外）。

### 需求 6：规则、判据、索引同步并可用负例复验

**目标：** 作为规则维护者与评审者，我希望每条落地的目录约束都有明确判定方式，判据与条款同步改完并经过负例复验，索引与门禁登记同步，以便没有规则空转或假绿。

#### 验收标准

1. 当任一由本 spec 引入或改写的目录白名单、目录层级、名称格式、必备/禁止条目或文件清单约束被违反时，仓库门禁应当报出对应条款编号与可识别的违规位置，不应当静默通过或报出无关编号。
2. 如果一条目录约束无法可靠机械判定（如 `docs/plans/` 冻结、`assets/` 与 `SKILL.md` 的适用语义），那么标准文档应当把该条标为人工判定并写明依据，不应当把它表述为已由门禁覆盖。
3. 当新增或改写一条机械判据时，验证应当包含注入式负例：构造对应违规后门禁报出预期条款编号与消息，恢复违规后再次运行无该违规；复验结果应当能在条款的负例复验或实测依据中核对。
4. 当条款新增、改写或作废时，`docs/standards/README.md` 应当同步受影响条款的族区间与主题摘要，并提供「按目录查」入口；`docs/门禁规范.md` 与 `docs/规范维护.md` 应当同步本次判定归属与落点口径。
5. 当本 spec 收口时，`docs/standards/README.md` 应当使读者能从 `src/`、包根、`tests/`、`docs/`、`scripts/`、`.kiro/` 各目录查到对应条款或判定方式，不应当依赖临时材料才能找到入口。
6. 当条款改写落库时，对应判据实现应当同批更新；条款已要求判定而判据未实现、或判据已判而条款未写的中间落库态不应当出现。

### 需求 7：本 spec 的范围边界与存量不变量

**目标：** 作为评审者，我希望规则重做只改规则面并明确其可单独收口，以便代码迁移与规则变更不混批、不互相掩盖。

#### 验收标准

1. 当本 spec 完成时，`packages/**`、`docs/limits/**`、版本号及 lockstep 文件、设计稿与 UI 实现、`docs/plans/**`、既有已收口 spec 的规格产物应当保持未改动；包迁移、路径引用改写与包级 `.gitignore` 删除由下游 `20261216-directory-structure-migration` 承接。
2. 当规则条款与判据落地后因存量旧布局触发门禁报错时，本 spec 的验收不应当要求这些报错消失，也不应当通过弱化判据消除它们；整仓 `pnpm check:all` 9/9 应当由迁移 spec 收口。
3. 当本 spec 修改目录规范时，不应当改变任何功能的运行期行为、不应当新增功能或修复缺陷、不应当做版本发布，也不应当改动屏级界面结构；UI 设计门应当判定为不需要并在 spec 元数据记录理由。
