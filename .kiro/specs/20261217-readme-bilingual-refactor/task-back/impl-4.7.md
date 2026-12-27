STATUS: READY_FOR_REVIEW
TASK: 4.7
RC: 0
EVIDENCE: task-back/impl-4.7.md

## 变更摘要

- `packages/dsh-session-notification/README.md`：重写为插件包目标骨架。头部顺序 L1 一级标题 → L3 切换行 `简体中文 | [English](README.en.md)` → L5 版本 blockquote `> 当前版本：**v0.16.0**` → L7 非空定位段 → L9 首个二级标题；二级节依序 `安装 / 功能 / 配置 / 已知限制 / 开发 / 其他`（必备节齐备、无骨架外二级标题）；保留面向使用者的三类事件与开关、子代理静默、内置语音、试听与行内上传、音量、首次用户手势解锁等功能说明，安装/回滚命令、配置字段表与 YAML 片段（命名空间按 `cordis.patch.yml` 条目 id 与 `src/client/i18n/index.ts` 的 `NS` 校正为 `heavenzhen999-dsh-session-notification`）、开发命令；`## 已知限制` 放入可达的 `../../docs/limits/session-notification.md` 链接；链接主题文档 `docs/projects/内部契约-session-notification.md`；删除事件/发声机制内部表、`/host` 语音端点表、配置内部契约与历史迁移细节、源码与测试路径及测试覆盖清单；升级注意保留面向使用者的“无需手工迁移”说明并指向主题文档。
- `packages/dsh-session-notification/README.en.md`（新建）：顶部切换行精确 `[简体中文](README.md) | English`，版本 blockquote `> Current version: **v0.16.0**` 位于首个二级标题之前；二级节 `Installation / Features / Configuration / Known limitations / Development / Other` 与中文一一对应；标题层级序列（H1 + 6 个 H2）一致，4 个围栏代码块（3 个 `sh` + 1 个 `yaml`）info 与正文逐字一致；`Known limitations` 节内含 `../../docs/limits/session-notification.md` 链接；正文无中文残留（代码块与既有中文路径除外）。
- `docs/projects/内部契约-session-notification.md`（新建）：按 `docs/projects/设计稿.md` 体例，L3 定位 blockquote、L4 `本文**不是条款载体**` 声明；§1 事件/发声机制内部表（事件表、机制判据与常量表、播放链/语音缓存/自定义音频 IndexedDB 细节）；§2 `/host` 语音端点表与路由注册、响应头、判定顺序；§3 配置内部契约（schema、单表、命名空间、配置页注册、字段规格与设置卡、读值归一、历史版本迁移记录）；§4 客户端装配、国际化与槽位座位；§5 源码与测试目录/用例布局。
- `packages/dsh-session-notification/package.json`：仅 `files` 在 `README.md` 后追加 `README.en.md`，原有 `lib` / `assets` / `locale` / `cordis.patch.yml` / `README.md` 保留；版本 `0.16.0` 与其他字段未改。
- 未修改源码、版本、locale、`docs/limits/**`、`docs/plans/**`、规则条款、`scripts/**`、其他包或 `tasks.md`；未新增测试；未运行 `pnpm check:all`；未 `git add` / `git commit`。
- 改动文件：`packages/dsh-session-notification/README.md`（修改）、`packages/dsh-session-notification/README.en.md`（新建）、`packages/dsh-session-notification/package.json`（仅 `files` 追加）、`docs/projects/内部契约-session-notification.md`（新建）、`task-back/impl-4.7.md`（新建，命令日志 `task-back/impl-4.7.log`）。

## 证据明细

| 命令 | 退出码 | 失败条数 | 结果摘要 |
| --- | --- | --- | --- |
| `pnpm exec oxfmt packages/dsh-session-notification/README.md packages/dsh-session-notification/README.en.md` | 0 | 0 | 2 个 README 格式化完成；主题文档另在同一轮 oxfmt 3 文件调用中格式化，RC=0 |
| `pnpm fmt:check` | 0 | 0 | `All matched files use the correct format.`（766 个文件） |
| `node scripts/check-repo.mjs docs package-json` | 0 | 0 | `check:repo通过（扫描 2 段 / 9 包（插件包 8 + 源码直出共享库 1））`；本包成对、目标骨架、文档引用与 `files` 白名单零条目 |
| `node scripts/check-repo.mjs coordinates` | 0 | 0 | `check:repo通过`；零条目 |
| `python3 /tmp/audit47.py`（结构自检脚本） | 0 | 0 | 51 项检查全部通过：头部顺序、精确切换行、版本 blockquote 在首个 H2 前且与 `package.json.version` 一致、中英标题层级序列与 4 个围栏逐字一致、H2 骨架与顺序、limits 链接节内可达、全部相对链接可达、主题文档定位 blockquote 与非条款载体声明、README 内部细节残留扫描零命中、占位标记零命中、`files` 精确；自检脚本初版把围栏数误计为 3（实为 4）产生 1 条自证失败，修正脚本后重跑为 51/51 |
| `git status --porcelain` / `git diff -- packages/dsh-session-notification/package.json` | 0 | 0 | 仅 `README.md`、`package.json` 修改与 `README.en.md`、`docs/projects/内部契约-session-notification.md` 新建（及任务证据文件）；`package.json` diff 仅 `files` 追加 `"README.en.md"` 一行 |

- 可观察完成核对：
  - `node scripts/check-repo.mjs docs package-json` 退出码 `0` 且零条目。
  - 本包成对与目标骨架通过 `R-1-CM-DOC-10` / `R-1-CM-DOC-5`（`README.md` L1 / L3 / L5 / L7 / L9；`README.en.md` 同构）。
  - `docs/projects/内部契约-session-notification.md` 存在并被中英文 README 相对链接；主题文档 L3 定位 blockquote、L4 非条款载体声明。
  - `packages/dsh-session-notification/package.json` 的 `files` 含 `README.en.md`，版本 `0.16.0` 未改。
  - 未修改源码、版本与 `docs/limits/**`。
  - 版本 blockquote 位于首个二级标题之前（L5 < L9）。
  - `task-back/impl-4.7.md` 已生成。
- 命令输出落盘 `task-back/impl-4.7.log`，正文不内联。
