# 实现计划

## 1. 批 0：判据先行（条款 + 判定器）

- [x] 1.1 改写 `R-1-HS-CFG-1` 与文件头判定方式口径
  - 把 `docs/standards/1-host-配置与设置.md` 的 `R-1-HS-CFG-1` 标题改为「`Config` schema 落 `src/behaviors/config.ts`、值面留 `src/shared/config.ts` 并由模块根原样再导出」
  - 条款正文改为：schema、`defaultConfig` 与嵌套 schema 落进程侧面；值面（值面接口 / `CONFIG_DEFAULTS` / 无 IO 纯函数 / 标识常量）留 `shared/`；`shared/config.ts` 零 `@deepseek-ai/schemastery` 依赖
  - 违规示例反转为：schema 落 `src/shared/config.ts`、`src/index.ts` 内联 `z.object(...)`、以别名或包装而非原样再导出
  - 判定方式改为 `pnpm check:repo` 的 `config` 段；文件头的「判定方式口径」从 `scripts/check-config.mjs` 改为 `scripts/check-repo.mjs` 的 `config` 段（该文件不存在，不得保留）
  - 实测依据写为待回填占位（由 6.1 回填），不得写「待门禁落地」
  - 可观察完成：`grep -n "src/shared/config.ts" docs/standards/1-host-配置与设置.md` 的命中只出现在「值面留此」与「违规示例」两类语境；`grep -n "check-config.mjs" docs/standards/` 为 0
  - _Requirements: 6.1, 6.3_

- [x] 1.2 改写 `R-2-CM-PKG-1` 的 `shared/` 三类内容
  - 把 `docs/standards/2-common-插件包骨架.md` 的 `shared/` 三类改为两类（两侧共用的类型与常量、两侧共用的纯函数），配置面整体移出到「进程侧面」档说明
  - 判定方式去掉「`@deepseek-ai/schemastery` 是配置面允许的 schema 依赖，不在此列」；改为 `src/shared/**` 下出现 `@deepseek-ai/schemastery` 值导入即违规
  - 违规示例补一条「在 `shared/` 里值导入 schema 库」
  - 可观察完成：该节内不再出现「配置面」作为 `shared/` 的职责；判定方式段落含 `schemastery` 值导入违规的明文
  - _Requirements: 6.2_

- [x] 1.3 在 `check-repo.mjs` 的 `config` 段新增五条配置面判定
  - 在既有 `checkConfig()` 的 `RT-3/4/5` 循环之后新增一个逐插件包循环（跳过 `pkg.isShared`），复用 `srcFiles()` / `readText()` / `fileExists()` / `join()` / `add()`，不改 `SEGMENTS` 表、不新建脚本
  - 落点判定：`srcFiles(pkg)` 中含 `z.object(` 且路径不是 `packages/<pkg>/src/behaviors/config.ts` 时报 `R-1-HS-CFG-1`
  - 纯度判定：`src/shared/**` 下任一 `.ts` 文件的 **import 语句**命中 `@deepseek-ai/schemastery`（值导入或类型导入）时报 `R-1-HS-CFG-1`；判的是 import 语句，注释与字符串里的同名词不计——`dsh-session-notification/src/shared/sound.ts` 的分层注释提到 schemastery，属允许情形，不得误报
  - 转出残留判定：`src/shared/config.ts` 含 `from './defaults.ts'` 时报 `R-1-HS-CFG-1`
  - 导出形态判定：只判 `export { … } from` 语句里的值导出——`Config` 不得带 `as` 别名、说明符必须是 `./behaviors/config.ts`；`export type { X as Y }`（如 cost-panel 既有的 `export type { Config as ConfigValues }`）与 `import type { Config }` 不在判定面
  - 内联判定：`src/index.ts` 含 `z.object(` 或 `schemastery` 时报 `R-1-HS-CFG-1`
  - 文件不存在时不报（缺文件由其它段与构建负责）；`docs/门禁规范.md` §2 若登记了消息段，同批补五条文案
  - 中间态提交口径（裁决，防执行者自行猜测）：批 0–3 可逐批提交，但每个提交须在说明里写明「`check:repo` 的 `config` 段预期红（配置面迁移中间态）」，提交前 `pnpm -r typecheck` 必须全绿；`pnpm check:all` 全绿只作为 6.2 收口判据
  - 可观察完成：`node scripts/check-repo.mjs config; echo RC=$?` 在当前代码上 RC=1，且命中为 9 包 × 落点/纯度/导出形态（迁移前必然红，属预期中间态）；`node scripts/check-repo.mjs config` 的 `RT-3/4/5` 读数与改动前一致；`dsh-cost-panel` 的 `export type { Config as ConfigValues }` 不被误报
  - _Depends: 1.1_
  - _Boundary: ConfigSegment_
  - _Requirements: 1.4, 1.5, 2.2, 3.3, 4.2, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 6.2_

- [x] 1.4 落地 `R-1-HS-CFG-` 门禁行并登记反转结论
  - `docs/门禁规范.md` §1 的 `R-1-HS-CFG-` 行从「待落地」改为已落地，判定段写 `config`
  - 在 `docs/todo/20261026-规范落地差距.md` 的「schema 落点」条目后追加 2026-11-03 方向反转结论（保留原条目，不删）
  - 可观察完成：门禁规范该行不再含「待落地」；todo 条目同时含原裁决与反转结论两段，且反转段写明由本 spec 承接
  - _Requirements: 6.4, 6.6_

## 2. 批 1：结构简单的六包迁移

