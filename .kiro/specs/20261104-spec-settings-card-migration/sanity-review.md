# Sanity Review

> 独立评审（未参与生成），怀疑视角，判据：**一个不知情的实现者照这份 spec 执行，会不会做错**。
> 评审对象：`requirements.md`(115) / `design.md`(631) / `tasks.md` / `brief.md` / `spec.json`。

## 结论

**FOLLOW-UP REQUIRED**

三方叙事整体连贯（51 条验收标准在 design 与 tasks 里双向闭合，无幽灵编号，行号抽查全中），但存在 **6 条会让实现者做错或卡死的缺陷**：四条对照现有仓库即失败（`readWorktreeSwitches` 签名、需求 2.1 判据、壳基线未提交下的 5.3 判据），一条需求措辞（需求 4.3）；另有 1 条低危措辞。

## 一致性核对

映射闭合，无缺失项：

- requirements → design：51 条验收标准在 `design.md §Requirements Traceability`（189–243 行）**51/51 命中**，用 `comm` 双向比对，缺项为空、幽灵编号为空。
- design → tasks：51 条编号**全部**被至少一个任务的 `_Requirements:_` 引用（union 去重后恰好 51），无引用不存在的编号。
- 覆盖密度合理：`3.6` / `3.7` / `2.5` / `5.3` / `6.5` 这类"跨包共性"落在 1.1 / 5.2，逐包实例落到 1.x–7.x 的特殊点，不靠单条任务吞掉整节。
- 编号顺序与依赖一致：批 A(2.1–2.3) → 2.4；批 B(3.2) → 3.4；批 C(4.1–4.2) → 4.3；5.1 → 5.2 → 5.3 链完整。

落点表缺口（已由任务承接，不构成失败）：`design.md §Modified Files`(144–158) 只登记"6 包共通五类 + 6 个特殊点文件"，**未登记** cost-panel / open-in-editor / session-notification 三包新增 `CONFIG_DEFAULTS` 的落点；任务 1.3 自承接并明说"在实现提交说明里注明"。可接受。

需求侧缺失清单：**无**（不存在"需求有、任务无"）。但有两处"需求有、design 与 tasks 都给不出自洽答案"，列入下方矛盾清单。

## 矛盾清单

### 1. 需求 2.1 的机检判据永不可能变绿（严重）

- **位置**：`requirements.md:39`；`tasks.md` 4.3（"只允许 figma-mcp 一处"）、2.3 同款判据。
- **问题**：判据 `rg -n 'useSyncExternalStore' packages/*/src/client/components/settings/` 应"仅剩豁免的一处"。该 glob **同时命中 `dsh-plugin-shared/src/client/components/settings/settings-card-shell.tsx`**（实测 2 行：`:19` import、`:121` 调用），而 shared 是本 spec 的**只读基线、禁止改动**。即便只算 figma-mcp，豁免点也必须写成 import 行 + 调用行（≥2 行），"一处"按行计永不可能成立 → 迁移完成后最小命中数是 4 行。
- **影响**：实现者照 4.3 验收必然判红，只有两条路——宣布失败，或去改 shared（违反需求 8.5 与 5.3 的 `git diff --stat -- packages/dsh-plugin-shared` 为空）。两条都是错的。
- **建议**：判据改为「排除 baseline 路径后只剩 figma-mcp」——`rg -n 'useSyncExternalStore' packages/*/src/client/components/settings/ | rg -v 'dsh-plugin-shared'` 只允许 `figma-mcp-settings-card.tsx` 一处订阅调用；或以「文件数 = 1 且该文件是 figma-mcp 卡」为准。

### 2. 需求 7.2 / design §特殊点 2 的签名改法会打断 4 处行为侧调用（严重）

- **位置**：`design.md:434`（`readWorktreeSwitches(value: WorktreeSwitches | undefined)`）、`design.md:430`、`tasks.md` 2.2"switches.ts：`readWorktreeSwitches` 签名改吃 `value`"。
- **问题**：`readWorktreeSwitches` 是**行为侧门控**在用的读面，实测 4 处在 `packages/dsh-git-worktree/src/client/index.ts`（`:377` / `:504` / `:535` / `:579`，全部传真实 `scope`）。改成只吃 `value` 后这 4 处直接 `tsc` 报错；更根本的是需求 7.2 明确要求"fail-open 三态口径（scope 缺席 / 非 ready → 全开）应当保持不变"，而三态判定需要读 `scope.getSnapshot().status`——签名一旦只吃 `value`，这个能力就被删掉了，需求 7.2 与 design 的落地方式互相拆台。任务 2.2 只写"改签名"，对这 4 处一字未提（虽然 `src/client/index.ts` 在它的 `_Boundary_` 内）。
- **影响**：批 A 必红；实现者被迫现场发明（保留两个读函数 / 给卡另写一份判据），而 design §430 又禁止保留假 scope——极易做成"卡与行为侧两套三态，口径悄悄不一致"。
- **建议**：二选一写死：①行为侧保留 `readWorktreeSwitches(scope)` 不动，另加 `readSwitchesFromValue(value)` 专供卡体；②把三态整体上收到壳的 `value ?? initialDraft`，行为侧改吃 `value` 并说明 `initialDraft = WORKTREE_SWITCH_DEFAULTS` 即全开。design 现在只描述了②的文件面，却把①的函数拿去删。

