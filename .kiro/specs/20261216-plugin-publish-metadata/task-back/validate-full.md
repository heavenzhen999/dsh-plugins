RC=0 ｜ 失败清单：无（`pnpm check:all` 九步全部通过）

# 全量验证证据（任务 4.1）

- 执行目录：`~/Workspaces/heaven_workspace/dsh-plugins/.dsh/worktree/worktree/auto-7583bc85`
- 代码状态：`16fcad26`（`fix(20261216-plugin-publish-metadata): 规范 8 个 package.json 格式`）
- 执行命令：`pnpm check:all`（本轮仅执行一次；完整输出落盘 `/tmp/validate-full.log`，不入仓）
- 退出码：`0`（`check:all 通过（9 项）`）
- 结论：**GO**
- 未满足需求 ID：**无**

## 1. `pnpm check:all` 九步门禁结果

| 步骤 | 结果 | 说明 |
| --- | --- | --- |
| lint | ok | 无输出（0 错误） |
| fmt:check | ok | `All matched files use the correct format.`（766 files） |
| check:repo | ok | `check:repo通过（扫描 25 段 / 9 包（插件包 8 + 源码直出共享库 1））` |
| check:standards | ok | `check:standards通过（19 个族登记、146 条条款、31 条规则登记 / 31 条启用）` |
| check:gate | ok | `check:gate通过（9 个步骤）` |
| check:git | ok | `check:git通过（最近提交「fix(20261216-plugin-publish-metadata): 规范 8 个 package.json 格式」）` |
| typecheck | ok | 9 个工作区项目 `Done` |
| test | ok | 9 个测试项目全过：Test Files 284 passed (284)、Tests 5567 passed (5567)（`dsh-plugin-shared` 330、`dsh-cost-panel` 1870、`dsh-figma-mcp` 489、`dsh-git-worktree` 895、`dsh-open-design-mcp` 296、`dsh-open-in-editor` 636、`dsh-prompt-hub` 566、`dsh-session-notification` 276、`dsh-ui-plus` 209） |
| build | ok | 9 个工作区项目构建 `Done` |

末行汇总（`/tmp/validate-full.log` 尾部）：

```text
ok   lint
ok   fmt:check
ok   check:repo
ok   check:standards
ok   check:gate
ok   check:git
ok   typecheck
ok   test
ok   build

check:all 通过（9 项）
RC=0
```

独立定向门禁（本轮复跑，只读）：

- `node scripts/check-repo.mjs package-json root` → `RC=0`、零违规、`check:repo通过（扫描 2 段 / 9 包）`。
- `node scripts/check-repo.mjs todo` → `RC=0`、零违规、`check:repo通过（扫描 1 段 / 9 包）`。

## 2. 需求覆盖矩阵（27 条）

实现位中的 `<pkg>` 均为 8 个非共享包：`dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus`。

