# 实现计划：spec-standard-structure

> **提交切分**以 `design.md` → `System Flows` → 「提交切分与回滚点」为准：S1 balance 删 barrel、S2 usage 下沉、S3 figma-mcp `src/` 根收敛、S4 open-in-editor 版本常量落位、S5 测试归属下沉，之后是收尾复核（不单独提交）。本 spec 的 S 编号与上游 `spec-standard-config-base` 的 A–E **不共用、不复用**。
>
> **验收命令口径**（`docs/门禁规范.md` §2 / §4 + roadmap Constraints）：每条命令输出 ≤ 40 行且必须以退出码结尾；门禁类命令全文落 `logs/<命令名>.log`，终端只回退出码与尾部 10 行；清单类只回条数或表体、全文落盘。`logs/*.log` 被根 `.gitignore` 忽略，故关键读数必须写进提交说明。
>
> **`check:repo` 的退出码口径**：本 feature 完成后仓库仍剩其它族的存量违规（`config` 属上游、`imports` / `locales` / `slots` 属后续 spec），故 `node scripts/check-repo.mjs`（全量）的退出码**仍是 1**。本 spec 的判定口径是「`halves` 段 0 处 + `deps` 段 0 处 + 其余段不增」，唯一要求退出码 0 的是 `pnpm -r typecheck` 与各包 `test`。
>
> **`tests` 段口径（务必先读）**：`checkTests()` 的半区正则现在认 `(?:\.\./)+src/(client|host)/` 并把 `src/index.ts` 计为 host 半区（`src/shared/**` / `src/version.ts` 不计归属），故该段对测试搬迁**有完整判别力**：起点 11 处 `R-1-CM-TEST-8`、终态 0，且这 11 处全部在本 spec 的搬迁清单内（需求 4.9）。搬迁验收是**双判据**：段读数 11 → 0 证明没有漏搬，5.6 的「四条规则重算 + 逐 spec 枚举表」证明搬对了目录。
>
> **前置**：上游 `spec-standard-config-base` 已落地（格式化基线 + 配置单一真源）。若尚未落地，工作区内的 `pnpm fmt:check` 与 `config` 段读数仍在变化，本 spec 的增量结论不受影响，但不要顺手修它们。
>
> **安装**：本 spec 不改任何依赖，**全程不需要 `pnpm install`**。若 worktree 首次开工确实没有 `node_modules`，只在任务 1 做一次 `pnpm install --frozen-lockfile` 并在提交说明里注明。

## 任务

- [x] 1. 采集形态基线（分段读数 / 类型 / 用例数 / 产物清单）
  - 先 `mkdir -p logs`，再跑一次 `pnpm -r build > logs/structure-build-baseline.log 2>&1; echo "exit=$?" | tee -a logs/structure-build-baseline.log`：`pnpm build` 的链条是 `tsc -p tsconfig.build.json && tsdown [&& verify-skill-bundle]`，不先 build 就采基线会把「重新构建多出的 `lib/types/**`」误判成产物增删
  - 采分段读数：`for s in packages package-json config root scripts halves imports shared deps locales slots docs limits tests; do printf '%s=%s\n' "$s" "$(node scripts/check-repo.mjs "$s" 2>&1 | grep -cE ': R-[0-9]')"; done > logs/structure-baseline-segments.log`（14 行，全文落盘，终端只回该表与合计）
  - 采留根 spec 的 import 归属：`shopt -s nullglob; for f in packages/*/tests/*.spec.ts packages/*/tests/*.spec.tsx; do printf '%s | %s\n' "$f" "$(grep -oE "(from|import\()[[:space:]]*'\.\./src/(client/|host/|shared/|index\.ts|version\.ts)" "$f" | sed "s|.*\.\./src/||" | sort -u | tr '\n' ' ')"; done > logs/structure-baseline-root-specs.log`（约 36 行，全文落盘，终端只回条数）
  - 枚举命令的两个细节必须照抄：① `shopt -s nullglob`——本仓当前没有任何 `tests/*.spec.tsx`，不加它那条通配会原样进入循环，把行数从 36 顶到 37；② 只抽 `from '<…>'` 与 `import('<…>')` 两种 import 形态——`readFileSync(new URL('../src/client/x.module.css', import.meta.url))` 这类**读盘**引用不算 import（实测 `dsh-git-worktree/tests/select-css.spec.ts:12` 就是这种，按裸路径抽会被误判成 client 半区、被错误地要求下沉）；口径还必须认 `../src/<half>/`、`../src/index.ts`（host 入口）、`../src/shared/` 与 `../src/version.ts`（不计归属）三种形态，只抽 `<half>/` 会把「跨两半区」误判成单 client、把「只 import `src/index.ts`」误判成零归属
  - 采用例数：`for p in packages/*/; do n=$(basename "$p"); printf '%s %s\n' "$n" "$(pnpm -C "packages/$n" test 2>&1 | grep -oE 'Tests +[0-9]+ passed' | head -1)"; done > logs/structure-baseline-tests.log`（10 行）
  - 采产物清单：逐包记录 `packages/<pkg>/lib/**` 的完整路径集合（区分「运行期产物三件」与「`lib/types/**` 声明镜像」两类）落 `logs/structure-baseline-artifacts.log`
  - 采类型基线：`pnpm -r typecheck > logs/structure-baseline-typecheck.log 2>&1; echo "exit=$?" | tee -a logs/structure-baseline-typecheck.log`，只回退出码与尾部 10 行
  - 把五个关键读数（`halves=4`、`deps=1`、`tests=11`、`imports=40`、合计 91）与 `typecheck` 退出码写进该提交的 commit message——`logs/*.log` 不入库，不能作为唯一留痕
  - 可观察完成条件：`logs/structure-baseline-segments.log` 各行合计 91（`config` 30 / `imports` 40 / `tests` 11 / `halves` 4 / `deps` 1 / `locales` 2 / `slots` 3）且 `halves=4`、`deps=1`、`tests=11`、`imports=40`；`logs/structure-baseline-root-specs.log` 为 36 行；`logs/structure-baseline-tests.log` 为 10 行且每行都带 `Tests N passed`；`typecheck` 末行为 `exit=0`
  - _Boundary: C1–C6（只读采集，跨组件基线任务）_
  - _Requirements: 1.1, 2.2, 3.6, 5.3, 5.5_

