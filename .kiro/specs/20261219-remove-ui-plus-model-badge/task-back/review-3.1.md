---
STATUS: APPROVED
TASK: "3.1"
RC: 0
EVIDENCE: task-back/impl-3.1.log, task-back/red-3.1.log, task-back/review-3.1.md
---

## 变更摘要

独立复核真实工作区（HEAD=`7bd23aee`，本票未提交）：`git status` 仅 9 个票面文件为 `M`，另有两个既定未跟踪产物（`task-back/baseline.sha`、`task-back/impl-3.1.md`；`red-3.1.log` 被 `.gitignore:15 *.log` 忽略但实际存在）。独立重跑票面两条命令：vitest 两文件 RC=0（`2 passed / 8 passed`），`check-repo` 七段 RC=0（`扫描 7 段 / 9 包`）。六处版本点位实测同为 `0.17.0`，范围内旧关键词零命中，双语 README 骨架与围栏逐行对齐。三条 CONCERNS 经独立核实均属界外/非门禁项，与本次改动无因果关系，不阻塞。**结论 APPROVED**。

## 证据明细

### 1. 机械检查

- **Tests**：`pnpm -C packages/dsh-ui-plus exec vitest run tests/locale-meta.spec.ts tests/version.spec.ts --maxWorkers=1` → RC=0，`tests/locale-meta.spec.ts (5 tests)`、`tests/version.spec.ts (3 tests)`、`Tests 8 passed (8)`（独立执行）。
- **check-repo**：`node scripts/check-repo.mjs docs limits deps locales coordinates packages package-json` → RC=0，`check:repo通过（扫描 7 段 / 9 包（插件包 8 + 源码直出共享库 1））`。
- **占位标记 / 密钥**：9 个改动文件检索 `TBD|TODO|FIXME|HACK|XXX|api[_-]?key|secret|token` → 零命中。
- **静态检查**：`./node_modules/.bin/oxfmt --check` 对本次改动的 `README.md`、`README.en.md`、`locale/*.json`、`package.json`、`src/version.ts`、`tests/*.spec.ts` 全部通过；`docs/limits/ui-plus.md` 单独红，但该文件不在仓库格式门禁覆盖面内（`package.json:10 fmt:check` = `oxfmt --check packages scripts '!scripts/oxlint-plugin-dsh.archive/**'`），且我用 `git show HEAD:docs/limits/ui-plus.md` 落到镜像目录独立复现 `RC=1`——该文件在改动前即未过 `oxfmt --check`，非本票引入。
- **Boundary**：`git diff --stat` 恰为票面 9 文件；无共享包 `README`/`src`/`tests`、无 `docs/projects/**`、无根 `README`、无 `docs/standards/**`、无 `scripts/**`、无历史 spec / roadmap / `docs/todo/**`。
- **Boundary audit**：纯文档/元数据/测试字面量改写，`src` 侧唯一功能改动是 `version.ts:11` 版本常量，无新增依赖、无跨包引用、无隐藏耦合。
- **RED phase**：VERIFIED。`task-back/red-3.1.log` 恰三例失败且与 3.1 三条断言一一对应：`locale-meta.spec.ts` 中文描述、英文描述、`version.spec.ts` 版本字面量（`Received: "0.16.0"`），`Test Files 2 failed (2) / Tests 3 failed | 5 passed (8)`；实现后同命令转绿——断言有牙。

### 2. 需求逐条核对

- **4.1（描述只述样式修正、中英与包描述一致）**：`locale/zh.json`、`locale/en.json`、`package.json` 三处新描述只含「展开态侧边栏收紧 + 脚部动作槽一插件一排 + 设置卡总开关」三项，均为 `enabled` 开关覆盖的样式修正能力（`ui-plus.module.css:23` 的 `.footArea > .footerActions` 与 `tests/client/behaviors/styles.spec.ts:174` 证明脚部动作槽能力仍在实现里，非虚构描述）；旧口径「模型徽章（点击复制）」「两行设置卡」均已消失。`package.json` 与 `locale/en.json` 逐字相等由 `tests/locale-meta.spec.ts:42-46` 咬住并通过；中文侧为等价表述。
- **4.2（README 删徽章说明并保骨架、双语一致）**：中英各删「会话头徽章 / Session header badge」整节（展示·复制·反馈表、三值显示方式、session id 徽章句）、「卡内两行」句、`modelBadge` 表格行、YAML 示例行、「两个键相互独立」段。删后两侧标题结构逐行同址：`# dsh-ui-plus`(1)、`## 安装/Installation`(9)、`## 功能/Features`(36)、`### 侧边栏展开态样式修正/Expanded-sidebar style fixes`(38)、`## 配置/Configuration`(45)、`## 已知限制/Known limitations`(62)、`## 开发/Development`(66)；围栏计数同为 8，`R-DOCS-14` 段随 `check-repo docs` 通过。配置表只剩 `enabled` 一行，卡片正文改「卡内只有一行」，语义与 `package.json`/host schema 单键一致。
- **4.3（README 与 limits 只列 `enabled`、无徽章专用限制）**：`docs/limits/ui-plus.md` 删三条仅徽章可用的限制行（会话头槽 props 形状、`projectionValues.modelSelection` 投影形状、`ctx.modelDirectories` 依赖），余下各行无徽章指称；「已知功能缺口」首条改为仅 `enabled` 口径（去掉三值语义与「徽章不挂」分支），三节骨架保留（`## 依赖的非公开契约` / `## 已知功能缺口（不修的理由）` / `## 共存与冲突结论`），`R-DOCS-19` 段通过。
- **5.3（0.16.0 → 0.17.0 六处同值）**：`package.json:3`、`src/version.ts:11`、`tests/version.spec.ts:22`、`README.md:5`、`README.en.md:5`、`docs/limits/ui-plus.md:3` 实测均为 `0.17.0`，六个文件内已无 `0.16.0` 残留。
- **残留口径（tasks.md:115）**：`modelBadge|model-badge|模型徽章|ModelBadge|显示模型徽章|badgeCopy|model badge` 在 `README.md`、`README.en.md`、`locale/zh.json`、`locale/en.json`、`package.json`、`docs/limits/ui-plus.md` 零命中；`tests/` 侧只保留新期望字面量，无旧描述快照。

