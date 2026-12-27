# 实现计划：spec-standard-config-base

> **提交切分**以 `design.md` → `System Flows` → 「提交切分流程」为准：A 格式化 only、B 两个工厂与 pilot 包、C 根 base 与八包 `tsconfig.json`、D 其余 6 包 `tsdown.config.ts`、E 其余 7 包 `vitest.config.ts`、F 全量门禁与等价性复核。
>
> **验收命令口径**（`docs/门禁规范.md` §2 / §4）：每条命令输出 ≤ 40 行且必须以退出码结尾；门禁类命令全文落 `logs/<命令名>.log`，终端只回退出码与尾部 10 行。
>
> **`check:repo` 的退出码口径**：本 feature 完成前后仓库仍有 61 处其它六段的存量违规（按开工前重采值相应换算：本轮生成期实测全量 91、`config` 30），故 `pnpm check:repo` 的退出码**始终为 1**、`pnpm check:all` 也**仍是红**。判定口径是「分段读数 + 总读数」，不是退出码；唯一要求退出码 0 的门禁是 `pnpm fmt:check`。
>
> **安装**：装配只在 1.1 做一次 `pnpm install --frozen-lockfile`（worktree 首次开工）；若 2.4 命中 F2 需补根依赖，则再执行一次非 frozen 的 `pnpm install` 并提交 lockfile。其余任务不得引入任何新装包。

## 任务

- [x] 1. 基线采集与格式化基线（提交 A）
- [x] 1.1 先产出完整 `lib/` 再采集改造前基线
  - 先 `mkdir -p logs`（`logs/*.log` 被根 `.gitignore` 的 `*.log` 忽略，属本地留痕），再跑一次 `pnpm install --frozen-lockfile`，再跑一次 `pnpm -r build > logs/build-baseline.log 2>&1; echo "exit=$?" | tee -a logs/build-baseline.log`：现有 `lib/` 只有 `index.js` / `client.js` / `client.js.map`，缺 `lib/types/**`（后者由 `tsc -p tsconfig.build.json` 产出）；不先 build 就采集，会让 4.2 / 6.2 把「重新构建多出的 `lib/types/**`」误判成产物增删
  - 逐包记录 `packages/*/lib/**` 的完整文件路径集合与大小量级（9 个产出包，含 `lib/types/**`）落 `logs/baseline-artifacts.log`，以及 `pnpm -r test` 每包用例数与通过数（10 个包）落 `logs/baseline-test.log`
  - 记录 `pnpm -r typecheck > logs/baseline-typecheck.log 2>&1; echo "exit=$?" | tee -a logs/baseline-typecheck.log` 的报错行集合与退出码（3.2 判定「报错集合与改造前相同」的唯一依据，必须采集）
  - 记录 14 段逐段读数：`for s in packages package-json config root scripts halves imports shared deps locales slots docs limits tests; do printf '%s=%s\n' "$s" "$(node scripts/check-repo.mjs "$s" 2>&1 | grep -cE ': R-[0-9]')"; done > logs/baseline-check-repo-segments.log`；再跑 `node scripts/check-repo.mjs > logs/baseline-check-repo.log 2>&1; echo "exit=$?" | tee -a logs/baseline-check-repo.log`（`check-repo.mjs` 接受段名参数，但只打违规行、不打分段计数，必须按段名逐段回条数）
  - 记录 `oxfmt --check packages scripts` 的差异文件数落 `logs/baseline-fmt.log`
  - 七份基线全部落 `logs/`；同时把关键读数（`config` 段 30、全量 91、fmt 418 不一致 / 567 检查、typecheck 退出码）写进该提交的 commit message——`logs/*.log` 被根 `.gitignore` 的 `*.log` 忽略、不入库，不能作为唯一留痕
  - 可观察完成条件：`logs/baseline-check-repo-segments.log` 各行合计 91（分段 `config` 30 / `imports` 40 / `tests` 11 / `halves` 4 / `deps` 1 / `locales` 2 / `slots` 3）且 `config=30`；`logs/baseline-fmt.log` 显示 418 个不一致 / 567 个检查；`logs/baseline-typecheck.log` 与 `logs/build-baseline.log` 末行均为 `exit=0`（构建失败时不得把残缺的 `lib/` 清单当成基线）
  - _Requirements: 1.4, 4.1, 4.2, 6.1, 6.2_

