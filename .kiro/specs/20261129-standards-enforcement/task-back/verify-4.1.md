# 验证证据 · 任务 4.1（工程基线族判据补齐）· 第 2 轮整改后

命令原始输出：`task-back/impl-4.1.log`（不入库，末段为第 2 轮整改后的注入与验收记录）。
当前代码状态：`scripts/check-repo.mjs` + `inventory.md` 两处改动（无提交、未改 `tasks.md`）。
恢复方式全为 `git checkout -- <路径>`（临时包 `rm -rf packages/tmp-pure-node`，临时脚本
`rm scripts/tmp-verify.*` / `rm scripts/lib/evil.ts`）；未使用 `git stash` / `git reset --hard`。

## 1 判据集合映射（RT 15 条 → 分支）

| 条款 | 条款所述判据集合 | 映射到的分支 | 无分支条目 |
| --- | --- | --- | --- |
| RT-1 | `.nvmrc` 版号落在各包 `engines.node` 的 major 范围 | **新增** `checkNodeVersion()`（`package-json` 段）：range 解析成区间后与 `[major.0.0, (major+1).0.0)` 求交（major 语义，`22` / `>=22` / `^22.0.0` 均通过） | 无（原本整条无分支） |
| RT-2 | `type`＝module；`main`/`types` 指向产物；`exports` 键集按包形态等集（缺失 / 多出同判）；`.` 与 `./client` 的 `types`+`default` 双键且指向存在产物；`./src/*`、`./package.json` 直出；共享库直指 `./src/**` | 既有（`type` / `main` / 缺键）；**新增** 多出键、`types` 字段、双键与产物指向、共享库 src 直指、纯 Node 三键档 | 无。「必须存在的文件」按「等于工厂产物路径」判（产物落 `lib/` 即存在）；纯 Node 档仓内无实包，用临时包注入验证 |
| RT-3 | 包 `tsconfig.json` 必须 `extends` 仓库根 `tsconfig.base.json`，禁自包含复制 | **补** 目标判据：`extends` 值按包目录解析为绝对路径后须等于仓库根 base；缺键 / 包说明符 / 错目标三者都报 | 无（首轮只判键存在，第 1 轮整改补上目标判定） |
| RT-4 | `tsdown.config.ts` 由共享工厂产出；包内只传包名与入口；纯 Node 侧传 `client: false` 且不传浏览器入口 | 既有工厂判；**新增** 纯 Node 侧分档 | 无（仓内无纯 Node 侧包，临时包两条注入验证） |
| RT-5 | `vitest.config.ts` 由共享工厂产出 | 既有 | 无 |
| RT-6 | 8 个固定开关取值；只在根 base 声明；包内不得覆盖 | **新增** `checkCompilerSwitches()`（`config` 段） | 无（判定面止于 `packages/*/tsconfig.json`，见 §4 CONCERN-4） |
| RT-7 | 版本 lockstep 四点 | 既有 `deps` 段 | 无（报出编号为 `R-2-CM-DEP-2`，非缺口） |
| RT-8 | `bundle.patch` 存在；`engines.dsh` 下限全仓统一；`client.inject` ⇄ `devDependencies` 平台包集合一致 | 既有 patch 判；**新增** `checkDshEngines()` | **`client.inject` ⇄ 依赖面**：现仓两个方向都恒红，未建（CONCERN-1） |
| RT-9 | 平台包只进 peer/dev；workspace 包写 `workspace:*` | 既有（workspace 成员以 `@heavenzhen999/` 前缀识别，等同当前 workspace 集） | 无 |
| RT-10 | `files` 只含 `lib` / `cordis.patch.yml` / `README.md`（+ `assets`） | 既有（允许集另含 `SKILL.md`，宽于条款） | **条款白名单与实现允许集不一致**（CONCERN-2） |
| RT-11 | 根级条目 ⊆ 白名单（文件 + 四个目录） | 既有（只判根级文件与四目录存在性，不判一级目录越界） | **根级一级目录越界无判据**（CONCERN-3） |
| RT-12 | `tsdown`/`tsc` 的 `outDir` 一律包内 `lib/`；`lib/` 不入库 | **新增** `artifacts` 段（`SEGMENTS` 18 → 19 项）；入库面走 `listTrackableFiles()` 的已追踪面 | 无 |
| RT-13 | `scripts/` 下脚本后缀 `.mjs` 且 kebab-case；包内不得重复实现仓库级脚本 | **补** 后缀判据（`scripts/` 下可入库文件后缀非 `.mjs` 即报）；**命名面独立判**（去末段后缀后各段须 kebab-case）；**放行只免后缀一项**：被包内 `tsdown.config.ts` / `vitest.config.ts` 以**导入说明符** import 的 `scripts/lib/*.ts`（放行集由 `parseImports()` 解析的导入语句得出，注释与普通字符串里的同一路径不构成导入）；**新增** 包级 `check:*` 面 | 无（`scripts/lib/*.ts` 两处共享工厂按登记偏离放行，见 CONCERN-5） |
| RT-14 | `src/index.ts` 唯一 Node 侧入口；`version.ts` 唯一版本出口 | 既有 `halves` 段（版本常量出口）；入口唯一性由 RT-4 的工厂单入口 + RT-2 的 `main` 判 | 无 |
| RT-15 | 根 `.oxfmtrc.json` 唯一；`fmt:check` 无差异 | 既有 `gates.mjs` 的 `fmt:check` 步（按任务要求不新造段） | 无 |