| 需求 | 实现位 | 测试位 / 验证位 | 结果 |
| --- | --- | --- | --- |
| 1.1 | `packages/<pkg>/package.json`：`private: true` + `license: "MIT"` | `check:repo` `package-json` 段（`R-1-CM-RT-16`，ok）；独立脚本核对 8/8 | 满足 |
| 1.2 | `packages/<pkg>/package.json`：`repository` = `type: git` / `url: git+https://github.com/heavenzhen999/dsh-plugins.git` / `directory: packages/<pkg>` | `check:repo` `R-1-CM-RT-16`；独立脚本核对 8/8 | 满足 |
| 1.3 | `packages/<pkg>/package.json`：`homepage`（`https://github.com/heavenzhen999/dsh-plugins/tree/master/packages/<pkg>#readme`）/ `keywords`（非空字符串数组，元素集合与 design 关键词表一致，经 oxfmt 字典序排序） | `check:repo` `R-1-CM-RT-16`；独立脚本核对 8/8 | 满足 |
| 1.4 | `packages/<pkg>/package.json`：`publishConfig.access: "public"` + `registry: "https://registry.npmjs.org/"` | `check:repo` `R-1-CM-RT-16`；独立脚本核对 8/8 | 满足 |
| 1.5 | `packages/<pkg>/package.json`：顶层 `dsh.manifestVersion: 1`、`dsh.client.platform: "web"` | `check:repo` `package-json` 段；独立脚本核对 8/8 | 满足 |
| 1.6 | `packages/<pkg>/package.json`：顶层 `engines.dsh: ">=0.2.2-rc.2 <0.3.0"`、`engines.node` 保留，无 `dsh.engines` 嵌套 | `check:repo` `R-1-CM-RT-8`；独立脚本核对 8/8 | 满足 |
| 1.7 | `packages/<pkg>/package.json`：`exports` 仅 `.`、`./client`（双侧包）、`./package.json`、`./locale/*.json`，无 `./src/*` | `check:repo` `R-1-CM-RT-2`；独立脚本核对 8/8 | 满足 |
| 1.8 | `packages/<pkg>/package.json`：`files` 保留 `lib`/`locale`/`cordis.patch.yml`/`README.md`（及 `dsh-figma-mcp` 的 `SKILL.md`），末尾含 `LICENSE`/`icon.svg`/`screenshots.json`/`assets`，无 `src`/`tests`、无重复条目 | `check:repo` `R-1-CM-RT-10`；独立脚本核对 8/8 | 满足 |
| 2.1 | 根 `LICENSE`（1066 B，MIT 正文 + `Copyright (c) 2026 Chen Zhen`，sha256 `a4ac0012…e18913`） | `check-repo root` 段（`check:repo` ok）；独立脚本核对 | 满足 |
| 2.2 | `packages/<pkg>/LICENSE`（8 份，与根 `LICENSE` 逐字节相等） | 独立脚本核对 8/8 与根一致；`check-repo package-json` 段 | 满足 |
| 2.3 | `packages/<pkg>/package.json` `files` 直接含 `LICENSE` | `check:repo` `R-1-CM-RT-10`；独立脚本核对 8/8 | 满足 |
| 3.1 | `packages/<pkg>/package.json` 顶层 `icon: "./icon.svg"` | `check:repo` `R-1-CM-RT-16`；独立脚本核对 8/8 | 满足 |
| 3.2 | `packages/<pkg>/icon.svg`（8 份，单文件 `<svg>` + `viewBox`，≤256 KiB） | `check:repo` `R-1-CM-RT-16`（存在/格式/大小）；独立脚本核对 8/8 | 满足 |
| 3.3 | `packages/<pkg>/package.json` `files` 含 `icon.svg` | `check:repo` `R-1-CM-RT-16`/`R-1-CM-RT-10`；独立脚本核对 8/8 | 满足 |
| 3.4 | `packages/<pkg>/screenshots.json`（8 份，`{ "screenshots": ["assets/screenshots/overview.png"] }`，1 条） | `check:repo` `R-1-CM-RT-16`（结构/1–8 条）；独立脚本核对 8/8 | 满足 |
| 3.5 | `packages/<pkg>/screenshots.json` 条目为包内相对路径，指向存在的 PNG（`assets/screenshots/overview.png`，PNG 魔数校验） | `check:repo` `R-1-CM-RT-16`；独立脚本核对 8/8 | 满足 |
| 3.6 | `packages/<pkg>/icon.svg` 与 `assets/screenshots/overview.png` 为原创/可再分发素材 | 无自动化测试；设计流程产出与人工核对证据：`task-back/impl-2.2.md`、`impl-2.3.md`、`review-2.2.md`、`review-2.3.md`（均 APPROVED，Open Design MCP 真实 run 产出） | 满足（人工证据） |
| 4.1 | `packages/<pkg>/package.json` `description`（8 份，与 design 文案表英文句逐字一致，句末句号、无 Private/local-only） | `check:repo` `R-1-CM-RT-16`（非空）；`packages/<pkg>/tests/locale-meta.spec.ts`；独立脚本逐字比对 8/8 | 满足 |
| 4.2 | `packages/<pkg>/locale/en.json` 与 `locale/zh.json` 的 `meta.title`（保持设计现值）与 `meta.description`（与文案表逐字一致） | `packages/<pkg>/tests/locale-meta.spec.ts` 精确 `toEqual({ meta: EXPECTED_*_META })` 断言 8 份（`check:all` 的 `test` 步 ok） | 满足 |
| 4.3 | 同包 `description` = `locale/en.json.meta.description`，en/zh 指向同一当前功能且相互对齐 | `packages/<pkg>/tests/locale-meta.spec.ts` 的 `expect(pkg.description).toBe(en.meta?.description)` 等断言 8/8（`test` 步 ok）；独立脚本核对 8/8 | 满足 |
| 5.1 | `docs/todo/20261217-插件单图详情页延后.md`（标准档含 `icon.svg`+`screenshots.json`+`locale`，完整档 `meta.detail` + `docs/DETAIL.md`/`docs/DETAIL.zh.md` 单图详情页留待后续 spec） | `check-repo todo` 段（`check:repo` ok，本轮复跑 RC=0）；人工核对正文 14 行 | 满足 |
| 5.2 | `docs/todo/20261217-README合并待收口.md`（根与 8 包 README 待外部编写合并后收口，收口需元数据无矛盾且 `pnpm check:all` 通过） | `check-repo todo` 段（RC=0）；人工核对正文 14 行 | 满足 |
| 5.3 | 两条登记均为 `已裁决` + `承接`、首四行状态头、`## 1`/`## 2` 连续编号、落点 `无（理由）` | `check-repo` `R-1-CM-DOC-9`（`check:repo` ok，零违规） | 满足 |
| 6.1 | `pnpm check:all` | 本轮实跑 `pnpm check:all`：RC=0，9/9 步通过（lint、fmt:check、check:repo、check:standards、check:gate、check:git、typecheck、test、build） | 满足 |
| 6.2 | `node scripts/check-repo.mjs package-json root` | 本轮复跑 RC=0 零违规；`check:all` 的 `check:repo` 段通过；任务 3.1 证据（`impl-3.1.md`） | 满足 |
| 6.3 | 8 包构建与 `pnpm pack` tarball 内容 | 任务 3.2 证据（`impl-3.2.md`，`review-3.2.md` APPROVED）：8/8 pack 成功，tarball 含 `lib/`、`locale/`、`cordis.patch.yml`、`README.md`、`LICENSE`、`icon.svg`、`screenshots.json`、`assets/screenshots/overview.png`，不含 `src/`/`tests/`、无 `workspace:` 残留；本次未复跑 pack | 满足（任务 3.2 证据 + 本轮输入文件独立核对） |
| 6.4 | 改动范围 | 独立核对相对基点 `988031f1` 的 `git diff --name-only`（90 项，仅 root `LICENSE`、根 `docs/todo` 两条、8 包各 8 文件共 64 项、spec 目录内文件、`tasks.md`）叠加 `git status --porcelain`（8 项未跟踪：spec 文档/证据与开工前既有 `docs/plans/20261216-open-source-package-audit/`）；对 `README.md`、`docs/standards/**`、`scripts/**`、`packages/dsh-plugin-shared/**`、`docs/门禁规范.md`、`docs/规范维护.md`、`AGENTS.md` 的 diff 为 0 项；版本号保持 `0.16.0`，未执行发布动作 | 满足 |

