RC=0 ｜ 失败清单：无（`pnpm check:all` 九步全部通过）

# 任务 5.1 全量校验与覆盖矩阵

- 结论：**GO**（本 feature 可交付）
- 未满足需求 ID：**无**
- 命令：`pnpm check:all`（规则面与配套功能面均已落地的当前分支状态，执行一次）
- 原始输出：`task-back/validate-full.log`（`*.log` 忽略，不入库；末行 `# exit: 0`）
- 说明：规则面单独交付时旧包未迁移导致的 `R-1-CM-RT-2/8/16` 预期失败与兄弟 spec 缺失，已由功能面 `20261216-plugin-publish-metadata` 落地后清零；当前全量 9/9 通过、RC=0。

## 1. `pnpm check:all` 九步门禁结果

| 步骤 | 结果 | 退出码 | 日志 |
| --- | --- | --- | --- |
| lint | ok | 0 | `logs/lint.log` |
| fmt:check | ok | 0 | `logs/fmt-check.log` |
| check:repo | ok | 0 | `logs/check-repo.log` |
| check:standards | ok | 0 | `logs/check-standards.log` |
| check:gate | ok | 0 | `logs/check-gate.log` |
| check:git | ok | 0 | `logs/check-git.log` |
| typecheck | ok | 0 | `logs/typecheck.log` |
| test | ok | 0 | `logs/test.log` |
| build | ok | 0 | `logs/build.log` |

- `check:repo` 通过：扫描 25 段 / 9 包；无 `R-1-CM-RT-2/8/10/11/16` 违规，无 spec 段缺失。
- 结论判定：按 5.1 口径，最终全量 9/9、RC=0；未满足需求为无。

## 2. 4.1 证据核对（输出形态与退出码）

- 违规输出形态：`task-back/impl-4.1.md` L25 记录逐行校验含 `R-1-CM-RT-*` 的输出均匹配 `<文件>[:<行>]: <条款编号>: <消息>`（`package-json`/`root` 段为 `<文件>: <条款编号>: <消息>`，行号省略属 `[:<行>]` 可选位），并给出命中场景消息原文 L30-L64；`task-back/review-4.1.md` L23-L24 独立复验 60 场景 `shapeBad=0`。实现见 `scripts/lib/report.mjs:16-21`（`formatEntry`）。
- 命中退出码 1：`impl-4.1.md` L30-L64 各组均标注命中 `RC=1`（含 `root` 段探针与根 `LICENSE` 缺失场景）；`review-4.1.md` L24 记录所有命中场景退出码 1。历史中间态注入证据保留在对应 task-back 回执中。
- 通过退出码 0：`impl-4.1.md` L41（合法根 `LICENSE` 的 `root` 段 RC=0）、L63（恢复根 `LICENSE` 后 `root` 段 RC=0）与 `review-4.1.md` L24；本次 `pnpm check:all` 9/9、RC=0（`task-back/validate-full.log` 末行 `# exit: 0`）。

## 3. 需求覆盖矩阵（requirements.md 全部 32 条）

状态列：满足 = 代码判据与 4.1 注入复验/文档一致。实现位均为 `scripts/check-repo.mjs`（除标注外）。