### 3. 需求 4.3 关于"其余包在 `src/shared/config.ts` 有默认值来源"与仓库事实不符（中）

- **位置**：`requirements.md:65`（"其余包引用各自 `src/shared/config.ts` 现有的默认值来源"）。
- **问题**：实测 `rg -n 'CONFIG_DEFAULTS' packages/*/src/shared/config.ts` 只命中 figma-mcp（+ ui-plus）。**git-worktree 的默认值在 `src/shared/worktree-switches.ts`（`WORKTREE_SWITCH_DEFAULTS`，卡 `:124` 直接引用）**——该包的 `src/shared/config.ts` 里根本没有默认值常量。任务 1.3 用"git-worktree 的既有默认值来源"一句含糊带过，没有点名路径。
- **影响**：实现者按需求去 `src/shared/config.ts` 找落点会找不到，最自然的下一步就是"新造一个 `CONFIG_DEFAULTS`"——正是需求 4.3 后半句明令禁止的动作，且会让默认值出现第四份名字。
- **建议**：需求 4.3 改为按包点名真源（git-worktree → `src/shared/worktree-switches.ts`），或把这 4 包的白名单逐一列出。

### 6. 壳基线未提交，任务 5.3 的"只读基线未改动"判据不成立（中）

- **位置**：`tasks.md` 5.3（"`git diff --stat -- packages/dsh-plugin-shared packages/dsh-ui-plus` 为空，且 `git status --porcelain` 只含 6 包与 `tasks.md`/`spec.json` 的预期文件"）。
- **问题**：壳与样板卡的基线在本 worktree 里**尚未提交**（`git log` HEAD = 627edf2，porcelain 共 17 条，其中 shared / ui-plus 的 baseline 改动是 `M ` 已暂存状态）。因此收口时 `git status --porcelain` **必然**列出这 17 条基线改动，"只含 6 包"的判据无解；而 `git diff --stat`（不带 `--cached`/`HEAD`）只看工作区与索引之差，现在就是空的——对"基线是否被动过"其实没有约束力，判据既过严又过松。
- **影响**：实现者要么误判门禁失败，要么为"清空 porcelain"去 `git reset`/回退基线（灾难性），要么把基线顺手提交进本 spec（混入无关改动）。
- **建议**：开工前先提交壳基线一次（`requirements.md` 的"已完成、不重做"以已提交形态为准），5.3 的判据改为对本 spec 基线提交做差异：`git diff --stat <baseline-sha> -- packages/dsh-plugin-shared packages/dsh-ui-plus` 为空。

### 7. 需求 3.3 把注释行列为"须改落点"（低，不影响执行）

- **位置**：`requirements.md:52` 列 `dsh-figma-mcp/src/client/index.ts:10/:41` 为"当前须改的落点"。
- **问题**：design(376/380/381) 与 tasks(2.1/2.3/3.3) 均标注这几处是**注释**，只改口径、不是 `register` 调用点。
- **影响**：无实质影响（tasks 已注明"注释口径同批改"，5.3 的零命中闸也是含注释计数）；但需求措辞会让人白找一轮。
- **建议**：需求侧把这几处改标为"注释口径同批改"。

## 前置条件核对

- **测试文件**：需求 6.1 点名的 6 个 spec 文件**逐一存在**（`ls packages/<pkg>/tests/client/components/settings/` 逐包确认），无"要补用例但文件不存在"。
- **`CONFIG_DEFAULTS` 落点**：2 包有（figma-mcp）✓；1 包另有真源（git-worktree，路径见矛盾 3）✓；3 包由 1.3 新造（cost-panel / open-in-editor / session-notification），`_Depends: 1.3` 已在 3.2 / 4.1 / 4.2 三处标出 ✓。
- **未落实**：
  - `readWorktreeSwitches` 的行为侧调用点（矛盾 2）——改签名的连带面无人认领。
  - 壳基线（shared / ui-plus）未提交（`git log` HEAD = 627edf2，porcelain 17 条）——5.3 的收口判据依赖一个尚未存在的基线提交（矛盾 6）。
- **已就地修复**：1.1 声明的"每包五处文件面"漏了 1.3 要写的 `src/behaviors/config.ts`，已补注（见文末）。

