# 设计文档

> **配置面落点反转声明（2026-11-03）**：本 spec 的配置面落点已被
> `20261103-spec-config-face-split` 反转为 **schema 落 `src/behaviors/config.ts`**、
> **值面（`Config` 接口与 `CONFIG_DEFAULTS`）留 `src/shared/config.ts`**。
> 下文凡与本声明冲突的「九包配置面汇到 `shared/config.ts`」「`z.object(` 只在
> `shared/config.ts`」「`Config` 落 `shared/config.ts`」一类表述，一律以本声明为准；
> 标「（当时）」的句子是本 spec 执行期当时的行为记述，不描述现状。

## 1. Overview

**Purpose**：把十个插件包与共享库的 `src/` 从「三半区」迁到条款与判定器已经认可的「五个交付面 + 一个共用目录」布局，让「按名字找文件」重新成立，并让 `pnpm check:all` 九项全绿。

**Users**：迁移执行者（按批次机械执行）、规范维护者（读门禁读数与收口证据）、后续功能开发者（在新布局上增量落文件）。

**Impact**：`src/host/**` 的 72 个文件全部离场；14 个动作聚合文件拆成 32 个动作文件；`src/client/` 根的 **63** 个文件归位到落点表目录（九包，`PKG-3` 口径；连共享库 9 个合计 **72**）；5 处样式机制收敛到 `.module.css` 一种；九个包的配置面（当时）汇到 `src/shared/config.ts`；共享库改 `src/host/` + `src/client/` 两侧，`client/` 根同样只留 `index.ts`。迁移期 `check:repo` 红面**单调递减**，从 154 条降到 0。

### 1.1 Goals

- 迁移只动文件边界：不改变任何运行期行为、不改对外导入面、不改产物入口。
- 每个判定子段都能被「该子段读数归零」单独验收，批次切分与门禁读数一一对应；例外是批 3.5（判定路径与条款登记项）与批 6（内联样式回归守护），两者都不参与读数归零，见 §3.2 与 §7.7。
- 三处无门禁的落差面（`Config` 落点、`@module` 标签、`docs/limits` 路径）有显式断言取证，不靠「九项全绿」蒙混。
- 两处随迁移失效的判定路径（`locales` 段取文件位置、`R-2-CM-SHARE-2` 登记路径）在批 3.5 内改掉：批 3.5 自身**只改取文件路径的常量与登记路径字样**；`locales` 段判据逻辑的扩宽不属批 3.5，见 §2.1 ②。
- 全流程 `git mv`，历史可追溯；每批 `pnpm -r typecheck` 全绿。

### 1.2 Non-Goals

- 不改条款正文。**显式登记的例外两处**：`R-2-CM-SHARE-2` 的两条登记路径与伴随断言里的路径字样（属条款正文变更，按 §2.5 裁决点 6 在批 3.5 内改，不碰两栏理由、不碰判定方式）；`R-1-CL-I18N-5` 的「判定方式」与「实测依据」（随批 6 的两条判据落地回填，见 §2.2 与 §7.7）。
- 不补未落地的判定段（`ROUTE` / `CFG` / `VIEW` / `DEGRADE` / `SURFACE`）与未落地的 lint 规则（`dsh(dir-name-case)`）。`dsh(no-inline-style)` 属本 feature 的批 6（见 §2.1）；`dsh(no-important)` 不在 oxlint 侧新增——oxlint 不解析 `.css`，该判据落在 `checkStyles` 的第五类形态。
- 不改业务语义、不新增组件、不改文案、不重排 UI。
- 不顺手修上游判定器的其他盲区（`TEST-8` 的半区名硬编码登记为遗留点，见 §10）。

## 2. Boundary Commitments

### 2.1 This Spec Owns

- `packages/*/src/**` 的目录与文件布局（含共享库 `src/client/` 的 9 个根文件按落点表归位，批 1.5），以及由此产生的全部相对导入路径改写（含包内 `@module` 标签）。
- `packages/*/src/index.ts` 的**组合面**：导入来源从 `./host/**` 改为各面入口 / 契约面。
- `packages/*/tests/**` 的一级目录镜像与用例导入路径改写。
- `packages/dsh-plugin-shared/package.json` 的 `exports` 值（键集合 `{ ".", "./client" }` 不变）。
- 判定面的四处改动（据实记录；批 3.5 的 3 行级路径修正是其一，其余三处由批 5 的收尾任务补入，均由用户在本 spec 执行期裁定）：① `checkLocales` 取文件位置（批 3.5）；② 任务 6.4 把该段的判定逻辑从「只吃单引号字面量」扩为「裸标识符经同包 `srcFiles` 反查 + 无法解析即报」——原「只改取路径的常量，不改判据逻辑」的口径在这一处被推翻，理由是原实现在 figma 的 `NS = ENTRY_ID` 上恒不判定，属静默失效；③ 任务 6.2 / 6.4 收口 `checkFacadeWhitelist` 的「入口缺失静默跳过」与 `checkTests` 的面标签收窄（`host` → `entry`）；④ 任务 6.5 在 `checkStyles` 增设第四类形态并新增条款 `R-1-CL-I18N-6`，批 6 再增第五类形态（`!important`）。
- `docs/standards/**` 的五处改动：`R-2-CM-SHARE-2` 两条登记路径（批 3.5，见 §1.2 例外登记）、`R-1-CM-DOC-3` 两条仓级约定（任务 6.2）、`R-1-CL-I18N-6` 整节新增与 `README.md` 区间、`docs/门禁规范.md` 行同步（任务 6.5）、`R-1-CL-I18N-5` 的判定方式与实测依据回填（批 6）。
- `docs/limits/*.md` 的 6 处现状代码路径。
- 任务 6.8 的 `src/shared/defaults.ts`：两包（`figma-mcp`）的 client 侧值下沉到该文件，`shared/config.ts` 以 `export * from './defaults.ts'` 转出，使 client bundle 不产生指向 schemastery 的运行期边；`z.object(`（当时）仍只在各包 `shared/config.ts` 出现。该 `defaults.ts` 已随 `20261103-spec-config-face-split` 拆除，schema 现落 `src/behaviors/config.ts`。
- 批 6 的判定器与规则落点：`scripts/oxlint-plugin-dsh/index.mjs` 新增 `dsh(no-inline-style)` 规则、`.oxlintrc.json` 的注册行、`scripts/check-repo.mjs` 的 `checkStyles` 第五类形态，以及按 `R-1-CL-I18N-5` 归位的静态行内样式。
- 收口验收命令的形态与证据落盘路径：`logs/spec-src-faces-check-all.log`、`logs/spec-src-faces-assert.log`。

### 2.2 Out of Boundary

- `scripts/lib/vitest.base.ts` 的 `inline` 追加口**属上游** `20261101-spec-gate-faces`（其任务 1.3 是该接缝的唯一实现者）；本 feature 只做存在性探测与等价性复核（批 0），缺失即停工上报，不实施。
- `scripts/check-repo.mjs` 的其余判定面：除 §2.1 已认领的四处改动外，`halves` / `imports` / `barrel` / `faces` / `styles` / `tests` 各段的**既有判据**都属上游 `20261101-spec-gate-faces`，本 feature 不重构其判定语义。所有权重叠已登记：§2.4 的复核触发条件要求上游改动这三段时，本 feature 在两段补入的报错分支与模块形态须同批复核。
- 条款正文的标题、编号、「条款」段。**例外两处**：`R-2-CM-SHARE-2` 两条登记项里的路径字样随迁移更新（见 §1.2，批 3.5 执行，不碰「为什么不能进共享包」与「移除条件」两栏）；`R-1-CL-I18N-5` 的「判定方式」与「实测依据」随批 6 的两条规则落地回填（见 §7.7）。`R-1-CL-I18N-6` 是新增条款，不属于「改写既有条款」。
- `src/` 之外的任何业务实现（`apply` 体内的装配编排顺序、事件订阅时机、路由处理逻辑）。
- 各包 `package.json` 的 `dsh` 元数据、`cordis.patch.yml` 的条目 id、`docs/limits/*.md` 的三节结构。
- `历史计划归档`、`docs/todo/**` 的历史条目（新增登记除外）。

### 2.3 Allowed Dependencies

- 上游 `20261101-spec-gate-faces` 产出的判定段：`halves`（`NAME-6` / `PKG-1` / `RT-14`）、`barrel`（`NAME-5` 三层）、`faces`（`PKG-3` / `NAME-5` 互引 / `PKG-7` / `NAME-5` 门面）、`styles`（`I18N-4`）、`imports`（`TYPE-6`）、`tests`（`TEST-1` / `TEST-8`）。既有段 `locales`（上游明确未改，本 feature 在批 3.5 自行改取文件路径）。
- `scripts/lib/gates.mjs` 的 `STEPS`（九项门禁的唯一真源）——**只读不改**。
- `scripts/lib/repo.mjs` 的 `walk` / `srcFiles` / `testFiles` / `listPackages` / `readText` / `fileExists` / `dirExists` / `REPO_ROOT` / `TS_FILE`。
- `scripts/lib/vitest.base.ts` 的 `createPluginVitestConfig`——只读探测；`inline` 选项由上游实施，本 feature 不写该文件。
- `docs/standards/**` 只读（`SHARE-2` 登记路径除外）。
- 搬迁工具：`git mv`、`pnpm -r typecheck`、逐包 `pnpm -C packages/<pkg> test`。

