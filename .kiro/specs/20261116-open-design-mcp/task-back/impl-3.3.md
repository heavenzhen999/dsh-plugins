---
STATUS: READY_FOR_REVIEW
TASK: 3.3
RC: 0
EVIDENCE: .kiro/specs/20261116-open-design-mcp/task-back/logs/impl-3.3-red.log, impl-3.3-green.log, impl-3.3-round2-oxfmt.log, impl-3.3-round2-oxfmt-check.log, impl-3.3-round2-test.log, impl-3.3-round2-typecheck.log, impl-3.3-round2-check-repo.log
---

# 任务 3.3 回执 — 建立中英文案字典（I18nDictionary_）

## 变更摘要

按设计稿五屏既有中文文案建成本包 client 字典：`zh` / `en` 各 **54 键**（2 个 1.9 遗留点分键
`settings.title` / `settings.status.idle`，取值未变；3.3 新增 52 裸驼峰键），键集合两两相等、
无空值（含纯空白串），`{占位符}` 两侧逐键一致。`NS` = `heavenzhen999-dsh-open-design-mcp` 未改，
与 `cordis.patch.yml` 条目 id 逐字一致（spec 回读 yml 比对，不写第二份字面量）。

| 文件 | 作用 |
| --- | --- |
| `packages/dsh-open-design-mcp/src/client/i18n/index.ts`（改写） | 填词：`KEY` 54 键（卡标题 / 折叠态六形态 / 按钮 / 提示与标签 / 解析预览七项 / 测试结果区三态 / 错误前缀与缺配置原因），`zh` / `en` 两侧 `satisfies Record<OpenDesignMcpKey, string>` 锁键；`NS` 与 `satisfies` 纪律沿用 1.9 骨架；头部键值形态注释按仓内实测改写 |
| `packages/dsh-open-design-mcp/tests/client/i18n/locales.spec.ts`（改写） | 文案 spec：4 条常量锁（NS 回读 yml、键集合集合比较、无空值、占位符一致）+ 内容面分组（12 组，按界面分支登记，键字面量只在 `KEY` 写一遍）：分支非空 + 「每个键都归属某个分支（无游离键）」 |

文案取值与设计稿的对应（中文逐句取源）：

| 设计稿 | 字典键 |
| --- | --- |
| 六形态徽标 / 一行说明 | `statusIdle`+`statusIdleHint`、`statusDisabled`+`statusDisabledHint`、`statusUnparsed`+四类原因、`statusConnecting`+Hint、`statusConnected`+`statusConnectedHint`、`statusFailed`+Hint |
| 手机屏折叠态一行摘要（PC 屏切分不同） | `statusConnectedSummary`＝`{count} 个工具 · mcp__open-design__*`（`card-mobile.html:36`） |
| 展开态标签与提示 | `labelConfigJson`、`hintPaste`、`hintPasteShort`（窄屏短版，`card-mobile.html:67`）、`hintAutofill` |
| 解析预览七项 + 「无」 | `previewCommand`/`Args`/`Env`/`Script`/`DataDir`/`Endpoint`/`Ignored`、`previewIgnoredEmpty` |
| 按钮 | `buttonPaste`/`Enable`/`Cancel`/`Save`/`Clear`/`Autofill`/`Test`/`TestConnect`/`Retest`/`Expand`/`Collapse` |
| 结果区三态 | `testRunning`/`testRunningTitle`/`testRunningHint`、`testSuccessTitle`/`testMore`/`testEndpointSuccess`、`testFailedTitle`/`testStageConnect`/`testStageList`/`testFailedBody`/`testEndpointFailed` |
| 错误面 | `errorPrefix`、`errorNoConfig`、`errorUnparsed` |

## 证据明细

RED（先写 spec、未填词，`task-back/logs/impl-3.3-red.log`）：
`node_modules/.bin/vitest run tests/client/i18n/locales.spec.ts` → `RC=1`，
`Tests 11 failed | 4 passed (15)`；失败点即待补词条，例：
`AssertionError: 折叠态 idle · 已配置但停用 有待补词条未在 KEY 中定义: expected 'undefined' to be 'string'`。
4 条通过的即 1.9 骨架已满足的常量锁（键集合一致 / 非空 / NS 一致 / 占位符一致）。

