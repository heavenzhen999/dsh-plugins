---
STATUS: READY_FOR_REVIEW
TASK: 2.4
RC: 1
EVIDENCE: task-back/impl-2.4.md
---

## 变更摘要

- 仅改 `scripts/check-repo.mjs`：补 `statSync` / `isAbsolute` / `relative` 导入与局部常量 `PUBLISH_ICON_MAX_BYTES = 256 * 1024`、`PUBLISH_SCREENSHOT_MAX = 8`、`PUBLISH_SCREENSHOT_MIN = 1`。
- 在 `checkPublishManifest()` 非共享分支增加图标资产校验：包内相对路径（拒绝绝对路径、协议前缀、越界）、文件存在且为普通文件、扩展名 `svg|png|jpeg|jpg|webp`、≤256 KiB、`files` 直等或父目录条目覆盖。
- 增加包根 `LICENSE` 存在与 `files` 直接包含 `'LICENSE'` 校验；增加 `screenshots.json` 存在、try/catch 解析、裸数组或 `{screenshots:[]}`、1–8 条非空字符串、相对路径包内且存在、URL 仅 GitHub 托管 https 校验。
- 内容类错误定位 `packages/<pkg.dir>/screenshots.json`，缺失定位 `packages/<pkg.dir>/package.json`；图标/LICENSE/`files` 覆盖错误定位 `package.json`；解析失败不抛异常、后续包继续扫描。
- 新增局部辅助函数 `resolvePublishAsset`、`publishFilesCovers`、`isUrlLike`、`isGitHubHttpsUrl`、`statOrNull`；`oxfmt` 顺带把既有 `files` 允许集长行重排为多行（纯格式）。
- 主验证 `node scripts/check-repo.mjs package-json` RC=1（预期中间态）：`R-1-CM-RT-16` 94 条（较 2.3 增加 8 旧包 × 3：包根缺 LICENSE / `files` 缺 LICENSE / 缺 screenshots.json）+ `R-1-CM-RT-2` 8 + `R-1-CM-RT-8` 16 = 118；由 `20261216-plugin-publish-metadata` 承接。
- 注入验证 31 场景全 PASS（脚本 RC=0），逐场景核对命中消息与定位文件；`RESTORE_EXACT=true`、`git status --porcelain -- packages` 为空；未运行 `pnpm check:all`，未改 docs / tasks.md，未创建提交。
- `oxlint` 与 `oxfmt --check` 作用于 `scripts/check-repo.mjs` 均 RC=0。

## 证据明细

命令原始输出落盘：`task-back/impl-2.4.log`（不提交）。日志前 119 行为主验证门禁输出，其后为 31 场景注入验证输出，末尾为 RED 阶段输出。

### RED 阶段（实现前，任务 2.3 判据 `d5cae038`）

- 取证方式：从 HEAD（`d5cae038`，任务 2.3 版）取出 `scripts/check-repo.mjs` 到 `/tmp/red24/scripts/`，同目录复制当前 `scripts/lib` 并软链 node_modules，cwd 保持仓库根；用同一注入脚本（仅将判据指向 `/tmp/red24/scripts/check-repo.mjs package-json`）运行同一组 31 场景。
- 实测输出：`SCENARIOS=31 FAILURES=23`、`RESTORE_EXACT=true BEFORE_RC=1 AFTER_RC=1`；临时副本已删除，`git status --porcelain -- packages` 为空。
- 失败全部为 2.4 新增资产消息缺失（目标包 `R-1-CM-RT-16` 消息 0 命中）：`icon-escape-relative` / `icon-absolute-path` / `icon-protocol-prefix` / `icon-missing-file` / `icon-bad-extension` / `icon-too-large` / `icon-not-covered-by-files` 均为 `(0 hits)`；`license-missing` / `license-not-in-files` 均为 `(0 hits)`；`screenshots-missing` / `screenshots-parse-error-no-interrupt` / `screenshots-bad-top-level-shape` / `screenshots-zero-entries` / `screenshots-nine-entries` / `screenshots-non-string-entry` / `screenshots-empty-string-entry` / `screenshots-relative-escape` / `screenshots-absolute-path` / `screenshots-missing-relative-file` / `screenshots-non-github-https` / `screenshots-http-github` / `screenshots-protocol-relative-url` / `screenshots-fake-github-host` 均为 `(0 hits)`。
- 未列入失败的 8 个场景：7 个合法基座/合法形态场景（无新增消息属预期，2.3 判据下同为 0 命中）与 `icon-empty-no-double-report`（2.3 已存在 `` `icon` 必须为非空字符串 `` 字段消息）。

### 实现后验证（任务 2.4 判据）

