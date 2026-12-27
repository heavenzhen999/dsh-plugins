# 评审：任务 3.2（目标骨架与存量兼容负例复验）

- 评审结论：APPROVED
- 任务号：3.2
- 边界：`Integration Verification（只临时注入 README 并还原，不改实现文件；证据落盘到 task-back/negative-matrix.md）`
- 依赖：2.3
- 需求：3.1–3.5, 4.1–4.6, 5.1–5.3
- 依据：`~/.agents/skills/kiro-review/SKILL.md`、`~/.agents/skills/kiro-impl/templates/reviewer-prompt.md`（已加载 `session-hygiene`、`kiro-heaven-custom`）

## 机械检查

- 工作区状态：`git status --porcelain` 仅 `M .kiro/specs/20261216-readme-bilingual-rules/task-back/negative-matrix.md` 与 `?? .kiro/specs/20261216-readme-bilingual-rules/task-back/impl-3.2.md`；无实现、README、`package.json`、`docs/**`、`tasks.md` 改动；根与 9 个包均无 `README.en.md` 残留。
- 证据 diff 形态：`git diff -U0` 仅一个 hunk `@@ -526,0 +527,685 @@`（纯追加 685 行）；工作区前 526 行与 `git show HEAD:` 版本 `diff -q` 逐字一致，3.1 节未被覆盖。
- Tests: PASS（`pnpm check:all` → `RC=0`，输出 `check:all 通过（9 项）`；还原态 `node scripts/check-repo.mjs docs` → `RC=0`，输出 `check:repo通过（扫描 1 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
- TBD/TODO grep: CLEAN（`negative-matrix.md`、`impl-3.2.md` 无 `TBD`/`TODO`/`FIXME`/`HACK`/`XXX`）。
- Secrets grep: CLEAN（两份文件无密钥/凭据模式）。
- Static checks: PASS（仅文档与证据改动；`check:all` 9 项含 lint / fmt:check / check:repo / check:standards 全绿）。
- Boundary: WITHIN（实现者仅修改 `negative-matrix.md` 并新增 `impl-3.2.md`；`tasks.md` 3.2 仍为 `- [ ]`，未改动；无注入残留）。
- Boundary audit: CLEAN（未改实现文件；根 README 成对时既有 `R-1-CM-DOC-10` 缺中文切换行与 `R-1-CM-DOC-8` `sh` 首行历史文案命中属 `design.md` Implementation Notes 已登记风险，证据如实记录、未越界修根 README）。
- RED phase: N/A（集成验证任务，按任务与 design Testing Strategy 以临时注入矩阵取证）。

## 证据交叉核对

- 29 项齐全：插件包 P0 / P0b / P1 / P2 / P3a–P3d / P4 / P5 / P6 / P7a–P7c / P8（15 项），共享库 SH0 / SH0b / SH1–SH6（8 项），根 R-A / R-B（2 项），存量 L0–L3（4 项）。夹具全文随矩阵落盘，可按记录复建。
- 覆盖任务要求：插件/共享库目标骨架与定位段、必备/可省略节、顺序、英文标题映射、limits 链接（含链接移至其他节与目标路径错误）、根 README 自定义二级节不误报（R-A/R-B）、成对后旧四节骨架命中且不回退（L1）、无英文单语包删 `## 安装` / limits 链接仍按既有 `R-1-CM-DOC-5` 原文命中（L2/L3）、无英文存量兼容通过（L0）。
- 实现侧核对：`scripts/check-repo.mjs:4294-4319` 两种骨架常量（顺序/必备节/已知限制节）与 requirements 3.2/3.3/4.2/4.3 与 design 192–203 逐项一致；`4329-4342` 定位段判定（仅成对插件/共享库调用）、`4351-4405` 已知限制节按节解析相对链接并规范化比对、`4415-4448` 顺序/必备节/骨架外标题/缺链接消息、`4459-4478` 插件与共享库入口、`4480-4519` 分支（仅 `enPath` 是否存在触发，成对不再走旧四节，根 README 不调用骨架/定位段）。
- 输出形态：全部注入用例为 `<文件>[:<行>]: 条款编号: <消息>` 且注入态 RC=1；还原后零条目、RC=0。
- 5.3 核对：`checkDocs()`（4480–4519）仅以 `README.en.md` 是否存在分流（4484/4495–4497），`pkg.isShared` 仅来自 `listPackages()`（`scripts/lib/repo.mjs:99-114`，111 行 `isShared: dir === 'dsh-plugin-shared'`）用于区分两种目标骨架；全脚本无按包名、生效日期或包数量维护的静态豁免表；单包成对（L1）仅该包路径出现在输出中，其余 8 包继续走存量分支。
- 3.5 可回填性：证据给出 `R-1-CM-DOC-5` 目标骨架/存量兼容全部消息与附加的 `R-1-CM-DOC-10` / `R-1-CM-DOC-8` 命中，均为逐字实测输出，可直接用于 3.5 逐字回填。

