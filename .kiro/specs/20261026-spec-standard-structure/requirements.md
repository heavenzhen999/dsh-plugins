# 需求文档

## 引言

本仓十个插件包在目录形态上与 `docs/standards/` 的三层规范存在四类可度量的偏差：深层 `index.ts` 充当聚合导出、`src/` 根堆了入口常量以外的业务模块、某个包的版本常量落在 client 半区、测试文件留在 `tests/` 根却只 import 一个半区。四类偏差的共同后果是「按名字找文件」失效：调用方看不出真正实现在哪个文件，读者判断不出哪个是入口，`tests/` 的目录结构也不再反映覆盖率落在哪一侧。

本 feature 把这四类偏差逐目录裁决后清零：深层 barrel 要么删除并改写调用点、要么把实现下沉到具体文件名；`figma-mcp` 的 `src/` 根只剩两个入口常量；`open-in-editor` 补齐 `src/version.ts` 并让五处版本 lockstep 点位同值；`tests/` 根只保留「横跨两个半区」与「零 `src/` 导入」两类 spec。本 feature 只动文件路径、目录形态与版本常量落点，不动编译/构建/测试配置文件，不改任何文件名形态。

## 边界上下文

- **范围内**：`packages/dsh-cost-panel/src/host/{balance,usage}/` 两个深层 barrel 的处置与调用点改写；`packages/dsh-figma-mcp/src/` 两个根文件的半区落位与技能正文路径的解析方式；`packages/dsh-open-in-editor` 的版本常量落点与其五处 lockstep 点位；十个包 `tests/**` 中应下沉的 spec 与它们的 import 改写。
- **范围外**：`src/client/` 二级目录的重新划分（`settings/` `panels/` `components/` 等落点表由 `R-2-CM-PKG-3` 管，本次不动）；文件与目录的改名（属另一类形态问题）；`tsconfig` / `tsdown` / `vitest` 三类配置文件的内容（上游 `spec-standard-config-base` 的范围）；`历史计划归档` 与 `docs/limits/**` 的正文；对 `scripts/check-repo.mjs` 判定逻辑或 `docs/standards/**` 条款的任何修改。
- **相邻期望**：`spec-standard-config-base` 先落地（格式化基线与配置单一真源）；`spec-standard-comments` 与 `spec-standard-types` 依赖本 feature 结束后的文件路径稳定，因此本 feature 之后不得再有路径搬移。上游 `spec-standard-config-base` 的提交序列 A–E 已完成，本 feature 的提交序列从它之后开始编号，不复用、不重排它的字母编号。

## 需求

### 需求 1：深层 barrel 不再作为聚合入口

**目标：** 作为插件维护者，我希望深层目录不再用 `index.ts` 聚合导出，以便调用方直接看出实现在哪个文件、新增模块时不必维护第二份导出清单。

#### 验收标准

1. 当本 feature 完成后运行 `pnpm check:repo` 的 `halves` 段时，`R-1-CM-NAME-5` 应当零命中（由 2 处降为 0）。
2. 当维护者查看 `packages/dsh-cost-panel/src/host/balance/` 时，该目录应当只剩具体实现文件，不再有以 `index.ts` 充当聚合导出的文件。
3. 当维护者查看 `packages/dsh-cost-panel/src/host/usage/` 时，读数装配入口应当落在一个以具体文件名命名的文件里，该目录不再有 `index.ts`。
4. 当调用方需要使用 `balance/` 目录内的任何符号时，它应当直接 import 具体实现文件，不经过任何聚合入口。
5. 在读数装配入口的落点从 `index.ts` 换到具体文件名的整个过程中，它导出的装配函数与两个投影类型应当保持既有签名与既有行为（订阅 `session/event`、拿不到 live 会话时降级为空数组、不落盘、不发网络请求）。
6. 当读数装配相关的类型在别处被引用时，调用方应当按符号所属文件分别 import（装配入口一个文件、读数索引一个文件、事件源一个文件），不得依赖某个文件把三者合并导出。
7. 如果 `packages/*/src/host/**` 下再次出现以 `index.ts` 聚合导出的目录，那么 `pnpm check:repo` 应当重新对该路径报出 `R-1-CM-NAME-5`。

### 需求 2：`figma-mcp` 的 `src/` 根只留两个入口常量

**目标：** 作为插件维护者，我希望包的 `src/` 根只剩入口与版本常量，以便读者一眼判断入口在哪、业务模块在哪一侧。

#### 验收标准

1. 当本 feature 完成后，`packages/dsh-figma-mcp/src/` 根应当只剩 `index.ts` 与 `version.ts` 两个源码文件。
2. 当本 feature 完成后运行 `pnpm check:repo` 的 `halves` 段时，`R-1-CM-RT-14` 应当零命中（由 2 处降为 0）。
3. 当维护者查看随包技能（读包内 `SKILL.md` 并向宿主注册 provider）的实现时，它应当位于 host 半区，client 半区不得引用它。
4. 当维护者查看宿主技能契约的镜像与形状校验时，它应当与技能提供方同处 host 半区，不得进入 `src/shared/`（`src/shared/` 只放两侧共用的类型与常量，不放运行期校验逻辑）。
5. 当技能 provider 在两种布局下运行时（源码布局由测试宿主直接加载、编译产物布局由 `lib/index.js` 加载），它都应当读到包根那份 `SKILL.md` 的正文与 frontmatter。
6. 当维护者只看技能提供方自身时，它不应当硬编码「文件位于包根下一级」这一相对深度；正文位置应当由调用它的入口模块给出。
7. 在技能提供方迁入 host 半区的过程中，它的对外行为应当不变：`list` 恒返回单候选（`source` 为 `bundled`、`rank` 为 600）、`get` 返回剥离 frontmatter 的正文、读不到文件时抛带绝对路径的错误。
8. 如果 `src/` 根再次出现第三个源码文件，那么 `pnpm check:repo` 应当重新报出 `R-1-CM-RT-14`。

