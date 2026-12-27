---
STATUS: READY_FOR_REVIEW
TASK: 4.3 设计 token 镜像与深色映射（整改轮 2 · 门禁冲突）
RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0
EVIDENCE: .kiro/specs/20261114-cost-panel-config-providers/task-back/impl-4.3.log
---

## 变更摘要

- **载体选了 `settings/cost-panel-settings-card.module.css`**：它是插件内唯一**必然注入**的一份样式表——`settings/register.ts` 静态 import `cost-panel-settings-card.tsx`，该 tsx 静态 import 本 css，bundle 加载即注入，故不需要 `index.ts` 副作用导入（该导入已回退）。另两个候选都不成立：`panels/*.module.css` 属 7.x/8.x 将被替换的组件、`components/` 本包尚无文件；`settings` 亦在落点表 `CLIENT_TABLE_DIRS` 内（`styles` 不在）。
- 迁移：删 `src/client/styles/` 与 `tests/client/styles/` 两个目录；变量块（`:root` 38 条 + 深色块 15 条）并入上述样式表尾部并写明「插件级 design token 载体，后续 5.x/7.x/8.x 共用」；测试迁到 `tests/client/components/settings/tokens.spec.ts`，`TOKEN_REL` 改指新载体。
- **断言一条没放宽**：因载体与组件类名同文件，整文件豁免会给出一个假绿面，故把豁免面收窄到「`:root` 与深色块内的声明」——`splitTokenBlocks()` 剥掉这两段，其余正文照旧零字面量要求。自证：向 `.card` 加 `color:#123456` → 转红（`（未登记）: #123456`）。
- 三次变异迁移后复做、判别力不变：M1 深色 `text→#3a3a40` 报 1.64:1；M2 浅色 `muted→#70707a` 报不一致；M3 `view.ts` 新增 `#123456` 报登记集不符。还原后 `git diff --stat HEAD -- packages/dsh-cost-panel/src` 仅样式表 +90 行。
- 保留其余既有判别力：浅色逐项解析比对、深色 WCAG 实算对比度、深浅同源、字面量多重集（含 `.ts`）、后缀集合校验、选择器唯一性、欠账不得挂空条。
- `design/cost-panel-sidebar/tokens.css` 的深色块未动（仅把注释里的镜像路径改指新文件）。产物核对：`lib/client.js` 含 `--dcp-bg` 与 `body[data-ds-dark-theme]`，样式来源 tagId 为 `cost-panel-settings-card.module.css`，旧路径零残留。
- 未改 tasks.md（工作区里 tasks.md 的勾选是控制器早前所改，非本轮）。

## 证据明细

见同目录 `impl-4.3.log`：整改前 `check:repo` 报 2 条（R-2-CM-PKG-3 / R-1-CL-I18N-4）已复现；六条验收命令 RC 全 0（43 文件 / 1185 例；`check:repo` 通过，扫 18 段 / 9 包）；豁免面收窄自证 1 红；M1/M2/M3 三次变异实测输出与还原核对。
