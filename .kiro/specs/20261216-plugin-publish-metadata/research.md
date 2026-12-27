# 差距分析：20261216-plugin-publish-metadata

> 分析对象：功能面 spec `20261216-plugin-publish-metadata` 的 6 个需求域、27 条验收标准，与当前仓库（HEAD `988031f1`，规则面 spec `20261216-package-manifest-gates` 已提交）之间的实现差距。
> 参考材料：`requirements.md`、`brief.md`、`docs/plans/20261216-open-source-package-audit/调查报告.md`、`scripts/check-repo.mjs`（`package-json` / `root` / `packages` / `todo` / `spec` 段）、`docs/standards/1-common-注释与文档.md`（`R-1-CM-DOC-9`）。

## 分析摘要

8 个插件包的发布清单、LICENSE、图标、`screenshots.json`、公开文案与两条 `docs/todo` 登记目前全部缺失或仍按私有本地插件维护；规则面门禁已经落地并按新口径报错（基线：`package-json + root` 段 119 条违规：`R-1-CM-RT-2` ×8、`R-1-CM-RT-8` ×16、`R-1-CM-RT-16` ×95）。改动几乎全是声明、文案与静态资产，不改运行时代码与规则脚本。主要难度来自两点：8 个包的精确门禁字段/清单必须一次对齐，以及现有 8 份 `locale-meta.spec.ts` 逐字钉死了旧 locale 文案，改文案必须同步改测试。建议按方案 A 逐包就地修改清单、locale、测试与资产，不新建脚本；图标/截图的内容来源与产出方式、`docs/todo` 两条登记的状态值是需要设计阶段拍板的决策。

## 1. 现状调查

### 1.1 资产与目录布局

- 8 个插件包：`packages/dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus`；另有不发布、无需改动的共享库 `packages/dsh-plugin-shared`。
- 仓库根 `LICENSE` 不存在；8 个包目录都没有 `LICENSE`、`icon` 文件、`screenshots.json`；全仓包目录下无任何 `svg/png/jpg/webp` 图片（`find packages -maxdepth 3` 为 0）。
- 8 个包 `package.json` 现状（实测汇总）：
  - 全部 `private: true`、有 `description`、`dsh.client.platform: "web"`、`dsh.bundle.patch`、`locale` 与 `./locale/*.json` 导出；
  - `license`：6 个 `Apache-2.0`（cost-panel、git-worktree、open-in-editor、prompt-hub、session-notification、ui-plus）、2 个 `MIT`（figma-mcp、open-design-mcp）；
  - `repository` 均为 `{ type: "git", url: "git@github.com:heavenzhen999/dsh-plugins.git" }`，无 `directory`；
  - 缺 `homepage`、`keywords`、`publishConfig`、`dsh.manifestVersion`、顶层 `engines.dsh`、顶层 `icon`；
  - 只有嵌套 `dsh.engines.dsh: >=0.2.2-rc.2 <0.3.0`；
  - `exports` 全部含 `./src/*`，实际 `files` 都不含 `src`；
  - `files` 都是 `lib`、`locale`、`cordis.patch.yml`、`README.md` 的组合，另 figma-mcp 含 `SKILL.md`、session-notification 含 `assets`。
- 8 个包都有 `locale/en.json` 与 `locale/zh.json`，带 `meta.title` / `meta.description`；其中 4 个包 `package.json` 的 `description` 含 `Private, local-only`，figma-mcp 与 open-design-mcp 的 `description` 只有中文。
- 8 个包都有 `tests/locale-meta.spec.ts`，逐字断言当前 locale 文案：4 个包用 `EXPECTED_ZH_META` / `EXPECTED_EN_META` 常量 + `toEqual`（cost-panel、git-worktree、open-design-mcp、open-in-editor），其余 4 个用内联 `toBe`（figma-mcp、prompt-hub、session-notification、ui-plus）；同时断言 `exports['./locale/*.json']` 映射与 `files` 含 `locale`。
- `docs/todo/` 现有 24 个登记档，没有本 spec 要求的「单图详情页」与「README 合并」两条。
- `packages/dsh-session-notification/tests/package-assets.spec.ts` 另断言 `files` 含 `assets` 与语音资产存在，不在本次改动面内但需保持绿。

### 1.2 约定与集成面

