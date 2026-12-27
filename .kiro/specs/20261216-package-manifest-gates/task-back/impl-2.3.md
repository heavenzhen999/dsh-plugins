---
STATUS: READY_FOR_REVIEW
TASK: 2.3
RC: 1
EVIDENCE: task-back/impl-2.3.md
---

## 变更摘要

- 仅改 `scripts/check-repo.mjs`：新增局部常量 `PUBLISH_REPOSITORY_URL`、`PUBLISH_LICENSE`、`PUBLISH_NPM_REGISTRY`。
- 新增不导出的 `checkPublishManifest(pkg, json, file)`，在 `checkPackageJson()` 遍历包时调用；共享库只校验 `private === true` 后返回，非共享包校验 `private`、`description`、`license`、`repository.url`、`repository.directory`、`homepage`、`keywords`、`publishConfig.access`、`publishConfig.registry`、`dsh.manifestVersion`、`dsh.client.platform` 与顶层 `icon`。
- 所有违规通过 `add('R-1-CM-RT-16', file, 消息)` 定位到 `packages/<pkg.dir>/package.json`；未实现 2.4 的图标文件/路径/大小/`files` 覆盖与资产校验，未改其他函数与文档。
- 主验证 `node scripts/check-repo.mjs package-json` RC=1（预期中间态）：94 处 = 8 条 `R-1-CM-RT-2` + 16 条 `R-1-CM-RT-8` + 70 条 `R-1-CM-RT-16`（8 个旧包命中，共享库 0 条）；由 `20261216-plugin-publish-metadata` 承接，未改 `packages/**`。
- 注入验证 26 场景：实现前 RED 24 失败；实现后 GREEN 全 PASS（含共享库只对 `private` 报错、合法值下对应消息消失）；逐场景以原始字节还原，`git status --porcelain -- packages` 为空，无注入残留。
- 未运行 `pnpm check:all`；未改 docs / tasks.md；未创建提交。

## 证据明细

命令原始输出落盘：`task-back/impl-2.3.log`（不提交）。

- 主验证（`node scripts/check-repo.mjs package-json`）：RC=1，输出 95 行（94 条违规 + 末行汇总）；按条款计数 `R-1-CM-RT-16` 70、`R-1-CM-RT-2` 8、`R-1-CM-RT-8` 16；`R-1-CM-RT-16` 覆盖 `dsh-cost-panel` 9、`dsh-figma-mcp` 8、`dsh-git-worktree` 9、`dsh-open-design-mcp` 8、`dsh-open-in-editor` 9、`dsh-prompt-hub` 9、`dsh-session-notification` 9、`dsh-ui-plus` 9 条；`dsh-plugin-shared` 0 条。旧包缺发布字段命中属预期中间态。
- 注入基础：以 `packages/dsh-open-in-editor/package.json` 临时补齐合法发布字段作 `valid-base`（`hits=0`），逐场景只注入单个缺字段/错值；共享库场景以 `packages/dsh-plugin-shared/package.json` 的 `private: true` 为基线。
- RED（实现前，`node /tmp/verify-2-3.mjs` RC=1）：`SCENARIOS=26 FAILURES=24`；除 `valid-base` 与 `shared-no-publish-fields` 外，所有注入场景均 `hits=0`，功能缺失。
- GREEN（实现后，同一注入脚本 RC=0，`SCENARIOS=26 FAILURES=0`）各场景实际命中消息：
  - `valid-base`: 0 条。
  - `private-false`: `` `private` 必须为 true ``。
  - `description-missing`: `` `description` 必须为非空字符串 ``。
  - `description-empty`: `` `description` 必须为非空字符串 ``。
  - `license-non-mit`: `` `license` 必须为 MIT ``。
  - `repository-url-missing`: `` `repository.url` 必须为 git+https://github.com/heavenzhen999/dsh-plugins.git ``。
  - `repository-url-wrong`: `` `repository.url` 必须为 git+https://github.com/heavenzhen999/dsh-plugins.git ``。
  - `repository-directory-missing`: `` `repository.directory` 必须为 packages/dsh-open-in-editor ``。
  - `repository-directory-wrong`: `` `repository.directory` 必须为 packages/dsh-open-in-editor ``。
  - `homepage-missing`: `` `homepage` 必须为非空 https 地址 ``。
  - `homepage-non-https`: `` `homepage` 必须为非空 https 地址 ``。
  - `keywords-missing`: `` `keywords` 必须为非空字符串数组 ``。
  - `keywords-empty`: `` `keywords` 必须为非空字符串数组 ``。
  - `keywords-bad-element`: `` `keywords` 必须为非空字符串数组 ``。
  - `publishConfig-access-missing`: `` `publishConfig.access` 必须为 public ``。
  - `publishConfig-access-wrong`: `` `publishConfig.access` 必须为 public ``。
  - `publishConfig-registry-missing`: `` `publishConfig.registry` 必须为 https://registry.npmjs.org/ ``。
  - `publishConfig-registry-wrong`: `` `publishConfig.registry` 必须为 https://registry.npmjs.org/ ``。
  - `manifestVersion-missing`: `` `dsh.manifestVersion` 必须为 1 ``。
  - `manifestVersion-wrong`: `` `dsh.manifestVersion` 必须为 1 ``。
  - `platform-missing`: `` `dsh.client.platform` 必须为 web ``。
  - `platform-wrong`: `` `dsh.client.platform` 必须为 web ``。
  - `icon-missing`: `` `icon` 必须为非空字符串 ``。
  - `icon-empty`: `` `icon` 必须为非空字符串 ``。
  - `shared-no-publish-fields`: 0 条（共享库不缺发布字段不报）。
  - `shared-private-false`: `` `private` 必须为 true ``（仅此 1 条）。
- 还原结果：注入脚本在 `try/finally` 中写回两个包文件的原始字节，逐场景切换时每个场景均从原字节派生并独立复位；执行后 `git status --porcelain -- packages` 为空，仓库无注入残留。
