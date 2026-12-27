# 需求文档

## 引言

本仓十个插件包的编译开关、构建配置与测试配置当前靠「逐字复制」维持一致，改一处口径需要改十处且漏改不报错。本 feature 把这三类配置收敛为单一真源（根 `tsconfig.base.json` 与两个共享工厂），并以一次独立提交落地全仓格式化基线，使 `pnpm check:repo` 的 `config` 段与 `pnpm fmt:check` 同时归零、后续改动的 diff 只反映语义变化。本 feature 不改变任何编译开关取值、不升级工具链、不改变包产物形态。

## 边界上下文

- **范围内**：仓库根 `tsconfig.base.json`；`scripts/lib/tsdown.base.ts` 与 `scripts/lib/vitest.base.ts` 两个共享工厂；十个包的 `tsconfig.json`、9 个插件包的 `tsdown.config.ts`、10 个包的 `vitest.config.ts` 改为引用真源并只传差异；全仓格式化基线。
- **范围外**：编译开关的取值变更（属条款变更）；`tsdown` / `vitest` / `lightningcss` 版本变更；包产物形态（`main` / `types` / `exports` / `files`）；`src/**` 与 `tests/**` 的代码重构；`.oxlintrc.json` 的规则集；`tsconfig.build.json` 的进一步收敛（需改 `R-1-CM-RT-11` 的根白名单，属条款变更流程）。
- **相邻期望**：`spec-standard-structure` 及之后四个 spec 的文件改动建立在本 feature 落地后的格式化基线上；本 feature 除了新增根 base 与两个工厂文件，不移动、不重命名任何既有文件路径。

## 需求

### 需求 1：编译开关的单一真源

**目标：** 作为插件维护者，我希望编译开关只在仓库根一处声明，以便改一处口径时不必改十处、也不会漏改一处而静默漂移。

#### 验收标准

1. 仓库根应当存在 `tsconfig.base.json`，并由它承载 `R-1-CM-RT-6` 固定集编译开关的全部声明。
2. 当维护者查看任一插件包的 `tsconfig.json` 时，该文件应当只含指向根 base 的 `extends` 与包级键，不含 `compilerOptions`。
3. 如果某个包的 `tsconfig.json` 不 `extends` 根 base，那么 `pnpm check:repo` 应当对该包报出 `R-1-CM-RT-3`。
4. 当改造完成后运行 `pnpm -r typecheck` 时，十个包应当全部退出码 0，且报错集合与改造前相同。
5. 在包内 `tsconfig.build.json` 持续存在的情况下，它应当仍以包内 `tsconfig.json` 为 `extends` 目标，从而间接继承根 base，且不新增第二个根级 tsconfig 文件。

### 需求 2：构建配置由共享工厂产出

**目标：** 作为插件维护者，我希望 `tsdown.config.ts` 只留下本包的差异参数，以便构建预设的变更只发生在一处。

#### 验收标准

1. 仓库应当存在 `scripts/lib/tsdown.base.ts`，并承载 tsdown 配置的唯一一份预设实现。
2. 当维护者查看任一插件包的 `tsdown.config.ts` 时，该文件应当只调用共享工厂并传入本包的包名，不含配置对象字面量、`defineConfig` 调用或插件实现。
3. 在 9 个插件包改造完成后，`pnpm check:repo` 应当对 `R-1-CM-RT-4` 零报错（由 9 处降为 0）。
4. 如果某个包的 `tsdown.config.ts` 再次自写完整配置，那么 `pnpm check:repo` 应当重新对该包报出 `R-1-CM-RT-4`。
5. 如果某个包的浏览器半区产物需要包名参与生成（bundle 标识、样式标签标识、纯度门名称），那么这些取值应当只由入参的包名一处派生，包内不得重复书写包名字面量。

### 需求 3：测试配置由共享工厂产出

**目标：** 作为插件维护者，我希望 `vitest.config.ts` 只留下本包的差异项，以便测试环境的预设不必在十个包里各维护一份。

#### 验收标准

1. 仓库应当存在 `scripts/lib/vitest.base.ts`，并承载 vitest 配置的唯一一份预设实现。
2. 当维护者查看任一包的 `vitest.config.ts` 时，该文件应当只调用共享工厂并传入本包的差异项（需要的替身集合、是否强制编译链内联），不含 `defineConfig` 调用与 resolver / alias 清单。
3. 改造完成后 `pnpm check:repo` 应当对 `R-1-CM-RT-5` 零报错（由 10 处降为 0）。
4. 当某个包的替身集合发生变化时，维护者应当只改该包 `vitest.config.ts` 的入参，不改共享工厂。
5. 当改造完成后运行 `pnpm -r test` 时，十个包应当退出码 0，失败数为 0。

### 需求 4：产物与测试结果等价

**目标：** 作为插件维护者，我希望配置来源的更换不产生任何产物或测试结果的变化，以便这次改造可以只凭 diff 审阅。

#### 验收标准

1. 当改造前后各运行一次 `pnpm -r build` 时，`packages/*/lib/` 的文件路径集合应当逐包相同。
2. 当改造前后各运行一次 `pnpm -r test` 时，各包的用例结果集合应当相同，失败数应当为 0。
3. 当改造完成后运行 `pnpm -r build` 时，退出码应当为 0，且客户端半区产物仍落在 `lib/client.js`、类型声明仍落在 `lib/types/`。
4. 如果某个包的产物文件清单出现增删，那么该差异应当被判定为超出本 feature 范围并回滚相应改动。

### 需求 5：格式化基线与提交边界

**目标：** 作为插件维护者，我希望仓库有一次性的格式化基线，以便此后每次提交的 diff 只反映语义改动。

#### 验收标准

1. 当维护者运行 `pnpm fmt:check` 时，应当零差异输出且退出码 0。
2. 全仓格式化应当以一次独立提交落地，该提交不得包含语义改动，也不得修改 `.oxfmtrc.json`。
3. 当对该格式化提交运行 `git show --name-status` 时，应当只出现已存在文件的 `M` 记录，不出现新增、删除或重命名。
4. 格式化的作用范围应当与 `pnpm fmt` 的定义一致（`packages` 与 `scripts` 两个目录），不得扩大到 `docs/`。
5. 当在该格式化提交上运行 `pnpm -r typecheck` 与 `pnpm -r test` 时，两者应当全绿。

### 需求 6：门禁读数与非回归

**目标：** 作为仓库维护者，我希望本 feature 只让 `config` 段归零，其余门禁读数一处不涨，以便审阅时能确认改动被限制在声明的边界内。

#### 验收标准

1. 当改造完成后运行 `pnpm check:repo` 时，`config` 段（`R-1-CM-RT-3` / `R-1-CM-RT-4` / `R-1-CM-RT-5`）应当零违规，全量读数应当按**开工前重采**的口径判：本轮生成期实测全量为 91 处（分段 `config` 30 / `imports` 40 / `tests` 11 / `halves` 4 / `deps` 1 / `locales` 2 / `slots` 3），`config` 段归零后全量为 61 处。执行期这两个数都会变，判据是「`config` 段 0 处 + 其余各段逐段不增」，不是某个写死的绝对值。
2. 当改造完成后运行 `pnpm check:repo` 时，其余各段的读数应当与改造前逐段相同，不得因本次改动上升。
3. 本 feature 不应当修改 `docs/standards/**`、`scripts/check-repo.mjs` 的判定逻辑与 `.oxlintrc.json` 的规则集。
4. 如果改造需要新增根级工作区依赖才能让共享工厂被配置加载器解析，那么该依赖应当只出现在根 `devDependencies`，不得进入任何包的 `dependencies`。
