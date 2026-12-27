# Brief: 20261217-readme-bilingual-refactor

## Problem

规则面 spec `20261216-readme-bilingual-rules` 已把「中文默认 + 英文镜像 + 目标骨架」写进条款并实装判据，但仓库里还没有任何 `README.en.md`，10 份中文 README（根 + 9 包）仍是旧形态：包 README 用旧四节 `安装/开发/功能/其他`，limits 链接散落在 `功能`/`安装`/`配置`/`其他` 里，多份还带 `/host 说明`、`新增命令`、`会话头徽章` 这类骨架外二级节；根 README 把安装推演、跨包配置页契约、源码路径与测试文件引用直接摊在正文里。结果是：非中文读者没有入口；规则条款已在但无法生效（存量兼容分支长期顶替目标骨架）；内部实现与契约细节和面向使用者的说明混在同一层，改一处实现就要改 README。

## Current State

- 根 `README.md` 136 行，含 `## 包清单`（L7–17，`R-2-CM-PKG-4` 唯一数据源）、`## 安装`（含 `DSH_HOME` 推演与卸载命令块）、`## 本地开发`、`## 跨包契约：配置页（整包配置槽）`（L113–132，成文契约 + 源码路径 + 测试文件引用）、`## 环境`。
- 9 份包 README 均以 `# <包名>` + `> 当前版本：**v0.16.0**` + 定位段开头，随后旧四节；共享库额外有 `## 消费方式`、`## 设计约束` 与导出使用方表（L49–114，`R-2-CM-SHARE-4` 唯一数据源）。
- 全仓无 `README.en.md`；`scripts/check-repo.mjs:4440–4518` 的成对判定与目标骨架判定已就位，因缺英文镜像而走旧四节兼容分支。
- `docs/projects/` 目前只有 `设计稿.md`，形态为定位 blockquote + 编号二级节，不承担判定职责。
- 8 个插件包 `package.json` 的 `files` 已由白名单允许 `README.en.md`，但均未写入；`dsh-plugin-shared` 无 `files` 字段。

## Desired Outcome

- 根 README 与 9 份包 README 全部成对：每份中文 `README.md` 配一份 `README.en.md`，顶部精确互链，标题深度序列与围栏代码块逐字一致，包级英文版本 blockquote 与中文一致。
- 9 份包 README（含共享库）命中各自目标骨架：插件包 `安装 → 功能 → 配置 → 已知限制 → 开发 → 其他`，共享库 `安装 → 功能 → 消费方式 → 设计约束 → 已知限制 → 开发 → 其他`；limits 链接收进 `## 已知限制` / `## Known limitations`；骨架外二级节不再存在。
- 内部实现与契约细节（`DSH_HOME` 推演、配置页整包配置槽契约、端点/工具参数表、源码路径）迁入 `docs/projects/` 的按主题文档，README 只保留使用者需要的事实与指向这些文档的链接。
- `R-2-CM-PKG-4` 包清单表与 `R-2-CM-SHARE-4` 导出使用方表形态不变，仍只从中文 README 解析。
- `pnpm check:all` 保持 9/9，且此时无任何 README 走存量单语兼容分支；8 个插件包 `files` 含 `README.en.md`。

## Approach

单 spec 串行推进，按「解析表承载者优先」排序：先重写根 README 与共享库 README（两张机器解析表所在文件）并验证解析不破，再逐个插件包成对（每包一次切片：中文重写 + 英文镜像 + limits 收进已知限制 + `files` 追加）。细节下沉与 README 重写同批进行，同一事实只留一处。理由见 Roadmap「阶段 11」：先动最贵的回归面，逐包成对让兼容分支在迁移期始终可用、失败范围止于单包。

## Scope

- **In**：根 README 重写；9 份包 README 重写为目标骨架；10 份 `README.en.md`（根 + 9 个包）；`docs/projects/` 主题文档；8 个插件包 `package.json` 的 `files` 追加 `README.en.md`；全套成对与目标骨架验收。
- **Out**：业务源码与包内实现；版本号与 `docs/limits/**` 收口；规则面条款与 `scripts/check-repo.mjs` 判据；`docs/plans/**`；设计稿与界面。

## Boundary Candidates

- 根 README 与其英文镜像（含包清单表的承载与周边说明重写）。
- 共享库 README 与其英文镜像（含导出使用方表的承载）。
- 8 个插件包 README 与英文镜像（逐包）。
- `docs/projects/` 主题文档（内部实现与契约细节的唯一落点）。
- 8 个插件包 `files` 的发布清单同步。

## Out of Boundary

- 修改 `R-1-CM-DOC-*` / `R-2-CM-PKG-4` / `R-2-CM-SHARE-4` 等条款与 `scripts/check-repo.mjs` 判据。
- 修改业务源码、包版本、`docs/limits/**`、`docs/plans/**`。
- 把机器解析表迁移到新落点或改写其行首形态。

## Upstream / Downstream

- **Upstream**：`20261216-readme-bilingual-rules`（目标骨架、成对判据与白名单已落地）；`docs/standards/1-common-注释与文档.md` 的 `R-1-CM-DOC-5` / `-10` / `-8` / `-2`；`docs/standards/2-common-插件包骨架.md` 的 `R-2-CM-PKG-4`；`docs/standards/2-common-跨包共享与复制.md` 的 `R-2-CM-SHARE-4`；`docs/standards/1-common-工程基线.md` 的 `R-2-CM-DEP-2` / `R-1-CM-RT-10`。
- **Downstream**：后续新增包可直接套用目标骨架与 `README.en.md` 范式；`docs/projects/` 主题文档成为配置页契约等事实的唯一出处。

## Existing Spec Touchpoints

- **Extends**：无（规则面 spec 已收口，本 spec 不改其条款与判据）。
- **Adjacent**：`20261214-config-page-design-alignment` / `20261215-config-page-form-revision` 中描述的配置页形态（其契约事实迁移到 `docs/projects/` 时须与其结论一致，不另立新口径）。

## Constraints

- 中文 `README.md` 是唯一机器解析源，英文镜像的表不参与判定但结构须与中文一致。
- `sh` 代码块首行只能是 `# 仓库根` 或 `# 包目录（packages/<dir>）`；跨文件引用一律 markdown 链接，不用裸路径。
- `dsh-open-design-mcp/tests/version.spec.ts` 单断中文 README 第 3 行为版本 blockquote，插入切换行会改变行位，须同批调整测试以匹配新行位，而非挪动版本行到非标准位置。
- 提交只装文档迁移，不夹带规则面或业务改动；不推远端。
