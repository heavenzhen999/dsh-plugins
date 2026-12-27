# 实现计划

- [x] 1. 基础：执行环境、仓库级许可证与待办登记
- [x] 1.1 准备 worktree 依赖
  - 在 worktree 根执行 `pnpm install --frozen-lockfile`，确认构建与测试所需依赖可运行
  - 不修改受版本控制的文件；`lib` 等构建产物不入库
  - 可观察完成：`pnpm install --frozen-lockfile` 退出码 0，`node_modules` 可用，`git status --porcelain` 无新增受控改动
  - _Boundary: Validation（既有脚本/命令）_
  - _Requirements: 6.1_

- [x] 1.2 (P) 创建仓库根 MIT LICENSE
  - 在仓库根新增 `LICENSE`，写入标准 MIT 文本与版权行 `Copyright (c) 2026 Chen Zhen`
  - 不改规则面、README 与包内文件
  - 可观察完成：根 `LICENSE` 存在且内容符合设计契约；`node scripts/check-repo.mjs root` 退出码 0、无 `R-1-CM-RT-11/16` 违规
  - _Boundary: License Files_
  - _Requirements: 2.1_

- [x] 1.3 (P) 登记单图详情页延后与 README 合并两条待办
  - 按设计 Todo 契约新增 `docs/todo/20261217-插件单图详情页延后.md` 与 `docs/todo/20261217-README合并待收口.md`
  - 两条均为 `已裁决` + `承接`：首四行状态头、落点 `无（理由）`、二级标题从 `## 1` 连续编号；写明标准档/完整档差异（`meta.detail` + `docs/DETAIL.md` / `docs/DETAIL.zh.md` 单图详情页）与 README 合并收口条件
  - 可观察完成：两个文件存在且 `node scripts/check-repo.mjs todo` 退出码 0、无 `R-1-CM-DOC-9` 违规
  - _Boundary: Todo Registry_
  - _Requirements: 5.1, 5.2, 5.3_

- [x] 2. 8 个插件包发布面迁移
- [x] 2.1 (P) 落地 8 个包的 MIT LICENSE 文件
  - 为 8 个非共享包根各新增 `LICENSE`，文本与根 `LICENSE` 一致（MIT + `Copyright (c) 2026 Chen Zhen`）
  - 不改 `package.json`（`files` 条目由 2.4 承接）、不改 README/规则面
  - 可观察完成：8 个 `packages/<pkg>/LICENSE` 存在且含 MIT 正文与指定版权行
  - _Boundary: License Files_
  - _Requirements: 2.2_

- [x] 2.2 (P) 产出 8 个包的原创图标
  - 为 8 个包各新增 `icon.svg`（单文件 SVG、≤256 KiB、无外部 URL 引用、原创或明确许可再分发），语义对应各插件功能；视觉稿按项目设计流程（Open Design MCP）产出或使用用户提供素材，并记录来源/许可
  - 图标字段与 `files` 覆盖由 2.4 承接，本任务只产出文件并人工核对视觉语义与原创性
  - 可观察完成：8 个 `packages/<pkg>/icon.svg` 存在、单文件 SVG、大小 ≤256 KiB，且每包图标内容与该包功能对应；无第三方素材
  - _Boundary: Display Assets_
  - _Requirements: 3.2, 3.6_

- [x] 2.3 落地 8 个包的截图清单与截图文件
  - 为 8 个包各新增 `screenshots.json`（`{ "screenshots": ["assets/screenshots/overview.png"] }`）与 `assets/screenshots/overview.png`；截图为原创或明确许可再分发的 PNG，展示该插件主功能，按项目设计流程产出或用户提供并记录来源
  - `files` 的 `screenshots.json` 与 `assets` 覆盖由 2.4 承接；使用包内相对路径，不写 GitHub URL；本任务与 2.2 同属 Display Assets，按顺序执行
  - 可观察完成：8 个 `screenshots.json` 解析成功、各含 1 条指向包内存在文件的相对路径；8 个 `overview.png` 存在且为原创/可再分发素材
  - _Boundary: Display Assets_
  - _Requirements: 3.4, 3.5, 3.6_

- [x] 2.4 迁移 8 个非共享包的发布清单字段与文件清单
  - 依赖 2.1、2.2、2.3 的包内文件已就位；按设计公共字段表改写 8 个 `package.json`：保持 `private: true`；设置 `license: "MIT"`、规范 `repository.url` 与 `repository.directory`、`homepage`、逐包 `keywords`、`publishConfig`、`dsh.manifestVersion: 1`、顶层 `icon: "./icon.svg"`、按逐包文案表设置 `description`；把 `engines.dsh` 移到顶层并删除旧 `dsh.engines`；删除 `exports` 的 `./src/*`；`files` 最终包含 `LICENSE`、`icon.svg`、`screenshots.json`、`assets`（`dsh-session-notification` 已有 `assets`，只补前三个，不重复）
  - 保留 `name`、`version`、`type`、`main`、`types`、`scripts`、依赖字段、`dsh.bundle`、`dsh.client`、`engines.node`；不改 `dsh-plugin-shared`、README、规则面
  - 可观察完成：8 个包的字段与键集逐条符合设计公共字段表（`private` 未变、`./src/*` 已删、顶层 `engines.dsh` 存在、旧 `dsh.engines` 不存在、`description` 与逐包文案表一致）；每包 `files` 均含 `LICENSE`、`icon.svg`、`screenshots.json`、`assets` 四项（`dsh-session-notification` 的 `assets` 保留既有条目、不新增重复项），原 `lib`、`locale`、`cordis.patch.yml`、`README.md`（及 `dsh-figma-mcp` 的 `SKILL.md`）全部保留且无 `src`/`tests`；所有被引用的包内文件都已存在
  - _Depends: 2.1, 2.2, 2.3_
  - _Boundary: Manifest Metadata_
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 2.3, 3.1, 3.3, 4.1_

