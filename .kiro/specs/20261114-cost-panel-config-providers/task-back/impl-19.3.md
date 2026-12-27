---
STATUS: READY_FOR_REVIEW
TASK: 19.3 删除凭据弹层、文案键与设计台凭据屏
RC: 0 / 0 / 0
EVIDENCE: /tmp/impl-19.3-test.log（60 文件 1376 例全绿）、/tmp/impl-19.3-tc.log（0 条 error TS）、/tmp/impl-19.3-fmt.log（615 文件格式全通过）、/tmp/impl-19.3-grep.log（`settingsCredential*` / `instanceClose` / `instanceCredential` / `credential-dialog` 均零命中）
---

## 变更摘要

- 删 `src/client/components/settings/credential-dialog.tsx` 与其 `.module.css`（组件面整体退场）。
- 删 `tests/client/components/settings/credential-dialog.spec.tsx`；其「设置卡 · 卡面无凭据面」E1/E2 **迁入 `tests/client/components/settings/settings.spec.tsx`**（该 spec 是设置卡唯一宿主，两份 `CREDENTIAL_FACE_SELECTOR` 的重复随之收敛为一份）。
- 迁入时补足判别力：E1 原用默认 `opencode-go` 造 `providerRowOf(false)`，而 `makeInstance()` 默认 `sourceProviderId='deepseek'`，该行落不到被渲染实例上、断言会退化成恒真；改为按 `instance.sourceProviderId` 造行。
- **十二个凭据面文案键全部退场**（原两键 + 裁决②的四键 + 整改第 1 轮的 `instanceClose` + 整改第 2 轮 `settingsCredential*` 五键），`KEY` 常量、zh、en 三处同步删除，无死键。
- 设计台：删 `design/cost-panel-sidebar/credential.html`；`settings.html` 去三处「凭据」按钮、`.cred` / `.badge-warn` 样式与「未配置凭据」警示 pill；`instances-locales.spec.ts` 的 `DESIGN_SCREENS` 与 `INSTANCE_KEYS` 随之去屏去键。
- 连带：D4 的 z-index 对照物改指现存 `settings/add-provider-dialog.module.css`（口径「同包弹层遮罩同 z-index」不变）。
- 连带：`panels/instance-dialog.module.css` 遮罩注释不再指向已删的凭据弹层样式表，改为按 `.overlay` 现规则（`--dcp-text` 混 32% 透明、`z-index: 40`）自述。

## 三点裁决的处置

### ① 边界外改动（`tests/client/components/panels/sidebar-strip-panel.spec.tsx` D4）— 已批准，内容不动

该用例原以 `settings/credential-dialog.module.css` 作对照物，删文件后 `zIndexOf` 的 `readFileSync` 必抛 `ENOENT`。现改指 `settings/add-provider-dialog.module.css`，断言口径仍是「同包弹层遮罩共用同一 z-index 且低于官方模态层 1000」。一行差值，无其它改动。

### ② 四个死键清退 — 已执行

| 键 | `KEY` 常量 | zh 词条 | en 词条 | 边界外引用 |
| --- | --- | --- | --- | --- |
| `instanceCredentialKey` | 删（index.ts:149） | 删（:265） | 删（:369） | `locales.spec.ts:22` L2 白名单行删 |
| `instanceCredentialHint` | 删（:154，含其 3 行说明注释） | 删（:266） | 删（:370-371） | 无 |
| `instanceCredentialSave` | 删（:159，含其 3 行说明注释） | 删（:267） | 删（:372） | 无 |
| `instanceCredentialReadonlyHint` | 删（:161，含其 1 行说明注释） | 删（:268） | 删（:373-374） | 无 |

`tests/client/i18n/locales.spec.ts` **只改 1 行**：`L2_ALLOWLIST` 移除 `'instanceCredentialKey'` 条目（该键曾是「zh/en 同值」白名单唯一凭据项，键退场后白名单条目成为悬空引用）。该文件其余内容零改动。

`tests/client/i18n/instances-locales.spec.ts` 随之更新（本票边界内）：

- `INSTANCE_KEYS` 移除 `KEY.instanceCredentialKey / Hint / Save` 三项与它们的两段注释；
- **`SAME_TEXT_ALLOWLIST` 常量整体删除**（其唯一成员是 `instanceCredentialKey`，删键后它是空数组；同时删掉 D3 末尾 `if (SAME_TEXT_ALLOWLIST.includes(key))` 白名单分支——空集合分支留着即死代码）；
- 「5.3 的两键不在本表」注释改写为只讲 `instanceClose`（`instanceCredentialReadonlyHint` 已退场，原句失去一半主语）。
- 该 spec 新增的「两键反向守卫」已撤除：它自带键名字面量，与「仓库里不再有该键」的判据直接冲突；键不复活由 D2「字典键集合 ≡ `KEY` 取值集合」与 D3 设计台逐字对账覆盖。