- [x] 1.2 落地全仓格式化并单独提交
  - 仅对 `packages/` 与 `scripts/` 执行 `pnpm fmt`（作用域与根 `package.json` 的 `fmt` 定义一致，不扩大到 `docs/`）
  - 该提交不得修改 `.oxfmtrc.json`，不得夹带任何语义改动；`git show --name-status` 只出现已存在文件的 `M` 记录
  - 提交后用 `pnpm -r typecheck > logs/typecheck-after-fmt.log 2>&1; echo "exit=$?" | tee -a logs/typecheck-after-fmt.log` 与 `pnpm -r test > logs/test-after-fmt.log 2>&1; echo "exit=$?" | tee -a logs/test-after-fmt.log` 各跑一次，只回退出码与尾部 10 行
  - 可观察完成条件：`pnpm fmt:check > logs/fmt-after-commit-a.log 2>&1; echo "exit=$?" | tee -a logs/fmt-after-commit-a.log` 退出码 0 且无差异输出；该提交上 `typecheck` 与 `test` 的退出码均为 0
  - _Boundary: 全仓格式化基线（design `Boundary Commitments` → This Spec Owns 第 4 条）_
  - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5_

- [x] 2. 建立两个共享工厂并在 pilot 包接线（提交 B）
- [x] 2.1 (P) 建立 tsdown 共享工厂（新增 `scripts/lib/tsdown.base.ts`）
  - 搬运九个包 `tsdown.config.ts` 的全部预设：平台种子表 7 项与 `RUNTIME_EXEMPTION`、CSS 虚 id 前后缀、`lightningcss` 的 `cssModules` 参数与 `cssExports` 字典序排序、纯度门、node 与 client 两个半区的字段集、闭包加载器的 `banner` / `intro` / `footer` 三行
  - 只收一个 `packageName` 入参，由它派生 client 半区 `name`、`shortName`、纯度门插件名与 CSS Modules 作用域；包内不得再出现包名字面量
  - 具名导出 `createPluginTsdownConfig`，返回 `UserConfig[]` 且长度恒为 2、两半区 `clean` 均为 `false`、`outDir` 均为 `lib`、索引 1 的 `entryFileNames` 为 `client.js`；前置条件：`packageName` 不含 `/` 时抛错并带原值
  - 文件头只写机制理由，不写计划坐标与变更史；不得使用 `any`；不得默认导出
  - 可观察完成条件：九个包派生出的包名与 CSS Modules 作用域同该包改造前的对应字面量逐包全等（9/9）；纯度门名派生后等于本包 basename（`dsh-figma-mcp` 的错挂不参与该比对，改造后被派生纠正）；比对结果落 `logs/derive-check.log`
  - 工厂文件不在任何 tsconfig 的 `include` 内（`pnpm -r typecheck` 不覆盖它），其类型与加载正确性由 2.3 的真实构建与测试承载，本任务不另建类型宿主
  - 与 2.2 可并行（文件面与服务边界均不重叠），但 2.3 必须等两者都完成
  - _Boundary: C2 `TsdownFactory`_
  - _Requirements: 2.1, 2.5_

- [x] 2.2 (P) 建立 vitest 共享工厂（新增 `scripts/lib/vitest.base.ts`）
  - 搬运共同不变量（`plugins: [tsconfigPaths()]`、`test.environment: 'node'`、两条 `include` glob）与替身映射表 4 项 + 路径约定 `tests/stubs/<stub>.ts`（相对调用方包根）
  - 入参只有 `packageUrl`、`stubs`、可选 `inlineSchemaChain`；`stubs` 为空时不产出 `resolve` 键，`inlineSchemaChain` 为假或省略时不产出 `test.server.deps.inline` 键
  - 不设 `environment` / `include` 入参（十个包零差异，jsdom 由测试文件头逐文件切换）；前置条件：`stubs` 含映射表外名字时抛错并列出允许的四个名字
  - 具名导出 `createPluginVitestConfig`，返回 `UserConfig`
  - 可观察完成条件：以 `stubs: []` 调用产出的配置对象不含 `resolve` 键；以 `inlineSchemaChain: true` 调用产出的 `test.server.deps.inline` 与 `packages/dsh-cost-panel/vitest.config.ts` 改造前的正则逐字相同
  - 与 2.1 可并行（文件面与服务边界均不重叠），但 2.3 必须等两者都完成
  - _Boundary: C3 `VitestFactory`_
  - _Requirements: 3.1, 3.4_

