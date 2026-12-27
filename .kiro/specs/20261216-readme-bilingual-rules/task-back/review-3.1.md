# 评审：任务 3.1（双语成对与一致性负例复验）

- 评审结论：APPROVED
- 任务号：3.1
- 边界：`Integration Verification（只临时注入 README 并还原，不改实现文件；证据落盘到 task-back/negative-matrix.md）`
- 依赖：2.2
- 需求：1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 7.3
- 依据：`~/.agents/skills/kiro-review/SKILL.md`、`~/.agents/skills/kiro-impl/templates/reviewer-prompt.md`（已加载 `session-hygiene`、`kiro-heaven-custom`）

## 机械检查

- 工作区状态：`git status --porcelain` 仅两条未跟踪新增证据文件 `?? .kiro/specs/20261216-readme-bilingual-rules/task-back/impl-3.1.md` 与 `?? .kiro/specs/20261216-readme-bilingual-rules/task-back/negative-matrix.md`；`git diff --stat HEAD` 为空（无实现、README、`package.json`、`docs/**`、`tasks.md` 改动）；`find . -name 'README.en.md'`（排除 `node_modules`/`.git`）无结果；根 `README*.md` 仅 `README.md`，9 个包均仅 `README.md`；`packages/dsh-cost-panel/package.json` 的 `files` 仍为 `["lib","locale","cordis.patch.yml","README.md"]`。
- Tests: PASS（还原状态 `node scripts/check-repo.mjs docs` → `RC=0`，输出 `check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`；实现者 `impl-3.1-docs-restored.log` / `impl-3.1-lint.log` / `impl-3.1-fmt.log` 均记录 RC=0，本轮为只读评审未重跑 lint/fmt）。
- TBD/TODO grep: CLEAN（`impl-3.1.md`、`negative-matrix.md` 无 `TBD`/`TODO`/`FIXME`/`HACK`/`XXX`）。
- Secrets grep: CLEAN（两份证据文件无密钥/凭据模式）。
- Static checks: PASS（无代码改动；注意 `impl-3.1-inject.log` 为 `.gitignore` 跟踪外日志，`git status --ignored` 显示为 `!!`，不纳入提交，符合口径）。
- Boundary: WITHIN（仅新增两份 `task-back/*.md` 证据；`tasks.md` 3.1 仍为 `- [ ]`，未改动）。
- Boundary audit: CLEAN（无实现偏差需报；根 README 成对时既有 `sh` 首行历史文案命中 `R-1-CM-DOC-8` 属 `design.md` Implementation Notes 已登记风险，证据如实记录未修根 README，符合任务边界）。
- RED phase: N/A（集成验证任务，不改行为实现；按任务与 design Testing Strategy 以临时注入矩阵取证）。

## 证据交叉核对

- 27 项齐全：`P0`（包成对基线）、`P1`（缺默认中文）、`P2a–P2e`（切换行缺失/指向错误/方向写反/位置错误）、`P3a–P3d`（标题层级多/少/层级不同/顺序不同）、`P4a–P4d`（围栏语言/内容/顺序/围栏内 `#` 行）、`P5a–P5e`（英文版本缺失/格式/不一致与版本分工）、`R0`、`R1–R3`、`R4`、`R5a–R5b`（根 README 成对结构一致性/标题/代码块/切换行）。
- 与日志逐条一致性（脚本比对）：`impl-3.1-inject.log` 恰有 27 个注入段；矩阵 27 个用例的 `text` 代码块逐行均能在对应日志段中找到，零不一致；每项还原后日志均含 `RC=0`。
- 实现侧消息核对：`scripts/check-repo.mjs:4130-4134` 常量（`简体中文 | [English](README.en.md)`、`[简体中文](README.md) | English`、`^> Current version: \*\*v([^*\s]+)\*\*[ \t]*$`）、`4163-4207`（`parseReadme` 跳过围栏内 `#` 行）、`4216-4291`（切换行/标题/围栏/版本消息）、`4231-4258`（版本分支与行号）、`4480-4519`（根与包分支；包成对不回落旧四节）均与矩阵记录的消息、文件归属、行号语义一致。
- 7.3 输出形态：全部注入用例为 `<文件>[:<行>]: <条款编号>: <消息>` 且注入态 RC=1；还原后 `docs` 零条目、RC=0。`P5d`/`P5e` 的 `docs` RC=0 为版本分工预期（中文版本违规只由 `deps` 段 `R-2-CM-DEP-2` 报），非异常。

## 独立注入复验（全部当场还原）