## 2 第 1 轮整改处置

| 项 | 处置 |
| --- | --- |
| R1 RT-3 不判 `extends` 目标 | 改判目标：`parseJsonc()` 读 `extends` 值 → 以包目录解析为绝对路径 → 须等于仓库根 `tsconfig.base.json`；缺键仍报原文案，包说明符（解析不出）与错目标各报一条并带行号 |
| R2 RT-13 不判后缀 | 取面改 `trackableFiles(scripts/)`，后缀非 `.mjs` 报「脚本文件后缀必须是 .mjs」，命名非 kebab 报「脚本文件名必须是 kebab-case」；`scripts/lib/` 下的编译期配置工厂只免「后缀 `.mjs`」一项（放行集见 §2.2 的 R7：按导入语句得出，命名面照判）。理由：条款「后缀 `.mjs`」的可执行脚本面不覆盖编译期配置工厂——它们不可直接执行，且 tsc 的 `allowJs` 关闭，改成 `.mjs` 会让包内 `.ts` 配置失去类型；此偏离已登记在清点表 RT-13 的差异列 |
| R3 RT-1 严于条款 | 改为 major 语义：range 解析成区间（含 npm 的部分版本刻度：`22`＝`22.x`、`>22`＝`>=23`、`<=22`＝`<23`），与 `[major.0.0, (major+1).0.0)` 求交；`.nvmrc` 只取 major 参与判定 |
| R4 §1 两行失实 | RT-3 / RT-13 两行已按整改后的实际分支改写 |
| R5 `artifacts` 取面 | 去掉 `spawnSync` 与 `git ls-files` 直连；入库面改用 `listTrackableFiles(join(REPO_ROOT,'packages'))` 的已追踪面 + `^packages/[^/]+/lib/` 过滤（被 `.gitignore` 收掉的未追踪产物天然不在该面上）。`node:child_process` 不再被本文件引用，`resolve` 从已有的 `node:path` 引入 |

## 2.1 第 1 轮的注入 / 恢复逐例（33 例，含成对合规对照）

`红`＝注入后须 RC=1 且报该条款；`绿`＝注入后须 RC=0（合规形态对照，防「判得过头」）。