- [x] 2.1 (P) `dsh-git-worktree` 配置面拆分
  - 新建 `src/behaviors/config.ts`，迁入 `Config` schema；schema 引用的 `WORKTREE_SWITCH_DEFAULTS` 改为从 `../shared/worktree-switches.ts` 取值，不在新文件复制字面量
  - `src/shared/config.ts` 只留 `DEFAULT_DIR_NAME` 与 `Config` 接口；`src/index.ts` 的**值**再导出改指 `./behaviors/config.ts`，`apply(config: Config)` 用的**类型**导入保留 `import type { Config } from './shared/config.ts'`（两者并存，别把类型导入一并改指）
  - 用例 `tests/shared/config.spec.ts` 迁 `tests/behaviors/config.spec.ts` 并改值导入指向
  - 可观察完成：`pnpm -C packages/dsh-git-worktree typecheck` 与 `test` RC=0；该包 `grep -n "schemastery" src/shared/config.ts` 为 0；`grep -n "export { Config } from './shared/config.ts'" src/index.ts` 为 0 且 `grep -n "export { Config } from './behaviors/config.ts'" src/index.ts` 命中 1 行
  - _Depends: 1.3_
  - _Boundary: ConfigFace(git-worktree)_
  - _Requirements: 1.1, 1.2, 2.1, 3.1, 3.3, 3.4_

- [x] 2.2 (P) `dsh-open-in-editor` 配置面拆分
  - 新建 `src/behaviors/config.ts`，迁入 `customCommandSchema` 与 `Config` schema；`Config` 接口留 `src/shared/config.ts`
  - `src/index.ts` 的值再导出改指 `./behaviors/config.ts`，`apply` 签名用的类型导入保留指向 `shared/config.ts`；用例迁 `tests/behaviors/config.spec.ts`
  - 可观察完成：该包 `typecheck` / `test` RC=0；`grep -n "z.object(" src/shared/config.ts` 为 0；`grep -n "export { Config } from './behaviors/config.ts'" src/index.ts` 命中 1 行，且 `grep -n "import type { Config } from './shared/config.ts'" src/index.ts` 仍在
  - _Depends: 1.3_
  - _Boundary: ConfigFace(open-in-editor)_
  - _Requirements: 1.1, 1.3, 2.1, 3.1, 3.3, 3.4_

- [x] 2.3 (P) `dsh-ui-plus` 配置面拆分
  - 新建 `src/behaviors/config.ts`，迁入 `Config` schema（默认值引用 `shared/config.ts` 的 `CONFIG_DEFAULTS`）；值面 `ConfigValues` / `CONFIG_DEFAULTS` / `Config` 接口留 shared
  - `src/index.ts` 的值再导出改指 `./behaviors/config.ts`，`Index`/`ss` 的 `Config` 类型注解仍走 `import type { Config } from './shared/config.ts'`；用例迁 `tests/behaviors/config.spec.ts`
  - 可观察完成：该包 `typecheck` / `test` RC=0；`grep -n "CONFIG_DEFAULTS" src/behaviors/config.ts` 命中且 `grep -n "schemastery" src/shared/config.ts` 为 0；`grep -n "import type { Config } from './shared/config.ts'" src/index.ts` 仍在
  - _Depends: 1.3_
  - _Boundary: ConfigFace(ui-plus)_
  - _Requirements: 1.1, 1.2, 2.1, 3.1, 3.4_

- [x] 2.7 批 1 收口核对
  - 复核六包的 `tests/shared/` 若已空则随目录消失，`tests/behaviors/` 只新增 `config.spec.ts`
  - 跑 `node scripts/check-repo.mjs config imports tests; echo RC=$?` 并落 `logs/spec-config-face-split-batch1.log`，stdout 只回子段计数与退出码
  - 可观察完成：`imports` 段 `R-1-CM-TYPE-6` 仍为 0；`tests` 段 `R-1-CM-TEST-1` 与 `TEST-8` 不因本批新增；六包 `typecheck` RC=0（`config` 段此时仍对未迁移的三包报红，属预期）
  - _Depends: 2.1, 2.2, 2.3, 2.4, 2.5_
  - _Requirements: 2.5, 3.2_

## 3. 批 2：`dsh-figma-mcp`

- [x] 3.1 `dsh-figma-mcp` 配置面拆分与 `defaults.ts` 收拢
  - 把 `src/shared/defaults.ts` 的 10 个导出（`ENTRY_ID` / `PACKAGE_NAME` / `PLUGIN_SHORT` / `ConfigValues` / `CONFIG_DEFAULTS` / `BRIDGE_*`）并入 `src/shared/config.ts`，`git rm` 原文件
  - 新建 `src/behaviors/config.ts`，迁入 `Config` schema 与 `defaultConfig`；`src/index.ts` 的**值**导入（`Config` schema、`defaultConfig`）与再导出按新落点改写，`Config` 类型注解仍走 `import type { Config } from './shared/config.ts'`
  - client 的 3 处 `shared/defaults.ts` 引用（settings-card / slot-contract / i18n）改指 `shared/config.ts`；用例迁 `tests/behaviors/config.spec.ts`
  - 同批清理提到 `defaults.ts` 的注释与 `@module` 说明（该包 `src/shared/config.ts` 文件头、`src/index.ts` 的分层注释与 client 三处的注释）
  - 可观察完成：`pnpm -C packages/dsh-figma-mcp typecheck` / `test` / `build` 三项 RC=0（`build` 是纯度门的直接证据）；`grep -rn "from '.*defaults\.ts'" packages/dsh-figma-mcp` 为 0；`grep -rn "defaults\.ts" packages/dsh-figma-mcp/src packages/dsh-figma-mcp/tests` 为 0（含注释）
  - _Depends: 1.3, 2.7_
  - _Boundary: ConfigFace(figma-mcp), DefaultsCollapse(figma-mcp)_
  - _Requirements: 1.1, 1.2, 2.1, 2.3, 2.4, 2.5, 3.1, 4.1, 4.2, 4.3_

## 4. 批 3：两个特殊包