### 需求 3：`open-in-editor` 的版本常量落到 `src/` 根

**目标：** 作为插件维护者，我希望版本常量与其它九个包同形同落点，以便升版时按同一份清单核对、不必记特例。

#### 验收标准

1. `packages/dsh-open-in-editor/src/version.ts` 应当存在，并携带与 `package.json` 的 `version` 同值的版本常量。
2. 当维护者查找版本常量时，它应当位于 `src/` 根，不再位于 `client/` 半区（入口级常量不属于任何半区）。
3. 当设置卡渲染展示名与版本号时，它应当从 `src/version.ts` 取值，且展示结果与改动前一致。
4. 版本号的五处 lockstep 点位应当同值：`package.json` 的 `version`、`src/version.ts` 的版本常量、版本测试的断言、包 `README.md` 的版本 blockquote、`docs/limits/open-in-editor.md` 的版本 blockquote。
5. 当版本测试被重指后，它应当仍断言三条：版本常量与 `package.json` 一致、短名等于包名去 scope、版本字面量回归。
6. 当本 feature 完成后运行 `node scripts/check-repo.mjs deps` 时，`R-2-CM-DEP-2` 应当零命中（由 1 处降为 0）。
7. 在版本号取值不变（仍为 `0.9.1`）的期间，包 `README.md` 与 `docs/limits/open-in-editor.md` 的正文内容应当一字不变。

### 需求 4：测试归属以 import 为准下沉

**目标：** 作为插件维护者，我希望 `tests/` 的目录结构与 spec 实际 import 的源码半区一致，以便目录结构能反映覆盖率落在哪一侧、新增 spec 时知道该放哪里。

#### 验收标准

1. 当某个 spec 只 import 单一半区的源码时，它应当位于 `tests/<half>/` 下；该半区有 feature 子目录时应当继续下沉到同名子目录。
2. 当某个 spec 只 import `src/client/<feature>/` 的源码时，它应当位于 `tests/client/<feature>/` 下。
3. 当某个 spec 的 import 横跨两个半区、或完全不 import `src/` 的源码时，它应当允许留在 `tests/` 根。
4. 在只 import `src/shared/` 或只 import `src/version.ts` 的情况下，该 spec 应当按「零半区归属」处置，可以留在 `tests/` 根（`src/shared/` 与 `src/version.ts` 不计入归属判定）。
5. 当某个 spec 被搬到新目录时，它内部所有相对 import（含 mock 目标与动态 import）应当同步改写，且该包 `pnpm -C packages/<pkg> test` 的用例数与通过数应当与搬移前相同。
6. 当本 feature 完成后，`tests/` 下不应当出现 `src/` 里不存在的目录（`stubs/` 除外）。
7. 当按 `R-1-CM-TEST-7` 的四条规则重算本 feature 涉及的 spec（改造前留在 `tests/` 根的 36 个、被搬移的 14 个）的应落目录时，重算结果应当与它们实际所在的路径一致；该重算结果应当以逐 spec 的判定表留痕，而不是只凭 `tests` 段条数。
8. 当某个 spec 被搬移后，它的标题、断言、替身引用与用例语义应当一字不变（只改路径与相对 import）。
9. 当本 feature 完成后运行 `pnpm check:repo` 的 `tests` 段时，`R-1-CM-TEST-8` 应当零命中（由 11 处降为 0）：该段判定器认 `(?:\.\./)+src/(client|host)/` 形态的相对 import 并把 `src/index.ts` 计为 host 半区，故它对本 feature 的搬迁范围有完整判别力；这 11 处全部落在需求 4.7 与附 D 的搬迁清单内。

### 需求 5：搬移纪律与非回归

**目标：** 作为仓库维护者，我希望这次形态收敛不改变任何运行时行为、不越界改判据，以便审阅时能确认改动被限制在声明的边界内，并按 diff 逐个回滚。

#### 验收标准

1. 当搬移任何源码或测试文件时，应当使用 `git mv` 以保留文件历史。
2. 当本 feature 完成后运行 `pnpm -r typecheck` 时，十个包应当退出码为 0（断链的权威判据）。
3. 当本 feature 完成后运行 `pnpm check:repo` 时，`halves` 段、`deps` 段与 `tests` 段应当归零，其余各段读数不得上升。
4. 本 feature 不应当修改 `tsconfig.base.json`、任一包的 `tsconfig.json` / `tsdown.config.ts` / `vitest.config.ts`，也不应当修改 `docs/standards/**`、`scripts/check-repo.mjs` 的判定逻辑与 `.oxlintrc.json` 的规则集。
5. 当某条验收命令运行时，它的输出不应当超过 40 行且应当带退出码；门禁类命令应当全文落盘，终端只回退出码与尾部。
6. 如果某个包的 `lib/` 产物文件清单出现增删，那么该差异应当被判为超出本 feature 范围并回滚相应改动。
7. 当本 feature 的每一条验收命令跑完后，`tests/` 根上 spec 的归属判定表应当与设计文档给出的期望表逐行一致。
