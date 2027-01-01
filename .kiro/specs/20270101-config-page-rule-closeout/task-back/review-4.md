---
VERDICT: APPROVED
TASK: 4
RC: 0
EVIDENCE: task-back/n04-audit.md
---

## 评审结论

- 任务 4「逐项审计 N-04 的七项旧事项并核对 N-11 当前例外」满足 `tasks.md:45-51` 的可观察完成：七行各有三类标签之一、可追溯证据指针与本 spec 处置/移交；结论与 `design.md:329-337` 的逐行预期完全一致；无越界改动。
- 机械检查：本任务只新增两份文档，已跟踪文件 `git diff` 为 0 行，`git status --porcelain` 仅两条 `??`；两份文件无 `TBD`/`TODO`/`FIXME`/`HACK`/`XXX`；无密钥或凭据模式（`sk-` 命中系 `task-back` 子串误报，逐条看过）。包测试 N/A（未改代码），本评审按任务要求未跑 `pnpm check:all`，负例读数沿用 `task-back/negative-checks.md` 的实测记录。
- 证据可核对性是本次批准的主要依据：抽检 45 处指针（文件 + 行号 / 用例名 / 命中计数 / 规格编号）全部逐字命中，未发现偏移、错行或指到函数定义而非断言的情况（`review-3.md:17` 记过的 figma 行号指错未在本次审计中复现）。
- N-11 核对成立且四项均有实测支撑：`plugins.row.config` 在 `packages/**/*.ts(x)` 0 命中；`slot-names.ts:8` 只有 `PLUGINS_BUNDLE_CONFIG_SLOT`；`plugins-config-slot.ts:60` 函数体内 `:72` 只注入整包槽；`settings-field-row.tsx:226` 的 `controlId` 直接取 `spec.field`；`idPrefix` 的唯一命中是 `dsh-session-notification` 自有组件入参；`docs/limits/plugin-shared.md:47-53` 的四条缺口不含行槽与 `idPrefix`，「未登记」判定属实。
- 需求 3.3 / 6.4 的闭合口径成立：两项「仍有效但遗漏」（2.1、2.5、2.6 中的 1、5、6 项）各自给出承接（任务 5 改写或规则 03 挂账），三项挂账均写了不纳入本 spec 的理由，未以删除历史或绿灯代替结论；`§4` 的 11 条占位行号清单 `156 201 213 225 237 266 299 361 373 385 397` 与实测 `grep -c` 结果一致（11 条、行号逐字相同），本 spec 只关 `:397`。
- Finding 1（Suggestion，非阻塞，但需控制器在任务 5 派发前处置）：`n04-audit.md:57-58` 与 `impl-4.md:13` 把 `docs/standards/08-配置页.md:449,477` 的旧键 `testFailedBody` 同步写成「用户已授权的任务 5 最小同步范围」，该授权在 spec 内 (`requirements.md` / `design.md` / `tasks.md`) 无可查记录，而 `tasks.md:57` 的「只改上述三条与相关修订记录」与 `design.md:310` 的「不改动……其他条款正文」都不含 `R-CONFIG-STATUS-ACTION`。事实面成立（该两处确实引用已删键，且系本 spec 任务 2.3 删键所致），正当化依据应改写为需求 6.1/6.3 的「条款与验证同步」，或由控制器在任务 5 派发文本/`design.md` 中显式授权，否则任务 5 可能被下一个评审按越界驳回。此项不影响本任务验收：本任务未改该文件。
- Finding 2（控制器指定的疑点，判断为非阻塞）：figma 卡 `settings-card.tsx:79` 用 `data-config-section="params"`、open-design 卡 `settings-card.tsx:108` 用 `"parameters"`（经 `SECTION_ATTR` 常量展开），而 `design.md:308` 的重写要求写「参数段（`params`）」。判定为**不是需要用户裁决的规格缺口**，理由见证据 §5；任务 5 只要按两包实际取值分别书写即满足需求 4.2，不构成与已批准需求的冲突。
- 其他：任务 4 未重跑包测试属合理取舍——本任务零代码改动，`design.md` / `tasks.md` 也未要求该任务出测试读数，`impl-4.md:18` 已说明 `check:docs` 的扫描面不含 `.kiro/**`（`r-docs-link-reference.mjs:7`、`r-docs-link-target.mjs:7` 的 `!/.kiro/**`），故该读数只用作「未破坏仓库文档门禁」的证据，表述未夸大。

