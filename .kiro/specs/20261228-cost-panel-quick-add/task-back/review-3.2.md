---
VERDICT: APPROVED
TASK: 3.2 集成回归与界面观感核对（_Boundary: Integration Validation_；_UI: SC-1, SC-2_）
RC: 0（复评：两条 Important 整改已落地——回执 :26 改为 `?token=<redacted>` 并加注、build 措辞按实测订正。包级门禁仍按任务约定复用 `task-back/impl-3.1.log`：`:110-111` 90 files / 2142 tests、`:115` TEST_RC=0、`:119` TYPECHECK_RC=0、`:138` BUILD_RC=0，3.2 期间未跑 test/typecheck；`install:local` 阶段二的一次全量 build 已如实记为装配前置、不作 3.1 证据；运行时证据 `/tmp/qa/report{,2..7}.json` 抽核 8 处、`/tmp/qa/shots/*.png` 31 张在位）
EVIDENCE: task-back/impl-3.2.md、task-back/impl-3.1.log、/tmp/qa/report{,2..7}.json、/tmp/qa/shots/*.png、`git status --porcelain`、`settings-card.tsx:700-724`、`settings.spec.tsx:2666`、`src/client/i18n/index.ts:309-311,458-460`、`quick-add-dialog.module.css`、`add-provider-dialog.module.css`、宿主 `Modal.module.css:39`、宿主 `Modal.d.ts`、`ui-design.md:52,73`、`design.md:376`、稿面 `~/Workspaces/open-design-workspace/dsh-plugins/07-cost-panel.html:1029,1090`、`assets/app.css:568`、`assets/components.css:615-616`
---

## FINDINGS

### 机械检查

| 项 | 结论 | 依据 |
| --- | --- | --- |
| 回归安全 | PASS | 全包证据复用 `impl-3.1.log:110-111,115,119,138`（90 files / 2142 tests、TEST_RC=0、TYPECHECK_RC=0、BUILD_RC=0）。新鲜性成立：`packages/dsh-cost-panel` 源/测试最后改动为 `settings-card.tsx` / `settings.spec.tsx` 00:36、`copy-audit.spec.ts` 00:34，均早于 vitest 起跑 00:37:04；其后 `git status --porcelain` 只有未跟踪的 `task-back/impl-3.2.md`，无源码改动。未重复执行 3.1 的 test 与 typecheck（`task-back` 无新 `.log`，`/tmp` 内最近一次 vitest 日志仍为 12-26） |
| 无残留占位标记 | CLEAN | 本次唯一新增文件 `impl-3.2.md` 的 `TBD\|TODO\|FIXME\|HACK\|XXX` 0 命中 |
| 无硬编码密钥 | CLEAN | 订正后 `impl-3.2.md` 的凭据 / token 字面量 0 命中：`:26` 已改为 `?token=<redacted>`、`:27` 加注「访问 token 不记录在本回执与任何附件引用中」；全文 0 处 `/Users/heaven` 绝对路径。本评审回执原先残留的 token 前缀已同步打码为 `<redacted>` |
| 静态检查 | SPOT_CHECKED | 3.2 零源码/测试改动，无新静态面。定向抽查的是宿主 API 与契约口径（宿主 `Modal` 无 `width` 入参、`Modal.module.css:39` 固定 `min(380px,100%)`；稿面宽度类与 `ui-design.md` 不覆盖条款），结论见发现 5 |
| 边界遵守 | WITHIN | 实现面唯一新增 `task-back/impl-3.2.md`（本评审另建 `task-back/review-3.2.md`，同样未跟踪、未提交）；`packages/**`、测试、`tasks.md` 零改动（`tasks.md:63` 的 3.2 仍未勾，勾选属控制器动作）；未提交 |
| 边界审计 | CLEAN | 运行在独立 `DSH_HOME`：`/tmp/dsh-verify-qa` 已不存在、60046 无监听、无 `dsh` / `headless_shell` 残留进程；真实 `~/.dsh/profiles/web` mtime 停 12-28 10:41、`~/.dsh/profiles/desktop/node_modules/@heavenzhen999/*` 停 12-28 00:43，插件载荷未被写入真实 profile。`~/.dsh/profiles/desktop` 的 `package.json` / `pnpm-lock.yaml` / `.dsh-mobile-ota` 在 00:50 有变动，与桌面宿主自身的 mobile OTA 拉取同刻，插件载荷面零变化，不构成「触碰真实 `~/.dsh`」 |
| RED 阶段 | N/A | 本任务为集成验证，不产行为代码 |

### 判断检查

- **运行时环境如实性（1）**：成立。隔离 home 已清理、端口不可达、无残留进程；真实 profile 插件载荷未动。`/tmp/qa/*.mjs` 是纯 CDP 驱动（不含 `DSH_HOME` 变量），环境归属只能靠「临时 home 已删 + 真实 profile 未变」间接证明，间接但充分——若装进真实 profile，`profiles/web` 或 `desktop` 的插件目录 mtime 必然被改写，实测都没有。
- **打开前刷新（且只刷新一次）**：成立且不是自述。`report.json` → `steps.refreshBeforeOpen.timeline` 15 个采样：108–1493ms 期间 `dialog:false` 且 `stateGets:1`、`creates:0`，`/state` 被人为延迟到 1497ms 完成后，1597ms 才出现 `dialog:true`。即开窗确实以一次 `/state` 完成为前置，且全程只有 1 次。
- **取消不变更**：成立。`report.json` → `cancel`：`creates:0`、`stateGets:1`、实例 0→0、空态 1→1；`report3.json`：`cardUnchangedAfterCancel:true`、`cardHtmlLen:3190`，与回执「`outerHTML` 逐字节相同（3190 B）」一致。
- **全部成功**：成立。`report5.json` → `success`：`open:false`、`instances:1`；`report7.json` → `instancesAfterCreate:1`。回执「成功后 `/state` 重读 1 次」在 `report2`/`report5` 的对应记录里没有独立计数字段，属未逐值取证（结论方向由实例数 0→1 支撑，不推翻）。
- **全部失败**：成立。`report2.json` → `steps.allFailed`：`creates:1`、`postPaths:['/api/dsh-cost-panel/instances']`、`stateGets:1`（失败后不重读）、`alertRole:'alert'`、摘要逐字 `Nothing was added: 1 failed (DeepSeek 账号). Failed items stay in the list so you can retry.`、失败行 `checked:[true]` + `Failed` 标记、`confirmDisabled:false`、`instances:0`；`report5.json` → `failed` 同态（`shellRect.w=380`、`overflow {scrollW:380, clientW:380}`）。**取证瑕疵**：回执把这一行指向 `report5`，但 `POST=1` / `stateGets=1` 两个计数只在 `report2` 里，读者按回执指针取不到（见发现 4）。
- **既有通道手动新增**：成立。`report2.json` → `manual`：`fields:['provider','kind']`、占位为 `Select channel` / `Select reading scheme`（未预填、未推断）、不可选条目 `DeepSeek (Credentials cannot be resolved)`、脚注写明「读数方案一律手选、插件不推断」；`manualAfterCancel` 的网络样本只有两条 GET，零 POST。
- **加载中 / 空态 / 未勾选禁用 / Esc**：加载中成立（`report5.json` → `loading`：`confirmText:'Adding…'`、`confirmDisabled:true`、`cancelDisabled:true`、候选 `disabled:[true]`、提示「Creating the 1 selected instances, please wait…」）。空态成立（`report3.json` → `dialogChrome`：`No channels available for quick add` / `Add a config instance manually.`、`rowInputs:[]`、仅 `Cancel` 与关闭钮）。未勾选禁用成立（`report5.json` → `afterUncheck`：`confirmDisabled:true`）。Esc 部分成立：`report4.json` → `afterEsc` 只有 `{quickOpen:false, posts:0, instances:-1}`，`instances:-1` 是未取到的哨兵值，回执「实例数不变」无对应采样（见发现 4）。
- **部分失败阻断登记是否构成任务未达成**：不构成。任务卡的显式出口是「若运行时不可用按阻断如实记录」，完成判据是「运行时回归路径与 SC-1/SC-2 核对记录齐全，运行时不可用已登记阻断」。隔离 profile 只有 1 条可用候选（`deepseek-account`；`deepseek-official` 因无凭据被列为不可选），造「≥1 成功 + ≥1 失败」必须伪造凭据或改发现逻辑，两者都在 `Integration Validation` 边界外。承接证据真实存在：`settings.spec.tsx:2666`「Q4 部分失败：保留弹窗并点名失败通道，成功项离开候选；再次确认只提交失败项」，用 `quickAddPartialFailure` 模板逐字断言并只重提失败项。登记为阻断 + 由 3.1 用例承载，符合任务卡出口。
- **SC-1 八条**：8/8 可靠。`report.json` → `sc1`：两钮同父（`sameParent:true`）、入口行是列表末位子节点（`rowIsLastChild:true`、`listChildren:['empty','actions']`）、`addDisabled:false` / `quickDisabled:false`、两钮同一 `y` 与同一 `h`；源码 `settings-card.tsx:700-724` 两枚均为 `Button variant="outline" size="sm"`，文案取 `KEY.instanceAdd` / `KEY.quickAdd`，`disabled` 同源 `!editable`（与手动钮一致，未引入新依赖条件）。位置关系 `report6.json` → `geometry`：`rowBottom:1187 < routeTop:1207`、`doc {scrollW:1440, clientW:1440}`、`row {scrollW:926}`，无横向溢出。要点 5–8 由取消/Esc/手动弹窗/深浅截图承担。
- **SC-2 八条 + 要点 6 裁决**：1–5、7–8 可靠（默认态、空态、加载中、全部失败变体、候选行仅 `checkbox` 无凭据/阈值/地址、未勾选禁用、重开为空态、取消零 POST、创建期全禁用）。**要点 6 裁为非缺陷**：宿主 `Modal` 的宽度是组件自身的固定口径（`Modal.module.css:39` `width: min(380px, 100%)`），其 props 无 `width`（`Modal.d.ts`：`open/onClose/title/description/children/footer/className/contentClassName/shortcutModal/onKeyDownCapture/backdropBlur/headless`）；`quick-add-dialog.module.css` 与既有 `add-provider-dialog.module.css` 均不设宽度，`design.md:376` 要求「使用宿主 `Modal`（与 `AddProviderDialog` 同形态）」，既有手动弹窗实测同为 380（`report2.json` → `manual.shellRect.w=380`）。稿面的 480 不是组件基准：`assets/components.css:615-616` 的 `.dialog` 基准宽 760，`.spec-w-480` 是稿面排版工具类（`assets/app.css:568`），且 `ui-design.md:73` 明写「宿主 `Modal` / `Checkbox` / `Button` 自身样式…不在本轮包内样张改动面」。结论：380 是宿主既有宽度口径，SC-2 要点 6 的「宽 480 的对话框样张」是样张显示宽度、不是可实现契约项，不需 `quick-add-dialog` 设宽度，也不需要求宿主 `Modal` 加宽度 prop。回执判「偏差（非阻断）」方向正确但理由偏薄（见发现 5）。
- **中文文案未运行时渲染（4）**：可接受。回执自报 `report5.json` → `langZh {"lang":"en","zh":false}` / `langFinal:"en"`，即宿主语言开关在隔离环境未生效；`requirements.md` 通篇没有语言条款，四份需求只约束行为；zh/en 键成对存在（`src/client/i18n/index.ts:309-311` 与 `:458-460`，`quickAddLead` / `quickAddEmptyTitle` / `quickAddEmptyHint` 逐条同键），3.1 的 `copy-audit.spec.ts`（分母 107）与 Q4 逐字断言守门。SC 核对按实际渲染语义逐条判定成立，但「中文逐字」这一项仍是未做的核对，保持登记即可。
- **未重跑 3.1 门禁（1）**：test / typecheck 属实未重跑；`install:local` 阶段二固定先 `pnpm -r build`（`scripts/install/install-local.mjs` 的「[2/3] pnpm -r build」），实测 345 个 `packages/*/lib` 产物 mtime 全落 12-29 00:50。回执已按实测订正（`:11-12`、`:107`、`:109⑤`）：「未重跑 3.1 的包级 test/typecheck/build 复核」+「这一次全量 build 属装配前置，不作 3.1 的 build 证据」。措辞与事实一致，不构成 3.1 证据重算，发现 2 关闭
- **截图无法写 OD 资产目录（4）**：如实。`~/Workspaces/open-design-workspace/dsh-plugins/assets/reports/_/32-verify-shots` 至今不存在，本次会话沙箱（workspace-write，工作区为仓根）拒写工作区外路径成立；回执点名 31 张截图与 7 份 JSON 的确切位置，并写明「需有写权限的会话搬运」，属如实登记。代价是证据留在 `/tmp`（见发现 3）。

### 发现

1. **[已整改] 回执内的活体 session token。** `impl-3.2.md:26` 已改为 `http://127.0.0.1:60046/?token=<redacted>`，`:27` 加注「访问 token 不记录在本回执与任何附件引用中」；凭据模式（`token=`+值、`Bearer`、`sk-`）复核 0 命中，全文 0 处 `/Users/heaven` 绝对路径。本评审回执原先残留的 token 前缀也已打码为 `<redacted>`。关闭。
2. **[已整改] 「0 次包级 build」措辞失真。** `:11-12`、`:107`、`:109⑤` 三处改为「未重跑 3.1 的包级 test/typecheck/build 复核」+「`install:local` 阶段二自带一次全量 build（约 00:50 起，产出各包 `lib/`），只作装配前置、不作 3.1 的 build 证据」，与 `scripts/install/install-local.mjs` 的 `[2/3] pnpm -r build` 段及 345 个 `lib/` 产物 mtime 落 00:50 的实测一致。关闭。
3. **[已登记，残留过程风险] 运行时证据仅存 `/tmp/qa`。** `:109④` 补了留存策略：本次会话临时、随系统清理不作长期归档；需长期留存时由有工作区外写权限的会话迁入 `~/Workspaces/open-design-workspace/dsh-plugins/assets/reports/_/32-verify-shots/`，或按本回执命令重跑复现。缺口本身（无持久副本）仍在，但已如实登记且给出可执行的搬运 / 复现路径，不阻塞接受。
4. **[Suggestion，未改] 两处证据指针仍对不上。** (a) 「全部失败」行（`:38`）仍写 `POST=1` / `stateGets=1`，这两个计数实际在 `report2.json → steps.allFailed`（`report5.json → failed` 没有计数位）；(b) Esc 行（`:46`）仍写「实例数不变」，而其证据 `report4.json` 已被回执自己（`:90`）标为「候选在场弹窗采集为空，作废不引用」，`report4.afterEsc.instances` 本就是 `-1` 哨兵值。
5. **[Suggestion，未改] Esc 关窗的证据应改指 `report7`。** Esc 目前只剩 `report7.json → modalsAfterEsc:[]` 支撑「关窗」；建议把 `:46` 与 SC-1 要点 5 / SC-2 要点 8 里「取消 / Esc」的证据改成「`report7.json` 的 `modalsAfterEsc:[]`（关窗）+ `report2`/`report5` 的 `posts:0` 口径（零 POST）」，并把「实例数不变」删掉或补采。
6. **[FYI，未改] SC-2 要点 6 仍记「偏差」且理由偏薄。** 结论只写「宿主 `Modal` 默认宽」，未写宿主宽度是组件固定口径（`Modal.module.css:39` 的 `min(380px,100%)`）且无宽度入参（`Modal.d.ts`）、稿面 480 来自样张工具类（`assets/components.css:615-616` 的 `.dialog` 基准 760、`assets/app.css:568` 的 `.spec-w-480`）、`ui-design.md:73` 已把宿主组件样式排除在本轮改动面外。非阻塞；建议控制器收口时把 `ui-design.md:52` 的「宽 480 的对话框样张」就地改为「宽 480 的样张排版（宿主 `Modal` 实际宽度以其自身口径为准）」，避免 4.x 误开宽度整改票。
7. **[FYI，未改] SC-2 要点 5 的子句归属未标。** 运行时只有官方通道，「不出中转 / 地址不确定的自定义通道」由 2.3 的匹配单测承担；回执整条判「过」时未区分哪一子句是运行时所见、哪一子句来自单测证据。
8. **[FYI] 样张 5 行 vs 运行时 1 行的判定正确。** 候选行数由宿主发现结果决定（`/state` 的 `quickAddSuggestions` 只有 `deepseek-account`），行结构（`checkbox` + 通道名 + 方案名 + `Failed` 标记位）与契约一致，不是渲染缺陷。