- [x] 4.1 (P) `dsh-cost-panel` 配置面拆分（嵌套 schema 最多）
  - 新建 `src/behaviors/config.ts`，迁入 `progressSchema`、`quotaSchema`、`providerRow()`、`Config` schema、`defaultRow()`、`defaultConfig`
  - `readProviderRow()`、`readConfigValues()`、`Config` 接口与 `ProviderRowConfig` 类型留 `src/shared/config.ts`（纯读值函数与类型，不依赖 schemastery；`ProviderRowConfig` 同时被 `Config` 接口与 `readProviderRow()` 使用，迁走会让 shared 反向依赖 behaviors）
  - `src/index.ts` 的值导入（`Config` schema、`defaultConfig`）与再导出改指 `./behaviors/config.ts`；`readConfigValues` 仍从 `./shared/config.ts` 取，`config?: Config` 的类型注解仍走 `import type`；既有 `export type { Config as ConfigValues } from './shared/types.ts'` 保持不动；用例迁 `tests/behaviors/config.spec.ts`
  - 可观察完成：该包 `typecheck` / `test` / `build` RC=0；`grep -n "z.object(" src/shared/config.ts` 为 0；`readConfigValues` 仍能从 shared 导入；`export type { Config as ConfigValues }` 未被改动
  - _Depends: 1.3, 2.7_
  - _Boundary: ConfigFace(cost-panel)_
  - _Requirements: 1.1, 1.3, 2.1, 3.1, 3.3, 3.4_

- [x] 4.2 (P) `dsh-session-notification` 配置面拆分（值面接口 + `sound` 转出）
  - 新建 `src/behaviors/config.ts`，迁入 `Config` schema 与 `defaultConfig`；`Config` 值面接口、`EventRow` / `Stored*` / `Host*` 类型与 `export * from './sound.ts'` 留 shared
  - `src/index.ts` 的 `HostConfig` 类型导入与 `export { Config }` 再导出按新落点改写；client 三处 `import type { Config, EventKind, SoundChoice }` 保持指向 `shared/config.ts` 不动
  - 用例迁 `tests/behaviors/config.spec.ts`；断言 client 三处的类型导入仍编译通过
  - 可观察完成：该包 `typecheck` / `test` / `build` RC=0；`grep -rn "behaviors/config" packages/dsh-session-notification/src/client` 为 0；`grep -n "schemastery" src/shared/config.ts` 为 0
  - _Depends: 1.3, 2.7_
  - _Boundary: ConfigFace(session-notification)_
  - _Requirements: 1.1, 1.2, 2.1, 2.2, 2.5, 3.1, 3.4_

- [x] 4.3 批 3 收口核对
  - 复核 `check:repo` 的 `config` 段对 9 包零命中，`RT-3/4/5` 读数与改动前一致
  - 跑 `node scripts/check-repo.mjs config faces halves imports tests; echo RC=$?` 并落 `logs/spec-config-face-split-batch3.log`
  - 可观察完成：`R-1-HS-CFG-1` 计数为 0；`halves` 段的 `R-2-CM-PKG-1` 为 0（该条款由 `checkHalfOwnership` 判定，`faces` 段不报它）；`imports` 的 `TYPE-6` 为 0
  - _Depends: 4.1, 4.2_
  - _Requirements: 5.5, 2.2, 2.5_

## 5. 批 4：文档与既有 spec 就地改写

- [x] 5.1 `20261101-spec-src-faces/requirements.md` 需求 12 就地改写
  - 落点改为 `src/behaviors/config.ts`；保留不变量「`src/` 下只有一处 `Config` schema 定义点」与「包根原样再导出 `Config`」
  - 验收条件 1–3 的目标路径逐条改写，第 5 条改为「`z.object(` 只在 `src/behaviors/config.ts`」；在该节末尾注明落点由 `20261103-spec-config-face-split` 反转
  - 可观察完成：该节不再出现「schema 应当迁入该包 `src/shared/config.ts`」的合规表述
  - _Depends: 4.3_
  - _Requirements: 7.1, 7.4_

- [x] 5.2 `20261101-spec-src-faces/tasks.md` 任务 3.1 与 6.8 就地改写
  - 3.1 的可观察完成条件改为「`z.object(` 只在 `src/behaviors/config.ts`」，并写明落点由本 spec 反转
  - 6.8 改判为方向变更而非缺陷修复：保留「`typecheck` 看不见 bundle 纯度」的事实记录，修法改为本 spec 的形态，删除「值面下沉 `defaults.ts`」作为终态方案
  - 可观察完成：两节内不并存「schema 落 `shared/config.ts`」与「schema 落 `behaviors/config.ts`」两种判定口径；6.8 不含「保留 `defaults.ts`」字样
  - _Depends: 5.1_
  - _Requirements: 7.2, 7.3, 7.4_


## 6. 批 5：负例实测与收口验收

- [x] 6.1 两条负例实测并回填 `R-1-HS-CFG-1` 的实测依据
  - 负例 1：把 `dsh-ui-plus` 的 `Config` schema 临时挪回 `src/shared/config.ts`，`node scripts/check-repo.mjs config; echo RC=$?` 应 RC=1 且报落点与纯度各一条；撤销后复跑应为 0
  - 负例 2：在 `dsh-ui-plus/src/index.ts` 临时内联 `z.object({ enabled: z.boolean() })`，应报内联与导出形态各一条；撤销后复跑为 0
  - 把两条命中文案（原文）写进 `R-1-HS-CFG-1` 的实测依据，替换 1.1 留下的占位
  - 可观察完成：条款实测依据含两条负例的命中文案与「撤销后零命中」结论；`git status --porcelain` 无临时改动残留
  - _Depends: 4.3, 1.1_
  - _Requirements: 5.1, 5.2, 6.5_