| 需求 | 实现位 | 测试位 / 证据 | 状态 |
| --- | --- | --- | --- |
| 1.1 | `checkPackageJson` 345-361（`expectedKeys`/`allowedKeys`） | 任务 2.1；4.1 `impl-4.1.md` L36 合法基座 RT-2 零命中；条款负例 L28 | 满足 |
| 1.2 | 354-361（`allowedKeys` 不含 `./src/*`） | 4.1 L31 `rt2-add-src-star`；合法基座零命中 | 满足 |
| 1.3 | 341-342、363-377（`PRODUCT_TARGETS`/双键循环） | 4.1 L33 `rt2-missing-dot-types`；review-4.1 L15 | 满足 |
| 1.4 | 347-353（`LOCALE_EXPORT_KEY`/`dirExists`） | 4.1 L34-L36 目标错/缺键/无 locale 反向 | 满足 |
| 1.5 | 329-337（`pkg.isShared` 分支） | 4.1 L36 共享库基线零命中；条款 L28 | 满足 |
| 1.6 | 354-361（允许集外键分支） | 4.1 L32 `rt2-add-extra-foo` | 满足 |
| 2.1 | 401-414（`files` 允许集含 `LICENSE`/`icon.svg`/`screenshots.json`） | 4.1 L38 合法允许项 RT-10 零命中；条款 L108 | 满足 |
| 2.2 | 413-414（允许集外条目报 RT-10） | 4.1 L39-L40 `src`/`tests` 命中 | 满足 |
| 2.3 | `ROOT_ALLOWED_FILES` 2181-2193（L2192 `LICENSE`）、`checkRoot` 2201 | 4.1 L41 根 `LICENSE` 零命中 RC=0；条款 L118 | 满足 |
| 2.4 | `checkRoot` 2196-2205（白名单外条目/目录） | 4.1 L42-L43 探针文件/目录命中 RT-11 | 满足 |
| 3.1 | `checkDshEngines` 827-855（canonical 多数 843-853） | 4.1 L46 合法顶层零命中 | 满足 |
| 3.2 | `checkDshEngines` 834-839（读顶层 `engines?.dsh`） | 4.1 L47-L48 | 满足 |
| 3.3 | 830-833（`dsh.engines` 废弃分支） | 4.1 L48、L50 保留旧字段命中 | 满足 |
| 3.4 | 843-853（偏离统一值报错） | 4.1 L49 `rt8-top-level-range-inconsistent` | 满足 |
| 3.5 | 829（`pkg.isShared` 跳过） | 4.1 L51 共享库零命中 | 满足 |
| 4.1 | `checkPublishManifest` 428-461（含 `icon` 缺失） | 4.1 L52-L58 字段注入 | 满足 |
| 4.2 | 434（`license` 必须 MIT） | 4.1 L53 | 满足 |
| 4.3 | 435-440（`repository.url`/`directory`） | 4.1 L54 | 满足 |
| 4.4 | 441-456（`homepage`/`keywords`/`publishConfig`） | 4.1 L54-L55 | 满足 |
| 4.5 | 457-459（`manifestVersion`/`platform`） | 4.1 L56 | 满足 |
| 4.6 | 429-430（全包 `private: true`；共享库随后 return） | 4.1 L53、L57 共享库仅 `private` 1 条；合法基座零命中 | 满足 |
| 5.1 | 459-483；`resolvePublishAsset` 555-563、`publishFilesCovers` 571-578、`statOrNull` 614-620 | 4.1 L60 越界/缺失/格式/超限/未覆盖与 256 KiB 反向 | 满足 |
| 5.2 | 484-485（包根 LICENSE 存在且 `files` 直接含） | 4.1 L61 | 满足 |
| 5.3 | 487-542（缺失/解析/顶层形态/1–8 条/非空串） | 4.1 L62 各类 `screenshots.json` 注入 | 满足 |
| 5.4 | 515-541；`isUrlLike` 586-588、`isGitHubHttpsUrl` 596-604、`resolvePublishAsset` | 4.1 L62 越界/不存在/非 GitHub https | 满足 |
| 5.5 | `checkRoot` 2210（根 LICENSE 缺失报 RT-16） | 4.1 L63；根 LICENSE 缺失注入 | 满足 |
| 6.1 | `docs/standards/1-common-工程基线.md` 22-28、82-88、102-108、112-118、162-168 | 3.1；`check:standards` ok；4.1 L26 消息逐字比对 | 满足 |
| 6.2 | `docs/standards/README.md:23`（区间 -16）、`docs/门禁规范.md:15`（RT-16 落 `package-json`/`root`） | 3.2；`check:standards` ok | 满足 |
| 6.3 | `add()` 80-81 + `report.mjs` + 条款负例段 L28/88/108/118/168 | 4.1 L24-L64（103 场景、0 失败、逐字节还原）；review-4.1 L23-L25（60 场景独立复验） | 满足 |
| 6.4 | `scripts/lib/gates.mjs` STEPS；功能面迁移后旧包 RT-2/8/16 清零 | 本次 `pnpm check:all` RC=0、9/9（`task-back/validate-full.log`）；4.2 历史规则提交核对 | 满足 |
| 6.5 | `report.mjs:16-21` 行形态、30-38 命中返回 1、55-62 通过返回 0；`check-repo.mjs` 总出口 | 4.1 L25/L30-L64/L41/L63；review-4.1 L24；本次 `validate-full.log` 9/9、`# exit: 0` | 满足 |
| 6.6 | 规则面改动为 `scripts/check-repo.mjs`、`docs/standards/1-common-工程基线.md`、`docs/standards/README.md`、`docs/门禁规范.md`；不含 `packages/**`、`docs/todo/**` 与许可证/图标/截图资产（规则提交 `d7da59d4` 为历史中间提交） | `impl-4.2.md`/`review-4.2.md` 范围核对；功能面文件归属 `20261216-plugin-publish-metadata` | 满足（提交级按用户指示合并，见 §5 备注） |

