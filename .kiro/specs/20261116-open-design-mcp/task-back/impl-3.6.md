---
STATUS: READY_FOR_REVIEW
TASK: 3.6
RC: 0
EVIDENCE: task-back/logs/impl-3.6-green.log
---

## 变更摘要

1. **新增** `src/client/components/settings/parse-preview.tsx`：`ParsePreview({ draft, t })` 用 3.4 声明的 `parsePastedConfig`（从 `card-model.ts` 取值导入）就地重算草稿，成功时渲染七行键值表（`<dl>/<dt>/<dd>`，次序＝设计稿），失败时 `return null`（失败提示仍归 3.5，本区不重复）。
2. 卡体只加两处：一条 import + `<ParsePreview draft={draft} t={translate} />`（插在自动填充行与就地提示之间，与设计稿 `card-expanded.html` 的键值块位置一致）。折叠态与 3.5 配置区**零改动**；3.5 的 `changeDraft` / `autofill` 一行未动。
3. 字典新增**1 键** `previewValueAbsent`（zh `无` / en `None`，无空值、中英等集），并登记到 `locales.spec.ts` 的「解析预览七项」分支组（该 spec 要求每个键归属某个界面分支）。
4. CSS 新增 `.kv` / `.kvRow` / `.kvKey` / `.kvVal`（镜像设计稿 `components.css` 的 96px 键列 + 值列 + 逐行隔线）；`<dl>`/`<dt>`/`<dd>` 三处 UA margin 显式清零，容器 `line-height: 1.6`。
5. **新增** `tests/client/components/settings/parse-preview.spec.tsx`（8 例）：七项逐项点名、env 行只列键名、ignored 两态、缺省取值位空值词、草稿重算零请求零写回、空/非法草稿不渲染、字典取词、字面量锚。
6. 门禁与 RED/GREEN/字典红验日志全部落盘（见下）。
7. **第 1 轮评审收口（纯文本，零行为改动）**：把「`parsed` 随 `draft` 重算 / 归 3.6」这一相反表述就地改掉——`design.md:578`、`design.md:227`、`card-model.ts:41`、`card-model.ts:88` 四处与实现同口径；未动任何组件行为、未动测试。

**点给评审的一处判断**：预览从 `draft` 派生，**不写** `CardModel.parsed`。第 1 轮评审已裁定该判断成立，契约文本随之收口；理由见「证据明细 §5」。

## 证据明细

### 1. 落盘日志（均相对 `{spec}/`）

| 日志 | RC | 结论 |
|---|---|---|
| `task-back/logs/impl-3.6-red.log` | 1 | RED：`Test Files 1 failed \| 16 passed`，`Tests 7 failed \| 195 passed` |
| `task-back/logs/impl-3.6-green.log` | 0 | GREEN：`Test Files 17 passed`，`Tests 202 passed (202)` |
| `task-back/logs/impl-3.6-dict-red.log` | 1 | 字典红验：`Tests 1 failed \| 201 passed` |
| `task-back/logs/impl-3.6-typecheck.log` | 0 | `tsc --noEmit` 无输出 |
| `task-back/logs/impl-3.6-build.log` | 0 | `tsc -p tsconfig.build.json && tsdown` 完成 |
| `task-back/logs/impl-3.6-oxfmt-check.log` | 0 | `oxfmt --check packages`：599 文件全合规，零命中 |
| `task-back/logs/impl-3.6-green-round2.log` | 0 | 第 1 轮收口后复跑：`Test Files 17 passed`，`Tests 202 passed (202)` |
| `task-back/logs/impl-3.6-typecheck-round2.log` | 0 | `tsc --noEmit` 无输出 |
| `task-back/logs/impl-3.6-oxfmt-check-round2.log` | 0 | `oxfmt --check packages`：599 文件全合规 |
| `task-back/logs/impl-3.6-green-round3.log` | 0 | 第 2 轮收口后复跑：`Test Files 17 passed`，`Tests 202 passed (202)` |
| `task-back/logs/impl-3.6-typecheck-round3.log` | 0 | `tsc --noEmit` 无输出 |
| `task-back/logs/impl-3.6-oxfmt-check-round3.log` | 0 | `oxfmt --check packages`：599 文件全合规 |

