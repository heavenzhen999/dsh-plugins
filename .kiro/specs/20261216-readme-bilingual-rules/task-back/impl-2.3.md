---
STATUS: READY_FOR_REVIEW
TASK: 2.3
RC: 0
EVIDENCE: task-back/impl-2.3.md
---

## 变更摘要
- 在 `scripts/check-repo.mjs` 的 `docs` 段新增 `PLUGIN_README_SKELETON` / `SHARED_README_SKELETON` 目标骨架常量与 `checkReadmePreamble()`、`readmeH2Section()`、`limitsLinkInSection()`、`checkReadmeSkeleton()`、`checkPluginSkeleton()`、`checkSharedSkeleton()`；分支只由包内 `README.en.md` 是否存在触发。
- 成对时校验中英两份 README：首个二级标题前的一级标题与定位段（移除一级标题、切换行与空白行后至少一行非空正文），二级节只允许目标骨架所列、按序且不重复，必备节齐全（插件包 `安装`/`功能`/`已知限制`/`开发`，共享库再加 `消费方式`/`设计约束`，英文一一对应），`已知限制` / `Known limitations` 节正文内须含相对链接且按 `posix.normalize(posix.join(posix.dirname(readme), target))` 解析等于 `docs/limits/<short>.md`；解析忽略围栏代码块内部的标题与内容。
- 违规归 `R-1-CM-DOC-5` 并指向实际文件与行号（缺必备节无可定位行号时省略行号）；根 README 不进入骨架与定位段判定。
- 存量分支（无 `README.en.md`）保持旧四节（`安装`/`开发`/`功能`/`其他`）与全文 `docs/limits/<short>.md` 字符串检查及原消息不变；存在 `README.en.md` 时不再走旧分支。
- 未改 `checkDocRefs` 调用面、`checkCoordinates()` targets、白名单、机器解析函数、`checkDeps()` 与 `R-2-CM-DEP-2`；未改其他文件，未提交。

## 证据明细
- RED_PHASE_OUTPUT: not-applicable（静态门禁脚本无单测框架；按任务要求以临时注入验证，未新增测试文件）。
- 变更范围：`git status --short` 仅 `M scripts/check-repo.mjs`；未改其他跟踪文件，未提交；临时 `README.en.md` 均不存在。
- `node scripts/check-repo.mjs docs`：RC=0，输出 `check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`；日志 `task-back/impl-2.3-docs.log`。
- `node scripts/check-repo.mjs`（全段）：RC=0，`check:repo通过（扫描 25 段 / 9 包（插件包 8 + 源码直出共享库 1））`；日志 `task-back/impl-2.3-check-repo.log`。
- `pnpm lint`：RC=0；日志 `task-back/impl-2.3-lint.log`。
- `pnpm fmt:check`：RC=0（`All matched files use the correct format.`）；日志 `task-back/impl-2.3-fmt.log`。
- 临时注入（每次注入后均还原；完整输出 `task-back/impl-2.3-inject.log`）：
  - 插件包 `dsh-cost-panel` 成对且保留旧四节（临时为中英补切换行与英文版本 blockquote）：RC=1，8 条 `R-1-CM-DOC-5`，同时指向 `packages/dsh-cost-panel/README.md` 与 `packages/dsh-cost-panel/README.en.md`，含顺序不符（如 `packages/dsh-cost-panel/README.md:55: R-1-CM-DOC-5: 二级标题顺序不符：「## 功能」应位于「## 开发」之前`）、骨架外二级标题（`:141` `骨架外二级标题「## /host 说明」`）、缺必备节（`缺必备二级节「## 已知限制」` / `缺必备二级节「## Known limitations」`），验证成对后不回退旧骨架兼容。
  - 插件包成对最小目标骨架（省略可选 `配置` / `其他`）：RC=0。
  - 插件包成对缺定位段 / 缺 H1：RC=1，`packages/dsh-cost-panel/README.md:4: R-1-CM-DOC-5: 首个二级标题前缺少定位段（除语言切换行外至少一段非空正文）` 与 `packages/dsh-cost-panel/README.en.md:7: R-1-CM-DOC-5: 首个二级标题前缺少一级标题`（另命中 1 条标题层级不一致的 `R-1-CM-DOC-10`，属框架注入形态）。
  - 插件包成对 `已知限制` 节缺 limits 链接：RC=1，`packages/dsh-cost-panel/README.md:16: R-1-CM-DOC-5: 「## 已知限制」节内缺少指向 docs/limits/cost-panel.md 的相对链接`。
  - 共享库 `dsh-plugin-shared` 成对最小目标骨架（含 `消费方式`/`设计约束`/`Usage`/`Design constraints` 与 limits 链接，省略可选 `其他`）：RC=0。
  - 共享库成对 `已知限制` / `Known limitations` 节缺 limits 链接：RC=1，2 条分别指向 `packages/dsh-plugin-shared/README.md:25` 与 `packages/dsh-plugin-shared/README.en.md:25`，均指明期望 `docs/limits/plugin-shared.md`。
  - 根 README 临时成对（保留 `## 包清单` / `## 跨包契约：配置页（整包配置槽）` 等自定义二级标题，补切换行与同构英文镜像）：RC=0，无 `R-1-CM-DOC-5` 条目。
  - 全部临时 `README.en.md` 移除并还原被改文件后：`node scripts/check-repo.mjs docs` RC=0，`git status --short` 仅 `M scripts/check-repo.mjs`，无注入残留。