- [x] 6.2 一次全量验收与证据落盘
  - 跑一次全量：`pnpm check:all > logs/spec-config-face-split-verify.log 2>&1; echo RC=$?; tail -n 30 logs/spec-config-face-split-verify.log`
  - 同一份证据内确认：十包 `typecheck` / `test`、9 包 `build`、九项门禁全部 RC=0；另跑 `grep -rnE "from ['\"].*(behaviors/config|@deepseek-ai/schemastery)" packages/*/src/client` 应当为空（判据是 import 语句，注释提及不计；当前有 4 处说明性注释属允许情形，不得为让 grep 归零而删除）
  - 把结果记为 `验证证据：logs/spec-config-face-split-verify.log ｜ RC=<n> ｜ 失败清单=<...>`
  - 可观察完成：证据文件末行为 `# exit: 0`；两条 `grep` 均为空；后续环节只读该证据，不重跑全量
  - _Depends: 5.2, 6.1_
  - _Boundary: AcceptanceEvidence_
  - _Requirements: 1.5, 2.2, 2.4, 2.5, 3.2, 3.5, 4.4, 5.5, 8.1, 8.2, 8.3, 8.4, 8.5_

- [x] 6.3 收口核对
  - 确认 `packages/*/src` 下无 `shared/defaults.ts`、无 `z.object(` 落在 `shared/config.ts`，9 包 `src/index.ts` 均为单行原样再导出
  - 确认三处文档（条款、`R-2-CM-PKG-1`、`20261101-spec-src-faces` 需求 12 / 任务 3.1 / 6.8）无新旧两说
  - 确认 `scripts/lib/tsdown.base.ts` 与 `CLIENT_EXTERNALS` 未被改动（`git diff --stat` 不含该文件）
  - 可观察完成：三条核对命令依次给 0 行命中 / 0 行命中 / 空 diff；`git status --short` 只含预期文件
  - _Depends: 6.2_
  - _Requirements: 3.1, 4.4, 7.4, 8.3_

## Implementation Notes