## 标记可信度

- **(P) 的 Boundary 互斥性：成立。** 批 A（git-worktree / figma-mcp）、批 B（cost-panel）、批 C（session-notification / open-in-editor）三个批内都是不同包，五类文件面天然不相交；实测同一批内无共同路径。`dsh-plugin-shared` / `dsh-ui-plus` 不出现在任何 `_Boundary_` 中 ✓。
- **唯一跨包写点不破坏并行**：1.3 跨三包写 `src/shared/config.ts` + `src/behaviors/config.ts`，但它**不是 (P)**，且下游 3.2 / 4.1 / 4.2 都标了 `_Depends: 1.3` → 不会与批 B / C 并发。
- **`_Depends_` 漏标：未发现。** 你点名的 1.3 → 3.2 / 4.1 / 4.2 三处**全部标了**（`design.md` 未标，tasks 标了，属 tasks 更严）；2.4 / 3.4 / 4.3 都依赖本批三包 ✓；5.1 → 5.2 → 5.3 链闭合 ✓；1.2 的基线读数被 2.4/3.4/4.3/5.1/5.3 引用但只作对照值、不构成执行依赖，不标 `_Depends_` 可接受。
- **批划分与 design 一致**：A=2 包（1–3 字段）、B=2 包（多字段/包装层/类型面）、C=2 包（编辑器形态），与 `design.md §并行可行性判定`(593–599) 逐包对得上。
- **已就地修复的标记错误**：2.2 原文"`makeFallbackScope()` 与其两处调用（`:69` / `:100`）"不准确——实测只有 `:100` 一处调用，`:69` 是 `readDraft` 用 `getSnapshot: () => ({ status:'ready', value: draft })` 伪造 scope 再喂 `readWorktreeSwitches`（另一个该删的对象）。已改写为"唯一调用 `:100` + 删 `readDraft`(`:68`–`:70`)"。

## 已实核的命令结果

1. `rg -n 'CONFIG_DEFAULTS' packages/*/src/shared/config.ts` → 仅 figma-mcp（+ui-plus）命中；cost-panel / open-in-editor / session-notification / git-worktree **零命中** → 任务 1.3 的"三包缺失"判断属实，但需求 4.3 的"其余包在 config.ts 有来源"不属实。
2. `rg -c 'useSyncExternalStore' packages/*/src/client/components/settings/` → 8 文件命中，其中含 `dsh-plugin-shared/.../settings-card-shell.tsx:2`（基线） → 需求 2.1 的"仅剩一处"判据不可满足。
3. 行号抽查：figma `:73`=`INITIAL_DRAFT`、`:76`=`UNAVAILABLE_SNAPSHOT`、`:259`=`useSyncExternalStore`；worktree `:73`=`makeFallbackScope`；notifications `:289`=`buildOps`；oie `:406/:407/:419/:478` 全部对上 → **行号无漂移，无一处指向别符号**。
4. `rg -n 'initialDraft' packages/dsh-plugin-shared/src/client/components/settings/settings-card-shell.tsx` → `:80` prop 声明、`:122` `snapshot.value ?? initialDraft` → 与 design 的壳契约描述一致（`children({ value, commit, statusOf, disabled })` 在 `:231`）。
5. `ls packages/<pkg>/tests/client/components/settings/` × 6 包 → 需求 6.1 的 6 个 spec 文件全部存在；`SettingRow` 已在 shared 基线里 `role={status==='error'?'alert':'status'}`，需求 5.1/5.2 的角色语义不需要新落点。
6. `rg -n 'readWorktreeSwitches' packages/dsh-git-worktree/src/client/index.ts` → `:377/:504/:535/:579` 四处吃 `scope`；`rg -n "name: '" scripts/lib/gates.mjs` → 9 项，与任务 5.2 的"check:all 通过（9 项）"判据形态一致。

## 就地修复清单（tasks.md）

| 位置 | 修了什么 |
| --- | --- |
| 1.1 文件面 | "每包五处"补注 1.3 独占的 `src/behaviors/config.ts`，避免与 1.3 自相矛盾 |
| 2.2 删假 scope | "两处调用（:69/:100）"→"唯一调用 :100 + 删 `readDraft`(:68–:70)"，并写清 :69 伪造的是 `getSnapshot` |
| 迁移模板 F | 补"断言 Save 按钮 / revision 围栏 / 未保存标记 / 深路径 op 的**整块**用例须改写或删除"，点名 cost-panel S1/S3/S6/S7、open-in-editor 与 session-notification 存量套件（存量断言实测：oie 120 行、session-notification 84 行、cost-panel 75 行涉及旧契约） |

以上三处只改计划内部措辞与漏项，未触碰 requirements.md / design.md，未改 `packages/` 下任何代码。