| 复用/重建注入 | 命令 | RC | 与证据/规格比对 |
| --- | --- | --- | --- |
| R0 根 README 镜像（不改根 `README.md`） | `node scripts/check-repo.mjs docs` | 1 | 与矩阵逐字一致（5 处：`README.md` 缺切换行 + 54/97 行与 `README.en.md` 56/99 行 `sh` 首行历史文案 `R-1-CM-DOC-8`；无 `R-1-CM-DOC-5`） |
| R4 英文镜像改 `## 包清单`→`### 包清单` | `node scripts/check-repo.mjs docs` | 1 | 与矩阵逐字一致（新增 `README.en.md:7: R-1-CM-DOC-10` 标题层级不一致） |
| R3 英文镜像切换行方向写反 | `node scripts/check-repo.mjs docs` | 1 | 与矩阵逐字一致（`README.en.md:3: R-1-CM-DOC-10` 缺少切换行并给期望文本） |
| P0 包成对最小目标骨架夹具 | `node scripts/check-repo.mjs docs` | 1（仅既有 `R-1-CM-DOC-8`） | 我重建的夹具无 `R-1-CM-DOC-10` / `R-1-CM-DOC-5`；仅因我的 `sh` 块首行未放工作目录注释而命中既有 `R-1-CM-DOC-8`，与证据零条目的差异来自夹具未存档的细节，不构成矛盾 |
| P1 移走包中文 README 仅留 `README.en.md` | `node scripts/check-repo.mjs docs` | 1 | 复现 `packages/dsh-cost-panel/README.en.md: R-1-CM-DOC-10: README.en.md 存在但缺少默认中文 README.md` 及两条既有 `R-1-CM-DOC-8` 死链（含 `docs/limits/cost-panel.md:5`） |
| P2c 中英切换行方向互换 | `node scripts/check-repo.mjs docs` | 1 | 复现两份文件各 1 条 `README.md:5` / `README.en.md:5` 的 `R-1-CM-DOC-10` 精确消息 |
| P3c 英文 `### Quota bar`→`####` | `node scripts/check-repo.mjs docs` | 1 | 复现 `README.en.md:<行>: R-1-CM-DOC-10: README.en.md 的标题层级序列与 README.md 不一致`（行号指向该标题，随夹具） |
| P3d 英文 `## Features` 与 `### Quota bar` 对调 | `node scripts/check-repo.mjs docs` | 1 | 复现同一标题层级消息并指向英文首个不一致标题行 |
| P4d 英文首个 `sh` 围栏内加 `# fake heading` | `node scripts/check-repo.mjs docs` | 1 | 仅报 `README.en.md 的围栏代码块与 README.md 不一致`，无标题层级不一致，证明围栏内 `#` 行不当作标题 |
| P5c 英文版本 `**v9.9.9**`、中文 `v0.16.0` | `node scripts/check-repo.mjs docs` | 1 | 复现 `README.en.md:3: R-1-CM-DOC-10: README.en.md 的版本 blockquote 与 README.md 不一致（英文 v9.9.9，中文 v0.16.0）` |
| P5d 中英同为 `v9.9.9`、与 `package.json` 0.16.0 不一致 | `docs` / `deps` | 0 / 1 | `docs` 无 `R-1-CM-DOC-10`；`deps` 仅 `packages/dsh-cost-panel/README.md: R-2-CM-DEP-2: README 的版本 blockquote 与 0.16.0 不一致`，与证据一致 |
| P5e 删中文版本 blockquote、英文保持正确 | `docs` / `deps` | 0 / 1 | `docs` 无 `R-1-CM-DOC-10`；`deps` 仅 `README.md: R-2-CM-DEP-2: README 缺少版本 blockquote（判定无法执行：首段写 > 当前版本：**v0.16.0**）`，与证据一致 |

\* 我重建的 P0 夹具基线首次运行出现既有 `R-1-CM-DOC-8`（因夹具 `sh` 首行未放工作目录注释），属我的夹具与实现者夹具差异，与证据的零条目不构成矛盾；R-1-CM-DOC-10 / -5 相关判据在复验各例中均按预期工作。

复验还原后：删除临时 `README.en.md`、恢复 `packages/dsh-cost-panel/README.md`；`node scripts/check-repo.mjs docs` RC=0；`git status --porcelain` 仍仅两条新增证据文件；`git diff --stat HEAD` 为空；无 `README.en.md` 残留。

## 需求 / 设计一致性核对（3.1 范围）

- 1.1–1.6：成对触发以 `README.en.md` 存在为唯一开关；缺默认中文（P1）、中英两侧切换行缺失/错误/方向写反/位置不在首个二级标题前（P2a–P2e、R1–R3）均命中 `R-1-CM-DOC-10` 并指向实际文件；未成对基线零违规。根 README 成对时同样受互链约束（R0–R3）。
- 2.1–2.4：标题层级按 1–6 级深度序列与会话（含多/少/层级/顺序，P3a–P3d、R4）；围栏代码块按数量、语言标记、内容（含顺序与围栏内 `#` 不误判，P4a–P4d、R5a–R5b）；不一致均记在 `README.en.md` 路径。
- 2.5–2.6：英文版本 blockquote 缺失/格式不符/与中文不一致分别报 `R-1-CM-DOC-10`（P5a–P5c）；中文版本错值/缺失只由 `R-2-CM-DEP-2` 报，`R-1-CM-DOC-10` 不重复（P5d/P5e 与 `checkEnglishVersionBlockquote()` 代码一致）。
- 根 README 边界：根成对时不触发 `R-1-CM-DOC-5` 包骨架（R0/R4/R5），自定义二级标题不误报；既有 `sh` 首行历史命中按 design 登记风险如实留痕。
- 3.5 可回填性：`negative-matrix.md` 的 3.1 节含每条注入的配方、复现命令、逐字输出与还原后零条目，覆盖 R-1-CM-DOC-10 负例模板列出的全部消息（缺默认中文、切换行期望文本、标题层级、围栏代码块、英文版本缺失/格式/不一致），可直接用于 3.5 逐字回填；跨条款的 `R-1-CM-DOC-8`/`R-2-CM-DEP-2` 附加命中亦如实记录。

## 发现

1. 无阻塞发现（无 Critical / Important 条目）。
2. FYI（Suggestion 级、非阻塞）：`negative-matrix.md` 记录了包夹具的构成摘要与逐例改动配方，但未保存夹具全文；包用例的精确行号（如 P3c 行 18、P0 夹具内容）需按同构目标骨架夹具重建才能逐字复算。根用例（R0/R3/R4）可按既有根 README 确定性逐字复现。该点不影响证据有效性、3.5 回填与结论。

## 整改

无。
