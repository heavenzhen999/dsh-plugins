---
STATUS: READY_FOR_REVIEW
TASK: 12
RC: 0
EVIDENCE: task-back/impl-12.log
---

## 变更摘要

- 判据：`checkSourceDocs()` 注释循环新增 `PATH_ANCHORS_PKG_NAME`（`/^dsh-[a-z0-9-]+$/`）一支——token 首段是包短名、且 token 以已知扩展名收尾时，按形态违规报「注释里的仓内路径须基于仓根写全路径：<token> → packages/<token>」，`continue` 在 `PATH_ANCHORS_ROOT` 的静默跳过兜底之前；包目录不存在（拼错的包名）同样报形态，不另报「不存在」。
- 判定面：沿用 `COMMENT_PATH` 的取法，只覆盖以已知文件扩展名收尾的路径 token；单独的包名、`...`、`@scope/`、`dist/`、`lib/`、`node_modules/`、工具链固定文件名、包内零命中或重名的裸文件名，全部照旧不判。
- 回填：`R-1-CM-DOC-6` 判定方式 ③ 并入「首段是包短名即按形态违规」（给出 `packages/<token>` 期望）、判定面句补「单独的包名不是文件引用」，负例复验追加本例；`docs/门禁规范.md` §1 的 `R-1-CM-DOC-` 行承载描述补「首段包短名并入 ③ 的形态违规」。
- 探针：新建 `task-back/probes/a15-doc-path.mjs`（十二例，独立跑真实 `node scripts/check-repo.mjs docs`，不导入判定器）——RED 失败 2/12（RC=1）→ GREEN 失败 0/12（RC=0）。
- 端到端：仓内注入 1 条命中（RC=1）→ `git checkout --` 还原后零命中（RC=0）。
- 存储：3 个受控文件 + 本回执 + 探针；`packages/**` 零残留改动（注入已还原），`*.log` 不入库。

## 证据明细

### 实现落点表

| 文件 | 行 | 内容 |
| --- | --- | --- |
| `scripts/check-repo.mjs` | 3707-3708 | 新增常量 `PATH_ANCHORS_PKG_NAME = /^dsh-[a-z0-9-]+$/`，注释写明「首段命中即按形态违规报」 |
| `scripts/check-repo.mjs` | 3710 | `PATH_SKIP_HEADS` 的说明精确为「`@scope/` 包名形态」（原「包名形态」与新支歧义） |
| `scripts/check-repo.mjs` | 3889-3893 | 注释循环说明块补「首段是包短名（漏写 `packages/` 前缀）按形态违规报，排在静默跳过兜底之前」 |
| `scripts/check-repo.mjs` | 3913-3921 | 新增分支：`PATH_ANCHORS_PKG_NAME.test(anchor)` → 形态违规 + `packages/<local>` 期望；位于 `PATH_ANCHORS_ROOT` 兜底之前 |
| `docs/standards/1-common-注释与文档.md` | 66 | 判定方式 ③ 改为「首段分类的形态违规面」：包根形态 / 包短名形态 / 包内唯一裸文件名；判定面句补「单独的包名（`dsh-<包>`）不是文件引用」 |
| `docs/standards/1-common-注释与文档.md` | 68 | 负例复验追加 `2026-12-07（A15①）`：`注释里的仓内路径须基于仓根写全路径：dsh-figma-mcp/src/index.ts → packages/dsh-figma-mcp/src/index.ts` |
| `docs/门禁规范.md` | 18 | §1 `R-1-CM-DOC-` 行的承载描述补「（首段包短名并入 ③ 的形态违规）」；「已落地」状态列未改 |

### 探针表（`task-back/probes/a15-doc-path.mjs`，十二例）

| # | 形态 | 期望 | RED（实现前） | GREEN（实现后） |
| --- | --- | --- | --- | --- |
| 1 | `dsh-fixture/src/index.ts`（包目录存在） | 1 条 + `packages/<token>` 期望 | 0 条 FAIL | 1 条 OK |
| 2 | `dsh-figma-mcp/src/index.ts`（包目录不存在） | 1 条（形态，不报不存在） | 0 条 FAIL | 1 条 OK |
| 3 | `dsh-figma-mcp`（单独包名） | 0 | 0 OK | 0 OK |
| 4 | `.../dsh-fixture/src/index.ts` | 0 | 0 OK | 0 OK |
| 5 | `@heavenzhen999/dsh-fixture/src/index.ts` | 0 | 0 OK | 0 OK |
| 6 | `dist/dsh-fixture/src/index.ts` | 0 | 0 OK | 0 OK |
| 7 | `lib/dsh-fixture/src/index.ts` | 0 | 0 OK | 0 OK |
| 8 | `node_modules/dsh-fixture/src/index.ts` | 0 | 0 OK | 0 OK |
| 9 | `packages/dsh-fixture/src/index.ts`（全路径且存在） | 0 | 0 OK | 0 OK |
| 10 | `tsconfig.json`（工具链固定文件名） | 0 | 0 OK | 0 OK |
| 11 | `helper.ts`（包内零命中裸文件名） | 0 | 0 OK | 0 OK |
| 12 | `src/index.ts`（既有 ③ 支不回归） | 1 条 | 1 条 OK | 1 条 OK |