- 规则面门禁（`20261216-package-manifest-gates` 已落地）：
  - `R-1-CM-RT-2`：非共享包 `exports` 键只能为产物入口键（`.`、双侧包的 `./client`）、`./package.json` 与按需 `./locale/*.json`，`./src/*` 报错。
  - `R-1-CM-RT-8`：`engines.dsh` 必须在顶层且全仓统一 `>=0.2.2-rc.2 <0.3.0`，存在 `dsh.engines` 嵌套字段即报错。
  - `R-1-CM-RT-10`：`files` 允许集为 `lib`、`cordis.patch.yml`、`README.md`、`locale`、`LICENSE`、`icon.svg`、`screenshots.json`、`assets`、`SKILL.md`。
  - `R-1-CM-RT-11`：根目录白名单已放行 `LICENSE`。
  - `R-1-CM-RT-16`：校验 `private`、`description`、`license: MIT`、`repository.url = git+https://github.com/heavenzhen999/dsh-plugins.git`、`repository.directory = packages/<dir>`、非空 https `homepage`、非空字符串数组 `keywords`、`publishConfig.access = public`、`publishConfig.registry = https://registry.npmjs.org/`、`dsh.manifestVersion = 1`、`dsh.client.platform = web`、顶层 `icon`（包内相对路径、文件存在、SVG/PNG/JPEG/WebP、≤256 KiB、被 `files` 覆盖）、包根 `LICENSE` + `files` 含 `LICENSE`、`screenshots.json`（存在、裸数组或 `{ screenshots: [...] }`、1–8 条非空字符串、相对路径包内且存在、绝对 URL 限 GitHub 托管 https）、根 `LICENSE` 存在。
- `R-2-CM-PKG-2`：只检查必备文件存在（`package.json`、`README.md` 等）与共享库禁止产物，不禁止包根新增 `LICENSE` / `icon.svg` / `screenshots.json`。
- `R-1-CM-DOC-9`：`docs/todo/` 文件名 `<YYYY-MM-DD>-<主题>.md`、前四行状态头（状态只允许 `待决策` / `已裁决` / `已完成` / `已关闭`，首行与状态行逐字一致，状态行日期不早于文件名日期，含 `类型：<议题 / 清单 / 承接> ｜ 落点：<...>`）、二级标题 `## <n> <标题>` 从 1 连续编号；`node scripts/check-repo.mjs todo` 校验。
- 验证入口：`pnpm check:all`（9 步：lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build）；各包 `build` 为 `tsc -p tsconfig.build.json && tsdown`；仓内没有现成的 `pack --dry-run` 脚本。
- 当前基线：`node scripts/check-repo.mjs package-json root` RC=1，违规恰为 `R-1-CM-RT-2` ×8、`R-1-CM-RT-8` ×16、`R-1-CM-RT-16` ×95（119 条全部来自 8 个待迁移包与根 LICENSE）；`node scripts/check-repo.mjs spec` RC=0（本规格 `spec.json` / `requirements.md` 已在磁盘上，尚未提交）。

## 2. 需求可行性分析与差距

