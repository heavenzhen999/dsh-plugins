---
STATUS: READY_FOR_REVIEW
TASK: 2.1
RC: 0
EVIDENCE: task-back/impl-2.1.md
---

## 变更摘要
- 改写 `docs/standards/1-common-注释与文档.md` 的 `R-1-CM-DOC-5`：插件包/共享库成对目标骨架、英文标题映射、定位段、已知限制 limits 链接、必备/可省略节与顺序、根 README 边界、无英文存量四节兼容且成对后不得回退。
- 同文件新增 `R-1-CM-DOC-10`：中文默认且唯一机器解析源、英文镜像、顶部精确切换文本与位置、标题层级/围栏代码块/版本 blockquote 一致性、成对文件既有文档检查覆盖、无英文存量不触发；同步 `R-1-CM-DOC-2` / `R-1-CM-DOC-8` 判定面扩展说明。
- 修订 `docs/standards/1-common-工程基线.md` 的 `R-1-CM-RT-10` / `R-1-CM-RT-11`：正文、判定方式写明包 `files` 与仓库根允许 `README.en.md`，未改其他白名单项、实际 `package.json` 或 `R-1-CM-RT-` 索引/归属。
- 六条条款各仅一条 `**负例复验**` 行，首状态均为 `未复核——注入：...`，旧 `已复核` 原文附为 `上轮回执：...`。
- 同步 `docs/standards/README.md` 索引至 `R-1-CM-DOC-10` 并补双语约定描述；`docs/门禁规范.md` 登记 `R-1-CM-DOC-10` 与成对判定段，不改门禁步骤数。

## 证据明细
- RED_PHASE_OUTPUT: not-applicable（文档/规则条款任务，无行为代码改动；负例注入复验由 3.1–3.4 执行后由 3.5 翻转状态）。
- 修改范围（`git status --porcelain`）：仅 `docs/standards/1-common-注释与文档.md`、`docs/standards/1-common-工程基线.md`、`docs/standards/README.md`、`docs/门禁规范.md` 四个已跟踪文件；未改 `scripts/**`、README、`packages/**`、`docs/limits/**`、`docs/plans/**`、`tasks.md`；未提交。
- `node scripts/check-standards.mjs`：RC=0；输出 `check:standards通过（19 个族登记、146 条条款、31 条规则登记 / 31 条启用）`；完整日志 `task-back/impl-2.1-check-standards.log`。
- `node scripts/check-repo.mjs docs coordinates root package-json`：RC=0；输出 `check:repo通过（扫描 4 段 / 9 包（插件包 8 + 源码直出共享库 1））`；完整日志 `task-back/impl-2.1-check-repo.log`。
- 六条条款负例复验行核对（Python 正则按条款块统计）：`R-1-CM-DOC-2` / `R-1-CM-DOC-5` / `R-1-CM-DOC-8` / `R-1-CM-DOC-10` / `R-1-CM-RT-10` / `R-1-CM-RT-11` 均 `line_count=1`、`status_ok=True`（唯一 `**负例复验**` 行以 `未复核——注入：` 开头）。
- 门禁步骤数核对：`node --input-type=module -e "import { STEPS } from './scripts/lib/gates.mjs'; console.log(STEPS.length)"` → `9`；`scripts/lib/gates.mjs` 未改动。
- 结构约束核对：修改/新增条款的 `**判定方式**` 行均以 `机械判定。` 开头；`立据核查` 在两文件的命中数为 0。
