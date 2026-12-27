---
VERDICT: APPROVED
TASK: 2.4
RC: 0
EVIDENCE: task-back/review-2.4.md
---

## 机械检查（独立实测）

| 检查 | 结果 |
|---|---|
| 主验证 `node scripts/check-repo.mjs package-json` | RC=1（预期中间态）：118 条违规 = `R-1-CM-RT-16` 94 + `R-1-CM-RT-2` 8 + `R-1-CM-RT-8` 16；8 个旧包各 3 条资产类 RT-16（`包根缺少 LICENSE 文件`、`` `files` 必须直接包含 LICENSE ``、`缺少 screenshots.json 文件`），`dsh-plugin-shared` 0 条。与实现者报告一致 |
| 独立注入验证（临时脚本改 `packages/dsh-open-in-editor`，`try/finally` 写回原始字节） | 29 场景 `FAIL=0`；`RESTORE_BYTES=true`、`git status --porcelain -- packages` 为空；覆盖合法基座、图标越界/绝对路径/协议前缀/缺文件/非法扩展名/超 256 KiB/恰 256 KiB/`files` 未覆盖/直等与父目录覆盖、缺包根 LICENSE/`files` 缺 LICENSE、screenshots.json 缺失/非法 JSON/错顶层形态/0 条/9 条/非字符串/空白串/越界/绝对路径/文件不存在/非 GitHub https/`http:`/协议相对/伪造宿主，以及裸数组与 `{screenshots:[...]}` 合法形态 |
| TBD/TODO/FIXME/HACK/XXX | CLEAN（diff 新增行 0） |
| 硬编码密钥 | CLEAN（diff 新增行 0） |
| 静态检查 | `node --check scripts/check-repo.mjs` RC=0；新增导入 `statSync` / `isAbsolute` / `relative` 均实际使用 |
| Boundary | WITHIN：代码改动仅 `scripts/check-repo.mjs`；未改 `checkRoot()` / `ROOT_ALLOWED_FILES`（属任务 2.5）；`packages/**` 无持久改动、无注入残留；`.kiro/steering/roadmap.md` 为上游规格流程产物 |
| Boundary audit | CLEAN：资产检查全部位于 `checkPublishManifest()` 非共享分支（`if (pkg.isShared) return` 之后），共享库不产生 4.x/5.x 资产违规 |
| RED phase | VERIFIED（补证后）：`impl-2.4.md` 新增「RED 阶段（实现前，任务 2.3 判据 `d5cae038`）」段，`impl-2.4.log:154-188` 记录同一 31 场景在 2.3 版判据下 `SCENARIOS=31 FAILURES=23`、`RESTORE_EXACT=true`；23 个失败场景均为 2.4 新增资产消息缺失（目标包 `R-1-CM-RT-16` 0 命中），8 个通过场景为 7 个合法基座/形态与 2.3 既有 `icon` 字段消息场景，与改前判据（无资产扫描）一致 |

## 核查依据

