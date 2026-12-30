---
STATUS: APPROVED
TASK: 5.2
RC: 0
EVIDENCE: task-back/review-5.2-r2.log
---

## 变更摘要（裁决）

整改后复核通过。首轮驳回的两条真实缺口都已修好并有独立证据：待填行（含纯空白行）在序列化前剔除，草稿与保存值都不再出现 `-`；已持久化的格式非法 / 起止相同行读侧照实成行、带行内错误、可改可删。行控件按行序命名、字段标签关联第一行开始输入，`overLength` 越限改成「保留全部行 + 整段『本次改动未保存』提示 + 不写草稿」，用例标题与断言也已对齐草稿/保存值面。本轮复核包测试 419/419、typecheck、`check:client`、逐文件 oxlint/oxfmt 全绿；第二轮 RED（`impl-5.2-red-2.log`，18 failed，代表断言 `expected { quietHours: '-', … } to deeply equal { waitForBackground: false }`）证明新用例先红后绿。`RC: 0` 为本轮验证命令退出码；两轮探针原始输出见 `task-back/review-5.2-r2.log`（首轮 `task-back/review-5.2.log`）。

## 机械检查（本轮实测）

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 包测试 | `pnpm -C packages/dsh-session-notification test --maxWorkers=1` | RC=0；23 files / 419 tests 全绿（新增 3 条空行保存值用例 + 1 条持久化非法行用例 + 1 条行序命名用例） |
| 类型检查 | `pnpm -C packages/dsh-session-notification typecheck` | RC=0 |
| 客户端纯度门禁 | `node scripts/check/r-client/index.mjs` | RC=0（8 项） |
| 静态检查 | `oxlint --deny-warnings`、`oxfmt --check`（本票 7 个改动文件） | RC=0，0 warning / 全部格式正确 |
| 占位标记 | grep `TBD/TODO/FIXME/HACK/XXX`（`src/client`、`tests/client`） | 0 命中 |
| 密钥 | 人工扫改动面（本票无凭据面代码） | 0 处 |
| 边界 | `git status --porcelain` / `git diff --stat` | WITHIN：5 改（`settings-card.tsx`、`settings-card.module.css`、`i18n/index.ts`、`settings.spec.tsx`、`copy-audit.spec.ts`）+ 2 新（`quiet-hours-editor.tsx`、`quiet-hours-editor.module.css`）；无共享包、宿主半区、`tasks.md`、文档面改动 |
| RED | `impl-5.2-red.log`（14 failed）/ `impl-5.2-red-2.log`（18 failed） | VERIFIED：首轮失败为找不到「添加时段」（旧 `<textarea>`）；整改轮失败为上列新契约，消息即 `quietHours: '-'` 落库，与本票缺口同因 |
| 边界审计 | 与 design 边界承诺对照 | CLEAN：未新增跨边界隐藏依赖；`QuietHoursEditor` 只经 `onChange(text)` 回写，卡没把解析职责下推给共享层 |
| 包外既有红点 | `r-code` / `r-repo` / 整包 `oxfmt --check` | RC=1，但落点均在 5.2 改动面之外（见「残留」节），不据此驳回 |

## 上轮阻断项复核

**1. 待填空行被写成 `-`（已修）**

- 代码：`quiet-hours-editor.tsx:26-29` 新增 `isBlankRow`（两侧 trim 后都空），`savableRangesOf`（`:58-63`）在序列化前同时剔除待填行与非法行，`commit`（`:91-103`）只用它产出的 `QuietRange[]`。
- 独立探针（`review-5.2-r2.log`）：空列表加点一行 `draft=""`；已有 `23:00-08:00` 再加一行 `draft="23:00-08:00"`；连加两行 `draft=""`；纯空白行（`"   "`/`"  "`）`draft=""`、无提示。四条都不再出现 `-`。
- 卡面证据：`settings.spec.tsx:1051/1064/1079` 三例断言保存 op 只有别的字段、快照仍是 `CONFIG_DEFAULTS.quietHours`，且 `JSON.stringify` 不含 `"-"`。

**2. 已持久化非法行无声消失（已修）**

- 代码：`rowsOf`（`:45-56`）改为按行成行（`rowOfLine` 以首个连字符拆两侧，`:39-43`），超长仍整段拒绝；`invalid` 行不再被丢弃，行内错误由 `errorOf` 与共享解析器给出。
- 独立探针：`09:00-09:00` → 1 行 + 「开始与结束时间不能相同」；`25:00-08:00` → 1 行 + 「格式需为 HH:MM」；旧版残留的 `-` → 1 条待填行、无提示（可填可删，不再是隐形脏值）。
- 卡面证据：`settings.spec.tsx:1094` 断言两行照实成行、各自报 equal / format，改好第一行后保存只落 `09:00-10:00`，第二行仍留在编辑器里报错并可删除。

**3. 上一轮的三条 Suggestion（已一并处理）**