- [x] 2. cost-panel：两个深层 barrel 清零（提交 S1 + S2）
- [x] 2.1 删除 `balance/` 的聚合入口并改写三个调用点（提交 S1）
  - `git rm packages/dsh-cost-panel/src/host/balance/index.ts`：该文件只有三组 `export { ... } from`，零实现（research F1），处置是删除而不是下沉——不得为了「保持入口稳定」再建转发文件
  - 改 `packages/dsh-cost-panel/src/host/balance-scheduler.ts`：`fetchBalance` / `listChannels` / `ChannelSpec` / `FetchBalanceOptions` / `KeyResolver` 五个符号的 import 目标由 `'./balance/index.ts'` 改为 `'./balance/registry.ts'`
  - 改 `packages/dsh-cost-panel/src/index.ts`：`createCredentialKeyResolver` 由 `'./host/balance/index.ts'` 改为 `'./host/balance/registry.ts'`
  - 改 `packages/dsh-cost-panel/tests/host/scheduler.spec.ts`：`type ChannelSpec` 由 `'../../src/host/balance/index.ts'` 改为 `'../../src/host/balance/registry.ts'`
  - 不改 `registry.ts` 及 `balance/` 下其它实现文件的导出面；不新增聚合文件
  - 可观察完成条件：全仓 `grep -rn 'host/balance/index' packages/` 零输出；`pnpm -C packages/dsh-cost-panel typecheck` 退出码 0
  - 提交说明点名读数：`R-1-CM-NAME-5` 由 2 处降为 1 处
  - _Boundary: C1 `BalanceBarrelRemoval`_
  - _Requirements: 1.2, 1.4, 5.1_

- [x] 2.2 复核 S1 的读数与 cost-panel 用例数
  - `node scripts/check-repo.mjs halves > logs/structure-s1-halves.log 2>&1; echo "exit=$?" | tee -a logs/structure-s1-halves.log`，终端只回退出码与尾部 10 行；再以 `grep -c 'R-1-CM-NAME-5' logs/structure-s1-halves.log` 回条数（期望 1）
  - `pnpm -C packages/dsh-cost-panel test > logs/structure-s1-test.log 2>&1; echo "exit=$?" | tee -a logs/structure-s1-test.log`，只回退出码与尾部 10 行；用例数与通过数须与任务 1 的基线相同
  - 可观察完成条件：`NAME-5` 由 2 处降为 1 处（残留的 1 处是 `usage/index.ts`），cost-panel 用例数与基线一致
  - _Boundary: C1 `BalanceBarrelRemoval`_
  - _Depends: 2.1_
  - _Requirements: 1.1, 5.3_