RED 读数：`失败 2 条 / 共 12 条`，RC=1（例 1、2）。GREEN 读数：`失败 0 条 / 共 12 条`，RC=0。

### 端到端注入表（仓内真实文件）

| 步骤 | 命令 | 读数 |
| --- | --- | --- |
| 注入前 | `node scripts/check-repo.mjs docs` | RC=0，`R-1-CM-DOC-6` 0 条 |
| 注入 `// 见 dsh-figma-mcp/src/index.ts` 到 `packages/dsh-figma-mcp/src/index.ts` | `node scripts/check-repo.mjs docs` | RC=1，1 条：`packages/dsh-figma-mcp/src/index.ts:234: R-1-CM-DOC-6: 注释里的仓内路径须基于仓根写全路径：dsh-figma-mcp/src/index.ts → packages/dsh-figma-mcp/src/index.ts` |
| `git checkout -- packages/dsh-figma-mcp/src/index.ts` | `node scripts/check-repo.mjs docs` | RC=0，0 条 |

### 验收读数表（实现后，末次）

| 命令 | RC |
| --- | --- |
| `node scripts/check-repo.mjs docs` | 0 |
| `node scripts/check-repo.mjs config` | 0 |
| `node scripts/check-repo.mjs faces` | 0 |
| `node scripts/check-repo.mjs barrel` | 0 |
| `node scripts/check-standards.mjs` | 0（19 个族登记、143 条条款、31 条规则登记 / 31 条启用） |
| `npx oxfmt --check scripts` | 0 |
| `pnpm lint` | 0 |
| `task-back/probes/a10-compose.mjs` | 0（失败 0 / 6） |
| `task-back/probes/a18-anchor.mjs` | 0（失败 0 / 13） |
| `task-back/probes/a5-cross-fn.mjs` | 0（失败 0 / 14） |
| `task-back/probes/a5-cache-gap.mjs` | 0（零命中 4 / 4） |
| `task-back/probes/a15-doc-path.mjs` | 0（失败 0 / 12） |

### 边界核对

- `git status --porcelain` 改动面 = `scripts/check-repo.mjs`、`docs/standards/1-common-注释与文档.md`、`docs/门禁规范.md` 三个受控文件 + 本回执 + 新探针；`packages/**` 零改动（注入已还原，`git diff -- packages` 为空）。
- 条款正文与编号未动（只改 `R-1-CM-DOC-6` 的判定方式 / 负例复验两行与 `docs/门禁规范.md` 的一行承载描述）；`tasks.md` 未动；未触碰 `task-back/review-10.md` 与他人文件。
- 「不判」清单零新增条目：新支复用既有 `COMMENT_PATH` 判定面与既有跳过条件；`UP ` 引用面与 `packages/` 全路径引用面照旧放行（改动前后 `docs` 段均 RC=0）。
- 未提交 `*.log`（`task-back/impl-12.log` 按约定不入库）。

### 判定口径与偏差（自查）

1. **行号漂移**：任务书写 `checkSourceDocs()` 注释循环 `:3459-3476`、token 分类常量 `:3263-3271`；实况是循环 3889-3928、常量 3687-3714（前序任务加长了文件）。按实况落点，逻辑位置与任务书一致（注释循环内、静默跳过兜底之前）。
2. **消息文案多给期望**：`design.md:663` 要求「给出改写后的期望路径 `packages/<token>`」、需求 8.1 要求「给出改写为仓根全路径的期望」，故消息基句（「注释里的仓内路径须基于仓根写全路径：<token>」）之后追加 `→ packages/<token>`；`design.md:677` 的「复用同一文案」按基句理解。任务书负例配方引用的前缀仍是本消息的子串。
3. **探针 ⑥ 的口径修正**：任务书写「包内裸文件名（`src/index.ts`）→ 0」，但 `src/` 起头的包根形态自 2026-12-01 起就是 DOC-6 ③ 的既有违规（实测 1 条）。按「以代码实况为准」：⑥ 改为「包内零命中的裸文件名（`helper.ts`）→ 0」，另立 ⑥′ 断言 `src/index.ts` 仍 1 条，确保既有支不回归。
4. **回执文件名冲突**：`impl-12.md` 原内容为任务 6 第 7 轮整改的回执（提交 `f78be2be` 误写入本文件名），本次按约定覆盖；任务 6 的正式回执在 `impl-6.md`。
5. **引用面计数**：本轮按脚本同款正则实测 `UP ` 引用 22 处、以 `packages/` 起头的注释路径 token 614 处，全部被 `docs` 段放行（RC=0）。任务书的「19 处 / 10 处行号引用」是 spec 撰写时的读数，差异来自前序任务新增引用，本轮无回归（改动前后 `docs` 段均 RC=0）。
