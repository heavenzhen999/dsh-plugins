# 调研与设计决策

## 概要

- **功能**：`20261216-readme-bilingual-rules`
- **调研范围**：扩展（既有规则体系、`scripts/check-repo.mjs` 门禁与文档判据）
- **关键发现**：
  - 规则与判据集中在 `docs/standards/1-common-注释与文档.md` 与 `scripts/check-repo.mjs` 的 `docs` / `coordinates` 段；现有包 README 校验只检查 `README.md` 的旧四节与 limits 链接。
  - 机器解析表已天然单源：`readmePackageDirs()` 只读根 `README.md`，`parseShareRegistry()` 只读 `packages/dsh-plugin-shared/README.md`；规则只需明确并验证英文镜像不进入解析面，无需迁移解析路径。
  - 当前根 README 有两处 `sh` 代码块首行是 `# 仓库根：...` / `# 仓库根（递归全量）`，不符合 `R-1-CM-DOC-8` 的严格 `# 仓库根` 判定；根 README 目前不在该检查面内。只在双语成对时启动检查可保持当前门禁全绿，后续迁移补英文时一并修正。
  - 现有 `checkDocRefs()`、`checkCoordinates()` 与 `report()` 可直接复用；门禁总步骤不由本 spec 增加。
  - 根目录白名单（`root` 段 `ROOT_ALLOWED_FILES`）与包 `files` 允许集（`package-json` 段）当前都不含 `README.en.md`；若只改 README 规则，下游新增根英文 README 或把英文版纳入包发布时会被 `R-1-CM-RT-11` / `R-1-CM-RT-10` 拦截，因此本 spec 修订这两条工程基线条款及判据。

## 调研日志

### 现行 README 规则与判据位置

- **背景**：需要让规则、索引与脚本判据同批一致，并保持当前仓库 `pnpm check:all` 9/9。
- **参考来源**：`docs/standards/1-common-注释与文档.md`、`docs/standards/README.md`、`docs/门禁规范.md`、`scripts/check-repo.mjs`。
- **发现**：
  - `R-1-CM-DOC-5` 只规定每包 `README.md` 必须有 `## 安装`、`## 开发`、`## 功能`、`## 其他` 并链接 limits；`README_SECTIONS` 与 `checkDocs()` 只按此判存在性。
  - `R-1-CM-DOC-2` 的 `coordinates` 段扫描包 README 与 `docs/limits/**`；`R-1-CM-DOC-8` 的 `checkDocRefs()` 判定面为 `docs/**`（排除 `docs/plans/**`）与包 `README.md`。
  - 所有违规经 `add(clause, file, message, line?)` 进入 report，统一输出 `<文件>[:<行>]: <条款编号>: <消息>`；`report()` 决定退出码 0/1。
  - `docs/standards/README.md` §1 登记 `R-1-CM-DOC-` 的编号区间；`docs/门禁规范.md` §1 登记其工具归属与落地状态。
- **影响**：新增双语约定需要新的条款编号与索引/门禁登记；文档判定面扩展需同步条款的「判定方式」与负例复验；脚本改动集中在 `check-repo.mjs` 的 `docs` 与 `coordinates` 段。

### 机器解析表的现状

- **背景**：需求 6 要求中英文不成双真源。
- **参考来源**：`scripts/check-repo.mjs` 的 `readmePackageDirs()`、`parseShareRegistry()`、`checkPackageDocs()`、`checkSharedExports()`；`R-2-CM-PKG-4`、`R-2-CM-SHARE-4`。
- **发现**：两处解析函数分别硬编码读取根 `README.md` 与 `packages/dsh-plugin-shared/README.md`；英文文件名不同，天然不进入解析面。两条款未提及英文文件，但不影响现行判据。
- **影响**：不修改解析函数和解析路径；在新增的双语条款中写明中文 `README.md` 为唯一机器解析源，并用不改中文源的英文表变更验证结果不变。

### 存量兼容与过渡方式

- **背景**：规则先行时仓库没有 `README.en.md`，若立即强制双语或目标骨架，现行 9 个包 README 会全部转红。
- **发现**：仓库已有先例 `20261215-locale-meta-gates`：规则只对已出现的双语/资源形态启用条件判据，功能面 spec 再补齐包级文件；现行所有包都是单语 README，根 README 也不在旧检查面。
- **影响**：采用「`README.en.md` 存在才触发双语与目标骨架」的条件判据；无英文镜像的存量继续走旧四节与 limits 检查。功能面 spec 完成迁移后，全部根 README 与 9 个包 README 成对并走目标骨架，兼容分支不再命中现有文档。

### 根目录与包 files 白名单缺口

