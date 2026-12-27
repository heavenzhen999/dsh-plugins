RC=0；失败清单：无

# 4.1 全量套件与覆盖矩阵

- spec：`20261216-readme-bilingual-rules`
- 任务：`4.1 全量套件与覆盖矩阵`
- 日期：2026-12-17
- HEAD：`4bc1ce1a`（`git rev-parse --short HEAD`）
- 验证时间：2026-12-17 12:35:40 CST（`pnpm check:all` 捕获时间）
- 边界：只新增 `task-back/validate-full.md` 与 `task-back/impl-4.1.md`、捕获 `task-back/validate-full-gate.log`（被 `.gitignore` 忽略，不纳入提交）；不改代码/文档/README/`package.json`/`tasks.md`，不提交。

## 1. 全量套件结果

| 项 | 实测值 |
| --- | --- |
| 命令 | `pnpm check:all` |
| 退出码 | `0` |
| 通过项 | `9/9`：`lint`、`fmt:check`、`check:repo`、`check:standards`、`check:gate`、`check:git`、`typecheck`、`test`、`build` |
| 失败清单 | 无 |
| 门禁步骤数 | `9`（`node --input-type=module -e "import { STEPS } from './scripts/lib/gates.mjs'; console.log(STEPS.length)"` → `9`） |
| 证据日志 | `task-back/validate-full-gate.log`（1151 行；`.log` 被 `.gitignore` 忽略、不入库） |
| 首行 / 末行 | 首行 `RC=0；失败清单：无`；末行 `exit_code=0`（原始输出末行 `check:all 通过（9 项）`） |

- 全量只运行一次（新鲜证据）；未重跑 3.1–3.4 负例注入矩阵，负例证据复用 `task-back/negative-matrix.md`。
- 同轮快检：`node scripts/check-standards.mjs` → RC=0，`check:standards通过（19 个族登记、146 条条款、31 条规则登记 / 31 条启用）`；`node scripts/check-repo.mjs docs coordinates root package-json packages shared` → RC=0，`check:repo通过（扫描 6 段 / 9 包（插件包 8 + 源码直出共享库 1））`。
- 完整日志关键输出：`ok lint` / `ok fmt:check` / `ok check:repo` / `ok check:standards` / `ok check:gate` / `ok check:git` / `ok typecheck` / `ok test` / `ok build`，末行 `check:all 通过（9 项）`。

## 2. 需求 ID 覆盖矩阵（46/46）

说明：46 个 ID = 1.1–1.6（6）+ 2.1–2.9（9）+ 3.1–3.5（5）+ 4.1–4.6（6）+ 5.1–5.4（4）+ 6.1–6.5（5）+ 7.1–7.6（6）+ 8.1–8.5（5）。实现位行号基于 HEAD `4bc1ce1a`；测试位中「3.1」「3.2」「3.3」「3.4」指 `task-back/negative-matrix.md` 对应小节，「3.5 回填」指六条条款 `**负例复验**` 行回填（`impl-3.5.md` / `scope-check.md`），「全量」指 `validate-full-gate.log`。

