---
STATUS: READY_FOR_REVIEW
TASK: 2.2
RC: 0
EVIDENCE: task-back/impl-2.2.md
---

## 变更摘要
- 在 `scripts/check-repo.mjs` 的 `docs` 段新增成对双语判定 helpers 与 `checkReadmePair()`：仅由对应 `README.en.md` 是否存在触发，覆盖根 README 与全部包（`kind` 取 `pkg.isShared ? 'shared' : 'plugin'`，根为 `root`）。
- 缺默认中文时只报 `R-1-CM-DOC-10`（文件指向英文路径，消息 `README.en.md 存在但缺少默认中文 README.md`）并停止成对比较。
- 成对时校验顶部精确切换行、1–6 级标题深度序列与顺序、围栏代码块数量/info string/正文逐字一致（先统一 CRLF，解析忽略围栏内 `#` 行）。
- 包成对时用既有 `DOC_VERSION_BLOCKQUOTE` 取中文版本，仅解析英文 `> Current version: **vX**`，缺失/格式不符/与中文不一致报 `R-1-CM-DOC-10`；中文版本违规不重复报，仍归 `R-2-CM-DEP-2`。
- 未实现目标骨架、旧骨架分支重写、`checkDocRefs`/`checkCoordinates()` 调用面扩展与白名单修改；机器解析函数与 `checkDeps()` 未改。

## 证据明细
- RED_PHASE_OUTPUT: not-applicable（静态门禁脚本无单测框架；按任务要求以临时注入验证，未新增测试文件）。
- 变更范围：`git status --short` 仅 `M scripts/check-repo.mjs`；未改其他跟踪文件，未提交。
- `node scripts/check-repo.mjs docs`：RC=0，输出 `check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`；日志 `task-back/impl-2.2-docs.log`。
- `pnpm lint`：RC=0；日志 `task-back/impl-2.2-lint.log`。
- `pnpm fmt:check`：RC=0（先对修改文件执行 `pnpm exec oxfmt scripts/check-repo.mjs` 修正格式）；日志 `task-back/impl-2.2-fmt.log`。
- 临时注入（包 `dsh-cost-panel` 与根 README，注入后均已还原；完整输出 `task-back/impl-2.2-inject.log`）：
  - 成对基线（补切换行与英文版本）：包、根均 RC=0。
  - 包缺英文切换行：RC=1，1 条 `packages/dsh-cost-panel/README.en.md: R-1-CM-DOC-10: 缺少切换行（期望精确文本：[简体中文](README.md) | English）`。
  - 包英文多一个二级标题：RC=1，1 条 `packages/dsh-cost-panel/README.en.md:209: R-1-CM-DOC-10: README.en.md 的标题层级序列与 README.md 不一致`。
  - 包英文代码块语言标记改动：RC=1，1 条 `packages/dsh-cost-panel/README.en.md:20: R-1-CM-DOC-10: README.en.md 的围栏代码块与 README.md 不一致`。
  - 英文版本 blockquote 缺失 / 格式不符 / 与中文不一致：各 RC=1，各 1 条 `R-1-CM-DOC-10` 指向 `packages/dsh-cost-panel/README.en.md`（缺失无行号；格式与不一致定位第 3 行）。
  - 中文版本改错且英文与中文一致：`docs` 段 RC=0（该情形仍由 `R-2-CM-DEP-2` 负责，本条不重复报）。
  - 临时移除包中文 `README.md` 仅留英文：RC=1，`R-1-CM-DOC-10` 指向 `packages/dsh-cost-panel/README.en.md` 并报 `README.en.md 存在但缺少默认中文 README.md`；同时既有 `docs/limits/cost-panel.md:5` 的 `R-1-CM-DOC-8` 死链因中文文件暂缺附加命中（非本段新增逻辑）。
  - 根 README 最小英文镜像缺切换行且结构不一致：RC=1，3 条均指向 `README.en.md`（缺切换行、标题层级不一致、围栏代码块不一致）。
- 还原后：无临时 `README.en.md` 残留，`git status --short` 仅 `M scripts/check-repo.mjs`，`node scripts/check-repo.mjs docs` RC=0。
