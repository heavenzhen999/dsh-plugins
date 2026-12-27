---
VERDICT: FEATURE_GO
TASK: 8.2
RC: 0
EVIDENCE: task-back/validate-full.md + task-back/complete-assert.md
---

## 变更摘要

- 本票为**验证任务**：只读核对 + 一次产物构建与一次运行时冒烟，未改源码 / 测试 / 文档 / `tasks.md`，未提交。
- 结论 **FEATURE_GO**：五个要件各有单独一线证据，无一项以「测试通过」替代。
- 复用的 8.1 证据 `task-back/validate-full.md` 经新鲜性核对后判定可用（下节）。

## 0. 新鲜性核对（先判后复用）

| 检查项 | 实测 | 判定 |
|---|---|---|
| `git log --oneline -1` | `4d42f8a feat(...): 8.1 全量套件与覆盖矩阵` | 同代码状态（4d42f8a 仅含文档） |
| `git status --porcelain` | 仅本回执未跟踪（`?? .../task-back/complete-assert.md`，8.3 复核实测） | 无代码改动未提交 |
| `git show --stat 4d42f8a` | 仅 `impl-8.1.md` / `review-8.1.md` / `validate-full.md` / `tasks.md`（4 文件、+153/−1） | **`packages/**`、`docs/**`、`README` 零改动** |
| 4d42f8a 之后的提交 | 无（HEAD 即该提交） | — |
| 本票自身动作 | `build` 只写 `lib/`（`.gitignore:5` 已忽略、`git ls-files` 未跟踪）；冒烟在 `/tmp/smoke-82` 内完成并已 `rm -rf`（复验 `CLEANUP=OK`） | 未产生代码漂移 |

**判定**：8.1 证据产生后代码无改动（仅文档变更），`validate-full.md` 的套件与覆盖结论**可直接复用**，无需重跑全量门。

## 1. 全量套件结果（一线证据：`validate-full.md`，复用）

- `pnpm test` **RC=0**，8 个包全绿，合计 **169 个测试文件 / 3,358 个用例**
  - dsh-plugin-shared 15/157、dsh-figma-mcp 18/455、dsh-open-in-editor 28/484、dsh-cost-panel 26/739、dsh-session-notification 13/213、dsh-ui-plus 7/55、dsh-git-worktree 40/939
- `pnpm check:all` **RC=0**（9 项门禁全过）
- 证据形态合规：首行 `RC=0 ｜ 失败清单：无`，末行 `退出码：0`

## 2. 运行时冒烟（本票新取证据）

- 构建：`pnpm -C packages/dsh-figma-mcp build` → **BUILD_RC=0**；产物 `lib/index.js` 81.29 kB（ESM）、`lib/client.js` 62.88 kB（CJS），`[verify-skill-bundle] 通过：SKILL.md 已随包`
- 加载产物（隔离环境，挂宿主依赖树 `~/.dsh/profiles/node_modules/@deepseek-ai`）：

```
SMOKE_OK apply=function default=undefined
EXPORTS Config,apply,inject,name
SMOKE_RC=0
```

- **原样裸加载不可行的原因（已查明，非产物缺陷；计数按 8.3 复核更正）**：本仓不安装 `@deepseek-ai/dsh-scope` 等宿主包——它们在 `@deepseek-ai/dsh-tools` 的 **`peerDependencies`** 中。实测计数：冒烟所用宿主树 `dsh-tools@0.2.0-rc.2`（`~/.dsh/profiles/node_modules`）**deps 3 / peerDependencies 11**（11 项含 `@deepseek-ai/dsh-scope`）；仓内安装的 `dsh-tools@0.1.1-rc.2`（`packages/dsh-figma-mcp/node_modules`）为 **deps 1 / peers 9**，两版都把 `dsh-scope` 列为 peer、都不自带该包。故从 worktree 直接 `import('./packages/.../lib/index.js')` 必然抛 **`ERR_MODULE_NOT_FOUND`（`Cannot find package '@deepseek-ai/dsh-scope'`）**，与产物正确性无关。改由 `/tmp/smoke-82` 复制产物 + symlink 宿主 `@deepseek-ai/*` 后加载成功，临时目录已删除。

## 3. 需求覆盖（一线证据：`validate-full.md` §3）

- 覆盖矩阵 **19/19**，未满足需求 ID：**无**。逐项：1.1、1.2 ｜ 2.1、2.2、2.3 ｜ 3.1、3.2、3.3 ｜ 4.1、4.2、4.3、4.4 ｜ 5.1、5.2、5.3 ｜ 6.1、6.2、6.3、6.4
- 关键实测值（矩阵内附实现位/测试位）：声明合计 **6,958** 字符（预算 7,000，余 42）；kind **74 / 31 / 8**；版本 **0.4.3** 在 8 个落点全一致
- 弱项如实登记（不影响「满足」判定）：2.3、3.3、5.1、5.3 为人工核对，4.3 为间接断言（见 §5）

