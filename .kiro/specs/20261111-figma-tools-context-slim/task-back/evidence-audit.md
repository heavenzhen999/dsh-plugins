RC=0 ｜ 失败清单：无 ｜ 命令：pnpm test（全仓 10 包）｜ 时点：HEAD 7f1643d

# V3 证据落盘与复核 · 证据同源审计

- 票：8.3 证据落盘与复核（收口 `requirements.md` 全 19 个验收 ID）
- 审计对象：V1（`task-back/validate-full.md`）、V2（`task-back/complete-assert.md`）、逐任务评审（`task-back/review-*.md`）
- **结论：三者读的是同一批落盘证据，没有任何一方另跑一次**；本票按同一命令复跑得**相同退出码 RC=0**
- 本票新取证据：`task-back/verify-full.log`（68,381 B，未跟踪；首行 RC 与失败清单、末行退出码）
- 证据路径已写回：`spec.json` → `validation`（`result` / `evidence` / `assert` / `audit` 四项）

## 1. 三条链路各自读的证据与结果

| 链路 | 产物（路径） | 实际读取的证据 | 结果 | 是否另跑 |
|---|---|---|---|---|
| V1 特性级校验 | `task-back/validate-full.md`（119 行，首行 `RC=0 ｜ 失败清单：无`，末行 `退出码：0`） | 一次性全量跑的原始输出 `task-back/validate-full-test.log`（68,727 B）+ `task-back/validate-full-check.log`（99,833 B） | **GO**，需求 19/19，未满足 ID「无」 | 是（唯一一次全量跑） |
| V2 完成断言 | `task-back/complete-assert.md`（93 行，`VERDICT: FEATURE_GO`、`RC: 0`） | **复用** V1 的 `validate-full.md`（§1 明写「一线证据：validate-full.md，复用」；§0 先做新鲜性核对再判可用）+ 本票独立 build/冒烟 | **FEATURE_GO**，5 要件各附一线证据 | **否**（显式复用，未重跑全量） |
| 逐任务评审 | `task-back/review-{1.1,1.2,1.3,2.1,2.2,2.3,3.1,3.2,4.1,4.2,5.1,5.2,6.1,6.2,7.1,8.1,8.2}.md`（17 份，覆盖 1.1–8.2 全部 17 票） | 对应任务的 `impl-*.md` 及其指向的原始输出 `impl-*.log` / `red-*.log`（8.1、8.2 的 `impl-8.1.md`、`impl-8.2.md` 直接指向 `validate-full.md`、`complete-assert.md`） | **APPROVED × 17** | 否（只按已落盘证据评审） |

## 2. 逐任务清单（1.1–8.2，17 票）

| 任务 | impl 报告 | 报告引用的原始输出 | 评审报告 | 结论 |
|---|---|---|---|---|
| 1.1 | `impl-1.1.md` | `impl-1.1.log`（在） | `review-1.1.md`¹ | APPROVED |
| 1.2 | `impl-1.2.md` | `impl-1.2.log`（在） | `review-1.2.md`¹ | APPROVED |
| 1.3 | `impl-1.3.md` | `impl-1.3.log`（在） | `review-1.3.md`¹ | APPROVED |
| 2.1 | `impl-2.1.md` | `impl-2.1.log`（**已不在盘上**，见 §5.2） | `review-2.1.md` | APPROVED |
| 2.2 | `impl-2.2.md` | `impl-2.2.log`（**已不在盘上**） | `review-2.2.md` | APPROVED |
| 2.3 | `impl-2.3.md` | `impl-2.3.log`（在） | `review-2.3.md` | APPROVED |
| 3.1 | `impl-3.1.md` | `impl-3.1.log`（在） | `review-3.1.md` | APPROVED |
| 3.2 | `impl-3.2.md` | `impl-3.2.log` + `red-3.2.log`（在） | `review-3.2.md` | APPROVED |
| 4.1 | `impl-4.1.md` | `impl-4.1.log` + `red-4.1.log`（在） | `review-4.1.md` | APPROVED |
| 4.2 | `impl-4.2.md` | `impl-4.2.log`（**已不在盘上**） | `review-4.2.md` | APPROVED |
| 5.1 | `impl-5.1.md` | `impl-5.1.log`（**已不在盘上**） | `review-5.1.md` | APPROVED |
| 5.2 | `impl-5.2.md` | `impl-5.2.log`（**已不在盘上**） | `review-5.2.md` | APPROVED |
| 6.1 | `impl-6.1.md` | `impl-6.1.log`（**已不在盘上**） | `review-6.1.md` | APPROVED |
| 6.2 | `impl-6.2.md` | 无 log 引用，证据内联在「验证证据」节（RC=0 表格两处） | `review-6.2.md` | APPROVED |
| 7.1 | `impl-7.1.md` | `impl-7.1.log`（在） | `review-7.1.md` | APPROVED |
| 8.1 | `impl-8.1.md` | `validate-full.md`（本票主产物） | `review-8.1.md` | APPROVED |
| 8.2 | `impl-8.2.md` | `complete-assert.md`（本票主产物） | `review-8.2.md` | APPROVED |

¹ 1.1–1.3 的三份 `review-*.md` 由控制器在 8.3 收口时**按当时的评审回执补齐落盘**（内容是当时的结论，非事后重评）；补齐后评审覆盖 17/17。