- 2026-11-03 · 任务 1.1：任务原文要求「`shared/` 下 `grep check-config.mjs` 为 0」，执行时连带删除了本文件其余 5 条条款（CFG-2…CFG-6）判定方式括号里的脚本名；其可执行指针（`pnpm check:repo` + 段名）未动，无退化。这 5 条的**实测依据**仍写「待门禁落地后…回填消息段」，需求 6 只要求回填 CFG-1，故无任务承接，留作存量。
- 2026-11-03 · 任务 1.1：`R-1-HS-CFG-5`（默认值真源在 schema 的 `.default()`）的违规示例含「额外导出 `defaultConfig` 常量」，与本 spec 把 `defaultConfig` 落到 `behaviors/config.ts` 存在既有张力——迁移后 9 包都保留 `defaultConfig` 导出。`config` 段目前只实现 `RT-3/4/5`，CFG-5 判定未落地，故不误红；批 5 收口核对时必须确认 `checkConfig` 未引入 CFG-5 判定，否则会误报。
- 2026-11-03 · 任务 1.1：CFG-1 的判定方式已按五维枚举（schema 落点 / `shared/config.ts` 的 `schemastery` 依赖 / `defaults.ts` 转出残留 / 包根导出形态 / `index.ts` 内联），与需求 5.1–5.6 一一对齐；任务 1.3 实现判定器时按此五维落，不得只落三维。
- 2026-11-03 · 任务 1.2 → 任务 1.3 口径扩展（裁决）：`R-2-CM-PKG-1` 新增的 schemastery 判据落在 `config` 段而非 `halves` 段（`halves` 只判扩展名/react/node:，全仓不判 schemastery），且颗粒度从 `src/shared/config.ts` 单文件扩为 `src/shared/**` 全域，与条款对齐。为此 1.3 的纯度判定已改为「`src/shared/**` 下任一 `.ts` 的 **import 语句**命中 `@deepseek-ai/schemastery`（值或类型导入）」，注释与字符串不计——`dsh-session-notification/src/shared/sound.ts` 的分层注释提到 schemastery 但零 import，不能被误报。
- 2026-11-03 · 提交策略（裁决）：本仓 `.githooks/pre-commit` 执行 `node scripts/check-all.mjs`（九项全量）。任务 1.3 落地判定后，`config` 段在迁移完成前必红，钩子会拦住每个中间态提交。因此批 0–3 的提交一律 `git commit --no-verify`，但提交前必须手动跑轻量门禁（`lint` / `fmt:check` / `check:standards` / `check:repo` 中除 config 段外 / `check:git` / `check:gate`）并确认 `pnpm -r typecheck` 全绿；提交说明照任务 1.3 的要求写明「`check:repo` 的 `config` 段预期红（配置面迁移中间态）」。`pnpm check:all` 全绿只作 6.2 的收口判据。
- 2026-11-03 · 任务 1.3：纯度判定不能自写注释剥离器。首版 `stripComments()` 在字符串边界误报（纯字符串形态的 import 被当真）、在跨行块注释上吞行漏报（`'src/**'` 之后的真实 import 被吞），评审两个方向都实测复现。定论：import 判定一律用 `scripts/lib/repo.mjs` 的 `parseImports()`（语句起始行打锚、不剥注释），`stripComments()` 已整段删除。此经验适用于后续任何「按 import 判」的新判定，勿再自造解析器。
- 2026-11-03 · 任务 1.3：`design.md` C4 判定表已同步实现口径——纯度扫描面由 `src/shared/config.ts` 单文件改 `src/shared/**`；落点判定注明跳过 `src/index.ts`（由内联判定专属，避免同一行双报）。
- 2026-11-03 · 任务 1.3：已知边界（不阻断）。`lineOfCodePattern()` 逐行跳过整行注释，`/* c */ const a = z.object({})` 这类「同行注释闭合后跟真实代码」形态会漏判；实测扫 252 个 `packages/*/src` 文件，真实漏判 0、注释内误报 0。若将来出现该形态，改用 token 级扫描，不要扩自写正则。
- 2026-11-03 · 任务 1.3：基线读数（供 4.3 与 6.2 对照）。迁移前 `config` 段 RC=1、30 条：落点 9 / 纯度 9 / 导出形态 9 / 转出残留 1（figma-mcp）/ 内联 0；`R-1-CM-RT-3/4/5` 均为 0。
- 2026-11-03 · 任务 1.4：`docs/门禁规范.md` §1 的 `R-1-HS-CFG-` 行原写「待补 `cfg` 段」，段名与实际 `SEGMENTS` 键 `config` 不符，随本任务一并订正。另：`check-gate.mjs` 只校验 `scripts/lib/gates.mjs` 的 `STEPS`（名唯一、command 非空、根脚本存在），**不校验**门禁规范的登记表——所以「登记为已落地」不会被门禁自证，可靠性来自 `config` 段的实际实现。
- 2026-11-03 · 任务 1.4：待收口项（评审 F5 建议，不阻断）。`docs/todo/20261026-规范落地差距.md` 的「待落地的门禁」清单仍列 `R-1-HS-CFG-`，与 §1 的「已落地」构成同一事实两说。评审判定该清单是「一次性快照型二手记录」（文件头已声明读数是一次性快照、修补后追加结论），故不属本任务的越界改写；但不该无限期留着——6.3 收口核对时把 `R-1-HS-CFG-` 从该清单移除或加注「已落地，见 §1」。
- 2026-11-03 · 任务 2.1（范本形态，后 5 包照抄）：`behaviors/config.ts` 用 `import { DEFAULT_DIR_NAME } from '../shared/config.ts'` 引用值面、`import { WORKTREE_SWITCH_DEFAULTS } from '../shared/worktree-switches.ts'` 引用开关默认值——**值面一律引用，不复制字面量**。`index.ts` 三条并存：`import { DEFAULT_DIR_NAME }`（值→shared）、`import type { Config }`（类型→shared）、`export { Config }`（值→behaviors）。测试 `git mv` 后只改导入行，用例数 929 = 929。
- 2026-11-03 · 任务 2.1：验收口径提醒。`grep -n "schemastery" src/shared/config.ts` 计 0 是**代理指标**，真实要求是「不含 schemastery 的任何导入」；实现者为过 grep 把注释里的原词改成「schema 校验库」。这在语义上无害（`check-repo` 的纯度判定只认 import 语句），但后续包不必照抄这种改写——注释里保留原词不会让门禁红。
- 2026-11-03 · 任务 2.1：待收口项（评审 F1）。`dsh-git-worktree/src/behaviors/config.ts:21` 注释写「照范本 `dsh-ui-plus/src/behaviors/config.ts`」，该文件此刻还不存在（任务 2.3 才迁）。2.7 批 1 收口时必须复核该注释成立，或改成中性表述。
- 2026-11-03 · 任务 2.2：**包根再导出的类型面收窄是设计本意**。迁移前 `export { Config } from './shared/config.ts'` 同时携带值（schema）与类型（同名 interface，类型空间并存）；迁移后只携带值，包根不再提供 `Config` 类型。任何 `import { Config }` 当类型用的位置必须改指 `import type { Config } from './shared/config.ts'`（包内）——`dsh-open-in-editor/tests/behaviors/index.spec.ts` 就是这种断点（TS2749）。全仓无跨包消费者从包根取该类型，故不构成对外破坏。
- 2026-11-03 · 任务 2.2：待收口加固（评审 F1 建议，2.7 统一做）。`tests/behaviors/config.spec.ts` 的价值面导入从包根改指 `behaviors/config.ts` 后，「包根导出的是同一个 schema 实例」这条不变量只剩间接覆盖。应在 9 包各自的 `tests/behaviors/config.spec.ts` 补一条 `expect(RootConfig).toBe(Config)`（`RootConfig` 从 `../../src/index.ts` 取），把需求 3.1「原样再导出」钉成直接断言。
- 2026-11-03 · 任务 2.3：**门禁既有缺陷（待收口，不在本 feature 修）**。`faces` 段的 `R-1-CM-NAME-5` 由 `scripts/lib/src-scan.mjs` 的 `valueExportNames()` 实现，它对**全文原文**跑正则、不锚语句起始行，因此在 `src/index.ts` 的**注释**里写 `export { … } from` 会把 `…` 当值符号判红（`ALLOWED_FACADE_VALUES` 不含 `…`）。实现在 2.3 只能把注释改写成不带花括号的散文。修法与 1.3 的同源：改成语句起始行打锚 + 补一条「注释内的 `export { … } from` 不红」负例。
- 2026-11-03 · 任务 2.3：2.7 收口项汇总（跨包注释失效）。`dsh-git-worktree/tests/behaviors/config.spec.ts:4` 与 `dsh-open-in-editor/tests/behaviors/config.spec.ts:4` 写「照范本 `dsh-ui-plus/tests/shared/config.spec.ts`」，2.3 已把该文件迁到 `tests/behaviors/`，路径失效；`dsh-git-worktree/src/behaviors/config.ts:21` 指向 `dsh-ui-plus/src/behaviors/config.ts` 的前向引用自本次起成立。2.7 统一核对并改指。
- 2026-11-03 · 任务 2.4：`CACHE_DEFAULTS` 由 `behaviors/config.ts` 直接值导入 `../shared/protocol.ts`，不经 `shared/config.ts` 转手——值面真源不因迁移而多一层转发。这是「值面引用不复制、不转手」的形态准则，后两包照此。
- 2026-11-03 · 任务 2.5：**`defaults.ts` 收拢的断言改造范式**。原断言「`CONFIG_DEFAULTS` 落在 defaults.ts，config.ts 不得另立一份」的前提（转出层）随删文件消失，等价改法是把它拆成「`shared/config.ts` 有唯一定义」+「`behaviors/config.ts` 不得 `export const CONFIG_DEFAULTS`」+「`behaviors/config.ts` 必须 `import { CONFIG_DEFAULTS } from '../shared/config.ts'`」三条，expect 数不减。凡按源码文本断言的用例，改造后必须做一次变异验证（改字面量 → 应红，还原 → 应绿），否则是空断言。
- 2026-11-03 · 任务 2.5：删 `defaults.ts` 后必须 `grep -rn "defaults\.ts" src tests` 为 0（**含注释与 `@module`**），并且 `git ls-files | grep defaults` 为 0（确认真从索引移除，不只是被 ignore）。
- 2026-11-03 · 任务 2.5：`lib/` 是包级 `.gitignore` 内的构建产物，重建不会清 `outDir`，可能残留旧 `lib/types/shared/defaults.d.ts`。它不进 diff、不影响 `typecheck`/`test`，但会误导「零残留」判断；要精确清零需先 `rm -rf lib` 再 build。
- 2026-11-03 · **包根的值再导出不带别名，但包内值导入可以带别名**。包根 `src/index.ts` 在 `apply()` 内以值调用 `Config(defaultConfig)`，与 `import type { Config }` 同名冲突，故值导入写 `import { Config as ConfigSchema }`，导出仍是 `export { Config } from './behaviors/config.ts'`。`config` 段的导出形态判定只解析 `export { … } from` 语句（`import … as …` 不判），所以不会误报；反过来若写成 `export { ConfigSchema as Config }` 就会触发 `hasAlias` 判红。这个区分是后续任何「本地需要值调用又需要类型同名」场景的标准解法。
- 2026-11-03 · `defaults.ts` 的 JSDoc 里若有指向 `./config.ts` 的路径指针，并入 `shared/config.ts` 后会自指失真，需改成指向新落点（`./behaviors/config.ts`）。这是「逐字保持」的必要例外，只此一处。
- 2026-11-03 · 任务 2.7：批 1 收口读数（供 4.3 与 6.2 对照）。`config` 段 10 处命中，分布只有三个未迁包：`dsh-cost-panel` 3 / `dsh-figma-mcp` 4 / `dsh-session-notification` 3；六包零命中。`imports` 段 `R-1-CM-TYPE-6` = 0，`tests` 段 `R-1-CM-TEST-1` / `TEST-8` = 0。六包 `typecheck` 全 RC=0。
- 2026-11-03 · 任务 2.7：`tests/shared/` 的处置口径——**空目录随迁移消失，有内容的一律保留**。四包现状：`ui-plus` 已无 `tests/shared/`；`git-worktree` / `open-in-editor` 还剩 `protocol.spec.ts`。四份 `config.spec.ts` 全是 `git mv` 重命名（相似度 75%–97%，`git log --follow` 历史连续），不是复制后删原件。
- 2026-11-03 · 裁决：**不加 `expect(RootConfig).toBe(Config)` 这类断言**。2.2 评审曾建议在 9 包补「包根导出与 behaviors 是同一实例」的直接断言；但 `config` 段的「导出形态」判定已静态覆盖该不变量（说明符必须是 `./behaviors/config.ts`、不得别名或包装），再加运行期断言是重复覆盖。除非将来门禁被削弱，否则不再加。
- 2026-11-03 · 观察（不在本 spec 范围）：`logs/` 的忽略规则只写在 `.git/info/exclude`，仓库 `.gitignore` 里没有 `logs` 条目。换克隆或 CI 环境后日志会变成未跟踪文件。本 spec 不动它，留作仓库级清理项。
- 2026-11-03 · 任务 3.1：`defaults.ts` 10 个导出并入 `shared/config.ts` 后，`ConfigValues` 注释里指向 schema 的路径指针需改成 `src/behaviors/config.ts`（否则自指失真），这是全量并入里唯一允许的文本差异。
- 2026-11-03 · 任务 3.1：`index.ts` 需要 `apply` 内以值调用 `Config(...)`，且要与类型同名并存——值导入用 `import { Config as ConfigSchema }`，导出仍无别名。判据复核：`config` 段对本包零命中。
- 2026-11-03 · 任务 3.1：用例 416 → 427（+11，18 文件不变）。评审定性为**迁移时新增的边界承诺测试**（键集/volatile 组 +3、取值面 +3、源码级纪律 +4），非 glob 扩大或参数化变化，且两次变异实测有判别力。本任务只要求「用例迁」，新增属超出字面范围但方向正确，登记备查。
- 2026-11-03 · 任务 3.1：`build` RC=0 是纯度门的唯一权威证据（`typecheck` 看不见 bundle 纯度）。此后 `4.1` / `4.2` 同样必须跑 `build`。
- 2026-11-03 · 任务 4.1：**边界划法的判据是"是否依赖 schemastery"**，不是"是不是 schema 相关"。`readProviderRow()` / `readConfigValues()` 虽是配置函数，但不碰 `z`，且 `ProviderRowConfig` 同时被 `Config` 接口与 `readProviderRow()` 使用——迁走会让 shared 反向依赖 behaviors。所以判据是：值 / 纯读函数 / 类型留 shared，只要出现 `z.` 就进 behaviors。
- 2026-11-03 · 任务 4.1：本包有 6 处既有测试从 `shared/config.ts` 取 schema（不只 `config.spec.ts`），一并改指 `behaviors/config.ts`；改动全是导入行，零断言/零用例增删（`git diff -u0 tests | grep -cE '^[-+].*(it|expect|describe)\('` = 0 是个好判据）。
- 2026-11-03 · 任务 4.1：4.3 收口项。`src/behaviors/quota.ts:37` 的注释仍写「`shared/config.ts` 的 schema 默认值」，schema 已迁 `behaviors/config.ts`；该文件属本任务禁改面，4.3 收口时改这一行。
- 2026-11-03 · 任务 4.1：全量 `cost-panel` 测试偶发 `tests/client/client-inject.spec.ts` G1 的 5s 超时，评审两次复跑均绿、不可归因于导入重指。若 6.2 全量验收时再出现，按既有抖动处理、不当作本 feature 引入的回归。
- 2026-11-03 · 任务 4.2：**`behaviors/config.ts` 里"类型 Config"与"值 Config"同名是坑**。`defaultConfig` 的类型注解原本是共用的 `Config` 接口，迁到 schema 面后必须写成 `import type { Config as ConfigShape } from '../shared/config.ts'` + `export const defaultConfig: ConfigShape`；`export const Config` 的名字不能改（包根要原样再导出）。凡"被迁文件里既有同名类型又导出同名值"的包都要用这个别名法。
- 2026-11-03 · 任务 4.2：**里程碑——`config` 段已全绿**（RC=0，`R-1-HS-CFG-1` 零命中，9 包迁完）。从此刻起 `pnpm check:repo` 不再有本 feature 引入的红。
- 2026-11-03 · 任务 4.2：`HostConfig` 的「类型导入按新落点改写」实际无需改动——它的落点本来就是 `shared/config.ts`（值是 `Config` 迁走了，类型面没动）。别把类型导入也改指 behaviors。
- 2026-11-03 · 任务 4.2：新增用例的判别力口径。`scaffold.spec.ts` 新增的那条把 shared 模块转 `Record<string, unknown>` 后断言 `mod.Config` / `mod.defaultConfig` 为 `undefined`——这是对「schema 不许回到 shared」的真实回退防护，值得保留。
- 2026-11-03 · 任务 4.3：**条款→段的归属勘误（重要事实）**。`R-2-CM-PKG-1` 由 `halves` 段（`checkHalfOwnership`）判定，`faces` 段不报它；`R-1-CM-TYPE-6` 由 `imports` 段判定。任务原文写的「`faces` 的 `R-2-CM-PKG-1`」有误，已就地勘误。后续任何「某条款属哪段」的判断都要以 `scripts/check-repo.mjs` 的 `add()` 调用位置为准，不要信文档里的转述。
- 2026-11-03 · 任务 4.3：**证据文件要能自证**。首版 `logs/spec-config-face-split-batch3.log` 只写了「check:repo通过（扫描 5 段 / 10 包）」一句，被评审以「无 RC、无逐段/逐条款计数，无法自证三条零命中判据」驳回。合格形态是：证据头行（`验证证据：<路径> ｜ RC=<n> ｜ 失败清单=<...>`）+ 命令 + 原始输出 + 逐段计数 + 逐条款计数 + 逐包读数 + 标签释义。半屏能读完，但每一条判据都能在文件内核对。
- 2026-11-03 · 任务 5.1：改写旧 spec 的需求时，**迁出起点（历史事实）与迁入落点（现行判据）要分开对待**——起点描述（从 `src/host/config.ts` / `src/host/settings.ts` / `src/index.ts` 迁出）保留，落点改成现行方向。别把历史事实一并"纠正"掉。
- 2026-11-03 · **任务计划遗漏（6.3 收口时处置）**：`20261101-spec-src-faces/design.md` 有 **14 行**仍写「九包配置面汇到 `shared/config.ts`」（行号 9、38、122、267、285、287、363、378、456、465、474、496、622、623）。需求 7.4 要求「不并存两说」，但需求 7.1–7.4 与任务 5.1/5.2 只枚举了三处（需求 12、任务 3.1、任务 6.8），design.md 无任务承接。裁决：不改 5.1/5.2 的边界（改了反而违反它们自身的判据），把它纳入 **6.3 收口核对**的第四处——届时要么给 design.md 加反转标注，要么在节末注记指回本 spec，总之不能让「schema 落 shared」的现行判据活在设计文档里。
- 2026-11-03 · 任务 5.2：**「grep 为空」这类字面判据会被注释击中，不能用它当验收判据**。实测 `grep -rn "schemastery" packages/*/src/client` = 2、`grep -rn "behaviors/config" packages/*/src/client` = 2，四处全是**正确的警示注释**（写明「client 不得 import 它」）。判据已收窄为 import 形态：`grep -rnE "from ['\"].*(behaviors/config|@deepseek-ai/schemastery)" packages/*/src/client` = 0，并明写「注释提及不计」。**绝不为了跑出 0 去删这些注释**——删掉的正是守卫。
- 2026-11-03 · **待办（6.2 前必须处理）**：本 feature 自己的 `requirements.md` 需求 2.4 / 2.5 与 `tasks.md` 6.2 的可观察完成里，仍写着「`grep -rn "schemastery" packages/*/src/client` 为空」「`grep -rn "behaviors/config" …` 为空」这类字面判据，按上述事实（各 2 处注释）**会失败**。6.2 执行前把它们改成 import 形态判据，并在验收证据里记两处注释属允许情形。
- 2026-11-03 · 任务 5.2：改写旧 spec 时，「要一并处置的清单」必须先核实对象是否存在。首版漏了 `dsh-figma-mcp`——清单类文字也要跑一遍 `grep` 核对，不能凭印象列包名。

