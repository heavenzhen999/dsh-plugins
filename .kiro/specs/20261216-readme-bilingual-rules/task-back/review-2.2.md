# 评审：任务 2.2（实现成对双语与一致性判定）

- 评审结论：APPROVED
- 任务号：2.2
- 边界：`Bilingual README Validator`
- 依赖：2.1
- 需求：1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6
- 依据：`~/.agents/skills/kiro-review/SKILL.md`、`~/.agents/skills/kiro-impl/templates/reviewer-prompt.md`（已加载 `session-hygiene`、`kiro-heaven-custom`、`kiro-review`）

## 机械检查

- 改动面：`git diff HEAD --stat` 仅 `scripts/check-repo.mjs`（+175 行），无其他跟踪文件改动；`task-back/impl-2.2.md` 为未跟踪回执；未提交（HEAD 为 `e9902d15`）。独立注入测试全部还原后 `git diff` 与初始 diff 逐字一致，工作区无 `README.en.md` 残留。
- 基线：`node scripts/check-repo.mjs docs` → RC=0（`扫描 1 段 / 9 包`）；全段 `node scripts/check-repo.mjs` → RC=0（`扫描 25 段 / 9 包`）；`docs coordinates root package-json packages shared` → RC=0（`扫描 6 段 / 9 包`）。
- 静态检查：`pnpm lint` → RC=0；`pnpm fmt:check` → RC=0。
- 占位标记：改动行无 `TBD` / `TODO` / `FIXME` / `HACK` / `XXX`；无硬编码密钥/凭据。
- 独立注入复跑（包 `dsh-cost-panel` 与根 README，每项还原，18/18 符合预期）：
  - 成对基线（中英各补顶部切换行 + 英文 `> Current version: **vX**` 与中文一致）→ RC=0；改 CRLF 行尾 → RC=0（需求 2.3 换行归一）。
  - 缺英文切换行 → RC=1，`packages/dsh-cost-panel/README.en.md: R-1-CM-DOC-10: 缺少切换行（期望精确文本：[简体中文](README.md) | English）`；中英方向互换 → 两个文件各 1 条；切换行放在首个 H2 之后 → 两个文件各 1 条（需求 1.3–1.5、2.2）。
  - 英文版本 blockquote 缺失 / 格式不符（`> Current version: v0.16.0`）/ 与中文不一致（`v9.9.9` vs `v0.16.0`）→ 各 1 条 `R-1-CM-DOC-10` 指向 `README.en.md`，格式错误与不一致带行号 3（需求 2.5–2.6）。
  - 中文版本改错且英文与中文一致 → `docs` 段 RC=0 无 `R-1-CM-DOC-10`；`deps` 段 RC=1 仅由既有 `R-2-CM-DEP-2` 指向 `packages/dsh-cost-panel/README.md`（版本分工正确）。
  - 英文多一个 `## Extra` → `README.en.md:209: R-1-CM-DOC-10: README.en.md 的标题层级序列与 README.md 不一致`；改围栏语言标记（`sh`→`bash`）或代码块正文 → `README.en.md:<行>: R-1-CM-DOC-10: README.en.md 的围栏代码块与 README.md 不一致`（需求 2.1–2.4）。
  - 临时移走包/根中文 `README.md` 仅留英文 → RC=1，`README.en.md 存在但缺少默认中文 README.md` 指向英文路径（需求 1.2）；同时既有 `docs/**`/包 README 指向被移走 `README.md` 的链接命中 `R-1-CM-DOC-8` 死链（包场景 1 条 `docs/limits/cost-panel.md:5`，根场景多条），属既有死链判据对被删文件的正确反应，非本任务缺陷。
  - 根 README 成对：基线 RC=0 且无 `R-1-CM-DOC-5`（自定义 H2 不套包骨架）；缺切换行 / 标题层级不一致 / 围栏代码块不一致均 RC=1 且 `R-1-CM-DOC-10` 指向 `README.en.md`（需求根 README 互链与一致性约束）。
