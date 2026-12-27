RC: 0 失败清单: 无
# 特性级验证：全量套件与覆盖矩阵（任务 6.1）

- 日期：2026-12-18（Asia/Shanghai）
- 特性：`20261217-readme-bilingual-refactor`
- 全量套件：`pnpm check:all` → 9/9 通过，门禁步骤数 9，失败清单无，退出码 0；原始输出 `task-back/check-all.log`（124177 字节，步骤段 9 个）
- 集成证据：`task-back/integration-tables.md`、`task-back/integration-content.md`、`task-back/negative-not-applicable.md`
- 逐任务证据：`task-back/impl-1.md`、`impl-2.1.md`、`impl-2.2.md`、`impl-3.md`、`impl-4.1.md`–`impl-4.8.md`、`impl-5.1.md`、`impl-5.2.md` 及对应 `review-*.md`
- 结论：**GO**（全量套件 9/9、38 条需求均有实现位与验证位、跨任务一致、设计对齐、无未满足项）
- 未满足需求 ID：无

## 1 全量套件结果

| 步骤 | 结果 |
| --- | --- |
| lint | ok |
| fmt:check | ok |
| check:repo | ok |
| check:standards | ok |
| check:gate | ok |
| check:git | ok |
| typecheck | ok |
| test | ok |
| build | ok |

末尾汇总：`check:all 通过（9 项）`。任务 1/5.1/5.2 未运行 `pnpm check:all`；6.1 的该次执行与 `task-back/check-all.log` 为唯一任务级全量套件证据。规格与证据写入后未改动任何产品源码、构建配置或包行为。

## 2 需求覆盖矩阵（38 条）

| 需求 ID | 实现位 | 验证 / 证据位 |
| --- | --- | --- |
| 1.1 | 根 `README.md`、`README.en.md` | `check-repo docs` 成对检查；`task-back/impl-2.2.md`、`review-2.2.md` |
| 1.2 | 两份根 README 顶部切换行（`impl-2.2`） | `R-1-CM-DOC-10`；`review-2.2.md`、`impl-2.2.md` |
| 1.3 | 根中英 README 标题序列与围栏代码块（`impl-2.2`） | `R-1-CM-DOC-10`；`review-2.2.md` |
| 1.4 | 根 README 自定义二级标题与骨架隔离（`impl-2.1`/`2.2`） | `check-repo docs`；`review-2.1.md`、`review-2.2.md` |
| 1.5 | 根 README 安装/开发/环境说明、两个 `sh` 首行 `# 仓库根` | `check-repo docs`/`coordinates`；`impl-2.1.md`、`impl-2.2.md` |
| 2.1 | 8 个插件包中英文 README（`impl-4.1`–`4.8`） | `check-repo docs` 成对检查；`impl-4.1.md`–`impl-4.8.md` 及对应 `review-*.md` |
| 2.2 | 8 个插件包中文 README 目标骨架（`impl-4.1`–`4.8`） | `check-repo docs package-json`（`R-1-CM-DOC-5`）；各 `review-4.x.md` |
| 2.3 | 8 个插件包英文 README 目标骨架映射 | 同上；`impl-4.1.md`–`impl-4.8.md` |
| 2.4 | 包 README 头部 H1 + 定位段（首个 H2 前） | `check-repo docs`；`review-4.1.md`–`review-4.8.md` |
| 2.5 | 8 包中英 README 的 limits 相对链接 | `check-repo docs`；`impl-4.1.md`–`impl-4.8.md` |
| 2.6 | 8 包版本 blockquote 与 `package.json.version` | `check-repo docs`/`deps` 与 `version.spec.ts`；`review-4.4.md`、`impl-4.4.md` |
| 3.1 | 共享库 `README.md`、`README.en.md` | `check-repo docs shared`；`impl-3.md`、`review-3.md` |
| 3.2 | 共享库中文目标骨架与 `## 消费方式` | `check-repo docs shared`；`review-3.md` |
| 3.3 | 共享库英文目标骨架映射 | `check-repo docs shared`；`impl-3.md` |
| 3.4 | 共享库中英 README 头部 H1 + 定位段 | `check-repo docs shared`；`review-3.md` |
| 3.5 | 共享库 `已知限制`/`Known limitations` limits 链接 | `check-repo docs shared`；`impl-3.md` |
| 3.6 | 共享库版本 blockquote 与 `package.json.version` | `check-repo docs shared`/`deps`；`review-3.md` |
| 3.7 | 共享库中文导出使用方表（`| 导出 |`） | `check-repo shared`、`task-back/integration-tables.md`；`impl-5.1.md` |
| 4.1 | 根下沉文档 `安装与隔离环境.md`、`配置页整包配置槽契约.md` 与 8 包 `内部契约-*.md`、`内部契约-plugin-shared.md` | `check-repo docs`；`task-back/integration-content.md`；`impl-2.1.md`、`impl-3.md`、`impl-4.1.md`–`4.8.md`、`impl-5.2.md` |
| 4.2 | README 保留用户可见功能/安装/配置/限制/开发说明与主题链接 | `integration-content.md`；`review-5.2.md` |
| 4.3 | 下沉细节唯一真源（README 不重复正文） | `integration-content.md`；`review-5.2.md` |
| 4.4 | 11 篇主题文档一篇一主题、定位 blockquote 与非条款载体声明 | `integration-content.md`；`review-5.2.md` |
| 4.5 | 下沉文档被对应 README 相对链接可达、无死链 | `check-repo docs`；`integration-content.md`、`review-5.2.md` |
| 4.6 | `配置页整包配置槽契约.md` 与既有批准规格/源码一致 | `task-back/debug-5.2.md`、`integration-content.md`、`review-5.2.md` |
| 5.1 | 根中文 README 包清单表（9 行）保持解析源 | `check-repo packages`、`integration-tables.md`；`impl-5.1.md` |
| 5.2 | 根英文包清单表非解析源 | `integration-tables.md`（临时注入前后判定一致并还原）；`review-5.1.md` |
| 5.3 | 共享库中文导出使用方表保持解析源 | `check-repo shared`、`integration-tables.md`；`impl-5.1.md` |
| 5.4 | 共享库英文导出使用方表非解析源 | `integration-tables.md`；`review-5.1.md` |
| 6.1 | 8 个插件包 `package.json` `files` 追加 `README.en.md` | `check-repo package-json`；`impl-4.1.md`–`impl-4.8.md`、`integration-content.md` |
| 6.2 | 共享库 `package.json` 未加 `files` 字段 | `integration-content.md`；`impl-3.md`、`review-3.md` |
| 6.3 | 8 个插件包 `package.json` 其它字段未变 | `integration-content.md`；`review-5.2.md` |
| 6.4 | 改动边界仅 README、`docs/projects`、8 包 `files` 与版式测试适配 | `integration-content.md` 基线/`HEAD` 范围核对；`review-5.2.md` |
| 6.5 | `packages/dsh-open-design-mcp/tests/version.spec.ts` 行位适配 | `pnpm -C packages/dsh-open-design-mcp test`（25 文件 / 295 用例通过）；`impl-4.4.md`、`review-4.4.md` |
| 7.1 | 根与 9 包共 10 对中英文 README | `check-repo docs`；`integration-content.md`、`review-5.2.md` |
| 7.2 | 8 插件包与共享库目标骨架、limits 链接、退出旧单语兼容分支 | `check-repo docs package-json`、`check-repo packages shared`；`review-5.2.md` |
| 7.3 | `check-repo` 指定段零条目；`pnpm check:all` 9/9、步骤数 9 | `task-back/check-all.log`、`validate-full.md`；任务 1 基线、`impl-6.1.md` |
| 7.4 | 死链、裸路径、`sh` 首行与计划期坐标由既有门禁验收 | `check-repo docs coordinates`；`impl-5.2.md`、`review-5.2.md` |
| 7.5 | README/limits/package.json 版本一致 | `check-repo deps`；`impl-4.4.md`、`review-4.4.md` |

