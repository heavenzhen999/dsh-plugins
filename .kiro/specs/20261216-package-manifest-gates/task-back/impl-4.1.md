---
STATUS: READY_FOR_REVIEW
TASK: 4.1
RC: 0
EVIDENCE: task-back/impl-4.1.md
---

## 变更摘要

- 仅执行现场注入复验与回执落盘：未改条款文档、脚本、`packages/**` 持久内容或 `tasks.md`，未创建提交。
- 主验证：注入复验脚本 `/tmp/verify-4-1.mjs`（103 个场景/断言）实际退出码 RC=0（`SCENARIOS=103 FAILURES=0`）；命中场景运行 `node scripts/check-repo.mjs package-json root` 或 `root` 均 RC=1。
- 覆盖 Testing Strategy 全部注入组（RT-2/8/10/11/16 正反对照）；全部命中消息与条款负例复验段逐字一致，输出行形态全部符合 `<文件>[:<行>]: <条款编号>: <消息>`。
- `node scripts/check-standards.mjs` 实际 RC=0；`node scripts/check-repo.mjs spec` 实际 RC=1，唯一报错为边界外兄弟规格 `.kiro/specs/20261216-plugin-publish-metadata/spec.json: -: 缺少 spec.json`（本 spec 目录无违例）。
- CONCERNS：`check-repo spec` 的上述外部前置导致该命令不返回 0；未修改、移动或删除该兄弟目录，其余验证未跳过。
- 还原：`RESTORE_EXACT=true`，全部临时包文件/资产/根探针逐字节还原或删除，`git status --porcelain -- packages` 为空，无临时残留。
- 原始输出落 `task-back/impl-4.1.log`（未跟踪、不提交）；未运行 `pnpm check:all`（按任务要求）。

目录：验证方法与基线 L22-L27；逐组注入结果（实际消息原文与定位）L28-L65；还原与工作区检查 L66-L70；check-standards 与 check-repo spec 实际输出 L71-L78。

## 证据明细

### 验证方法与基线

- 临时验证脚本 `/tmp/verify-4-1.mjs` 以 worktree 为 cwd，临时把 `packages/dsh-open-in-editor` 补齐为合法发布基座（发布字段、`exports` 清理、顶层 `engines.dsh`、临时 `assets/icon.svg`、`assets/shot.png`、包根 `LICENSE`、`screenshots.json`），逐场景只注入单一变量；每次注入后运行 `node scripts/check-repo.mjs package-json root`（RT-11/根 LICENSE 场景另运行 `root` 段），随后恢复基座复跑并检查注入消息消失；最后按原始字节恢复所有被触碰的 `package.json` 并删除全部临时文件/目录。全部场景日志见 `task-back/impl-4.1.log`（103 行 `[PASS]`，0 行 `[FAIL]`）。
- 输出契约：脚本逐行校验含 `R-1-CM-RT-*` 的输出行均匹配 `<文件>[:<行>]: <条款编号>: <消息>`；`package-json`/`root` 段命中行为 `<文件>: <条款编号>: <消息>`（文件前缀存在、行号可省略），命中时命令退出码均为 1；根 `LICENSE` 合法时 `root` 段 RC=0。
- 文档比对：脚本从 `docs/standards/1-common-工程基线.md` 各条款 `**负例复验**` 段（第 28/88/108/118/168 行）提取文本，断言每条实际消息的 `R-1-CM-RT-N: <消息>` 原文逐字包含；所有场景均 `doc=verbatim`，无不一致。

### 逐组注入结果（实际消息原文与定位）