| 需求 ID | 实现位（文件/函数或规则文档条款） | 测试位（负例矩阵 / 3.5 回填 / 快检） |
| --- | --- | --- |
| 1.1 | `scripts/check-repo.mjs` `checkDocs()` 4480–4515：根/包存在 `README.en.md` 时触发 `checkReadmePair()`，判定面为 `README.md`/`README.en.md`；条款 `R-1-CM-DOC-10` 第 1 项（`docs/standards/1-common-注释与文档.md:118`） | 3.1 P0/R0 成对基线；3.2 P0/SH0 成对基线；`check-repo.mjs docs` 还原态 RC=0（3.1–3.3 结论） |
| 1.2 | `checkReadmePair()` 4265–4270：`README.en.md` 存在且缺 `README.md` 即报 `R-1-CM-DOC-10`（消息 `README.en.md 存在但缺少默认中文 README.md`），停止成对比较；条款 DOC-10 第 1 项 | 3.1 P1；3.5 回填（该消息逐字，`impl-3.5.md`） |
| 1.3 | `README_SWITCH_ZH` 4130 + `checkReadmeSwitchLine()` 4216–4220：在 `parseReadme().preamble`（首个 H2 前）逐字匹配；条款 DOC-10 第 2 项（:119–126） | 3.1 P2d（中文缺失）、P2c（方向写反）、P2a（英文缺失联动）、R1–R3；3.5 回填（英文侧消息） |
| 1.4 | `README_SWITCH_EN` 4131 + `checkReadmeSwitchLine()` 4216–4220；条款 DOC-10 第 2 项 | 3.1 P2a（缺失）、P2b（指向错误）、P2c（方向写反）、P2e（位置错误）、R1–R3；3.5 回填 |
| 1.5 | `checkReadmeSwitchLine()` 4216–4220：违规以 `add('R-1-CM-DOC-10', path, ...)` 指向实际文件并可带可疑行号；`add()` 80–81 | 3.1 P2a–P2e、R1–R3（命中 `README.en.md`/`README.md` 实际路径，RC=1）；3.5 回填消息段 |
| 1.6 | `checkDocs()` 仅在 `rootEnExists`/`enExists` 时调用 `checkReadmePair()`（4484–4496），无英文走 `else if (zhExists)` 旧分支（4504–4510）；条款 DOC-10 第 5 项（:129） | 3.2 L0（9 包无英文基线 RC=0 零条目）、L2/L3；3.3 还原态基线；全量 RC=0 |
| 2.1 | `parseReadme()` 4173–4207 产 1–6 级标题 depth（忽略围栏内 `#` 行）；`checkReadmePair()` 4277–4281 比较中英深度序列与数量；条款 DOC-10 第 3 项（:127） | 3.1 P3a（多）、P3b（少）、P3c（层级不同）、P3d（顺序不同）、P4d（围栏内 `#` 不当作标题）、R4；3.5 回填 |
| 2.2 | `checkReadmePair()` 4277–4281 不一致报 `R-1-CM-DOC-10` 到 `README.en.md` 行号；条款编号见 DOC-10 第 3 项 | 3.1 P3a–P3d、R4；3.5 回填消息 `README.en.md 的标题层级序列与 README.md 不一致` |
| 2.3 | `fenceOpen()`/`fenceClose()` 4145–4161 + `parseReadme()` 4173–4207（先统一 CRLF，收集 `info`/`body`）；`checkReadmePair()` 4282–4289 比较数量、info、正文；条款 DOC-10 第 3 项 | 3.1 P4a（语言标记）、P4b（内容）、P4c（顺序）、R5a/R5b；3.5 回填消息 `README.en.md 的围栏代码块与 README.md 不一致` |
| 2.4 | `checkReadmePair()` 4282–4289 不一致报 `R-1-CM-DOC-10` 到 `README.en.md` 围栏开行行号；条款 DOC-10 第 3 项 | 3.1 P4a–P4c、R5a/R5b；3.5 回填 |
| 2.5 | `checkEnglishVersionBlockquote()` 4231–4258 解析英文 `> Current version: **vX**`（`EN_README_VERSION_BLOCKQUOTE` 4134），与中文 `DOC_VERSION_BLOCKQUOTE`（2965）版本比较；中文与 `package.json` 一致性由 `checkDeps()` 2967 的 `R-2-CM-DEP-2` 负责；条款 DOC-10 第 3 项 | 3.1 P5a（缺）、P5b（格式错）、P5c（不一致）、P5d/P5e（中文版本分工：`docs` RC=0、`deps` 报 `R-2-CM-DEP-2`）；3.5 回填三条英文版本消息 |
| 2.6 | `checkEnglishVersionBlockquote()` 4231–4258 分别报缺失/格式不符/跨文件不一致 `R-1-CM-DOC-10`；条款 DOC-10 第 3 项 | 3.1 P5a–P5c；3.5 回填（三条消息逐字） |
| 2.7 | `checkDocs()` 根成对时对 `README.md` 与 `README.en.md` 调用 `checkDocRefs(..., { bare: false })`（4487–4491），`checkDocRefs()` 4096；条款 DOC-8 判定方式（:95）与 DOC-10 第 4 项（:128） | 3.3 B（根 `README.en.md` 坏链/`sh` 命中、根无 `R-1-CM-DOC-2`）；3.1 R0–R5b；3.2 R-A/R-B；根既有 `sh` 历史文案命中如实登记于 3.1 结论与 `design.md:278` |
| 2.8 | `checkDocs()` 包循环 `checkDocRefs(enPath, { bare: true })`（4514）与 `checkCoordinates()` targets 追加包 `README.en.md`（5492–5498）；`checkDocRefs()` 4096；条款 DOC-8 判定方式（:95）与 DOC-2 判定方式（:26） | 3.3 A（`R-1-CM-DOC-8` :17/:19/:21、`R-1-CM-DOC-2` :25）；3.1 P0 成对基线；3.5 回填 DOC-2/DOC-8 消息 |
| 2.9 | `checkDocRefs()` 4096 与 `checkCoordinates()` 5492 的 `add()` 文件字段均为实际相对路径；条款 DOC-8 / DOC-2 判定方式 | 3.3 A/B（违规均指向英文或实际文件与行号）；3.5 回填 5 段 DOC-8 + 1 段 DOC-2 在矩阵中逐字核对（`impl-3.5.md` 29/29 段） |
| 3.1 | `PLUGIN_README_SKELETON` 4294 + `checkReadmePreamble()` 4329–4342（首个 H2 前 H1，去切换行与空白后至少一行非空正文）+ `checkPluginSkeleton()` 4459–4463；条款 DOC-5 第 1 项（:56） | 3.2 P0/P0b（基线通过）、P1（缺定位段）、P2（缺一级标题）；3.5 回填定位段消息 |
| 3.2 | `PLUGIN_README_SKELETON.zh` 4295–4299 + `checkReadmeSkeleton()` 4415–4448（骨架外节、重复节、顺序、必备节）；条款 DOC-5 第 1 项 | 3.2 P0/P0b、P3a–P3d（缺四必备节）、P4（额外节）、P5（乱序）、P6（英文映射）、L1（旧骨架）；3.5 回填 |
| 3.3 | `PLUGIN_README_SKELETON.en` 4300–4304 + `checkReadmeSkeleton()` 4415–4448；条款 DOC-5 第 1 项 | 3.2 P0/P0b、P3a–P3d、P4、P5、P6、L1；3.5 回填 |
| 3.4 | `readmeH2Section()` 4351–4383 + `limitsLinkInSection()` 4393–4405（按 `posix.normalize(join(dirname, target))` 等于 `docs/limits/<short>.md`）+ `checkReadmeSkeleton()` 4444–4447；`checkPluginSkeleton()` 4460 生成 limits 目标；条款 DOC-5 第 1 项 | 3.2 P7a（中文缺）、P7b（英文缺）、P7c（链接移出已知限制节）、P8（目标错误）；3.5 回填 `「## 已知限制」节内缺少指向 docs/limits/cost-panel.md 的相对链接` |
| 3.5 | `checkReadmeSkeleton()` 4415–4448 对缺必备节/骨架外节/顺序/缺链接/重复节报 `R-1-CM-DOC-5`（含行号可定位时）；条款 DOC-5 第 1 项与判定方式（:61） | 3.2 P1–P8、L1；3.5 回填 11 段 DOC-5 消息（矩阵逐字可查） |
| 4.1 | `SHARED_README_SKELETON` 4308 + `checkReadmePreamble()` 4329–4342 + `checkSharedSkeleton()` 4474–4478；条款 DOC-5 第 2 项（:57） | 3.2 SH0/SH0b（基线通过）、SH6（缺多必备节）；3.5 回填 |
| 4.2 | `SHARED_README_SKELETON.zh` 4309–4313 + `checkReadmeSkeleton()` 4415–4448；条款 DOC-5 第 2 项 | 3.2 SH0/SH0b、SH1（缺消费方式）、SH2（缺设计约束）、SH3（乱序）、SH6；3.5 回填 |
| 4.3 | `SHARED_README_SKELETON.en` 4314–4318 + `checkReadmeSkeleton()` 4415–4448；条款 DOC-5 第 2 项 | 3.2 SH0/SH0b、SH1/SH2、SH3、SH5（英文映射错误 Usage→How to use）、SH6；3.5 回填 |
| 4.4 | `readmeH2Section()` 4351 + `limitsLinkInSection()` 4393 + `checkSharedSkeleton()` 4474–4478（目标 `docs/limits/plugin-shared.md`）；条款 DOC-5 第 2 项 | 3.2 SH4（中英两份已知限制节缺 `docs/limits/plugin-shared.md` 链接）；3.5 回填 |
| 4.5 | `checkReadmeSkeleton()` 4415–4448 与 `checkSharedSkeleton()` 4474–4478 报 `R-1-CM-DOC-5`；条款 DOC-5 第 2 项与判定方式 | 3.2 SH1–SH6；3.5 回填（`packages/dsh-plugin-shared/README.md: R-1-CM-DOC-5: 缺必备二级节「## 消费方式」` 等） |
| 4.6 | `checkDocs()` 根分支只调用 `checkReadmePair()`（4484–4486），不调用 `checkPluginSkeleton()`/`checkSharedSkeleton()`；条款 DOC-5 第 4 项（:59）与 DOC-10 第 5 项 | 3.2 R-A（根成对自定义 H2 无 `R-1-CM-DOC-5`）、R-B（根无定位段不报 DOC-5）；3.1 R0 根成对无 DOC-5 |
| 5.1 | `checkDocs()` 无英文分支 `else if (zhExists)` 4504–4510：按 `README_SECTIONS`（3790：安装/开发/功能/其他）四节齐全 + 全文 limits 字符串；无英文时不调用 `checkReadmePair()` / 目标骨架；条款 DOC-5 第 3 项（:58） | 3.2 L0（9 包存量基线 RC=0 零条目）、L2（删 `## 安装` 命中「缺「## 安装」节」）、L3（删 limits 链接命中「「其他」节未链接 …」）；3.5 回填两条旧分支消息 |
| 5.2 | `checkDocs()` 4492–4502：`if (enExists)` 走 `checkReadmePair()` + 目标骨架，`else if` 仅无英文可达；条款 DOC-5 第 3 项末句（成对后不得回退） | 3.2 L1（单包成对且中英旧四节 → 命中 `R-1-CM-DOC-5`，不再兼容放行）、P1–P8；3.5 回填 |
| 5.3 | `checkDocs()` 4494–4496 分支条件仅为 `fileExists(join(REPO_ROOT, enPath))`；全文无按包名/生效日期/包数量的豁免表；条款 DOC-5 第 3 项与判定方式（:61）、DOC-10 第 5 项（:129） | 3.2 L0–L3 及 3.2 结论「5.3：选择器只依赖 README.en.md 是否存在（checkDocs 4484–4514），无静态豁免列表；单包成对输出只出现该包路径」；review-3.2 APPROVED |
| 5.4 | 下游迁移触发项（本 spec 不执行迁移、不宣称 5.4）：`design.md:56` Revalidation Triggers；`task-back/scope-check.md` §5.4 四项触发条件；条款 DOC-10 第 5 项（存量兼容仅过渡） | `scope-check.md` §5.4（触发条件与 `negative-matrix.md` 3.1 根 `sh` 历史风险记录）；不重跑、不宣称；由下游 `20261216-readme-bilingual-refactor` 验收。**不按普通未满足需求阻断 GO**（详见 2.1 节） |
| 6.1 | `readmePackageDirs()` 121（只解析根 `README.md`）+ `checkPackageDocs()` 135–153 报 `R-2-CM-PKG-4`；函数与解析源未改（`git diff df09e04d` 无这些函数改动）；条款 DOC-10 第 1 项（:118） | 3.3 C1（仅英文镜像写错误包清单行：`packages` RC=0 输出与基线逐字一致）；3.3 结论；全量 `check:repo` RC=0 |
| 6.2 | 同 6.1：`packages` 段不读 `README.en.md` | 3.3 C1（英文表含 `dsh-ghost`、缺 `dsh-cost-panel`，判定不变） |
| 6.3 | `parseShareRegistry()` 2807 + `checkSharedExports()` 2834–2875（只读共享库中文 `README.md`）；未改；条款 DOC-10 第 1 项 | 3.3 C2（共享库英文镜像写入错误导出使用方表行：`shared` RC=0 与基线一致） |
| 6.4 | 同 6.3：`shared` 段不读英文镜像 | 3.3 C2 |
| 6.5 | 既有 `R-2-CM-PKG-4` / `R-2-CM-SHARE-4` 判据与消息保持；中文源表缺失/不合法/不一致继续报 | 3.3 C3/C4（`R-2-CM-PKG-4` RC=1：缺包/不存在包/解析不到包行）、C5（`R-2-CM-SHARE-4` RC=1：登记不一致/不存在导出）；各还原后 RC=0 |
| 7.1 | `docs/standards/1-common-注释与文档.md`：`R-1-CM-DOC-10`（:114–133：成对、顶部互链、一致性、骨架、根边界、存量兼容、中文唯一解析源）、`R-1-CM-DOC-5`（:52–63）、`R-1-CM-DOC-2`（:22–28）、`R-1-CM-DOC-8`（:87–97） | `node scripts/check-standards.mjs` RC=0（19 族/146 条/31 规则）；review-2.1、review-3.5 APPROVED；3.5 回填 |
| 7.2 | `docs/standards/README.md:26` `R-1-CM-DOC-` 区间登记为 `R-1-CM-DOC-1` – `R-1-CM-DOC-10` 并补双语主题描述；`docs/门禁规范.md:18` 登记 `-10` 与 `docs`/`coordinates` 接入、不新增步骤；条款编号未删/未回收 | `check-standards` RC=0（146 条、31 规则）；`scope-check.md` 5 文件清单；全量 `check:gate` ok；3.5 回填未改语义/索引 |
| 7.3 | `add()` 80–81、`report()`（`scripts/lib/report.mjs`，调用点 5966）输出 `<文件>: <条款编号>: <消息>`；违规退出 1、通过退出 0；条款 DOC-10 判定方式；`docs/门禁规范.md:18` 归属 | 3.1–3.4 全部注入态 RC=1 且输出 `<文件>[:<行>]` 形态，各还原态 RC=0；3.3 A/B 行号；全量 RC=0 |
| 7.4 | 六条条款 `**负例复验**` 行（注释与文档:28/63/97/133；工程基线:108/118）= `已复核——2026-12-17` | 3.1 P2*/P3*/P4*/P5*/R*（缺互链、标题、代码块、版本）、3.2 P*/SH*/L1（缺节/乱序/limits 缺/双语旧骨架）、3.3 C1/C2（仅英文解析表变化）；3.5 回填 29/29 消息段逐字核对；`impl-3.5.md` |
| 7.5 | `scripts/lib/gates.mjs` 未改（STEPS=9）；`docs/门禁规范.md:18` 记「不新增门禁步骤（check:all 仍为 9 项）」 | 全量 `pnpm check:all` RC=0、9/9、STEPS 长度 9（`validate-full-gate.log`）；`baseline-pre.md` 9/9 基线；`check:gate` ok |
| 7.6 | 规则面改动仅 5 文件（`docs/standards/1-common-注释与文档.md`、`1-common-工程基线.md`、`docs/standards/README.md`、`docs/门禁规范.md`、`scripts/check-repo.mjs`）；未改 README、`packages/**`、`docs/limits/**`、`docs/plans/**`、locale、维护者内部文档；清单见 `scope-check.md` | `git diff --name-only df09e04d -- . ':!.kiro/specs/**'` 实测 5 文件；`scope-check.md`、`impl-3.5.md`、`review-3.5.md`；最终 `git status --porcelain` 仅两项证据新增（无 `README.en.md`/探测残留） |
| 8.1 | `ROOT_ALLOWED_FILES` 1948–1951 含 `README.en.md`；`checkRoot()` 1963–1968；条款 `R-1-CM-RT-11`（`docs/standards/1-common-工程基线.md:112–118`） | 3.4 A（根 `README.en.md`：`root` RC=0 零条目、不报 `R-1-CM-RT-11`）；3.5 回填 RT-11 |
| 8.2 | `checkRoot()` 1963–1968 对未允许根级条目/一级目录按现行消息报 `R-1-CM-RT-11` | 3.4 B（`rt11-probe-dir/` 与 `rt11-probe-file.txt` RC=1、2 条）；3.5 回填 |
| 8.3 | `checkPackageJson()` 305 的 `allowed` 集合（:383）含 `README.en.md`；条款 `R-1-CM-RT-10`（工程基线:102–108） | 3.4 C（`packages/dsh-cost-panel/package.json` `files` 加 `README.en.md`：`package-json` RC=0 零条目）；3.5 回填 RT-10 |
| 8.4 | `checkPackageJson()` 383 起对 `files` 不允许条目报现行消息 `` `files` 出现不允许的条目 <条目> `` | 3.4 D（`README.en.md` + `src` 注入仅报 `src`，RC=1、1 条）；3.5 回填 |
| 8.5 | `docs/standards/1-common-工程基线.md` `R-1-CM-RT-10`（:102–108）与 `R-1-CM-RT-11`（:112–118）正文、判定方式、负例复验写明 `README.en.md` 允许项；未改任何包 `package.json` 实际 `files` | 3.4 A–D 实际注入/还原（`cmp` 一致、sha256 复原 `a1c4f6df…`）；3.5 回填 RT-10/RT-11；`scope-check.md` 未列 `packages/**`；`check-repo.mjs root package-json` RC=0 |