### 2.4 Revalidation Triggers

- 上游 `SrcLayoutPolicy` 的枚举变化（`FACE_DIRS` / `CLIENT_TABLE_DIRS` / `SRC_ROOT_FILES`）——本设计的全部落点随之复核，落点表新增项必须同批进本设计的 §4 落点表。
- `createPluginVitestConfig` 的选项面再变——批 0 的等价性复核结论与需要传 `inline` 的包清单同时失效。
- `R-2-CM-SHARE-2` 登记清单增删——`contracts/` 落点与伴随断言路径同时复核。
- 任一包新增动作（工具 / 命令 / 路由）——该包的 `tests/<面>/` 镜像与面清单一致性判据同时受影响。
- 上游 `20261101-spec-gate-faces` 改动 `faces` / `tests` / `styles` 三段的既有判据——本 feature 在这三段补入的项（`R-1-CM-NAME-5` 的入口缺失报错、`checkTests` 的面标签与正则、`checkStyles` 的第四与第五类形态）须同批复核，否则会被静默覆盖。
- `tsconfig.base.json` 的 `include` 范围变化（当前 `src` + `tests` 同时在内，这是「测试镜像必须与批同进退」的依据）。

### 2.5 Boundary Decisions（brief 的四个裁决点 + 用户点名的两项）

| # | 裁决点 | 决定 | 核心理由 |
| --- | --- | --- | --- |
| 1 | 动作拆分粒度：一动作一文件 vs 按注册批次成组 | **一动作一文件**（32 个文件），共用助手进 `tools/shared/` | `R-2-CM-PKG-7` 已定一动作一文件；助手归属按「是否被 ≥2 个动作引用」判——`figma-mcp` 的 `tool-map.ts`（工具名真源 + 参数 schema）被 6 个动作共用，进 `tools/shared/`；`cost-panel` / `git-worktree` 的 `tools.ts` 内无跨动作助手，不建 `shared/` |
| 2 | `client/` 根组件的落点：`worktree-panel.tsx` 进 `badge/` 还是 `components/` | **按注册所在槽位定落点**，见 §4.3 四条规则 | 组件落点由它注册到哪个槽位/面板决定，不由文件内容形态决定；`worktree-panel` 注册为会话面板 → `panels/`，`worktree-badge` 注册为头部徽标 → `badge/` |
| 3 | client 引擎逻辑的落点：`engine` / `store` / `api` / `sounds` / `polling` 归 `behaviors/` 还是各自二级目录 | **统一归 `client/behaviors/`**，不再建二级目录 | 落点表 `behaviors/` 的语义原文就是「引擎、store、订阅、轮询与音频等非渲染逻辑」；每个包的这类文件 2–7 个，再分层只会让路径逼近 6 段上限且没有第二个消费者。 |
| 4 | 样式四条改造路径 | 23 处具名导入不动；2 处副作用导入改具名；5 处运行期注入转静态 `.module.css`；399 行内联样式对象转 `.module.css` | 与 `R-1-CL-I18N-4` 的允许形态一一对应；静态内联样式对象虽不在 `styles` 段判定面内，仍在本批改造并靠显式断言取证 |
| 5 | `locales` 段的硬编码路径 | **改判定路径**（独立批 3.5，本批只改取文件路径的常量，不改判据逻辑），并加负例确认该段仍在判；判据逻辑本身的扩宽见 §2.1 ② | 不改则迁到 `i18n/index.ts` 后整段静默跳过，继续假绿——正是本阶段两份 spec 要消灭的形态 |
| 6 | `R-2-CM-SHARE-2` 登记路径与伴随断言 | **批 3.5 内更新**，只改路径字样不改两栏理由（属条款正文变更，见 §1.2 的显式例外登记） | 登记项写死了 `src/client/slot-contract.ts` 与 `src/client/css-modules.d.ts`，迁到 `contracts/` 后「登记中的每条须持续满足其理由」不成立；该条为人工核验族无门禁，只能靠批 3.5 的更新保证 |

### 2.6 前置阻塞（开工前必须满足，不满足则停工上报）

本 feature 批 1 / 批 1.5 / 批 2 / 批 3 / 批 4 的完成判据全部取自 `barrel` / `faces` / `styles` 三个判定段，**而这三个段当前不存在**（实测：`scripts/check-repo.mjs` 的 `SEGMENTS` 仍是 15 键，`scripts/lib/src-scan.mjs` 不存在，`test.server.deps.inline` 仍硬编码）。它们属上游 `20261101-spec-gate-faces` 的交付物，roadmap 已把本 feature 排在该 spec 之后。

| 判定段 | 当前状态 | 本 feature 的用法 | 缺失后果 |
| --- | --- | --- | --- |
| `halves` | 存在，但是**旧布局判据**（`HALVES = {client,host,shared}`） | 批 1 / 批 2 的 `NAME-6` / `PKG-1` 归零判据 | 旧判据下 `host/` 合法，读数恒 0，**归零不可观测** |
| `imports` | 存在，但是**旧面隔离判据**（硬编码目录名 `host`） | 全批保持 `TYPE-6` 为 0 | 迁移后判据失效 |
| `tests` | 存在，但是**旧允许集**（共用 `HALVES`） | 批 5 的 `TEST-1` 判据 | 迁移后 `tests/host/` 被误判 |
| `locales` | 存在，硬编码 `client/locales.ts` | 批 3.5 改取路径常量（本批不改判据逻辑；判据扩宽见 §2.1 ②） | 由本 feature 自行修正（裁决点 5） |
| `barrel` | **不存在** | 批 1.5 / 批 2 / 批 3 保持 0 | 判据缺位 |
| `faces` | **不存在** | 批 1.5 / 批 2 / 批 3 的 `PKG-3` / `PKG-7` / 门面白名单归零判据 | 判据缺位 |
| `styles` | **不存在** | 批 4 的 `I18N-4` 归零判据 | 判据缺位 |

**处置**：开工探测（任务 1.1）逐项判定上表状态，并按以下分支走：

- `barrel` / `faces` / `styles` 三缺任一 ⇒ **停工上报前置阻塞**，列出缺失项与上游 spec 的对应任务号。不自行实施上游判定器：其判定面含 `src-scan.mjs` 判定助手层与 27 条负例，属上游 `20261101-spec-gate-faces` 的完整交付；本 feature 也不另立一套等价判据（那会让同一件事有两份口径）。
- `halves` / `imports` / `tests` 存在但仍是旧布局判据 ⇒ 同属上游未完成，一并停工上报；`locales` 段硬编码旧路径不构成停工条件，它是本 feature 的自行修正项（批 3.5）。
- `vitest` 的 `inline` 追加口缺失 ⇒ **与上一条同处置：停工上报前置阻塞**。该接缝的唯一实现者是上游 `20261101-spec-gate-faces` 的任务 1.3；本 feature 的批 0 只做存在性探测与等价性复核，不写 `scripts/lib/vitest.base.ts`。

## 3. Architecture

### 3.1 Existing Architecture Analysis

- **现状形态**：十个包 `src/` 均为 `client/` + `host/` + `shared/` + `index.ts` + `version.ts`（共享库无 `shared/`）。`host/` 承载全部 Node 侧实现，其中动作面以聚合文件形式存在（`tools.ts` / `tool-registry.ts` / `commands.ts` / `routes.ts`），非动作逻辑平铺或以二级目录（`balance/` / `usage/` / `core/`）组织。
- **必须保持的集成点**：`src/index.ts`（Node 产物入口，loader 从模块根读 `Config`）、`src/client/index.ts`（浏览器产物入口，`tsdown` 的 browser 侧入口固定在此、`package.json` 的 `exports["./client"]` 指向它）、`src/version.ts`（版本常量出口，`R-1-CM-RT-14`）、共享库的 `exports` 两键。
- **必须保持的对外面**：五处门面越界导出（`CONFIG_DEFAULTS` / `buildWorktreeInstruction` / `SETTINGS_NS`）移出后，包外无消费者（已实测：均只被本包内代码与本包用例引用），因此对外导入面不变。
- **技术债处理**：`fixture` 与 `helper` 型用例文件（`tests/client/helpers.ts`、`tests/host/apply.spec.ts` 等）随所属面下移，不改内容；`lib/types/**` 是构建产物（`lib/` 已入 `.gitignore`，`walk` 亦跳过），不参与迁移。

### 3.2 Architecture Pattern & Boundary Map

```mermaid
graph TB
    subgraph Target["目标布局（每包 src/）"]
        Entry["index.ts（组合根 + 门面）"]
        Ver["version.ts"]
        Tools["tools/ + tools/index.ts 清单"]
        Cmds["commands/ + commands/index.ts 清单"]
        Routes["routes/ + routes/index.ts 清单"]
        Behavs["behaviors/（事件/定时器/服务/引擎）"]
        Shared["shared/（类型/常量/Config 契约/纯函数）"]
        Client["client/ + client/index.ts"]
        Conf["behaviors/config.ts（schema 落点）+ shared/config.ts（值面）"]
    end
    subgraph Batch["迁移批次（按判定子段）"]
        B0["批 0 探测/复核 vitest inline 接缝"]
        B1["批 1 共享库 host/ 两侧"]
        B15["批 1.5 共享库 client/ 根文件归位"]
        B2["批 2 Node 侧面收口"]
        B3["批 3 client 侧面收口"]
        B35["批 3.5 判定路径与登记项（不参与读数归零）"]
        B4["批 4 样式归零"]
        B5["批 5 tests/注释/文档收尾"]
        Done["收口 check:all 九项全绿"]
    end
    Entry --> Tools
    Entry --> Cmds
    Entry --> Routes
    Entry --> Behavs
    Entry --> Conf
    Client --> Shared
    Behavs --> Shared
    Tools --> Shared
    B0 --> B1 --> B15 --> B2 --> B3 --> B35 --> B4 --> B5 --> Done
```