| 需求 | 现状资产 | 差距 | 说明 |
| --- | --- | --- | --- |
| 1.1 `private: true` + `license: MIT` | 8 包 `private: true`；license 混用 | Missing（license 字段） | 只需改 6 个 `Apache-2.0` 为 `MIT`；`private` 保持不动 |
| 1.2 `repository.url` + `directory` | `git@github.com:...`，无 directory | Missing | 需改 8 个包的 `repository` 对象 |
| 1.3 `homepage` + `keywords` | 均缺 | Missing | `homepage` 需满足 `/^https:\/\/\S+$/`；`keywords` 建议含 `dsh`、`dsh-plugin`、`deepseek-harness` 与功能词（参考调查报告） |
| 1.4 `publishConfig` | 均缺 | Missing | 固定值 `{ access: "public", registry: "https://registry.npmjs.org/" }` |
| 1.5 `dsh.manifestVersion` + `client.platform` | platform 已有，manifestVersion 缺 | Missing（部分） | 只补 `manifestVersion: 1`，保留既有 `dsh.bundle` / `dsh.client.inject` |
| 1.6 顶层 `engines.dsh` + 禁旧嵌套 | 只有 `dsh.engines.dsh` | Missing + Constraint | 需把 `>=0.2.2-rc.2 <0.3.0` 移到顶层 `engines.dsh` 并删除 `dsh.engines`；保留 `engines.node` |
| 1.7 `exports` 去 `./src/*` | 8 包均含 `./src/*` | Constraint | 删除该键后必须仍满足 `R-1-CM-RT-2` 的键集与 `./locale/*.json` 目标 |
| 1.8 `files` 保留既有条目、不含 `src`/`tests` | 已满足 | —（缺口在 2/3 的 `LICENSE` 与图标覆盖） | 现有条目已合规，见第 2/3 行需求 |
| 2.1 根 `LICENSE`（MIT + 版权行） | 不存在 | Missing | 文件名与内容由需求给定；`checkRoot` 已放行 |
| 2.2 8 个包根 `LICENSE` | 不存在 | Missing | 每包一份 MIT 文本；版权行 `Copyright (c) 2026 Chen Zhen` |
| 2.3 `files` 直接含 `LICENSE` | 均不含 | Missing | 8 包 `files` 各追加 `LICENSE` |
| 3.1–3.2 顶层 `icon` + 文件校验 | 无字段、无文件 | Missing | 图标路径必须包内相对、扩展名合法、≤256 KiB。`files` 允许集只允许直接条目 `icon.svg` 或父目录 `assets`，建议统一用 `./icon.svg` 并加 `icon.svg` 条目 |
| 3.3 图标被 `files` 覆盖 | — | Missing | 同上 |
| 3.4–3.6 `screenshots.json` 存在与条目有效性 | 均无 | Missing + Unknown | 需为 8 包各产出一份 1–8 条清单。条目可为包内相对路径（文件必须真实存在）或 GitHub https URL；当前仓内/远端都没有现成截图文件，来源与产出方式待设计拍板 |
| 3.7 素材原创/可再分发 | 无素材 | Unknown | 需确认图标/截图均由本仓原创或明确许可。用户既有约定：设计类产出走 Open Design MCP；图标与截图是否属于该通道需在设计阶段确认 |
| 4.1 `description` 英文公开句 | 4 包含 `Private, local-only`，2 包仅中文，其余英文 | Missing / 文案待定 | 需 8 条英文功能说明，句末带句号；不含私有/本地限定 |
| 4.2 `locale/{en,zh}.json` meta 准确 | 已有文案，部分与最新功能有漂移 | Missing / 文案待定 | 需 8 组中英 `meta.title` / `meta.description`，不含私有表述 |
| 4.3 三处功能对齐 | 现状不一致 | Missing + Constraint | 8 份 `locale-meta.spec.ts` 逐字断言旧文案（4 份常量、4 份内联 `toBe`），必须同步更新测试断言，否则 `pnpm test` 必红 |
| 5.1 单图详情页待办 | 无 | Missing | 需新增 `docs/todo/<日期>-<主题>.md`，说明标准档（图标 + `screenshots.json`）与完整档（`meta.detail` + `docs/DETAIL*.md` 单图详情页）的差异并留待后续 |
| 5.2 README 合并待办 | 无 | Missing | 需新增另一条 `docs/todo/` 登记，说明 README 本体待外部编写后合并收口 |
| 5.3 符合 `docs/todo` 格式 | — | Constraint | 两个新文件都要过 `R-1-CM-DOC-9`；状态取值（`待决策` / `已裁决`）与落点写法需设计确定，且落点路径必须真实存在或写「无（理由）」 |
| 6.1 `pnpm check:all` 9/9 | 当前 8/9（`check:repo` 失败，119 条旧包违规） | Missing | 迁移 8 包 + 根 LICENSE 后应转绿；`spec` 段已通过（兄弟规格的 `spec.json` 已生成） |
| 6.2 `check-repo package-json root` 零违规 | RC=1，119 条 | Missing | 与 1.x/5.x 同源，全部字段/资产补齐后归零 |
| 6.3 打包内容含 `lib`、`locale`、`cordis.patch.yml`、`README.md`、`LICENSE`、图标，不含 `src`/`tests`/`workspace:` 残留 | 无现成打包脚本 | Unknown | 需设计确认验证命令（例如 `pnpm -r build` 后逐包 `pnpm pack` / `npm pack --dry-run` 检查 tarball），并确认无 `workspace:` 残留；`lib` 为 `.gitignore` 产物，不影响提交 |
| 6.4 范围不越界 | 规则面/README/版本/`private` 保持 | Constraint | 不修改 `docs/standards/**`、`scripts/**`、README 本体、版本号、`dsh-plugin-shared`；不改 `docs/plans/**`（已冻结） |