- [x] 2.3 在 pilot 包接线并验证工厂可被加载
  - 改 `packages/dsh-open-in-editor/tsdown.config.ts` 为 `import { createPluginTsdownConfig } from '../../scripts/lib/tsdown.base.ts'` 加 `export default createPluginTsdownConfig({ packageName: '@heavenzhen999/dsh-open-in-editor' })`；改 `packages/dsh-open-in-editor/vitest.config.ts` 为 `import { createPluginVitestConfig } from '../../scripts/lib/vitest.base.ts'` 加 `export default createPluginVitestConfig({ packageUrl: import.meta.url, stubs: ['ui-primitives'] })`（省略 `inlineSchemaChain`）
  - **两个文件的 import 路径必须保留**：`tsdown.base` 是 `R-1-CM-RT-4` 的判定 token、`vitest.base` 是 `R-1-CM-RT-5` 的判定 token（`check-repo.mjs` 只做文本匹配）；不得改写成别的模块名、路径别名或桶文件
  - 执行 `pnpm -C packages/dsh-open-in-editor build > logs/spike-build.log 2>&1; echo "exit=$?" | tee -a logs/spike-build.log`，只回退出码与尾部 10 行，据此判定命中 F1（零依赖改动可解析）或 F2（需根 `devDependencies`）
  - 执行 `pnpm -C packages/dsh-open-in-editor test > logs/spike-test.log 2>&1; echo "exit=$?" | tee -a logs/spike-test.log`，只回退出码与尾部 10 行
  - 失败归因：报 `Cannot find module 'tsdown'` / `'vitest'` / `'lightningcss'` / `'vite-tsconfig-paths'` 这类解析错 → 属 F2 触发（转 2.4）；报配置字段或 schema 错 → 属接线错（就地修本任务，不要动根依赖）
  - 可观察完成条件：`lib/index.js`、`lib/client.js`、`lib/types/index.d.ts` 三者都在，且构建与测试退出码均为 0
  - 同一提交上另跑 `pnpm fmt:check > logs/fmt-commit-b.log 2>&1; echo "exit=$?" | tee -a logs/fmt-commit-b.log`，退出码须为 0（新建的 `scripts/lib/*.base.ts` 与改动的 pilot 配置必须按 oxfmt 风格书写）
  - _Boundary: C5 `PackageTsdownConfig`、C6 `PackageVitestConfig`_
  - _Depends: 2.1, 2.2_
  - _Requirements: 2.2, 3.2, 4.3_

- [x] 2.4 命中 F2 时补根作用域依赖 · **F2 命中**：2.3 的单包 spike 被我在仓内临时建的一个 `scripts/node_modules` 符号链接掩盖（该链接已删除），4.1 的全量构建暴露真实判定 —— `tsdown` 用 `import-without-cache` 直接 import 配置文件而非 bundle 它，工厂的裸 import 按 `scripts/lib/` 作用域解析。已补根 `devDependencies`（`tsdown@0.22.2` / `vitest@^4.1.8` / `vite-tsconfig-paths@^6.1.1` / `lightningcss@1.32.0`）并执行非 frozen 的 `pnpm install`
  - 仅当 2.3 判定为 F2 时执行：在根 `package.json` 的 `devDependencies` 补 `tsdown@0.22.2`、`vitest@^4.1.8`、`vite-tsconfig-paths@^6.1.1`、`lightningcss@1.32.0`，版本与包内一致
  - 不得把上述任一包写入任何 `packages/*/package.json` 的 `dependencies`；补完后执行一次 `pnpm install`（根依赖变了，`--frozen-lockfile` 会拒绝）并复跑 2.3 的两条命令
  - 可观察完成条件：2.3 的构建与测试退出码回到 0；`git show --name-status` 只出现根 `package.json` 与 `pnpm-lock.yaml` 的 `M` 记录
  - 若 F2 补完依赖后仍加载失败，**停止并上报**（已尝试的路由与失败读数），不尝试第三种临时方案
  - 若 2.3 判定为 F1，本任务记为**不适用（N/A）**，不计为未完成，也不需要任何根依赖改动
  - _Boundary: C7 `RootDevDependencies`_
  - _Depends: 2.3_
  - _Requirements: 6.4_