- [x] 2.3 把读数装配下沉到 `usage/install.ts` 并改写调用点（提交 S2）
  - `git mv packages/dsh-cost-panel/src/host/usage/index.ts packages/dsh-cost-panel/src/host/usage/install.ts`：该文件**不是纯 barrel**（90 行，含 `InstalledUsageIndex` / `UsageHostContext` 两个接口与 `installUsageIndex` 实现，research F2），故处置是下沉而不是删除
  - 在 `install.ts` 里：① 保留实现与两个接口所需的 `import { createUsageIndex, type SessionEventLike, type SessionHandle, type UsageIndex, type UsageIndexContext } from './usage-index.ts'`（五个符号都被实现或接口用到，只改扩展名为 `.ts`）；② 删掉转向 `usage-index.ts` 与 `event-source.ts` 的两组 `export { ... } from`（这两个导出面由各自文件承担，调用方按需求 1.6 直接 import）
  - 新文件的相对导入一律写 `.ts`（`allowImportingTsExtensions: true` 已开；`.js` 形态属 `R-1-CM-TYPE-4`，不要在新建文件里再造一处）
  - 逐字保留三条不变量（`design.md` 附 B）：只订阅 `'session/event'`、`liveSessions` 缺省或抛错时 `try/catch` 降级为空数组、不发网络请求 / 不注册 client 与 GUI 资源 / 不注册定时器 / 不落盘
  - 改 `packages/dsh-cost-panel/src/index.ts`：原 `'./host/usage/index.ts'` 的一处 import 拆成两组——`installUsageIndex` 与 `type UsageHostContext` 来自 `'./host/usage/install.ts'`；`type SessionEventLike` 与 `type SessionHandle` 来自 `'./host/usage/usage-index.ts'`
  - 改 `packages/dsh-cost-panel/tests/host/apply.spec.ts`：`type SessionEventHandler` 来自 `'../../src/host/usage/event-source.ts'`；`type SessionEventLike` 与 `type SessionLike` 来自 `'../../src/host/usage/usage-index.ts'`
  - 改 `packages/dsh-cost-panel/tests/host/usage/usage.spec.ts`：`installUsageIndex` 由 `'../../../src/host/usage/index.js'` 改为 `'../../../src/host/usage/install.ts'`（本 spec 唯一触碰的 `TYPE-4` 行，改写为 `.ts`）
  - 可观察完成条件：`grep -rn 'host/usage/index' packages/` 零输出；`pnpm -C packages/dsh-cost-panel typecheck` 退出码 0；`install.ts` 里出现 `installUsageIndex`、`InstalledUsageIndex`、`UsageHostContext` 三个符号
  - 提交说明点名读数：`R-1-CM-NAME-5` 由 1 处降为 0、`imports` 段由 40 降为 39（仅因上一条 import 改写，属预期、不是「顺手清理 TYPE-4」）
  - _Boundary: C2 `UsageInstallSink`_
  - _Requirements: 1.3, 1.4, 1.5, 1.6, 5.1_

- [x] 2.4 复核 `halves` 段归零、cost-panel 用例与负例复演
  - `node scripts/check-repo.mjs halves > logs/structure-s2-halves.log 2>&1; echo "exit=$?" | tee -a logs/structure-s2-halves.log`；回条数 `grep -c 'R-1-CM-NAME-5' logs/structure-s2-halves.log`（期望 0）与 `grep -c 'R-1-CM-RT-14' logs/structure-s2-halves.log`（期望 2，`figma-mcp` 的两处尚未处置）
  - `pnpm -C packages/dsh-cost-panel test > logs/structure-s2-test.log 2>&1; echo "exit=$?" | tee -a logs/structure-s2-test.log`，只回退出码与尾部 10 行；用例数与通过数须与任务 1 的基线相同
  - 负例复演（`docs/门禁规范.md` §2）：临时新建 `packages/dsh-cost-panel/src/host/usage/index.ts` 并导出任意符号，跑一次 `node scripts/check-repo.mjs halves`，确认复现一处 `R-1-CM-NAME-5`，随即删除恢复
  - 可观察完成条件：`halves` 段 `NAME-5` 为 0、`RT-14` 仍为 2；负例复演能重新报出 `NAME-5`；cost-panel 用例数与基线一致
  - _Boundary: C1, C2_
  - _Depends: 2.3_
  - _Requirements: 1.1, 1.7_

- [x] 3. figma-mcp：`src/` 根收敛（提交 S3）
- [x] 3.1 把技能提供方与技能契约迁入 host 半区并改写引用
  - `git mv packages/dsh-figma-mcp/src/skill.ts packages/dsh-figma-mcp/src/host/skill.ts`；`git mv packages/dsh-figma-mcp/src/skill-contract.ts packages/dsh-figma-mcp/src/host/skill-contract.ts`
  - 半区判据（写进提交说明，避免后人把契约挪回 `shared/`）：`skill.ts` 用 `node:fs/promises` / `node:path` / `node:url` 并向 `ctx.skills.registerProvider` 注册，属 host 侧装配；`skill-contract.ts` 虽零 import，但含 `assertSkillCandidate` / `assertSkillDefinition` 两个运行期断言，不是「两侧共用的类型与常量」形态（`R-2-CM-PKG-1`），且 client 侧零引用
  - `skill-contract.ts` 内容逐字保留（类型镜像、`CONTRACT_REFERENCE` 的宿主版本锚点、`SKILL_NAME_PATTERN`、两个断言函数）；迁移后它与 `skill.ts` 同目录，故 `skill.ts` 里 `'./skill-contract.ts'` 的 import 不用改
  - 改 `packages/dsh-figma-mcp/src/index.ts`：`'./skill.ts'` → `'./host/skill.ts'`；`'./skill-contract.ts'` → `'./host/skill-contract.ts'`
  - 改 `packages/dsh-figma-mcp/tests/skill.spec.ts` 与 `tests/skill-contract.spec.ts` 的 import 目标为 `'../src/host/skill.ts'` / `'../src/host/skill-contract.ts'`（这两个文件在 5.2 会随目录一起搬，此处只改 specifier，先让测试能跑）
  - 可观察完成条件：`ls packages/dsh-figma-mcp/src` 只剩 `client`、`host`、`shared`、`index.ts`、`version.ts`；`pnpm -C packages/dsh-figma-mcp typecheck` 退出码 0
  - _Boundary: C3 `SkillProviderRelocation`, C4 `SkillContractRelocation`_
  - _Requirements: 2.1, 2.3, 2.4, 5.1_