- **背景**：下游功能面 spec 要补齐根 README 与包 README 的 `README.en.md`；规则面须先允许这两个文件位置。
- **参考来源**：`docs/standards/1-common-工程基线.md` 的 `R-1-CM-RT-10` / `R-1-CM-RT-11`；`scripts/check-repo.mjs` 的 `ROOT_ALLOWED_FILES`、`checkRoot()` 与 `package-json` 段 `allowed` 集。
- **发现**：
  - `R-1-CM-RT-11` 根目录白名单只有 `README.md` 等现有项，`ROOT_ALLOWED_FILES` 不含 `README.en.md`；根出现英文镜像会被报白名单外的条目。
  - `R-1-CM-RT-10` 的 `files` 允许集只有 `lib`、`cordis.patch.yml`、`README.md`、`assets`、`SKILL.md`、`locale`；包把英文版纳入发布清单时会被报不允许条目。
  - 两条判据都在 `scripts/check-repo.mjs` 既有段内，无需新增门禁步骤；实际 `package.json` 和根 README 文件由下游迁移 spec 添加，本 spec 只改规则与白名单。
- **影响**：新增需求 8，设计加入 `README File Whitelist Extension`；条款正文、判定方式与负例复验同步写明 `README.en.md` 允许项，旧有未允许条目仍按现行消息报错。

## 架构模式评估

| 选项 | 描述 | 优势 | 风险 / 局限 | 备注 |
| --- | --- | --- | --- | --- |
| 在 `check-repo.mjs` 的既有段内扩展（选定） | 复用 `add`、`checkDocRefs`、`report`，在 docs/coordinates/root/package-json 段就地扩展判据与白名单 | 改动面小、无新依赖、一个门禁入口、保持 9 项 | helpers 会让文件变长，需保持函数单一职责 | 与既有规则/门禁同文件，任务边界清晰 |
| 新建 `scripts/lib/readme.mjs` | 把 README 解析与校验拆出独立模块 | 可独立复用与测试 | 引入新文件与导入边，当前只有一个消费者 | 违反最小可用实现偏好 |
| 新增独立 check:all 步骤 | 单独执行 README 规则 | 关注点独立 | 改变门禁步骤数，违反需求 7.5；钩子/报告需同步 | 否决 |

## 设计决策

### 决策：双语规则单独成条

- **背景**：现有 `R-1-CM-DOC-5` 专管骨架；双语成对约定还涉及文件存在、语言切换、标题/代码块/版本一致、文档检查覆盖与解析真源。
- **考虑过的备选**：
  1. 全部并入 `R-1-CM-DOC-5` — 条款过长，骨架与双语约定混在一起，负例复验难对应。
  2. 新增 `R-1-CM-DOC-10` 专管双语约定，`R-1-CM-DOC-5` 管目标骨架/兼容 — 编号区间与索引同批更新。
- **选定的做法**：新增 `R-1-CM-DOC-10`，保留 `R-1-CM-DOC-5` 编号并改写为双目标骨架与存量兼容；`R-1-CM-DOC-2` / `R-1-CM-DOC-8` 仅扩展判定面描述。
- **理由**：每条条款对应一组可独立复验的行为，门禁错误归属单一；符合 `docs/规范维护.md` 不回收编号的要求。
- **取舍**：需要同步 `docs/standards/README.md` 区间与 `docs/门禁规范.md` 归属；无代码结构成本。
- **后续事项**：`check-standards.mjs` 与 `check-repo.mjs` 仍须通过；`R-1-CM-DOC-10` 需有完整负例记录。

### 决策：文件存在驱动的条件判据

- **背景**：规则落地必须保持现行仓库 9/9，且不留下长期双目标规则。
- **考虑过的备选**：
  1. 立即要求全部包有 `README.en.md` — 规则提交自身转红，且需同时迁移全部 README（越界）。
  2. 以包名/日期静态白名单兼容 — 兼容规则长期残留，违反需求 5.3。
  3. 以 `README.en.md` 是否存在为唯一触发 — 当前绿；功能面迁移后自然全部进入新规则。
- **选定的做法**：`checkDocs()` 对根和每个包先检测英文镜像是否存在；存在则进入成对双语、目标骨架、版本与双语文档检查；不存在则包按旧骨架与 limits 检查，根不新增检查。
- **理由**：无需清单与额外状态；条件与需求 5 一一对应；不会掩盖「已成对却用旧骨架」的情况，因为成对分支不允许回退。
- **取舍**：存量单语形态在规则层仍被接受，需由后续功能面 spec 验收迁移完成（设计登记在 Revalidation Triggers）。
- **后续事项**：功能面 spec 完成后验证 10 份 README 均成对且无旧骨架分支命中。

### 决策：中文 README 为唯一解析源，解析代码不改

- **背景**：根包清单表与共享导出使用方表是门禁执行数据源。
- **选定的做法**：不修改 `readmePackageDirs()` / `parseShareRegistry()` / `checkPackageDocs()` / `checkSharedExports()`；在 `R-1-CM-DOC-10` 写明中文 `README.md` 为唯一机器解析源，英文镜像不进入 `R-2-CM-PKG-4` / `R-2-CM-SHARE-4` 的解读。
- **理由**：已满足单源语义，改动解析会引入路径迁移和额外校验面，超出本 spec。
- **取舍**：英文镜像中的表不参与门禁一致性校验，可能被人工维护；这是可接受的展示层副本，规则不把它当真源。
- **后续事项**：以后若迁移机器解析表落点，作为另一次规则改动并重新校验本决策。

### 决策：版本文案与解析分工

