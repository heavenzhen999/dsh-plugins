---
STATUS: DONE
TASK: 7.1
RC: 0
EVIDENCE: task-back/validate-full.md
EVIDENCE_AT: 2026-12-15T12:15:48+08:00（晚于 HEAD 3e76c33d 的 2026-12-15T12:12:21+08:00）
---

## 变更摘要

- 全量测试：`pnpm -r --workspace-concurrency=1 test` → **RC=0**，9 包 275 文件共 5507 用例全过，失败清单为空。
- 仓门禁：`pnpm check:all` → **RC=0**，9/9 全部通过（lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build）。
- 覆盖矩阵：需求 1–12 全部 40 个子项均有实现位与测试位；需求 12.1–12.3（八包展示名与描述）已由前驱规则面 `20261215-locale-meta-gates` 放行、并由 `20261215-plugin-display-meta` 于 2026-12-16 落地八包 `locale/zh.json` / `locale/en.json` 与包清单/断言，用户已人工复核八页展示名与描述（见该 spec `task-back/complete-assertion.md`、`task-back/measure-meta.md` §3.3）。
- 跨任务一致性：ActionRow、`__instanceDraft` 桥接、`forkInherit` volatile 门控、音量试听读草稿四项无行为矛盾；上轮已校准的 design.md / tasks.md 口径（`title` 不入渲染树、volatile 重挂）已复核在文。
- 设计对齐：design.md 组件与契约除「包清单元数据（延后）」外均有代码落点。
- 结论：**GO**。需求未满足 ID：无（40/40 满足）；机械门禁（2026-12-18 收尾复验 HEAD `bac4f6fc`：`pnpm check:all` RC=0，9/9 项通过）全绿；需求 12 的规则面阻断已由 `20261215-locale-meta-gates` 解除并由 `20261215-plugin-display-meta` 承接落地。

## 证据明细

验证证据：`task-back/validate-full.log`（首行 `RC=0 | failure-list: none | full-suite: pnpm -r --workspace-concurrency=1 test RC=0 failure-list=none`，末行 `exit code: 0`）。证据采集时间 2026-12-15T12:15:48+08:00，晚于 HEAD `3e76c33d` 提交时间 2026-12-15T12:12:21+08:00；本轮在 HEAD 新鲜状态重跑全量测试与 `pnpm check:all` 并落盘，本文件只以本轮落盘日志为证据。

### Validation Report

- DECISION: GO
- MECHANICAL_RESULTS:
  - Tests: PASS（`pnpm -r --workspace-concurrency=1 test`，RC=0；9 包 275 个测试文件全过，5507 tests，0 failed）
  - Repository gate: PASS（`pnpm check:all`，RC=0；9/9 项全部通过：lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build）
  - TBD/TODO grep: CLEAN（本 feature 改动文件中 0 命中）
  - Secrets grep: CLEAN（0 真实密钥；命中项为 `settings-field-row.tsx` 内凭据识别变量 `token` / `spec.secret`，非硬编码凭据）
  - Smoke boot: PASS（收尾复验沿用 2026-12-18 HEAD `bac4f6fc` 的 `pnpm smoke` RC=0：8 个 bundle 包真 boot、零未激活条目、HTTP 303；原 6.2 落盘实测 `task-back/measure-6.2.md` 八页加载与读数通过）
- INTEGRATION:
  - Cross-task contracts: CONSISTENT（四项契约见下；无行为矛盾）
  - Shared state consistency: CONSISTENT（`InstanceDraftState` 草稿只在 cost-panel 卡片；`forkInherit` 只经 worktree 配置键与 `loader/volatile-update` 门控；共享层仅形态组件）
  - Boundary audit: CLEAN（共享层只做形态与草稿投影；八页字段/文案/专属动作留在各包；无跨边界溢漏、无新增跨包依赖）
- COVERAGE:
  - Requirements mapped: 12/12 章节、40/40 子项均有实现位 + 测试位（需求 12.1–12.3 由 `20261215-plugin-display-meta` 承接）
  - Coverage gaps: 无未满足需求 ID
