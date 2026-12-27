---
STATUS: DONE
TASK: 4.7
RC: 0
EVIDENCE: task-back/review-4.7.md
---

## 评审摘要

- VERDICT: APPROVED（无 Critical / Important 发现；2 条 Suggestion 非阻塞）
- 机械检查：复跑 `pnpm fmt:check` RC=0（766 文件格式正确）；`node scripts/check-repo.mjs docs package-json coordinates` RC=0、`check:repo通过（扫描 3 段 / 9 包）` 零条目；`pnpm -C packages/dsh-session-notification exec vitest run --maxWorkers=1` RC=0（19 文件 / 275 测试全过）；改动文件 `TBD/TODO/FIXME/HACK/XXX` 与密钥模式 0 命中；RED 阶段 N/A（纯文档迁移与清单追加，无行为改动）。
- 改动范围：基线 `21bbc7fc` 下追踪改动仅 `packages/dsh-session-notification/README.md`、`packages/dsh-session-notification/package.json`；未跟踪仅 `packages/dsh-session-notification/README.en.md`、`docs/projects/内部契约-session-notification.md`、`task-back/impl-4.7.md`；未改源码、版本、limits、locale、规则条款、`scripts/**`、其他包或 `tasks.md`，三段 Boundary 全部落在范围内。
- 头部与成对：中英文均 L1 一级标题 → L3 精确切换行（`简体中文 | [English](README.en.md)` / `[简体中文](README.md) | English`）→ L5 版本 blockquote（`> 当前版本：**v0.16.0**` / `> Current version: **v0.16.0**`，均在首个二级标题 L9 之前）→ L7 非空定位段 → L9 首个二级标题；版本号与 `package.json.version`（0.16.0）一致；剔除围栏内 `#` 注释后中英标题层级序列一致（H1 + 6 个 H2）；4 个围栏代码块（3 个 `sh` + 1 个 `yaml`）语言标记与正文逐字一致。
- 骨架与 limits：中文二级节依序 `安装 / 功能 / 配置 / 已知限制 / 开发 / 其他`，英文 `Installation / Features / Configuration / Known limitations / Development / Other`，无骨架外二级标题；`已知限制` L69 与 `Known limitations` L69 均含可达的 `../../docs/limits/session-notification.md` 相对链接。
- 下沉与唯一真源：新建 `docs/projects/内部契约-session-notification.md`（107 行）L3 定位 blockquote、L4 `本文**不是条款载体**` 声明，与 `docs/projects/设计稿.md` 体例一致；§1 事件与发声机制（事件表、机制判据/常量表、播放链、语音缓存、自定义音频 IndexedDB）→ §2 `/host` 语音端点表与判定顺序/响应头 → §3 配置内部契约与历史迁移 → §4 客户端装配与国际化 → §5 源码与测试布局；文内 4 条相对链接均可达；README 中英正文 grep `src/`、`tests/`、`/host`、`voice?kind`、`IndexedDB`、`sound.ts`、`engine.ts`、`statusFrame`、`pendingInteraction`、`sessionStatus` 零命中，仅保留指向主题文档的入口链接。
- 命名空间事实核对：README 与 YAML 片段使用的 `heavenzhen999-dsh-session-notification` 有仓内依据——`cordis.patch.yml` 插入行 `id`、`src/client/i18n/index.ts:11` 的 `NS`、`docs/limits/session-notification.md:24-25` 均一致；基线 README 的 `dsh-session-notification` 为笔误，本次为纠错不改变配置语义。
- 清单与保留内容：`package.json` 仅在 `files` 的 `README.md` 后追加 `"README.en.md"`，原有 `lib` / `assets` / `locale` / `cordis.patch.yml` / `README.md` 保留，其余字段与版本未改；面向使用者的三类事件与开关、子代理静默、内置语音、试听与上传、音量/草稿/保存、首次手势解锁、安装/回滚命令、配置字段表与 YAML 示例、开发命令均保留；英文设置卡译名 `Sound alerts` 与 `src/client/i18n/index.ts` 的 `KEY.title` 英文值 `Sound Alerts` 一致。
- FINDINGS：
  1. Suggestion（非阻塞）：基线 README「语音播报」中的音色事实 `zh → Cherry`、`en → Ethan` 在重写后未出现在新 README 或主题文档（仅存于历史计划文档）；属非验收列举项，建议在主题文档 §1 内置语音处补一句以落实设计「不静默删除原 README 的事实」不变量。
  2. Suggestion（非阻塞）：基线升级注意 v0.5.1 → v0.5.2 的排障句「若在 alpha.2 上遇到 Failed to load plugins / 1 entry did not activate … 升级本包即可消除」在主题文档 §3 历史记录中未保留（该版本口径已被 v0.7.0 取代）；可酌情补记或确认不再需要。
