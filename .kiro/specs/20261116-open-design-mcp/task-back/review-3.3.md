---
VERDICT: APPROVED
TASK: 3.3 建立中英文案字典（_Boundary: I18nDictionary_）
RC: TEST=0 / TYPECHECK=0 / CHECK_REPO=0 / FMT=0
EVIDENCE: 本文件「复评（第 1 轮整改后）」节：三探针实测 + 九包键形态机械统计 + 五屏逐字比对
---

# 任务 3.3 实现评审（含第 1 轮整改复评）

评审协议：`~/.agents/skills/kiro-review/SKILL.md`（本会话已加载，未另立清单）。
事实源：真 `git diff`、五屏 HTML 原文、字典与测试源码、自跑的探针与门禁。实现者两次自述均未作为证据。

## 裁决

**APPROVED**。首轮的唯一阻塞项（F1 手机屏两处文案未入字典）已闭合且逐字正确；机械检查全绿；边界未溢出。复评另记三条 Suggestion，均不阻塞本票，其中两条顺带交 3.4 处理。

## 复评（第 1 轮整改后）

### 判定 ①：Important 是否闭合 → 闭合

| 新键 | 字典取值 | 稿面原文 | 结论 |
|---|---|---|---|
| `hintPasteShort` zh | `整段粘贴 Open Design 的 MCP 配置。` | `card-mobile.html:67`：`整段粘贴 Open Design 的 MCP 配置。` | 逐字相同（含句号） |
| `hintPasteShort` en | `Paste the whole Open Design MCP configuration.` | — | 对等短版（非长版直译，长度与句式对等） |
| `statusConnectedSummary` zh | `{count} 个工具 · mcp__open-design__*` | `card-mobile.html:36`：`22 个工具 · <span class="mono">mcp__open-design__*</span>` | 仅把速记数字参数化为 `{count}`，与 `statusConnected` 的参数化方式同法；`mono` 段落是样式位，字典给纯文本与既有 `statusConnectedHint` 同口径 |
| `statusConnectedSummary` en | `{count} tools · mcp__open-design__*` | — | 占位符与中文一致 |

两键均已进 `KEY`、`zh`、`en`，键总数 52→54；`satisfies` 与「占位符集逐键一致」断言同时覆盖。原 F1 的两处缺口清零。

### 判定 ②：删冗余断言后是否变成假覆盖 → 未变成假覆盖

自己改键做了三个探针（改前 `cp` 备份，逐个跑 `vitest run tests/client/i18n/locales.spec.ts --maxWorkers=1`，每次跑完立即还原，收尾 `cmp` 校验 IDENTICAL、`git status` 与探针前一致）：

| 探针 | 改动 | 基线 RC=0（6 passed）| 命中判据 |
|---|---|---|---|
| A 某键缺失 | 从 `zh` 删掉 `[KEY.hintPasteShort]` 一行 | RC=1，1 failed / 5 passed | 「zh / en 键集合一致」 |
| B 某键为空 | 把该键 zh 值改成 `'   '` | RC=1，1 failed / 5 passed | 「两侧取值非空（纯空白串同样判空）」 |
| C 未登记键 | `KEY` + `zh` + `en` 各加一个 `probeKey`，不进任何分组 | RC=1，1 failed / 5 passed | 「每个词条都归属某个界面分支（没有未登记的键）」 |

三个探针各只挂 **1** 条，无连带噪音，说明判据分工正交、报错定位准确。删掉的逐键 `typeof` 断言确属恒真（键来自 `KEY.*`，键不存在时 `tsc` 先红），删除正确；「分支非空 + 无游离键」的新形态保住了 C 这一维，A/B 由等集与非空两条承担——**不构成假覆盖**。

### 判定 ③：注释是否事实准确 → 方向准确，论证句仍有两处偏差

机械统计仓内 9 包的 `KEY` 取值（点分 / 裸）：