### 2.1 `5.4` 单列：下游迁移触发项

- 归属：需求 5.4 是下游迁移完成后的验收结果，本 spec 只落规则与判据，不执行迁移、不宣称 5.4。
- 触发条件（`task-back/scope-check.md` §5.4；`design.md:56` Revalidation Triggers）：
  1. 根 README 与 9 个包 README 均成对存在（`README.md` 与 `README.en.md`）、采用目标骨架且不命中单语兼容分支（`checkDocs()` 4492–4510）。
  2. 根 README 的 `sh` 代码块首行工作目录符合 `R-1-CM-DOC-8`。`negative-matrix.md` 3.1 与 `impl-2.4.md` 已登记根 README 既有历史文案命中风险（`# 仓库根：装进隔离环境`、`# 仓库根（递归全量）`），迁移根 README 时须同步修正。
  3. 根目录出现 `README.en.md`、包 `files` 出现 `README.en.md` 时 `R-1-CM-RT-11` / `R-1-CM-RT-10` 不报错；3.4 已复核白名单判据，见 `impl-3.4.md` 与 `negative-matrix.md` 3.4 节。
  4. 由下游 `20261216-readme-bilingual-refactor` 完成迁移后按第 1–3 条验收；本 spec 不改写任何 README、不补齐英文镜像。