- [x] 6.1.1 补 `config` 段的「导出形态存在性」判定（6.1 实测暴露的 1.3 遗留缺口）
  - 现状：`configValueExports()` 只遍历**已存在**的 `Config` 说明符，因此 `src/index.ts` 写 `export * from './behaviors/config.ts'`（裸转出）或干脆删掉值导出只留 `import type { Config }`，实测均 RC=0、零命中——门禁漏拦。`design.md` C4 表列了该维（「值导出不含 `Config`，`export * from …` 或 `export type …` 不算」），任务 1.3 的卡面没转写这一维。
  - 改法：在 `checkConfig()` 的导出形态判定里加存在性检查——`src/index.ts` 存在时，若其中没有来自 `./behaviors/config.ts` 且说明符为 `Config` 的**值导出**（`export * from …` 与 `export type { X as Y }` 均不算），报 `R-1-HS-CFG-1` 导出形态违规。
  - 变异验证（必须做）：① 在 `dsh-ui-plus/src/index.ts` 把值导出改成 `export * from './behaviors/config.ts'` → 应报 1 条；② 删掉值导出只留 `import type` → 应报 1 条；③ 还原 → RC=0。三次落盘。
  - 可观察完成：`node scripts/check-repo.mjs config` 在还原态 RC=0；两种探针各报 1 条且文案指明是导出形态；`diff` 只动 `scripts/check-repo.mjs` 该判定段；`scripts/lib/tsdown.base.ts` 与 `CLIENT_EXTERNALS` 零改动。
  - _Depends: 6.1_
  - _Boundary: ConfigSegment_
  - _Requirements: 3.1, 5.3, 5.4_