## REMEDIATION

无。两条 Important（token 入库、build 措辞失真）已整改并复核通过；发现 4–7 为非阻塞项，其中 4、5 建议在收口前顺手改掉（只改 `.md` 文本，不涉源码 / 测试 / `tasks.md`）。

## Review Verdict

- VERDICT: APPROVED
- TASK: 3.2 集成回归与界面观感核对（_Boundary: Integration Validation_；_UI: SC-1, SC-2_）
- MECHANICAL_RESULTS:
  - Tests: PASS（复用 `impl-3.1.log:110-111,115,119,138`：90 files / 2142 tests、TEST_RC=0、TYPECHECK_RC=0、BUILD_RC=0；新鲜性成立——源/测试最后改动 00:36 早于 vitest 起跑 00:37:04，其后无源码改动；3.2 未重跑 test / typecheck；`install:local` 的一次全量 build 由回执记为装配前置、不作证据）
  - TBD/TODO grep: CLEAN（`impl-3.2.md` 0 matches）
  - Secrets grep: CLEAN（订正后 0 命中；`:26` 为 `?token=<redacted>`；本评审回执残留前缀已打码）
  - Static checks: SPOT_CHECKED（宿主 `Modal` 无 `width` 入参、`Modal.module.css:39` 固定 380；稿面 480 属样张工具类；`ui-design.md:73` 排除宿主组件样式）
  - Boundary: WITHIN（实现面唯一新增 `task-back/impl-3.2.md`；源码 / 测试 / `tasks.md` 零改动、未提交；本评审只新增 `task-back/review-3.2.md`）
  - Boundary audit: CLEAN（`/tmp/dsh-verify-qa` 已删、60046 无监听、无残留进程、真实 profile 插件载荷 mtime 停 12-28）
  - RED phase: N/A（集成验证任务，无行为代码改动）