- [x] 3.2 把技能正文锚点改为入口注入，让两种布局都读到包根 `SKILL.md`
  - 删掉 `packages/dsh-figma-mcp/src/host/skill.ts` 里自持的三个模块级常量（`SKILL_BODY_URL` / `SKILL_BODY_PATH` / `RESOURCE_BASE`）：`new URL('../SKILL.md', import.meta.url)` 只在「文件位于包根下一级」时成立，而 `src/host/skill.ts` 是包根下两级，源码布局会解析到不存在的 `src/SKILL.md`（research F4）
  - 把 `createSkillProvider` 改成收一个 `skillBodyUrl: URL` 入参，并在内部推导 `path = fileURLToPath(skillBodyUrl)`、`resourceBase = { kind: 'directory', path: dirname(path) }`；`readRaw(path)` / `parseOrThrow(path, raw)` 改为收路径参数，读失败的错误文案保留绝对路径与后果说明
  - 改 `packages/dsh-figma-mcp/src/index.ts`：新增 `const SKILL_BODY_URL = new URL('../SKILL.md', import.meta.url)`（该文件与产物 `lib/index.js` 都在包根下一级，深度相同）并在 `registerProvider(() => createSkillProvider(SKILL_BODY_URL))` 注入
  - 改 `packages/dsh-figma-mcp/tests/skill.spec.ts`：**此时该 spec 仍在 `tests/` 根**，故 `SKILL_RAW` 的读盘与 `createSkillProvider(new URL('../SKILL.md', import.meta.url))` 都用 `'../SKILL.md'`（相对包根一级，与现状一致）；等 5.2 把它搬进 `tests/host/` 时两处再一起加一级改成 `'../../SKILL.md'`
  - 对外行为逐字保留（`design.md` 附 C）：`SKILL_PROVIDER_NAME = 'dsh-figma-mcp'`、`list` 恒单候选（`source: 'bundled'`、`rank: 600`、`locator` 为入参 URL）、`get` 的 `path` 为绝对路径与 `content` 为剥离 frontmatter 的正文、frontmatter 解析规则（`>` 折叠 / `|` 保行 / 引号剥离 / BOM 容忍 / kebab-case 校验）不变
  - 不修改 `packages/dsh-figma-mcp/scripts/verify-skill-bundle.mjs`：它断言的是**产物侧**「`lib/index.js` 的 `../SKILL.md` 指回包根」，本改造不动产物侧
  - 可观察完成条件：`grep -n "new URL('../SKILL.md'" packages/dsh-figma-mcp/src/host/skill.ts` 零输出（锚点已不在技能模块内）；`pnpm -C packages/dsh-figma-mcp test` 退出码 0 且 `tests/skill.spec.ts` 的三条 provider 行为断言全绿
  - 与 3.1 不标 `(P)`：两个子任务都改 `src/index.ts`，必然争用同一文件
  - _Boundary: C3 `SkillProviderRelocation`_
  - _Depends: 3.1_
  - _Requirements: 2.5, 2.6_

- [x] 3.3 复核 `RT-14` 归零、构建守卫与产物、负例复演
  - `node scripts/check-repo.mjs halves > logs/structure-s3-halves.log 2>&1; echo "exit=$?" | tee -a logs/structure-s3-halves.log`；回条数 `grep -c 'R-1-CM-RT-14' logs/structure-s3-halves.log`（期望 0）与 `grep -c 'R-1-CM-NAME-5' logs/structure-s3-halves.log`（期望 0）
  - `pnpm -C packages/dsh-figma-mcp build > logs/structure-s3-build.log 2>&1; echo "exit=$?" | tee -a logs/structure-s3-build.log`，只回退出码与尾部 10 行：该命令末尾的 `verify-skill-bundle.mjs` 就是产物侧锚点的守卫，必须通过
  - `pnpm -C packages/dsh-figma-mcp test > logs/structure-s3-test.log 2>&1; echo "exit=$?" | tee -a logs/structure-s3-test.log`，用例数与通过数须与任务 1 的基线相同
  - 逐包核对产物：运行期产物三件（`lib/index.js` / `lib/client.js` / `lib/client.js.map`）与任务 1 的基线相同；`lib/types/**` 出现 `host/skill.d.ts`、`host/skill-contract.d.ts` 属声明镜像的预期变化（判据口径见 `design.md` → Testing Strategy）
  - 负例复演：临时在 `packages/dsh-figma-mcp/src/` 根新建 `bootstrap.ts`（导出任一符号），跑一次 `node scripts/check-repo.mjs halves`，确认复现一处 `R-1-CM-RT-14`，随即删除恢复
  - 可观察完成条件：`halves` 段整体为 0；`build` 与 `test` 退出码均为 0；负例复演能重新报出 `RT-14`
  - _Boundary: C3, C4_
  - _Depends: 3.2_
  - _Requirements: 2.2, 2.7, 2.8, 5.6_

