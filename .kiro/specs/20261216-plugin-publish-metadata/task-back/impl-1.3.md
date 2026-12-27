---
STATUS: READY_FOR_REVIEW
TASK: 1.3
RC: 0
EVIDENCE: docs/todo/20261217-插件单图详情页延后.md, docs/todo/20261217-README合并待收口.md, node scripts/check-repo.mjs todo (RC=0)
---

# 任务 1.3 实现回执：登记单图详情页延后与 README 合并两条待办

## 变更摘要

- 新增 `docs/todo/20261217-插件单图详情页延后.md`：`已裁决` + `承接`，前四行状态头与 design.md 的 Todo Registry Contract 逐字一致，落点 `无（完整档未立 spec）`，二级标题 `## 1 标准档与完整档差异`、`## 2 后续承接` 连续编号；正文写明标准档（`icon.svg` + `screenshots.json` + `locale` 的 `meta.title` / `meta.description`）与完整档（`meta.detail` 指向 `docs/DETAIL.md` / `docs/DETAIL.zh.md` 单行图片 Markdown 并把 `docs` 加入 `files`）的差异，完整档留待后续 spec。
- 新增 `docs/todo/20261217-README合并待收口.md`：`已裁决` + `承接`，前四行状态头与契约一致，落点 `无（待外部 README 交付后合并）`，二级标题 `## 1 待承接内容`、`## 2 收口判据` 连续编号；正文写明根与 8 个包 `README.md` 的公开使用 / 安装说明待合并，合并后复核与 `package.json` / `locale` 元数据无矛盾且 `pnpm check:all` 通过。
- 未改动 `tasks.md`、既有 `docs/todo` 条目、README、规则面或其他文件，未创建提交。

## 证据明细

- 验证命令（workdir 为本 worktree）：

```text
$ node scripts/check-repo.mjs todo
check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））
RC=0
```

- `R-1-CM-DOC-9` 四组判据（文件名与状态头、落点可达、二级编号、议题骨架）零命中；两条登记为 `承接`，只需二级编号连续，均从 1 起。
- 变更面核对：`git status --short` 中本任务新增仅上述两个 `docs/todo/20261217-*.md` 文件；其余未跟踪项为既有 spec/计划产物，非本任务改动。