该日志产生于评审前的断言形态（逐键查存在性）。评审第 2 轮把内容面断言收敛为「分支非空 + 无游离键」，
要求未变（键缺了照样红：骨架期 `KEY` 只有 2 个取值，与 54 键的分支并集不相等）。

GREEN（填词后，`task-back/logs/impl-3.3-green.log`）：同一命令 → `RC=0`，`Tests 15 passed (15)`。

第 2 轮门禁（均落 `task-back/logs/`，改动两文件后重跑）：

| 命令 | RC | 结果 |
| --- | --- | --- |
| `node_modules/.bin/oxfmt <两个改动文件>`（`impl-3.3-round2-oxfmt.log`） | 0 | 2 files formatted |
| `node_modules/.bin/oxfmt --check packages`（`impl-3.3-round2-oxfmt-check.log`） | 0 | 591 files，`All matched files use the correct format.` |
| `pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1`（`impl-3.3-round2-test.log`） | 0 | `12 passed (12)` / `Tests 148 passed (148)` |
| `pnpm -C packages/dsh-open-design-mcp typecheck`（`impl-3.3-round2-typecheck.log`） | 0 | `tsc --noEmit` 无输出 |
| `pnpm check:repo`（`impl-3.3-round2-check-repo.log`） | 0 | `check:repo通过（扫描 18 段 / 10 包）`；`grep -c 'R-1-CL-I18N'` = **0** |

用例数 157 → 148 的原因：内容面 11 条逐键断言替换为 2 条分组断言（11 − 9），无覆盖损失——
键存在性与非空由常量锁两条判据唯一承担，分组只判「分支有词条」与「键都归属某分支」。

键面自检（`python3` 计数）：`KEY` 54 / `zh` 54 / `en` 54，`KEY` 无重名；两新键取值与设计稿逐字相同。
`tasks.md`、设计稿 HTML、`NS` 常量、路由与 behaviors、3.4–3.7 组件均未触碰。

## CONCERNS

1. **已知遗留（本票不修）**：`src/routes/test.ts:39,42` 仍由服务端自拼中文 `message`
   （`'尚未保存可探测的配置'` / `'配置无法解析，请先修正后再测试'`），会原样进界面。字典已留
   `errorNoConfig` / `errorUnparsed`（与两条 messages 逐字一致）与 `errorPrefix`，供 3.7 按 `state`
   分支取词时映射；服务端那两行由后续票处理。
2. **`errorPrefix` 的用词边界**：五屏的失败行是 `{message} — 先启动…` 原样接排，**没有**段落前缀。
   键按任务要求保留，注释已写明它只供需要标注「错误」的场景取词（如路由错误信封），
   **3.7 不得另加到失败行上**。
3. **空态提示去掉了设计稿里的「22」**：`card-states.html` 空态提示原文为「…调用它的 22 个工具」。
   该态定义即从未保存过配置，拿不到真实工具数，故事典写「…调用它的工具」，不写死会失真的数字；
   已连接徽标与手机屏摘要处的计数仍用 `{count}` 插值。
4. **窄屏取词路径（组件不得自拼）**：`card-mobile.html` 与 PC 屏的切分差异由两键承载——
   折叠态窄屏用 `statusConnectedSummary`（`{count} 个工具 · mcp__open-design__*`）替 `statusConnectedHint`；
   展开态窄屏用 `hintPasteShort` 替 `hintPaste`。两键均已在字典内，断点与替换时机归 3.4 / 3.5，
   组件一律 `t(KEY.*)` 取词，不得字符串拼接。
5. **占位符口径**：`{count}`/`{endpoint}`/`{duration}`/`{reason}`/`{message}`/`{stage}`/`{field}`/`{n}`
   留给消费组件插值；`servers.open-design` 与 `mcp__open-design__*` 是固定常量，按设计稿原样写死
   （未改成占位符，避免每个消费点重复拼前缀）。
6. **键值形态与全仓不完全一致（刻意）**：实测仓内 `dsh-figma-mcp` / `dsh-ui-plus` 全点分，
   `dsh-cost-panel` / `dsh-git-worktree` / `dsh-session-notification` 只在覆盖通用层的
   `settings.title` / `settings.description` 上点分、其余裸驼峰；本包取后一形态，1.9 的两个点分键不动
   （既有占位卡与 `register.spec.tsx` 按它们取词）。