- DESIGN:
  - Architecture drift: 无功能性漂移；`instance-draft.ts` 未在 File Structure Plan 逐文件列出，但对应 design.md Data Models 的 `InstanceDraftState` 与「新组件理由」；需求 12 的八包展示名/描述由 `20261215-plugin-display-meta` 按设计稿落地（`locale/zh.json` / `locale/en.json`、`exports["./locale/*.json"]`、`files` 含 `locale`）。
  - Dependency direction: 无违规（包内不自建字段类名/自绘动作按钮；共享层不反向依赖包）
  - File Structure Plan vs actual: 一致（共享层三文件、figma 新 CSS、open-design 去卡壳、通知段、ui-plus 字段表、worktree 新键与门控、cost-panel 草稿与提示行均已落位）；八包 `locale/zh.json`、`locale/en.json` 与包清单一并到位
- OWNERSHIP: LOCAL（需求 12 的规则面约束已由 `20261215-locale-meta-gates` 放行，元数据由 `20261215-plugin-display-meta` 落地并人工复核）
- UPSTREAM_SPEC: N/A（规则面 spec `20261215-locale-meta-gates` 已放行；承接功能 spec `20261215-plugin-display-meta` 已完成）
- BLOCKED_TASKS: 无（tasks.md 无 `_Blocked:_` 标记；3.5 由 `20261215-plugin-display-meta` 承接完成并已勾选）
- REMEDIATION: 无（GO）。需求 12.1–12.3 已由 `20261215-locale-meta-gates` + `20261215-plugin-display-meta` 承接落地；2026-12-18 收尾复验 `pnpm check:all` RC=0（9/9）。

### 覆盖矩阵（需求 → 实现位 / 测试位）