| 包 | 总键 | 点分 | 裸 | 点分前缀 |
|---|---|---|---|---|
| dsh-figma-mcp | 18 | 18 | 0 | settings |
| dsh-open-in-editor | 81 | 81 | 0 | app / copyPath / error / menu / open / settings |
| dsh-think-zh-expand | 4 | 4 | 0 | settings |
| dsh-ui-plus | 3 | 3 | 0 | settings |
| dsh-cost-panel | 49 | 2 | 47 | 仅 settings.title / settings.description |
| dsh-session-notification | 14 | 2 | 12 | 仅 settings.title / settings.description |
| dsh-git-worktree | 126 | 20 | 106 | 2 个通用层 + **18 个 `settings.showXxx.label/.description`** |
| dsh-open-design-mcp（本包） | 54 | 2 | 52 | 仅 settings.title / settings.status.idle |

结论句「本包不是全点分，取 `settings.*` + 裸驼峰的后一形态」**准确**（本包 2 点分 + 52 裸，与 cost-panel / session-notification 同形），F2 的实质问题已消除。偏差两处：① 说 `dsh-git-worktree`「只在覆盖通用层的 `settings.title` / `settings.description` 上点分」不成立——它另有 18 个 `settings.<slug>.label/.description`；② 「仓内 `dsh-figma-mcp` / `dsh-ui-plus` 用全点分」把 5 个全点分包（figma-mcp、open-in-editor、think-zh-expand、ui-plus）说成 2 个，读起来像穷举。均不影响代码，记 Suggestion S1。

### 判定 ④：有无新问题 → 无阻塞；新增一条零判别力断言

`i18n/index.ts` 加两键、`errorPrefix` 注释写明「3.7 不得加到失败行上」、窄屏取词路径为两个新键（组件只 `t(KEY.*)`）——均与票面一致，无写死字符串、无跨边界耦合、无残留占位符、无密钥字面量。

新测试里 `it('每个界面分支各有词条')` 只断言 `keys.length > 0`，而 `keys` 是手写字面量数组，该断言恒真（只有人写成 `[]` 才会红），对「某分支漏词」零判别力；真正咬住覆盖的仍是编译期 `KEY.*` 引用与「无游离键」断言。记 Suggestion S2。

另记 Suggestion S3：`card-mobile.html:34` 的窄屏徽标是纯「已连接」，而 `statusConnected` 内嵌 `{count}`；本票「已连接」一项已给词，不算缺口，但 3.4 落地窄屏纯徽标时应补键而非自拼字符串。

### 门禁与边界（复评自跑）

- `pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` → 12 files / **148 passed**，RC=0。
- `pnpm -C packages/dsh-open-design-mcp typecheck`（`tsc --noEmit`）→ RC=0。
- `pnpm check:repo` → 「check:repo通过（扫描 18 段 / 10 包）」，RC=0；`R-1-CL-I18N` 命中数 **0**。
- `pnpm fmt:check` → 「All matched files use the correct format.」（612 files），RC=0。
- 边界：`git status --porcelain -uall` 仅 `src/client/i18n/index.ts`、`tests/client/i18n/locales.spec.ts` 两个修改（另加 `task-back/` 下两份报告，非源码）；`design/**`、路由、组件、behaviors 零改动；`NS` 与 1.9 两键字面量未改。探针实验的临时改动已 `cmp` 验证逐字节还原。

## 首轮发现处置

| 编号 | 级别 | 首轮内容 | 复评处置 |
|---|---|---|---|
| F1 | Important | 手机屏 `:67` 短版提示、`:36` 折叠摘要在字典中缺键 | **已闭合**（判定 ①） |
| F2 | Suggestion | 50 裸键与仓内点分惯例相反，注释自称「与兄弟包同形」失实 | 实质闭合；论证句残留两处偏差 → S1 |
| F3 | Suggestion | 内容面分组断言与「键集等集 + 非空」重叠，判别力为零 | 已收敛为「无游离键」（有效）+ 一条恒真断言 → S2 |
| F4 | FYI | `errorPrefix` 在五屏无出处，3.7 若加到失败行会与稿分叉 | 注释已就地写明「不得另加到失败行」，闭合 |
| F5 | FYI | 空态提示去「22」判为服从稿的正确收敛 | 保持原判，未回改 |