- **选定模式**：**按判定子段分批的机械原子迁移**。每一批只让一个判定子段归零，批内按包并行；共享库独立成两批（批 1 迁 `host/`、批 1.5 归位 `client/` 根文件），它是唯一被十包依赖的包，先迁完可让后续批的导入点稳定。批 3.5 是唯一的例外：它只改判定路径与条款登记项，**不参与任何读数归零判据**。
- **依赖方向**：`client/` 与四个 Node 面互不引用（`TYPE-6`），两侧共用物只经 `shared/` 与共享包；四个面清单互不引用（`NAME-5`），组合只发生在 `src/index.ts`；`shared/` 零注册、不含 `.tsx` / `.module.css` / `node:` 内置导入（`PKG-1`）。
- **保留的既有模式**：`src/index.ts` 作为组合根（装配编排留在 `apply` 体内，实现下沉到各面）；面 `index.ts` 作为清单（工具/命令面导出注册单元数组，路由面导出组合后的 `makeRoutes`）；各包测试经 `createPluginVitestConfig` 工厂。
- **新组件的理由**：不新增任何运行期组件。新增的只是目录层级（`i18n/` / `contracts/` / `client/behaviors/` / `tools/shared/` / `src/host/`）与面清单文件，全部由条款落点表与 `R-2-CM-PKG-7` 推出。

### 3.3 迁移前读数（批次验收的基线）

本节读数已独立复核（原型脚本按上游判据实现后对十包 `src/**` 实测），与上游 `spec-gate-faces` §3.3 逐项相等；红面合计 **154**（72 + 72 + 5 + 5）。

| 段 | 判据 | 条款 | 基线 | 归零批 | 备注 |
| --- | --- | --- | --- | --- | --- |
| `halves` | `src/` 根文件白名单 | `NAME-6` | 0 | — | 已合规 |
| `halves` | 一级目录白名单 | `NAME-6` | **72** | 批 1 + 批 2 | 共享库 4 条在批 1，其余 68 条在批 2 |
| `halves` | 面归属三档 | `PKG-1` | 0 | 批 2 保持 | 越界目录不叠加归属判定 |
| `barrel` | 三层放行 | `NAME-5` | （段不存在） | 批 2 / 批 3 保持 0 | 面清单建在允许层级 |
| `faces` | `client/` 二级目录 | `PKG-3` | 0 | 批 1.5 / 批 3 保持 | 现存 9 目录 ⊆ 落点表；批 1.5 在共享库新增 4 个落点表目录，仍 0 命中 |
| `faces` | `client/` 根文件 | `PKG-3` | **72** | 批 1.5 + 批 3 | 72 → 0：九包 63 在批 3，共享库 9 在批 1.5（`css-modules.d.ts` 9 / `locales.ts` 9 / `slot-contract.ts` 8 / 其余 46） |
| `faces` | 面 barrel 互引 | `NAME-5` | 0 | 批 2 建立面清单后保持 0 | — |
| `faces` | 一动作一文件 | `PKG-7` | 0 | 批 2 | 面目录未建，建面与拆分同提交 |
| `faces` | 门面白名单 | `NAME-5` | **4** | 批 3 | `figma-mcp: CONFIG_DEFAULTS`、`git-worktree: buildWorktreeInstruction` |
| `styles` | 非 `.module.css` | `I18N-4` | 0 | — | 21 个 `.module.css` 全部合规 |
| `styles` | `styles/` 目录 | `I18N-4` | 0 | — | `ui-plus/src/client/styles.ts` 是文件 |
| `styles` | 运行期注入 | `I18N-4` | **5** | 批 4 | `git-worktree` 2（`legacy/`）+ 1（`fork-entry-menu.ts`）、`open-in-editor` 1、`ui-plus` 1 |
| `imports` | 面隔离双向 | `TYPE-6` | 0 | 全批保持 0 | 唯一命中是注释里的路径字样 |
| `tests` | 一级目录镜像 | `TEST-1` | 0 | 批 5 收尾 | 现状 `client` / `host` / `shared` / `stubs` |

**无门禁的三项**（必须靠显式断言，见 §9.3）：`Config` 落点（`R-1-HS-CFG-1` 的判定器缺位）、`@module` 标签（`R-1-CM-DOC-3` 无脚本）、`docs/limits` 现状路径（`limits` 段不判路径）。

### 3.4 Technology Stack

| 分层 | 选择 / 版本 | 在本功能中的角色 | 备注 |
| --- | --- | --- | --- |
| 运行时 | Node（`.nvmrc` 声明版本，ESM） | 执行门禁与搬迁脚本 | 不新增依赖 |
| 搬迁 | `git mv` + 编辑器级导入路径批量替换 | 保留文件历史 | 不用「删 + 建」，不用 codemod 生成新文件 |
| 类型断链判据 | `pnpm -r typecheck`（`tsc --noEmit`，`include` = `src` + `tests`） | 每批结束的权威判据 | 测试镜像漏搬会当场暴露 |
| 测试 | `vitest` 4 + `createPluginVitestConfig`（`inline` 选项由上游提供，批 0 只做探测与等价性复核） | 批 4 需让 `.module.css` 走 Vite 管线 | 三个包声明 `inlineSchemaChain: true` |
| 判据 | `pnpm check:all`（`scripts/lib/gates.mjs` 的 `STEPS` 九项） | 收口验收的唯一判据 | 段是 `check:repo` 内部切面，不进 `STEPS` |
| 证据 | `logs/*.log`（已入 `.gitignore`） | 落盘迁移期与收口读数 | 全文落盘、stdout 只回退出码与尾部 |

## 4. File Structure Plan

### 4.1 目标目录结构（每包通用模板）

```
packages/<pkg>/src/
├── index.ts                    # 组合根 + 门面：只导出 name / inject / apply / Config / 版本常量
├── version.ts                  # 版本常量出口（R-1-CM-RT-14）
├── shared/                     # 零注册的共用面
│   └── config.ts               # Config schema + 值面接口 + 默认值（R-1-HS-CFG-1 唯一落点）
├── tools/                      # 有工具才有
│   ├── index.ts                # 面清单：导出注册单元数组
│   ├── <动作>.ts               # 一动作一文件
│   └── shared/                 # 无 index.ts 的共用助手
├── commands/
│   ├── index.ts
│   └── <动作>.ts
├── routes/
│   ├── index.ts                # 面清单：导出组合后的 makeRoutes（+ 清单元数据常量）
│   └── <动作>.ts
├── behaviors/                  # 事件订阅、定时器、服务、引擎；保留下沉的二级目录
│   ├── <模块>.ts
│   └── <二级目录>/<模块>.ts
└── client/
    ├── index.ts                # UI 面入口（tsdown browser 入口，不得改名）
    ├── i18n/index.ts           # 原 locales.ts：zh/en 字典 + NS + 键类型
    ├── contracts/              # 原 client/ 根的两个契约文件
    │   ├── slot-contract.ts
    │   └── css-modules.d.ts
    ├── behaviors/              # 引擎 / store / api / 音频 / 轮询 / 缓存 / DOM 适配
    ├── settings/ panels/ components/ menu/ workspace-menu/ usage/ badge/ assistant/ legacy/
    └── <面目录>/<组件>.tsx + <组件>.module.css   # 组件平铺，样式同名同目录
```

**共享库例外**：

```
packages/dsh-plugin-shared/src/
├── index.ts        # 包根出口：re-export ./host/** 与 ./version.ts
├── version.ts      # 版本常量工厂（留根，NAME-6 白名单放行）
├── host/           # 原 src/host/ 的 4 个 utils：error-message / http / loopback / text
└── client/         # 根只留 index.ts；9 个控件/类型/常量文件进落点表四个二级目录
    ├── index.ts    # /client 出口（tsdown browser 入口，不得改名）：re-export 路径随归位改写
    ├── components/ # select.tsx / setting-row.tsx / plugins-settings-tab.tsx / classes.ts
    ├── settings/   # settings-card-shell.tsx
    ├── behaviors/  # menu-cell.ts / plugins-settings-seat.ts
    └── contracts/  # settings-slot.ts / slot-names.ts
```

**共享库例外**的边界：`client/` 下允许的落点就是上表 `components/` `settings/` `behaviors/` `contracts/` 四个二级目录；**这四个目录下不得建 `index.ts`**——上游 `R-1-CM-NAME-5` 对共享库只放行 `src/index.ts` 与 `src/client/index.ts` 两处 barrel。

### 4.2 落点表（十二项 + 本 feature 的具体归位）