| 需求 | 实现位（文件:行） | 测试位（文件:用例） | 状态 |
| --- | --- | --- | --- |
| 1.1 | `dsh-plugin-shared/src/client/components/settings/plugin-config-page.tsx:196-209`（page 视图渲染 h4 节标题，`data-config-section-title`） | `dsh-plugin-shared/tests/client/components/settings/plugin-config-page.spec.tsx:862`（page 视图有可显示配置项时，配置区首节点即「配置」小节标题） | 满足 |
| 1.2 | `plugin-config-page.tsx:198`（无可显示配置项早退） | `plugin-config-page.spec.tsx:887`（没有可显示配置项时不渲染该标题） | 满足 |
| 1.3 | `plugin-config-page.tsx:207` + `plugin-config-page.module.css:7`（`.sectionTitle` 14px/20/500 与同页小节同档） | `plugin-config-page.spec.tsx:919`（标题档位与同页小节标题一致） | 满足 |
| 2.1 | `settings-field-row.tsx:200,389`（布尔行开关挂 `css.switchEnd`）+ `settings-field-row.module.css:54-56`（`align-self: flex-end`） | `settings-field-row.spec.tsx:933`（堆叠布局下开关取行末端对齐）+ `:877`（复位键走流内定位类） | 满足 |
| 2.2 | `settings-field-row.tsx:383-401`（所有布尔行同一末端类）+ `.module.css:54-56` | `settings-field-row.spec.tsx:933`（各行开关挂同一末端类） | 满足 |
| 2.3 | `settings-field-row.tsx:199`（`disabled: fieldDisabled`，位置类不变） | `settings-field-row.spec.tsx:949`（开关禁用只改可用性：位置类与节点归属不变） | 满足 |
| 3.1 | `action-row.tsx:59-70`（宿主 `Button` `variant: 'outline'`）+ `action-row.module.css:19-21`（次要色文字） | `action-row.spec.tsx:101`（按钮用宿主 Button 的 outline 变体并补次要色文字） | 满足 |
| 3.2 | `action-row.tsx:55-73`（按钮首子节点、说明同级右侧）+ `action-row.module.css:24-30` | `action-row.spec.tsx:125`（固定说明紧跟按钮成为同级右侧兄弟）+ `:82`（按钮为行根首个子节点） | 满足 |
| 3.3 | `action-row.tsx:66`（禁用只置 `disabled`） | `action-row.spec.tsx:113`（禁用只改可用性，外观类不变） | 满足 |
| 4.1 | `figma-mcp-settings-card.tsx:31`（`hintKey: KEY.hintEnabled`）+ `i18n/index.ts:70`（启用说明文案） | `figma-mcp-settings-card.spec.tsx:482`（启用字段下方始终有一句 hintEnabled） | 满足 |
| 4.2 | `figma-mcp-settings-card.tsx:166-177`（`data-guide` 标题 + 正文）+ `figma-mcp-settings-card.module.css:7,17,24,39` | `figma-mcp-settings-card.spec.tsx:409`（独立提示块、标题与正文两档）+ `:432`（提示块样式） | 满足 |
| 4.3 | `figma-mcp-settings-card.tsx:195-205`（状态徽章与 `p.summary` 同行）+ `.module.css:43,50` | `figma-mcp-settings-card.spec.tsx:630`（状态徽章与说明句同行，说明句用共享说明档） | 满足 |
| 5.1 | `figma-mcp-settings-card.tsx:181-193`（`ActionRow` 行首「测试」+ 同行说明） | `figma-mcp-settings-card.spec.tsx:531`（恰一个动作行：无标题、按钮在行首、固定说明同行） | 满足 |
| 5.2 | `open-design-mcp-settings-card.tsx:221-236,255-263`（同步/测试两处 `ActionRow`） | `open-design-mcp/tests/client/components/settings/settings-card.spec.tsx:159,172`（两动作行均为共享 ActionRow 形态） | 满足 |
| 5.3 | `action-row.tsx:55-73`（不渲染 title 节点）；figma/`open-design-mcp-settings-card.tsx:148-193,220-266`（无段标题） | `figma-mcp-settings-card.spec.tsx:399`（三段不外带段标题）+ `open-design-mcp/tests/client/components/settings/settings-card.spec.tsx:188`（无任何标题节点） | 满足 |
| 5.4 | `action-row.tsx:42-52,72`（结果句 `data-action-row-result` 独立一行）+ `figma-mcp-settings-card.tsx:75-88` | `action-row.spec.tsx:142`（结果句渲染在动作行下方独立节点）+ `figma-mcp-settings-card.spec.tsx:547` + `open-design-mcp/tests/client/components/settings/settings-card.spec.tsx:205` | 满足 |
| 6.1 | `open-design-mcp-settings-card.tsx:203` + `open-design-mcp-settings-card.module.css:3-8`（无卡壳描边/底色） | `open-design-mcp/tests/client/components/settings/settings-card.spec.tsx:231`（无外层描边容器） | 满足 |
| 6.2 | `open-design-mcp-settings-card.tsx:203-219`（无卡级 `h3`/插件名标题） | 同文件测试 `:241`（配置区顶部没有插件名标题节点） | 满足 |
| 6.3 | `open-design-mcp-settings-card.module.css:3-8`（段容器无 padding/描边/底色；共享字段行同左缘） | 同文件测试 `:248`（配置项左缘一致）+ `task-back/measure-6.2.md` 八页左缘实测 | 满足 |
| 7.1 | `notifications-section.tsx:87-89,100-102,203-215`（音量行「试听」读草稿音量） | `dsh-session-notification/tests/client/components/settings/settings.spec.tsx:315`（改音量未保存时点音量行试听按草稿音量播放、不写配置） | 满足 |
| 7.2 | `notifications-section.tsx:210,248`（两条试听均传 `draftVolume`）→ `behaviors/sounds.ts:178`（`previewKindSound`） | `settings.spec.tsx:384`（改音量未保存时三条事件行试听按草稿音量发声）+ `:373`（试听唯一入口只传音量） | 满足 |
| 7.3 | `notifications-section.tsx:220-296` + `notifications-section.module.css:30,37,46`（事件行动作同行行首文字按钮） | `settings.spec.tsx:396`（试听与上传共用父节点、试听在前）+ `:408`（左对齐无边框文字按钮） | 满足 |
| 8.1 | `ui-plus/src/client/components/settings/ui-plus-fields.ts:18-33`（启用在前、徽章在后） | `ui-plus-fields.spec.ts:40`（顺序 = 启用 → 徽章档位）+ `ui-plus-settings-card.spec.tsx:153` | 满足 |
| 8.2 | `ui-plus-settings-card.tsx:60-73`（两字段各自 `actions.edit`/`reset`，互不覆盖）+ 宿主草稿模型 | `ui-plus/tests/client/components/settings/register.spec.ts:311`（关闭启用保留徽章档位，重新开启按原值生效） | 满足 |
| 9.1 | `dsh-git-worktree/src/shared/worktree-switches.ts:29-34`（`forkInherit` 默认 true + 文案键）+ `behaviors/config.ts:22` + `i18n/index.ts:169-170` | `worktree-fields.spec.ts:51,120`（默认全 true / 文案取稿面句）+ `config.spec.ts:44`（缺省 forkInherit 为 true）+ `settings-register.spec.tsx:280` | 满足 |
| 9.2 | `worktree/src/index.ts:97-121`（`syncForkInherit` 开启时注册）+ `behaviors/fork-inherit.ts:42` | `behaviors/index.spec.ts:188`（注册 `api-session/added` 继承链）+ `:556`（volatile 翻转重挂）+ `tests/behaviors/fork-inherit.spec.ts:80`（父归属命中：bind 恰调用 1 次，createdBy 为子会话 id） | 满足 |
| 9.3 | `worktree/src/index.ts:104-111`（关闭时摘除/不注册处理器） | `behaviors/index.spec.ts:548`（`forkInherit=false` 不注册继承链） | 满足 |
| 9.4 | `worktree-switches.ts:30-31`（默认 true）+ 共享 `SettingsFieldRow` 复位改草稿 | `settings-register.spec.tsx:259`（关闭时恢复默认可点，点后回到 true） | 满足 |
| 10.1 | `cost-panel-settings-card.tsx:399-447`（编辑只更新 `draftState`）+ `config-provider-card.tsx:249-331`（回调控件） | `cost-panel/tests/client/components/settings/settings.spec.tsx:1975`（D1 编辑只改草稿，零写入/mutate） | 满足 |
| 10.2 | `cost-panel-settings-card.tsx:277-397`（`saveInstanceDrafts` 按实例聚合批量提交）+ `register.ts:42-56`（`__instanceDraft` 保存桥） | `settings.spec.tsx:1993`（D2 聚合一次 `updateInstance`）+ `:2014`（D2b 限制模式）+ `:2036`（D2c 全部改动一次保存） | 满足 |
| 10.3 | `cost-panel-settings-card.tsx:449-491`（`resetDraftField` 只改草稿） | `settings.spec.tsx:2063`（D3 恢复默认只改草稿）+ `:2089`（D3b 实例名/限制模式复位） | 满足 |
| 10.4 | `cost-panel-settings-card.tsx:220-231,281`（非法草稿判定/拒交）+ `config-provider-card.tsx:303-330`（行内非法提示） | `settings.spec.tsx:2124`（D4 越界/空拒绝并保留已保存值）+ `:2158`（D4b 重挂仍显示已保存值） | 满足 |
| 10.5 | `cost-panel-settings-card.tsx:140`（草稿状态随卡片实例存续，离开卸载即失效） | `settings.spec.tsx:2184`（D5 离开页面未保存草稿失效，重进显示已保存值） | 满足 |
| 10.6 | `cost-panel-settings-card.tsx:345-382`（保存失败 catch 保留草稿并标记行内原因码） | `settings.spec.tsx:2209`（D6 保存失败保留草稿、行内原因码、可重试） | 满足 |
| 11.1 | `cost-panel-settings-card.tsx:562,596-612,615-616`（提示行在实例列表之后、`addSlot` 之前，含原因码与「关闭」） | `cost-panel/tests/client/components/settings/delete-chain.spec.tsx:572`（D7 删除失败提示行 DOM 位置） | 满足 |
| 11.2 | `cost-panel-settings-card.tsx:595-610`（无 TTL，仅「关闭」按钮清空） | `delete-chain.spec.tsx:598`（D5 提示出现后 60s 不消失，点关闭才归零） | 满足 |
| 11.3 | `cost-panel-settings-card.tsx:493-526`（成功/幂等已删时清提示） | `delete-chain.spec.tsx:643`（D8 失败后再次删除成功，提示行归零） | 满足 |
| 12.1 | 八包 `locale/zh.json` 与 `locale/en.json` 的 `meta.title` / `meta.description`（文案取设计稿；`dsh-open-design-mcp` 描述为真实能力说明），由 `20261215-plugin-display-meta` 落地；`packages/*/package.json` 声明 `exports["./locale/*.json"]` 与 `files` 含 `locale` | 八包 `packages/*/tests/locale-meta.spec.ts`（各 4 例：双语文案、非空、en sentence case/专名）；`20261215-plugin-display-meta/task-back/validate-full.md` 18/18；宿主八页人工复核 `task-back/measure-meta.md` §3.3 | 满足 |
| 12.2 | 八包 `locale/en.json` `meta.title`（sentence case、保留 Figma MCP / Open Design MCP 专名）与英文 `meta.description` | 八包 `packages/*/tests/locale-meta.spec.ts`；`20261215-plugin-display-meta/task-back/validate-full.md` | 满足 |
| 12.3 | 宿主插件详情页读取 locale 元数据显示中文/英文展示名与描述（不回落包名、不显示空行） | 八包 `package.json` 导出/打包清单声明；`20261215-plugin-display-meta/task-back/measure-meta.md` §2–§3.3（用户 2026-12-16 逐页复核确认）；`task-back/pack-check.md` 八包 `npm pack --dry-run` 含两份 locale | 满足 |