## 证据

### 1 实际改动与边界

| 核对项 | 命令 | 读数 |
| --- | --- | --- |
| 已跟踪文件改动 | `git diff --stat` | 0 行，`HEAD=301d3a2` |
| 工作区新增 | `git status --porcelain` | 仅 `?? task-back/impl-4.md`、`?? task-back/n04-audit.md` |
| 越界 | 逐条比对 `_Boundary: N04AuditAndLedger_` | 未改标准、台账、旧档、共享限制、代码、`tasks.md`；越界为零 |
| 占位标记 | `grep -cE 'TBD\|TODO\|FIXME\|HACK\|XXX'` | 两份文件均 0 |
| 密钥 | `grep -cE 'sk-\|api[_-]?key\|password\|Bearer '` | 4/5 命中，逐条核对为 `task-back` 子串误报，无凭据 |

### 2 七项结论与 `design.md:330-336` 预期逐行比对

| # | 旧事项出处 | 本审计结论 | design 预期 | 一致 |
| --- | --- | --- | --- | --- |
| 1 | `08-配置页.md:397` 占位 | 仍有效但遗漏 | 同 | 是 |
| 2 | `20261026:338-343` 三段 | 已被后续规格撤回或取代 | 同 | 是 |
| 3 | `20261026:298-302` 启用字段 | 仍有效但遗漏（结构已吸收） | 同 | 是 |
| 4 | `20261026:328-332` 取值来源 | 已被现行条款吸收 | 同 | 是 |
| 5 | `20261026:333-337` 拼句 | 仍有效但遗漏（实现已修） | 同 | 是 |
| 6 | `20261026:349-353` 命中区 | 仍有效但遗漏（实现已满足） | 同 | 是 |
| 7 | `20261026:340` + `20261205:56` 重拉 | 已被后续规格撤回或取代 | 同 | 是 |

七项与需求 3.1 的点名清单逐一对应，无遗漏、无自增；`20261026` §11 的 `271-375` 行区间已通读，未发现第八项属「由 N-04 点名」的配置页事项。

### 3 抽检命中的指针（全部逐字核对，节选）

| 指针 | 实读 |
| --- | --- |
| figma 卡 `settings-card.tsx:79,97` | `data-config-section="params"` / `"verify"` |
| open-design 卡 `settings-card.tsx:108,124` | `...{[SECTION_ATTR]: 'parameters'}` / `'verify'` |
| figma `settings-card.spec.tsx:342-354` | `:350` 断言 `['params','verify']`、`:351` 断言 `status` 段为 null |
| `negative-checks.md:31-44` | 第三段注入 `RC=1`，实测 `['parameters','verify','status']` |
| `08-配置页.md:166-174` / `:182` / `:184` / `:190` | ENABLE-GATES 正文；负例「未复核」；立据核查「2026-12-04 未核过」；旁证 `工具未注册` → 0 行 |
| `grep -rn '工具未注册' packages scripts \| wc -l` | 10（旧读数 0 已被证伪，结论成立） |
| `i18n/index.ts:63`(figma) / `:112`(odp) / ui-plus `:39` | `hintEnabledOff` / `hintEnabledOff` / `enabledOffHint` 三键在位 |
| `connection-view.ts:56` + i18n `:122-123`、`:179-180` | `probe.timedOut` 二选一取单条模板；中英两条模板 |
| `grep -rn 'MIDDLE_DOT' packages/dsh-open-design-mcp/src` | 0 命中（旧拼接确已删） |
| `card-api.ts:2,23,25` / `card-model.ts:153` / `register.ts:33-38` | 头注写明两次 `postDetect`；`postTest(body?)`；测试前重读；`prepareSaveOf` 内先 `postDetect` |
| `card-model.spec.ts:214` / `register.spec.tsx:320` / od `settings-card.spec.tsx:429` | 用例名与审计引文逐字一致 |
| `worktree-panel.module.css:207-213` | `.badgeCopy` 明写 `width:24px`、`height:24px`、`padding:0` |
| `runtime-surface.spec.tsx:96-114` / `badge.spec.tsx:641-649` | 命中区 describe 在位；badge 侧确只钉 `flex: none` |
| `20261215 requirements.md:21-30` / `20261219 requirements.md:41-44` | 操作行描述行、不显示独立徽章；分隔线要求 |
| `20261203-配置页迁移差异.md:55-62` | D-06 记「字段行补 `idPrefix` 入参……由紧随的迁移 spec 或本 spec 末批落地」，且记「`plugins.row.config` 零命中，冲突目前不可达」 |
| `20261205:56` | 「`R-CONFIG-SECTION-ORDER` 的『保存 / 启用 / 清除后重拉』子句仍未满足」 |
| `docs/standards/09-设计稿.md:36`、`README.md:3` + `git ls-files \| grep -c standards.archive` | 三处归档指针；树内 0 命中，「不可达」属实 |
| `grep -rn '清除' packages/*/src/client \| wc -l` | 27，构成与审计 2.7 的自证一致 |
| `card-api.ts` 头注 / `odp settings-card.tsx:49,99` / `save-gate.ts:2` / `config-field-specs.ts:128` | 均为「清除失败态 / 复位」语义，无配置「清除」入口 |