RED 的 7 条即新 spec 里除「空/非法草稿不渲染」之外的全部用例（该条在预览未实现时天然为真，实现后仍应为真）：
七项逐项渲染 / ignored 非空 / env 行只列键名 / 缺省取值位空值词 / 草稿变化跟变 / 字典取词 / 字面量锚定。

### 2. RED → GREEN → REFACTOR 路径

- **RED**：先写 `parse-preview.spec.tsx`（组件尚不存在），跑全包得 7 红；失败形态为 `Unable to find an element with the text: 命令`。
- **GREEN**：新增组件 + 挂载 + CSS + 字典键。首轮 3 红，逐条定位后修正夹具：① `getByText` 撞到折叠态摘要里的同一命令 → 改用只出现在预览里的第二条命令；② 字典取词例里展开按钮/标签也换了词 → `openConfigArea(t)` 参数化；③ 新键未在 `locales.spec.ts` 的 `DECLARED_KEYS` 登记 → 补登。第二轮全绿。
- **REFACTOR**：七行由纯函数 `previewRows(server, ignored, t)` 一次铺出（标签已取词、取值可直接展示）；分隔符与 `ENDPOINT_ENV_KEY` 提为模块常量；`oxfmt` 后无残余改动。

### 3. 逐条验收对照

| 票面验收 | 承载用例 |
|---|---|
| 成功时七项键值逐项名称断言 | `解析成功时七项逐项渲染（命令 / 参数 / 环境变量键名 / 脚本 / 数据目录 / 端点 / 被忽略的条目）` |
| 环境变量只出现键名 | `环境变量行只列键名：行内不含 OD_DATA_DIR / OD_SIDECAR_CLIENT_ENDPOINT 的取值` |
| `ignored` 非空有内容 | `被忽略的条目非空时逐个列出被跳过的服务器名` |
| `ignored` 为空显示「无」 | 上条反向断言 + `解析成功时七项逐项渲染` 末两项 |
| 草稿变化预览跟着变、零请求零写回 | `改草稿后某一行取值跟着变，且不触发任何请求、不写回` |
| 失败提示不重复（归 3.5） | `草稿为空或非法时不渲染键值表（失败提示归 3.5，本区不重复）` |
| 文案取自字典 | `七项标签与空值词全部经 t 取词` + `文案字面量锚定：七项标签与「无」就是字典的当期取值` |
| `margin: 0` / `line-height: 1.6` | `open-design-mcp-settings-card.module.css` 的 `.kv`（`margin:0` + `line-height:1.6`）、`.kvKey` / `.kvVal`（`margin:0`） |

**env 取值断言的判据落在行内**：七项定义要求⑤数据目录 = `dataDir`（源自 `env.OD_DATA_DIR`）、⑥端点 = `env` 里的侧车路径，故这两个取值按设计必须出现在各自行内；因此「只列键名」的判据为 ①环境变量行行文本与行内 `queryByText` 皆不含这两个取值 ②`queryAllByText` 各为 1（只出现在自己那一行）③`ELECTRON_RUN_AS_NODE` 的取值行内 `queryByText` 为 null。

### 4. 字典红验（已复原）

把 `zh[KEY.previewEndpoint]` 由 `端点` 改为 `端点改` 后重跑：`Tests 1 failed | 201 passed`，唯一变红的是字面量锚定组（`Unable to find an element with the text: 端点`）；随后逐字改回 `端点` 并重跑得全绿。字典驱动的期望值（`zh[KEY.*]` 拼出）两侧同变，故真正的文案锁是字面量锚定组。

### 5. 为什么预览读 `draft` 而不写 `CardModel.parsed`（请评审裁定）

