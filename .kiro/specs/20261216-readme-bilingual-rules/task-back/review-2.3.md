# 评审：任务 2.3（实现目标骨架判定与存量兼容分支）

- 评审结论：APPROVED
- 任务号：2.3
- 边界：`Bilingual README Validator`
- 依赖：2.2
- 需求：3.1, 3.2, 3.3, 3.4, 3.5, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 5.1, 5.2, 5.3
- 依据：`~/.agents/skills/kiro-review/SKILL.md`、`~/.agents/skills/kiro-impl/templates/reviewer-prompt.md`（已加载 `session-hygiene`、`kiro-heaven-custom`、`kiro-review`）

## 机械检查

- 改动面：`git status --short` 仅 `M scripts/check-repo.mjs` 跟踪文件（diff +208/-16，全部位于 README 骨架 helper 与 `checkDocs()` 分支）；`task-back/impl-2.3.md`、`task-back/review-2.3.md` 为未跟踪回执；未提交。独立注入全部还原后 `git diff` 与初始 diff 逐字一致（`cmp` 相同），无临时 `README.en.md` 残留。
- 基线：`node scripts/check-repo.mjs docs` → RC=0；`node scripts/check-repo.mjs` → RC=0（`扫描 25 段 / 9 包`）；`node scripts/check-standards.mjs` → RC=0。
- 静态检查：`pnpm lint` → RC=0；`pnpm fmt:check` → RC=0。
- 占位标记：改动行无 `TBD` / `TODO` / `FIXME` / `HACK` / `XXX`；无硬编码密钥/凭据。
- 独立注入复跑（包 `dsh-cost-panel`、共享库 `dsh-plugin-shared`、根 README，逐项完整还原，共 18 项）：
  - 无 `README.en.md` 存量基线 → RC=0、`R-1-CM-DOC-5` 零条目（5.1）。
  - 插件包临时成对且沿用旧四节（`/host 说明` 等）→ RC=1，14 条 `R-1-CM-DOC-5` 同时指向 `README.md` 与 `README.en.md`，含缺 `## 已知限制`、骨架外标题、顺序不符（功能/配置应在开发之前）；未出现旧骨架的 `缺「## 其他」节` 或 `「其他」节未链接` 消息（3.1–3.5、5.2）。
  - 插件包成对最小目标骨架（省略可选 `配置`/`其他`，中英标题顺序对应、`已知限制` 节内 `../../docs/limits/cost-panel.md`）→ RC=0、零 `R-1-CM-DOC-5`（3.2–3.4）。
  - 共享库成对最小目标骨架（含 `消费方式`/`设计约束` 与 `../../docs/limits/plugin-shared.md`）→ RC=0；仅中文 `已知限制` 缺 limits 链接 → RC=1，指向 `packages/dsh-plugin-shared/README.md:23` 并指明期望 `docs/limits/plugin-shared.md`（4.1–4.5）。
  - 根 README 临时成对并保留自定义二级节（`包清单` / `自定义二级节` / `另一自定义节`）→ RC=0、零 `R-1-CM-DOC-5`（4.6）。
  - 缺定位段（无版本 blockquote 的成对最小件）→ RC=1，`packages/dsh-cost-panel/README.md:5: R-1-CM-DOC-5: 首个二级标题前缺少定位段`；缺一级标题（中英同时删）→ 两份各 1 条 `首个二级标题前缺少一级标题`（3.1、4.1）。
  - limits 链接校验：移到 `## 其他` 节 / 仅写纯文本 `docs/limits/cost-panel.md` / 相对层级写成 `../../../docs/limits/...` → 均 RC=1 报已知限制节缺链接；带 `#anchor` 的相对链接 → RC=0（3.4、4.4）。
  - 二级节乱序（功能先于安装）→ RC=1 且消息定位到 `README.md:13`；额外 `## /host 说明` → 中英各报 `骨架外二级标题` 并带行号；中英同删 `## 开发`/`## Development` → 各报 `缺必备二级节`（无行号，不可定位场景）。
  - 仅放 `README.en.md` 而移走中文 `README.md` → RC=1 仅 1 条 `R-1-CM-DOC-10` 缺默认中文，`R-1-CM-DOC-5` 零条目且脚本不崩溃。
  - 存量包旧分支独立验证：去掉句尾 `docs/limits/cost-panel.md` 引用 → 报 `「其他」节未链接 docs/limits/cost-panel.md`；改标题 `## 其他` → 报 `缺「## 其他」节`，消息与旧口径一致（5.1）。
  - 成对 README 的围栏代码块内写 `## /host 说明` → 不计入二级标题（仅因中英围栏正文不同命中 `R-1-CM-DOC-10`），`R-1-CM-DOC-5` 零条目（解析忽略围栏）。
- RED 阶段：`RED_PHASE_OUTPUT: not-applicable` 已写明理由（静态门禁脚本无单测框架，按任务验收采用临时注入），且注入矩阵已独立复跑，视为 VERIFIED。