- `scope-check.md` 依据：`task-back/scope-check.md:21–28`「5.4 下游迁移触发项（本 spec 不执行迁移、不宣称 5.4）」，四项触发条件齐全。
- 判定：登记为下游验收项，**不按本 spec 的普通未满足需求阻断 GO**；第 6 节据此记 `未满足需求 ID：无`。

## 3. 跨任务一致性核对

| 契约 | 实现位（判据） | 文档位（条款/索引/门禁登记） | 负例/回填证据 | 判定 |
| --- | --- | --- | --- | --- |
| 顶部切换精确文本与位置 | `README_SWITCH_ZH`/`README_SWITCH_EN` 4130–4131；`checkReadmeSwitchLine()` 4216–4220 在 `preamble`（首个 H2 前）逐字匹配 | DOC-10 第 2 项（:119–126） | 3.1 P2a–P2e、R1–R3；3.5 回填 | 一致 |
| 插件包目标 H2 骨架 | `PLUGIN_README_SKELETON` 4294–4305；`checkReadmeSkeleton()` 4415–4448 | DOC-5 第 1 项（:56） | 3.2 P0/P0b/P3–P8、L1；3.5 回填 | 一致 |
| 共享库目标 H2 骨架 | `SHARED_README_SKELETON` 4308–4319；`checkSharedSkeleton()` 4474–4478 | DOC-5 第 2 项（:57） | 3.2 SH0–SH6；3.5 回填 | 一致 |
| 定位段判据 | `checkReadmePreamble()` 4329–4342：首个 H2 前 H1 + 去切换行/空白后 ≥1 行非空正文；根不调用 | DOC-5 第 1/2 项定位段、第 4 项根边界（:56–59） | 3.2 P1/P2、R-B；3.5 回填 | 一致 |
| limits 链接判据 | `readmeH2Section()` 4351–4383 + `limitsLinkInSection()` 4393–4405：`posix.normalize(join(posix.dirname(readme), target)) === docs/limits/<short>.md` | DOC-5 判定方式（:61） | 3.2 P7a–P7c/P8/SH4；3.5 回填 | 一致 |
| 英文版本 blockquote 与分工 | `EN_README_VERSION_BLOCKQUOTE` 4134 + `checkEnglishVersionBlockquote()` 4231–4258；中文版本仍由 `checkDeps()` 2967 / `R-2-CM-DEP-2` | DOC-10 第 3 项（:127） | 3.1 P5a–P5e；3.5 回填三则英文消息 | 一致 |
| 存量兼容触发条件 | `checkDocs()` 4492–4510 仅按 `fileExists(enPath)` 分流，无包名/日期/数量豁免表 | DOC-5 第 3 项（:58）、DOC-10 第 5 项（:129） | 3.2 L0–L3 及 5.3 核对；3.5 | 一致 |
| 成对文件文档检查覆盖 | `checkDocs()` 4487–4491（根成对两份 `bare:false`）、4513–4514（包 en `bare:true`）；`checkCoordinates()` 5492–5498 | DOC-8 判定方式（:95）、DOC-2 判定方式（:26）、DOC-10 第 4 项（:128） | 3.3 A/B；3.5 回填 DOC-8 5 段 + DOC-2 1 段 | 一致 |
| 机器解析表唯一真源 | `readmePackageDirs()` 121、`parseShareRegistry()` 2807、`checkPackageDocs()` 135、`checkSharedExports()` 2834 未改 | DOC-10 第 1 项（:118） | 3.3 C1–C5 | 一致 |
| `README.en.md` 白名单 | `ROOT_ALLOWED_FILES` 1951；`allowed` 集合 383 | 工程基线 `R-1-CM-RT-10`（:102–108）、`R-1-CM-RT-11`（:112–118） | 3.4 A–D；3.5 回填 | 一致 |
| 条款编号/索引/门禁登记 | 无新增门禁步骤（`scripts/lib/gates.mjs` 未改，STEPS=9） | `docs/standards/README.md:26` 区间 `DOC-1`–`DOC-10`；`docs/门禁规范.md:18` 登记 `-10` 与 `docs`/`coordinates` 归属 | `check-standards` RC=0；全量 9/9 | 一致 |
| 负例复验回填 | 六条条款各恰一条 `**负例复验**` 行 | 六条均 `已复核——2026-12-17` | 3.5 回填 29/29 消息段逐字核对（`impl-3.5.md` / `review-3.5.md`） | 一致 |