未满足清单：**无**（27/27 满足；其中 3.6 为人工/设计流程证据，6.3 依据任务 3.2 已批准打包证据、本轮未复跑 `pack`）。

## 3. 跨任务一致性核对

- 文案三处一致：独立脚本从 design.md 逐包文案表解析期望值，8 包 `package.json.description` = `locale/en.json.meta.description` = 英文句，`locale/zh.json.meta.description` = 中文句，逐字相等；`meta.title` 与设计列出的中英标题一致；无 `Private`/`local-only` 字样；8 份 `tests/locale-meta.spec.ts` 的精确期望常量与实现一致且 `test` 步全过。
- 清单字段一致：8 包 `private`、`license`、`repository`、`homepage`、`publishConfig`、`engines.dsh`/`engines.node`、`dsh.manifestVersion`、`dsh.client.platform`、`icon`、`exports` 键集、`files` 集合与 design「公共字段表」及任务 2.4 描述一致；旧 `dsh.engines` 已删、`./src/*` 已删；`dsh-plugin-shared` 未改动。
- 非契约差异（已核实，不构成矛盾）：8 包 `keywords` 的**集合**与 design 关键词表逐一相同，但因 `fmt:check`（oxfmt）要求，数组元素按字典序重排、`package.json` 键顺序也被格式化器规范；值集合与字段语义未变，需求 1.3 不约束数组顺序。design.md「Architecture Integration」中「字段顺序只在末尾追加新字段」是任务 2.4 实现时的约定，提交 `16fcad26` 为通过格式门禁已按 oxfmt 规则重排键顺序；这是格式层面的规范化，与字段契约无冲突。
- 资产与文档一致：`icon.svg`、`screenshots.json`、`assets/screenshots/overview.png`、根与 8 包 `LICENSE`、两条 `docs/todo` 登记的首四行状态头/编号骨架/正文语义均与 design「Data Models」契约一致。
- 任务证据链一致：任务 1.1–3.2 的 `impl-*.md` 与 `review-*.md` 全部 `APPROVED`；上一轮 4.1 唯一失败项 `fmt:check` 已由 `16fcad26` 修复，本轮新鲜 `pnpm check:all` 9/9 通过。

