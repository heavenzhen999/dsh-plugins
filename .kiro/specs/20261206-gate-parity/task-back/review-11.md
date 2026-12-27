---
VERDICT: APPROVED
TASK: 12
RC: 0（全量 check-repo RC=1，唯一 1 处为基线 R-1-CM-RT-14）
EVIDENCE: task-back/review-11.md
---

## 变更摘要

- 独立核过、未采信回执：`ccdc1f3b` 只改 5 个文件（`scripts/check-repo.mjs`、DOC-6 判定方式与负例复验两行、`docs/门禁规范.md` DOC 行、回执、探针），`packages/**` 与 `tasks.md` 零改动，条款标题与编号零改动。
- 新支落点是 `PATH_ANCHORS_PKG_NAME = /^dsh-[a-z0-9-]+$/`（`check-repo.mjs:3707-3708`），判定在 `:3915-3918`：位于 `PATH_ANCHORS_PKG`（`src`/`tests`）之后、`PATH_ANCHORS_ROOT` 静默兜底（`:3919`）之前，且不被更早任何支吃掉；`UP ` 引用不双报。
- 消息 = 「注释里的仓内路径须基于仓根写全路径：<token> → packages/<local>」，满足 design「给出改写后的期望」，任务书负例配方的引文是它的子串。
- 自建 43 例最小仓（真跑 `node scripts/check-repo.mjs docs`，逐例独立实例）：41 例按预设期望一致；2 类「新纳面的边界」实测被纳入报出（nested `dist/`/`lib/`/`node_modules/`、仓名前缀 `dsh-plugins/…`），属可改进不属违规，列 Suggestion/FYI。
- 独立 RED 复核：把新支从脚本副本删掉后同一实例 0 命中，装回即 1 命中——新支是唯一成因，RED 成立；探针为真跑真实脚本，非 mock。
- 机械读数：`docs`/`config`/`faces`/`barrel`/`standards`/`oxfmt`/`lint` 全 RC=0，`docs` 段 `R-1-CM-DOC-6` 0 条（任务 11 存量清理有效），探针 a15 0/12、a10 0/6、a18 0/13、a5-cross-fn 0/14、a5-cache-gap 4/4。
- 结论：**APPROVED**，阻断 0 条，Suggestion 3 条、FYI 2 条。

## 证据明细

### 1 提交边界与卫生（命令表）

| 命令 | 读数 |
| --- | --- |
| `git show ccdc1f3b --stat` | 5 文件、+251 / −112；无 `packages/**`、无 `tasks.md` |
| `git show --numstat` | `check-repo.mjs` 13+/3−、DOC-6 文件 2+/2−、`门禁规范.md` 1+/1−、探针 147+/0−、回执 88+/106− |
| `git show --name-only -- …/tasks.md` | 0 行（未动） |
| `git show --name-only -- packages` | 0 行（未动） |
| `git show -U0 … -- 'docs/standards/1-common-注释与文档.md' \| grep -E '^[+-]#\|^\*\*条款'` | 空（条款标题 / 正文行零改动，只动判定方式与负例复验） |
| `grep -nE 'TBD\|FIXME\|HACK\|XXX'` 三个受控文件 | 无新增占位标记（命中的 `TODO` 全是既有 DOC-7 规则描述） |
| diff 全文 | 无凭据 / 密钥形态 |

`git status --porcelain` 除两笔未跟踪的他人评审文件（`review-9.md`、`review-10.md`）外干净，`*.log` 被忽略、未入库，与回执「不提交 `.log`」一致。

### 2 判级顺序与正则边界（代码核验）

`checkSourceDocs()` 注释循环 `:3900-3923` 的实际顺序：

1. `:3904` 含 `...` → continue
2. `:3905` `PATH_SKIP_HEADS`（`@` / `dist/` / `lib/` / `node_modules/`，**前缀**匹配）→ continue
3. `:3907-3908` 剥 `./`、前导 `/` 后取 `local` / `anchor`
4. `:3909` `PATH_ANCHORS_PKG`（`src`/`tests`，既有 ③ 包根形态）→ 报形态
5. `:3915` **新支** `PATH_ANCHORS_PKG_NAME.test(anchor)` → 报形态 + 期望
6. `:3919` `PATH_ANCHORS_ROOT` 静默兜底 / `:3920` 存在性