| 目录 | 本 feature 归入的 client 根文件（九个插件包 + 共享库 `dsh-plugin-shared`） |
| --- | --- |
| `settings/` | `session-notification`：`notifications-section.tsx` + `.module.css`；共享库：`settings-card-shell.tsx`（折叠卡外壳 `SettingsCardShell`） |
| `panels/` | `git-worktree`：`worktree-panel.tsx` + `.module.css`、`manager-modal-holder.tsx` + `worktree-manager-modal.module.css` |
| `components/` | 共享库：`select.tsx`（共享 Select 控件）、`setting-row.tsx`（共享 SettingRow 行组件）、`plugins-settings-tab.tsx`（聚合 Tab 内容组件）、`classes.ts`（共享控件的 className 常量） |
| `menu/` | `git-worktree`：`fork-entry-menu.ts`、`fork-entry-actions.ts`、`open-in-editor-entries.ts` |
| `workspace-menu/` | 保持现状（`open-in-editor` 的 `workspace-menu/` 已是二级目录） |
| `legacy/` | `git-worktree`：保持现状（`legacy/` 内 2 处运行期注入在批 4 归零） |
| `badge/` | `git-worktree`：`worktree-badge.tsx` |
| `behaviors/` | `cost-panel`：`api.ts`、`store.ts`；`git-worktree`：`worktree-api.ts`、`worktree-store.ts`、`worktree-ledger.ts`、`session-lookup.ts`；`session-notification`：`engine.ts`、`sounds.ts`、`custom-audio.ts`、`voice-cache.ts`；`open-in-editor`：`session-path.ts`；`ui-plus`：`styles.ts`；共享库：`menu-cell.ts`（宿主菜单注入行 DOM 桥接）、`plugins-settings-seat.ts`（宿主席位协商逻辑） |
| `i18n/` | 9 包的 `locales.ts` → `i18n/index.ts` |
| `contracts/` | 9 包 `css-modules.d.ts` + 8 包 `slot-contract.ts`；共享库：`settings-slot.ts`（owner 类型，只承载类型）、`slot-names.ts`（槽名字面量常量表） |

**加总与批次归属**：九包 63 个文件（含 4 个跟随组件的 `.module.css`）在批 3 归位；共享库 9 个文件在批 1.5 归位；合计 **72**，即 `faces` 段 `client/` 根文件的基线读数。共享库这四个落点目录下不得建 `index.ts`（见 §4.1 的 barrel 边界）。

### 4.3 组件与引擎落点的四条判定规则

1. **组件与其同名 `.module.css` 一起平铺**到该组件注册所在槽位/面板对应的落点表目录（不建组件子目录）。
2. **跨特性共用控件**（被本包 ≥2 个特性引用）→ `components/`。
3. **非渲染逻辑**（引擎 / store / api / 音频 / 轮询 / 缓存 / DOM 适配）→ `client/behaviors/`，不再分层。
4. **纯文案键表** → `i18n/` 或 `assistant/`（思考块文案归 `assistant/`，其余归 `i18n/`）。

### 4.4 Modified Files（按批次）

- **批 0**：`scripts/lib/vitest.base.ts`（**只读探测**：确认 `PluginVitestOptions` 是否已有 `readonly inline?` 与 `[...(inlineSchemaChain ? [SCHEMA_CHAIN_INLINE] : []), ...(inline ?? [])]` 的产出形态、合并为空不产出 `test.server`；不写该文件，缺失即停工上报）。
- **批 1**：`packages/dsh-plugin-shared/src/{host → node}/**`（4 个文件）、`src/index.ts`（re-export 路径）、`tests/{host → node}/**`、4 个文件的 `@module`。
- **批 1.5**：`packages/dsh-plugin-shared/src/client/` 的 9 个根文件按 §4.2 落点表归位到 `components/` / `settings/` / `behaviors/` / `contracts/`；`src/client/index.ts` 的 re-export 路径随之改写（导出符号集合逐字不变）；9 个文件的 `@module`；`tests/client/**` 镜像下沉到 `tests/client/<落点表目录>/`。
- **批 2**：九个包的 `src/host/**`（68 文件）→ `src/{tools,commands,routes,behaviors}/**`；九包的 `host/config.ts` / `host/settings.ts` / `index.ts` 内联 `z.object` → `src/shared/config.ts`（当时落点）；九包 `src/index.ts` 导入来源改写；`tests/host/**` → `tests/{tools,commands,routes,behaviors}/**`；70 个含 `/host/` 的 `@module` 标签。
- **批 3**：九包 `src/client/{locales.ts → i18n/index.ts}`、`src/client/{slot-contract.ts,css-modules.d.ts} → contracts/`、63 个 client 根文件归位（含 4 个 `.module.css` 跟组件走）；五处门面越界导出移出 `src/index.ts` 并落到 §2.5 裁决点 4 的位置；`tests/client/**` 镜像下沉。
- **批 3.5**：`scripts/check-repo.mjs` 的 `checkLocales` 取文件路径常量；`docs/standards/2-common-跨包共享与复制.md` 的 `R-2-CM-SHARE-2` 登记路径与伴随断言。**属条款/判定器登记动作，不参与任何读数归零判据**；本批不改任何判据逻辑。
- **批 4**：5 处运行期注入文件（`git-worktree/src/client/{fork-entry-menu.ts,legacy/hero-arming-injection.ts,legacy/workspace-menu-adapter.ts}`、`open-in-editor/src/client/components/workspace-menu/dom.ts`、`ui-plus/src/client/styles.ts`）+ `cost-panel/src/client/components/panels/styles.ts`（399 行内联样式对象）+ 1 处副作用导入（`git-worktree/src/client/components/settings/worktree-settings-card.tsx`）+ 相应断言用例改写；需要时各包 `vitest.config.ts` 传 `inline`。
- **批 5**：`tests/**` 镜像残留收尾、`docs/limits/{cost-panel,git-worktree}.md` 的 5 处路径、`@module` 残留核查、`locales` 段旧路径探测分支删除与负例取证；共享组件样式自持（`packages/dsh-plugin-shared/src/client/{components,settings}/*.module.css` 为视觉真源，九包消费侧 `.module.css` 删除 `:global(.dsh-plugin-shared-*)` 区段）、`checkStyles` 第四类形态与 `R-1-CL-I18N-6`；三包 `src/shared/defaults.ts`（client 侧值下沉，**当时**；该文件已随 `20261103-spec-config-face-split` 拆除，schema 现落 `src/behaviors/config.ts`）；本 spec 自身编辑引入的 `fmt:check` 偏移归零。
- **批 6**：`scripts/oxlint-plugin-dsh/index.mjs`（新增 `dsh(no-inline-style)` 规则）、`.oxlintrc.json`（注册该规则）、`scripts/check-repo.mjs`（`checkStyles` 第五类形态：`!important`）、`docs/standards/1-client-locales与样式.md`（`R-1-CL-I18N-5` 的判定方式与实测依据回填）、`docs/门禁规范.md`（`R-1-CL-I18N-` 行的判定方式与落地状态）。**不改运行期行为**；落地后按「新鲜」判据重发 §9.4 的全量证据。

### 4.5 组件 ↔ 文件路径对照

§7 的组件是**迁移动作的边界**而不是新增运行期实体；每个组件都对应到具体的文件路径或目录集合：

| 组件 | 物理落点 |
| --- | --- |
| `VitestInlineSeam` | `scripts/lib/vitest.base.ts`（`PluginVitestOptions` 与 `createPluginVitestConfig`） |
| `SharedLibMigration` | `packages/dsh-plugin-shared/src/{host/,index.ts,version.ts}`、`packages/dsh-plugin-shared/tests/host/` |
| `SharedLibClientRelocation` | `packages/dsh-plugin-shared/src/client/{components/,settings/,behaviors/,contracts/}`、`src/client/index.ts`、`packages/dsh-plugin-shared/tests/client/**` |
| `NodeFaceMigration` | `packages/<pkg>/src/{tools/,commands/,routes/,behaviors/}`（九个包）、`packages/<pkg>/tests/{tools/,commands/,routes/,behaviors/}` |
| `ActionFaceSplit` | `packages/<pkg>/src/tools/{index.ts,<动作>.ts,shared/}`、`src/commands/{index.ts,<动作>.ts}`、`src/routes/{index.ts,<动作>.ts}` |
| `ConfigConsolidation` | `packages/<pkg>/src/shared/config.ts`（九包，当时）、`packages/<pkg>/src/index.ts`（再导出语句） |
| `ClientRootRelocation` | `packages/<pkg>/src/client/{i18n/,contracts/,behaviors/,settings/,panels/,components/,menu/,workspace-menu/,usage/,badge/,assistant/,legacy/}`（九包，63 个根文件） |
| `FacadeTrim` | `packages/<pkg>/src/index.ts`（五处导出的删改）、`src/shared/config.ts`、`src/routes/index.ts`、`src/shared/settings.ts`、`src/behaviors/worktree-instruction.ts` |
| `ContractRegistration` | `packages/<pkg>/src/client/contracts/{slot-contract.ts,css-modules.d.ts}`、`docs/standards/2-common-跨包共享与复制.md` |
| `StyleConsolidation` | 5 个注入改写文件 + `packages/dsh-cost-panel/src/client/components/panels/<组件>.module.css` + `worktree-settings-card.module.css` + `usage/register.ts` + 各包 `vitest.config.ts` |
| `SharedStyleSink` | `packages/dsh-plugin-shared/src/client/{components,settings}/*.module.css`、九包消费侧 `.module.css`、`scripts/check-repo.mjs` 的 `checkStyles`、`docs/standards/1-client-locales与样式.md` |
| `ConfigSplit` | `packages/dsh-figma-mcp/src/shared/{defaults.ts,config.ts}` |
| `FormatNormalize` | `packages/**`、`scripts/**`（`oxfmt` 写入，不新增文件） |
| `InlineStyleLint` | `scripts/oxlint-plugin-dsh/index.mjs`、`.oxlintrc.json`、`scripts/check-repo.mjs` 的 `checkStyles`、`docs/standards/1-client-locales与样式.md`、`docs/门禁规范.md` |
| `TestMirrorSync` | `packages/<pkg>/tests/**`（随每批下沉） |
| `AnnotationSync` | `packages/<pkg>/src/**/*.ts(x)` 的模块首部 JSDoc |
| `GatePathFix` | `scripts/check-repo.mjs` 的 `checkLocales`、`docs/standards/2-common-跨包共享与复制.md` 的 `R-2-CM-SHARE-2` |
| `FaceOwnershipGuard` | 判据而非文件：`src/index.ts` 的组合面 + 各面清单的导入集合（由 `imports` / `faces` 段观测） |
| `BarrelPlacement` | `packages/<pkg>/src/{面}/index.ts`；职责：面目录根的 barrel 放置（共享库唯一放行 `src/index.ts` 与 `src/client/index.ts`，`client/` 四个二级目录不建 barrel） |
| `AtomicMigration` | 判据而非文件：`git mv` + `pnpm -r typecheck` 全绿为断链判据 |
| `AcceptanceEvidence` | `logs/spec-src-faces-check-all.log`、`logs/spec-src-faces-assert.log` |