### 跨任务一致性核对

> 复核时间 2026-12-15T12:15（HEAD `3e76c33d`）：四项契约的实现、测试与 design.md / tasks.md 口径逐项重读，结论与上轮一致。

| 契约 | 实现 | 测试 | 文档（design.md / tasks.md） | 结论 |
| --- | --- | --- | --- | --- |
| `ActionRow`（无 title、result 独立行） | `action-row.tsx:20-55,72` 不渲染 title，result 落行下独立节点；props 仍保留 `title?` 兼容旧调用但注释明确「不进入渲染树」 | `action-row.spec.tsx:73`（传 title 也不渲染）、`:142`（result 独立行）；figma/open-design/cost-panel 调用点均只传 `description/result/statusTier/action` | design.md:124/194 已写「保留可选 `title` prop 以兼容调用方，但不在渲染树输出」；design.md:204「title 从渲染树移除」「result 作动作行下方独立一行」一致；无措辞偏差 | 一致 |
| `__instanceDraft` 桥接 | `config-fields.ts:26` 定义标记字段；`cost-panel-settings-card.tsx:234-244` 仅用其驱动宿主保存键态；`register.ts:42-56` 写路径剥离标记并先跑 `draftControl.save()` | `settings.spec.tsx:1975/1993/2014/2036` 经真实注册页宿主保存键验证：编辑不写盘、保存落盘一次，`mutateCalls` 零写（标记 op 被剥离） | design.md:87/214/222（InstanceDraftState 草稿 + 保存时提交）与 tasks.md:104-108 一致；桥接机制为设计未细列的集成细节，不与契约冲突 | 一致 |
| `forkInherit` volatile 门控 | `behaviors/config.ts:22` `.volatile()` + `index.ts:113-121` 监听 `loader/volatile-update` 挂/摘 `registerForkInherit` | `config.spec.ts:26` 五开关带 volatile；`behaviors/index.spec.ts:548,556,569` 初始关闭不注册、运行期翻转重挂；`settings-register.spec.tsx:259` 复位回 true | design.md:212 与 tasks.md:92-93 已写「配置保存是 volatile 变更，运行期监听 `loader/volatile-update` 按新值重新挂/摘继承处理器（`syncForkInherit`）」；与需求 9.2/9.3 一致 | 一致 |
| 音量试听读草稿 | `notifications-section.tsx:87-89,102`（草稿合法取草稿，空/非法回落已保存）+ `:210,248` 两条试听均用 `draftVolume` | `settings.spec.tsx:315,384,373` 未保存改音量后音量行与三条事件行试听均按草稿发声；保存/写盘零调用 | design.md:210「两条试听都读当次输入框里的音量」、tasks.md:62 一致；对空草稿回落已保存值为实现补充，不与需求 7.1/7.2 矛盾 | 一致 |