- [x] 3. 把编译开关收敛到根 base（提交 C）
- [x] 3.1 新增根 `tsconfig.base.json`
  - 承载 14 个 `compilerOptions` 键，取值与十个包现状逐字相同：`target` / `module` / `moduleResolution` / `allowImportingTsExtensions` / `jsx` / `lib` / `strict` / `noEmit` / `skipLibCheck` / `isolatedModules` / `esModuleInterop` / `forceConsistentCasingInFileNames` / `resolveJsonModule` / `types`
  - 不声明 `include` / `exclude` / `rootDir` / `outDir` / `files` / `references`；不声明 `verbatimModuleSyntax`（见 `design.md` 的 C1 与 Risks #5）
  - 文件头写固定集理由与「类型解析走 devDependencies 里的 npm SDK」的原有语义
  - 可观察完成条件：解析该文件得到的 `compilerOptions` 键集合为 14 项，与 `packages/dsh-cost-panel/tsconfig.json` 改造前的键集合全等（比对结果落 `logs/key-parity.log`）
  - _Boundary: C1 `RootTsConfigBase`_
  - _Requirements: 1.1_

- [x] 3.2 把八个包 `tsconfig.json` 改为 extends 形态
  - 逐文件改：`packages/dsh-cost-panel/tsconfig.json`、`packages/dsh-figma-mcp/tsconfig.json`、`packages/dsh-git-worktree/tsconfig.json`、`packages/dsh-open-in-editor/tsconfig.json`、`packages/dsh-plugin-shared/tsconfig.json`、`packages/dsh-session-notification/tsconfig.json`、`packages/dsh-ui-plus/tsconfig.json`
  - 每个文件只留 `"extends": "../../tsconfig.base.json"` 与 `include` 的 4 个 glob（逐字保留），删除 `compilerOptions` 与「Self-contained compiler settings」类注释
  - 九个 `tsconfig.build.json` 一律不动，仍以包内 `tsconfig.json` 为 `extends` 目标
  - 可观察完成条件：八个 `tsconfig.json` 均不含 `compilerOptions` 键；`pnpm -r typecheck > logs/typecheck-after-tsconfig.log 2>&1; echo "exit=$?" | tee -a logs/typecheck-after-tsconfig.log` 退出码 0，且报错集合与 1.1 基线相同
  - _Boundary: C4 `PackageTsConfig`_
  - _Requirements: 1.2, 1.5_

- [x] 3.3 验证 RT-3 归零并复演判定器负例
  - 执行 `node scripts/check-repo.mjs > logs/check-repo-commit-c.log 2>&1; echo "exit=$?" | tee -a logs/check-repo-commit-c.log`，全文落盘；再以 `grep -c 'R-1-CM-RT-3:' logs/check-repo-commit-c.log` 回条数（期望 0）
  - 负例复演：临时删掉任一包 `tsconfig.json` 的 `extends` 键，确认 `check:repo` 对该包复现一处 `R-1-CM-RT-3`，随即恢复
  - 可观察完成条件：`R-1-CM-RT-3` 由 11 处降为 0；负例复现 1 处、恢复后回到 0
  - 同一提交上另跑 `pnpm fmt:check > logs/fmt-commit-c.log 2>&1; echo "exit=$?" | tee -a logs/fmt-commit-c.log`，退出码须为 0
  - _Boundary: C4 `PackageTsConfig`_
  - _Requirements: 1.3, 1.4, 6.1_

