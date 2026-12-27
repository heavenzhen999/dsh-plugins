# 评审：任务 2.4（将成对英文与根 README 接入既有文档和坐标检查）

- 评审结论：APPROVED
- 任务号：2.4
- 边界：`Document Check Face Extension`
- 依赖：2.2, 2.3
- 需求：2.7, 2.8, 2.9
- 依据：`~/.agents/skills/kiro-review/SKILL.md`、`~/.agents/skills/kiro-impl/templates/reviewer-prompt.md`（已加载 `session-hygiene`）

## 机械检查

- 改动面：`git status --short` 仅 `M scripts/check-repo.mjs` 跟踪文件（diff +9/-1，全部位于 `checkDocs()` 与 `checkCoordinates()` 的调用编排）；`task-back/impl-2.4.md`、`task-back/review-2.4.md` 为未跟踪回执；未提交。独立注入全部还原后 `git diff` 校验和与初始一致，无临时 `README.en.md` 残留。
- Tests: PASS
  - 基线/还原后 `node scripts/check-repo.mjs docs coordinates`：RC=0（`check:repo通过（扫描 2 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
  - 全量 `node scripts/check-repo.mjs`：RC=0（`check:repo通过（扫描 25 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
  - `pnpm lint`：RC=0；`pnpm fmt:check`：RC=0。
- TBD/TODO grep: CLEAN（新增行无 `TBD`/`TODO`/`FIXME`/`HACK`/`XXX`）。
- Secrets grep: CLEAN。
- Static checks: PASS（lint 与 fmt:check）。
- Boundary: WITHIN（仅 `scripts/check-repo.mjs` 的 `checkDocs()`/`checkCoordinates()`；未改 `checkDocRefs()` 实现、`checkDeps()`/`R-2-CM-DEP-2`、2.2/2.3 的成对与骨架判定、`root`/`package-json` 白名单、`docs/**`、`tasks.md`、README）。
- Boundary audit: CLEAN（新增调用与坐标 target 均为设计 Document Check Face Extension 明确要求；无隐藏跨边界依赖，未把下游行为推入上游）。
- RED phase: N/A（静态门禁脚本无单测框架；设计 Testing Strategy 明确不新增测试文件，以临时注入负例验证；本轮已独立复跑注入并得到一致结果）。

## 独立注入复验

### 包英文 README 注入

临时创建 `packages/dsh-cost-panel/README.en.md`（含坏链、裸路径、缺工作目录 `sh` 块与 `P-03`），运行 `node scripts/check-repo.mjs docs coordinates`：RC=1，相关命中：

- `packages/dsh-cost-panel/README.en.md:7: R-1-CM-DOC-8: 死链：missing-doc.md`
- `packages/dsh-cost-panel/README.en.md:9: R-1-CM-DOC-8: 裸路径引用：docs/limits/cost-panel.md`
- `packages/dsh-cost-panel/README.en.md:11: R-1-CM-DOC-8: sh 代码块首行未声明工作目录`
- `packages/dsh-cost-panel/README.en.md:15: R-1-CM-DOC-2: 计划期坐标：...`

`sort | uniq -d` 无重复行；中文包 README 未被重复报同一文件；删除注入文件后基线恢复 RC=0。

### 根 README 成对注入

临时创建 `README.en.md`（含坏链、缺工作目录 `sh` 块与含 `P-03` 的行），运行同一命令：RC=1，命中：

- 根 `README.en.md:7` 死链 `R-1-CM-DOC-8`、`README.en.md:9` `sh` 首行未声明工作目录 `R-1-CM-DOC-8`；
- 根 `README.md:54`、`README.md:97` 两条既有历史 `sh` 首行命中 `R-1-CM-DOC-8`（设计已知风险，任务明确不属本任务缺陷）；
- `R-1-CM-DOC-2` 计数为 0（根 README 未进入坐标判定面）；
- 无重复行；同时命中的 `R-1-CM-DOC-10` 来自既有 2.2 成对判定。删除注入文件后基线恢复 RC=0。

### 还原核对

- `git status --short` 仅 `M scripts/check-repo.mjs` 与 `task-back/impl-2.4.md`；仓库内无 `README.en.md` 残留；`check-repo.mjs` diff 校验和前后一致。

## 判断检查

- 需求 2.7：根 README 成对时对 `README.md` 与 `README.en.md` 均调用 `checkDocRefs(..., { bare: false })`，仅覆盖死链与 `sh` 首行工作目录，未施加裸路径判据；复验命中路径为实际文件。
- 需求 2.8：每个包的 `README.en.md` 存在时追加 `checkDocRefs(enPath, { bare: true })`，与中文包 README 同口径覆盖死链、裸路径、`sh` 首行工作目录；`checkCoordinates()` 对每个包追加 `README.en.md` target（不存在由既有 `fileExists` 跳过），根 README 不入坐标面。
- 需求 2.9：注入命中均按既有条款编号与 `<文件>[:<行>]: <条款>: <消息>` 形态指向实际违规文件（英文文件或历史根中文文件），无同文件重复报错。
- design 一致性：`checkDocRefs()` 实现未改；中文包 `README.md` 无论是否成对保持原调用；根 README 成对两份调用、不成对不新增调用；`checkCoordinates()` 仅追加 en target；机器解析入口、版本门禁与报告格式未动。
- 测试质量：本任务无新增测试文件，以门禁脚本真实注入验证接入面；移除实现（删除新增调用）会使上述注入不再命中，验证有效。
- 错误处理：沿用既有 `add()`/`report()` 与 `fileExists` 跳过逻辑，无静默吞错。
- FYI：根 README 仅有 `README.en.md` 而缺中文时不会进入 `checkDocRefs`（与设计组件「根 README 不成对时不新增调用」及任务文本一致）；System Flows 表该行「英文文件存在时按其适用检查处理」措辞稍宽，不构成实现偏差。

## 结论

无阻断发现。任务 2.4 在边界内、与 design 及需求 2.7–2.9 一致，机械验证与独立注入复验通过，批准。
