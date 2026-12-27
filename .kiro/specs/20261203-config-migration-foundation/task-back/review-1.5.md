---
STATUS: APPROVED
TASK: 1.5
RC: 0
EVIDENCE: 命令读数与变异读数全部写在正文（§1、§3）；logs/ 按 `.git/info/exclude` 不入库，本回执不引日志
---

## 变更摘要

- 判定 **APPROVED**，无必修项。任务 1.5 的五条要点逐条有在用例守着（§2 对照表），新加 **18 条**用例（不是 15 条：`config-field-specs.spec.ts` 10 + `settings-field-row.spec.tsx` 2 + `plugins-config-slot.spec.ts` 1 + `settings-reset-button.spec.tsx` 5），实现改动只有 `parseDraft` 的 trim 与十进制收窄（1.3 遗留缺口），去重行为 1.3 已存在、本任务补的是回归用例。
- 评审者独立复跑：`pnpm -C packages/dsh-plugin-shared test` **RC=0 / 22 files / 282 tests**；包级 `typecheck` **RC=0**；`pnpm lint` **RC=0**；`pnpm fmt:check` **RC=0（696 文件）**；`pnpm check:all` **RC=0（9/9）**。
- 判别力：**8 组变异**逐一跑过（每次改后 `cp` 备份还原 / `git checkout --` 还原并核 md5，末次 md5 与基线逐字相同，见 §3.1）。trim 5 条与十进制 2 条、去重、双包映射、只读计数、按钮禁用透传各自都能点名变红。
- 一处**自述失实**（不阻断）：`settings-field-row.spec.tsx:302` 的注释说这条用例守「不是按 `!value` 判」，实测在 `!value` 变异下它**仍是绿的**（§3.3 M4）；真正挡住 `!value` 的是既有的 `:261`。该条用例本身能咬另一类坏实现（M6），故不算恒真，只是注释与判别面不符 → 见 §7 S1。
- 两处疑点的意见：**`multiline` 的 trim 倾向回退**（§5.a，判断依据与代价已列，不代为拍板）；**`isAtDefault` 未 trim 是伪问题**（§5.b：保存路径的取值在 `parseDraft` 已 trim，行上读的是已接受快照，不是原始草稿）。
- 边界：改动/新增 5 个文件全在 `_Boundary_` 的测试面与 `config-field-specs` 内；`docs/standards/**`、`docs/门禁规范.md`、`docs/规范维护.md`、`docs/limits/**`、`scripts/**`、`docs/todo/**` 零改动（§6）。

## 证据明细

### 1. 机械读数（评审者复跑，不采信回执）

开工前置：`pnpm install --frozen-lockfile` RC=0（worktree 内 `node_modules` 已就位）。

| 命令 | 读数 |
| --- | --- |
| `pnpm -C packages/dsh-plugin-shared test` | **RC=0**，`Test Files 22 passed (22)`、`Tests 282 passed (282)`（1.4 末轮 21 / 264 → +1 文件 / +18 条） |
| `pnpm -C packages/dsh-plugin-shared typecheck` | **RC=0**（`tsc --noEmit` 无输出） |
| `pnpm lint` | **RC=0** |
| `pnpm fmt:check` | **RC=0**，`696 files` |
| `pnpm check:all` | **RC=0**，9/9：`lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build` |
| 焦点标记 | **0**：`packages scripts` 全仓 `it|test|describe\.(only|skip|todo)\(` 零命中；`dsh-plugin-shared/src`+`tests` 的 `TBD|TODO|FIXME` 零命中 |
| 密钥形态 | 仅 `sk-live-123` 假值（`settings-field-row.spec.tsx:478,481,486,504,507,515,517,585,589`），无真实密钥形态串 |

### 2. tasks.md 五条要点 → 用例对照表

要点原文见 `.kiro/specs/20261203-config-migration-foundation/tasks.md:41-45`。