- [x] 4. 把其余 6 包构建配置收敛到共享工厂（提交 D）
- [x] 4.1 改其余 6 个包的 `tsdown.config.ts` 为单行调用
  - 逐文件改：`packages/dsh-cost-panel/tsdown.config.ts`、`packages/dsh-figma-mcp/tsdown.config.ts`、`packages/dsh-git-worktree/tsdown.config.ts`、`packages/dsh-session-notification/tsdown.config.ts`、`packages/dsh-ui-plus/tsdown.config.ts`
  - 每个文件只留 import 行、默认导出与 `packageName` 入参：`import { createPluginTsdownConfig } from '../../scripts/lib/tsdown.base.ts'`（**该路径里的 `tsdown.base` 是 `R-1-CM-RT-4` 的判定 token，不得改名或走别名**），不含配置对象字面量、`defineConfig` 调用与插件实现
  - 可观察完成条件：6 个文件里包名字面量各只出现 1 处；`dsh-figma-mcp` 纯度门名字错挂随派生消失
  - **不标 `(P)`**：文件面与 5.1 虽不冲突，但 5.1 必须在 4.2（提交 D 的独立验证）通过之后才允许落地——这是**验证门序**，不是文件冲突；若并发，提交 E 会混进一份尚未被验证的构建改动
  - _Boundary: C5 `PackageTsdownConfig`_
  - _Depends: 3.3_
  - _Requirements: 2.2, 2.5_

- [x] 4.2 验证 RT-4 归零、构建产物落点与负例
  - 执行 `node scripts/check-repo.mjs > logs/check-repo-commit-d.log 2>&1; echo "exit=$?" | tee -a logs/check-repo-commit-d.log`，全文落盘；再以 `grep -c 'R-1-CM-RT-4:' logs/check-repo-commit-d.log` 回条数（期望 0）
  - 执行 `pnpm -r build > logs/build-commit-d.log 2>&1; echo "exit=$?" | tee -a logs/build-commit-d.log`，只回退出码与尾部 10 行；逐包核对 `lib/` 文件路径集合与 1.1 基线相同
  - 负例复演：把任一包 `tsdown.config.ts` 改回自写完整配置，确认复现一处 `R-1-CM-RT-4`，随即恢复
  - 可观察完成条件：`R-1-CM-RT-4` 由 9 处降为 0；9 个产出包的产物清单与基线逐包相同
  - 同一提交上另跑 `pnpm fmt:check > logs/fmt-commit-d.log 2>&1; echo "exit=$?" | tee -a logs/fmt-commit-d.log`，退出码须为 0
  - _Boundary: C5 `PackageTsdownConfig`_
  - _Requirements: 2.3, 2.4, 4.1, 4.3_

- [x] 5. 把其余 7 包测试配置收敛到共享工厂（提交 E）
- [x] 5.1 改其余 7 个包的 `vitest.config.ts` 为调用工厂
  - 逐文件改：`packages/dsh-cost-panel/vitest.config.ts`、`packages/dsh-figma-mcp/vitest.config.ts`、`packages/dsh-git-worktree/vitest.config.ts`、`packages/dsh-plugin-shared/vitest.config.ts`、`packages/dsh-session-notification/vitest.config.ts`、`packages/dsh-ui-plus/vitest.config.ts`
  - 每个文件只留 import 行、默认导出与两个差异入参：`import { createPluginVitestConfig } from '../../scripts/lib/vitest.base.ts'`（**该路径里的 `vitest.base` 是 `R-1-CM-RT-5` 的判定 token，不得改名或走别名**），不含 `defineConfig` 调用与 `alias` 清单
  - 按 `design.md` 的 C6 实例参数表传 `stubs` 与 `inlineSchemaChain`：`cost-panel` 4 项且 `true`；`figma-mcp` / `git-worktree` 3 项且 `true`；`session-notification` 2 项且省略；其余 3 包 1 项且省略
  - 可观察完成条件：7 个文件均不含 `defineConfig` 调用与 `alias` 清单
  - **不标 `(P)`**：受 4.2 的验证门约束（与 4.1 同因，但理由是可回滚点顺序，不是 git 工作区争用；2.1/2.2 则确实可并发写两个新文件）
  - _Boundary: C6 `PackageVitestConfig`_
  - _Depends: 3.3_
  - _Requirements: 3.2, 3.4_