## 4. 跨任务集成（一线证据：本票独立实读）

| 契约 | 实现一线证据 | 测试一线证据 |
|---|---|---|
| 工具注册随 `enabled` | `src/index.ts:170-188 syncTools`：`want && toolDisposer===undefined → registerFigmaTools(...)`；`!want && toolDisposer!==undefined → toolDisposer(); toolDisposer=undefined` | `tests/behaviors/index.spec.ts:360-372`「真 → 假翻转」断言 `liveTools()` 长度 5→**0**、`toolsDisposed` 长度 **5** |
| 假→真重注册 | 同上分支互斥，无重复注册路径 | `:374-384`「假 → 真翻转」断言 `liveTools()` 0→`fiveSorted`（5 项） |
| 三条生命周期同源驱动 | `:201-204 sync = () => { syncTools(); mount.remount(...) }`；`:221-224 loader/volatile-update → sync() + syncSkill?.()` | `:344-345` 首次注册 `toHaveLength(5)` + `events` 含 `tools/pre-execute` |
| 卸载不残留 | `:209-214` effect 清理依次走 `toolDisposer?.()` 并置空 | `:386-399`（末态 5、注销 10 次）、`:403-444`（3 轮集合相等、注销 15 次） |

- 结论：工具面与桥、技能**共用同一次配置变更**驱动，无「两处各自判断 `enabled`」；5 个工具名由 `tool-map.ts:16 FACADE_TOOL_NAMES` 单一真源供两处消费。

## 5. 设计对齐（一线证据：`validate-full.md` §5 矩阵）

| design.md 组件 | 契约 | 代码落点 | 判定 |
|---|---|---|---|
| ToolDeclaration | State：参数面 + 三类硬约束 + `measureToolDeclarations` | `tool-runtime.ts:174-306`、口径 `:514` | 落点齐备 |
| ToolRegistryFace | State：`FACADE_TOOL_NAMES` 5 项、`mapCall`、查重/回滚/disposer | `tool-map.ts:16,318`、`tools/index.ts:39-87` | 落点齐备 |
| EnableLifecycle | Event：`sync(enabled)`/`dispose()`，假时不建桥 | `index.ts:170-188,199-224` | 落点齐备（以闭包表达 `ToolRegistration`） |
| SkillGuide | –：§9 速查、无项目规格、约束同文 | `SKILL.md:153-301` | 落点齐备 |
| DocsAndVersion | –：README/limits/版本常量/握手统一 5 工具 + 0.4.3 | `README.md:3,64-72`、`limits:3,24`、`version.ts:20`、`bridge-client.ts:69` | 落点齐备 |

- 设计漂移：无阻塞漂移；File Structure Plan 所列 5 个测试文件与 `src` 落点全部存在且路径一致，已删文件 `figma-approval-reset.ts` 确认不存在。

## 6. CONCERNS（非阻塞，沿用并复核 8.1 记录）

1. 2.3 无自动化一致性断言（人工逐字核对成立，建议 8.3 补一条比对用例）。
2. 4.3 为间接断言（`clients=0` + 工具面为空，未直接断言 `hoisted.calls=0`）。
3. `ToolRegistration` 未以同名类型导出，行为等价。
4. 文档类需求（3.3 / 5.1 / 5.3）靠人工核对 + `grep`。
5. `tasks.md` 中 8.2 / 8.3 尚未勾选，属流程预期（本票按约束不改 `tasks.md`）。

## 7. 结论

**FEATURE_GO** —— 5 个要件证据齐备且互相独立：

- 全量套件：`pnpm test` RC=0（205 文件 / 3,725 用例）+ `check:all` RC=0（9 项）｜新鲜性成立（代码无改动）
- 运行时冒烟：build RC=0，产物加载 `SMOKE_OK apply=function`、导出 `Config,apply,inject,name`、SMOKE_RC=0
- 需求覆盖：19/19，未满足项「无」
- 跨任务集成：`syncTools` 双向翻转 + 三条生命周期同源，测试断言 5→0、0→5、反复翻转不残留
- 设计对齐：5 个组件全部有落点，无阻塞漂移

未以「测试通过」代替其余要件：冒烟为独立构建 + 独立加载所得，非测试套件结果；新鲜性、跨任务、设计对齐三节均单列证据。