四条被点名核验的结论：新支确在静默兜底之前 ✓；`PATH_ANCHORS_PKG` 是 `src`/`tests` 与新支的 `dsh-*` 无交集，不会被更早支吃掉 ✓；`anchor` 由 `local.split('/')[0]` 得来、不含目录分隔符，`^dsh-[a-z0-9-]+$` 只匹配**整段首段**，不会误吞 `dsh-x/src`（首段恒为 `dsh-x`）；`dsh-x.ts` 这类首段带扩展名的整 token 没有 `/`、根本不进 `COMMENT_PATH` ✓；消息期望用 `local` 而非 `token`（`:3916`），实测 `./dsh-beta/src/index.ts` 给出正确的 `packages/dsh-beta/src/index.ts`，比任务书的 `packages/<token>` 更准且更安全。

### 3 自建实例矩阵（43 例，真跑 `node scripts/check-repo.mjs docs`）

搭法：`/tmp/rv31/mini{,2,3}` 各为一个 `git init` 的最小仓（`packages/dsh-alpha` 放被测注释、`packages/dsh-beta` 作被引用包），每例一个 `.ts` 文件、一行注释，逐例取该文件的 `R-1-CM-DOC-6` 条目。

| 例 | 注释里的写法 | 期望 | 实得 | 结论 |
| --- | --- | --- | --- | --- |
| c01 | `dsh-beta/src/index.ts`（目标存在） | 1 + `→ packages/dsh-beta/src/index.ts` | 1，消息逐字符合 | ✓ |
| c02 | `dsh-beta/src/style.css` | 1 + 期望 | 1（`→ packages/dsh-beta/src/style.css`） | ✓ |
| c03 | `dsh-beta/README.md` | 1 + 期望 | 1（`→ packages/dsh-beta/README.md`） | ✓ |
| c04 | `dsh-beta`（单独包名） | 0 | 0 | ✓ |
| c05 | `` `dsh-beta` ``（反引号包名） | 0 | 0 | ✓ |
| c06 | `dsh-beta/.../index.ts` | 0 | 0 | ✓ |
| c07 | `@heavenzhen999/dsh-beta/src/index.ts` | 0 | 0 | ✓ |
| c08 | `dist/dsh-beta/src/index.js` | 0 | 0（另见 d13：`.js` 本就不在扩展面） | ✓ |
| c09 | `lib/dsh-beta/src/index.js` | 0 | 0（同上） | ✓ |
| c10 | `node_modules/dsh-beta/src/index.js` | 0 | 0（同上） | ✓ |
| c11 | `packages/dsh-beta/src/index.ts`（存在） | 0 | 0 | ✓ |
| c12 | `packages/dsh-beta/src/missing.ts` | 1「不存在」 | 1「注释引用了不存在的路径」 | ✓ |
| c13 | `tsconfig.json` / `package.json` / `SKILL.md` | 0 | 0 | ✓ |
| c14 | `helper.ts`（包内不存在） | 0 | 0 | ✓ |
| c15 | `probe-unique.ts`（包内唯一存在） | 1 | 1（`→ packages/dsh-alpha/src/probe-unique.ts`，既有「包内唯一命中」支） | ✓ |
| c16 | `src/index.ts` | 1（既有 ③） | 1 | ✓ |
| c17 | `dsh-plugins/README.md` | 实测 | 1，期望 `packages/dsh-plugins/README.md` | ⚠ Suggestion-2 |
| c18 | `foo/dsh-x/a.ts` | 0 | 0 | ✓ |
| c19 | `https://example.com/dsh-beta/src/index.ts` | 0 | 0（首段 `https:`） | ✓ |
| c20 | `UP dsh-beta/src/index.ts` | 1（UP 文案） | 1「UP 引用须写宿主仓根全路径」，无形态双报 | ✓ |
| c21 | `dsh-beta/src/index.ts:12` | 1 | 1 | ✓ |
| c22 | `packages/dsh-beta/src/index.ts:12` | 0 | 0 | ✓ |
| c23 | `dsh-beta/dist/index.js` | 0（`.js`） | 0 | ✓ |
| c24 | `dsh-beta/src`（无扩展名） | 0 | 0 | ✓ |
| c25 | 字符串字面量（非注释）`'dsh-beta/src/index.ts'` | 0 | 0 | ✓ |
| d01 | `dist/dsh-beta/src/index.ts` | 0 | 0（首段 skip） | ✓ |
| d02 | `lib/dsh-beta/src/index.ts` | 0 | 0 | ✓ |
| d03 | `node_modules/dsh-beta/src/index.ts` | 0 | 0 | ✓ |
| d04 | `dsh-beta/dist/index.ts` | 实测 | 1（`→ packages/dsh-beta/dist/index.ts`） | ⚠ Suggestion-1 |
| d05 | `dsh-beta/lib/index.ts` | 实测 | 1 | ⚠ Suggestion-1 |
| d06 | `dsh-beta/node_modules/x/index.ts` | 实测 | 1 | ⚠ Suggestion-1 |
| d07 | 块注释 `/* 见 dsh-beta/src/index.ts */` | 1 | 1 | ✓ |
| d08 | `./dsh-beta/src/index.ts` | 1 + 正确期望 | 1（`→ packages/dsh-beta/src/index.ts`） | ✓ |
| d09 | `dsh-beta/src/index.tsx` | 1 | 1 | ✓ |
| d10 | `dsh-beta/schema.json` | 1 | 1 | ✓ |
| d11 | `dsh-beta.md`（散文，非路径） | 0 | 0 | ✓ |
| d12 | `dsh-beta/src/index.mjs` | 1 | 1 | ✓ |
| d13 | `dsh-beta/src/index.js` | 0 | 0（`FILE_EXT` 无 `js`，见 FYI-1） | ✓ |
| e01 | `` `dsh-beta/src/index.ts` ``（行内代码） | 1 | 1 + 期望 | ✓ |
| e02 | 块注释内行内代码 | 1 | 1 | ✓ |
| e03 | `dsh-plugins/docs/standards/x.md` | 实测 | 1，期望 `packages/dsh-plugins/docs/standards/x.md` | ⚠ Suggestion-2 |
| e04 | `dsh-beta.ts`（首段带扩展名、无目录段） | 0 | 0 | ✓ |
| e05 | `dsh-beta/src/index.ts:7`（带行号） | 1 | 1 | ✓ |

