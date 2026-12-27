---
STATUS: APPROVED
TASK: 14.3
RC: 0
EVIDENCE: task-back/review-14.3.md（本文件）｜/tmp/checkrepo-14.3.log、/tmp/grep-old.log、/tmp/grep-term.log、/tmp/fmt-14.3.log、/tmp/fmt-head.log
---

## 变更摘要

- 边界 WITHIN：`git status --porcelain` 仅 `docs/limits/open-in-editor.md`、`packages/dsh-open-in-editor/README.md` 两处改动（+2 −2），外加未跟踪回执 `impl-14.3.md`；零代码 / 测试 / 根 README / 版本串改动。
- 就地改写成立：两处均为单行替换（`-1/+1`），无追加补丁段、无一级章节增删、两文件内无旧口径残留（`grep '终端'` 仅剩 limits:39 / README:54）。
- 口径与实现一致：`visibleEditorIds`（`src/client/components/menu/visible-editors.ts:56-65`）确为「已装 ∩ `TERMINAL_FAMILY` 非空 → 移除 `terminal`，否则保留」；终端族 8 项在 `EDITOR_ORDER` 内各自成行。两处文档点名的剔除判据真源是 `visible-editors.ts`，名册序 / 族名单 / 位置替代 / 安装源仍指向 `src/shared/editor-catalog.ts`，未把剔除判定误安到 `editor-catalog.ts`。
- README 非「只删关键词」：「有交集时移除泛化「终端」行，否则保留，泛化行是回退形态」同时表达条件剔除与回退形态两义，且保留原有「不存在第二份名单」口径。
- 机械门：`grep -n '终端族剔除\|不在菜单里出现'` 两文件 RC=1 零命中；仓库全域（排除 specs）同条件零命中；`pnpm check:repo` RC=0（18 段，含 `docs: checkDocs` / `limits: checkLimits`）。
- 需求 8.2 旁证：两文件已无「自定义命令」内容（grep RC=1），无与新口径冲突的旧条文。

## 证据明细

### 1. 边界与形态

- `git status --porcelain`：` M docs/limits/open-in-editor.md`、` M packages/dsh-open-in-editor/README.md`、`?? .kiro/specs/.../task-back/impl-14.3.md`（回执，属本票交付物）。
- `git diff --stat`：`2 files changed, 2 insertions(+), 2 deletions(-)` — 各为一条 bullet 的整行替换，无尾部追加段。
- `git diff` 全文只含两处 hunk：limits `:39`（标题「终端族不在菜单里出现」→「终端行是回退形态」）、README `:54`（真源清单「终端族剔除」→「终端族名单」+ 判据点名 + 回退形态说明）。
- 无 `TBD` / `TODO` / `FIXME` / `HACK` / `XXX` 新增，无密钥模式。

### 2. 旧口径零命中

- `grep -n '终端族剔除\|不在菜单里出现' docs/limits/open-in-editor.md packages/dsh-open-in-editor/README.md` → **RC=1**，无输出（/tmp/grep-old.log）。
- 扩展扫描 `grep -n '终端' <两文件>` → 2 命中，均为改写后的新口径（limits:39、README:54）。
- `grep -n '剔除\|整族\|泛化' <两文件>` → 同上 2 行，无第三条。
- 仓库全域 `grep -rn '终端族剔除\|不在菜单里出现'`（*.md/*.ts/*.tsx，排除 `.kiro/specs`）→ 零命中，无跨文件新旧并存。
- `grep -n '自定义命令' <两文件>` → **RC=1**（需求 8.2「不保留自定义命令整段」的现状旁证）。

### 3. 口径正确性（对照实现）

- `src/client/components/menu/visible-editors.ts:58-62`：`terminalHit = installed.some(e => TERMINAL_FAMILY.includes(e.id))`；`roster = EDITOR_ORDER.filter(id => present.has(id) && !(terminalHit && id === TERMINAL_ROW_ID))` → 与文档「有交集即移除泛化行，否则保留」逐字对应；族成员本身不被过滤，符合「各自成行」。
- `src/shared/editor-catalog.ts:33-45`：`TERMINAL_ROW_ID='terminal'`；`TERMINAL_FAMILY` 冻结 8 项 = ghostty / warp / iterm / kitty / windowsterminal / gitbash / gnometerminal / konsole，与 limits 括号内八名逐项对齐。
- 名册事实核对（脚本解析 `EDITOR_ORDER`）：35 项、无重复；8 个族 id 全部在册（位置 25–33 连续段内），`terminal` 亦在册 → 「按名册顺序成行」成立。
- design.md:570 与 tasks.md:292 均把剔除判据定点在 `visibleEditorIds`；README「只在可见行结算一处实现（`src/client/components/menu/visible-editors.ts`）」与之一致，未出现「`editor-catalog.ts` 承担剔除判定」的错误指向。

### 4. 门禁

- `pnpm check:repo` → **RC=0**，尾部 `check:repo通过（扫描 18 段 / 9 包（插件包 8 + 源码直出共享库 1））`；`scripts/check-repo.mjs:1336-1354` 的 `SEGMENTS` 含 `docs: checkDocs`、`limits: checkLimits`，18 段全过即 limits / docs 段零违规（/tmp/checkrepo-14.3.log）。
- 格式门：`fmt:check` = `oxfmt --check packages scripts`（package.json:10），`docs/` 不在其扫描面；`oxfmt --check` 对 HEAD 版 limits 同样 RC=1（既有状态，非本票引入）；README 侧 `oxfmt --check` RC=0，未破 fmt 门。
- 测试：本票零代码改动，未重跑包套件（无改动可验，避免纯浪费）；14.2 已留 `RC=0`（28 文件 / 504 用例）证据，特性级由 15.1 统一收口。

### 5. 非阻塞备注

- **FYI（节位）**：limits 条目现落于「已知功能缺口（不修的理由）」节，改写后主体是行为口径而非缺口；末句「这是名册层的既定口径，不提供开关」保留了「不修的理由」，节位仍可自洽，不改。
- **FYI（充分条件）**：「只在已装集合与终端族无交集时保留」是必要条件式表述，泛化行另受「名册 × 已装」门约束；README:57「菜单含名册中已装的编辑器行」与需求 1.9 原文同为该简化口径，无偏离，无需补字。
