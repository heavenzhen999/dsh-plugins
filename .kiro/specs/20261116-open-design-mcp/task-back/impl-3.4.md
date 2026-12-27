---
STATUS: READY_FOR_REVIEW
TASK: 3.4
RC: 0
EVIDENCE: task-back/logs/impl-3.4-red.log, impl-3.4-test.log, impl-3.4-typecheck.log, impl-3.4-build.log, impl-3.4-oxfmt.log, impl-3.4-oxfmt-check.log, impl-3.4-oxlint.log, impl-3.4-dict-red.log, impl-3.4-dict-restored.log, impl-3.4-card-spec.log, impl-3.4-client-index.log, impl-3.4-round2-specs.log, impl-3.4-round2-unparsed-red.log, impl-3.4-round2-unparsed-restored.log
---

# 任务 3.4 回执 — 客户端入口与设置卡折叠态（SettingsCard 折叠态与容器开关 / SeatRegistration）

## 变更摘要

1. **入口挂载段**（`src/client/index.ts`）：导出 `inject = ['locale','slots','configForms']`；`ctx.effect` 内注册字典（`registerPluginLocale`，通用层垫底）；按短名取 `PLUGINS_SETTINGS_CARD_ORDER` 经 1.9 的 `registerSettingsCard` 挂卡；settings scope 由 `ctx.configForms.get(NS)` 取出后透传；`commit` 通道按 scope 现接（`mutate` + 单段路径 op，折叠态不用它）。`package.json` / `register.ts` / `shared/*` / 设计稿 HTML 未改。
2. **状态容器**（`src/client/components/settings/card-model.ts`）：design §SettingsCard 的 `CardModel` 六字段 + `CardStore`（`refreshStatus` 回拉 `GET /status`、`runTest` 落位 `POST /test` 的 `ProbeOutcome`、`expanded` 布尔、`busy` 连点门、`update` 给 3.5–3.7 填区块的唯一入口）。回拉失败保留上一份快照；探测网络失败落成 `ok:false / stage:'connect'` 的失败支（4.2：不改注册状态）。同文件再导出 `parsePastedConfig` / `formatPastedConfig`（**同一引用**，client 侧解析能力声明）。
3. **呈现映射**（同文件）：`badgeOf` / `summaryOf` / `actionsOf` 三个纯函数，逐支覆盖 `idle` 两支、`unparsed` 四类、`connecting` / `connected` / `failed`；摘要取词次序 = `StatusView.command` → 该状态一行说明 → 字典「未配置」兜底。
4. **卡**（`open-design-mcp-settings-card.tsx` + `.module.css` 重写）：`<li>` 卡体（官方插件卡 chrome 镜像值）；折叠态徽标（`data-tone` 配色）+ `role="status"` 摘要 + 按钮（空态「粘贴配置」、可探测态「测试」、常备展开/收起 chevron）；展开态 `data-testid="open-design-mcp-expanded"` 空壳（3.5–3.7 填）。开关只看 `expanded` 与 `busy`，不看解析结果。
5. **删改 1.9 占位物**：占位卡与本文件已替换（不再有「标题 + 内联 `role="status"`」的空卡）；`register.spec.tsx` 改写——保留注册点三项契约，删掉「桩 `commit` 不被触发」断言，新增「注册到的卡是 3.4 真实卡」用例。
6. **i18n 头部注释就地改准**（评审 3.3 的 Suggestion）：全点分包实为 5 个（figma-mcp 18 键、open-in-editor 81、think-zh-expand 4、ui-plus 3）；`git-worktree` 除通用层 2 键外另有 18 个点分键（8 个 `settings.*` + 10 个 `error.*`）——原句「只在通用层 2 键点分」不成立，且未提 open-in-editor 等；同时把「既有占位卡取词」改为「注册点与设置卡（3.4 起为真实卡）取词」。

## 证据明细

### RED（先写测试、后写实现，`task-back/logs/impl-3.4-red.log`）

`pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` → **RC=1**，`Test Files 4 failed | 11 passed (15)`、`Tests 18 failed | 148 passed (166)`。两条失败形态都对应「功能缺失」：`card-model.spec.ts` 报 `Cannot find module '.../card-model.ts'`（容器尚未存在）；`settings-card.spec.tsx` / `register.spec.tsx` / `client-index.spec.ts` 跑在 1.9 占位卡与空挂载段上，徽标、摘要、按钮、回拉全部断言失败。

### GREEN（`task-back/logs/impl-3.4-test.log`）

`pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` → **RC=0**，`Test Files 15 passed (15)`、`Tests 181 passed (181)`。

### 逐条验收（tasks.md:169 的五个可观察完成项 + 本票验证清单）