## 5. System Flows

### 5.1 批次推进流

```mermaid
graph TB
    Start[开工探测：七段状态 + inline 接缝] --> Gate{barrel / faces / styles 三段齐备}
    Gate -->|否| Block[停工上报前置阻塞]
    Gate -->|是| Seam{vitest inline 接缝已存在}
    Seam -->|否| Block
    Seam -->|是| B0[批 0 探测与等价性复核]
    B0 --> B1[批 1 共享库 host/]
    B1 --> T1[pnpm -r typecheck]
    T1 --> B15[批 1.5 共享库 client/ 根文件归位]
    B15 --> T15[pnpm -r typecheck]
    T15 --> B2[批 2 Node 侧面收口]
    B2 --> T2[pnpm -r typecheck]
    T2 --> B3[批 3 client 侧面收口]
    B3 --> T3[pnpm -r typecheck]
    T3 --> B35[批 3.5 判定路径与登记项（不参与读数归零）]
    B35 --> B4[批 4 样式归零]
    B4 --> T4[pnpm -r typecheck]
    T4 --> B5[批 5 收尾与文档路径]
    B5 --> T5[pnpm -r typecheck]
    T5 --> B6[批 6 内联样式回归守护]
    B6 --> T6[pnpm lint + check-repo styles]
    T6 --> Acc[收口：check:all 一次全量 + 独立断言]
    Acc --> Ev[落盘 验证证据 行]
```

关键决策：**前置阻塞未解除则一步不动**（§2.6，`inline` 接缝缺失与判定段缺失同处置）；**每批都以 `pnpm -r typecheck` 全绿为唯一断链判据**（`tsconfig` 同时覆盖 `src` 与 `tests`，测试镜像漏搬会当场暴露）；批 2 内部再切五个提交，但只在最后一个提交跑 typecheck；批 3.5 与批 6 都不产出任何读数归零——批 3.5 的验收靠负例与登记一致性，批 6 的验收靠负例与「该规则零命中」，且批 6 不改运行期行为、落地后须重发全量证据。

### 5.2 收口验收流

```mermaid
graph LR
    Run[pnpm check:all] --> Log[logs/spec-src-faces-check-all.log 全文]
    Run --> Rc[RC]
    Assert[独立断言组] --> ALog[logs/spec-src-faces-assert.log]
    Rc --> Line[验证证据 行]
    ALog --> Line
    Line --> Out[stdout ≤40 行：RC + 失败清单 + 尾部]
```

关键决策：九项门禁与三项无门禁断言在**同一条命令**内跑完、一起落盘，收口只跑一次；后续 `kiro-review` / `kiro-validate-impl` / `kiro-verify-completion` 读同一份落盘证据。

## 6. Requirements Traceability

| 需求 | 概要 | 组件 | 接口 | 流程 |
| --- | --- | --- | --- | --- |
| 1（1.1–1.5） | 测试基座 `inline` 追加口 | `VitestInlineSeam` | `createPluginVitestConfig({ inline })`（只探测与等价性复核） | §5.1 批 0 |
| 2（2.1–2.4） | `src/` 布局收口（`NAME-6`） | `NodeFaceMigration`、`SharedLibMigration`、`SharedLibClientRelocation` | 目录布局（§4.1） | §5.1 批 1/批 1.5/批 2 |
| 3（3.1–3.4） | 面归属三档保持（`PKG-1`） | `FaceOwnershipGuard` | 落点规则（§4.3） | §5.1 批 2/批 3 |
| 4（4.1–4.4） | barrel 三层（`NAME-5`） | `BarrelPlacement` | 面清单（§4.1） | §5.1 批 2/批 3 |
| 5（5.1–5.6） | `client/` 落点表与根文件（`PKG-3`） | `ClientRootRelocation`、`ContractRegistration` | 落点表（§4.2） | §5.1 批 3（共享库部分在批 1.5） |
| 6（6.1–6.3） | 面 barrel 互引（`NAME-5`） | `BarrelPlacement` | 面清单导入面 | §5.1 批 2 |
| 7（7.1–7.5） | 一动作一文件与面清单（`PKG-7`） | `ActionFaceSplit` | 32 个动作文件（§7.2） | §5.1 批 2 |
| 8（8.1–8.4） | 门面白名单（`NAME-5`） | `FacadeTrim` | 五处导出改落点（§7.3） | §5.1 批 3 |
| 9（9.1–9.6） | 样式单一机制（`I18N-4` / `I18N-5` / `I18N-6`） | `StyleConsolidation`、`SharedStyleSink`、`InlineStyleLint` | `.module.css` 形态（§7.4）、共享组件样式自持、lint 规则与 `styles` 段第四第五类形态 | §5.1 批 4 + 批 5 + 批 6 |
| 10（10.1–10.3） | 面隔离保持（`TYPE-6`） | `FaceOwnershipGuard` | 导入边归属（§4.3） | 全批 |
| 11（11.1–11.4） | `tests/` 镜像同步（`TEST-1`） | `TestMirrorSync` | `tests/<面>/` 镜像 | §5.1 全批（随批） |
| 12（12.1–12.5） | `Config` 落点按面拆：schema 落 `behaviors/config.ts`、值面留 `shared/config.ts` | `ConfigConsolidation`、`ConfigSplit` | 原样再导出契约（§7.2）、`defaults.ts` 的转出契约 | §5.1 批 2 + 批 5 |
| 13（13.1–13.4） | 共享库两侧（`NAME-6` 共享库分支） | `SharedLibMigration`、`SharedLibClientRelocation` | `exports` 两键（§7.1） | §5.1 批 1 / 批 1.5 |
| 14（14.1–14.5） | 注释与文档路径同步 | `AnnotationSync`、`GatePathFix` | `@module` 形态（§7.6） | §5.1 批 1–批 5（判定路径在批 3.5） |
| 15（15.1–15.4） | 迁移不改运行期行为 | `AtomicMigration` | `git mv` + typecheck | §5.1 全批 |
| 16（16.1–16.6） | 收口验收与一次性证据 | `AcceptanceEvidence`、`FormatNormalize` | 验证证据行（§9.4） | §5.2 + 批 5 |

## 7. Components and Interfaces