| 要点（tasks.md 行） | 承载用例 | 文件:行号 | 判别力读数 |
| --- | --- | --- | --- |
| 槽 key 与命名空间映射（:41） | 「映射：两个包各用各的槽 key 与命名空间，不串台」**（本任务新增）** | `tests/client/behaviors/plugins-config-slot.spec.ts:164` | M5 变红（§3.2） |
| 同上（槽 key 与「不带排序字段」，1.1 起） | 「槽 key 取包名、取数用 profile 条目 id，注册项不带排序字段」 | 同文件 `:109` | M5 变红 |
| 默认值比较（:41） | 「`isAtDefault` · 默认值比较」组 4 条（1.3 起，含「按值判而不是按真值判」） | `tests/client/components/settings/config-field-specs.spec.ts:107,108,115,122,128` | 1.3 评审已变异验证；本任务未改该函数 |
| 默认值比较接到字段行上（:42） | 「比较面：默认值 false / 0 在行上也算默认态，复位按钮禁用」**（新增）** | `tests/client/components/settings/settings-field-row.spec.tsx:301` | M6 变红；M4 **不红**（§7 S1） |
| 越界解析（:41） | 「数字：越界（低于 min、高于 max）」「上下界本身可接受」「非有限值」 | `config-field-specs.spec.ts:144,149,154` | 1.3 既有；本轮 M1/M2 未触碰该面 |
| 保存入参路径三条（:41，design:422） | 「只读展示与分组标题不进保存路径」「编辑过的可编辑路径都在列表里，列表外没有别的路径」 | 同文件 `:193`、`:199` | 1.3 既有 |
| 保存入参去重用例（:43） | 「同一路径重复登记时只出现一次（保存入参不重复）」**（新增）** | 同文件 `:259` | M3 变红 |
| 字段行复位启用态（:42） | 「默认态下复位按钮常驻且禁用」「未保存取值视同默认态」「偏离态下复位按钮可点」「行级 disabled」 | `settings-field-row.spec.tsx:261,274,280,293`（1.4 起） | M8 变红（取到 `disabled` 透传） |
| 只读项不计数（:42） | 「只读展示项只出文本…不计入字段标签数」＋「只读遮蔽项的切换节点不参与计数」**（新增）** | 同文件 `:317`、`:327` | M7 变红（§3.2） |
| 遮蔽切换不改草稿（:42） | 「apiKey 只靠字段名也默认遮蔽并可切换」（`onEdit` 未被调用）＋「只读项命中时…切换不触发 onEdit」 | 同文件 `:476`（断言在 `:484-486`）、`:550`（`:563-564`） | 1.4 起；本任务未重复抄 |
| trim：数字判空前（:44） | 「数字：纯空白草稿按清除记，不落成 0」「数字：前后空白不影响十进制解析」「十进制整数、小数与负号照收」**（新增）** | `config-field-specs.spec.ts:205,227,245` | M1 全红 |
| trim：文本判空前（:44） | 「文本：纯空白草稿按清除记」「多行：整段纯空白同样按清除记」「文本：前后空白在写入前去掉，行内空白原样保留」**（新增）** | 同文件 `:212,217,221` | M1 全红 |
| 只收十进制（:44） | 「0x / 0b / 0o 前缀不进草稿」「指数写法不进草稿」**（新增）** | 同文件 `:233,239` | M2 变红 |
| 同上（辅助行，不担判别力） | 「十进制整数、小数与负号照收」「带千分位分隔符或单位的不进草稿」 | 同文件 `:245`、`:252` | M2 下 `:252` 不红（§7 S2） |
| 类型面守护 `ConfigFieldBase.secret`（:45） | 「密钥标记的守护在类型面：遮蔽行为由字段行（1.4）与本任务（1.5）的用例承接」，`expectTypeOf` 在 `:91-92` | 同文件 `:88` | vitest 恒真（运行期无判别力）；由 `tsc` 承担——探针 RC=2，7 条错误含 `:91(52)` TS2345、`:92(34)` TS2339、`:100(7)` TS2353（§3.4） |
| 可观察完成「失败时能点名是映射、比较还是计数」（:46） | 全部失败读数的用例名即定位：M5→「映射：两个包…」、M3→「同一路径重复登记…」、M4/M6→「比较面…」、M7→「只读遮蔽项的切换节点不参与计数…」 | — | 见 §3.2 |