跨任务复核未发现实现、测试、文档三处矛盾。`review-3.5.md` 两条非阻塞提示（回填消息保留 `<文件>[:<行>]:` 前缀、消息段取代表性条目）属既有先例与摘要取舍，完整消息保留在矩阵 3.1–3.3，不影响一致性判定。

## 4. 设计端到端对齐核对

| design.md 组件 | 实际落点 | 对齐结论 |
| --- | --- | --- |
| `README Rule Definitions` | `docs/standards/1-common-注释与文档.md` 的 DOC-2/5/8/10；`docs/standards/1-common-工程基线.md` 的 RT-10/RT-11；`docs/standards/README.md:26`；`docs/门禁规范.md:18` | 条款正文、判定方式、负例复验、索引与门禁登记齐备，与判据行为一致 |
| `Bilingual README Validator` | `scripts/check-repo.mjs` docs 段：常量 4130–4134、4294–4319；helpers 4145–4478；入口 `checkReadmePair()` 4265、`checkPluginSkeleton()` 4459、`checkSharedSkeleton()` 4474，由 `checkDocs()` 4492–4502 调用 | 行为契约等价落地：支持 `plugin`/`shared`/`root`，缺中文不抛异常，全部经 `add()` 输出；未新建文件或导出 |
| `Document Check Face Extension` | `checkDocs()` 4487–4491（根成对 `bare:false` 两份）、4513–4514（包英文 `bare:true`）；`checkCoordinates()` targets 追加包 `README.en.md` 5492–5498；根不进入坐标面 | 落点齐；`checkDocRefs()` 实现未改；中英两份分别调用不重复报同一文件 |
| `README File Whitelist Extension` | `ROOT_ALLOWED_FILES` 1948–1951 追加 `README.en.md`；`checkPackageJson()` 的 `allowed` 集合 383 追加 `README.en.md`；`checkRoot()` 1963–1968 | 只追加一项，其他允许项/目录集/错误消息不变；不校验 README 内容或成对性 |
| `Existing Machine Parsers (Unchanged)` | `readmePackageDirs()` 121、`parseShareRegistry()` 2807、`checkPackageDocs()` 135、`checkSharedExports()` 2834、`checkDeps()` 2967；`git diff df09e04d -- scripts/check-repo.mjs` 不含这些函数改动 | 只读中文 `README.md` 的解析面不变；3.3 C1–C5 实测佐证 |
| 输出层（既有 `add()` / `report()`） | `add()` 80–81；`report()` 来自 `scripts/lib/report.mjs`（调用点 5966） | 输出 `<文件>[:<行>]: <条款编号>: <消息>`、违规退出 1 / 通过退出 0；3.1–3.4 与全量实测符合 |

