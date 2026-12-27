---
STATUS: APPROVED
TASK: "3.2"
RC: 1
EVIDENCE: task-back/impl-3.2.log, task-back/review-3.2.md
---

## 变更摘要

独立复核真实工作区（HEAD=`065b9d0c`，本票未提交）：`git status` 恰为 6 份票面文档为 `M`，另有两个既定未跟踪产物（`task-back/baseline.sha`、`task-back/impl-3.2.md`）。独立重跑票面命令 `node scripts/check-repo.mjs shared docs limits` → RC=1，输出仅 2 行，均为 `R-PKG-31`（figma-mcp 与 ui-plus 的 `src/host/behaviors/config.ts` 逐字镜像未登记）——控制器已裁决为独立问题，且其修复面在 `docs/standards`（规则面，本 spec 明确排除）；`R-PKG-33` 已清零，`docs` 段与 `limits` 段零失败。六键残留检索（按票面排除口径）只剩 `packages/dsh-ui-plus/tests/**` 5 文件 29 行，全部属 `design.md` 明令保留的兼容/负例守卫。**结论 APPROVED**。

## 证据明细

### 1. 机械检查

- **门禁**：`node scripts/check-repo.mjs shared docs limits` → RC=1，失败 2 处 = `R-PKG-31×2`（见上）；`R-PKG-33` 无输出。
- **占位符**：六份文件 `TBD|TODO|FIXME|HACK|XXX` 零命中。
- **密钥**：六份文件 `sk-…` / `ghp_…` / `Bearer …` 零命中。
- **静态/格式**：`pnpm exec oxfmt --check` 六文件 → `All matched files use the correct format.`（RC=0）。
- **边界**：`git status --porcelain` 仅 `README.md`、`README.en.md`、`docs/projects/内部契约-ui-plus.md`、`docs/projects/配置页整包配置槽契约.md`、`packages/dsh-plugin-shared/README.md`、`packages/dsh-plugin-shared/README.en.md` → WITHIN。
- **未越界**：`scripts/**`、`docs/standards/**`、`packages/dsh-plugin-shared/src|tests/**`、`packages/dsh-ui-plus/src|tests/**` 均无改动；历史 spec / roadmap / `docs/todo/**` 未动。
- **RED**：`impl-3.2.log` 首段 BASELINE 为改动前实测（`R-PKG-33 trimmedText` 红 + 根 README 两处旧文案命中），非事后补记。
- **术语残留（更宽口径抽查）**：全仓 `徽章` 仍命中者经逐文件核对均为「状态徽章 / 已覆盖徽章 / 五类界面」等无关概念（`docs/standards/08|09`、`rule-map/rules.json`、`docs/limits/{git-worktree,open-in-editor,plugin-shared}.md`、`docs/projects/内部契约-git-worktree.md`、figma-mcp 与 git-worktree 各自 README），无 ui-plus 模型徽章口径。

### 2. `R-PKG-33` 口径核实（控制器裁决事项 ②）

- 判据实读：`scripts/check-repo.mjs` `checkSharedExports()` 用 `shareConsumerFiles()` 收集**各包 `src/` 与 `tests/`** 的文件，`sharedImportMap()` 只计值导入（`type` 导入不计），再把「消费包目录集合」与 README 表**消费包列**做等集比较；**消费文件列是说明位、不参与判定**（`docs/standards/02-包与发布.md` R-PKG-33 判定方式第 3 点同文）。
- 实况：`packages/dsh-ui-plus/tests/smoke.spec.ts:9-11` 以值导入方式从 `@heavenzhen999/dsh-plugin-shared/client` 取 `CONVERSATION_SESSION_HEADER_ACTIONS_SLOT` 做「零注入」反断言，故实际消费包集合含 `dsh-ui-plus`；`dsh-ui-plus/src/**` 已无该名导入。
- 结论：写「仅 `dsh-git-worktree`」会使 `R-PKG-33` 必红（且需改 `tests/smoke.spec.ts`，越出本票 6 份文档边界）。本次「保留两包 + 消费文件列改指 `tests/smoke.spec.ts` + 处数 3」与判据一致、且比旧登记更如实（旧行指 `src/client/index.ts` 已不存在该导入）。`design.md:159/332` 与需求 4.4 的「仅/不再消费」字面口径与门禁相冲，属规格文本自身张力，控制器裁决有效，不构成驳回。