- [x] 4. open-in-editor：版本常量落位（提交 S4）
- [x] 4.1 把版本常量从 client 半区迁到 `src/version.ts` 并改设置卡引用
  - `git mv packages/dsh-open-in-editor/src/client/plugin-meta.ts packages/dsh-open-in-editor/src/version.ts`：版本常量是入口级常量，不属任何半区（`R-1-CM-RT-14` 把 `src/version.ts` 与 `src/index.ts` 并列为根白名单）
  - 内容逐字保留：`PLUGIN_NAME = 'dsh-open-in-editor'`、`PLUGIN_VERSION = definePluginVersion(PLUGIN_NAME, '0.9.1')`，文件头注释沿用九包同款（叶子模块、禁 import 本包其它模块、`src` 禁 import `package.json` 的理由）；**版本号不变**
  - 改 `packages/dsh-open-in-editor/src/client/components/settings/open-in-editor-settings-card.tsx`：`'../plugin-meta.ts'` → `'../../version.ts'`（`dsh-cost-panel` 的设置卡是同一形态的既有先例）
  - **同批次改 `packages/dsh-open-in-editor/tests/client/version.spec.ts` 的 import**：`'../../src/client/plugin-meta.ts'` → `'../../src/version.ts'`（该 spec 此刻仍在 `tests/client/`，故深度不变，只换目标文件）。不改这一行，本包 `tsconfig.json` 的 `include` 含 `tests/**`，`typecheck` 必报 `TS2307`，本任务的完成条件不可达
  - 不改 `package.json`、包 `README.md`、`docs/limits/open-in-editor.md` 的任何内容（点位 1/4/5 的取值不变）
  - 可观察完成条件：`packages/dsh-open-in-editor/src/client/plugin-meta.ts` 不存在；`grep -rn 'plugin-meta' packages/dsh-open-in-editor/src packages/dsh-open-in-editor/tests` 零命中（**必须限定这两处**：1 里跑过 `pnpm -r build`，`packages/dsh-open-in-editor/lib/client.js` 里还留着 `src/client/plugin-meta.ts` 的模块标记，`lib/` 被 gitignore 但仍在工作区，不限定就会一直命中）；`pnpm -C packages/dsh-open-in-editor typecheck` 退出码 0
  - _Boundary: C5 `VersionConstantRelocation`, C6 `TestAttribution`_（本任务会触碰一处属于 C6 的文件——`tests/client/version.spec.ts` 的 import 行，只为让 `typecheck` 保持绿；该文件的目录搬迁仍由 4.2 负责）
  - _Requirements: 3.1, 3.2, 3.3, 5.1_

- [x] 4.2 把版本测试迁到 `tests/` 根并核五处 lockstep 点位（显式集成任务）
  - `git mv packages/dsh-open-in-editor/tests/client/version.spec.ts packages/dsh-open-in-editor/tests/version.spec.ts`：`R-2-CM-DEP-2` 的点位 3 就是 `tests/version.spec.ts`，其余九个包也都在 `tests/` 根，`open-in-editor` 是唯一例外
  - 改两处相对路径：import 由 4.1 已改好的 `'../../src/version.ts'` 变为 `'../src/version.ts'`（深一级回到 `tests/` 根）；读盘的 `new URL('../../package.json', import.meta.url)` 改为 `'../package.json'`
  - 三条断言逐字保留：V1 常量与 `package.json.version` 一致（共享 helper + 显式再断一次）、V2 短名等于包名去 scope、V3 版本字面量回归 `0.9.1`
  - 核五处点位：`package.json`（0.9.1）、`src/version.ts`（0.9.1）、`tests/version.spec.ts`（断言 0.9.1）、包 `README.md` 第 3 行的 `**v0.9.1**`、`docs/limits/open-in-editor.md` 第 3 行的 `**v0.9.1**` —— 后两处本任务**只核对不修改**
  - 可观察完成条件：`pnpm -C packages/dsh-open-in-editor test` 退出码 0，且版本用例（V1/V2/V3）全绿并计入用例数；该 spec 只 import `src/version.ts`（属零半区归属，留在 `tests/` 根合规）；S4 提交的 `--name-status` 出现 2 条 `R`（`plugin-meta.ts` → `src/version.ts`、`tests/client/version.spec.ts` → `tests/version.spec.ts`）
  - _Boundary: C5 `VersionConstantRelocation`, C6 `TestAttribution`_（显式集成任务：同一个文件既是 `DEP-2` 的点位 3，又是一次 `tests/` 根搬迁；两处边界在此显式交接，不拆成两个任务 —— 拆开会留下一个「点位 3 还在 client 目录」的中间态）
  - _Depends: 4.1_
  - _Requirements: 3.4, 3.5, 3.7_

- [x] 4.3 复核 `DEP-2` 归零、用例数与产物
  - `node scripts/check-repo.mjs deps > logs/structure-s4-deps.log 2>&1; echo "exit=$?" | tee -a logs/structure-s4-deps.log`；回条数 `grep -c 'R-2-CM-DEP-2' logs/structure-s4-deps.log`（期望 0）
  - `pnpm -C packages/dsh-open-in-editor test` 与 `pnpm -C packages/dsh-open-in-editor build` 各落一份 log、只回退出码与尾部 10 行；用例数与通过数须与任务 1 的基线相同
  - 逐包核对运行期产物三件与基线相同；`lib/types/client/plugin-meta.d.ts` 变成 `lib/types/version.d.ts` 属声明镜像的预期变化（`design.md` → Testing Strategy 的判据口径）
  - 可观察完成条件：`R-2-CM-DEP-2` 由 1 处降为 0；`pnpm check:repo` 的 `deps` 段整体 0 处；`build` 与 `test` 退出码均为 0
  - _Boundary: C5_
  - _Depends: 4.2_
  - _Requirements: 3.6, 5.6_