### 复杂度信号

- 主要是 8 个包的重复性声明与文案修改（Git 可见改动多但每处都小）；没有新增运行时模块、接口或数据流。
- 视觉/展示资产（8 个图标、8 份 `screenshots.json` 及其截图文件）是唯一带有创作与来源不确定性的部分。
- 现有测试只读 `package.json` 的 `files`/`locale` 映射与 locale 文案；改文案需同步 8 份测试断言，否则 `test` 步骤必红。

## 3. 实施方式选项

### 方案 A：逐包就地修改既有清单、locale、测试并补静态资产（推荐）

- **改动位置**：8 个 `packages/**/package.json`、`packages/**/locale/{en,zh}.json`、8 份 `packages/**/tests/locale-meta.spec.ts`、新增根 `LICENSE` 与 8 个包根 `LICENSE`、8 组图标文件（建议 `icon.svg`）、8 份 `screenshots.json`（及可能的包内截图文件，建议放 `assets/`）、2 个 `docs/todo/*.md`。
- **兼容性**：保持既有 `dsh.bundle` / `dsh.client.inject` / `dsh.client.platform` / `engines.node` / `files` 既有条目不变，只做增量补充与删除 `./src/*`；`package.json` 其余字段、构建脚本与运行时代码不动；`private: true` 与版本 `0.16.0` 不变。
- **测试影响**：8 份 `locale-meta.spec.ts` 的精确文案断言需要随新文案更新（更新后仍验证 locale 与清单对齐）；其余测试只断言 `files` 含 `locale`、版本号等，预计不受影响。
- **复杂度与维护性**：不新增脚本或抽象，认知负担最小；代价是改动文件数量多（约 8 个清单 + 16 个 locale + 8 个测试 + 9 个 LICENSE + 8 个图标 + 8 个 screenshots.json + 2 个 todo，约 59 个文件），容易漏包，需要按 checklist 逐包核对。
- **取舍**：✅ 沿用既有模式、无新依赖、范围最清晰；❌ 改动面宽、重复劳动多。

### 方案 B：新增生成/修补脚本批量改 8 包

- **做法**：在 `scripts/` 新建一次性脚本读取 8 个 `package.json`、locale 与清单，统一写入字段与资产。
- **问题**：`scripts/**` 属规则面文件，本 spec 明确不改规则面（brief 与 requirements 的范围外）；该脚本也不属于运行时功能，只为一次性迁移引入工具与测试负担，违反最小实现原则。**不推荐**。
- **取舍**：✅ 一次性重复操作快；❌ 越界改 `scripts/**`、增加无长期价值的代码面、与规则面隔离约定冲突。

### 方案 C：清单/文案就地修改 + 临时一次性脚本生成资产与文案（不提交脚本）

- **做法**：同方案 A 的逐包修改；图标/截图与 locale 文案用 `/tmp` 下的一次性生成脚本或人工写入，脚本不进入仓库。
- **取舍**：✅ 批量生成 8 个图标/文案可减少手工重复，同时不增加仓库代码面；❌ 仍有一次性脚本的核对成本，资产与文案质量需逐包验收。可作为方案 A 的执行辅助，不构成独立的新组件。
- **审查要点**：生成物必须是原创/可再分发（如简单 SVG 图标、干净的界面示意或真实截图），且与 8 个包的实际功能对应。

## 4. 工作量与风险

- **工作量：M（3–7 天）**。改动机械但覆盖面大：8 包 × 约 10 个清单字段、8 组双语 locale 文案、8 份测试断言、9 个 LICENSE、8 个图标、8 份截图清单与 2 条 `docs/todo`，加逐包打包检查与全量门禁。
- **风险：中**。技术路径清晰、无运行时代码风险；风险集中在「截图/图标内容和来源需要设计决策」、「8 份测试精确断言与文案要对齐」以及「59 个左右文件的逐包核对不漏项」。

## 5. 面向设计阶段的建议