- design.md:575 的「数据源唯一」写的是 `status` + `draft`；`parsed` 是派生值。
- 3.5 的 `changeDraft` 明确「只改草稿并清掉上一轮的校验收敛」，`autofill` 也把 `parsed` 置 `null`。若 3.6 在每次敲键时把 `parsed` 写成失败支，3.5 的 `alertText` 会跟着逐字闪现「不是合法的 JSON…**再保存**」，等于把 3.5 的提示时机从「保存时」改到「输入时」——落在本票硬约束「不改 3.5 的配置区」之外。
- 因此本区自己用同一个纯函数从 `draft` 派生（`useMemo([draft])`），与 3.5 的保存前校验共用 `parsePastedConfig`、不会分叉；`CardModel.parsed` 仍是 3.5 的校验槽位。
- **第 1 轮评审已裁定（本票只收口文本，实现零改动）**：旁路派生成立——3.5 的 `alertText`（`open-design-mcp-settings-card.tsx:146-153`）直读 `parsed`，写入即逐键报错，与本票 `parse-preview.spec.tsx`（输入非法时无 `role="alert"`）及 3.5 的 `expanded-config.spec.tsx:219-225`（点保存后才有 alert）互斥。四处表述已统一为「预览由 `draft` 就地重算、不写 `CardModel.parsed`」：`design.md:578`（预览区职责）、`design.md:227`（需求 1.1 承载件）、`card-model.ts:41`（字段说明）、`card-model.ts:88`（`update` 入口的字段归属）。
- **第 2 轮评审（同文件模块头漏改）已收口**：`card-model.ts:5-6` 的「3.6 只管把 `parsed` 重算进容器」改为评审给的三段式；`design.md:227` 的「接口」列由行为描述改回接口名（`parsePastedConfig`、`CardModel.draft`）；另把 `card-model.ts:42` 的「只在该动作写入」精确成「保存动作写入结果、其余动作置 `null`」——`settings-card.tsx:158/176/224` 确实在清空该字段，原措辞与之不符。同轮按 `rg -n 'parsed'`（client + tests + design.md + tasks.md）全量复核 125 处，逐处结论见 §8。

### 6. 文案与视觉来源

- 七项标签与「无」全部取自 `src/client/i18n/index.ts`（3.3 已给 `previewCommand` / `previewArgs` / `previewEnv` / `previewScript` / `previewDataDir` / `previewEndpoint` / `previewIgnored` / `previewIgnoredEmpty`），本票只补 `previewValueAbsent` 供缺省的 `scriptPath` / `dataDir` / 端点与空 `args` / `env` 使用。
- 版式对照 `design/open-design-mcp/card-expanded.html` 的 `.kv` 块与 `components.css:244-260`（96px 键列 + `minmax(0,1fr)` 值列、`8px 12px` 内衬、逐行 1px 隔线、值列等宽字体 12px）。

### 7. 第 1 轮评审 Suggestion 的处置（均未落，留待后续）

- `previewValueAbsent` 与 `previewIgnoredEmpty` 目前同值（zh `无` / en `None`）：设计稿 `.kv` 七行每行都有值，没有「缺省取值位」的实例，口径无据可分，故保持同值；两者仍是独立键，将来设计稿给出不同措辞时只改一条取值，不动组件。
- 设计稿 `.kv` 的 `aria-label="解析结果"` 未落：`<dl>/<dt>/<dd>` 自带键值语义已提供分组读法，落它需再新增一个字典键，按「最小必要」不在本票扩面，留给后续无障碍补票。

### 8. `rg -n 'parsed'` 全量复核（125 处，逐处读）

命令：`rg -n 'parsed' packages/dsh-open-design-mcp/src/client packages/dsh-open-design-mcp/tests .kiro/specs/20261116-open-design-mcp/design.md .kiro/specs/20261116-open-design-mcp/tasks.md`。
分层：**client 槽位事实** 75 处（src 49 + client tests 26）、**client 契约文本** 15 处（design 8 + tasks 7 中的 `unparsed`/字段声明）、**服务端另一事实** 35 处（behaviors/shared/routes 测试）。