- **背景**：现有 `R-2-CM-DEP-2` 用 `DOC_VERSION_BLOCKQUOTE` 校验中文 README 的 `> 当前版本：**vX**` 与 `package.json`。
- **选定的做法**：保留 `R-2-CM-DEP-2` 为中文 README 与 `package.json` 的版本权威判据；成对双语检查只负责英文镜像版本 blockquote 存在、格式正确且与中文 README 的版本号一致。英文 blockquote 目标格式定为 `> Current version: **vX**`。
- **理由**：不重复对中文版本报错；英文版标签可读；跨文件版本一致性由 `R-1-CM-DOC-10` 判定。
- **取舍**：若只运行 `check:repo docs` 而不运行 `deps`，中文与 `package.json` 的版本关系不在该段判定；全量 `check:all` 覆盖。
- **后续事项**：负例复验要分别验证中文版本仍由 `R-2-CM-DEP-2` 报、英文版本差异由 `R-1-CM-DOC-10` 报。

### 决策：文档判据编排不重复报同一文件

- **背景**：既有 `checkDocs()` 对每个包的 `README.md` 调用 `checkDocRefs(..., { bare: true })`；成对后还要覆盖 `README.en.md` 与根 README 成对文件。
- **选定的做法**：包中文 `README.md` 保持原有文档引用检查；包的 `README.en.md` 存在时只额外检查英文文件；根 README 仅在成对（存在 `README.en.md`）时对中英两份执行死链与 `sh` 首行工作目录检查；`checkCoordinates()` 的 targets 追加每个包的 `README.en.md`，文件不存在时按既有逻辑跳过。
- **理由**：每个文件每条检查最多报一次；根 README 未成对时保持现状。
- **取舍**：根 README 当前 `sh` 首行不合规不会在规则落地时触发（无英文镜像）；功能面补英文时会要求一并修正，已登记为迁移风险。

### 决策：README.en.md 纳入根目录与包 files 白名单

- **背景**：README 双语规则若不同时放行根级文件与包 `files` 条目，下游补齐英文版时会被 `R-1-CM-RT-11` / `R-1-CM-RT-10` 误拦。
- **考虑过的备选**：
  1. 不纳入，要求下游把英文镜像放入 `files` 之外 — 根 `README.en.md` 无法提交，且包发布形态不可控。
  2. 在 README 规则里重写文件布局判据 — 职责错位，且放弃既有 `RT-10` / `RT-11` 的白名单语义。
- **选定的做法**：在 `R-1-CM-RT-11` 根文件白名单与 `R-1-CM-RT-10` 包 `files` 允许集中只新增 `README.en.md`；不改其他允许项、报错消息或实际包 `package.json`。
- **理由**：放在对应工程基线条款内，保持白名单单一真源；下游迁移 spec 只添加实际文件/条目，不再承担规则面变更。
- **取舍**：本 spec 的范围增加 `1-common-工程基线.md` 与 `root` / `package-json` 两段，但仍是规则面独立提交；实际包文件与 README 正文不变。
- **后续事项**：负例复验需覆盖根 `README.en.md` 放行、根其他未允许项报错、包 `files` 含 `README.en.md` 放行、其他未允许条目报错；下游迁移后复核两条判据。

## 风险与缓解

- **负例注入污染工作区** — 注入后必须恢复原文件或删除临时 `README.en.md`，并在每轮结束运行 `node scripts/check-repo.mjs docs coordinates root package-json` 确认零命中；注入改动不得进入提交。
- **白名单放行不等于内容合规** — 只允许 `README.en.md` 条目；README 成对/内容问题仍由 `R-1-CM-DOC-10` / `R-1-CM-DOC-5` 判定，测试时分离两类注入。
- **根 README 成对后的既有文档违规** — 当前根 README 有 `# 仓库根：装进隔离环境` / `# 仓库根（递归全量）` 两处不严格首行；本 spec 不检查未成对根 README，后续功能面 spec 迁移根 README 时必须改成 `# 仓库根`。
- **版本违规归属混淆** — 保持中文→`R-2-CM-DEP-2`、英文/跨文件→`R-1-CM-DOC-10` 的单一归属，不双报。
- **条款索引不同步** — 新增 `R-1-CM-DOC-10` 后运行 `node scripts/check-standards.mjs` 与 `node scripts/check-repo.mjs docs`，确保区间、索引与条款标题一致。

## 参考资料

- `docs/规范维护.md` — 条款新增、改写、负例复验与编号规则
- `docs/门禁规范.md` — 门禁归属登记与断言输出形态
- `docs/standards/1-common-注释与文档.md` — `R-1-CM-DOC-2` / `-5` / `-8` 现行条款
- `docs/standards/1-common-工程基线.md` — `R-1-CM-RT-10` / `R-1-CM-RT-11` 白名单条款
- `docs/standards/2-common-插件包骨架.md` — `R-2-CM-PKG-4`
- `docs/standards/2-common-跨包共享与复制.md` — `R-2-CM-SHARE-4`
- `scripts/check-repo.mjs` — `checkDocs()`、`checkDocRefs()`、`checkCoordinates()`、`checkDeps()` 与机器解析函数
