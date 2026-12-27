# 调研日志：spec-standard-config-base

## 调研范围与方法

Discovery 类型：**轻量（扩展）**。本 feature 不引入新类库、不变更架构模式，只把既有 10 个包的配置复制收敛为单一真源，因此按 `design-discovery-light.md` 执行：扩展点分析 → 依赖检查 → 快速技术核实 → 集成风险评估。

调查手段全部是**只读实测**（读文件、跑判定器、跑格式检查），不使用推断：

| 调查项 | 手段 |
| --- | --- |
| 10 包三个配置文件的实际内容与差异 | 逐文件读取 + 归一化 diff（剥注释、把包名字面量替换为 `__ID__` 后逐对比） |
| 判定器的真实断言 | 读 `scripts/check-repo.mjs` 的 `config` 段实现 |
| 门禁读数、格式差异读数 | `node scripts/check-repo.mjs`、`oxfmt --check packages scripts`，全文落 `logs/` |
| 工具与依赖版本 | 读各包 `package.json` 与 `node_modules/*/package.json` |

## 关键发现

### F1 · 十个 `tsconfig.json` 的实质差异为零

10 份文件的 `compilerOptions` 逐字相同（14 个键），`include` 逐字相同（4 个 glob）。唯一的差别是**注释**（四种文案：中文「本插件含 host 半区…」、英文「Both halves live in this program…」、`ui-plus` 的 stub 版、以及 `git-worktree` / `plugin-shared` 的短版）。

**影响**：brief 的 Desired Outcome 写「包内差异（`rootDir` / `outDir` / `include` / `types`）」，实测不成立——`rootDir` / `outDir` 不在 `tsconfig.json` 里，而在 `tsconfig.build.json` 里；`types` 十个包都是 `["node"]`，不是差异项。设计按实测写：`tsconfig.json` 收敛为 `extends` + `include`，`include` 必须留包内（`include` 的路径按声明它的配置文件所在目录解析，放根 base 会指向仓库根的 `src/`，`tsc` 会报无输入）。

### F2 · 九个 `tsconfig.build.json` 内容相同

9 份内容一致（仅个别文件缺尾换行）：`extends` 包内 `tsconfig.json`，覆盖 `noEmit:false` / `declaration:true` / `emitDeclarationOnly:true` / `rootDir:"src"` / `outDir:"lib/types"`，`include` 只留 `src/**`。

**影响**：它天然满足 `R-1-CM-RT-3`（有 `extends`），且改造后间接继承根 base。它本身仍 9 份复制，但收敛它需要在仓库根新增第二个 tsconfig 文件，而 `R-1-CM-RT-11` 的根白名单只允许 `tsconfig.base.json` 一个——扩白名单属条款变更（roadmap 明确「不新增条款、不改判据」）。故本 feature **不收敛** `tsconfig.build.json`，并把它写进范围外。

### F3 · 九个 `tsdown.config.ts` 剥掉包名与注释后逐字相同

165–179 行；把 `@heavenzhen999/dsh-*` 与 `dsh-*:client-bundle-purity` 归一化、并删除注释行后，9 份文件**零差异**。

包名只出现在 4 处：`const ID`、纯度门插件 `name`、两处 `cssModulesPlugin('<short>')`。因此工厂的参数面只需**一个包名字符串**，其余全部是不变量。

**同时发现一个真实缺陷**：`packages/dsh-figma-mcp/tsdown.config.ts` 的纯度门 `name` 错挂（复制粘贴）。这不是要「顺手修」的无关改动，而是把重复字面量收敛为派生值的直接证据——工厂派生后该缺陷类别自动消失。

### F4 · 十个 `vitest.config.ts` 的差异面是「替身集合 + 编译链内联开关」

| 包 | 替身 alias | 编译链内联 | 备注 |
| --- | --- | --- | --- |
| `dsh-cost-panel` | ui-primitives / dsh-host-webserver / dsh-scope / dsh-timeout | 是 | `tests/stubs/` 有 4 个对应文件 |
| `dsh-figma-mcp` | ui-primitives / dsh-scope / dsh-timeout | 是 | |
| `dsh-git-worktree` | ui-primitives / dsh-scope / dsh-timeout | 是 | |
| `dsh-open-in-editor` | ui-primitives | 否 | |
| `dsh-plugin-shared` | ui-primitives | 否 | 源码直出包，无 `tsdown.config.ts` |
| `dsh-session-notification` | ui-primitives / dsh-host-webserver | 否 | `tests/stubs/` 另有 `fake-indexeddb.ts`，未被 alias |
| `dsh-ui-plus` | ui-primitives | 否 | |

共同不变量：`plugins: [tsconfigPaths()]`、`test.environment: 'node'`、`test.include: ['tests/**/*.spec.ts', 'tests/**/*.spec.tsx']`。