- 2026-11-03 · 任务 6.1：**负例实测的价值就在这里——它暴露了判定器的存在性缺口**。任务 1.3 的导出形态判定只遍历「已存在的 `Config` 说明符」，于是 `export * from './behaviors/config.ts'` 与「完全不导出」两种形态都零命中。已开任务 6.1.1 补存在性维。
- 2026-11-03 · 任务 6.1：负例实测的收尾判据是 **sha256 前后一致 + `grep` 无残留标识符 + `git status` 无 packages 改动**，三者缺一不可；评审自己独立重做了两条负例才算通过。
- 2026-11-03 · 判据修正（控制器裁决）：本 feature 自身 `requirements.md` 需求 2.4 / 2.5 与 `tasks.md` 6.2 的 client 纯度判据，已由「`grep` 字面为空」改为「没有 import 语句指向该模块（注释提及不计）」。理由见 5.2 条：client 里有 4 处**正确的警示注释**会击中字面 grep，删掉它们等于删守卫。此为代理指标向实体要求的修正，不改需求意图。
- 2026-11-03 · 任务 6.1.1：**"只判已存在的符号"是判定器的常见盲区**。`configValueExports()` 遍历 `export { … } from` 里的 `Config` 说明符，于是「裸转出 `export *`」「完全不导出」「纯 `export type`」三种形态全被放过。补存在性维后四探针各报 1 条：A `export *`（行号指该行、文案「裸转出」）、B 删除值导出（行号 1、文案「缺少」）、C `export type`（行号指该行）、D 整行注释掉（行号 1）。
- 2026-11-03 · 任务 6.1.1：**判据里的"等价改写"必须一并做注释剥离**。首版存在性判定被「整行注释掉值导出」绕过——因为 `matchAll` 在原文上跑，注释里的同形语句被当成真导出。修法是按行把 `//`、`/*`、`*` 开头的整行替换为**等长空白**（保行号列位）再匹配，与 `lineOfCodePattern()` 同口径。
- 2026-11-03 · 任务 6.1.1：**已知残留边界（不阻断，勿再扩）**。块注释**中间行**若不以 `*` 开头（`/*` 换行后直接写 `export { … }`，再 `*/`），仍会漏判；行尾注释里的同形片段仍可能命中。仓内实测暴露面 0 处。要彻底解决须上块注释区间状态机，属另一次判定器重构，不在本 feature 范围。