- RED 阶段：`RED_PHASE_OUTPUT: not-applicable` 已写明理由（静态门禁脚本无单测框架，按任务验收采用临时注入），与任务 2.2 可观察完成口径一致且已独立复现，视为 VERIFIED。

## 内容核对（tasks.md 2.2 / requirements / design）

- 入口与触发：`checkDocs()` 仅在根 `README.en.md` 或包 `README.en.md` 存在时调用 `checkReadmePair()`；`kind` 由 `pkg.isShared ? 'shared' : 'plugin'` 与根 `'root'` 决定；无英文镜像时零行为变化（需求 1.6、5.1、5.3；design System Flows 第 1–2 行）。
- 缺默认中文：`README.en.md` 存在而 `README.md` 缺失时只报 `R-1-CM-DOC-10`（消息 `README.en.md 存在但缺少默认中文 README.md`，报告英文路径）并 `return`，不做需要两份文本的比较（需求 1.2；design Error Handling 表）。
- 切换行：在首个二级标题之前的正文区逐字匹配 `简体中文 | [English](README.en.md)` / `[简体中文](README.md) | English`；围栏内行与标题行不计入前言，缺失、错目标或方向写反均指向对应文件并给出期望精确文本（需求 1.3–1.5；clause `R-1-CM-DOC-10` 第 2 项与判定方式②）。
- 标题与代码块：`parseReadme()` 先统一 CRLF 为 LF，跳围栏内 `#` 行，仅比较 1–6 级深度序列；围栏 `info` 与正文逐字比较，其余空白不归一（需求 2.1–2.4；design Bilingual README Validator 职责与判定方式③）。
- 版本：`kind !== 'root'` 时仅解析英文 `> Current version: **vX**`，缺失/格式不符/与中文 `DOC_VERSION_BLOCKQUOTE` 版本号不一致报 `R-1-CM-DOC-10`；中文缺失或与 `package.json` 不一致不重复报，仍归既有 `R-2-CM-DEP-2`（需求 2.5–2.6；判定方式④）。
- 机器解析源：`readmePackageDirs()`、`parseShareRegistry()`、`checkDeps()` 及既有机器解析函数未改，diff 无相关改动（需求 6.1–6.5）。
- 边界：未实现目标骨架/旧骨架分支重写（2.3）、`checkDocRefs`/`checkCoordinates` 调用面扩展（2.4）、`root`/`package-json` 白名单（2.5）；未改 `tasks.md`。`checkReadmePair` 全部留在 `scripts/check-repo.mjs` 文档检查区，无新文件、无新导出、无新依赖；输出经既有 `add()` / `report()`。

## 发现

1. [Suggestion] 内部 helper 命名与 design Service Interface 伪代码名不同（实现为 `checkReadmePair` / `checkReadmeSwitchLine` / `parseReadme`，design 示意为 `checkBilingualReadme` / `switchLinePresent` 等），且 context 暂未包含 `dir` / `short` / `version`。属脚本内部无导出约定，行为、结构与依赖方向一致，非阻断；后续 2.3 需要 `short` 时可再扩展 context。
2. [FYI] 切换行匹配使用 `trim()`，行首尾多余空白仍算通过「精确文本」；当前 README 风格无此情形，非阻断。
3. [FYI] 缺中文 `README.md` 时出现 `R-1-CM-DOC-8` 死链附加条目，经独立注入确认源于既有文档死链检查（被删文件原本被 `docs/limits/**` 或包 README 链接），不属本任务边界缺陷；提交验收时按实现者说明记录即可。

## 机械检查汇总

- Tests: PASS（`node scripts/check-repo.mjs docs` / 全段 / 六段组合均 RC=0；18/18 独立注入符合预期并还原）
- TBD/TODO grep: CLEAN
- Secrets grep: CLEAN
- Static checks: PASS（`pnpm lint`、`pnpm fmt:check`）
- Boundary: WITHIN（仅 `scripts/check-repo.mjs`）
- Boundary audit: CLEAN
- RED phase: VERIFIED（not-applicable 理由成立 + 独立复现注入证据）