| 组件 | 领域/分层 | 意图 | 覆盖需求 | 关键依赖（P0/P1） | 契约 |
| --- | --- | --- | --- | --- | --- |
| `VitestInlineSeam` | 测试基座 | 探测并复核 `server.deps.inline` 的追加入口（实施属上游） | 1 | `vitest/config`（P0） | Service |
| `SharedLibMigration` | 迁移批 1 | 共享库运行期 utils 改 `src/host/` | 2, 13 | `exports` 两键（P0） | Batch |
| `SharedLibClientRelocation` | 迁移批 1.5 | 共享库 `src/client/` 根文件按落点表归位 | 5, 13 | 落点表（P0） | Batch |
| `NodeFaceMigration` | 迁移批 2 | `host/` 退役，文件下四个 Node 面 | 2, 3, 4, 6, 12, 15 | `git mv`（P0） | Batch |
| `ActionFaceSplit` | 迁移批 2 | 14 个聚合文件拆 32 个动作文件 + 面清单 | 7 | `PKG-7` 判据（P0） | Batch |
| `ConfigConsolidation` | 迁移批 2 | 九包配置面（当时）汇到 `shared/config.ts` | 12 | `R-1-HS-CFG-1`（P0） | Batch |
| `ClientRootRelocation` | 迁移批 3 | 九包 63 个 client 根文件归位 | 3, 5 | 落点表（P0） | Batch |
| `FacadeTrim` | 迁移批 3 | 五处越界值导出移出包入口 | 8 | 面清单（P1） | Batch |
| `ContractRegistration` | 迁移批 3 | `contracts/` 落点（`SHARE-2` 登记同步归批 3.5 的 `GatePathFix`） | 5, 14 | `SHARE-2`（P0） | Batch |
| `StyleConsolidation` | 迁移批 4 | 四种样式形态收敛到 `.module.css` | 9 | `inline` 接缝（P0） | Batch |
| `InlineStyleLint` | 批 6 | 静态行内样式与 `!important` 的回归守护：lint 判语法树、`checkStyles` 判样式表 | 9 | `R-1-CL-I18N-5`（P0） | Batch |
| `TestMirrorSync` | 全批 | `tests/<面>/` 镜像随批下沉 | 11 | `tsconfig` include（P0） | Batch |
| `AnnotationSync` | 全批 | `@module` 标签随 `git mv` 同批改写 | 14 | `R-1-CM-DOC-3`（P0） | Batch |
| `GatePathFix` | 批 3.5 / 批 5 | 修 `locales` 段取路径常量、`SHARE-2` 登记路径（本组件不改判据逻辑） | 5, 14 | `check-repo.mjs`（P0） | Batch |
| `FaceOwnershipGuard` | 全批 | 搬迁不制造跨面导入、不破面归属 | 3, 10 | `TYPE-6`/`PKG-1` 读数（P0） | State |
| `BarrelPlacement` | 全批 | 面目录根的 barrel 放置（包入口 / UI 面入口 / 面目录根三层） | 4, 6 | `NAME-5` 判据（P0） | State |
| `AtomicMigration` | 全批 | `git mv` 原子搬迁，每批以 typecheck 全绿断链 | 15 | `pnpm -r typecheck`（P0） | Batch |
| `SharedStyleSink` | 批 5 | 共享组件视觉自持于其同名 `.module.css`，消费包不复制 chrome | 9 | `R-1-CL-I18N-6`（P0） | Batch |
| `ConfigSplit` | 批 5 | client 侧值下沉 `shared/defaults.ts`（**当时**方案，后经 `20261103-spec-config-face-split` 改为 schema 迁 `behaviors/config.ts`），切断 client bundle 到 schemastery 的运行期边 | 12 | bundle 纯度门禁（P0） | Batch |
| `FormatNormalize` | 批 5 | 本 spec 自身编辑引入的 `oxfmt` 偏移归零，不改语义 | 16 | `oxfmt --check`（P1） | Batch |
| `AcceptanceEvidence` | 收口 | 九项门禁 + 独立断言一次全量落盘 | 15, 16 | `STEPS`（P0） | Batch |

### 7.1 迁移批 1 / 批 1.5：共享库两侧

#### SharedLibMigration

| 字段 | 细节 |
| --- | --- |
| Intent | 把共享库的运行期 utils 从 `src/host/` 迁到 `src/host/`，包根导出路径随之改写 |
| Requirements | 2.1, 2.4, 13.1, 13.2, 13.3, 13.4, 15.1 |

**Responsibilities & Constraints**
- `git mv src/host/{error-message,http,loopback,text}.ts → src/host/`；`src/version.ts` 留根。
- `src/index.ts` 的 5 条 re-export 语句改指向 `./host/**` 与 `./version.ts`（符号集合逐字不变）。
- `package.json` 的 `exports` 键集合保持 `{ ".", "./client" }`，值仍指向 `./src/index.ts` 与 `./src/client/index.ts`。
- 4 个文件的 `@module` 改 `dsh-plugin-shared/host/<模块>`；`tests/host/**` → `tests/host/**`。

**Contracts**：Batch [x]

- 前置条件：上游判定器的 `halves` 段已具备共享库分支（`SHARED_LIB_DIRS = ['node', 'client']`）。
- 后置条件：`halves` 段对共享库的 4 条 `NAME-6` 归零；其它九包读到共享库的导入语句逐字不变（导出符号名不变）。
- 不变量：`exports` 键集合与值形态不变（仍是 `{ ".", "./client" }`，值仍指向 `./src/index.ts` 与 `./src/client/index.ts`）；`src/client/index.ts` 的导出符号集合逐字不变（其 re-export 路径在批 1.5 随 9 个文件归位改写）。

#### SharedLibClientRelocation（批 1.5）

| 字段 | 细节 |
| --- | --- |
| Intent | 共享库 `src/client/` 根只留 `index.ts`；9 个控件/类型/常量文件按落点表归位到四个二级目录 |
| Requirements | 5.4, 13.1, 13.2, 13.3, 13.4, 14.1, 15.1, 15.2 |

**Responsibilities & Constraints**

- 逐文件落点（`git mv`，一律不改文件内容，只改 `@module`）：

| 现文件 | 内容 | 归位到 |
| --- | --- | --- |
| `select.tsx` | 共享 Select 控件 | `client/components/` |
| `setting-row.tsx` | 共享 SettingRow 行组件 | `client/components/` |
| `plugins-settings-tab.tsx` | 聚合 Tab 内容组件 | `client/components/` |
| `classes.ts` | 共享控件的 className 常量 | `client/components/` |
| `settings-card-shell.tsx` | 折叠卡外壳 `SettingsCardShell` | `client/settings/` |
| `menu-cell.ts` | 宿主菜单注入行 DOM 桥接 | `client/behaviors/` |
| `plugins-settings-seat.ts` | 宿主席位协商逻辑 | `client/behaviors/` |
| `settings-slot.ts` | owner 类型（只承载类型） | `client/contracts/` |
| `slot-names.ts` | 槽名字面量常量表 | `client/contracts/` |

- `src/client/index.ts` 留在原位（`package.json` 的 `exports["./client"]` 指向它，`tsdown` browser 入口不得改名），只把它的 re-export 路径改到新落点；导出符号集合逐字不变。
- **硬约束**：四个二级目录下**不得建 `index.ts`**——上游 `R-1-CM-NAME-5` 对共享库只放行 `src/index.ts` 与 `src/client/index.ts` 两处 barrel。
- `package.json` 的 `exports` 键仍是 `{ ".", "./client" }`，值不变；包外导入形态不变（消费包仍从 `@heavenzhen999/dsh-plugin-shared/client` 取同一组符号，一个字符都不用改）。
- 9 个文件的 `@module` 改为 `dsh-plugin-shared/client/<落点目录>/<模块>`；`tests/client/**` 镜像下沉到 `tests/client/<落点目录>/`（横跨 `settings/` 卡壳与 `components/` 聚合 Tab 的 `shell-css-consistency.spec.ts` 按 `TEST-8` 留 `tests/client/` 根）。

**Contracts**：Batch [x]

- 前置条件：批 1 已收口（`src/host/` 稳定、`halves` 的共享库分支为 0）。
- 后置条件：`faces` 段的 `PKG-3` 根文件 9 → 0（共享库部分）；共享库 `client/` 二级目录命中仍为 0（四个目录都在落点表内）；`halves` 的共享库分支保持 0。
- 不变量：`exports` 两键与值不变；9 个文件的运行期语义不变（只改路径与 `@module`）；各消费包从 `/client` 取符号的导入语句逐字不变。

### 7.2 迁移批 2：Node 侧面收口

#### NodeFaceMigration + ActionFaceSplit + ConfigConsolidation

| 字段 | 细节 |
| --- | --- |
| Intent | `host/` 在九包零残留；14 个聚合文件拆成 32 个动作文件；九包配置面（当时）汇到 `shared/config.ts` |
| Requirements | 2.1, 2.2, 2.3, 3.1, 3.4, 4.1, 4.4, 6.1, 6.3, 7.1, 7.2, 7.3, 7.4, 7.5, 12.1, 12.2, 12.4, 12.5, 15.1 |

**Responsibilities & Constraints**

- 批内五个提交，顺序固定（`NAME-6` 只在最后一个提交归零）：

| 提交 | 内容 | 归零判据 |
| --- | --- | --- |
| 2a `config` | 九包 `host/config.ts`（6 包）、`host/settings.ts`（`git-worktree`）→ `src/shared/config.ts`（当时落点）；包根改原样再导出 | 独立断言：每包 schema 定义点唯一 + 包根 `export { Config } from './shared/config.ts'`（当时；现行形态 `./behaviors/config.ts`） |
| 2b `behaviors` | `host/` 其余非动作文件 → `behaviors/`（保留 `balance/` / `usage/` / `core/` 二级目录） | `halves` 的 `NAME-6` 从 68 递减到「仅剩动作面」 |
| 2c `tools` | `dsh-cost-panel/tools.ts`（2）、`dsh-figma-mcp/tool-registry.ts`（6）+ `tool-map.ts` → `tools/shared/`、`dsh-git-worktree/tools.ts`（3）→ 11 个动作文件 + `tools/index.ts` | `faces` 的 `PKG-7` 工具面 = 0 |
| 2d `commands` | `git-worktree/commands.ts`（1）、`open-in-editor/commands.ts`（2）→ 3 个动作文件 + `commands/index.ts` | `faces` 的 `PKG-7` 命令面 = 0 |
| 2e `routes` | 6 个 `routes.ts` + `voice-endpoint.ts` + `host-events.ts` 的路由部分 → 18 个动作文件 + `routes/index.ts`；`host-events.ts` 的订阅部分留 `behaviors/` | `halves` 的 `NAME-6` = 0；`faces` 的 `PKG-7` 路由面 = 0 |