- [x] 2.5 更新 8 包 locale 文案、精确测试断言并核对三处对齐
  - 确认 2.4 已完成（`package.json.description` 已按文案表写入）；按逐包文案表把英文句写入 `locale/en.json` 的 `meta.description`，中文句写入 `locale/zh.json` 的 `meta.description`；`meta.title` 保持现值，文案不含 `Private`、`local-only`；不改 `package.json`
  - 同步更新 8 份 `tests/locale-meta.spec.ts` 的精确期望为新文案（更新 `EXPECTED_ZH_META` / `EXPECTED_EN_META` 或内联 `toBe`），并断言 `package.json.description` 与 `locale/en.json` 的 `meta.description` 逐字相等；保留非空、`exports['./locale/*.json']` 与 `files` 含 `locale` 断言
  - 可观察完成：8 包 `package.json.description`、`locale/en.json`、`locale/zh.json` 三处与设计文案表逐字对应，8 份测试的精确断言已更新且无旧文案残留
  - _Depends: 2.4_
  - _Boundary: Package Copy & Locale_
  - _Requirements: 4.2, 4.3_

- [x] 3. 集成：门禁联调与打包检查
- [x] 3.1 定向门禁、文案对齐与改动范围核对
  - 运行 `node scripts/check-repo.mjs package-json root` 与 `node scripts/check-repo.mjs todo`，确认 `R-1-CM-RT-2/8/10/11/16` 与 `R-1-CM-DOC-9` 零违规且退出码 0
  - 核对 8 包 `description`、`locale/en.json`、`locale/zh.json` 与文案表一致、`tests/locale-meta.spec.ts` 断言已同步；取本 spec 开工前的分支基点提交，用 `git diff --name-only <基点>`（包含已提交与未提交改动）并叠加未跟踪文件清单核对改动只在 design 允许范围，无规则面、README、`dsh-plugin-shared`、版本/分支/发布动作（不要只用裸 `git diff --name-only`，它只显示未暂存改动）
  - 可观察完成：两条 `check-repo` 命令退出码 0、无违规输出；范围核对无越界项；文案三处一致
  - _Boundary: Validation（既有脚本/命令）_
  - _Requirements: 6.2, 6.4_

- [x] 3.2 逐包构建与打包内容核对
  - 在 worktree 根运行 `pnpm -r build`；逐包执行 `pnpm -C packages/<pkg> pack --pack-destination /tmp/dsh-publish-pack` 生成 tgz
  - 用 `tar -tzf` 核对每份 tarball 包含 `lib/`、`locale/`、`cordis.patch.yml`、`README.md`、`LICENSE`、`icon.svg`、`screenshots.json`、`assets/screenshots/overview.png`，不含 `src/`、`tests/`；用 `tar -xzOf ... package/package.json` 确认无 `workspace:` 残留（应为 `0.16.0`）；检查后清理临时目录
  - 可观察完成：8 包 pack 全部成功；每份 tarball 的包含/排除清单符合上述要求；临时目录产物不进入仓库
  - _Boundary: Validation（既有脚本/命令）_
  - _Requirements: 6.3_

- [x] 4. 收尾：特性级校验
- [x] 4.1 全量套件与覆盖矩阵
  - 跑一次全量测试套件，输出落盘为验证证据：首行给出 `RC` 与失败清单，末行为退出码（本仓用 `pnpm check:all` 覆盖全量套件与九步门禁，输出落同一证据）
  - 逐条给出需求 ID 的实现位与测试位，列出未满足项
  - 跨任务一致性核对：同一契约在实现、测试、文档三处的表述无矛盾
  - 设计端到端对齐核对：design.md 的组件与契约在代码中均有落点
  - 可观察完成：`task-back/validate-full.md` 存在，结论为 `GO` / `NO-GO` / `MANUAL_VERIFY_REQUIRED` 之一，并点名全部未满足需求 ID
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 2.1, 2.2, 2.3, 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 4.1, 4.2, 4.3, 5.1, 5.2, 5.3, 6.1, 6.2, 6.3, 6.4_

- [x] 4.2 完成断言
  - 用例：`FEATURE_GO`（本 feature 可交付）
  - 新鲜证据：证据产生之后代码无改动；有改动则重跑后再判
  - 要件逐项核对并各附一线证据：全量套件结果、运行时冒烟、需求覆盖、跨任务集成、设计对齐
  - 可观察完成：断言结论落盘，`MANUAL_VERIFY_REQUIRED` 时写明缺哪个要件，不得以「测试通过」代替其余要件

- [x] 4.3 证据落盘与复核
  - 证据文件首行给出 `RC` 与失败清单，末行为退出码；逐段与逐条款计数按需附上
  - 确认 V1、V2 与逐任务评审读的是同一份证据，没有各跑一次
  - 可观察完成：证据文件路径写回 `spec.json` 或 `tasks.md` 末尾，且能按该路径复跑得到相同退出码