## 独立注入复验（全部当场还原）

| 独立复现注入 | 命令 | RC | 与证据比对 |
| --- | --- | --- | --- |
| P0 插件包目标骨架成对夹具 | `node scripts/check-repo.mjs docs` | 0 | 逐字一致（零条目通过） |
| P1 中英删除版本 blockquote 与定位段 | 同上 | 1 | 逐字一致（3 处：`README.en.md` 缺英文版本 `R-1-CM-DOC-10`；中英行 5 各缺定位段 `R-1-CM-DOC-5`） |
| P6 英文 `## Features`→`## Capabilities` | 同上 | 1 | 逐字一致（英文行 13 骨架外标题 + 缺必备节 `## Features`） |
| P7c limits 链接移至 `## 其他` | 同上 | 1 | 逐字一致（仅中文行 21 缺链接 `R-1-CM-DOC-5`） |
| SH4 共享库中英已知限制节去链接 | 同上 | 1 | 逐字一致（中英行 25 各报缺 `docs/limits/plugin-shared.md` 相对链接） |
| L1 仅 prompt-hub 成对且保留旧四节 | 同上 | 1 | 逐字一致（中英行 36 顺序不符 + 缺 `## 已知限制`/`## Known limitations`，仅该包路径出现，无 `R-1-CM-DOC-10`） |
| L2 单语 prompt-hub 删第 9 行 `## 安装` | 同上 | 1 | 逐字一致（`缺「## 安装」节`） |
| L3 单语 prompt-hub 删第 46 行 limits bullet | 同上 | 1 | 逐字一致（`「其他」节未链接 docs/limits/prompt-hub.md`） |
| R-A 根 README 成对（自定义英文 H2、不改根 `README.md`） | 同上 | 1 | 无 `R-1-CM-DOC-5`；命中 `README.md` 缺切换行 `R-1-CM-DOC-10` 与中英各 2 条 `R-1-CM-DOC-8`，与证据同构（英文行号 56/99 与证据 57/100 的差异来自英文镜像前言行数差异，消息与文件归属一致） |

复验还原后：删除临时 `README.en.md`、恢复各 README；`node scripts/check-repo.mjs docs` RC=0；`git status --porcelain` 未出现注入残留。

## 需求 / 设计一致性核对（3.2 范围）

- 3.1–3.5：成对插件包中英均校验首个二级标题前 H1 + 定位段（P1/P2 均命中并给行号）；6 节顺序/必备（安装/功能/已知限制/开发）与可省略（配置/其他）分别由 P0/P0b/P3a–P3d/P4/P5/P6 覆盖；limits 链接按节内解析（P7a/P7b/P7c/P8），错误记在实际文件与行号。
- 4.1–4.6：共享库 7 节骨架、6 个必备节、可省略「其他」、`docs/limits/plugin-shared.md` 链接与英文映射（`Usage`/`Design constraints`）由 SH0–SH6 覆盖；根 README 成对时自定义二级标题与无定位段均不报 `R-1-CM-DOC-5`（R-A/R-B），满足 4.6。
- 5.1–5.3：无英文镜像走旧四节与 limits 字符串（L0/L2/L3）；存在英文镜像即按目标骨架判定、旧骨架不回退（L1，5.2）；选择器只依赖 `README.en.md` 存在性且无静态豁免列表（源码核对 + L1 行为，5.3）。

## 发现

1. 无阻塞发现（无 Critical / Important 条目）。
2. Suggestion（非阻塞、仅影响取证文字精确度）：`negative-matrix.md` 的「5.3 静态豁免列表核对」把 4497、4517 行列为 `README.en.md` 的出现位置，但该两行实际引用变量 `enPath`（无 `README.en.md` 字面量）；字面量出现位置经核对为 383、1951、4130、4241、4245、4255、4268、4280、4288、4484、4486、4490、4495、5496。实质结论（仅 `enExists` 分流、无静态豁免表）独立复核成立，不影响 3.5 回填。
3. FYI：R-A/R-B 复验中，根 `README.md` 未含中文切换行及根 `sh` 首行历史文案的命中，属任务说明与 design Implementation Notes 已登记风险，非本任务缺陷；证据已如实记录。

## 整改

无。