### 3. 断言判别力（变异自证）

#### 3.1 md5 基线 / 末次还原（改一处、测一轮、还原、核 md5）

| 文件 | 基线 md5（改动前） | 末次还原后 md5 | 还原手段 |
| --- | --- | --- | --- |
| `src/client/components/settings/config-field-specs.ts` | `d0101094e57af8d5e6b4aa8562c99197` | `d0101094e57af8d5e6b4aa8562c99197` | `cp` 备份（该文件本轮有未提交改动，`git checkout --` 会毁掉被评审的实现，故不用它） |
| `src/client/components/settings/settings-field-row.tsx` | `b9a9c5b6cd7fbf03b167d61ec8a7ad31` | `b9a9c5b6cd7fbf03b167d61ec8a7ad31` | `git checkout --` |
| `src/client/behaviors/plugins-config-slot.ts` | `c963a09e822d15fce9dfb9956b8a79c1` | `c963a09e822d15fce9dfb9956b8a79c1` | `git checkout --` |
| `src/client/components/settings/settings-reset-button.tsx` | `8608b0a3c568e8634dfa9fc5b2c910ab` | `8608b0a3c568e8634dfa9fc5b2c910ab` | `git checkout --` |
| `tests/.../config-field-specs.spec.ts` | `3f7d44abfe1d80a58aa02eeddfd9a2dc` | 未改动 | — |
| `tests/.../settings-field-row.spec.tsx` | `67f07907ab48861a482b8b0f9437b3ce` | 未改动 | — |
| `tests/.../plugins-config-slot.spec.ts` | `860b7847ce790b536fce253f1bf2eee7` | 未改动 | — |

末轮 `git status --short` 与进场逐字一致（4 个 M + 2 个 `??`）。

#### 3.2 变异表（基线 282 passed / RC=0）

| # | 变异 | 读数 | 红掉的用例（点名） |
| --- | --- | --- | --- |
| M1 | `parseDraft` 去掉 `trim()`（`const trimmed = text`） | 6 failed / 276 passed | 数字：纯空白草稿按清除记；文本：纯空白草稿按清除记；多行：整段纯空白；文本：前后空白在写入前去掉；数字：前后空白不影响十进制解析；十进制整数、小数与负号照收（含 `' 0.5 '`） |
| M2 | 删掉 `DECIMAL_LITERAL.test` 那一行 | 2 failed / 280 passed | 0x / 0b / 0o 前缀不进草稿；指数写法不进草稿 |
| M3 | `fieldPaths` 去掉去重（`paths.push(spec.field)` 无条件） | 1 failed / 281 passed | 同一路径重复登记时只出现一次（保存入参不重复） |
| M4 | 字段行 `isAtDefault(spec, value)` → `!value` | 3 failed / 279 passed | 默认态下复位按钮常驻且禁用；原生控件自身不占复位标记；控件保留并置 disabled（**新增的 `:301` 仍绿**） |
| M5 | 注册点取数改 `configForms.get(options.packageName)` | 3 failed / 279 passed | 槽 key 取包名…；同包重复注册不产生第二条；映射：两个包各用各的槽 key 与命名空间（新增） |
| M6 | 字段行 `disabled: value === true \|\| value === 1 \|\| value === undefined \|\| disabled` | 4 failed / 278 passed | 默认态下复位按钮常驻且禁用；**比较面：默认值 false / 0…（新增）**；原生控件自身不占复位标记；控件保留并置 disabled |
| M7 | 只读遮蔽切换节点改带 `data-settings-reset` | 2 failed / 280 passed | 只读遮蔽项的切换节点不参与计数（新增）；只读项命中时遮蔽文本并给切换节点 |
| M8 | `SettingsResetButton` 丢掉 `disabled` 透传 | 8 failed / 274 passed | 默认态禁用：disabled 透传；禁用态点击不触发回调 + 6 条字段行禁用态用例 |