**影响**：brief 提到的「测试环境 `node` / `jsdom`」不是包间差异——十个包全部 `node`，jsdom 是 49 个测试文件用文件头注释 `// @vitest-environment jsdom` 逐文件切换。故工厂不设 `environment` 参数（不留投机参数）。

### F5 · 判定器的真实断言比条款宽松（判据落差）

`scripts/check-repo.mjs` 的 `config` 段实际只做三件事：

1. 根 `tsconfig.base.json` 存在（`R-1-CM-RT-3`）；
2. 每个 `packages/*/tsconfig.json` 的文本匹配 `/"extends"\s*:/`（`R-1-CM-RT-3`）；
3. 非共享包的 `tsdown.config.ts` 文本匹配 `/tsdown\.base/`（`R-1-CM-RT-4`）、每个包的 `vitest.config.ts` 文本匹配 `/vitest\.base/`（`R-1-CM-RT-5`）。

即：门禁只认「文件里有这个 token」，不认工厂路径、不认参数形态。**`R-1-CM-RT-6`（开关固定集、包内无覆盖）在整个 `scripts/` 里没有任何断言**。

**影响**：`R-1-CM-RT-6` 的零违规只能靠「根 base 是唯一声明点」这一静态事实承载，验收由 `R-1-CM-RT-3` 的 extends 断言 + `pnpm -r typecheck` 通过来代理。本 feature 不补该断言（roadmap：不补待落地门禁段、不改判据），但把它作为**已知判据落差**记录，供后续门禁批处理。

### F6 · `scripts/lib/*.ts` 不被任何 tsconfig 与 lint override 覆盖

- 根 `pnpm typecheck` = `pnpm -r typecheck`，只跑各包 `tsconfig.json`，`scripts/` 不在任何 `include` 里。
- `.oxlintrc.json` 的 `no-var` / `eqeqeq` / `no-unused-vars` override 只覆盖 `packages/*/{src,tests}/**` 与 `scripts/**/*.mjs`，`.ts` 工厂不在其中；但全局的 `dsh/*` 规则（`no-any`、`no-default-export`、`no-plan-coordinate` 等）**覆盖**它。
- `no-default-export` 对 `/\.config\.(ts|mjs)$/` 文件名豁免——所以包内 `tsdown.config.ts` / `vitest.config.ts` 可以继续默认导出，而 `scripts/lib/tsdown.base.ts` 必须**具名导出**。
- `R-1-CM-RT-13` 的检查器 `walk(scripts, p => p.endsWith('.mjs'))` 只看 `.mjs`，故 `scripts/lib/*.ts` 不会触发它。

**影响**：工厂文件名与导出形态被这三条约束钉死：`scripts/lib/tsdown.base.ts` / `scripts/lib/vitest.base.ts`（名字含 `tsdown.base` / `vitest.base`，满足 F5 的 token 断言）、具名导出、无 `any`、注释里不得出现计划坐标。

### F7 · 根作用域没有 `lightningcss` / `vite-tsconfig-paths` / `tsdown` / `vitest`

实测根 `node_modules/` 只有 `oxfmt` 与 `oxlint` 两个包（pnpm 严格隔离，根 `package.json` 的 `devDependencies` 也只有这两个）。而工厂要用的全部是这些包内的依赖：

| 包 | `tsdown` | `vitest` | `vite-tsconfig-paths` | `lightningcss` |
| --- | --- | --- | --- | --- |
| 9 个插件包 | `0.22.2` | `^4.1.8` | `^6.1.1` | `1.32.0` |
| `dsh-plugin-shared` | — | `^4.1.8` | `^6.1.1` | — |

**影响（本 feature 的最大技术风险）**：`scripts/lib/*.base.ts` 里的裸 import 最终由**配置加载器的打包/外置行为**决定解析起点。若加载器把工厂源码内联进 bundle，解析起点是 `scripts/lib/`（根作用域，缺依赖 → 失败）；若外置并在包目录落地临时文件，解析起点是包目录（依赖齐备 → 成功）。两种行为在 `tsdown` 0.22 与 `vite` 4 上都无法靠读文档确定，**必须实测**。

因此设计把「spike 先行 + 依赖落点梯子」写成首个可执行任务：先在一个 pilot 包上验证，只有 F1（零依赖改动）不成立时才升级到 F2（根 `devDependencies` 补 `lightningcss` 等，锁定与包内同版本）。

## 决策记录