- FYI：
  1. 基线「配置页契约」中「卡头元信息（展示名 + 版本号）与底部保存行由宿主配置页承担，包内不自渲染」未逐字迁入本包主题文档，但已由跨包主题文档 `docs/projects/配置页整包配置槽契约.md:16` 统一承载，本包 §3 也保留「保存唯一入口是宿主配置页底部操作行」，不构成包内唯一事实丢失。
  2. 英文 README 的代码块保留中文注释，系成对约束要求围栏代码块逐字一致所致，非翻译遗漏。

## 证据明细

| 检查项 | 命令 / 方法 | 结果 |
| --- | --- | --- |
| 格式门禁 | `pnpm fmt:check`（worktree 内） | RC=0，`All matched files use the correct format.`（766 文件，日志 `/tmp/r47_fmt.log`） |
| 文档与清单门禁 | `node scripts/check-repo.mjs docs package-json` | RC=0，`check:repo通过（扫描 3 段 / 9 包（插件包 8 + 源码直出共享库 1））`，零条目 |
| 坐标门禁 | `node scripts/check-repo.mjs coordinates` | RC=0，零条目（日志 `/tmp/r47_repo.log`） |
| 包测试 | `pnpm -C packages/dsh-session-notification exec vitest run --maxWorkers=1` | RC=0，19 Test Files / 275 Tests 通过（日志 `/tmp/r47_test.log`） |
| 占位标记 | `grep -nE 'TBD\|TODO\|FIXME\|HACK\|XXX'` 覆盖中英 README、`package.json`、主题文档 | 零匹配（CLEAN） |
| 密钥模式 | `grep -nEi 'api[_-]?key\|token\|secret\|password\|sk-[A-Za-z0-9]'` 覆盖同上文件 | 零匹配（CLEAN） |
| 改动范围 | `git status --porcelain`、`git diff --stat 21bbc7fc` | 追踪改动仅 `README.md`（+44/-97）与 `package.json`（+2/-1）；未跟踪为 `README.en.md`、`docs/projects/内部契约-session-notification.md`、`task-back/impl-4.7.md` |
| `files` 差异 | `git diff -- packages/dsh-session-notification/package.json` | 仅 `files` 在 `README.md` 后追加 `"README.en.md"`；其余字段、版本 `0.16.0` 未改 |
| 头部/骨架/围栏 | Python 解析两份 README（剔除围栏后取标题，围栏正则取 info+正文） | 头部 L1/L3/L5/L7/L9 顺序与精确文本正确；H2 序列中文 `安装, 功能, 配置, 已知限制, 开发, 其他`、英文 `Installation, Features, Configuration, Known limitations, Development, Other`；标题层级序列等长；4 个围栏 info 与正文逐字相等；版本 `v0.16.0` 与中英文一致 |
| 链接可达 | Python 解析三份文件全部相对链接并 `Path.exists()` | README 中英各 8 条、主题文档 4 条全部 OK（含 `README.md`/`README.en.md` 互链、`../../docs/projects/内部契约-session-notification.md`、`../../docs/limits/session-notification.md`、`../../docs/门禁规范.md`、`../规范维护.md`、`../standards/README.md`、`./配置页整包配置槽契约.md`） |
| 内部细节残留 | grep 关键词：`src/`、`tests/`、`/host`、`voice?kind`、`IndexedDB`、`MAX_`、`SETTLE`、`statusFrame`、`AudioContext`、`DynamicsCompressor`、`shouldPlay`、`pendingInteraction`、`sessionStatus` | README 中英均为空集；唯一相关文字是指向主题文档的定位句「内部契约、语音端点与源码/测试布局见 …」 |
| 命名空间依据 | 读 `cordis.patch.yml`、`src/client/i18n/index.ts:11`、`docs/limits/session-notification.md:24-25` | 三处均为 `heavenzhen999-dsh-session-notification`；README 配置段与 YAML 片段、主题文档 §3 全部一致 |
| 主题文档体例 | 读 `docs/projects/内部契约-session-notification.md` 对照 `docs/projects/设计稿.md` 与 design §Topic Docs Extraction | 标题 + L3 定位 blockquote + L4 非条款载体声明 + `---` + 编号二级节，未写条款判据，不引用条款 |
| 基线内容对照 | `git diff 21bbc7fc` 与 `git show 21bbc7fc:.../README.md` 逐节比对 | 内部表/端点/配置实现/源码测试路径均已下沉；面向使用者章节保留；旧「升级注意」折为用户向「无需手工迁移」一条并链向主题文档；2 条微细节缺失列为 Suggestion |
| 回执文件 | 读 `task-back/impl-4.7.md` | 含 STATUS/TASK/RC/EVIDENCE、变更摘要、命令 RC 与失败条数、改动文件清单；`task-back/review-4.7.md` 为本次评审唯一写入文件，未改产品文件或 `tasks.md`，未 `git add` / `git commit` |