独立 RED 复核（不采信回执）：把新支 6 行从 `scripts/` 副本中删除，同一实例 `docs` 段该文件 `R-1-CM-DOC-6` = **0 条**；装回原脚本 = **1 条**。新支即该命中的唯一成因，且删除后该形态确实静默放过（正是 A15① 要堵的旁路）。

### 4 条款回填与门禁规范行

- `1-common-注释与文档.md:66`：③ 由「以 `src/`、`tests/` 起头的包根形态与「包内唯一命中的裸文件名」」改为「首段分类的形态违规面：…首段是包短名（`dsh-<包>/src/…`，报出时给出 `packages/<token>` 的期望）的跨包短名形态，与「包内唯一命中的裸文件名」」；判定面句补「单独的包名（`dsh-<包>`）不是文件引用、同样不进判定」。与实现同宽：实测 c04/c05/c24 全 0、c01–c03/e01/e05 全 1。
- 「不判」六项逐项在位、未被扩写：含 `...`、`@scope/pkg/...`、`dist/` 与 `lib/`、`node_modules/`、工具链固定文件名、包内零命中或重名裸文件名——回执所称「清单不变」属实（`PATH_SKIP_HEADS` 数组、`BARE_FILE`、`TOOL_FILE_NAMES` 三处在 diff 里零改动，只有上方说明注释被精确化）。
- `1-common-注释与文档.md:68` 负例行追加的引文与实测输出**逐字相同**（含 `→ packages/dsh-figma-mcp/src/index.ts`）。
- `docs/门禁规范.md:18`：只加「（首段包短名并入 ③ 的形态违规）」，「已落地」状态列未改；与条款 ③ 的编号一致，不矛盾。
- 与 DOC-3 无交集（DOC-3 只判模块首部 JSDoc）；与需求 8.1–8.4 对齐：8.1 ✓（形态 + 期望）、8.2 ✓（c11/c22 = 0）、8.3 ✓（`...`/`@scope`/首段构建产物名实测 0；nested 形态见 Suggestion-1）、8.4 ✓（真实仓 `docs` 段 0 条、RC=0）。

### 5 机械读数（本仓，工作树 = `ccdc1f3b`）