| # | 决策 | 理由 | 被否决的替代 |
| --- | --- | --- | --- |
| D1 | 工厂放 `scripts/lib/`，不新建 workspace 包 | `dsh-plugin-shared` 受 `R-2-CM-PKG-2` 约束（源码直出包不得有 `tsdown.config.ts` / `lib/`），且 `R-1-CM-NAME-6` 只允许 `src/` 下出现 `client` / `host` / `shared` 三个目录，工厂无处安放；`scripts/lib/` 是 `R-1-CM-RT-13` 已声明的共享模块落点 | 新建 `packages/dsh-build-config` 包（破 PKG 条款且引入第十一个包）；放仓库根（`R-1-CM-RT-11` 白名单不允许） |
| D2 | `tsdown` 工厂只收一个包名参数 | 实测九份文件除包名外逐字相同；包名派生 short 名后，纯度门与样式作用域的重复字面量一并消失（F3 的错挂缺陷类别被根除） | 分别传 `id` / `shortName`（保留两个可漂移的入参） |
| D3 | `vitest` 工厂收「替身清单 + 内联开关」两个差异项，不设 `environment` / `include` 参数 | 实测这两项零差异（F4）；`environment` 全 `node`，jsdom 由文件头注释逐文件切换 | 把 `environment` 做成参数（为不存在的差异留投机参数） |
| D4 | `tsconfig.build.json` 不收敛 | 收敛需新增第二个根级 tsconfig，撞 `R-1-CM-RT-11` 白名单，属条款变更（F2） | 抽 `tsconfig.build.base.json`（越界） |
| D6 | 不给 `scripts/lib/*.ts` 新增单测宿主 | 现有测试宿主是各包 `vitest`（`pnpm -r test`），`scripts/` 无测试宿主；为它新建宿主需要新增仓库级测试入口（属工具链扩张）。验证改由门禁 + 构建 + 既有全量测试承载 | 在根新建 vitest 工程（超出「只产出配置」的边界） |
| D7 | 格式化提交排在语义改造**之前** | 格式化先行后，后续三个提交的 diff 全是语义改动，直接满足「此后 diff 只反映语义」的目标；反过来做会让语义提交先落进未格式化的文件、再被格式化提交二次触碰 | 格式化放最后（同一批文件被两个提交重复触碰） |

## 集成风险与缓解

| 风险 | 触发条件 | 缓解 |
| --- | --- | --- |
| R1 配置加载器无法解析 `scripts/lib/*.base.ts` | spike 失败 | 依赖落点梯子 F1 → F2（根 `devDependencies` 补 `lightningcss` / `vite-tsconfig-paths` / `tsdown` / `vitest`，版本与包内一致） |
| R2 格式化提交混入语义变化 | oxfmt 改引号、拆长行 | 该提交上跑 `pnpm -r typecheck && pnpm -r test`；不改 `.oxfmtrc.json` / `package.json`；文件名全为 `M` |
| R3 产物基线丢失 | `lib/` 被 `.gitignore` 兜底，改造前未采集 | 首个任务先 build 一次并把文件清单 + 大小落 `logs/` |
| R4 注释搬迁丢失「为什么」 | 包内注释被单行调用替换 | 理由集中进工厂文件头；旧注释里的计划坐标引用（如「见 03 票 §3.6」）随复制一并消除，符合 `R-1-CM-DOC-2` |
| R5 派生的 short 名与旧字面量不一致 | 派生规则写错 | 派生规则由 `lastIndexOf('/')` 定义；spike 任务逐包比对「派生值 vs 旧字面量」全等 |

## 咨询过的技能与指引

- `kiro-heaven-custom`（本仓覆盖层，先加载）：EARS 中文触发词、验收命令形态（≤40 行 + 退出码、门禁类全文落盘）、判定器干跑预演。
- `kiro-spec-design` + `.kiro/settings/rules/` 的 `design-principles.md` / `design-discovery-light.md` / `design-synthesis.md` / `design-review-gate.md`。
- steering：`.kiro/steering/roadmap.md`（Overview / Approach Decision / Constraints / Boundary Strategy）。本仓 steering 目录目前只有 roadmap 一份，`product.md` / `tech.md` / `structure.md` 缺失，设计以 `docs/standards/` 与 `docs/门禁规范.md` 作为等价真源（见下节）。

## 设计综合（synthesis）

1. **泛化**：十个包的「配置风格」是同一能力（声明式预设 + 实例参数）的十份复制。设计的是该能力本身——预设入工厂、实例只留参数——而不是十个各自的配置文件。
2. **自建 vs 采纳**：本问题是仓库内单一真源问题，没有可采纳的外部方案（`tsconfig` 的 `extends` 数组已能表达继承，无需自建；`tsdown` / `vitest` 均无官方共享预设机制，必须自建两个薄工厂）。自建范围被压到最小：一个 JSON + 两个只做「常量 + 一次派生」的函数，不引入抽象层。
3. **简化**：不给工厂加「半区开关」（`both` / `nodeOnly` / `clientOnly`）——实测九个包都同时产出两个半区，没有第二份形态；不加 `environment` / `include` / `minify` 等零差异参数；`tsdown` 工厂不处理「无产物包」——`dsh-plugin-shared` 直接没有该文件，比加 `mode: 'shared'` 更简单。