- [x] 5. 测试归属下沉（提交 S5）
- [x] 5.1 (P) cost-panel 两个留根 spec 下沉到 `tests/host/`
  - `git mv packages/dsh-cost-panel/tests/credential-chain.spec.ts packages/dsh-cost-panel/tests/host/credential-chain.spec.ts`；`git mv packages/dsh-cost-panel/tests/scaffold.spec.ts packages/dsh-cost-panel/tests/host/scaffold.spec.ts`
  - 归属依据：两个 spec 都是 host 单半区（`credential-chain` import `src/index.ts` + `host/config.ts` + shared + `./stubs/dsh-host-webserver.ts`；`scaffold` 用动态 `await import()` 指向 `src/index.ts` 与 `host/config.ts` + shared）
  - 改写相对 import 层数 +1：`'../src/...'` → `'../../src/...'`、`'./stubs/dsh-host-webserver.ts'` → `'../stubs/dsh-host-webserver.ts'`；`scaffold` 的**动态 `await import()` 目标**同样要改，别只改静态 import
  - 标题、断言、用例语义一字不变（`R-1-CM-TEST-7` 只定归属，不改内容）
  - 可观察完成条件：`pnpm -C packages/dsh-cost-panel test` 退出码 0 且用例数与任务 1 的基线相同；`ls packages/dsh-cost-panel/tests/*.spec.ts` 只剩 `version.spec.ts`
  - 与 5.2–5.4 可并行（不同包、无共享文件）
  - _Boundary: C6 `TestAttribution`_
  - _Depends: 2.4_（C6 对 cost-panel 的引用稳定性有 P0 依赖：S5 在 S1/S2 之后，先让包内 import 稳定再做搬移）
  - _Requirements: 4.1, 4.5, 4.8, 5.1_

- [x] 5.2 (P) figma-mcp 三个留根 spec 下沉到 `tests/host/`
  - `git mv packages/dsh-figma-mcp/tests/index.spec.ts packages/dsh-figma-mcp/tests/host/index.spec.ts`；`git mv .../tests/skill.spec.ts .../tests/host/skill.spec.ts`；`git mv .../tests/skill-contract.spec.ts .../tests/host/skill-contract.spec.ts`
  - 归属依据：三个 spec 都是 host 单半区（`index` import `src/index.ts` + `host/config.ts` + shared；`skill` / `skill-contract` 在 3.1 之后 import 的是 `src/host/skill*.ts`）
  - 改写层数 +1，**包含 `vi.mock` 目标**：`index.spec.ts` 里 `vi.mock('../src/host/bridge-client.ts')` 要变 `'../../src/host/bridge-client.ts'`，`vi.mock('node:module')` 不动；`skill.spec.ts` 的 `SKILL_RAW` 读盘与 `createSkillProvider` 入参都由 `'../SKILL.md'` 变成 `'../../SKILL.md'`（目录深一级，SKILL.md 仍在包根）
  - `tests/bundle-entry-id.spec.ts`（仅 `shared/config.ts`）、`tests/skill-bundle.spec.ts`（import 脚本）、`tests/version.spec.ts` 三个**保持留根不动**
  - 可观察完成条件：`pnpm -C packages/dsh-figma-mcp test` 退出码 0 且用例数与任务 1 的基线相同；`ls packages/dsh-figma-mcp/tests/*.spec.ts` 只剩 `bundle-entry-id` / `skill-bundle` / `version` 三个
  - 与 5.1、5.3–5.4 可并行（不同包）
  - _Boundary: C6 `TestAttribution`_
  - _Depends: 3.3_（归属取决于 `skill.ts` / `skill-contract.ts` 迁入 host 后的最终路径）
  - _Requirements: 4.1, 4.2, 4.5, 4.8, 5.1_

- [x] 5.3 (P) git-worktree 与 open-in-editor 的留根 spec 下沉到 `tests/host/`
  - `git mv packages/dsh-git-worktree/tests/index.spec.ts packages/dsh-git-worktree/tests/host/index.spec.ts`；`git mv packages/dsh-open-in-editor/tests/index.spec.ts packages/dsh-open-in-editor/tests/host/index.spec.ts`
  - 归属依据：两者都是 host 单半区（`git-worktree` import `src/index.ts` + `host/{commands,manager,routes,workspace}.ts`；`open-in-editor` import `src/index.ts` + `host/commands.ts`）
  - 改写层数 +1，**`vi.mock` 一条都不能漏**：`git-worktree/tests/index.spec.ts` 有 6 条 `vi.mock` 指向 `host/{tools,workspace,routes,git,manager,commands}.ts`，`open-in-editor/tests/index.spec.ts` 有 1 条指向 `host/core/command.ts`，全部要加一级 `../`
  - `open-in-editor` 的 `tests/smoke.spec.ts` 跨两半区（client + host）**保持留根不动**；`git-worktree` 的 `tests/select-css.spec.ts`（只读盘）保持留根
  - 可观察完成条件：`pnpm -C packages/dsh-git-worktree test` 与 `pnpm -C packages/dsh-open-in-editor test` 退出码均为 0，两包用例数各与任务 1 的基线相同
  - 与 5.1、5.2、5.4 可并行（不同包）
  - _Boundary: C6 `TestAttribution`_
  - _Depends: 4.3_（`open-in-editor` 的 spec 归属与 4.2 的版本测试落点同包，须在其后）
  - _Requirements: 4.1, 4.8, 5.1_