- **建议采用方案 A**（必要时用方案 C 的一次性生成辅助，不提交额外脚本）：逐包就地修改，保持最小实现与规则面隔离。
- **设计阶段需要明确的关键决策**：
  1. **图标**：统一 `icon: "./icon.svg"` + `files` 加 `icon.svg`（最直接、符合 `R-1-CM-RT-10` 允许集），还是放 `assets/` 下；8 个图标的具体设计内容与制作方式（是否按用户约定走 Open Design MCP）。
  2. **截图**：8 份 `screenshots.json` 的条目来源——包内相对路径（需真实文件存在，建议放 `assets/` 并让 `files` 含 `assets`，否则无法随包分发）或 GitHub 托管 https URL（需确定托管位置与文件）。截图内容是用真实界面截图还是原创示意图，需与用户约定/设计确认。
  3. **文案**：8 个包各自的 `description`、`locale/en.json`、`locale/zh.json` 的 `meta.title` / `meta.description` 最终文案（英文句末句号、中文对齐、去私有/本地限定），以及同步更新 8 份 `locale-meta.spec.ts` 的断言值。
  4. **`docs/todo` 两条登记**：文件名日期与主题、状态值（`待决策` 还是 `已裁决`）、落点与编号骨架（满足 `R-1-CM-DOC-9`）。
  5. **打包验证命令**：`pnpm -r build` 后逐包 `pnpm pack --dry-run` / `npm pack --dry-run` 的检查方式与 `workspace:` 残留断言；构建产物 `lib/` 被 `.gitignore` 忽略，不影响提交。
- **Research Needed（进入设计前/设计中发现）**：
  - 8 个图标与截图的实际内容来源与生产流程（Open Design MCP 或真实界面截图；是否允许使用占位/示意图）；
  - `screenshots.json` 采用包内文件还是 GitHub URL 的最终决策（影响 `files` 与是否新增 `assets` 条目）；
  - 逐包打包验证的具体 CLI 命令与期望输出（仓内目前无现成 pack 脚本）。


---

## 设计发现与综合（kiro-spec-design）

- **功能**：`20261216-plugin-publish-metadata`
- **调研范围**：扩展（既有 8 个插件包的元数据与静态资产补齐），采用轻量发现；前置差距分析见上文。
- **咨询技能与指引**：`kiro-spec-design`、`.kiro/settings/rules/design-discovery-light.md`、`.kiro/settings/rules/design-principles.md`、`.kiro/settings/rules/design-synthesis.md`、`.kiro/settings/rules/design-review-gate.md`、`.kiro/settings/templates/specs/design.md`。

### 关键发现

- 8 个插件包结构同构：`package.json` + `locale/{en,zh}.json` + `tests/locale-meta.spec.ts`；本 spec 只改清单字段、locale 文案、测试断言与静态文件，不新增运行时代码、模块或依赖。
- 8 份 `tests/locale-meta.spec.ts` 逐字固定了当前 locale 文案（4 份常量、4 份内联 `toBe`）；文案变更必须同步测试断言，否则 `pnpm test` 失败。
- 规则面门禁限定了可选文件名：`R-1-CM-RT-10` 的 `files` 允许集只含 `lib`、`cordis.patch.yml`、`README.md`、`locale`、`LICENSE`、`icon.svg`、`screenshots.json`、`assets`、`SKILL.md`；`R-1-CM-RT-16` 要求图标路径在包内、扩展名合法、≤256 KiB 且由 `files` 覆盖，`screenshots.json` 为 1–8 条包内相对路径或 GitHub https URL。
- `screenshots.json` 自身与包内截图文件只有列入 `files` 才会进入 npm 发布包；把图标固定为 `icon.svg`、截图固定到 `assets/screenshots/...` 并让 `files` 覆盖 `icon.svg`、`screenshots.json`、`assets`，可同时满足门禁与发布完整性。
- 打包核实：`pnpm -C packages/<pkg> pack --pack-destination <tmp>` 会重写 `workspace:*`（实测为 `0.16.0`），并把 `files` 中的条目打入 tarball；当前仓内没有现成 pack 校验脚本，设计阶段用临时目录与 `tar -tzf`/`tar -xzOf package/package.json` 验证即可，不新增脚本。
- `docs/todo/` 既有登记格式由 `R-1-CM-DOC-9` 强制：文件名 `<YYYY-MM-DD>-<主题>.md`、前四行状态头、状态四值、编号连续；两条待登记项沿用 `已裁决` + `承接` 类型与 `无（理由）` 落点。