结论：**新增 18 条里，除类型断言（`:88`，判别力全在 tsc）外，13 条在本轮变异中被点名变红**；`:252`、`:245`（后者仅 M1 红）与 `:301`（仅 M6 红、M4 不红）判别面窄，见 §7。

#### 3.3 自述失实的一处（`:301`）

- 用例注释（`settings-field-row.spec.tsx:302`）：「这里守的是字段行真的接上了它，而不是按 `!value` 判」。
- 实测 M4（`disabled: !value || disabled`）下该用例**通过**：断言面是 `default=false/value=false`、`default=0/value=0`（两个象限 `!value` 与正确判据给出同一答案）与 `value=true`、`value=1`（两侧都判可点）。真正挡住 `!value` 的是既有 `:261`（`TEXT_SPEC` 默认 `'hello'` 且取值为 `'hello'`：`!'hello'` 为假 → 按钮变可点 → 红）。
- 该用例仍能咬 M6（把 `true` / `1` 硬编码成默认态），故不是恒真，只是**它注释点名的那个 bug 它咬不住**。

#### 3.4 类型面守护确实被 tsc 覆盖（探针）

- `packages/dsh-plugin-shared/tsconfig.json` 的 `include` = `["src/**/*.ts", "src/**/*.tsx", "tests/**/*.ts", "tests/**/*.tsx"]` → **含 `tests/**`**，类型断言与用例里的规格字面量都在 `tsc --noEmit` 范围内。
- 探针：把 `config-field-specs.ts:44` 的 `secret?: boolean` 改名为 `secretRenamed?: boolean`，跑 `pnpm -C packages/dsh-plugin-shared typecheck` → **RC=2，7 条错误**：
  - `src/client/components/settings/settings-field-row.tsx(365,41)` TS2339、`(404,48)` TS2339
  - `tests/client/components/settings/config-field-specs.spec.ts(91,52)` TS2345（`"secret"` 不可赋给 `keyof ConfigFieldBase`）、`(92,34)` TS2339、`(100,7)` TS2353
  - `tests/client/components/settings/settings-field-row.spec.tsx(116,3)`、`(125,3)` TS2353
- 还原后 md5 回到 `d0101094…`，同一命令 RC=0。
- 注记：实现者回执 §5 记的是「RC=2 与 3 条错误」（它用只含两个文件的探针 tsconfig）；包级口径是 **7 条**。实质成立，计数按本回执为准。

### 4. 实现改动的边界与副作用（`config-field-specs.ts`）

改动只有三处：模块头注释（`:9-12`）、`DECIMAL_LITERAL`（`:86-91`）、`parseDraft` 体（`:110-135`）。`isAtDefault` / `fieldPaths` / `toHostFieldSpec` 逻辑零改动。

#### 4.1 `trim()` 只吃掉空白，不吃前导符号

`:111` `const trimmed = text.trim()` 只用于判空（`:112`）与取值（`:115-131`）；数字分支对 `trimmed` 做字面量校验后仍 `Number(trimmed)`（`:120-121`）。正负号属字面量的一部分，不被剥离——实测 `-42 → {kind:'set',value:-42}`、`+42 → {kind:'set',value:42}`。`min`/`max` 仍然作用在数值上（`:123-124`），`' 4 '` 照样按 4 被 `min:5` 挡掉。

#### 4.2 十进制收窄的实测表（自跑 `parseDraft`，Node 直接加载源文件）

期望口径：tasks.md:44「数字只收十进制字面量（`0x` 前缀与指数写法不进草稿）」；宿主对照 `settingsNumberField.parse`（`@deepseek-ai/dsh-client-ui-primitives/lib/index.js:6910-6927`，`trim()` 后 `Number()`，**会**认下 `0x10` / `1e3`）。