- [x] 5.4 (P) session-notification 的留根 spec 下沉到 `tests/host/`
  - `git mv packages/dsh-session-notification/tests/scaffold.spec.ts packages/dsh-session-notification/tests/host/scaffold.spec.ts`
  - 归属依据：host 单半区（`session-notification/scaffold` 动态 import `src/index.ts` + `shared/config.ts`）
  - 改写层数 +1，含动态 `await import()`（`scaffold` 有 4 处指向 `src/index.ts`、4 处指向 `shared/config.ts`）
  - `package-assets.spec.ts`（session-notification，只读盘）零半区归属，**保持留根不动**
  - 可观察完成条件：该包 `test` 退出码为 0，用例数与任务 1 的基线相同
  - 与 5.1–5.3 可并行（不同包）
  - _Boundary: C6 `TestAttribution`_（不标 `_Depends_`：本 spec 未改该包的 `src/`，与 5.1–5.3 并行安全，留根清单已在附 D 固定）
  - _Requirements: 4.1, 4.5, 4.8, 5.1_

- [x] 5.6 逐 spec 归属枚举复核（与 `tests` 段互证）
  - 重跑留根枚举：`shopt -s nullglob; for f in packages/*/tests/*.spec.ts packages/*/tests/*.spec.tsx; do printf '%s | %s\n' "$f" "$(grep -oE "(from|import\()[[:space:]]*'\.\./src/(client/|host/|shared/|index\.ts|version\.ts)" "$f" | sed "s|.*\.\./src/||" | sort -u | tr '\n' ' ')"; done > logs/structure-root-specs-final.log`，与 `design.md` 附 D 的留根清单**逐行**比对
  - 枚举命令的两个细节必须照抄：① `shopt -s nullglob`——本仓当前没有任何 `tests/*.spec.tsx`，不加它那条通配会原样进入循环，把行数从 36 顶到 37；② 只抽 `from '<…>'` 与 `import('<…>')` 两种 import 形态——`readFileSync(new URL('../src/client/x.module.css', import.meta.url))` 这类**读盘**引用不算 import（实测 `dsh-git-worktree/tests/select-css.spec.ts:12` 就是这种，按裸路径抽会被误判成 client 半区、被错误地要求下沉）；口径还必须认 `../src/<half>/`、`../src/index.ts`（host 入口）、`../src/shared/` 与 `../src/version.ts`（不计归属）三种形态，只抽 `<half>/` 会把「跨两半区」误判成单 client、把「只 import `src/index.ts`」误判成零归属
  - 本任务要抓的两种错判（实跑可复现）：`dsh-ui-plus/tests/smoke.spec.ts` 的抽取结果应当是 `client/ index.ts`（按半区目录裸抽会被误判成单 client）；`dsh-git-worktree/tests/select-css.spec.ts` 应当为空（只读盘，不得抽成 `client/`）
  - 期望：留根 spec 共 18 个，全部属「跨两半区」（`dsh-open-in-editor/smoke`、`dsh-ui-plus/smoke` 两个，抽取结果同时出现 `client/` 与 `index.ts`）或「零半区归属」（其余 16 个：只出现 `shared/` / `version.ts`、或抽取结果为空）
  - 核被搬移的 10 个 spec：`git show --name-status <S5 提交>` 应当出现恰好 10 条搬移记录（`R`；若某个 spec 因 import 改动比例过高被 git 记成 `D` + `A`，则用 `git log --follow -- <目标路径>` 确认历史接上，并在提交说明里注明），第 11 处搬移是 `open-in-editor` 的版本测试、在 S4 由 4.2 交付；目标路径与附 D 的下沉表逐条相同；另跑 `for n in dsh-cost-panel dsh-figma-mcp dsh-git-worktree dsh-open-in-editor dsh-plugin-shared dsh-session-notification dsh-ui-plus; do printf '%s %s\n' "$n" "$(ls packages/$n/tests/*.spec.ts packages/$n/tests/*.spec.tsx 2>/dev/null | wc -l | tr -d ' ')"; done > logs/structure-root-counts.log`，逐包期望为 1 / 3 / 2 / 2 / 2 / 2 / 2
  - `node scripts/check-repo.mjs tests > logs/structure-s5-tests.log 2>&1; echo "exit=$?" | tee -a logs/structure-s5-tests.log`：该段读数必须由 11 处降为 **0**（`R-1-CM-TEST-8` 全部消除，且不得新增 `R-1-CM-TEST-1`）；它与本任务的枚举表互证——段读数证「没有漏搬」，枚举表证「搬对了目录」
  - 逐包 `test` 复跑（8 个包），用例数与通过数各与任务 1 的基线相同
  - 可观察完成条件：`logs/structure-root-specs-final.log` 为 18 行且逐行与附 D 一致；S5 提交的 `R` 记录恰为 10 条且目标与附 D 相同；`logs/structure-root-counts.log` 八行与期望数列逐包相同；`tests` 段 0 命中（`TEST-8` 归零且无 `TEST-1`）；8 个包 `test` 退出码均为 0
  - _Boundary: C6 `TestAttribution`_
  - _Depends: 5.1, 5.2, 5.3, 5.4_
  - _Requirements: 4.3, 4.4, 4.6, 4.7, 5.7_