- [x] 5.2 验证 RT-5 归零与全量测试
  - 执行 `node scripts/check-repo.mjs > logs/check-repo-commit-e.log 2>&1; echo "exit=$?" | tee -a logs/check-repo-commit-e.log`，全文落盘；再以 `grep -c 'R-1-CM-RT-5:' logs/check-repo-commit-e.log` 回条数（期望 0）
  - 执行 `pnpm -r test > logs/test-commit-e.log 2>&1; echo "exit=$?" | tee -a logs/test-commit-e.log`，只回退出码与尾部 10 行；逐包用例数与通过数与 1.1 基线相同
  - 可观察完成条件：`R-1-CM-RT-5` 由 10 处降为 0；十个包失败数 0
  - 同一提交上另跑 `pnpm fmt:check > logs/fmt-commit-e.log 2>&1; echo "exit=$?" | tee -a logs/fmt-commit-e.log`，退出码须为 0
  - _Boundary: C6 `PackageVitestConfig`_
  - _Requirements: 3.3, 3.5, 4.2_

- [x] 6. 全量门禁与等价性复核（收尾）
- [x] 6.1 复核 config 段归零与其余 13 段不涨
  - 重跑分段聚合：`for s in packages package-json config root scripts halves imports shared deps locales slots docs limits tests; do printf '%s=%s\n' "$s" "$(node scripts/check-repo.mjs "$s" 2>&1 | grep -cE ': R-[0-9]')"; done > logs/check-repo-final-segments.log`；再跑 `node scripts/check-repo.mjs > logs/check-repo-final.log 2>&1; echo "exit=$?" | tee -a logs/check-repo-final.log`（全文落盘，终端只回该聚合表、总读数与退出码）
  - 逐段与 1.1 的 `logs/baseline-check-repo-segments.log` 比对：`config` 段 30 → 0、合计 91 → 61、其余 13 段逐段相同
  - 可观察完成条件：`R-1-CM-RT-3` / `4` / `5` 全为 0，全量读数为「开工前重采值 − 30」（本轮 61），其余段零增长（退出码仍为 1，按头部口径不算失败）
  - _Boundary: C1–C6（只读复核，跨组件验证任务）_
  - _Requirements: 6.1, 6.2_

- [x] 6.2 复核产物与测试结果等价、格式零差异与提交边界
  - 执行 `pnpm fmt:check > logs/fmt-final.log 2>&1; echo "exit=$?" | tee -a logs/fmt-final.log`，退出码须为 0
  - 对格式化提交执行 `git show --name-status`，确认只有 `M` 记录；核对 `.oxfmtrc.json`、`docs/standards/**`、`scripts/check-repo.mjs`、`.oxlintrc.json` 均未被本 feature 修改
  - 逐包比对 `lib/` 文件清单与用例结果集合；出现增删即按需求 4.4 判定为越界并回滚对应改动
  - 可观察完成条件：`fmt:check` 退出码 0；格式化提交只含 `M`；9 个产出包的产物清单与 10 个包的测试结果集合均与 1.1 基线相同
  - _Boundary: C1–C6（只读复核，跨组件验证任务）_
  - _Requirements: 4.1, 4.2, 4.4, 5.1, 5.3, 6.3_

## Implementation Notes

- **`tsdown` / `vitest` 不 bundle 配置文件**：`tsdown` 用 `import-without-cache` 直接 import 配置模块，裸 import 按**配置文件自身所在目录**解析。所以放在 `scripts/lib/` 的共享工厂，其 `lightningcss` / `vitest/config` / `vite-tsconfig-paths` 必须由**根** `devDependencies` 提供（F2 必然触发，不是可选路径）。单包 spike 若在仓内临时建 `node_modules` 符号链接，会把 F2 假判成 F1 —— 验证 F1/F2 时必须保证仓内无任何 `scripts/node_modules` 之类桥接。
- **两条既存 ignore 规则会吃掉 `scripts/lib/`**：`.gitignore` 的 `lib/` 让整个 `scripts/lib/` 从未入库（`repo.mjs` / `report.mjs` / `gates.mjs` 三份门禁依赖干净 clone 时缺失），已补 `!scripts/lib/`；`.oxlintrc.json` 的 `ignorePatterns: **/lib/**` 让 `scripts/lib/**` 不在 lint 判定面内（本 feature 禁改该配置，遗留为门禁盲区）。
- **`R-1-CM-RT-6` 的固定集键集合**：十个包改造前 14 键取值逐字相同（含 `types: ["node"]`），所以根 base 可承载全部 14 键、包内不留 `compilerOptions`；`verbatimModuleSyntax` 不在其中（补开属条款落差，见 `docs/todo/` 的待裁决项）。