## 3. 「同一份证据」的判据（逐条可查验）

1. **不回环、不二次执行**：全量套件只在 8.1 跑过一次（`validate-full-test.log` / `validate-full-check.log`）；V2 的 §1 与 §7 都标注「证据：`validate-full.md`（复用）」，未出现第二份全量日志；逐任务评审引用的是任务当次落盘的 `impl-*.log`，不是事后重跑。
2. **产物引用一致**：`impl-8.1.md`、`impl-8.2.md`、`review-8.1.md`、`review-8.2.md`、`complete-assert.md`、`spec.json.validation` 六处指向的均是 `validate-full.md` 与 `complete-assert.md` 这两个同名路径，无别名、无副本。
3. **新鲜性成立**：V1 产出于 `2db3f9e`，其后两次提交 `4d42f8a`（8.1）、`7f1643d`（8.2）经 `git show --stat` 核对**只改 `task-back/**` 与 `tasks.md`**，`packages/**`、`docs/**`、`README.md` 零改动 → 复用 V1 的套件结论成立。
4. **本票复跑校核**：见 §4，同一命令在 `7f1643d` 得 RC=0 且逐包数字与 V1 §1 完全一致，证明「V1 的数字 = 当前代码的数字」。

## 4. 按路径复跑（本票新取证据）

- 命令来源：`validate-full.md` 首行只记 `RC=0 ｜ 失败清单：无`（未记命令），末行 `退出码：0`；命令取自同一文件 §1 与 `complete-assert.md` §1 —— 即全仓 **`pnpm test`**
- 落盘：`task-back/verify-full.log`（首行 `RC=0 ｜ 失败清单：无 ｜ 命令：pnpm test（全仓 10 包）｜ 时点：HEAD 7f1643d`，末行 `退出码：0`，中间为原始输出）
- 结果：**RC=0**，8 包全绿，**169 个测试文件 / 3,358 个用例**，与 V1 §1 逐包一致：
  dsh-plugin-shared 15/157、dsh-figma-mcp 18/455、dsh-open-in-editor 28/484、dsh-cost-panel 26/739、dsh-session-notification 13/213、dsh-ui-plus 7/55、dsh-git-worktree 40/939
- 单包复验：`pnpm -C packages/dsh-figma-mcp test` → **RC=0**（18 文件 / 455 用例），与 V1 §1 第 2 行一致
- 清单复核：`node -e "require('./spec.json')"` → `PARSE_OK`，`validation` 四项齐全

## 5. 本次修正与遗留（不改结论）

### 5.1 V2 两处措辞修正（评审 [Suggestion]，`review-8.2.md` 第 2、3 条）

1. §0：`git status --porcelain` 由「空（干净）」改为「**仅本回执未跟踪**（`?? .../task-back/complete-assert.md`）」；「与 HEAD 同源」改为「**同代码状态（4d42f8a 仅含文档）**」。判定不变：代码零改动。
2. §2：`@deepseek-ai/dsh-tools` 依赖计数更正为实测值 —— 冒烟所用宿主树 `dsh-tools@0.2.0-rc.2`（`~/.dsh/profiles/node_modules`）**deps 3 / peerDependencies 11**；仓内安装的 `dsh-tools@0.1.1-rc.2` 为 deps 1 / peers 9，两版均把 `@deepseek-ai/dsh-scope` 列为 peer。实质成因保留：裸加载 **`ERR_MODULE_NOT_FOUND`（`Cannot find package '@deepseek-ai/dsh-scope'`）**，与产物正确性无关。

### 5.2 CONCERNS（如实登记，不影响 GO）

1. **1.1–1.3 的 `review-*.md` 属收口补登**：三份由控制器在 8.3 收口时按当时的评审回执补齐（见 §2 脚注），评审覆盖由此达 **17/17**，但该三票的评审时点早于本票，本票未重新评审。其要求（预算/参数/kind 基线）另由 2.3、6.1、7.1 与 V1 §3 覆盖矩阵回证。
2. **6 份被引用的 `impl-*.log` 不在盘上**（2.1、2.2、4.2、5.1、5.2、6.1）：`*.log` 被 `.gitignore:15` 忽略、从未跟踪，任务当时的输出未留存；对应任务的 `impl-*.md`（已跟踪）仍记录 RC 与结论，且当前全量复跑同 RC。建议后续把日志落盘路径纳入本票外产物清单（非本票文件面，未改）。
3. **V1 覆盖 15 票（1.1–7.1）**：8.1、8.2 由 V2 与本节复跑补足，`validate-full.md` §6.5 已自记此事。

## 6. 结论

**GO**

- 三条链路（V1 / V2 / 逐任务评审）读同一批落盘证据，无重复执行；路径唯一、引用一致
- 逐任务评审覆盖 **17/17**（1.1–8.2 每票均有 `impl-*.md` + `review-*.md`；1.1–1.3 为控制器收口补登，结论 APPROVED）
- 按 `validate-full.md` 记录的命令复跑得**相同退出码 RC=0**，逐包数字与 V1 §1 完全吻合
- `requirements.md` 19 个 ID 全部由 V1 §3 覆盖矩阵判「满足」，未满足项「无」
- V2 两处措辞已更正（结论不变），遗留项均为证据留存层面的可补强项，不影响完成判定

退出码：0