- [x] 6. 收尾复核（只读，跨组件验证）
- [x] 6.1 分段门禁复核与读数比对
  - 重跑分段聚合：`for s in packages package-json config root scripts halves imports shared deps locales slots docs limits tests; do printf '%s=%s\n' "$s" "$(node scripts/check-repo.mjs "$s" 2>&1 | grep -cE ': R-[0-9]')"; done > logs/structure-final-segments.log`；再跑 `node scripts/check-repo.mjs > logs/structure-final.log 2>&1; echo "exit=$?" | tee -a logs/structure-final.log`（全文落盘，终端只回该聚合表与退出码）
  - 逐段与任务 1 的 `logs/structure-baseline-segments.log` 比对：`halves` 4 → 0、`deps` 1 → 0、`tests` 11 → 0、`imports` 40 → 39，其余 10 段逐段相同（`config` 若已由上游归零，则按 `design.md` 附 E 的换算口径判）
  - 可观察完成条件：`halves=0`、`deps=0`、`tests=0`、`imports=39`，全量读数 = 开工前重采值 − 17（本轮 91 → 74；若 `config` 已归零则 61 → 44）；其余段零增长；退出码仍为 1（按头部口径不算失败）
  - _Boundary: C1–C6（只读复核）_
  - _Requirements: 5.3, 5.5_

- [x] 6.2 全量类型检查、提交边界与边界声明核对
  - `pnpm -r typecheck > logs/structure-final-typecheck.log 2>&1; echo "exit=$?" | tee -a logs/structure-final-typecheck.log`，只回退出码与尾部 10 行；退出码须为 0（断链的权威判据）
  - 逐提交 `git show --name-status` 核对：S1–S5 每个提交只含 `R`（重命名）与 `M`（修改）记录，删除只有 `balance/index.ts` 一处 `D`（个别搬移若因改动比例过高被 git 记为 `D` + `A`，须以 `git log --follow` 证明历史接上，并在提交说明里注明）；不含 `tsconfig.base.json`、任何 `tsconfig.json`、任何 `tsdown.config.ts`、任何 `vitest.config.ts`、`docs/standards/**`、`scripts/check-repo.mjs`、`.oxlintrc.json` 的记录
  - 核对搬移纪律：`git log --follow --name-status` 抽查 4 处源码搬移（M2–M5）与 14 处测试搬移都能跟上历史（`git mv` 而非「删+建」）；`balance/index.ts` 是唯一 `git rm`，不进此核对
  - 核对边界：`git diff` 中不出现 `历史计划归档`、`docs/limits/**`、包 `README.md` 的任何改动
  - 可观察完成条件：`typecheck` 退出码 0；5 个提交的 `--name-status` 全部符合上述形态；`git ls-files packages/dsh-open-in-editor/src` 含 `version.ts` 且不含 `client/plugin-meta.ts`
  - _Boundary: C1–C6（只读复核）_
  - _Depends: 6.1_
  - _Requirements: 5.2, 5.4_

## Implementation Notes

- **基线数字按开工前重采**：任务卡与 `design.md` 附 E 里的 91 / `config` 30 / `imports` 40 是规格生成期读数，本 spec 开工时上游 config-base 已落地，实际基线为 63（`config` 0 / `imports` 42 / `halves` 4 / `deps` 1 / `tests` 11 / `locales` 2 / `slots` 3）。终态判据「开工前重采值 − 17」成立：63 → 46。
- **`tests` 段在 S3 有预期中间态**：3.1 把 `skill.ts` / `skill-contract.ts` 迁入 `src/host/` 后，两个对应 spec 的 import 目标变成 host 半区，于是从「零归属」变成「留根 + 单半区」→ `tests` 段 11 → 12。它们的目录搬迁属 5.2，搬完回到 0。不要在 S3 里顺手下沉它们（会与 5.2 的搬迁路径冲突）。
- **`lib/` 是增量写、不清理**：`tsc -p tsconfig.build.json` 不会删掉源文件已迁走的那份 `.d.ts`。源码搬移后必须手动清掉 `lib/types/**` 下的残影（本轮清了 `figma-mcp` 的 `skill*.d.ts`、`cost-panel` 的 `usage/index.d.ts`、`open-in-editor` 的 `client/plugin-meta.d.ts`），否则「产物清单与基线相同」的判定会把残影算成新增。
- **测试搬移不能靠「加一级 `../`」**：必须按「旧基准解析成包内绝对路径、再按新基准重算」处理，且要同时覆盖静态 `import`/`export from`、动态 `import()`、`vi.mock`、`new URL('...', import.meta.url)` 四类引用。本 spec 的 13 个 spec 搬移全部由这个规则重算，`pnpm -r test` 3599 用例逐包与基线相同。
