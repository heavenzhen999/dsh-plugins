RC=0 ｜ 失败清单：无

# V1 特性级校验 · 全量套件与覆盖矩阵

- 校验对象：feature `20261111-figma-tools-context-slim`，全部 15 个已完成任务（1.1–7.1）
- 校验时点：工作区 HEAD `2db3f9e`，`git status --porcelain` 干净（本文件与其 `.log` 为本次新增，未提交）
- 原始输出：`task-back/validate-full-test.log`（68,727 B）｜`task-back/validate-full-check.log`（99,833 B）

---

## 1. 全量测试套件（`pnpm test`，RC=0）

8 包全绿，无失败、无跳过。

| # | 包 | Test Files | Tests | 结果 |
|---|----|-----------|-------|------|
| 1 | dsh-plugin-shared | 15 | 157 | PASS |
| 2 | dsh-figma-mcp | 18 | 455 | PASS |
| 3 | dsh-open-in-editor | 28 | 484 | PASS |
| 4 | dsh-cost-panel | 26 | 739 | PASS |
| 5 | dsh-session-notification | 13 | 213 | PASS |
| 8 | dsh-ui-plus | 7 | 55 | PASS |
| 10 | dsh-git-worktree | 40 | 939 | PASS |
| — | **合计** | **169** | **3,358** | **全绿** |

日志内 1 处 `FAIL` 字样为 `tool-registry.spec.ts` 的**负例用例名**（「注入负例…同一断言 FAIL 并打印超限字节数」），非失败。

## 2. 全量门禁（`pnpm check:all`，RC=0）

9 项全过：`lint` / `fmt:check` / `check:repo` / `check:standards` / `check:gate` / `check:git` / `typecheck` / `test` / `build`（末行「check:all 通过（9 项）」）。

机械检查（特性边界 `packages/dsh-figma-mcp/src`）：TBD/TODO/FIXME/HACK/XXX **0 处**；硬编码密钥 **0 处**；`src/tools/figma-approval-reset.ts` **已删除**（路径不存在）。

冒烟：本包为 DSH 插件，无独立可启动进程；以 `check:all` 的 `build` 产出 `lib/` 构建物 + 单包 455 测试全绿作为等价存活证据（design.md 手工验证只要求预算复测与文档浏览，均已覆盖）。

---

## 3. 需求覆盖矩阵（19/19）

实现位均为仓内路径；`TR` = `packages/dsh-figma-mcp/tests/tools/tool-registry.spec.ts`，`TM` = `packages/dsh-figma-mcp/tests/tools/shared/tool-map.spec.ts`，`IDX` = `packages/dsh-figma-mcp/tests/behaviors/index.spec.ts`，`SB` = `packages/dsh-figma-mcp/tests/skill-bundle.spec.ts`。

