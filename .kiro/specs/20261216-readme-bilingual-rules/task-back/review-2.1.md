# 评审：任务 2.1（README 与白名单规则条款、标准索引与门禁登记）

- 评审结论：APPROVED
- 任务号：2.1
- 边界：`README Rule Definitions`
- 需求：7.1, 7.2, 7.6
- 依据：`~/.agents/skills/kiro-review/SKILL.md`、`~/.agents/skills/kiro-impl/templates/reviewer-prompt.md`（已加载 `session-hygiene`、`kiro-heaven-custom`、`kiro-review`）

## 机械检查

- 改动面（`git status --porcelain` / `git diff --stat`）：已跟踪改动恰为 4 个规则/门禁文档文件，未改动 `scripts/**`、任何 README、`packages/**`、`docs/limits/**`、`docs/plans/**`、`tasks.md`；未提交（HEAD 仍为基线 `b5334fde`）。`impl-2.1.md` 为未跟踪回执。
  - `docs/standards/1-common-注释与文档.md`（+约 35 行）
  - `docs/standards/1-common-工程基线.md`（+约 12 行）
  - `docs/standards/README.md`（1 行索引）
  - `docs/门禁规范.md`（1 行登记）
- 全量门禁：`pnpm check:all` → RC=0，输出 `check:all 通过（9 项）`（lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build 全绿）。
- 任务验收命令：`node scripts/check-standards.mjs` → RC=0（`19 个族登记、146 条条款、31 条规则登记 / 31 条启用`）；`node scripts/check-repo.mjs docs coordinates root package-json` → RC=0（`扫描 4 段 / 9 包`）。
- 门禁步骤数：`node --input-type=module -e "import { STEPS } from './scripts/lib/gates.mjs'; console.log(STEPS.length)"` → `9`；`scripts/lib/gates.mjs` 未改动。
- 占位标记：改动文件中无新增 `TBD` / `TODO` / `FIXME` / `HACK` / `XXX`（命中均为既有条款正文中的字面描述）。
- 密钥：无硬编码密钥/凭据。
- 负例复验行：六条条款（`R-1-CM-DOC-2` / `-5` / `-8` / `-10`、`R-1-CM-RT-10` / `-11`）各恰有一行 `**负例复验**：未复核——注入：...`；既有条款的旧回执以 `上轮回执：已复核——...` 保留在同一行内，未另起同名行。

## 内容核对（对照 tasks.md 2.1 / requirements / design）

- `R-1-CM-DOC-5`：改写为插件包成对骨架、共享库成对骨架、存量单语兼容三支与根 README 边界。插件包 H2 顺序与必备/可省略节、英文映射、定位段（首个 H2 前 H1 + 非切换行正文）、`已知限制` / `Known limitations` 节内相对链接 `docs/limits/<pkg>.md`、共享库专属 `消费方式` / `设计约束` 与 `docs/limits/plugin-shared.md`、存量四节（安装/开发/功能/其他）+ limits、成对后不得回退、兼容只由 `README.en.md` 不存在触发且禁止豁免列表——均与 requirements 3.x–5.x 及 design `README Rule Definitions` 一致。判定方式写明由 `scripts/check-repo.mjs docs` 判、链接按 `posix.normalize(posix.dirname(readme), target)` 解析（禁止全文包含）。
- `R-1-CM-DOC-10`：默认中文 + 英文镜像、缺英文侧缺中文文件报错（消息与报告文件口径同 design Error Handling 表）、顶部精确切换文本与 position（首个 H2 前）、标题 1–6 级深度序列一致（忽略围栏内 `#`）、围栏代码块数量/info/正文一致（仅 CRLF→LF）、包版本 blockquote 分工（英文 `> Current version: **vX**` 缺失/格式/与中文不一致报本条；中文与 `package.json` 不一致仍归 `R-2-CM-DEP-2`）、成对文件既有文档与坐标检查扩展、根 README 成对与边界、存量不触发、中文 `README.md` 为唯一机器解析源（`R-2-CM-PKG-4` / `R-2-CM-SHARE-4`）——覆盖 requirements 1.x、2.x、6.x、7.1。
- `R-1-CM-DOC-2` / `R-1-CM-DOC-8`：判定方式分别补写成对时包 `README.en.md` 进入坐标/引用判定面、根 README 成对时的检查范围（根不进坐标面、不加裸路径面），与 design `Document Check Face Extension` 一致。
- `R-1-CM-RT-10` / `R-1-CM-RT-11`：仅把 `README.en.md` 加入包 `files` 与仓库根允许集并写明不属该两条判定面（内容与成对性归 `R-1-CM-DOC-5` / `-10`），未改其他允许项、判定口径或报错形态；`R-1-CM-RT-` 索引区间与门禁归属未改。二次修订沿用仓库既有 `（…本轮修订；原口径：…）` 追加写法（同 `2-client-配置页形态.md` 惯例）。
- 索引与登记：`docs/standards/README.md` 的 `R-1-CM-DOC-` 行区间更新为 `R-1-CM-DOC-1` – `R-1-CM-DOC-10` 并补双语约定描述；`docs/门禁规范.md` 的 `R-1-CM-DOC-` 行更新落地状态与 `R-1-CM-DOC-10` 登记，注明接入既有 `docs` / `coordinates` 段、不新增步骤。
- 范围确认：未触碰任何 README、`packages/**`（含实际 `package.json` / `files`）、`docs/limits/**`、`docs/plans/**`、`tasks.md`；本任务未单独提交，符合「2.1 不在 2.2–2.5 与 3.5 完成前单独提交」的计划；按用户说明，负例复验暂置 `未复核——注入`、判据实现由 2.2–2.5 承担、状态翻转由 3.5 承担，不按缺陷处理。

## 发现

1. [Suggestion] `docs/standards/1-common-注释与文档.md` `R-1-CM-DOC-5` 第 1 项括注「（8 个插件包存在 `README.en.md` 且 `README.md` 同在）」在规范正文写死了包数量 8；虽然 requirements 3.1 同用该表述、且判定方式已写明「分支只由包内 `README.en.md` 是否存在触发」，日后增删插件包时此括注会失真，建议收口为「（插件包存在 …）」。非阻断。
2. [Suggestion] 同文件 `R-1-CM-DOC-10` 开头「按 `README.md` / `README.en.md` 成对，规则如下，缺一即违规」中「缺一」易被读成「缺英文文件即违规」，与第 5 项存量兼容及判定方式「以对应 `README.en.md` 是否存在为唯一模式开关」存在字面张力；第 1、5 项与判定方式已消除歧义，建议改为「违反任一项即违规」以杜绝误读。非阻断。
3. [FYI] 负例复验行均按 `未复核——注入：<配方>；上轮回执：已复核——…` 形态落盘，与 `docs/规范维护.md` §1.4-4 的行首状态词两态与历史回执标注一致；后续 3.5 翻转时可直接沿用此结构。

## 机械检查汇总

- Tests: PASS（`pnpm check:all` 9/9，RC=0）
- TBD/TODO grep: CLEAN（无新增占位标记）
- Secrets grep: CLEAN
- Static checks: PASS（check:standards / check-repo 全段）
- Boundary: WITHIN（4 个规则/门禁文档文件）
- Boundary audit: CLEAN
- RED phase: N/A（规则/文档任务）