- 接口命名说明：`design.md` Requirements Traceability 以 `headingsEqual()` / `fencesEqual()` / `englishVersionMatches()` / `switchLinePresent()` 等函数名概括契约；实际实现以 `parseReadme()` 产出的 headings/fences 在 `checkReadmePair()` 内比对，以 `checkReadmeSwitchLine()`、`checkEnglishVersionBlockquote()` 对应切换行与版本判定。行为与 `design.md` Service Interface（`ReadmeKind`、`TargetSkeleton`、`ReadmeHeading`、`CodeFence`、`ReadmePairContext`、`ReadmePairChecks`、`DocCheckFace`、`ReadmeWhitelistExtension`、`CanonicalReadmeSources`）等价，无设计契约缺项。
- 文件结构实际落点：`git diff --name-only df09e04d -- . ':!.kiro/specs/**'` 恰为 5 个文件（`docs/standards/1-common-注释与文档.md`、`docs/standards/1-common-工程基线.md`、`docs/standards/README.md`、`docs/门禁规范.md`、`scripts/check-repo.mjs`），与 `design.md` File Structure Plan / Modified Files 逐项对应；未新建模块、未新增 `check:all` 步骤（STEPS=9）。
- Non-Goals 核对：`git ls-files` 无任何 `README.en.md`；未改 README、`packages/**`（含任何 `package.json` / `files`）、`docs/limits/**`、`docs/plans/**`、locale、维护者内部文档（7.6 与 `scope-check.md`）；未迁移 `R-2` 解析路径；无界面/设计稿改动。
- 已登记风险（非未实现项）：根 README 既有历史 `sh` 首行文案在根成对时按 `R-1-CM-DOC-8` 命中，属 `design.md:278` Implementation Notes 与 `negative-matrix.md` 3.1 已登记风险，按边界未改根 README，移交下游 5.4。
- 判定：design.md 各组件与契约在代码/文档均有落点，无未实现设计项；实际改动仅规则面 5 文件 + spec 证据。

