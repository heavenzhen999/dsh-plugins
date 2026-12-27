---
STATUS: READY_FOR_REVIEW
TASK: 2.4
RC: 0
EVIDENCE: node scripts/check-repo.mjs package-json root → RC=0（check:repo通过，扫描 2 段 / 9 包）；RED 基线 RC=1 共 103 行违规（impl-2.4-red.log），GREEN 日志 impl-2.4-green.log；8 包字段/文件断言脚本全通过（各包 OK）
---

# 任务 2.4 实现回执

## 变更摘要

- 按 `design.md` Data Models → Package Manifest Contract 的公共字段表与逐包文案/关键词表（表内容由脚本直接从 design.md 解析，避免手抄偏差），就地改写 8 个非共享插件包的 `package.json`：
  `dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-design-mcp`、`dsh-open-in-editor`、`dsh-prompt-hub`、`dsh-session-notification`、`dsh-ui-plus`。
- 每包变更：
  - 保持 `private: true`；`license` 设为 `"MIT"`；`description` 设为逐包文案表英文句；`keywords` 设为逐包关键词表数组。
  - `repository` 设为 `{ type: "git", url: "git+https://github.com/heavenzhen999/dsh-plugins.git", directory: "packages/<pkg>" }`；新增 `homepage`（`https://github.com/heavenzhen999/dsh-plugins/tree/master/packages/<pkg>#readme`）、`publishConfig`（`access: "public"`, `registry: "https://registry.npmjs.org/"`）、顶层 `icon: "./icon.svg"`。
  - `engines` 保留既有 `node`，新增顶层 `engines.dsh: ">=0.2.2-rc.2 <0.3.0"`；删除 `dsh.engines`；`dsh` 内新增 `manifestVersion: 1`（位于 `dsh` 首位）。
  - `exports` 删除 `./src/*`，保留 `.`、`./client`、`./locale/*.json`、`./package.json` 不改动。
  - `files` 保留原条目及原顺序，末尾追加 `LICENSE`、`icon.svg`、`screenshots.json`、`assets`；`dsh-session-notification` 既有 `assets` 保留原位，仅追加前三项，无重复。
  - 保留 `name`、`version`、`type`、`main`、`types`、`scripts`、`dependencies`、`devDependencies`、`peerDependencies`、`dsh.bundle`、`dsh.client`、`engines.node` 原值（断言与 HEAD 逐字段相等）。
- 未改动 `packages/dsh-plugin-shared`、README、locale、测试、规则面与 `tasks.md`；未创建提交。

## 证据明细

- RED 基线（实现前）：`node scripts/check-repo.mjs package-json root` → RC=1，103 行违规（`R-1-CM-RT-2` 多用 `./src/*`，`R-1-CM-RT-16` 的 license/repository/homepage/keywords/publishConfig/manifestVersion/icon/files LICENSE 等），全文见同目录 `impl-2.4-red.log`。
- GREEN 验证（实现后）：`node scripts/check-repo.mjs package-json root` → RC=0，输出 `check:repo通过（扫描 2 段 / 9 包（插件包 8 + 源码直出共享库 1））`，见 `impl-2.4-green.log`。
- 字段断言脚本（遍历 `packages/dsh-*` 排除 `dsh-plugin-shared`）：逐包验证 `private === true`、`license === "MIT"`、`repository.url/directory`、`homepage`、非空 `keywords`、`publishConfig`、顶层 `engines.dsh` 与 `engines.node`、`dsh.manifestVersion === 1`、`dsh.engines` 不存在、`dsh.client.platform === "web"`、`./src/*` 已删且必需 exports 键齐全、`icon === "./icon.svg"`、`files` 含 `LICENSE/icon.svg/screenshots.json/assets/lib/locale/cordis.patch.yml/README.md`（`dsh-figma-mcp` 另含 `SKILL.md`）且无 `src`/`tests`、`files` 无重复项；全部 8 包打印 `OK`。
- 引用文件存在性断言：8 包每个 `files` 条目均在包目录内真实存在；`LICENSE`、`icon.svg`、`screenshots.json`、`assets/screenshots/overview.png` 均为包内文件；`screenshots.json` 解析为 `{ "screenshots": ["assets/screenshots/overview.png"] }`。
- 文案/关键词一致性断言：从 `design.md` 逐包文案与关键词表解析后，与 8 包 `package.json` 的 `description`、`keywords` 逐字比对通过；`name`、`version`、`type`、`main`、`types`、`scripts`、依赖字段、`dsh.bundle`、`dsh.client`、`private` 与 `git show HEAD:packages/<pkg>/package.json` 逐字段相等。
- 范围检查：`git status --short | grep -v '^??'` 仅显示 8 个 `M packages/<pkg>/package.json`；`git diff --stat` 为 8 files changed, 197 insertions(+), 62 deletions(-)。