### 3. 文档事实核对（对源码实测）

- 内部契约 §2：`src/host/behaviors/config.ts:11-13` 单键 `enabled` 带 `.volatile()`；`ui-plus-fields.ts` 恰一项 `kind:'boolean'` 带 `labelKey`/`hintKey`/`defaultValue`；`src/client/index.ts:52-56` apply 期一次 `getSnapshot()?.value ?? CONFIG_DEFAULTS`，均与改写文本逐句相符；旧文档的 `readBadgeSwitches` / `status === 'ready'` 三态口径已不存在，改写未沿用。
- 源码/测试布局清单与实测树一致：`tests/client/behaviors/styles.spec.ts`、`tests/host/behaviors/config.spec.ts`、`tests/client/settings/{register,register-render,ui-plus-fields,ui-plus-settings-card}`、`tests/client/i18n/locales.spec.ts`、`tests/{locale-meta,smoke,version}.spec.ts`、`tests/stubs/ui-primitives.ts` 全部存在；徽章组件与 `model-catalog.ts` / `segmented-control.spec.tsx` 条目已删除且实测不存在。
- 配置槽契约：仅把 `enabled` 的「与模型徽章挂载是否生效」语义去掉，其余三类包口径未动（diff 1 行）。
- 根 README：中英 ui-plus 行内容一致；「脚部动作槽『一插件一排』」有包内实证（`packages/dsh-ui-plus/README.md:41`、`src/client/i18n/index.ts:34`、`package.json` description、`docs/limits/ui-plus.md` 槽排布条目），非臆造。
- 共享 README 计数：`CONVERSATION_SESSION_HEADER_ACTIONS_SLOT` 实际消费文件 3 个（git-worktree `src/client/index.ts`、git-worktree `tests/client/client-index.spec.ts`、ui-plus `tests/smoke.spec.ts`）与「等 3 处」一致；`trimmedText` 实际 4 个（cost-panel `amr-config.ts`/`open-design.ts`、open-in-editor `session-path.ts`/`shared/text.ts`）与「等 4 处」一致，消费包列 `dsh-cost-panel`、`dsh-open-in-editor` 与实测等集。

### 4. 需求 4.4 / 5.5 逐条

- **4.4**：内部契约（去徽章 + 仅 `enabled` + 旧键不参与读取）✓；配置槽契约 `enabled` 口径 ✓；根 README 中英包表 ✓；共享 README 使用方清单按判据如实同步 ✓（见 §2，源码层已不再消费，测试层保留反断言导入）。
- **5.5**：非 tests/ 面零命中 ✓（唯一规则面举例 `docs/standards/07-客户端运行时与界面.md:148` 的 `badge/model-badge.tsx` 属票面明列排除，且确为条款举例而非能力描述）；tests/ 命中 29 行为 `design.md:146-149`、`:383-384` 明令保留的残留键兼容用例与「不注册 `model-badge`」守卫。

### 5. 发现（均非阻塞）

1. **FYI（规格文本张力，转 4.1）**：票面「上述残留检索零命中」与 `design.md` 明令保留的测试守卫不可同时成立；实现者已在 CONCERNS 如实披露。建议特性级校验把「tests/ 命中属允许面」记为显式豁免，不改本票。
2. **FYI**：需求 4.4 的「不再消费」在源码层成立、测试层不成立（反断言导入）；共享 README 现以消费文件列如实指向 `tests/smoke.spec.ts`，为门禁绿前提下的唯一如实写法。
3. **Suggestion**：`impl-3.2.md` 的 `RC:` 写成「1（…）」说明句，回执契约的该字段期望纯数字；实质取值（1）经复跑属实，说明宜移入正文或 CONCERNS。