| 位置 | 层 | 该处表述 | 与实际行为 |
|---|---|---|---|
| `card-model.ts:6` | client | 模块头：3.5 写 `draft`、校验结果落 `parsed`；3.6 派生预览、不写 | 本轮改，与 `:42` 同口径 |
| `card-model.ts:42-44` | client | `parsed` = 3.5 保存前校验槽位（保存写入结果、其余置 `null`） | 本轮精确化，与 `settings-card.tsx:158/176/189/224` 逐一对应 |
| `card-model.ts:51`、`:64` | client | `parsed: ParseResult \| null` 字段与初值 | 槽位仍在，一致 |
| `card-model.ts:87` | client | `update` 入口归属「3.5 的 `draft`/`detect`/保存前校验结果」 | 一致（第 1 轮改） |
| `card-model.ts:12`、`:114`、`:120-129`、`:145-146`、`:168`、`:179` | client | `unparsed` 状态名与 `statusUnparsed*` 取词 | 状态名，与槽位无关 |
| `i18n/index.ts` 21 处 | client | `statusUnparsed*` / `errorUnparsed` 键与中英取值 | 同上，无关 |
| `parse-preview.tsx:8` | client | 头部「`CardModel.parsed` 是保存前校验的槽位」 | 一致 |
| `parse-preview.tsx:84-87` | client | 局部变量 `parsed` ＝ `parsePastedConfig(draft)` 的派生结果 | 局部量、不写容器，一致 |
| `settings-card.tsx:17` | client | 头部「`parsed` 只承载保存前校验的失败支」 | 一致 |
| `settings-card.tsx:138`、`:151-152` | client | 解构槽位并驱动 `alertText` | 正是「不能写 `parsed`」的裁定依据 |
| `settings-card.tsx:158`、`:176`、`:224` | client | `changeDraft` / `autofill` / `clear` 置 `parsed: null` | 与「其余动作置 `null`」一致 |
| `settings-card.tsx:189` | client | `save` 写入 `parsed: result` | 与「保存动作写入结果」一致 |
| `tests/client/**` 26 处 | client | `unparsed` 徽标五例、`statusUnparsed*` 键分组、初始 `model.parsed` 为 null | 与实现一致 |
| `design.md:578` | client 契约 | 预览由 `draft` 就地重算（不写 `CardModel.parsed`） | 第 1 轮改，与实现一致 |
| `design.md:227` | client 契约 | 需求 1.1 接口列＝`parsePastedConfig`、`CardModel.draft` | 本轮改回接口名 |
| `design.md:392`、`:587` | client 契约 | `CardModel.parsed` / `ResolvedConfigView.parsed` 字段声明 | 字段仍在，一致 |
| `design.md:398`、`:515` | 服务端 | `ResolvedConfigView.parsed` 后置条件；`StatusView.command ← parsed.server.command` | 服务端另一事实，不冲突（评审已指明，未改） |
| `design.md:317`、`:334`、`:514` | 服务端 | `unparsed` 状态、`StatusView` 联合成员、折叠规则次序 | 状态名，不冲突 |
| `tasks.md` 7 处（37/60/103/106/138/165/169） | 服务端 | 1.x 的 `ResolvedConfigView.parsed` 与 `unparsed` 折叠规则 | 服务端另一事实，不冲突（且 `tasks.md` 不改） |
| `tests/{behaviors,shared,routes}/**` 35 处 | 服务端 | `getResolved().parsed`、`unparsed:` 折叠键、`RESOLVED_*` 夹具 | 服务端另一事实，不冲突 |

结论：**client 层 75 处**全部指向「`parsed` ＝ 3.5 保存前校验槽位、3.6 派生不写」；**服务端 35 处测试 + `design/tasks` 8 处**指向 `ResolvedConfigView.parsed` 与 `unparsed` 状态，是另一层事实，未做改动。