### 3. CONCERNS 独立核实

1. **`check-repo shared` 三处红（属界外）**：实测 `node scripts/check-repo.mjs shared` 输出正是回执所列——`R-PKG-33` 一条（`packages/dsh-plugin-shared/README.md` 的 `trimmedText` 使用方清单仍列 `dsh-ui-plus`）+ `R-PKG-31` 两条（`dsh-figma-mcp` 与 `dsh-ui-plus` 的 `src/host/behaviors/config.ts` 逐字镜像未登记）。基线 `task-back/baseline.log` 末行是 `check:all 通过（9 项）`、其 fmt 段为 `All matched files use the correct format.`，故两者都是本 spec 2.x 提交引入的新红，不是既有账。
2. **R-PKG-31 归属**：条款正文在 `docs/standards/02-包与发布.md:400-429`，修复动作是往该条「当前登记」清单加一项（文件 / 为什么不能进共享包 / 移除条件 / 伴随断言）——属规则面；`AGENTS.md` 明令规则面改动单独立项。`tasks.md` 检索 `R-PKG|镜像|trimmedText` 零命中，本 spec 无任务承接。**不属 3.1 文件面，未改正确。**
3. **R-PKG-33 归属**：`design.md:159` 与 `tasks.md:68` 只点名共享 README 里 `CONVERSATION_SESSION_HEADER_ACTIONS_SLOT` 一行，**未覆盖 `trimmedText` 那一行**；同属文档面（3.2 的 `_Boundary: 文档与显示元数据_`），但现状是无任务逐字承接——见发现 1。
4. **`oxfmt --check packages/dsh-ui-plus` 两文件红**：`tests/client/i18n/locales.spec.ts`、`tests/host/behaviors/config.spec.ts`，`git diff --stat 207a68026 --` 显示相对基线 +73/−121，最后触碰它们的提交是 `2255e6f3`（配置值面收缩）与 `6d50db1a`（设置字段表/字典），即 2.1 / 2.2 遗留。3.1 的 `git diff` 不含这两文件，与本次改动**无因果关系**，留 3.4 全仓门禁收口。

### 4. 发现

1. **FYI（spec 面，控制器裁决，不驳回本票）**：`check-repo shared` 的 `R-PKG-33` 除 `CONVERSATION_SESSION_HEADER_ACTIONS_SLOT` 行外还要求把 `trimmedText` 使用方清单里的 `dsh-ui-plus` 删掉，而 `tasks.md:68` / `design.md:159` 只写了槽名常量那一行。3.2 开工前应把该行并入 3.2 的文件面（同属共享包 README 使用方清单），否则 3.4 收口必红且无主。
2. **FYI（规则面，须单独立项）**：`R-PKG-31` ×2 的修复点在 `docs/standards/02-包与发布.md` 登记清单，按 `AGENTS.md` 不能并入本 feature 的任何一张票；建议控制器记一条独立规则面 spec（登记 `src/host/behaviors/config.ts`），不要塞给 3.2–3.4。
3. **FYI（3.4 承接）**：`fmt:check` 现红两文件属 2.1 / 2.2 遗留（证据见上文 §3.4），3.1 未触碰；不要把它们记到 3.1 账上。
4. **Suggestion（非阻塞）**：中文描述用「收紧侧边栏展开态的垂直占用」，英文与 `package.json` 用 `a more compact expanded sidebar layout`，英文这侧丢了 `vertical footprint` 这层限定（包 README 英文首段写的是 `trims the vertical footprint`）。若要中英逐层对齐，改一句话即可；按需求 4.1「只描述侧栏样式修正能力」的内容口径本条成立，不构成缺陷。
5. **FYI**：`tests/client/i18n/index.ts` 的 `enabledOffHint` 英文值为 `While this is off, the plugin tools are not registered to the model; ...`（本包无 model tools），与本包语义不符，但该文件属 2.x 行为面、不在 3.1 文件面内，且该串在本 spec 基线之前即存在（`git blame` 指向 2026-12-10 的 `1cd340cd`，`index.ts:51`）；建议另票清理，不作为 3.1 判定依据。