### ③ `src/client/components/panels/instance-dialog.module.css:29` 陈旧注释 — 已批准，就地改写

原句把遮罩形态挂到已删的 `settings/credential-dialog.module.css`（指向不存在文件 = 新旧并存）。改写为不依赖该文件的自述，仍落在原第 4 条「增补」里，不新增补丁段落：

- 第 28-29 行 → 「`.overlay` 是弹层在宿主里必需的遮罩层（设计稿是画布居中）：铺满视口，底色由 `--dcp-text` 混 32% 透明得到（深浅两色方案下都随文字色自适应），居中排布、z-index 取 40，低于宿主官方模态层 1000。」——取值与 `.overlay` 现规则逐项对应（`background: color-mix(in srgb, var(--dcp-text) 32%, transparent)`、`z-index: 40`）。
- 同行末句「与额度条 / 凭据弹层同一形态」去掉了已退场的凭据弹层对照，只留额度条。

改后 `pnpm -C packages/dsh-cost-panel test` RC=0（60 文件 / 1406 例），`grep -rn 'credential-dialog' src tests` 零命中（RC=1，0 行）。

## 整改（评审第 1 轮）

评审结论 REJECTED，Important：`instanceClose` 是死键。其唯一消费者是已删的 `credential-dialog.tsx:78`，而 `instances-locales.spec.ts` 仍以「凭据弹层只读产物」解释它为何存续——既指代已删实体，又与同票按同一判据清退的四个 `instanceCredential*` 键口径矛盾。已按其判据清退。

**删的三处（`src/client/i18n/index.ts`）**

| 侧 | 内容 |
| --- | --- |
| `KEY` 常量 | `instanceClose: 'instanceClose'` 与其上行说明注释「只读凭据弹层底部唯一按钮（「取消」在只读语义下改为关闭）」 |
| zh 词条 | `[KEY.instanceClose]: '关闭'` |
| en 词条 | `[KEY.instanceClose]: 'Close'` |

**注释改法（`tests/client/i18n/instances-locales.spec.ts`）**

原 :65-66 两行「`instanceClose` **不在本表**：它是控制器裁决（凭据值不写 → 弹层只读）的产物，设计台从未画成该形态，没有对应文案可逐字对账。该键仍受 D1/D2 键集一致与 en 真翻译断言覆盖。」——整段删除（该键已不在字典里，任何「不在本表」的解释都是死指代），未改成「保留待用」式说明。`INSTANCE_KEYS` 表尾现直接以 `KEY.instanceName` 收束。

**用例数变化**

1406 → **1401**（-5），与评审预期一致。减少的 5 例全部来自 `tests/client/i18n/locales.spec.ts` 对 `Object.keys(zh)` 逐键展开的三个 describe：L2 真翻译 2 例（`en[key] !== zh[key]`、`en[key]` 不含 CJK）、L3 占位符一致 1 例、L4 非空 2 例（zh / en 各一）。`instances-locales.spec.ts` 的 `INSTANCE_KEYS` 逐键循环本就不含该键，故无变化。

**复跑结果**：`test` RC=0（60 文件 / 1401 例）、`typecheck` RC=0（0 条 error TS）、`fmt:check` RC=0，`grep -rn 'instanceClose\|credential-dialog\|instanceCredential'` 零命中（RC=1，0 行）。

**按裁决未做**：`design/cost-panel-sidebar/settings.html:94` 与 `add-instance.html:92` 两处「凭据」表述仍留（归 20.3）；无其它边界外改动。

## 整改（评审第 2 轮）

复审仍 REJECTED，两条 Important 同属「消费者已退场但键与注释没跟着清」。均为纯删除。

### ① 清退 `settingsCredential*` 整组 + 两处分组注释

`settingsCredentialConfigured` 在 HEAD 的唯一消费者是已删的 `credential-dialog.tsx:68`，产品面消费为 0、无后续票承接；同组另四键同源同命，一并退场。

| 侧 | 删除内容 |
| --- | --- |
| `KEY` 常量 | 分组注释「`// —— 凭据设置（只读展示面）——`」+ `settingsCredentialTitle` / `Ref` / `Configured` / `Missing` / `Source` 五个常量 |
| zh 字典 | 同一分组注释 + 五条词条（`凭据` / `凭据引用名` / `已配置` / `未配置` / `来源：{source}`） |
| en 字典 | 分组注释「`// —— credentials (read-only) ——`」+ 五条词条（`Credentials` / `Credential ref` / `Configured` / `Not configured` / `Source: {source}`） |

只删这一整组；同文件其它分组（含 `settingsRefresh*` 与「阈值 / 进度条 / 剩余额度下限」）原样未动。