| 验收项 | 对应用例 |
| --- | --- |
| 五态文案与按钮变化（含 `idle` 两支） | `settings-card.spec.tsx` 的 idle 两支 / connecting / connected / failed 五条；按钮随状态变化在同一批用例内断言 |
| `unparsed` 解析失败徽标（四支全覆盖） | `settings-card.spec.tsx` 四条用例各断 `statusUnparsed` 徽标 + 各自摘要：`invalid-json`、`missing-servers`、`missing-entry`、`invalid-field`（末支断 `fill(statusUnparsedInvalidField,{field:'command'})`）——四支都在 UI 层有行为断言，无跨文件代偿 |
| 空态与失败态可点项 | 「空态可点项：点「粘贴配置」直接展开，且不发测试请求」「失败态可点项：点「测试」自动展开并发出测试请求」 |
| 折叠态点测试后自动展开 **且** 请求已发出 | 同一条用例内两条断言：`getByTestId('open-design-mcp-expanded')` + `calls` 里出现 `POST` 到 `OPEN_DESIGN_MCP_ROUTES.test`；容器侧另有 `runTest` 自动展开用例 |
| 点收起回折叠、空壳不报错 | 「点收起按钮回到折叠态，空壳不报错且状态仍在」（收起后徽标与摘要不变 = 两态共用同一份状态） |
| 折叠态不写配置 | 「已配置但停用」用例断言启用 / 保存 / 清除三个按钮概不出现；卡体不消费 `commit` |
| 文案取自字典 | ①「摘要就是字典里的那一句」字面量锚定；②「换一份字典即整体换词」（`⟨key⟩` 哨兵）；③ 字典改词实测见下 |
| 容器与通道接线 | `client-index.spec.ts` 走**真实 cordis Context**（三个服务 `provide` 后挂 fiber）：`inject` 精确等于三项、字典登记内容 = 通用层 + 本包层、卡注册进 `heaven.plugins.settings.item`、`configForms.get(NS)` 入参 = `NS`、缺 `locale` 时真实 fiber 抛 `cannot get property "locale" without inject`；另加源码静态锁（`ctx.<service>` ⊆ `inject`） |

### 字典改词实验（`impl-3.4-dict-red.log` / `impl-3.4-dict-restored.log`）

把 `zh[KEY.statusIdleHint]` 原地加后缀（`…（改词验证）`）→ `vitest run tests/client/components/settings/settings-card.spec.tsx` **RC=1**，`Tests 1 failed | 14 passed`，失败点：
`AssertionError: expected '粘贴 Open Design 的配置后即可在会话里调用它的工具（改词验证）' to be '粘贴 Open Design 的配置后即可在会话里调用它的工具'`（用例「折叠态文案取自字典：摘要就是字典里的那一句」）。复原字典后同文件 **RC=0 / 15 passed**，`grep -c '改词验证' src/client/i18n/index.ts` = 0（工作区无残留）。

### 四支 `unparsed` 的变异验证（`impl-3.4-round2-unparsed-red.log` / `impl-3.4-round2-unparsed-restored.log`）

把 `unparsedNote` 的 `missing-servers` / `invalid-field` 两支映射各换成 `statusUnparsedInvalidJson` 后跑 `settings-card.spec.tsx`：**RC=1**、`Tests 2 failed | 15 passed`，失败点正是本轮补的两条用例
（`expected '不是合法 JSON · 展开配置区去改' to be '缺 servers 对象 · 展开配置区去改'` / `… to be '字段 command 不合法 · 展开配置区去改'`）；复原后同文件 **RC=0 / 17 passed**。

### 第 1 轮评审的顺手项（已就地改，未扩范围）

- 用例名与正文对齐：`connecting 且状态缺命令时，摘要回落字典的「未配置」兜底词`（原标 `connected`，正文渲染的其实是 `connecting`）；`连接中态只给展开开关：点展开即展开，不发测试请求`（原标「可从折叠态直接触发测试」，而该态本就没有测试按钮）。
- `card-model.spec.ts` 删掉未使用的 `deferred` helper 与 `probe` 门里的 `gate` / `void gate` 死代码。
- 「busy 非 idle 时连点不发第二次测试请求」补 `postCalls` 调用计数断言（在途时与结束后各断一次），不再只靠最终探针值间接推断。

### 门禁（全部落盘，尾行 RC）

- `pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` → **RC=0**（181 passed）
- `pnpm -C packages/dsh-open-design-mcp typecheck` → **RC=0**
- `pnpm -C packages/dsh-open-design-mcp build` → **RC=0**（`lib/index.js` 与 `lib/client.js` 双半区 Build complete；client 纯度门未触）
- `node_modules/.bin/oxfmt <10 个新建/改动文件>` → **RC=0**（`impl-3.4-oxfmt.log`）
- `node_modules/.bin/oxfmt --check packages` → **RC=0**，`All matched files use the correct format.`（596 files）
- `node_modules/.bin/oxlint --config .oxlintrc.json packages/dsh-open-design-mcp` → **RC=0**，`0 warnings and 0 errors`

### 文件面

新增：`src/client/components/settings/card-api.ts`、`src/client/components/settings/card-model.ts`、`tests/client/client-index.spec.ts`、`tests/client/components/settings/card-model.spec.ts`、`tests/client/components/settings/settings-card.spec.tsx`
改写：`src/client/index.ts`、`src/client/components/settings/open-design-mcp-settings-card.tsx`、`…-settings-card.module.css`、`src/client/i18n/index.ts`（仅头部注释）、`tests/client/components/settings/register.spec.tsx`

### 边界与留给后续票

未展开态内容（3.5）、解析预览（3.6）、结果区（3.7）；窄屏纯徽标补键（已知遗留）；卡头左侧插件图标沿用 1.9 占位卡口径未画（宿主插件卡 chrome 层，非本卡自治）；`commit` 通道已按 scope 现接但折叠态不消费，3.5 的保存按钮直接复用。

**设计稿与实现的两处折叠态按钮差异**（按第 1 轮评审裁决，本票**不加**这两个按钮，`design/**` 的 HTML 不改）：
- `design/open-design-mcp/card-states.html:64` 停用态画的是「启用」，实现给「测试」——「启用」需要配置写回，归 3.5；
- `design/open-design-mcp/card-states.html:111` 连接中态画的是「取消」，实现只给展开开关——「取消」需要探测中止能力，3.7 才有。
- 依据：tasks.md 3.4 的折叠态按钮清单明写「测试与展开按钮」，且本票要求「折叠态不写配置」。**交 4.2 逐项核对**。