| 需求 | 摘要 | 实现位 | 测试位 | 判定 |
|------|------|--------|--------|------|
| 1.1 | 5 个声明合计 ≤7,000 字符 | `src/tools/shared/tool-runtime.ts:174/176/190/209/293`（5 组参数）+ `src/tools/figma-{status,files,read,edit,delete}.ts` 说明去重；口径函数 `TR:514 measureToolDeclarations` | `TR:778-790`「5 个工具声明合计 ≤ 7,000 字符——需求 1.1 的硬界」（实测 **6,958**，余 42）；`TR:544-571` 口径非空转 | 满足 |
| 1.2 | 参数定义只留三类必守约束 | `tool-runtime.ts:188 ID_HINT`（约束一）、`:271-277 ops`（约束二）、`:196-200 detail`（约束三） | `TR:397-417`「白名单外参数不带 description，也不含任何中文说明」；`TR:419-449`「三类硬约束各有一条可读语义」 | 满足 |
| 2.1 | 技能正文提供 kind→参数速查 | `packages/dsh-figma-mcp/SKILL.md:153`「## 9. kind → 参数速查」+ `:173/209/288` 三表 | `SB:121-137`「速查节存在…」「表覆盖全部 kind 且与常量逐字相等」（31/74/8） | 满足 |
| 2.2 | 技能正文不含项目视觉规格 | `SKILL.md` 全文（无 hex/尺寸/字号/本仓路径） | `SB:139-143` 规格探针 = []；`SB:145-160` 扫描器负例（非空转） | 满足 |
| 2.3 | 三类约束表述与工具声明一致 | `SKILL.md:164-171`「§9.1 三类硬约束（与工具声明同文）」 | **无自动化断言**；本次人工逐条核对：id 引号（「须为带引号的字符串」）、`batch.ops` 的 tool/params 同级与单批 ≤20、`detail` 仅 kind=context 三档默认 full——三处与 `tool-runtime.ts:188/271-277/196-200` 一致，无两种说法 | 满足（测试位为人工核对，见 CONCERNS） |
| 3.1 | 工具目录恰 5 个入口 | `src/tools/shared/tool-map.ts:16 FACADE_TOOL_NAMES`（5 项）+ `src/tools/index.ts:39-45 TOOL_UNITS`（5 条）；旧工具文件已删 | `TM:146-149` 恰 5 项且顺序固定；`TR:212-283`「装配 · 5 个原生工具的注册」；`TR:285-304`「注册面 · 撤销入口已删除」 | 满足 |
| 3.2 | 调用旧工具名返回不存在错误 | `tool-map.ts:318 mapCall` 无撤销分支；注册面不含该名 | `TM:151-156` 不在 FACADE/WRITE/POLICY；`TM:158-167` 旧名不返回 `ok:true`（`@ts-expect-error` 钉死类型面）；`TR:295-304` | 满足 |
| 3.3 | 文档工具列表无旧入口 | `README.md:64-72`（5 行工具表）；`docs/limits/figma-mcp.md:24`「5 个 facade 入口」 | 人工核对：两处 `grep figma_approval_reset` = 0；README 表恰 5 行 | 满足（文档需求，人工核对） |
| 4.1 | 启用真→假注销 5 个工具 | `src/index.ts:171-188 syncTools`（`want=false` → `toolDisposer()` + 置空）；`:201-204 sync`；`:221-224 volatile-update` | `IDX:360-372`「真 → 假翻转：注册数 5 → 0」 | 满足 |
| 4.2 | 启用假→真重新注册 | `src/index.ts:173-183`（`want=true` 且无 disposer → `registerFigmaTools`） | `IDX:374-384`「假 → 真翻转：注册数 0 → 5」 | 满足 |
| 4.3 | 假期间不触达桥 | `src/index.ts:172-187` 不进入注册分支、不建客户端；桥同由 `mount.remount` 管 | `IDX:349-358`「enabled=false → 0 个工具、不接线、不造桥客户端」（`hoisted.clients` 长度 0）；工具未注册即无调用面 | 满足（断言为间接：无客户端则不可触达，见 CONCERNS） |
| 4.4 | 反复翻转不重复不残留 | `src/tools/index.ts:81-86` disposer 幂等 + 逆序；`src/index.ts:184-187` 注销后置空 | `IDX:386-399`（`[false,true,false,true]` 末态 5、注销 10 次）；`IDX:403-444`（3 轮集合相等、注销 15 次、注册 4 段×5） | 满足 |
| 5.1 | README 版本行 0.4.3 | `README.md:3`「当前版本：**v0.4.3**」 | 人工核对 `grep` 命中唯一版本行 | 满足（文档需求，人工核对） |
| 5.2 | 所有版本展示位上一致 | `package.json:3`、`src/version.ts:20 PLUGIN_VERSION`、`src/behaviors/bridge-client.ts:69 CLIENT_INFO` | `tests/version.spec.ts:20-31`（常量与 package.json 一致 + 字面量 `0.4.3` 回归）；各落点 `grep 0.4.3` 一致 | 满足 |
| 5.3 | 限制文档版本行 v0.4.3 | `docs/limits/figma-mcp.md:3`「对应当前版本：**v0.4.3**」 | 人工核对 `grep` 命中 | 满足（文档需求，人工核对） |
| 6.1 | kind 集合不变 74/31/8 | `tool-map.ts:134 EDIT_KINDS`（74）、`:272 DELETE_KINDS`（8）、`:284 READ_KINDS`（31） | `TR:754-776`「与 1.2 基线一致：编辑 74 / 读取 31 / 删除 8」（日志实测 74/31/8）；`TM:302-305`、`TM:357` | 满足 |
| 6.2 | 非法 kind 错误码文案不变 | `tool-map.ts:318-370 mapCall` 错误分支（`upstream-error` 闭集） | `TM:582-601`「未知 kind → `upstream-error`」两条（edit / read 各自文案逐字） | 满足 |
| 6.3 | 必填缺失报错不变 | `tool-runtime.ts` 各参数 `required` 声明 + `mapCall` 缺参分支 | `TM:603-618`「figma_edit 缺 kind」「figma_files 缺 action」逐字文案 + 不抛未捕获异常 | 满足 |
| 6.4 | 参数名与结构不变 | `tool-runtime.ts:174-306` 五组参数常量 | `TR:451-466`（edit 68 / read 11 / delete 12 / files 4 / status 0 与必填关系）；`TR:734-752`（95 项 / 去重并集 86，与 1.2 基线逐项相等） | 满足 |

**未满足需求 ID：无。**

---

## 4. 跨任务一致性（实现 / 测试 / 文档三处）