### ② 两处陈旧表述（`tests/client/i18n/instances-locales.spec.ts`）

- `:21` 注释「设计台**六**屏（文案来源面）」→「设计台**五**屏」（`DESIGN_SCREENS` 实际 5 项，`credential.html` 删除后本票漏改）。
- `:54` 注释「设计台补齐：设置卡额度类型标签 / **凭据入口** / 损坏说明」→「设置卡额度类型标签 / 损坏说明」（`instanceCredentials` 已退场，该注释不再有对应键）。

### 用例数变化

1401 → **1376**（-25），与评审实测一致。减少量 = 5 键 × `locales.spec.ts` 对 `Object.keys(zh)` 逐键展开的 5 例（L2 `en !== zh`、L2 不含 CJK、L3 占位符一致、L4 zh 非空、L4 en 非空）。

### 复跑结果

`test` RC=0（60 文件 / 1376 例）、`typecheck` RC=0（0 条 error TS）、`fmt:check` RC=0；`grep -rn 'settingsCredential\|instanceClose\|credential-dialog'` 零命中（RC=1，0 行）。

### 按裁决未做

`design/cost-panel-sidebar/settings.html` 与 `add-instance.html` 的陈旧「凭据」表述仍归 20.3；边界未外扩。

**裁决追补**：`src/client/i18n/index.ts` 的「实例」分组注释原写「实例（实例化改造：设置卡实例列表、新增弹窗、**凭据弹层**、详情、额度条空态）」，其中「凭据弹层」指代已删实体。经裁决后就地改写为「实例（设置卡实例列表、新增弹窗、详情、额度条空态）」——删去「凭据弹层、」，并把「实例化改造：」这半句一并去掉（它只是分组沿革的前缀，与现存项并列时是多余的历史包袱）；该分组其它键与其它分组零改动。改后 `test` RC=0（60 文件 / 1376 例，用例数不变）、`fmt:check` RC=0。

同文件 `KEY.description`（`每个实例对应一份订阅，凭据与阈值各存一份…`）、`KEY.panelNoCredentials`（`未配置凭据`）、`KEY.instanceUnavailableReasonNoCredentials`（`凭据不可解析`）三者均**仍有产品消费者**（`behaviors/instance-quota.ts:103`、`settings/add-provider-dialog.tsx:99`），属文案口径而非死键，不在本票删除面，也未动。

**再登记一处同类（边界外，未动）**：`grep -rn '凭据弹层'` 在 `src` + `tests` 仍有命中，但需分两类看——

- **否定式守卫说明（语义仍有效，不该改）**：`settings/config-provider-card.tsx:12`、`settings/cost-panel-settings-card.tsx:19`、`settings.spec.tsx:1512/1569`、`config-provider-card.spec.tsx:8` 等，讲的是「卡面/设置卡**没有**凭据弹层开关」，即 19.2 守卫本身的表述对象，删掉反而丢语义。
- **「形态取自凭据弹层」的来源引用（与 i18n:92 同性质，指代已删实体）**：`settings/add-provider-dialog.module.css:12`、`settings/add-provider-dialog.tsx:37`、`panels/sidebar-strip-panel.tsx:33`（「才与凭据弹层同一层级口径」）。若按同一判据要求清掉，改法是各就地改成自述形态来源（例如「遮罩：独立一层、不随卡片伸缩」），不新增段落。这三处均在 `settings/**` / `panels/**`，超出本票既定边界，**未动，等你裁决**。

## 证据明细

| 命令 | RC | 结果 | 日志 |
| --- | --- | --- | --- |
| `pnpm -C packages/dsh-cost-panel test` | 0 | 60 文件 / 1376 例全通过 | `/tmp/impl-19.3-test.log` |
| `pnpm -r typecheck` | 0 | `grep -c 'error TS'` = 0 | `/tmp/impl-19.3-tc.log` |
| `pnpm fmt:check` | 0 | 615 文件全通过 | `/tmp/impl-19.3-fmt.log` |
| `grep -rn 'settingsCredential\|instanceClose\|credential-dialog'` src + tests | 1（无命中） | **0 行** | `/tmp/impl-19.3-grep.log` |

可观察完成核对：

- 仓库内已无 `credential-dialog.tsx` / `.module.css` / `.spec.tsx`（`git status` 为 `D`）；
- 十二个凭据面键在 `src` 与 `tests` 下零字面量；
- 设计台目录无凭据屏：现存 `add-instance/add-route/app.css/detail/route/settings/sidebar/states/tokens.css`；
- 测试面净减：1447 → 1376 例（-71），设置卡级 2 例已迁入 `settings.spec.tsx`。

未做 git 提交，未改 `tasks.md`；无 `TBD` / `TODO` / `FIXME` 残留。