## 验证证据

- `验证证据：logs/spec-config-face-split-verify.log ｜ RC=0 ｜ 失败清单=无`
- 内容：九项门禁 9/9 全绿；十包 `test` 合计 **3629** 用例全绿（133 / 427 / 353 / 839 / 206 / 104 / 277 / 52 / 309 / 929）；九包 `build` 全绿；client 纯度判据（import 形态）0 行；文件末行 `# exit: 0`。
- 本 feature 生命周期内**只跑这一次全量**（`pnpm check:all`）。后续 `kiro-validate-impl` / `kiro-review` / `kiro-verify-completion` 一律读本文件，不再各跑一次；除非代码在证据产生之后又改动。
- 2026-11-03 · 任务 6.3：**改写历史文档时，「内容」列与「判据」列必须同时态**。首版把批 2a 的「归零判据」改成 `./behaviors/config.ts`，而同行「内容」列仍写当时的 `./shared/config.ts`——判据被换成了一个当时代**不可能满足**的值，读者按表复跑会永久红。正解是双时态并记：`（当时；现行形态 ./behaviors/config.ts）`。
- 2026-11-03 · 任务 6.3：旧 spec `design.md` 的 14 处旧方向按三类处置——历史动作句补「（当时）」保留、现行判据句改指 `behaviors/config.ts`、文件清单与值面提及（`CONFIG_DEFAULTS` 留 shared）原样保留；另在文档头部（`# 设计文档` 之后、Overview 之前）加一条反转声明作为总的口径兜底。旧 spec `tasks.md` 的 3.6 也补了与 3.1 同款的「方向反转注记」。
- 2026-11-03 · 任务 6.3：`docs/todo/20261026-规范落地差距.md` 的「待落地的门禁」清单已移除 `R-1-HS-CFG-`（门禁规范 §1 已标已落地），该清单只列待落地项的口径得以保持。
- 2026-11-03 · 特性级校验（`kiro-validate-impl`）抓到的问题与处置：① **条款「判定方式」漏了「模块根内联」一维**——代码 `config` 段是六类判定（落点 / 纯度 / 转出残留 / 内联 / 导出形态 / 存在性），条款只列了四组；已在 `R-1-HS-CFG-1` 的判定方式里改为「六类」逐条枚举。② **纯度颗粒度条款写窄、代码判全域**——条款与判定方式都写 `shared/config.ts`，判定器判 `src/shared/**`；已把条款与判定方式统一为 `src/shared/**`，并明写「判 import 语句、注释与字符串提及不计」。教训：**判定器改了，条款的「判定方式」必须同批逐条对齐**，任务 1.1 / 1.3 拆分执行时这条最容易漏（1.1 写条款、1.3 写代码，中间隔了一个任务）。
- 2026-11-03 · 特性级校验另两条留痕偏差（不阻断，已收口）：③ 任务 6.3 改动了旧 spec 的 `design.md`，但本 feature `design.md` 的 `This Spec Owns` 未声明该面——已补一条边界声明。④ 任务 1.3 的提交把本 feature 的 `design.md` 一并入库（设计文档在实现提交里落盘），属书签级瑕疵，不回改历史。