## 3 跨任务一致性核对

- 根与 9 包 README 的切换行、头部顺序、骨架节名、版本 blockquote、limits 链接形态与 2.2/3/4.1–4.8 的实现及 5.2 的内容核对一致。
- 11 篇 `docs/projects/` 主题文档均含定位 blockquote 与非条款载体声明，内容映射与 README 链接经 5.2 逐项核对；配置页整包配置槽契约 §4 已按 figma/open-design/ui-plus 均有卡内 `enabled`、其余包无顶层 `enabled`、行开关键为 `disabled` 的仓内事实校正（`debug-5.2.md`、`integration-content.md`）。
- 机器解析表唯一真源：中文包清单表与共享库导出使用方表未变；英文表临时改动不改变 `R-2-CM-PKG-4`/`R-2-CM-SHARE-4` 判定（5.1）。
- 发布清单：8 个插件包 `package.json` 仅 `files` 追加 `README.en.md`，共享库未加 `files`；版本与 limits 未改（5.2 范围核对）。
- 版式测试 `version.spec.ts` 的版本断言目标与中文 README 头部区段一致，原有「`>` 开头且含 `v0.16.0`」校验目的保留，limits 第 3 行断言未变（4.4）。

## 4 设计端到端对齐核对

- document / README layer：根、共享库、8 个插件包的目标骨架、头部顺序、双语成对与版本 blockquote 均落到 README 文件并通过 `docs`/`shared`/`package-json`/`deps` 门禁。
- topic docs extraction：11 篇 `docs/projects/` 主题文档承载根/共享库/各包下沉细节，内容映射与「README 不重复、用户可见信息保留」由 5.2 核对，无未满足项。
- machine parse table preservation：中文源表保持解析，英文表为非解析源（5.1 证据）。
- package manifest sync：8 个插件包 `files` 追加项与共享库无 `files` 均落盘并通过白名单门禁。
- verification & evidence：任务 1 基线、逐任务 `impl-*/review-*`、5.1/5.2 集成证据、6.1 全量日志齐全。

## 5 未满足项

无。

0