| 输入 | 期望 | 实测 | 判定 |
| --- | --- | --- | --- |
| `-42` | set -42 | `{"kind":"set","value":-42}` | ✅ |
| `+42` | set 42（十进制带正号） | `{"kind":"set","value":42}` | ✅ 符号未丢 |
| `1.5` | set 1.5 | `{"kind":"set","value":1.5}` | ✅ |
| `.5` | set 0.5 | `{"kind":"set","value":0.5}` | ✅ 未误杀 |
| `1.` | set 1 | `{"kind":"set","value":1}` | ✅ 未误杀 |
| `0` | set 0 | `{"kind":"set","value":0}` | ✅ |
| `007` | set 7（十进制前导零） | `{"kind":"set","value":7}` | ✅ |
| `1e3` | 不进草稿 | `undefined` | ✅ 按条款 |
| `0x10` | 不进草稿 | `undefined` | ✅ 按条款 |
| `Infinity` | 不进草稿 | `undefined` | ✅ |
| `NaN` | 不进草稿 | `undefined` | ✅ |
| 纯空白 `'   '` | 按清除记 | `{"kind":"clear"}` | ✅ 不落 0 |
| `' 42 '` | set 42 | `{"kind":"set","value":42}` | ✅ |
| `1,000` | 不进草稿 | `undefined` | ✅ |
| `42ms` | 不进草稿 | `undefined` | ✅ |
| `-0` | set 0 | `{"kind":"set","value":0}`（`-0` 与 `0` 严格相等，`toEqual` 亦同） | ✅ 无影响 |
| `1_000` | 不进草稿 | `undefined` | ✅ 合理 |

**结论：没有合法十进制输入被误杀**；与宿主的差异只在「更严」一侧（`0x` / 指数），这正是 tasks.md:44 要求的，非偏离。另注：布尔与下拉也吃到 trim（`' true '` → `true`，`'   '` → clear）——任务只点了「数字与文本」，这是一档顺带放宽，无条款冲突，建议在 2.x 的字段说明里不提「只收 true/false 精确串」即可。

#### 4.3 `fieldPaths` 去重保序

`:196-203`：`if (!paths.includes(spec.field)) paths.push(spec.field)`——首次出现即入列、之后一律跳过，故顺序 = 首次声明顺序。用例 `:259` 的登记序 `enabled, name, enabled(dup), readonly enabled, number name` 断言 `['enabled','name']`，与实现一致。该行为 1.3 已落地，本轮只补回归用例（回执 §1 未声称是新增实现，与事实相符）。

### 5. 两处疑点的意见（给判断依据与代价，不代为拍板）

#### 5.a `multiline` 也做 trim：**倾向算过度收窄，建议回退「取值不 trim、仅判空 trim」**

判断依据：

1. **条款字面**：tasks.md:44 写「数字与文本在判空前 `trim()`」。而形态表把「单行文本」与「多行文本」列为两档（`requirements.md:94`「八种形态：…单行文本…多行文本…」；`design.md:463/465` 两行分列），所以「文本」最稳妥的读法是单行 `text` 形态，多行要另行点名才算覆盖。
2. **需求 12.3 不给依据**：`requirements.md:143` 只说「配置项本身是整段原文编辑器时不套用遮蔽」，谈的是遮蔽，不含空白口径；`design.md:465` 的多行行只写「不套遮蔽」，也没有空白口径。即：**条款两头都没有授权，也没有禁止**——这正是它需要裁定的原因。
3. **现有语义是「存原文」**：`rawConfig` 的模块注释写着「用户粘贴的配置原文…**刻意只存原文**」（`packages/dsh-open-design-mcp/src/behaviors/config.ts:14`），保存侧现在传的是未 trim 的草稿（`src/client/components/settings/open-design-mcp-settings-card.tsx:204` `commit({ rawConfig: draft, … })`）；消费侧本来就容忍空白（`src/behaviors/assembly.ts:113` `raw.trim() === '' ? null : parsePastedConfig(raw)`）。也就是说**trim 没有功能收益，只改变落库字节**。
4. **可观察影响**：多行 trim 会剥掉整段的首行缩进。实测 `'  x\ny  ' → {kind:'set', value:"x\ny"}`——JSON 无碍，YAML 的块首行缩进被抹掉一档；用户「粘贴→保存→重开」会看到与自己粘进去的不完全一样，而「原文编辑区」（`design.md:428`）的价值正在于逐字保真。测试入参不受影响（`design.md:430` 取草稿原文，不取落库值）。