### 架构模式评估

| 选项 | 描述 | 优势 | 风险 / 局限 | 备注 |
| --- | --- | --- | --- | --- |
| A 逐包就地修改 | 8 个包各自修改清单、locale、测试，新增静态资产与 todo | 不改运行时代码、无新依赖、沿用现有结构 | 文件多，需按表逐包核对 | 选定 |
| B 新增批量脚本 | 在 `scripts/` 写脚本批量改 8 包 | 一次性快 | 改动 `scripts/**` 属规则面，超出本 spec 边界；增加无长期价值代码 | 否决 |
| C 一次性生成辅助 | 仅用临时工具生成图标/截图/文案，不提交脚本 | 不增加仓库代码面 | 生成物需逐包验收 | 作为 A 的执行辅助，不构成独立组件 |

### 设计决策

1. **图标固定为包根 `icon.svg`**：8 包统一 `icon: "./icon.svg"` 与 `files` 追加 `icon.svg`；文件满足 `R-1-CM-RT-10` 允许集与 `R-1-CM-RT-16` 校验，避免新增未允许的根文件名。视觉内容为原创 SVG。
2. **截图采用包内相对路径**：`screenshots.json` 用 `{ "screenshots": ["assets/screenshots/overview.png"] }`，每包 1 条；截图文件放 `assets/screenshots/overview.png`，`files` 追加 `assets` 与 `screenshots.json`，保证发布包可携带。视觉素材为原创或明确许可再分发。
3. **文案统一**：`package.json.description` 与 `locale/en.json` 的 `meta.description` 逐字相同；`locale/zh.json` 的 `meta.description` 为对应中文；`meta.title` 沿用现值；同步更新 8 份 `tests/locale-meta.spec.ts` 的精确断言。
4. **许可证统一**：仓库根与 8 个包根各放一份 MIT 文本，版权行 `Copyright (c) 2026 Chen Zhen`；8 包 `files` 直接包含 `LICENSE`。
5. **两条 `docs/todo` 采用 `已裁决` + `承接`**：`docs/todo/20261217-插件单图详情页延后.md` 与 `docs/todo/20261217-README合并待收口.md`；`落点` 写 `无（理由）`，二级标题从 `## 1` 起连续编号。
6. **打包验证不新增脚本**：先 `pnpm -r build`，再用 `pnpm -C packages/<pkg> pack --pack-destination <临时目录>` 逐包生成 tgz，检查 `lib`、`locale`、`cordis.patch.yml`、`README.md`、`LICENSE`、`icon.svg`、`screenshots.json`、截图文件在列且无 `src/`、`tests/`；核对 tarball 内 `package.json` 无 `workspace:` 协议残留。设计期实测 `dsh-cost-panel` 的 tarball 已确认 `workspace:*` 被重写为 `0.16.0`。
7. **共享库不动**：`packages/dsh-plugin-shared` 保持 `private: true`、无 `LICENSE`、无发布字段。

### 风险与缓解

- 8 个包的字段、文案、测试与清单条目容易漏改 → 设计提供逐包文案/关键词/清单表，任务按包核对并跑全量门禁。
- 现有 locale 精确断言会使文案修改后测试失败 → 把 `tests/locale-meta.spec.ts` 断言更新列入同一任务/边界。
- 图标/截图内容来源与原创性 → 设计约束为原创 SVG/PNG，经项目设计渠道产出或用户提供素材，不引入第三方素材。
- `screenshots.json`/`LICENSE`/`icon.svg` 未进 `files` 会导致发布包缺件 → 设计明确 `files` 追加项，打包验证逐项核对。
- `docs/todo` 格式违规 → 按 `R-1-CM-DOC-9` 给出完整骨架，并跑 `node scripts/check-repo.mjs todo` 验证。

### 参考资料

- 规则面判据：`scripts/check-repo.mjs` 的 `R-1-CM-RT-2/8/10/11/16` 与 `docs/standards/1-common-工程基线.md`。
- 差距分析与调查：`docs/plans/20261216-open-source-package-audit/调查报告.md`。
- 登记格式：`docs/standards/1-common-注释与文档.md` 的 `R-1-CM-DOC-9`。
- 测试断言现状：`packages/*/tests/locale-meta.spec.ts`。