## 4. 设计端到端对齐核对

| design 组件 / 契约 | 代码与文件落点 | 对齐结果 |
| --- | --- | --- |
| Manifest Metadata（1.1–1.8） | 8 包 `package.json`：`private`、`license`、`repository`、`homepage`、`keywords`、`publishConfig`、`engines.dsh`、`dsh.manifestVersion`、`exports`、`files`、`icon`、`description` | 落点齐全，取值与公共字段表一致；`fmt:check` 通过 |
| License Files（2.1–2.3） | 根 `LICENSE` + 8 包 `LICENSE`（同一 MIT 文本 + `Copyright (c) 2026 Chen Zhen`），`files` 含 `LICENSE` | 落点齐全且逐字节一致 |
| Display Assets（3.1–3.6） | 8 包 `icon.svg`、`screenshots.json`、`assets/screenshots/overview.png`；`icon` 字段与 `files` 覆盖 | 落点齐全；原创来源经设计流程与评审记录（APPROVED） |
| Package Copy & Locale（4.1–4.3） | 8 包 `package.json.description`、`locale/{en,zh}.json`、`tests/locale-meta.spec.ts` | 落点齐全、三处对齐、8 份测试通过 |
| Todo Registry（5.1–5.3） | `docs/todo/20261217-插件单图详情页延后.md`、`docs/todo/20261217-README合并待收口.md` | 落点齐全、格式门禁零违规 |
| Validation（6.1–6.4） | 既有 `scripts/check-all.mjs`、`scripts/check-repo.mjs`、`tests/locale-meta.spec.ts`、任务 3.2 打包证据 | `check:all` 9/9 通过（RC=0），定向门禁 RC=0，范围核对无越界；6.3 依据任务 3.2 已批准证据 |
| File Structure Plan 所列新增/修改文件 | 根 `LICENSE`、两条 todo、8 包各 `package.json`/`LICENSE`/`icon.svg`/`screenshots.json`/`assets/screenshots/overview.png`/`locale/{en,zh}.json`/`tests/locale-meta.spec.ts` | 全部就位；`dsh-plugin-shared`、README 本体、规则面文件未改动 |

## 5. 结论与证据新鲜度

- 结论：**GO**；未满足需求 ID：**无**。
- 证据新鲜度：本轮 `pnpm check:all` 在提交 `16fcad26` 之后执行，执行后未改动任何源码/配置/文档（仅更新本证据文件与 `impl-4.1.md`）；完整日志 `/tmp/validate-full.log` 末行 `RC=0`。
- 说明（非阻断）：6.3 的打包证据来自任务 3.2（`impl-3.2.md`、`review-3.2.md` APPROVED），其后仅提交 `16fcad26` 对 8 个 `package.json` 做格式规范化（字段值与键集合不变、`keywords` 仅顺序变化）；本任务边界要求不修改文件且只跑 `check:all`，故未复跑 `pnpm pack`；如需打包层面再次刷新，可在 4.2/4.3 复跑 `pnpm pack` 补证。
- 3.6 依赖人工/设计流程证据（`impl-2.2.md`、`impl-2.3.md`、`review-2.2.md`、`review-2.3.md`），无自动化替代。

0