`§5` 三条附带事实（归档不可达、段名字面量不同、ENABLE-GATES 旧读数被证伪）均已独立复核成立。

### 4 N-11 例外核对实测

| 审计主张 | 复核命令 | 读数 |
| --- | --- | --- |
| 无行槽注册/常量 | `grep -rn 'plugins.row.config' packages --include=*.ts --include=*.tsx \| grep -vc '/lib/'` | 0 |
| 共享注册器只服务整包槽 | `slot-names.ts:8`、`plugins-config-slot.ts:60,72` | 单常量 + 单一 `inject(PLUGINS_BUNDLE_CONFIG_SLOT, …)` |
| 无 `idPrefix` | `settings-field-row.tsx:226`、`grep -rn 'idPrefix' packages/*/src` | `controlId = spec.field`；唯一命中为 `quiet-hours-editor.tsx:70` 组件入参 |
| 共享限制未登记该缺口 | `docs/limits/plugin-shared.md:47-53` | 四条缺口为 CSS / `Switch` / `exports` / 字段类运行期借用，无行槽与 `idPrefix` |

结论「仍有效但遗漏（条款条件化缺失 + 例外未登记）、不属新增能力」与需求 5.1–5.3 的处置方向一致，且处置落在同 spec 的任务 5 / 6 内，不越界。

### 5 疑点判定：`params` 与 `parameters`

- 事实：figma 参数段属性为 `params`（`settings-card.tsx:79`），open-design 为 `parameters`（`settings-card.tsx:108`）；`design.md:58` 与分析段、`design.md:308` 的重写要求均以 `params` 作单一字面量。
- 判定：**不是需要用户裁决的规格缺口**。依据三条。① 需求 4.2 是条款的绑定验收口径——「与现行 MCP 类配置页实际呈现……一致」——它把冲突判给实际值，需求文本未要求跨包唯一字面量，4.1 只要求写明段数、段序与承载内容。② 统一段名只能靠改 open-design 源码（`parameters` → `params`），而该文件不属任何任务的 `_Boundary`（任务 5 是 `StandardClauses` 纯文档面，任务 2.2/2.3 已收口且不应为段名再开面），且无行为收益：`design.md:308` 本身把判定面定为 `[data-config-section]` 的顺序与数量，不是跨包字面量相等。③ 与需求 6.3「只允许为满足收口所需的说明文案、条款与验证同步」相反的方向（为迁就条款改代码）不在本 spec 授权内。
- 要求（非阻塞，转控制器）：任务 5 写条款时须按两包实际取值分别表述（审计 `§5:109` 已给出该指导），并在条款里点明「两包参数段属性名不同」而非写成 `params` 唯一值；由于这属对已批准 `design.md` 字面量的展开，任务 5 的评审必须显式记录该偏离，否则会命中 `kiro-review` 第 10 条「静默替换 design 强制选项」。若控制器要求零偏差，最小动作是在 `design.md:308` 把 `（params）` 改为「（figma `params` / open-design `parameters`）」，而不是改代码。

### 6 评审执行说明

- 未运行 `pnpm check:all`（任务明令禁止）；未重跑任何包测试（零代码改动，且无代码断言需复核）。
- 本文件与 `task-back/n04-audit.md` 一并作为本任务交付物，未提交 git。