- `overLength` 语义：越限那次编辑不写草稿、行与整段提示都保留，文案改为「本次改动未保存，请减少时段」（`i18n/index.ts`）；用例 `settings.spec.tsx:1257` 断言越限行没进配置（`23:58-23:59` 不在保存值里）、整段提示仍在、删一行后恢复。
- 可访问名：输入为「开始时间 n / 结束时间 n」（`quiet-hours-editor.tsx:135,150`），字段标签用 `htmlFor` 关联第一行开始输入（`:117-124`）；用例 `settings.spec.tsx:1125` 断言四行控件与标签关联。
- 测试质量：标题与断言对齐到草稿/保存值面（原「空行不写入」只断言 `mutateCalls` 的写法已删除）。

## 验收逐条核对（tasks.md 5.2 / 需求 6.5、6.6、7.5、7.6）

- **默认空列表**：`settings.spec.tsx:1038` 断言行数 0 + 只有「添加时段」；`quiet-hours-editor.tsx:125` 空列表不渲染行。通过。
- **添加 / 删除**：`:183-192`（添加）、`:158-167`（逐行删除）；「删除中间一行」用例通过。
- **跨午夜合法（6.5 语义由 1.3 解析器承载）**：`23:00→08:00` 不报错并按行序序列化，保存值 `23:00-08:00\n12:00-13:00`。通过。
- **起止相同拒绝（6.5 / 7.5）**：`errorOf` 直接用共享 `parseQuietHours` 的 `equal`（`:32-37`），行内 `role="status"`，该行不进保存值。通过。
- **格式非法拒绝**：同上，`reason:'format'`；`2500` 用例通过。
- **超长整段提示、不作行匹配、不落保存值**：读侧 `rowsOf` 超长返回空行列表 + 整段提示（`:48`、`:178-182`）；写侧 `commit` 用 `parseQuietHours(serialized).overLength` 拦截（`:95-98`）。两条用例通过。
- **空列表 / 清空保存为空**：删除全部行后草稿 `''`，保存写 `[{op:'unset',path:['quietHours']}]`。通过。
- **复位**：复用 `SettingsResetButton`，禁用判据 `draft.text === ''`（`settings-card.tsx:297-323`）；「恢复默认后控件清空、保存写 unset」通过。
- **i18n**：8 个新键 zh/en 齐备，组件内无面向用户字面量；`copy-audit` 30/30（新增键 8 个 + 编辑器内新引用的 `KEY.quietHours` 计入分母）。通过。
- **无障碍**：输入按行序命名、标签关联首输入、添加 / 删除为带文案的原生按钮、错误 `role="status"`。通过。
- **5.1 既有契约**：九字段顺序、字段行数 / 复位键数（9 = 9）、`quietHours` 仍以 `multiline` 登记（存储与解析形态不变）、试听 / 上传未回归。通过。

## 残留（非阻断）

- **半填写行即时提示**：任一侧非空即按格式错误提示，先填开始时会短暂看到「格式需为 HH:MM」。与 design「任何非空即校验」同向，接受。
- **越限行仍在界面上**：越限那组行在删除前一直可见而配置里没有它，靠整段「本次改动未保存」提示对齐认知；页面底部保存键由共享框架渲染，卡侧无法单独禁用，当前做法在边界内的可接受解。
- **待填行会随行列表留在界面上**：不写草稿，仅当次会话可见，不影响配置。
- **`idPrefix` 为常量 `QUIET_HOURS.key`**：同一时刻只装配一个配置卡实例，未构成重复 id；若将来同页并存两个实例需改由 `useId` 派生。
- **包外既有红点（非本票引入）**：`r-code` 报 `src/shared/types/config.ts:11`（5.1 提交、5.2 未触碰）；`r-repo` 报仓根未跟踪 `.research/`（工作区产物）；整包 `oxfmt --check` 报 6 个前序任务文件（`host/behaviors/reminder-engine.ts`、`shared/fields.ts`、`tests/client/behaviors/notification-bridge.spec.ts`、`tests/host/behaviors/config.spec.ts`、`tests/host/behaviors/reminder-engine.spec.ts`、`tests/shared/config.spec.ts`）——三处都不在 5.2 边界内，但特性级 `check:all` 转绿前须由对应任务收口。

## 第二轮探针（临时文件已删除；原始输出见 `task-back/review-5.2-r2.log`）

探针直接渲染 `QuietHoursEditor` 并用 `useState` 承接 `onChange`（与 `settings-card.tsx:306-310` 的接线等价），只读不写实现：

```text
PROBE A rows = 1 | status = 0 | draft = ""                        // 空列表 + 添加一行
PROBE B rows = 2 | draft = "23:00-08:00"                          // 已有合法行 + 添加一行
PROBE C rows = 2 | draft = ""                                     // 连加两行
PROBE G rows = 1 | status = 0 | draft = ""                        // 纯空白行
PROBE D rows = 1 | status = ["开始与结束时间不能相同"] | draft = "09:00-09:00"
PROBE E rows = 1 | status = ["格式需为 HH:MM"]
PROBE F rows = 1 | status = [] | draft = "-"                      // 旧残留 `-` 成待填行
PROBE H rows = 2 | draft = "23:00-08:00\n\n12:00-13:00"           // 空行忽略
```

## 结论

两处阻断缺口均已按 REMEDIATION 修好并有第二轮 RED→GREEN 证据支撑，验收逐条可观察、边界干净、包级验证全绿，接受为本任务完成。