| 例 | 段 | 注入 | 期望 | 注入 RC / 命中 | 恢复 RC | 首条（截断） |
| --- | --- | --- | --- | --- | --- | --- |
| R1-rt3-wrong-target | config | `extends` → `../../tsconfig.other.json` | 红 | 1 / 1 | 0 | `packages/dsh-open-in-editor/tsconfig.json:2: R-1-CM-RT-3: \`extends\` 的 ../../tsconfig.other.json 不是仓库根 tsconfig.base.json` |
| R1-rt3-bare-specifier | config | `extends` → `dsh-shared-config` | 红 | 1 / 1 | 0 | `…tsconfig.json:2: R-1-CM-RT-3: \`extends\` 的 dsh-shared-config 不是指向仓库根 tsconfig.base.json 的相对路径（判定无法执行：…）` |
| R1-rt3-missing-extends | config | 删 `extends` 键 | 红 | 1 / 1 | 0 | `…tsconfig.json: R-1-CM-RT-3: 未继承 tsconfig.base.json（不得逐字复制 compilerOptions）` |
| R1-rt3-correct-target | config | 保持正确目标 | 绿 | 0 / 0 | 0 | — |
| R2-rt13-sh-suffix | scripts | 新建 `scripts/tmp-verify.sh` | 红 | 1 / 1 | 0 | `scripts/tmp-verify.sh: R-1-CM-RT-13: 脚本文件后缀必须是 .mjs` |
| R2-rt13-ts-suffix | scripts | 新建 `scripts/tmp-verify.ts` | 红 | 1 / 1 | 0 | `scripts/tmp-verify.ts: R-1-CM-RT-13: 脚本文件后缀必须是 .mjs` |
| R2-rt13-kebab | scripts | 新建 `scripts/TmpVerify.mjs` | 红 | 1 / 1 | 0 | `scripts/TmpVerify.mjs: R-1-CM-RT-13: 脚本文件名必须是 kebab-case` |
| R2-rt13-factory-exempt | scripts | 现仓两个 `scripts/lib/*.ts` 工厂（被配置以导入语句引用） | 绿 | 0 / 0 | 0 | — |
| R2-rt13-lib-unimported-ts | scripts | 新建 `scripts/lib/tmp-unimported.ts`（无配置引用） | 红 | 1 / 1 | 0 | `scripts/lib/tmp-unimported.ts: R-1-CM-RT-13: 脚本文件后缀必须是 .mjs` |
| R3-rt1-major-only-22 | package-json | `engines.node` → `"22"` | 绿 | 0 / 0 | 0 | — |
| R3-rt1-major-ge-22 | package-json | `engines.node` → `">=22"` | 绿 | 0 / 0 | 0 | — |
| R3-rt1-caret-22 | package-json | `engines.node` → `"^22.0.0"` | 绿 | 0 / 0 | 0 | — |
| R3-rt1-exact-22-20-0 | package-json | `engines.node` → `"22.20.0"` | 绿 | 0 / 0 | 0 | — |
| R3-rt1-caret-20 | package-json | `engines.node` → `"^20.0.0"` | 红 | 1 / 1 | 0 | ``…R-1-CM-RT-1: `engines.node` 的 ^20.0.0 不含 .nvmrc 的 major（.nvmrc 为 22.20.0）`` |
| R3-rt1-ge-24 | package-json | `engines.node` → `">=24.0.0"` | 红 | 1 / 1 | 0 | ``…R-1-CM-RT-1: `engines.node` 的 >=24.0.0 不含 .nvmrc 的 major（.nvmrc 为 22.20.0）`` |
| R3-rt1-lt-22 | package-json | `engines.node` → `"<22.0.0"` | 红 | 1 / 1 | 0 | ``…R-1-CM-RT-1: `engines.node` 的 <22.0.0 不含 .nvmrc 的 major（.nvmrc 为 22.20.0）`` |
| R5-artifacts-untracked-lib | artifacts | 新建 `packages/dsh-open-in-editor/lib/tmp-note.js`（未追踪、被 ignore） | 绿 | 0 / 0 | 0 | — |
| R5-artifacts-outdir-pkg | artifacts | `tsconfig.build.json` 的 `outDir` → `dist` | 红 | 1 / 1 | 0 | `packages/dsh-open-in-editor/tsconfig.build.json:8: R-1-CM-RT-12: 产物目录 dist 不在包内 lib/ 下` |
| R5-artifacts-outdir-factory | artifacts | 共享工厂两处 `outDir: 'lib'` → `'dist'` | 红 | 1 / 2 | 0 | `scripts/lib/tsdown.base.ts:157: R-1-CM-RT-12: 产物目录 dist 不在包内 lib/ 下` |
| rg-rt2-extra-key | package-json | `exports` 增 `./extra` 键 | 红 | 1 / 1 | 0 | ``…R-1-CM-RT-2: `exports` 多出 ./extra 键（该包形态的键集为 . / ./client / ./src/* / ./package.json）`` |
| rg-rt2-types-field | package-json | 包级 `types` → `lib/types/wrong.d.ts` | 红 | 1 / 1 | 0 | ``…R-1-CM-RT-2: `types` 必须为 lib/types/index.d.ts`` |
| rg-rt2-subkey-target | package-json | `exports["."].default` → `./lib/does-not-exist.js` | 红 | 1 / 1 | 0 | ``…R-1-CM-RT-2: `exports["."].default` 指向 ./lib/does-not-exist.js，产物入口为 ./lib/index.js`` |
| rg-rt2-subkey-missing | package-json | 删 `exports["."].types` | 红 | 1 / 1 | 0 | ``…R-1-CM-RT-2: `exports["."]` 缺 types 子键（产物入口 ./lib/types/index.d.ts）`` |
| rg-rt2-shared-src | package-json | 共享库 `exports["."].types` → `./lib/index.ts` | 红 | 1 / 1 | 0 | ``…R-1-CM-RT-2: `exports["."]` 的 ./lib/index.ts 未直指 ./src/**`` |
| rg-rt2-pure-node-tier | package-json | 临时包（无 `dsh.client`，三键档缺 `./package.json`） | 红 | 1 / 1 | 0 | ``packages/tmp-pure-host/package.json: R-1-CM-RT-2: `exports` 缺 ./package.json 键`` |
| rg-rt4-no-client-false | config | 临时包 `tsdown.config.ts` 不传 `client: false` | 红 | 1 / 1 | 0 | `packages/tmp-pure-host/tsdown.config.ts: R-1-CM-RT-4: 纯 Node 侧包未传 \`client: false\`（…）` |
| rg-rt4-client-entry | config | 临时包传 `client: 'src/client/index.ts'` | 红 | 1 / 1 | 0 | `packages/tmp-pure-host/tsdown.config.ts: R-1-CM-RT-4: 纯 Node 侧包传了浏览器侧入口 'src/client/index.ts'（…）` |
| rg-rt6-base-switch | config | `tsconfig.base.json` 的 `verbatimModuleSyntax` → `false` | 红 | 1 / 1 | 0 | `tsconfig.base.json:27: R-1-CM-RT-6: 固定集开关 verbatimModuleSyntax 的取值为 false，要求 true` |
| rg-rt6-pkg-override | config | 包内 `tsconfig.json` 加 `compilerOptions.verbatimModuleSyntax` | 红 | 1 / 1 | 0 | `packages/dsh-open-in-editor/tsconfig.json:4: R-1-CM-RT-6: 包内 tsconfig 覆盖了编译开关 verbatimModuleSyntax（…）` |
| rg-rt8-engines-dsh | package-json | 一包 `dsh.engines.dsh` → `>=0.2.0` | 红 | 1 / 1 | 0 | ``…R-1-CM-RT-8: `dsh.engines.dsh` 的下限 >=0.2.0 与全仓统一的 >=0.1.7-rc.1 不一致`` |
| rg-rt8-missing-engines | package-json | 删一包 `dsh.engines.dsh` | 红 | 1 / 1 | 0 | ``…R-1-CM-RT-8: `dsh.engines.dsh` 未声明下限（判定无法执行：…）`` |
| rg-rt1-missing-nvmrc | package-json | `.nvmrc` 移出仓库 | 红 | 1 / 1 | 0 | `.nvmrc: R-1-CM-RT-1: 缺少开发版号真源（判定无法执行：…）` |
| rg-rt13-pkg-script | scripts | 包 `scripts` 增 `check:repo` | 红 | 1 / 1 | 0 | `packages/dsh-open-in-editor/package.json: R-1-CM-RT-13: 包 scripts 出现仓库级命令 check:repo（…）` |

## 2.2 第 2 轮整改（R7）：RT-13 放行面只认导入说明符

改法：`configFactoryModules()` 不再扫包配置全文，改为对 `tsdown.config.ts` / `vitest.config.ts` 调
`parseImports()`，只取**相对说明符**且尾段匹配 `scripts/lib/<名>.ts` 的导入语句；放行只作用于
「后缀非 `.mjs`」一项，命名面独立判（`KEBAB_STEM`：去末段后缀后各段须 kebab-case，故
`tsdown.base.ts` 合规、`Evil.ts` 违规）。

| 例 | 注入 | 期望 | 实测 | 首条（截断） |
| --- | --- | --- | --- | --- |
| R7-evil-unreferenced | 新建 `scripts/lib/evil.ts`，无任何引用 | 红 | RC=1 / 命中 1 | `scripts/lib/evil.ts: R-1-CM-RT-13: 脚本文件后缀必须是 .mjs` |
| R7-evil-comment-mention | 同上 + 在 `tsdown.config.ts` 加注释 `// 参见 scripts/lib/evil.ts` | 红 | RC=1 / 命中 1 | 同上（注释不产生放行） |
| R7-evil-string-mention | 同上 + 在 `tsdown.config.ts` 加 `const hint = 'scripts/lib/evil.ts'` | 红 | RC=1 / 命中 1 | 同上（普通字符串不产生放行） |
| R7-evil-real-import | 同上 + 在 `tsdown.config.ts` 加 `import '../../scripts/lib/evil.ts'` | 绿 | RC=0 / 命中 0 | —（真实导入放行后缀） |
| R7-evil-import-removed | 删掉该 `import` 行、文件保留 | 红 | RC=1 / 命中 1 | 同上（删导入即不再放行） |
| R7-evil-name-still-judged | 新建 `scripts/lib/Evil.ts` 并以真实 import 引用 | 红（仅命名） | RC=1 / 命名 1、后缀 0 | `scripts/lib/Evil.ts: R-1-CM-RT-13: 脚本文件名必须是 kebab-case` |
| R7-factories-baseline | 现仓 `tsdown.base.ts` / `vitest.base.ts`（均被配置 import） | 绿 | RC=0 / 命中 0 | — |

## 3 验收读数（第 2 轮整改后最终代码状态）

| 命令 | RC | 尾部 |
| --- | --- | --- |
| `node scripts/check-repo.mjs package-json` | 0 | `check:repo通过（扫描 1 段 / 10 包（插件包 9 + 源码直出共享库 1））` |
| `node scripts/check-repo.mjs config` | 0 | 同上 |
| `node scripts/check-repo.mjs root` | 0 | 同上 |
| `node scripts/check-repo.mjs scripts` | 0 | 同上 |
| `node scripts/check-repo.mjs halves` | 0 | 同上 |
| `node scripts/check-repo.mjs artifacts` | 0 | 同上 |
| `node scripts/check-repo.mjs`（全段） | 0 | `check:repo通过（扫描 19 段 / 10 包…）` |
| `pnpm check:standards` | 0 | `check:standards通过（19 个族登记、143 条条款、20 条规则登记 / 20 条启用）` |
| `pnpm lint` | 0 | `oxlint --config .oxlintrc.json --format=unix --deny-warnings packages scripts` 零告警 |
| `pnpm fmt:check` | 0 | `All matched files use the correct format.`（741 文件） |

## 4 CONCERNS（判据集合与条款正文的残余偏离，均已登记在 `inventory.md` 的「差异」列）

1. **RT-8 的 `client.inject` ⇄ `devDependencies` 集合一致未建**：现仓 7 包的 inject 项未在任何
   依赖面声明（如 `dsh-cost-panel` 的 `@deepseek-ai/dsh-client-ui-settings-plugins`），9 包的
   `devDependencies` 又含未注入的平台包（如 `dsh-tools`、`dsh-client-ui-slots`），两个方向各自
   恒红。消除须改 12 份 `package.json`（连带 lockfile 与运行期注入面），超出「不改变对外行为的最小
   改动」。4.2 若要注入 RT-8 的「删除 inject 项对应 devDependency」一条，会撞到这条未建分支。
2. **RT-10 允许集宽于条款**：实现允许 `SKILL.md`，条款只允许 `lib` / `cordis.patch.yml` /
   `README.md`（+ `assets`）；`dsh-figma-mcp` 实际发布 `SKILL.md`（随包技能），收窄即改变发布
   内容，未动。
3. **RT-11 不判根级一级目录越界**：根下有入库目录 `design/`（设计稿），不在条款白名单内；判它
   须删除已入库目录，超出 C3/C8 边界。
4. **RT-6 判定面止于 `packages/*/tsconfig.json`**：`tsconfig.build.json` 的 `noEmit: false` 是
   emit 声明的必需取值，按「包内不得覆盖」判会让 12 包恒红且改不了行为；其产物目录由 RT-12 判。
5. **RT-13 的「后缀 `.mjs`」对 `scripts/lib/*.ts` 的登记偏离**：两个文件是 tsdown / vitest 的
   共享工厂，被包内配置以**导入说明符** import（`parseImports()` 解析；注释与普通字符串不产生
   放行），放行只免「后缀 `.mjs`」一项、kebab 命名照判。不可直接执行，改成 `.mjs` 会让包内 `.ts`
   配置失去类型（tsc 的 `allowJs` 关闭）。条款正文收窄属 C6（4.2 / 条款修订），本任务不改。