| 契约 | 实现 | 测试 | 文档 | 判定 |
|------|------|------|------|------|
| 工具数 = 5 | `tool-map.ts:16`（5 项）、`tools/index.ts:39-45`（5 条） | `TM:146-149`、`IDX:344-345` | `README.md:64-72` 五行、`:129/:162`；`limits:24`「5 个 facade 入口」；design:9/13 | 无矛盾 |
| 预算 = 7,000 字符 | 实测 6,958（余 42） | `TR:542 DECLARATION_BUDGET_CHARS = 7_000` + `TR:778-790` 硬界 | requirements:21、design:13/215、tasks:121 | 无矛盾（全文唯一上限值） |
| kind 74 / 31 / 8 | `tool-map.ts:134/272/284` | `TR:754-776`（实测 74/31/8） | `SKILL.md:173/209/288` 标题、`README.md:70-72`、`limits:26-31` | 无矛盾 |
| 版本 0.4.3 | `package.json:3`、`version.ts:20`、`bridge-client.ts:69` | `version.spec.ts:29-31` | `README.md:3/:165`、`limits:3` | 无矛盾（8 个落点全一致） |
| 旧入口已移除 | 文件已删；`mapCall` 无分支；白名单无该名 | `TM:144-167`、`TR:220/271/295-304`（仅负例引用） | `README.md` / `limits` 均 0 命中（`历史计划归档` 历史归档保留旧记录，属预期、非活跃文档） | 无矛盾 |
| enabled 语义 | `src/index.ts:171-188` | `IDX:328-444` | `README.md:129/162`「关闭启用时 5 个工具从模型可见工具集中消失」 | 无矛盾（修掉了 design:62 记录的历史不一致） |

---

## 5. 设计端到端对齐（design.md 5 个组件）

| 组件 | design 声明的契约 | 代码落点 | 覆盖需求 | 判定 |
|------|------------------|----------|----------|------|
| ToolDeclaration | State：参数面 + 三类硬约束 + `measureToolDeclarations` 口径 | `src/tools/shared/tool-runtime.ts:174-306`；口径函数 `TR:514`（1.3 决定落在 spec 内，非产品 API） | 1.1,1.2,6.1,6.4 | 落点齐备 |
| ToolRegistryFace | State：`FACADE_TOOL_NAMES` 5 项、`mapCall`、查重/回滚/disposer 不变量 | `tool-map.ts:16,318`；`tools/index.ts:39-87`（查重 `:63-67`、全或无回滚 `:76-79`、幂等逆序 `:81-86`） | 3.1,3.2,6.2,6.3 | 落点齐备 |
| EnableLifecycle | Event：`sync(enabled)` / `dispose()`，假时不建桥 | `src/index.ts:170-188 syncTools`、`:199-218 effect`、`:221-224 volatile-update` | 4.1–4.4 | 落点齐备（以闭包实现 design 的 `ToolRegistration` 语义，未导出同名类型——见 CONCERNS） |
| SkillGuide | –：§9 速查、无项目规格、三类约束同文 | `SKILL.md:153-301` | 2.1–2.3 | 落点齐备 |
| DocsAndVersion | –：README/limits/版本常量/握手统一 5 工具 + 0.4.3 | `README.md:3,64-72`；`limits:3,24`；`version.ts:20`；`bridge-client.ts:69` | 3.3,5.1–5.3 | 落点齐备 |

**设计漂移**：无阻塞漂移。File Structure Plan 所列 5 个测试文件与 `src` 落点全部存在、路径一致；已删文件 `src/tools/figma-approval-reset.ts` 不再存在。design.md「手工验证」两项（预算复测 6,958、文档浏览）已在本次执行。

---

## 6. CONCERNS（非阻塞，已逐条核对而非掩盖）

1. **2.3 缺自动化一致性断言**：`SB` 只断言速查覆盖（2.1）与无规格（2.2）；「技能正文与工具声明同文」目前只有人工核对。design.md Requirements Traceability 对 2.3 写了「一致性断言」，但 Testing Strategy 未列出该断言——文档与测试策略存在轻微不一致，属可补强项（建议后续加一条比对 `SKILL.md:164-171` 三段关键字与参数 `description` 的用例）。本次核对结论：三处表述一致，故判满足。
2. **4.3 为间接断言**：测试断言 `hoisted.clients` 长度为 0（不建桥客户端）+ 工具面为空，未直接断言 `hoisted.calls` 为 0；因工具未注册即无调用面，语义成立，但断言强度弱于原文「不触达桥」。
3. **ToolRegistration 类型未命名落点**：design.md 给出 `interface ToolRegistration`，实现以 `syncTools` 闭包 + `toolDisposer` 表达同等语义，未导出同名类型——行为等价，命名层面轻微漂移。
4. **文档类需求（3.3 / 5.1 / 5.3）无自动断言**：属文档事实，靠本次人工核对 + `grep` 证据；design.md 亦把它们放在手工验证节，接受。
5. **tasks.md 仍有 5 个章节标题与 8.2 / 8.3 未勾**：8.1（本票）以外的收尾票尚未执行，属流程预期，不影响本票结论。

---

## 7. 结论

**GO**

- 全量套件 `pnpm test` RC=0（10 包 / 205 文件 / 3,725 用例全绿）
- 全量门禁 `pnpm check:all` RC=0（9 项全过）
- 需求覆盖 19/19，未满足需求 ID：**无**
- 跨任务契约（工具数 5、预算 7,000、kind 74/31/8、版本 0.4.3、旧入口移除、enabled 语义）三处表述无矛盾
- design.md 5 个组件与契约在代码中均有落点，无阻塞漂移
- 5 条 CONCERNS 均为断言强度/命名层面的可补强项，不构成需求未满足

退出码：0