## 5. 阻塞任务与任务勾选状态核对

- 阻塞标记：`.kiro/specs/20261216-readme-bilingual-rules/` 与 `task-back/` 全文无 `_Blocked:_`（`grep` 0 命中）。
- 评审状态：`review-1.md`、`review-2.1.md`–`review-2.5.md`、`review-3.1.md`–`review-3.5.md` 共 11 份结论均为 `APPROVED`。
- `tasks.md` 当前勾选（HEAD `4bc1ce1a`）：
  - 已勾 `[x]`：`1`；`2.1`–`2.5`；`3.1`–`3.5`。
  - 未勾 `[ ]`：汇总父项 `2`、`3`、`4`；收尾 `4.1`、`4.2`、`4.3`。
- 说明：`2` / `3` 为汇总父项（子任务均已完成）；`4.1` 本任务执行中，由控制器在评审后勾选；`4.2` 为最终完成断言，将对本文件的新鲜度与 GO 判定作最终断言；`4.3` 负责证据路径回写。`4.1`–`4.3` 未勾属收尾进行中，不影响 4.1 结论，由 4.2 最终断言。
- 临时注入残留：本任务开始与写证据前 `git status --porcelain` 均为空（HEAD `4bc1ce1a`）；`git ls-files` 无 `README.en.md`、`rt11-probe*` 或注入用坏链文件；3.1–3.4 各记录均注明还原后 RC=0；本任务结束时仅新增 `task-back/validate-full.md`、`task-back/impl-4.1.md`（`validate-full-gate.log` 被 `.gitignore` 忽略）。
- 证据新鲜度：全量日志捕获于 2026-12-17 12:35:40 CST，HEAD `4bc1ce1a`，捕获后未改任何代码/文档；若 4.2 前再有改动须重跑全量。

## 6. 结论

- 全量套件 `pnpm check:all` 9/9 通过、RC=0、门禁步骤数 9。
- 需求矩阵 46/46 均有实现位与验证位；`5.4` 单列为下游迁移触发项，本 spec 不宣称、不阻断。
- 跨任务契约一致、设计端到端对齐、无阻塞、无注入残留、证据新鲜。

结论：GO
未满足需求 ID：无
退出码：0