- 32 个动作文件的命名取动作 id 的 kebab 形态：工具按工具名（`session_usage` → `session-usage.ts`），路由按 `path` 末段（`GIT_WORKTREE_API.manage` → `manage.ts`），命令按命令名去命名空间前缀。
- `session-notification/src/host/host-events.ts` 是一文件两职：`KIND_ENDPOINT_PATH` 路由 → `routes/kind.ts`，事件订阅与 `webServer` 结构视图留 `behaviors/host-events.ts`。
- `src/index.ts` 的导入来源改写：`./host/x.ts` → `./<面>/index.ts`（注册单元）或 `./behaviors/x.ts`（服务工厂）或 `./shared/config.ts`（`Config`，当时；schema 现已落 `./behaviors/config.ts`）。

**Contracts**：Batch [x]

- 前置条件：批 1 与批 1.5 已收口（共享库导出面稳定、`/client` 出口的符号集合不变）。
- 后置条件：`halves` 的 `NAME-6` 一级目录 = 0；`faces` 的 `PKG-7` = 0；`halves` 的 `PKG-1` 保持 0；`faces` 的面 barrel 互引 = 0。
- 不变量：`TYPE-6` 全程 0（`src/index.ts` 不是面目录，可自由 import 各面；面与面之间不互引）；每个动作文件恰含一个动作定义；面 `index.ts` 的导入集合 = 该面动作文件集合。

### 7.3 迁移批 3：client 侧面收口

#### ClientRootRelocation + FacadeTrim + ContractRegistration

| 字段 | 细节 |
| --- | --- |
| Intent | 九包 `client/` 根只剩 `index.ts`；文案进 `i18n/`；两个契约文件进 `contracts/`；五处门面越界导出移出（共享库 `client/` 的 9 个根文件由批 1.5 归位，不在本批） |
| Requirements | 3.2, 3.4, 4.1, 4.3, 5.1, 5.2, 5.3, 5.4, 5.5, 8.1, 8.2, 8.3, 8.4, 10.1, 14.2 |

**Responsibilities & Constraints**

- `client/locales.ts → client/i18n/index.ts`（9 包），`NS` 取值逐字不变、与 `cordis.patch.yml` 条目 id 同值。
- `client/{slot-contract.ts,css-modules.d.ts} → client/contracts/`（9 包 / 8 包），文件内容不改。
- 其余 client 根文件按 §4.2 落点表 + §4.3 四条规则归位，组件与其同名 `.module.css` 成对移动。
- 五处门面越界导出：`CONFIG_DEFAULTS`（figma-mcp）随 `Config` 留 `shared/config.ts` 且**不再**从包入口导出；`SETTINGS_NS` 落 `src/shared/`；`buildWorktreeInstruction` 落 `src/behaviors/`。四处移出后，本包用例对包入口的导入改为新落点。
- 本批**不含**判定路径与条款登记项：它们整批移到批 3.5（§7.6 的 `GatePathFix`），以免稀释本批的完成标志。

**Contracts**：Batch [x]

- 前置条件：批 2 已收口，且批 1.5 已把共享库 9 条归零。
- 后置条件：`faces` 的 `PKG-3` 根文件九包部分 63 → 0；共享库 9 已在批 1.5 归零，合计 72 → 0；门面白名单 = 0（自 5）；`client/` 二级目录 = 0。
- 不变量：`I18N-1` 的 `NS` 三处同值不变；`checkSlots` 对 `slot-contract.ts` 的豁免仍然成立（`endsWith('/slot-contract.ts')`）；`TYPE-6` 保持 0。

### 7.4 迁移批 4：样式归零

#### StyleConsolidation

| 字段 | 细节 |
| --- | --- |
| Intent | 四种样式形态收敛到 `.module.css` 一种 |
| Requirements | 9.1, 9.2, 9.3, 9.4, 9.5, 9.6 |

**Responsibilities & Constraints**

- 5 处运行期注入改写为静态 `.module.css` + 静态选择器门控（根元素属性开关、属性选择器兜底），运行期不再拼 CSS 文本。
- `cost-panel/src/client/components/panels/styles.ts`（399 行静态内联样式对象）改写为 `.module.css` 类名，消费组件改用类名引用。
- 2 处副作用导入改具名导入并改用类名映射。
- 改写断言样式注入的用例（`ui-plus` 的 `smoke.spec.ts` 引 `STYLE_TAG_ID`、`git-worktree` 的 `select-css.spec.ts` 读 `.module.css` 文本）；需要 CSS Modules 走 Vite 管线的包在 `vitest.config.ts` 传 `inline`。

**Contracts**：Batch [x]

- 前置条件：`inline` 接缝已由上游落地且批 0 复核通过（否则本批断言无法成立；前置阻塞未解除则本批不启动）。
- 后置条件：`styles` 段的形态一至三全部 0（运行期注入自 5）；非 module CSS 仍 0；`styles/` 目录仍 0。按条款编号锚定而不是按形态计数，批 6 增第五类形态后这句仍然成立。
- 批内四个提交（`git-worktree` / `open-in-editor` / `ui-plus` / `cost-panel`）按**包**分界，互不触碰对方文件，因此可并行；它们共用 `StyleConsolidation` 这一组件名，但边界按包实例化为 `StyleConsolidation(git-worktree)` 等。
- 不变量：每个组件与其 `.module.css` 同名同目录；不新引入 `!important`。

### 7.5 迁移批 5：收尾与路径同步

#### TestMirrorSync 收尾 + AnnotationSync + GatePathFix

| 字段 | 细节 |
| --- | --- |
| Intent | `tests/` 镜像零残留、`@module` 零 `host` 残留、文档与判定路径同步 |
| Requirements | 11.1, 11.2, 11.3, 11.4, 14.1, 14.3, 14.4, 14.5 |

**Responsibilities & Constraints**
- 复核 `tests/` 一级目录集合 = 各包 `src/` 一级目录集合 ∪ `{stubs}`；跨面留根用例按 `TEST-8` 复判。
- `docs/limits/{cost-panel,git-worktree}.md` 的 5 处 `src/host/` 路径替换为目标路径。
- `@module` 全量核查：含 `host` 段的标签 0 个；`/client/locales` 形态 0 个。
- `checkLocales` 删掉旧路径探测分支（双口径只保留一个提交周期）。

**Contracts**：Batch [x]

- 前置条件：批 2–批 4 已收口。
- 后置条件：`TEST-1` = 0 且 `TEST-8` 命中数不因迁移新增；三项无门禁断言全过。
- 不变量：`@module` 标签形态正确且无 `host` 残留；标签**总数会因搬迁而增加**（动作拆分新建 32 个动作文件 + 12 个面清单，删除 14 个聚合文件，净增约 30），断言取「每个 `src/**/*.ts(x)` 都有标签」而不是「总数不变」；`docs/limits` 三节结构不变。

### 7.6 注释与判定路径

#### AnnotationSync

`@module <包名>/<面>/<模块>` 的改写是 `git mv` 的伴随动作，不是独立批：每搬一个文件，同一提交内改它的标签。面取值来自目标一级目录（`client` / `tools` / `commands` / `routes` / `behaviors` / `shared`，共享库取 `node` / `client`）；模块为相对 `src/` 去掉扩展名的路径。

#### GatePathFix（批 3.5：判定路径与登记项修正）

本批是**独立批**，与任何读数归零判据无关：它只改「判定器读哪个路径」的常量与条款里的登记项，**本批自身不改任何判据逻辑**——`checkLocales` 的匹配规则、`R-2-CM-SHARE-2` 的判定方式在本批内一个字不动，因此批前批后 `check:repo` 读数完全相同。任务 6.4 对 `checkLocales` 判据逻辑的扩宽不属本批，见 §2.1 ②。

两处改动的共同形态：**先探测、再改、再负例确认**。

| 位置 | 改动 | 负例（确认仍在判） |
| --- | --- | --- |
| `scripts/check-repo.mjs` 的 `checkLocales` | 只改取文件路径的常量：`src/client/locales.ts` → `src/client/i18n/index.ts`（过渡期两处都探），判据逻辑不动 | 把某包 `NS` 改成与 patch 条目 id 不同的值 → 期望 `R-1-CL-I18N-1` 一条 |
| `docs/standards/2-common-跨包共享与复制.md` 的 `R-2-CM-SHARE-2` | 两条登记路径与伴随断言的路径字样改 `src/client/contracts/...`，两栏理由与判定方式不动（条款正文变更，已在 §1.2 显式登记为唯一例外） | 人工核验：登记路径与仓内实际文件逐一对应 |

- 前置条件：批 3 已收口（`i18n/index.ts` 与 `contracts/` 已落位）。
- 后置条件：`checkLocales` 在新路径上仍能命中负例；`SHARE-2` 两条登记路径与仓内实际文件逐一对应。
- 不变量：**本批不改变任何子段读数**（这正是它不参与读数归零判据的原因）；`checkSlots` 对 `slot-contract.ts` 的豁免（`endsWith('/slot-contract.ts')`）仍然成立。

### 7.7 批 6：内联样式回归守护

#### InlineStyleLint

**Intent**：让 `R-1-CL-I18N-5` 的两半各有判据落地，使批 4 的样式归零结果不再只靠一次性断言取证。

**Contracts**：Batch [x]

