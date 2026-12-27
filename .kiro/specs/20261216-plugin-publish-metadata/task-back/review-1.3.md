---
VERDICT: APPROVED
TASK: 1.3
RC: 0
EVIDENCE: task-back/impl-1.3.md, docs/todo/20261217-插件单图详情页延后.md, docs/todo/20261217-README合并待收口.md
---

## 变更摘要

- 独立核对 `git status --porcelain` / `git diff HEAD`：本任务仅新增 `docs/todo/20261217-插件单图详情页延后.md` 与 `docs/todo/20261217-README合并待收口.md` 两个未跟踪文件，无既有文件改动，落在 `_Boundary: Todo Registry_` 内。
- `docs/todo/20261217-插件单图详情页延后.md`：前四行（标题 / 空行 / 状态行 / 类型·落点行）与 design.md:342-346 契约逐字一致；`## 1 标准档与完整档差异`、`## 2 后续承接` 从 1 连续编号；正文写明标准档 `icon.svg` + `screenshots.json` + `locale` 的 `meta.title`/`meta.description`，完整档 `meta.detail` 指向 `docs/DETAIL.md` / `docs/DETAIL.zh.md` 单行图片 Markdown 并将 `docs` 加入 `files`，留待后续 spec。
- `docs/todo/20261217-README合并待收口.md`：前四行与 design.md:350-354 逐字一致；`## 1 待承接内容`、`## 2 收口判据` 连续编号；正文写明根与 8 包 `README.md` 公开使用/安装说明待合并，合并后复核与 `package.json` / `locale` 元数据无矛盾且 `pnpm check:all` 通过。
- 机械验证：`node scripts/check-repo.mjs todo` 退出码 0，无 `R-1-CM-DOC-9` 违规输出（扫描 9 包通过）；两文件无 `TBD`/`TODO`/`FIXME`/`HACK`/`XXX` 标记，无密钥；纯文档任务，RED 阶段不适用；无运行时敏感静态面变更。
- 需求覆盖：5.1（标准档/完整档差异与 `meta.detail` + `DETAIL*.md` 延后）✓、5.2（README 合并待收口）✓、5.3（文件名 `<YYYY-MM-DD>-<主题>.md`、状态头、连续编号）✓。
- FINDINGS: 无阻塞项。设计 §Validation 写“应无输出且退出码 0”，而既有脚本会打印一行通过摘要；这是脚本既有输出形态，不属于本任务缺陷（FYI）。

## 证据明细

- `node scripts/check-repo.mjs todo > /tmp/review13.log 2>&1; echo RC=$?; tail -n 30 /tmp/review13.log` → `RC=0`，输出 `check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`。
- `grep` 两新增文件对 `TODO` → 无匹配（RC=1）。
- 对照文件：`.kiro/specs/20261216-plugin-publish-metadata/design.md:275-294,339-355`、`requirements.md:63-71`、`.kiro/specs/20261216-plugin-publish-metadata/tasks.md:18-23`、`docs/standards/1-common-注释与文档.md:94-103`。