- 1.x RT-2（定位均 `packages/dsh-open-in-editor/package.json`，命中 RC=1）：
  - `rt2-add-src-star`：`` R-1-CM-RT-2: `exports` 多出 ./src/* 键（该包形态的键集为 . / ./client / ./package.json） ``
  - `rt2-add-extra-foo`：`` R-1-CM-RT-2: `exports` 多出 ./foo 键（该包形态的键集为 . / ./client / ./package.json） ``
  - `rt2-missing-dot-types`：`` R-1-CM-RT-2: `exports["."]` 缺 types 子键（产物入口 ./lib/types/index.d.ts） ``
  - `rt2-locale-target-wrong`：`` R-1-CM-RT-2: `exports["./locale/*.json"]` 指向 ./locale/wrong.json，必须为 ./locale/*.json ``
  - `rt2-missing-locale-key-with-locale-dir`：`` R-1-CM-RT-2: `exports` 缺 ./locale/*.json 键（存在 locale/ 目录时须导出） ``
  - 反向：合法基座目标包 RT-2/8/10/16 命中 0 条；无 `locale/` 目录且未声明 `./locale/*.json` 命中 0 条；共享库基线 RT-2 等 0 条；各场景还原后注入消息均消失。
- 2.x RT-10 / RT-11（命中 RC=1，根合法/移除探针后 RC=0）：
  - `rt10-files-allow-LICENSE-icon.svg-screenshots.json-zero-hits`：目标包 RT-10 命中 0 条。
  - `rt10-files-src`：定位 `packages/dsh-open-in-editor/package.json`，`` R-1-CM-RT-10: `files` 出现不允许的条目 src ``。
  - `rt10-files-tests`：定位同上，`` R-1-CM-RT-10: `files` 出现不允许的条目 tests ``。
  - `rt11-root-LICENSE-allowed-root-zero-hits-RC0`：临时根 `LICENSE`，`root` 段 RC=0、零命中。
  - `rt11-root-probe-file`：`rt11-probe-4-1.tmp: R-1-CM-RT-11: 仓库根出现白名单之外的条目`（RC=1；删除探针后 `root` 段 RC=0）。
  - `rt11-root-probe-dir`：`rt11-probe-dir-4-1/: R-1-CM-RT-11: 仓库根出现白名单之外的目录`（RC=1；删除后 `root` 段 RC=0）。
  - 还原后 RT-10/RT-11 注入消息消失。
- 3.x RT-8（定位均 `packages/dsh-open-in-editor/package.json`，命中 RC=1；共享库注入定位 `packages/dsh-plugin-shared/package.json`）：
  - `rt8-valid-top-level-engines-zero-hits`：目标包 RT-8 命中 0 条。
  - `rt8-missing-top-level-engines`：`` R-1-CM-RT-8: 顶层 `engines.dsh` 未声明取值（判定无法执行：写成 `>=X.Y.Z <X.Y.Z` 形态的区间） ``。
  - `rt8-only-old-dsh-engines-nested`：`` R-1-CM-RT-8: `dsh.engines` 为废弃的嵌套声明，兼容范围只能写在顶层 `engines.dsh` `` 与上述顶层缺失消息两条。
  - `rt8-top-level-range-inconsistent`：`` R-1-CM-RT-8: 顶层 `engines.dsh` 的取值 >=0.1.7-rc.1 与全仓统一的 >=0.2.2-rc.2 <0.3.0 不一致 ``（另两包临时声明统一值构成多数）。
  - `rt8-valid-top-level-with-retained-old-nested`：`` R-1-CM-RT-8: `dsh.engines` 为废弃的嵌套声明，兼容范围只能写在顶层 `engines.dsh` ``。
  - `rt8-shared-library-old-nested-zero-hits`：共享库注入旧 `dsh.engines` 后 RT-8 命中 0 条（共享库基线 RT-8 也 0 条）；还原后注入消息消失。
- 4.x RT-16 字段（定位 `packages/dsh-open-in-editor/package.json`，命中 RC=1；均为单条命中，无附带发布字段错误）：
  - `private` 假：`` R-1-CM-RT-16: `private` 必须为 true ``；缺失/坏 `description`：`` R-1-CM-RT-16: `description` 必须为非空字符串 ``；`license` 非 MIT：`` R-1-CM-RT-16: `license` 必须为 MIT ``。
  - `repository.url` 错：`` R-1-CM-RT-16: `repository.url` 必须为 git+https://github.com/heavenzhen999/dsh-plugins.git ``；`repository.directory` 错：`` R-1-CM-RT-16: `repository.directory` 必须为 packages/dsh-open-in-editor ``；`homepage` 非 https：`` R-1-CM-RT-16: `homepage` 必须为非空 https 地址 ``。
  - `keywords` 空：`` R-1-CM-RT-16: `keywords` 必须为非空字符串数组 ``；`publishConfig.access` 错：`` R-1-CM-RT-16: `publishConfig.access` 必须为 public ``；`publishConfig.registry` 错：`` R-1-CM-RT-16: `publishConfig.registry` 必须为 https://registry.npmjs.org/ ``。
  - `dsh.manifestVersion` 错：`` R-1-CM-RT-16: `dsh.manifestVersion` 必须为 1 ``；`dsh.client.platform` 错：`` R-1-CM-RT-16: `dsh.client.platform` 必须为 web ``；顶层 `icon` 缺失：`` R-1-CM-RT-16: `icon` 必须为非空字符串 ``。
  - `rt16-shared-private-false-only-one-hit`：`packages/dsh-plugin-shared/package.json: R-1-CM-RT-16: `private` 必须为 true`（仅此 1 条；共享库缺发布字段不报，基线 0 条）。
  - `rt16-valid-base-fields-zero-hits`：合法基座目标包 RT-16 命中 0 条；各场景还原后注入消息消失。
- 5.x RT-16 资产与根 LICENSE（命中 RC=1；`screenshots.json` 内容类定位 `packages/dsh-open-in-editor/screenshots.json`，缺失/字段/包根类定位 `packages/dsh-open-in-editor/package.json`）：
  - 图标：越界 `` R-1-CM-RT-16: `icon` 必须为包内相对路径（当前为 ../dsh-figma-mcp/package.json） ``；协议 URL 同上消息带 `https://github.com/heavenzhen999/dsh-plugins/raw/main/assets/icon.svg`；缺失文件 `` R-1-CM-RT-16: `icon` 指向的文件不存在（assets/missing.svg） ``；非法扩展名 `` R-1-CM-RT-16: `icon` 扩展名必须为 SVG / PNG / JPEG / WebP（assets/icon.txt） ``；超 256 KiB `` R-1-CM-RT-16: `icon` 文件不得超过 256 KiB（assets/icon-big.png） ``；未被 `files` 覆盖 `` R-1-CM-RT-16: `icon` 未被 `files` 覆盖（assets/icon.svg） ``；恰好 256 KiB 合法基座命中 0 条。
  - 包内 LICENSE / 包根：删 `LICENSE` 命中 `` R-1-CM-RT-16: 包根缺少 LICENSE 文件 ``；从 `files` 移除 `LICENSE` 命中 `` R-1-CM-RT-16: `files` 必须直接包含 LICENSE ``。
  - `screenshots.json`：缺失定位 `package.json` 命中 `` R-1-CM-RT-16: 缺少 screenshots.json 文件 ``；解析失败定位 `screenshots.json` 命中 `` R-1-CM-RT-16: `screenshots.json` 解析失败 ``（同次输出仍含其他包违规行，扫描未中断）；顶层形态错命中 `` R-1-CM-RT-16: `screenshots.json` 顶层必须为数组或 { screenshots: [...] } ``；0 条与 9 条命中 `` R-1-CM-RT-16: `screenshots.json` 条目数量必须为 1–8 ``；非字符串/空串命中 `` R-1-CM-RT-16: `screenshots.json` 第 1 条必须为非空字符串 ``；越界路径命中 `` R-1-CM-RT-16: `screenshots.json` 第 1 条相对路径必须位于包内（../dsh-figma-mcp/package.json） ``；不存在文件命中 `` R-1-CM-RT-16: `screenshots.json` 第 1 条指向的文件不存在（assets/missing.png） ``；非 GitHub https 命中 `` R-1-CM-RT-16: `screenshots.json` 第 1 条 URL 必须为 GitHub 托管的 https 地址（https://example.com/a.png） ``；合法 `{ screenshots: [...] }` 包裹形态命中 0 条。
  - 根 LICENSE：`rt16-root-LICENSE-missing-after-removal` 命中 `LICENSE: R-1-CM-RT-16: 仓库根缺少 LICENSE 文件`（`root` 段 RC=1）；恢复根 `LICENSE` 后 `root` 段 RC=0。
  - 全部资产场景每次注入后恢复基座，对应注入消息消失。

### 还原与工作区检查

- 脚本末尾 `RESTORE_EXACT=true (all touched package.json byte-identical to originals)`；`packages/dsh-open-in-editor` 下临时 `assets/`、`LICENSE`、`screenshots.json` 与根 `LICENSE`、`rt11-probe-4-1.tmp`、`rt11-probe-dir-4-1/a.txt` 均显示 `ABSENT`；临时搬移的 `locale/` 目录已移回原处；`git status --porcelain -- packages` 为空（`PKG_DIFF_RC=0`）。
- 最终 `git status --porcelain` 仅保留既有 `.kiro/steering/roadmap.md` 修改与未跟踪规格/计划目录（本任务回执所在 spec 目录），无注入残留、无脚本/条款文档改动、无提交。

### check-standards 与 check-repo spec 实际输出

- `node scripts/check-standards.mjs`：RC=0，输出 `check:standards通过（19 个族登记、146 条条款、31 条规则登记 / 31 条启用）`。
- `node scripts/check-repo.mjs spec`：RC=1，完整输出：
  - `.kiro/specs/20261216-plugin-publish-metadata/spec.json: -: 缺少 spec.json`
  - `check:repo失败（1 处）`
- 核对结论：该唯一违例属兄弟规格目录 `.kiro/specs/20261216-plugin-publish-metadata/`（当前仅有 `brief.md`、缺 `spec.json`），不在本任务边界内，未修改、移动或删除；本 spec `.kiro/specs/20261216-package-manifest-gates/` 无 spec 段违例。该外部前置记为 CONCERNS。
- 最终基线复跑 `node scripts/check-repo.mjs package-json root` 仍 RC=1（旧包未迁移产生的预期中间态违规），符合当前阶段说明；未运行 `pnpm check:all`。