| 命令 | RC | 尾部读数 |
| --- | --- | --- |
| `node scripts/check-repo.mjs docs` | 0 | 通过（1 段 / 9 包）；`R-1-CM-DOC-6` 0 条 |
| `… config` / `… faces` / `… barrel` | 0 / 0 / 0 | 通过 |
| `node scripts/check-standards.mjs` | 0 | 19 个族登记、143 条条款、31 条规则登记 / 31 条启用 |
| `npx oxfmt --check scripts` | 0 | 21 files |
| `pnpm lint` | 0 | `oxlint --deny-warnings` 无输出 |
| 探针 `a15-doc-path.mjs` | 0 | 失败 0 条 / 共 12 条 |
| 探针 `a10-compose` / `a18-anchor` / `a5-cross-fn` / `a5-cache-gap` | 0 / 0 / 0 / 0 | 0/6、0/13、0/14、4/4 |
| `node scripts/check-repo.mjs`（全量） | 1 | 唯一 1 处：`packages/dsh-figma-mcp/src/shared/config.ts` `R-1-CM-RT-14`（基线，非本笔引入） |

### 6 回执偏差实况比对（以实测为准）

- ① 行号漂移：属实——常量在 `:3704-3711`、循环在 `:3889-3928`，回执给的实况与代码一致，任务书的 `:3459-3476` 已失效。
- ② 消息尾部 `→ packages/<token>`：属实且**不是**偏离——`design.md:663` 明确要求「给出改写后的期望路径 `packages/<token>`」，实现取 `local` 更稳；任务书负例引文仍为子串。
- ③ 探针 ⑥ 改口径：属实，且改得对——`src/index.ts` 自 2026-12-01 起就是 ③ 的既有违规，实测 1 条；任务书写「→0」是任务书笔误。我另测「包内唯一存在的裸文件名」= 1（c15），说明该支行为与条款「零命中或**重名**不判」一致。
- ④ `impl-12.md` 被覆盖：仅能从提交后的内容核对（当前内容即任务 12），旧版本不可见，不复核、不采信。
- ⑤ 引用面计数（22 处 / 614 处）：口径与任务书的 19 / 10 不同（我的粗算跨全域 163 个 `UP ` token，包含 docs 散文面），未做逐一对齐；但真实仓 `docs` 段 `R-1-CM-DOC-6` = 0 条且 RC=0，`UP ` 面与 `packages/` 全路径面均未被新支干扰（c11/c20/c22 可复核）。

## 阻断

无。

## Suggestion

1. **新支把「包短名 + nested 构建产物目录」纳入报出**（d04/d05/d06 各 1 条，期望给到 `packages/<pkg>/dist/…` 这类不可入库路径）。条款「不判」的写法是「`dist/` 与 `lib/` 构建产物名」，代码实际按**首段** `startsWith` 跳过。现状真实仓 0 命中、且该形态本身确实是错写法，故不阻断；建议下次改该行时把「首段命中才不判」写明，或让新支在第二段起命中构建产物目录时只报基句、不拼期望。
2. **仓名前缀被当包短名**：`dsh-plugins/README.md`、`dsh-plugins/docs/standards/x.md` 均命中，且给出的期望 `packages/dsh-plugins/…` 是错的（`dsh-plugins` 不是包）。这与任务书的 `^dsh-[a-z0-9-]+$` 判据一致，属规格选择而非实现偏差；若保留，建议在条款里注明「首段形如 `dsh-*` 一律按包短名处理，仓名前缀同样按违规报」，免评审误判为门禁 bug。
3. **探针可补两形态**：反引号包住的路径（e01）与带行号后缀（e05）当前各 1 条、行为正确，但探针 12 例未覆盖；补两例成本极低，可防后人对 `PATH_TOKEN_CHAR` 的改动回归。

## FYI

1. 判定方式行写「判据只判**以文件扩展名结尾**的引用（… / `js` / `mjs` / …）」，但 `FILE_EXT` 无 `js`：实测 `src/index.js`、`dsh-beta/src/index.js` 均 0 条（d13/c23）。此差异早于本任务（该句在提交前后逐字相同），非本笔引入；下次改该行时顺带修正。
2. 任务书「把 ① 的『首段不是已知锚点即跳过』改写成『首段是包短名即按形态违规』」与条款实况不符——① 是机器绝对路径，无该句；实现者把它落在 ③（形态违规面），与「首段分类」的意图一致，属任务书表述不准，不是实现偏差。