代价对比：

| 选择 | 代价 | 风险 |
| --- | --- | --- |
| 回退（多行判空仍 trim、取值不 trim） | 实现 1 行（`case 'multiline': return trimmed === '' ? {kind:'clear'} : {kind:'set', value: text}`）+ 1 条反向用例（`'  x  '` → 原样）+ 该行注释改一句 | 落库可能出现「纯空白以外带首尾空白」的值——这正是现状语义；不会产生纯空白值 |
| 保留 trim | 需同步把 `config.ts:14` 的「只存原文」改成「存规范化后的原文」，并在 4.5 差异表登记这条行为变化；外加 1 条反向用例说明它会剥首行缩进 | 用户对「原文」的预期与落库字节不一致，且 8.5 无对应条款可援 |

我的意见：回退更符合「条款没授权就不加改动」的收货口径；若控制器认为「统一 trim 更省心」，那必须把第 2 项的措辞与第 4 项的行为变化写进文档，不能只在回执 CONCERNS 里留一句。**本条不阻断 1.5 的其余产出。**

#### 5.b `isAtDefault` 未做 trim 归一：**对新写入是伪问题，只有旧数据的极窄形状会误显**

不采信回执 §6.4 的「保存路径已归一，但历史存储里带前后空白的文本值会显示为偏离」这半句推断，按调用链自己追：

1. **写**：`plugin-config-page.tsx:236-238` 的 `edit` 把控件原文交给 `draft.edit(field, draftTextOf(value))`；保存时宿主 `SettingsFormModel.plan()`（`lib/index.js:7103-7135`）对每个 staged 文本调 `spec.parse(staged.text)`——即 `toHostFieldSpec` 产出的 `parse`（`config-field-specs.ts:146-152`）→ `parseDraft` 在 `:111` trim 后才 `{kind:'set', value: trimmed}`；`set` 的 `value` 就是落进命名空间的值。
2. **读**：行拿到的 `value` 来自 `state.value`（`plugin-config-page.tsx:157` `value: snapshot.value ?? {}`），而 `snapshot.value` 的定义是「Last accepted schema-resolved section」（`lib/types/settings-form/form-model.d.ts:17-21`）——即**宿主已接受的那份落库值**，不是用户正在敲的草稿。
3. **比较**：`settings-field-row.tsx:470` `disabled: isAtDefault(spec, value) || disabled`，比较的是「已 trim 的落库值 vs 声明默认值」。

所以**本页写出→读回的闭环里两侧都已 trim，CONCERN 是伪问题**；挡掉它的是 `parseDraft` 在写入口做的 normalize，不是 `isAtDefault`。

残余的真实情形只有两类，且都极窄：① 1.5 之前写的旧值（那时 `parseDraft` 不 trim，多行原文很可能带尾随换行）；② 带外写入（手改 `cordis.patch.yml`、其它工具）。而且**只有「文本默认值为空串、存储值纯空白」**这一形状才会把默认态误显成偏离——因为非空默认值下，任何真实内容本来就该显示偏离。1.5 之后纯空白草稿按 `clear` 记（`:112`），该形状不再产生；旧数据上点一下复位即可，无写盘风险（`onReset` 只调 `resetField`）。

代价：给 `isAtDefault` 加 trim 会把 `' '` 与 `''` 判成同值（掩盖真实存储内容），对数字/布尔无意义，还要补反向用例，并让「按值比较」的契约（`design.md:420`）多一条隐式归一。**建议不改**；真要收口，应在 2.x 的读侧投影（`state.value` 进卡以前）做一次归一，那里才有位置区分「文本形态」与「其它形态」。

### 6. 边界