- 静态行内样式对象由 `pnpm lint` 的 `dsh(no-inline-style)` 判：规则只报「`style` 对象字面量里属性值**全部**是字面量」的情形，含标识符、成员访问、条件表达式、调用、模板字面量或二元运算的动态数值一律放行。
- `!important` 由 `checkStyles` 的第五类形态判，**不进 oxlint**：oxlint 不解析 `.css`，在 lint 侧新增该规则只会得到一条名为规则实为空壳的东西。该形态剥掉块注释后逐 `.module.css` 扫 `!important`，报文件、不带行号，同一文件内多处也只报 1 条。
- 前置条件：批 4 已把静态样式对象改写为 `.module.css`，否则 `dsh(no-inline-style)` 一落地即满屏红。
- 后置条件：`pnpm lint` 与 `node scripts/check-repo.mjs styles` 均零报；两处判据的负例各自可红（注入一条 → 恰 1 条 → 还原）；落地后按「新鲜」判据重发 §9.4 的全量证据。
- 不变量：判据不扩大——`style={CONST_OBJECT}` 变量引用、一元负号字面量、JSX 字符串属性形态不在判定面内；已知边界与实测读数写在 `R-1-CL-I18N-5` 的「实测依据」段。

## 8. Error Handling

- **`git mv` 目标已存在**：先确认目标路径不在本次迁移的写入清单内；冲突则停下报出两条路径，不做「删 + 建」绕过（会丢历史）。
- **导入路径批量替换漏改**：由 `pnpm -r typecheck` 兜底（`include` 覆盖 `src` 与 `tests`），报出即在该批内修完，不把断链留到下一批。
- **路径深度越限（第 7 段）**：`pnpm lint` 的 `max-path-depth` 当场报出；处置是把该文件上提一层或收窄上层目录名，不新建更深层级。
- **判据读数与 §3.3 基线不符**：先判「判据是否写错」，再判「仓库是否有债」——上游明确要求读数不符即视为判据错，不得解释为存量问题。
- **上游 `spec-gate-faces` 在本 feature 执行期间落地**：`barrel` / `faces` / `styles` 段从「不存在」变为「存在」，批 0 与两处判定路径先做存在性探测，已存在则只做等价性复核，不重写。
- **批 4 断言用例改写后仍依赖运行期注入**：视为该批未完成，不通过调整断言放宽来「让它绿」。
- **`SHARE-2` 登记改动超出路径字样**：立即停手并上报（属条款正文的实质变更，需作者确认）。

## 9. Testing Strategy

### 9.1 逐批断链与回归

- **每批结束**：`pnpm -r typecheck` 全绿（唯一断链判据）。
- **批 1.5 / 批 2 / 批 3 结束**：受影响包的 `pnpm -C packages/<pkg> test` 全绿（批 1.5 跑 `pnpm -C packages/dsh-plugin-shared test`；十个包覆盖；`-- <name>` 过滤不生效，恒跑全包）。
- **批 4 结束**：四个改过样式的包测试全绿（`git-worktree` / `open-in-editor` / `ui-plus` / `cost-panel`）。
- **批 6 结束**：`pnpm lint` 零报（含 `dsh(no-inline-style)` 零命中）、`node scripts/check-repo.mjs styles` 五类形态零条、`dsh-cost-panel` 包测试全绿。

### 9.2 门禁读数验证

- 每批结束跑一次 `node scripts/check-repo.mjs <该批相关段>`，只回退出码与该批子段计数（不出全文）。
- 读数必须与 §3.3 的「归零批」列逐项相符：该批前是基线值，该批后是 0；其它子段不得由 0 变红。
- **子项计数从当批自建日志现算**，命令形态固定为：

```
grep -cE '^[^:]+(:[0-9]+)?: <条款编号>: ' logs/spec-src-faces-batch<N>.log
```

- 匹配式里的 `(:[0-9]+)?` 不可省：带行号的条目（如 `styles` 的运行期注入按 `<文件>:<行>: <条款>: <消息>` 报）用 `[^:]*` 会被整条漏计。
- **不新增 `report.mjs` 聚合输出**：理由是本 feature 不改该文件（它的交付面属上游），因此子项计数一律从**本 feature 当批自建的**日志现算。上游 `logs/spec-gate-faces-negative.log` 是迁移前的一次性基线证据，只作对照，**不能用来断言本 feature 的归零**——它记录的是迁移前的红面，且含 27 条人为注入的负例明细，同编号计数已被污染。

### 9.3 五项无门禁断言的取证方式

其中前三项是 §3.3 末段点名的无门禁落差面（`Config` 落点 / `@module` 标签 / `docs/limits` 路径），后两项是迁移期的收尾断言；第 1–4 项没有任何门禁覆盖，第 5 项保留「`styles.ts` 不存在」这一文件级判据、其静态字面量侧另由批 6 的 `dsh(no-inline-style)` 守。五项都须显式断言，并入收口命令：

| 断言 | 形态 | 期望 |
| --- | --- | --- |
| `Config` 落点唯一 | 每包 `src/**` 内 `z.object(` 出现在 `src/behaviors/config.ts` 之外的文件 | 0 个文件（9 个插件包逐一核） |
| 包根原样再导出 | 每包 `src/index.ts` 含 `export { Config } from './behaviors/config.ts'` | 9 个插件包全中（`dsh-plugin-shared` 不是插件包，无 `Config`） |
| `@module` 无 `host` 残留 | `grep -rE '@module [^ ]+/host/' packages/*/src` | 0 行 |
| `docs/limits` 路径同步 | `grep -rn 'src/host' docs/limits/` | 0 行 |
| 内联样式对象归零 | `cost-panel/src/client/components/panels/styles.ts` 不存在；该包 `style={{` 的静态字面量侧由 `dsh(no-inline-style)` 守（§7.7） | 文件不存在 |

### 9.4 收口验收（一次全量）

```bash
pnpm check:all > logs/spec-src-faces-check-all.log 2>&1; RC=$?
# 9.3 的五项断言 → logs/spec-src-faces-assert.log；逐项计数汇总
# stdout 只回：九项门禁逐项 RC、五项断言逐项 RC、末行 验证证据 行
```

- 输出 ≤40 行、必须带退出码；门禁全文落盘，命令本身只回退出码与尾部。
- 末行形态：`验证证据：logs/spec-src-faces-check-all.log ｜ RC=<n> ｜ 失败清单=<...>`。
- 同一 feature 生命周期内只跑一次全量；`kiro-review` / `kiro-validate-impl` / `kiro-verify-completion` 读同一份落盘证据，不重跑。

### 9.5 启动冒烟（不进 `check:all`）

```bash
pnpm smoke
```

`scripts/smoke.mjs` 在临时 `DSH_HOME` 下建 profile、把九个插件 bundle 挂进去、真 boot 一次 web 服务，六步断言：产物齐全 → profile 就绪 → bundle 挂载 → 组合树含全部条目 → 服务打印 URL 且零未激活条目 → 根路径可达。

- **判据落在「零未激活条目」而不是「能启动」**：dsh 对插件 import 失败只降级为 `dsh: warning: N entry did not activate` 与 `<包名>: failed to import`，服务照常起来、退出码照常 0。只断言「起来了」的冒烟对坏产物没有判别力（注入语法错误实测：退出码仍为 0，仅多两行 warning）。
- **不进 `check:all`**：它依赖仓外的 dsh 可执行文件，只装了本仓 node_modules 的环境没有它；九项门禁必须能在这样的环境里跑通。
- 前置：PATH 上有 dsh CLI、`lib/` 已构建。临时 profile 建在系统临时目录，结束即删，不写 `~/.dsh`。

## 10. 待裁决遗留点（需人拍板）

1. **共享库 `src/host/` 到底是 4 个还是 5 个 utils**：实测 `src/host/` 为 4 个文件（`error-message` / `http` / `loopback` / `text`），brief 与 `docs/todo` §10.2 都写「5 个」。第 5 个是版本常量工厂 `src/version.ts`。本设计取「4 个迁 + `version.ts` 留根」（与 `R-1-CM-NAME-6` 的共享库例外逐字一致）；备选是把 `version.ts` 一并移入 `src/host/`（条款同样允许，因为根文件白名单是上界）。需作者确认取哪一个。
2. **`R-2-CM-SHARE-2` 属条款正文**：本设计要在批 3.5 内改它的两条登记路径与伴随断言的路径字样（不改判定方式），并已在 §1.2 显式登记为「不改条款正文」的例外之一。这是规范变更流程内的改动（`docs/规范维护.md` §2），本设计只在执行清单里登记，**不自行置 approval 为真**；若作者不同意改条款，则替代方案是让两个契约文件留在 `client/` 根，但那会让 `PKG-3` 根文件白名单永久留 17 条红面（8 + 9），与「九项全绿」直接冲突——两条路不能同时成立，必须由人拍板。
3. **`TEST-8` 的半区名硬编码**：`checkTests` 用 `/(?:\.\.\/)+src\/(client|host)\//` 判留根用例的跨面属性，`host/` 退役后对四个 Node 面的导入失去判别力。实测**不产生红条目**（`src/index.ts` 兜底分支仍归 `host`，四个跨面留根用例仍计 2 档），因此不阻塞九项全绿；但它与 `locales` 段是同族静默弱化。修它属上游 `check-repo.mjs` 的判据面，本设计只登记不修。
4. **`fixture` 与 `helper` 型用例的镜像归属**：`TEST-7` 要求「只 import 单一面的落 `tests/<面>/`」，但若干 helper（如 `tests/client/helpers.ts`）不 import `src/`，按 `TEST-8` 应留根，按 `TEST-1` 又必须有一级目录镜像。现状它们放在 `tests/client/`。批 5 收尾时若出现判据互斥，按「`TEST-1` 的目录镜像优先、`TEST-7` 的归属判定用于 down 沉」处理并登记。