## 4. 跨任务一致性核对（实现 / 文档 / 测试证据）

| 契约 | 实现（`scripts/check-repo.mjs`） | 文档（`docs/standards/1-common-工程基线.md` / `README.md` / `docs/门禁规范.md`） | 测试证据 | 核对 |
| --- | --- | --- | --- | --- |
| RT-2 键集 / 消息 | 345-377：双侧 `.`/`./client`、纯 Node `.`、加 `./package.json` 与按需 `./locale/*.json`；`` `exports` 多出 ./src/* 键（该包形态的键集为 . / ./client / ./package.json） `` | L24 条款、L26 判定方式、L28 负例逐字一致（保留历史原口径括注） | 4.1 L31-L36；review-4.1 L23-L24 | 无矛盾 |
| RT-8 顶层口径 | 827-855：只读顶层 `engines.dsh`，非共享禁 `dsh.engines`，共享跳过，canonical 多数 | L84 条款、L86 判定方式、L88 负例一致（保留旧口径括注） | 4.1 L46-L51 | 无矛盾 |
| RT-10 files 允许集 | 401-414：`lib`/`cordis.patch.yml`/`README.md`/`assets`/`SKILL.md`/`locale`/`LICENSE`/`icon.svg`/`screenshots.json` | L104 条款、L106 判定方式、L108 负例同一集合与消息 | 4.1 L38-L40 | 无矛盾 |
| RT-11 根白名单 | 2181-2193 含 `LICENSE`；2201/2204 白名单输出 | L114 条款、L116 判定方式（根 LICENSE 缺失归 RT-16）、L118 负例一致 | 4.1 L41-L43 | 无矛盾 |
| RT-16 字段/资产契约 | 428-542：字段消息、`icon` 六项校验、包 LICENSE、`screenshots.json` 定位与内容、共享库仅 `private` | L164 条款、L166 判定方式、L168 负例覆盖全部消息并标 `RESTORE_EXACT=true` | 4.1 L52-L64；review-4.1 L15/L23 | 无矛盾 |
| 索引与归属登记 | 段注册 `package-json` / `root` | `docs/standards/README.md:23` 区间 `R-1-CM-RT-1`–`16` 且含发布结构/资产描述；`docs/门禁规范.md:15` 明记 RT-16 落 `package-json`/`root` | `check:standards` 输出 19 族 / 146 条 / 31 规则 | 无矛盾 |
| 输出形态与日志落盘 | `report.mjs` 一行一违规 `<文件>[:<行>]: <条款编号>: <消息>`、命中 1 / 通过 0；`scripts/check-all.mjs` 写 `logs/<name>.log` 头两行 + `# exit:` | `docs/门禁规范.md` §2 / §4 | 本次 `validate-full.log`；`logs/check-repo.log` 头两行与末行 `# exit: 0` | 无矛盾 |

备注：`docs/门禁规范.md` §4（L95）称 `logs/` 已在根 `.gitignore`；本 worktree 实测根 `.gitignore` 只含 `*.log`（L15），`logs/` 目录由本地 `.git/info/exclude` 忽略，日志文件本身已由 `*.log` 覆盖不入库。该表述差异属既有文档措辞，不改变落盘路径/头尾行契约，非本 spec 四文件改动引入。

## 5. 设计端到端对齐核对（design.md 组件与契约）

| design 组件 / 契约 | 代码与文档落点 | 核对 |
| --- | --- | --- |
| Package Manifest Gate（Intent/Responsibilities：RT-2/8/10/16） | `checkPackageJson()` 323-418、`checkPublishManifest()` 428-542、`checkDshEngines()` 827-855、常量 306-321、辅助 `resolvePublishAsset` 555-563 / `publishFilesCovers` 571-578 / `isUrlLike` 586-588 / `isGitHubHttpsUrl` 596-604 / `statOrNull` 614-620；`dsh.engines` 落 `checkDshEngines` 830-833 | 落点齐全 |
| Root Layout Gate（根 LICENSE 放行 + 存在性） | `ROOT_ALLOWED_FILES` 2181-2193（含 `LICENSE`）、`checkRoot()` 2196-2211；LICENSE 缺失判定在函数末尾 2210 | 落点齐全 |
| Standards Clauses（条款/判定方式/负例复验） | `docs/standards/1-common-工程基线.md` RT-2 L22-28、RT-8 L82-88、RT-10 L102-108、RT-11 L112-118、RT-16 L162-168（族尾新增）；保留历史追溯括注 | 落点齐全 |
| Rule Registry（索引区间 + 门禁归属） | `docs/standards/README.md:23`（-16 与范围描述）；`docs/门禁规范.md:15`（RT-16 落 `package-json`/`root`） | 落点齐全 |
| Data Models / Error Handling | 字段与资产校验见 428-542；`screenshots.json` 解析失败仅记该包一行不抛异常（493-501）；违规定位 `packages/<dir>/package.json`、`packages/<dir>/screenshots.json`、`LICENSE` 与设计一致；`shared` 仅判 `private`（429-430） | 契约一致 |
| File Structure Plan / 范围 | 规则面改动仅规则面四文件 + `.kiro/steering/roadmap.md`（规格流程产物）；功能面 `packages/**`、`docs/todo/**`、根/包 `LICENSE`、图标、`screenshots.json` 由兄弟 spec 落地。按用户 2026-12-17 指示，最终分支将规则面与功能面压为单个提交，不再保留独立规则提交为 HEAD 历史 | 对齐（附提交级备注） |

## 6. 工作区与验证约束核对

- 本次在规则面与功能面均已落地的分支状态执行一次 `pnpm check:all`（9/9、RC=0）；未修改代码、配置或规则面文件；仅更新本 spec 的收尾证据与状态（`spec.json`、`tasks.md` 末尾证据行、`task-back/` 当前结论文件）。
- `task-back/validate-full.log` 为本次原始输出（`*.log` 命中 `.gitignore`，不入库）；`git status --porcelain -- packages scripts docs/standards` 无源码/规则面改动；工作区无临时注入残留。
- 任务级历史回执（`impl-5.1.md`、`review-5.1.md` 等）保留为规则面单独交付阶段的记录；当前生效结论以本文件与 `task-back/validate-impl.md`、`task-back/complete-assertion.md` 为准。

0