## 内容核对（tasks.md 2.3 / requirements 3–5 / design）

- 选择器：兼容分支只由包内 `fileExists(packages/<dir>/README.en.md)` 触发，无包名/日期/包数量豁免；根 README 只调用 `checkReadmePair({ kind: 'root' })`，不进入 `checkPluginSkeleton` / `checkSharedSkeleton` 与旧四节循环（5.3、4.6）。
- 双骨架常量：`PLUGIN_README_SKELETON`（中 `安装/功能/配置/已知限制/开发/其他`，必备 `安装/功能/已知限制/开发`；英 `Installation/Features/Configuration/Known limitations/Development/Other`）与 `SHARED_README_SKELETON`（中 `安装/功能/消费方式/设计约束/已知限制/开发/其他`，必备除 `其他` 外全部；英 `Installation/Features/Usage/Design constraints/Known limitations/Development/Other`）逐项对齐 R-1-CM-DOC-5 第 1/2 项与 design Service Interface（3.2–3.3、4.2–4.3）。
- 定位段：`checkReadmePreamble()` 以首个 H2 为界，要求此前存在 H1，且 `parseReadme()` 前言（已排除围栏与标题行）移除精确切换行与空白行后仍有非空行；两份 README 都判（3.1、4.1）。
- 二级节：仅取 `depth === 2`；骨架外标题逐条带行号报 `骨架外二级标题`；重复节报 `二级节…重复出现`；乱序报 `二级标题顺序不符：…应位于…之前`；必备节缺失逐条报 `缺必备二级节`；顺序/必备/额外/重复分别检查并给可定位消息，符合 design Implementation Notes（3.2、3.3、3.5、4.2、4.3、4.5）。
- limits 链接：`readmeH2Section()` 按节取正文到下一个 H1/H2 为止并跳过围栏内部；`limitsLinkInSection()` 仅解析节内 Markdown 相对链接，跳过绝对路径与协议，按 `posix.normalize(posix.join(posix.dirname(readme), target))` 与 `docs/limits/${pkg.short}.md` 比较，未做全文字符串包含；插件包与共享库的 `short` 分别得到 `cost-panel` / `plugin-shared`；中英两份均判（3.4、4.4；clause 判定方式①）。
- 存量分支：无英文文件时保留旧四节（`README_SECTIONS = ['安装','开发','功能','其他']`）正则检查与全文 `docs/limits/<short>.md` 字符串检查，消息逐字不变；`README.en.md` 存在时整段 `else if` 不再执行，成对后不得回退旧骨架（5.1、5.2；design Error Handling 表）。
- 边界：未改 `checkReadmePair()` 本体、`checkDocRefs()` 调用面（仅保留中文 README 原调用）、`checkCoordinates()` targets、`root` / `package-json` 白名单、机器解析函数、`checkDeps()` / `R-2-CM-DEP-2`、`tasks.md`；新增 helper 全部留在 `scripts/check-repo.mjs` 文档检查区，无新文件、无新导出、无新依赖，违规统一经既有 `add()` / `report()` 且渲染为 `<文件>: <条款>: <消息>`（2.4、2.5、3.5 回填不属本任务）。
- 不变量：`R-1-CM-DOC-10` 与 `R-1-CM-DOC-5` 各错误分别归属；成对时两文件路径分别上报，不把英文违规记到中文文件；无英文文件时不调用骨架组件。

## 发现

1. [Suggestion] 定位段判定将版本 blockquote 计作非空正文：`checkReadmePreamble()` 仅过滤空白与精确切换行，成对包 README 若保留 `> Current version: **vX**` 但删除定位段，前言仍有非空行，实测不报缺定位段；只有同时无版本 blockquote 时才命中。该行为与 design「移除一级标题、语言切换行与空白行」的机械口径及需求 3.1/4.1 的「除语言切换行之外至少一段非空正文」字面一致，且实际成对包 README 按 2.5 必带版本 blockquote，使「缺定位段」负例在合规成对文件上不易触发。非阻断，建议后续若确需把版本行排除在定位段之外，在 spec/design 层明确并同步判据。
2. [Suggestion] limits 链接解析只接受 `](target)` 基本形态：Markdown 合法尖括号目的地 `](<../../docs/limits/cost-panel.md>)` 与带 title 的 `](target "title")` 不会匹配，实测前者报节内缺少链接。条款/设计与注入矩阵均使用普通相对链接形态，非阻断，记录为边界备注。

## 机械检查汇总

- Tests: PASS（`node scripts/check-repo.mjs docs` RC=0；全段 RC=0；`node scripts/check-standards.mjs` RC=0；`pnpm lint` RC=0；`pnpm fmt:check` RC=0；18 项独立注入全部符合预期并完整还原）
- TBD/TODO grep: CLEAN
- Secrets grep: CLEAN
- Static checks: PASS
- Boundary: WITHIN（仅 `scripts/check-repo.mjs`）
- Boundary audit: CLEAN
- RED phase: VERIFIED（not-applicable 理由成立 + 独立复现注入证据）