- 改动 `git diff --name-only`（4）：`packages/dsh-plugin-shared/src/client/components/settings/config-field-specs.ts`、`tests/client/components/settings/config-field-specs.spec.ts`、`tests/client/components/settings/settings-field-row.spec.tsx`、`tests/client/behaviors/plugins-config-slot.spec.ts`；新增 `tests/client/components/settings/settings-reset-button.spec.tsx`（102 行）与实现者回执。
- `_Boundary_`（tasks.md:47）：`registerBundleConfigPage` / `config-field-specs` / `SettingsFieldRow` 三者**都只动了测试面**；`config-field-specs.ts` 的实现改动即 1.3 明文承接的解析缺口（回执 §1.1 与 1.3 提交说明一致），属边界内。
- `settings-reset-button.spec.tsx` 严格说越出 1.5 的字面边界（`SettingsResetButton` 不在 tasks.md:47 三名单里），但它是 **1.4 评审的显式承接项**：「`SettingsResetButton` 仍只在用例头注释里被点名…落点：1.5（边界含测试面）」（`task-back/review-1.4.md` §7.4），且只 import、不改组件（`settings-reset-button.tsx` 零改动）。建议控制器追认，不阻断。
- 规则面零改动：`docs/standards/**`、`docs/门禁规范.md`、`docs/规范维护.md`、`docs/limits/**`、`scripts/**`、`docs/todo/**` 在 `git status --short` 里零命中；`tasks.md` 未被本任务改动（勾选框仍 `[ ]`，符合交接惯例）。

### 7. 必修项清单

**0 条阻塞项。** 以下 3 条为建议（每条给落点；不改不影响任务成立）：

| # | 位置 | 现象（可观察） | 建议 |
| --- | --- | --- | --- |
| S1 | `tests/client/components/settings/settings-field-row.spec.tsx:301-313`（注释 `:302`） | 注释声称守「不是按 `!value` 判」，但 M4 变异下该用例**仍绿**（真正的 `!value` 守卫是既有 `:261`）；该条只咬「把 `true`/`1` 硬编码成默认态」（M6） | 二选一：① 夹具换成能咬真值判的象限（如 `defaultValue: 5` + `value: 0`，`!0` 为真会被判成默认态）；② 保留夹具、把注释改成它实际守的那类坏实现 |
| S2 | `tests/client/components/settings/config-field-specs.spec.ts:252-256` | 「带千分位分隔符或单位的不进草稿」在 M1、M2 两种收窄变异下都不红：`Number('1,000')`/`Number('42ms')` 本来就 NaN，`:154` 的「非有限值」用例已覆盖同族判据 | 保留可以，但不要把这条算作「十进制收窄」的判别力证据（回执 §3 若有暗示建议改） |
| S3 | `tests/client/components/settings/config-field-specs.spec.ts:172` | 用例名仍是「单行文本与多行文本收任意文本」，与新口径（首尾空白会被去掉）字面矛盾；它只测了无首尾空白的文本，所以不红 | 改名为「收任意文本（首尾空白口径见 trim 组）」，与新加的 `:221` 不重复表述 |

另有一条**非本任务**的观察，登记以免丢失（不构成 1.5 的问题）：卡片拿到的 `ConfigCardState.value` 只有已保存快照，没有草稿面；字段行的 `text` 由 `value` 派生，而宿主 `SettingsValueField` 的 `input.value` 是受控的（`lib/index.js:6823`）。2.x 接卡时必须把草稿文本喂给行，否则输入框会「打字不回显」。该项 1.4 评审已登记（`review-1.4.md` §7.1），此处只作交叉引用。

### 8. 结论

五条要点逐条有落点（§2），`trim` 与十进制收窄按 tasks.md:44 落地且无误杀（§4.2），去重保序（§4.3），三处边界文件无越权实现，9 项门禁全绿，8 组变异证明新增用例主体能红。两处疑点中 **5.b 判为伪问题**，**5.a 建议回退但不阻断**。判 **APPROVED**，必修项余量 0，§7 的 S1–S3 与 §5.a 的裁定留给控制器。