- FINDINGS:
  1. 已完成整改：token 打码 + 加注（关闭）。
  2. 已完成整改：`install:local` 的全量 build 如实记为装配前置、不冒充 3.1 证据（关闭）。
  3. 运行时证据无持久副本，已登记留存策略与搬运/复现路径（非阻塞）。
  4. 全部失败行的 `POST=1`/`stateGets=1` 仍缺 `report2` 指针；Esc 行「实例数不变」的证据 `report4` 已作废（非阻塞）。
  5. Esc 关窗建议改指 `report7.modalsAfterEsc:[]`（非阻塞）。
  6. SC-2 要点 6 的 380 vs 480 判为非缺陷（宿主固定宽度口径 + 稿面样张工具类 + 契约不覆盖宿主样式），回执理由待控制器收口补全（非阻塞）。
  7. SC-2 要点 5 的自定义通道子句未运行时覆盖，归属待标（非阻塞）。
  8. 其余证据链逐条可复算：SC-1 8/8、SC-2 7/8；部分失败阻断登记成立（`settings.spec.tsx:2666` Q4 承载），不构成任务未达成。
- REMEDIATION: 无（可选：Esc 证据改指 `report7`、要点 6 结论措辞、要点 5 子句归属）。
- SUMMARY: 两条 Important 已按整改落地并复核（token 已打码、装配前置 build 不再冒充 3.1 证据），运行时回归与 SC-1/SC-2 逐条结论对得上 `/tmp/qa/report*.json`，部分失败阻断与 3.1 Q4 承接成立，残留均为非阻塞建议，判通过。