- 主验证（`node scripts/check-repo.mjs package-json`，RC=1）：118 条违规 = `R-1-CM-RT-16` 94 + `R-1-CM-RT-2` 8 + `R-1-CM-RT-8` 16。8 个旧包各命中 3 条资产类 `R-1-CM-RT-16`：`包根缺少 LICENSE 文件`、`` `files` 必须直接包含 LICENSE ``、`缺少 screenshots.json 文件`；`dsh-plugin-shared` 0 条。
- 注入验证方式：以 `packages/dsh-open-in-editor` 临时补齐合法发布字段与 `assets/icon.svg`、`assets/shot.png`、`LICENSE`、`screenshots.json` 为基座；逐场景运行 `package-json` 段并只提取该包的 `R-1-CM-RT-16` 命中行。结果 `SCENARIOS=31 FAILURES=0`。
- 图标场景（定位文件均为 `packages/dsh-open-in-editor/package.json`）：
  - `valid-base-assets-dir-covers-icon`：0 条（`assets` 目录条目覆盖 `assets/icon.svg`）。
  - `valid-icon-direct-files-entry`：0 条（`files` 直接列 `assets/icon.svg`）。
  - `icon-escape-relative`：`` `icon` 必须为包内相对路径（当前为 ../dsh-figma-mcp/package.json） ``。
  - `icon-absolute-path`：`` `icon` 必须为包内相对路径（当前为 /.../packages/dsh-open-in-editor/assets/icon.svg） ``。
  - `icon-protocol-prefix`：`` `icon` 必须为包内相对路径（当前为 https://github.com/heavenzhen999/dsh-plugins/raw/main/assets/icon.svg） ``。
  - `icon-missing-file`：`` `icon` 指向的文件不存在（assets/missing.svg） ``。
  - `icon-bad-extension`：`` `icon` 扩展名必须为 SVG / PNG / JPEG / WebP（assets/icon.txt） ``。
  - `icon-too-large`：`` `icon` 文件不得超过 256 KiB（assets/icon-big.png） ``。
  - `icon-exact-256kib-valid`：0 条（恰好 256 KiB 通过）。
  - `icon-not-covered-by-files`：`` `icon` 未被 `files` 覆盖（assets/icon.svg） ``。
  - `icon-empty-no-double-report`：仅 `` `icon` 必须为非空字符串 `` 1 条（2.3 字段检查，不双报资产错误）。
- LICENSE 场景（定位 `packages/dsh-open-in-editor/package.json`）：
  - `license-missing`：`包根缺少 LICENSE 文件`。
  - `license-not-in-files`：`` `files` 必须直接包含 LICENSE ``。
- screenshots.json 场景（除缺失外均定位 `packages/dsh-open-in-editor/screenshots.json`）：
  - `screenshots-missing`（定位 `package.json`）：`缺少 screenshots.json 文件`。
  - `screenshots-parse-error-no-interrupt`：`` `screenshots.json` 解析失败 ``；同次输出仍含 `dsh-session-notification` 的 `R-1-CM-RT-16` 行，确认未中断扫描。
  - `screenshots-bad-top-level-shape`：`` `screenshots.json` 顶层必须为数组或 { screenshots: [...] } ``。
  - `screenshots-zero-entries`、`screenshots-nine-entries`：`` `screenshots.json` 条目数量必须为 1–8 ``。
  - `screenshots-wrapper-shape-valid`：0 条（`{ screenshots: [...] }` 形态通过）。
  - `screenshots-non-string-entry`、`screenshots-empty-string-entry`：`` `screenshots.json` 第 1 条必须为非空字符串 ``。
  - `screenshots-relative-escape`：`` `screenshots.json` 第 1 条相对路径必须位于包内（../dsh-figma-mcp/package.json） ``。
  - `screenshots-absolute-path`：`` `screenshots.json` 第 1 条相对路径必须位于包内（/etc/hosts） ``。
  - `screenshots-missing-relative-file`：`` `screenshots.json` 第 1 条指向的文件不存在（assets/missing.png） ``。
  - `screenshots-non-github-https`、`screenshots-http-github`、`screenshots-protocol-relative-url`、`screenshots-fake-github-host`：均命中 `` `screenshots.json` 第 1 条 URL 必须为 GitHub 托管的 https 地址（<原值>） ``。
  - `screenshots-valid-github-com`、`screenshots-valid-githubusercontent`、`screenshots-valid-githubio`：0 条（三种允许宿主形态均通过）。
- 还原结果：每个场景前从原始 `package.json` 字节重新派生并写入基座文件，结束后原字节写回并删除全部临时文件/`assets` 目录；脚本末尾与开工前门禁输出逐字节比对 `RESTORE_EXACT=true`（`BEFORE_RC=1 AFTER_RC=1`）；`git status --porcelain -- packages` 为空，无注入残留。