- 首要事实来源 `git diff -- scripts/check-repo.mjs`：新增常量 `PUBLISH_ICON_MAX_BYTES = 256 * 1024`、`PUBLISH_SCREENSHOT_MAX = 8`、`PUBLISH_SCREENSHOT_MIN = 1`（:314-319）；在 `checkPublishManifest()` 非共享分支追加图标、包根 LICENSE、`screenshots.json` 三项扫描（:460-544）；新增局部辅助 `resolvePublishAsset`（:555）、`publishFilesCovers`（:571）、`isUrlLike`（:586）、`isGitHubHttpsUrl`（:596）、`statOrNull`（:614）。均不导出、不新增配置或门禁段。
- 需求 5.1 与 design `Package Publish Manifest Contract` 的 `icon` 行、Implementation Notes：仅当顶层 `icon` 为非空字符串时进入资产检查；`resolvePublishAsset` 拒绝绝对路径、`//`、协议前缀与 `relative(pkgDir, abs)` 越界（含 `''`、`..` 开头）；`statOrNull` 校验普通文件存在；扩展名 `/\.(svg|png|jpe?g|webp)$/i`；`size > 256 * 1024` 判错、恰好 256 KiB 放行；`publishFilesCovers` 允许 `files` 条目直等目标或父目录（如 `assets` 覆盖 `assets/icon.svg`）。违规均定位 `packages/<dir>/package.json`。
- 需求 5.2：`fileExists(join(pkgDir, 'LICENSE'))` 与 `files.includes('LICENSE')` 两条独立判定（:484-485），父目录条目不能替代直接 `'LICENSE'`。与 design 的 LICENSE 行一致。
- 需求 5.3 / 5.4：`screenshots.json` 缺失时定位 `package.json`（:489-490）；存在时 `readText` + `JSON.parse` 在 `try/catch` 内（:492-501），解析失败只记一行并继续扫描，不抛异常；接受裸数组与 `{ screenshots: [...] }`；条目数 1–8、条目须为非空字符串；相对路径经 `resolvePublishAsset` 判包内并 `fileExists`；URL 仅接受 `https://` 且 `new URL().hostname` 为 `github.com`、`*.githubusercontent.com`、`*.github.io`；内容类错误定位 `packages/<dir>/screenshots.json`。与 design 的 `screenshots.json` 行及 Error Categories 一致。
- 错误处理：全部违规经 `add('R-1-CM-RT-16', ...)` 输出；定位文件均为 `packages/<dir>/package.json` 或已存在的 `packages/<dir>/screenshots.json`；单包读取/解析失败不中断循环。
- 边界与残留：`git diff` 代码面只改 `scripts/check-repo.mjs`；`git status --porcelain -- packages` 为空；`checkRoot` 未改动，不侵占任务 2.5。
- 未运行 `pnpm check:all`（任务阶段约定不跑）；主验证 RC=1 属旧包未迁移的预期中间态，新扫描导致的旧包 3 条资产类命中由 `20261216-plugin-publish-metadata` 承接。

## 发现

1. **已关闭（原阻断项）：RED 阶段证据缺失。** 首轮评审因 `task-back/impl-2.4.md` 与 `impl-2.4.log` 只有实现后 31 场景全 PASS、无实现前 RED 输出，按 `kiro-review` 机械检查 5 驳回。补证后 `impl-2.4.log:154-188` 记录在任务 2.3 提交 `d5cae038` 的判据上运行同组 31 场景：`SCENARIOS=31 FAILURES=23`、`RESTORE_EXACT=true BEFORE_RC=1 AFTER_RC=1`。逐行核对：23 个 FAIL 恰为图标 7 项（越界相对/绝对/协议前缀、缺失、非法扩展名、超限、未列入 `files`）、LICENSE 2 项（缺文件、未列入）、`screenshots.json` 14 项（缺失、解析失败、错顶层形态、0 条、9 条、非字符串、空白串、越界、绝对路径、文件缺失、非 GitHub https、`http:`、协议相对、伪造宿主），全部 `(0 hits)`；8 个 PASS 为 `valid-base-assets-dir-covers-icon`、`valid-icon-direct-files-entry`、`icon-exact-256kib-valid`、`icon-empty-no-double-report`（仅有 2.3 既有 `` `icon` 必须为非空字符串 ``）、`screenshots-wrapper-shape-valid`、`screenshots-valid-github-com`、`screenshots-valid-githubusercontent`、`screenshots-valid-githubio`，与 HEAD 判据尚无资产扫描的行为一致；RED 与 GREEN 使用同一组场景名，失败原因指向新增行为而非语法/环境错。证据存在、非空且与 2.4 验收标准相关。
2. **Suggestion（非阻塞）**：`git diff` 的 `files` 允许集（`scripts/check-repo.mjs:401-411`）含 `oxfmt` 纯格式重排，属 2.1 既有常量被多行化；内容等价，不影响判定。

## 复评（补证后）

- 代码面未改动：`git diff --stat -- scripts/check-repo.mjs` 仍为 `183` 行变更（180 insertions / 3 deletions），与首轮评审实测 diff 一致；首轮的独立 29 场景注入验证与 `RESTORE_BYTES=true`、`git status --porcelain -- packages` 为空继续有效，无需重跑。
- 残余状态：`git status --porcelain -- packages` 为空；工作区无 `pre24` / `.review24-tmp` 之类临时副本残留；`task-back/impl-2.4.md` 的 `STATUS: READY_FOR_REVIEW`，`impl-2.4.log` 与报告引用的行号一致（RED 段 154-188）。
- 结论：首轮唯一阻断项已关闭，无新增发现，`VERDICT: APPROVED`。
