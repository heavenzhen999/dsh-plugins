---
STATUS: READY_FOR_REVIEW
TASK: 3.1
RC: 1
EVIDENCE: task-back/impl-3.1.md
---

## 变更摘要

- 仅改 `docs/standards/1-common-工程基线.md`：就地改写 `R-1-CM-RT-2/8/10/11` 条款正文与判定方式，保留历史原口径括注与追溯信息；新增族尾条款 `R-1-CM-RT-16`（发布字段、图标、包根 LICENSE、screenshots.json、根 LICENSE）。
- 负例复验补入 2026-12-16 实测消息（RT-2/8/10/11 取 2.1–2.5 日志；RT-16 取 2.3/2.4/2.5 日志）；RT-8 的 `dsh.bundle.patch` 消息在 3.1 定向注入并当场字节还原后记录。
- 未改 `docs/standards/README.md`、`docs/门禁规范.md`（属任务 3.2）、`scripts/**`、`packages/**`、tasks.md，未创建提交。
- `node scripts/check-standards.mjs` 当前 RC=1：唯一报错为 `docs/standards/README.md` 区间末位仍为 `R-1-CM-RT-15`（任务 3.2 待同步），3.1 所辖条款文件的 S1–S5 断言全部通过。

## 证据明细

### RED 阶段（改写前）

- 旧条款与新判据不一致点：RT-2 仍要求非共享包导出 `./src/*` 且报错键集消息为 `. / ./client / ./src/* / ./package.json`，与 2.1 后实际输出 `. / ./client / ./package.json` 及 `./src/*` 作未知键报出矛盾；RT-8 仍写 `dsh.engines.dsh` 嵌套口径，与 2.2 后顶层 `engines.dsh` 唯一口径及 `dsh.engines` 废弃报错不一致；RT-10 允许集缺 `LICENSE`、`icon.svg`、`screenshots.json`；RT-11 白名单不含 `LICENSE` 且无 RT-16 条款可承载根 LICENSE 缺失判定。
- 改写前基线 `node scripts/check-standards.mjs` RC=0（当时末条为 RT-15）；可核对依据为 `scripts/check-repo.mjs` 实际判据（`checkPackageJson()`、`checkPublishManifest()`、`checkDshEngines()`、`checkRoot()`）与 `task-back/impl-2.1.log`～`impl-2.5.log` 已落盘注入输出。

### GREEN 阶段（改写后）

- 条款完整性：`node scripts/check-standards.mjs`（输出落 `task-back/impl-3.1.log`）解析到 16 条 `R-1-CM-RT-` 条款且序号连续，S1–S5 对 `docs/standards/1-common-工程基线.md` 无报错；唯一报错为 `docs/standards/README.md: -: 1-common-工程基线.md 的区间末位 R-1-CM-RT-15 与实际末条 R-1-CM-RT-16 不一致`（按边界留给任务 3.2，待其更新区间后本命令应 RC=0）。
- 消息一致性核对：从文档 2026-12-16 负例段提取消息并逐条在 `impl-2.1.log`～`impl-2.5.log` 中查找，RT-2 新消息 4 条、RT-8 新消息 4 条、RT-10 新消息 2 条、RT-16 新消息 29 条全部命中；RT-11 三条消息的正文部分（`仓库根出现白名单之外的条目`、`仓库根出现白名单之外的目录`）均在日志命中。
- 3.1 定向注入（RT-8 `dsh.bundle.patch`，2.2 未实测）：临时将 `packages/dsh-open-in-editor/package.json` 的 `dsh.bundle.patch` 指向不存在文件，`node scripts/check-repo.mjs package-json` 实际输出 `packages/dsh-open-in-editor/package.json: R-1-CM-RT-8: dsh.bundle.patch 指向的文件不存在`（消息内字段名带反引号，完整原文见日志）；`finally` 中写回原始字节，复跑后该消息消失，`git status --porcelain -- packages` 为空；输出追加于 `task-back/impl-3.1.log`。
- 变更范围：`git diff --stat` 仅显示本任务目标文件与非本任务既有改动 `.kiro/steering/roadmap.md`；`git diff --check` RC=0。
- 原始输出：`task-back/impl-3.1.log`（不提交）。

### 第 1 轮评审整改与复验（2026-12-17）

- 评审驳回项修复：删除 `docs/standards/1-common-工程基线.md` 原第 28/86/104/112 行行尾粘连的 `---`，在 `R-1-CM-RT-2/8/10/11` 四个负例复验段后恢复「空行 + 独立 `---` + 空行」；未改任何消息文本。
- 结构复验：目标文件独立分隔行 16 个（`grep -c '^---$'` = 16），行尾粘连 `---` 0 处（`grep -cE '\S---$'` = 0），与 16 条条款一一对应。
- 门禁复验：`node scripts/check-standards.mjs` RC=1，输出追加至 `task-back/impl-3.1.log`；唯一报错仍为 `docs/standards/README.md: -: 1-common-工程基线.md 的区间末位 R-1-CM-RT-15 与实际末条 R-1-CM-RT-16 不一致`（按边界留任务 3.2 承接），目标文件 S1–S5 断言通过。
- 范围与格式：`git diff --check` RC=0；本任务改动仍仅 `docs/standards/1-common-工程基线.md`，未触碰 `docs/standards/README.md`、`docs/门禁规范.md`、`scripts/**`、`packages/**`、tasks.md，未创建提交。