### 设计端到端对齐

> 复核时间 2026-12-15T12:15（HEAD `3e76c33d`）：design.md 组件与契约逐项核对代码落点；上轮校准的两处文档口径已在文。

| design.md 组件 / 契约 | 代码落点 | 核对 |
| --- | --- | --- |
| 配置页包装（page 视图补「配置」节标题，无配置项不渲染） | `plugin-config-page.tsx:195-209` + `plugin-config-page.module.css:7` | 有落点；单测覆盖 1.1–1.3 |
| 字段行布尔壳（开关右缘对齐、禁用位不变） | `settings-field-row.tsx:192-204,383-401` + `settings-field-row.module.css:49-56` | 有落点；单测 + 6.2 八页读数（1152 同一 x） |
| 动作行（无标题、按钮行首、说明同行、结果下独立行、outline + 次要色） | `action-row.tsx:20-74` + `action-row.module.css:8-42` | 有落点；单测 + 6.2 读数 |
| 提示块（figma「使用前置」） | `figma-mcp-settings-card.tsx:166-177` + `figma-mcp-settings-card.module.css:7-41` | 有落点；单测 |
| 音量试听入口（按草稿音量发声一次） | `notifications-section.tsx:87-102,130-133,203-215,248` + `sounds.ts:178` | 有落点；单测 |
| 继承开关（`forkInherit` 默认 true，关闭不注册） | `worktree-switches.ts:29-34`、`behaviors/config.ts:22`、`index.ts:97-121`、`behaviors/fork-inherit.ts:42`、`worktree-fields.ts:9-16`、`i18n/index.ts:169-170` | 有落点；单测 + 6.2 页面出现该开关 |
| 实例草稿状态（卡片级草稿、保存批量提交、复位只改草稿） | `instance-draft.ts:1-72`、`config-provider-card.tsx:140-331`、`cost-panel-settings-card.tsx:140-491`、`register.ts:42-56` | 有落点；单测覆盖 10.1–10.6；`instance-draft.ts` 对应 Data Models，未在 File Structure Plan 逐文件列出（轻微文档漂移） |
| 包清单元数据（需求 12） | 八包 `locale/zh.json`、`locale/en.json`、`package.json` 的 `./locale/*.json` 导出与 `files` 的 `locale` 项（`20261215-plugin-display-meta` 承接落地） | 有落点；八包 `tests/locale-meta.spec.ts` 与宿主八页实测（`20261215-plugin-display-meta/task-back/measure-meta.md`） |

### 阻断任务与 Implementation Notes

- 3.5 已勾选；原 `_Blocked:` 规则面冲突已由 `20261215-locale-meta-gates` 解除，八包元数据由 `20261215-plugin-display-meta` 完成并经用户人工复核（2026-12-16）；全量测试与 `check:all` 收尾复验 RC=0。
- Implementation Notes（tasks.md:154）：2.3 的 `ActionRow` 契约变更已由 3.1/3.2 承接 figma/open-design 调用点与断言，cost-panel 刷新行已迁移并改断言到 `[data-action-row-result]`；核对无遗留旧断言（全量套件 RC=0）。

## 收尾复验（2026-12-18）

- HEAD `bac4f6fc`：`pnpm check:all` RC=0（9/9 项通过），`node scripts/check-repo.mjs` RC=0（22 段 / 9 包）。
- 需求 12.1–12.3 由 `20261215-locale-meta-gates`（规则面放行）与 `20261215-plugin-display-meta`（八包元数据、清单、断言与八页人工复核）承接完成；原 `_Blocked:` 已解除。判定 **GO**，未满足需求 ID：无。
