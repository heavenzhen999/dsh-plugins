---
STATUS: READY_FOR_REVIEW
TASK: 3.2
RC: 0
EVIDENCE: `pnpm -r build` RC=0（日志 `/tmp/impl-3-2-build.log`）；8 包 `pnpm -C packages/<pkg> pack --pack-destination /tmp/dsh-publish-pack` 全部 RC=0（8 tgz）；逐份 tarball 核对 8/8 通过：含 `lib/`、`locale/`、`cordis.patch.yml`、`README.md`、`LICENSE`、`icon.svg`、`screenshots.json`、`assets/screenshots/overview.png`，不含 `src/` 与 `tests/`，`package/package.json` 无 `workspace:` 残留且 `version=0.16.0`、`license=MIT`（明细 `/tmp/impl-3-2-verify.txt`）；临时目录 `/tmp/dsh-publish-pack` 已清理，`git status` 无本次新增仓库产物；本次仅新增本证据文件。
---

# 任务 3.2 实现回执

## 变更摘要

- 本任务为纯验证与记录，未修改任何源码、配置、文档或 `tasks.md`，未创建提交。
- 唯一新增文件为本证据文件 `.kiro/specs/20261216-plugin-publish-metadata/task-back/impl-3.2.md`。
- 在 worktree 根执行 `pnpm -r build`，随后对 8 个非共享包逐包 `pnpm -C packages/<pkg> pack --pack-destination /tmp/dsh-publish-pack`。
- 用 Python `tarfile` 逐份核对 tarball 包含/排除清单与 `package/package.json`（检查 `workspace:` 残留、版本号与 `license`）；结束后清理 `/tmp/dsh-publish-pack`。

## 证据明细

### 1. 构建

| 命令 | RC | 结果 |
| --- | --- | --- |
| `pnpm -r build`（worktree 根） | 0 | 全仓构建通过；完整日志 `/tmp/impl-3-2-build.log` |

### 2. 逐包 pack

| 包 | 命令 | RC | tgz |
| --- | --- | --- | --- |
| `dsh-cost-panel` | `pnpm -C packages/dsh-cost-panel pack --pack-destination /tmp/dsh-publish-pack` | 0 | `heavenzhen999-dsh-cost-panel-0.16.0.tgz` |
| `dsh-figma-mcp` | 同上（`dsh-figma-mcp`） | 0 | `heavenzhen999-dsh-figma-mcp-0.16.0.tgz` |
| `dsh-git-worktree` | 同上（`dsh-git-worktree`） | 0 | `heavenzhen999-dsh-git-worktree-0.16.0.tgz` |
| `dsh-open-design-mcp` | 同上（`dsh-open-design-mcp`） | 0 | `heavenzhen999-dsh-open-design-mcp-0.16.0.tgz` |
| `dsh-open-in-editor` | 同上（`dsh-open-in-editor`） | 0 | `heavenzhen999-dsh-open-in-editor-0.16.0.tgz` |
| `dsh-prompt-hub` | 同上（`dsh-prompt-hub`） | 0 | `heavenzhen999-dsh-prompt-hub-0.16.0.tgz` |
| `dsh-session-notification` | 同上（`dsh-session-notification`） | 0 | `heavenzhen999-dsh-session-notification-0.16.0.tgz` |
| `dsh-ui-plus` | 同上（`dsh-ui-plus`） | 0 | `heavenzhen999-dsh-ui-plus-0.16.0.tgz` |

- 8/8 pack 成功，`/tmp/dsh-publish-pack` 下共生成 8 份 tgz；逐包 pack 日志为 `/tmp/impl-3-2-pack-<pkg>.log`。

### 3. tarball 内容核对

逐份 tgz 用 `tarfile` 读取文件清单与 `package/package.json`：

| tarball | 判定 | 文件数 | version | license | 缺项 | src 命中 | tests 命中 | `workspace:` 残留 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `heavenzhen999-dsh-cost-panel-0.16.0.tgz` | OK | 87 | 0.16.0 | MIT | 无 | 0 | 0 | 否 |
| `heavenzhen999-dsh-figma-mcp-0.16.0.tgz` | OK | 42 | 0.16.0 | MIT | 无 | 0 | 0 | 否 |
| `heavenzhen999-dsh-git-worktree-0.16.0.tgz` | OK | 68 | 0.16.0 | MIT | 无 | 0 | 0 | 否 |
| `heavenzhen999-dsh-open-design-mcp-0.16.0.tgz` | OK | 38 | 0.16.0 | MIT | 无 | 0 | 0 | 否 |
| `heavenzhen999-dsh-open-in-editor-0.16.0.tgz` | OK | 51 | 0.16.0 | MIT | 无 | 0 | 0 | 否 |
| `heavenzhen999-dsh-prompt-hub-0.16.0.tgz` | OK | 43 | 0.16.0 | MIT | 无 | 0 | 0 | 否 |
| `heavenzhen999-dsh-session-notification-0.16.0.tgz` | OK | 35 | 0.16.0 | MIT | 无 | 0 | 0 | 否 |
| `heavenzhen999-dsh-ui-plus-0.16.0.tgz` | OK | 25 | 0.16.0 | MIT | 无 | 0 | 0 | 否 |

- 包含清单核对项：`lib/`、`locale/`、`cordis.patch.yml`、`README.md`、`LICENSE`、`icon.svg`、`screenshots.json`、`assets/screenshots/overview.png`（8/8 全部命中，无缺项）。
- 排除清单核对项：`src/`、`tests/`（8/8 零命中）。
- 清单与结果原文：`/tmp/impl-3-2-verify.txt`（`ALL_OK=True`）。

### 4. 临时产物与仓库清洁

- `rm -rf /tmp/dsh-publish-pack` 后目录不存在（`TMP_CLEANED`），tgz 未进入仓库。
- 构建与打包后 `git status --short` 仅显示任务开始前既有未跟踪项（`.kiro/specs/20261216-plugin-publish-metadata/{brief,design,requirements,research}.md`、`spec.json` 与 `docs/plans/20261216-open-source-package-audit/`），无本次验证新产生的仓库文件；构建产物 `lib/` 已被仓库忽略规则排除。
- 本次未修改源码/配置/已提交文件，未修改 `tasks.md`，未创建提交。
