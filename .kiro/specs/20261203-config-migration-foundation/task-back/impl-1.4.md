# 任务 1.4 实现报告：字段行与常驻复位按钮（含两轮整改）

- 任务：`.kiro/specs/20261203-config-migration-foundation/tasks.md` 第 30–36 行
- 边界：`SettingsFieldRow`、`SettingsResetButton`
- 需求：4.1、4.2、4.3、4.4、4.5、5.1、5.2、5.3、8.1、8.2、8.3、8.5、8.6、12.1、12.2、12.3

## 1. 整改回应（review-1.4 的四个必修项）

| 必修项 | 改在哪 | 由哪条用例守护 |
| --- | --- | --- |
| ① 需求 12.1 的命中识别落点 | `settings-field-row.tsx` 新增导出纯函数 `isCredentialShaped(fieldName, value)`；可编辑分支改判 `spec.secret === true \|\| 命中`；只读分支命中时遮蔽文本并给切换节点 | 见下方「① 的用例」清单（10 条行为用例 + 24 行表驱动） |
| ② 复位按钮的禁用态 | `settings-field-row.tsx` 末段：`disabled = isAtDefault(spec, value) \|\| disabled`（行级 `disabled`） | `行级 disabled 同时作用到控件与复位按钮` |
| ③ `reasonTextOf` 不把键名当文案 | 回退链改为 `reasons[key] → hint → labels.disabledFallback → ''`，**不再回退键名** | `缺表时不把原因键名当文案上屏`、`缺表时回退 hint，再回退调用方的中性兜底文案` |
| ④ 补四条断言 | 实现面补 `numeric` / `invalid` / 行级 `disabled` / `group` 四处；用例补齐 | `数字字段走宿主数字字段`、`invalid 透传到宿主字段与说明位`、`行级 disabled 同时作用到控件与复位按钮`、`group 形态不渲染任何节点` |

### ① 的判据落点（逐条对 `R-2-CL-CFG-16`）

- **切词**：字段名按 camelCase / 下划线 / 连字符切词、统一小写，**整词比**不做子串匹配；
  ① 任一自建词元等于 `token` / `secret` / `password` / `bearer`；② 相邻 `api` + `key`；
  ③ 取值**首段** `Bearer `（`startsWith`）或**含** `-----BEGIN `（`includes`）。
- **计量限定词出路**：凭据词元紧邻其后是 `usage/count/size/length/limit/quota/budget/cost/price/rate/total`
  时该次出现不算命中（`tokenUsage`、`apiKeyCount`）。
- **刻度限定词出路**：凭据词元是末词元、紧邻其前是 `font/size/width/height/spacing/radius`
  时不算命中（`fontSizeToken`、`fontToken`）；`maxToken` 仍命中。
- **引用名豁免只收窄字段名触发**：判定顺序固定为 ③ 取值 → ①② 字段名 → 引用名并看取值。
  ①② 都不命中即假（`displayName` 这类无凭据词元的字段不因取值含空格被判成凭据）；①② 命中
  且字段名收尾于 `env/ref/path/name` 时才并看取值——标识符或不含空白 / `.` / `-` 的路径不
  遮蔽，否则遮蔽（`secretName` 存 `sk-live-123`、`apiKeyEnv` 存 `sk-…` 都落回遮蔽）；③ 独立
  成立、不受豁免影响。
- **形态面**：可编辑单行文本命中或 `spec.secret === true` → 宿主 `SettingsSecretField`
  （`secret` 仅对单行文本生效，已写进类型注释与字段行注释）；
  只读展示命中 → 遮蔽占位 + 切换节点（`data-settings-secret-toggle`，**不带
  `data-settings-reset`**，4.1 的计数不被破）；`kind: 'multiline'` 即使命中也不遮蔽（12.3）；
  切换只改呈现、不调 `onEdit`。
- **只文本形态参与**：布尔 / 有限集合 / 数字不再进遮蔽判定（`tokenEnabled` 这类布尔项
  不应被渲染成密码框），代码注释与 CONCERNS 记了口径。
- **空值口径**：空取值不贡献取值信号，也不把引用名字段判成遮蔽；字段名信号仍按 ①② 判，
  所以空值的 `apiKey` 仍走凭据控件（否则用户会把密钥输进明文控件）。与 `R-2-CL-CFG-16`
  「空串无值可泄，不进遮蔽判定」的差别只在「取值侧不进判定」，见 CONCERNS。

**① 的用例**：`apiKey 只靠字段名也默认遮蔽并可切换`、`tokenUsage 走计量限定词出路，不遮蔽`、
`fontSizeToken 走刻度限定词出路，不遮蔽`、`secretName 存含连字符的取值仍命中`、
`apiKeyEnv 取值是标识符时不遮蔽，取值是凭据形态时遮蔽`、`取值以 Bearer 开头即命中`、
`引用名收尾但无凭据词元：含空格的展示名仍走宿主文本字段`、`多行原文含密钥形态也不遮蔽`、
`多行原文即使带密钥标记也不套遮蔽`、`只读项命中时遮蔽文本并给切换节点，切换不触发 onEdit`；
`isCredentialShaped` 表驱动 **24 行**（`apiKey` / `API_KEY` / `api-key` / `tokenUsage` /
`apiKeyCount` / `fontSizeToken` / `fontToken` / `maxToken` / `tokenizer` / `accessToken` /
`secretName` 三态 / `apiKeyEnv` 两态 / `Bearer` 首段与中段 / 引用名收尾无反例三行 /
`-----BEGIN` / 普通 URL / 空值两态）。

### ② 的口径

复位按钮的禁用态由「取值等于默认值」与「整行不可用」两个条件共同决定，与宿主内部复位控件
的口径一致；只读展示项仍不渲染复位按钮。

### ③ 的取舍

缺表且无 `hint` 时**不渲染该说明**（说明位为空），同时提供可选的中性兜底键
`labels.disabledFallback` 供调用方补一句通用文案。两种都满足「不上屏键名」；选「不渲染」
是为了让漏表在组件级用例里可见（断言说明位为空），而不是被兜底文案掩盖。

### ④ 的四处

- `numeric: spec.kind === 'number'` 传给宿主数字字段（`data-numeric="true"`）。
- `invalid` 原样透传宿主字段，说明位改显 `labels.invalid`。
- 行级 `disabled` 同时作用到取值控件与复位按钮。
- `group` 返回 `null`（任务括号里的冲突裁定），由卡侧用标题节点承接。

## 2. 任务面实现（整改后的最终形态）

1. **形态分派**（tasks.md 1.4 新文本 + design「字段规格与宿主 model 的对应」）：
   - 布尔 → 宿主 `Switch`（受控，切换交回 `'true'` / `'false'` 草稿文本）；
   - 有限集合 → 原生 `select`，选项逐条取自 `spec.options`；
   - 数字 → 宿主 `SettingsValueField` + `numeric`；
   - 多行 → `textarea`；单行文本 → 宿主 `SettingsValueField`；
   - 凭据 → 宿主 `SettingsSecretField`（展开态换 `SettingsValueField`）；
   - 只读展示 → 文本节点（命中凭据时遮蔽 + 切换节点）；
   - 不可用态 → 任一控件 + `disabled` + 原因；
   - 分组标题 → 不出现在本组件（`null`）。
   布尔 / 有限集合 / 多行三种形态宿主没有字段组件，标签与说明由本组件渲染；不写样式类、
   不写行内 `style`（几何仍交由宿主字段体系，见 CONCERNS 2）。
2. **复位按钮**：`SettingsResetButton` 是宿主 `Button`（ghost / sm），与控件同级常驻；
   文案由 `labels.reset` 传入；`disabled = isAtDefault(spec, value) || disabled`；点击只调
   `onReset()`，不调 `onEdit()`、不写盘。
3. **只读与不可用**：只读展示只出文本、不渲染复位按钮、不计入「字段标签数 = 复位按钮数」；
   `disabledReasonKey` 为叠加态——控件保留并置 `disabled`，原因占据说明位。
4. **遮蔽**：默认遮蔽、显示 / 隐藏切换只改呈现；切换节点不计入复位按钮数。
5. **可观察完成**：默认态每项一枚禁用的「恢复默认」；字段标签数 = 复位按钮数（只读项不计）；
   无覆盖徽章节点；`apiKey` 默认遮蔽且有切换节点、切换不写草稿；`tokenUsage` / `fontSizeToken`
   不遮蔽；多行原文不遮蔽。均由 `settings-field-row.spec.tsx` 的 50 条用例设防。

## 3. RED 证据（两轮，日志对应两段）

- **首轮**（功能初版）：`settings-field-row.spec.tsx` 先落盘再实现 → `Failed to resolve import
  …settings-field-row.tsx`，1 file failed / 214 passed，`RED_RC=1`。
- **整改轮次**：先把 12.1 派生、形态分派与四条断言写成用例 → `Tests 30 failed | 226 passed
  (256)`，首个失败「缺少节点：[data-settings-select]」，另有「isCredentialShaped is not a
  function」，`RED_RC=1`；随后实现到绿。
- **第二轮整改**（豁免判定顺序 + `Bearer` 首段）：先补 5 行表驱动与 2 条组件级用例 →
  `Tests 5 failed | 259 passed (264)`、`RED_RC=1`；改 `isCredentialShaped` 判定顺序后转绿。
- 整改轮次中间两次真实失败：① `textarea` 的变更事件被 React 值追踪器吃掉，改用原型 value
  setter 后转绿；② `check:repo` 的 `R-2-CM-SHARE-1` 报引用名正则与
  `dsh-cost-panel/src/behaviors/credentials.ts` 逐字相同，按该条「行内正则随函数体一并判」
  的分档改为函数内行内正则后转绿。

## 4. 改动文件

| 文件 | 类型 | 说明 |
| --- | --- | --- |
| `packages/dsh-plugin-shared/src/client/components/settings/settings-field-row.tsx` | 新增（474 行） | 字段行：形态分派、`overridden: false`、不可用态原因、凭据派生与遮蔽切换、复位按钮 |
| `packages/dsh-plugin-shared/src/client/components/settings/settings-reset-button.tsx` | 新增（42 行） | 常驻复位文字按钮：宿主 `Button` ghost/sm，`data-settings-reset` 计数标记 |
| `packages/dsh-plugin-shared/tests/client/components/settings/settings-field-row.spec.tsx` | 新增（576 行） | 50 条用例（默认 / 偏离 / 行级禁用 / 只读 / 计数 / 不可用 / 形态分派 / 凭据遮蔽 / 派生表驱动） |
| `packages/dsh-plugin-shared/tests/stubs/ui-primitives.ts` | 修改（+177 行） | 补 `SettingsValueField` / `SettingsSecretField` / `Switch` / `Button` / `Tag` 桩；被断言 props 落成 `data-*`，徽章仅在 `overridden` 为真时出现 |
| `packages/dsh-plugin-shared/src/client/index.ts` | 修改（+8 行） | 导出 `SettingsFieldRow` / `SettingsResetButton` 及 props 类型；`isCredentialShaped` **不公开**（无消费者，撤回） |
| `packages/dsh-plugin-shared/src/client/components/settings/config-field-specs.ts` | 修改（注释 1 处） | `secret` 的类型注释写明「仅单行文本生效」 |
| `packages/dsh-plugin-shared/README.md` | 修改（+2 行，**边界外**） | `R-2-CM-SHARE-4` 强制登记：两个组件各一行，消费包列登记为「—」 |

## 5. 验证读数（末轮 = 第二轮整改）

| 命令 | 结果 |
| --- | --- |
| `pnpm -C packages/dsh-plugin-shared test` | **21 个文件 / 264 条用例全绿**（本文件 50 条；上轮 257 条不破） |
| `pnpm -C packages/dsh-plugin-shared typecheck` | RC=0 |
| `pnpm lint` | RC=0 |
| `pnpm fmt:check` | RC=0（`oxfmt` 后复跑） |
| `pnpm check:all` | **9/9 项通过**：lint / fmt:check / check:repo / check:standards / check:gate / check:git / typecheck / test / build |

日志：`.kiro/specs/20261203-config-migration-foundation/task-back/impl-1.4.log`（首轮与「整改轮次」
两段，末行 `CHECK_ALL_RC=0`）。

## 6. 自审结论

- **12.1 有实现者**：派生做成导出纯函数，可编辑与只读两个分支都接上；只读分支的明文上屏
  路径已封住，切换节点不占复位按钮计数。
- **形态分派收口在字段行**：2.2 / 2.9 不再需要回改本文件；宿主没有的三种控件由本组件用
  宿主 `Switch` / 原生 `select` / `textarea` 渲染。
- **复位口径**：默认态与行级不可用都禁用；只读项无按钮；点击只 `onReset`。
- **无键名文案**：`reasonTextOf` 的回退链不再包含键名。
- **无自绘颜色 / 尺寸**：未新增 `.module.css`，无行内 `style`、无色值与尺寸。
- **豁免顺序已翻身**：判定顺序是「③ → 字段名 → 引用名并看取值」，引用名收尾但无凭据词元的
  字段不再被遮蔽（`displayName` / `name` / `extraPath` 有表驱动反例与组件级用例守着）。
- **无 `any` / TBD / TODO / FIXME**：`oxlint` 与 `tsc --noEmit` 均通过。

## 7. CONCERNS（偏差、风险与承接）

1. **README 两行属边界外必要承接**：新增两个组件导出后，`R-2-CM-SHARE-4` 强制要求「导出
   使用方清单」逐一登记，否则 `check:all` 红。两行消费包列均为「—」（三包尚未切到字段行），
   与实况一致；README「功能」摘要表未同步，避免重排整张大表扩大边界外 diff。
2. **未新增 `settings-field-row.module.css`**：design 的 File Structure Plan 列了该样式表，但
   守卫 `tests/client/components/plugins-settings-tab.spec.tsx` 钉死 `src/client` 下恰好三份
   `.module.css`，改守卫属规则面。按控制器裁定不做，已登记为 4.5 的第四项差异（与守卫更新
   同批提交）。
3. **布尔 / 有限集合 / 多行的标签节点没有宿主字段类**：宿主只导出两个字段组件，没有可借的
   字段容器与 `.label` 类；这三种形态的标签与说明由本组件渲染（无样式类）。后果是
   `R-2-CL-CFG-14` 的「字段标签类出现次数 = 复位按钮次数」在真机上对这三种形态会少计。
   与第 2 条同属规则面缺口（宿主字段类无导出面），建议一并进 4.5 / 规则面裁定；本任务不写
   自建样式类来绕过。
4. **`R-2-CM-SHARE-1` 与引用名正则**：共享包的标识符正则若写成具名常量，会与
   `dsh-cost-panel/src/behaviors/credentials.ts` 的 `CREDENTIAL_REF_PATTERN`（上游
   `REF_PATTERN` 的镜像，带形状断言）撞条。按该条「行内正则随函数体一并判」的分档，写成
   函数内行内正则；若规则面希望两处共用，需要把常量收进共享包并改成本面板导入（越出本任务
   边界）。
5. **只单行文本参与遮蔽**：`spec.secret === true` 与命中判定只对 `kind: 'text'`（含只读展示项）
   生效；布尔 / 有限集合 / 数字 / 多行不参与，避免把 `tokenEnabled` / `apiKeyCount` 这类非凭据
   字段渲染成密码框。类型注释（`config-field-specs.ts`）与字段行注释都已写明，防止 2.x 以为标了
   就会遮蔽。若后续出现有限集合承载凭据的形态，需另裁。
6. **空值口径的读法**：`R-2-CL-CFG-16` 写「取值为空串时无值可泄，不进遮蔽判定」。本实现把
   它落在取值侧（空值不产生 ③ 与引用名信号），字段名信号仍生效——空值的 `apiKey` 仍遮蔽。
   否则写通道凭据（宿主 schema 里 `apiKey` 是 secret、取值恒为空）会以明文控件呈现。
7. **`kind: 'group'` 不渲染**：按任务括号的冲突裁定实现（返回 `null`），由卡侧用标题节点
   承接；design:386 与 design:401 自相矛盾这一点已在评审报告记过，建议后续规则面一并收口。
8. **`labels` 比 design 的 `{ reset, invalid }` 多六项**：宿主 `SettingsSecretField` 必填
   `configured` / `stateLabel`，遮蔽切换需两键，另加可选 `reasons` 与 `disabledFallback`。
9. **只读遮蔽的切换节点不受行级 `disabled` 限制**：它只改呈现、不写盘，且 `R-2-CL-CFG-16`
   要求切换节点常驻；与复位按钮（写草稿）的口径不同。
10. **需求 12.2（键值集合概览只列键名）仍归 4.4**：本层八形态里没有「键值集合」形态（8.1
    上限八种），不硬造第九种；该条属 cost-panel 字段规格与 4.4 的核对面。
11. **`SettingsSecretSpec`（只写凭据通道 + 「已配置」来源）不在本任务实现**：宿主凭据是只写的，
    而本组件的「已配置」取自命名空间取值，cost-panel 的 `apiKey` 会恒显「未配置」，且 `onEdit`
    会把键入值当命名空间草稿落盘。props 面是否要 `configured` / 写通道入参，需在 2.2 开工前
    裁定，保留为 CONCERNS。

## 8. 第二轮整改（review-1.4 §4 的必修项）

第二轮复核判 REJECTED，只剩 1 处必修与 3 个顺带小口。改动全部落在 1.4 的边界内（字段行、单测、
`index.ts`、`README.md`、字段规格的类型注释）。

### 8.1 必修：引用名豁免把「收窄」写成了「自造命中」

- 原实现里「字段名以 `env/ref/path/name` 收尾」这一支**先短路**，从不判 ①②：`displayName='John Doe'`
  直接返回 `true`，普通展示名被换成密码控件 +「显示」按钮。
- 改为固定顺序（`settings-field-row.tsx` 的 `isCredentialShaped`）：
  1. ③ 取值先判，命中即真；
  2. ①② 都不命中即假——豁免只收窄字段名触发，不自造命中；
  3. ①② 命中且字段名收尾于 `env/ref/path/name` 时再并看取值：标识符 / 不含空白与 `.`、`-` 的
     路径 → 假，否则 → 真；
  4. 其余 → 真。
- 连带把 ③ 的 `Bearer ` 从 `includes` 改回**首段** `startsWith`（条款写「首段」），`-----BEGIN `
  保持 `includes`（条款写「含」）；取值标记常量拆成 `VALUE_PREFIX_MARKERS` / `VALUE_INLINE_MARKERS`。

### 8.2 用例（先红后绿）

- 表驱动 19 行 → **24 行**，新增 5 行：`displayName`/`John Doe`、`name`/`工作账号`、
  `extraPath`/`/srv/a b`（三条判假）、`secretName`/`''`（判假）、`endpoint`/`see Bearer x in docs`
  （判假，用来区分 ③ 的「首段」与「含」）。
  - `secretName + ''` 的依据：引用名收尾字段须**并看取值**，空取值不产生取值信号 ⇒ ①② 不单独
    构成遮蔽；这与 `apiKey + ''`（无豁免、① 独立成立）判真不矛盾。
- 组件级 1 条：`displayName` + `John Doe` 必须渲染宿主文本字段（`[data-host-value-field]` 的
  `data-text` 等于原值），`[data-host-secret-field]` 与 `[data-settings-secret-toggle]` 均为 `null`。
- 4.1 计数 1 条：原生形态（`select`）进不可用态时，自绘标签与控件自身都不带 `data-settings-reset`，
  只贡献同级一枚**禁用**复位；`select` 并入「字段标签数 = 复位按钮数」那组（4 = 4）。
  口径说明：design 的不可用态是「有复位（禁用）」，所以断言落在「原生控件不额外占复位标记」，
  而不是「不可用态不产生复位」；只读展示项两边都不计仍由同组与首条用例守着。

### 8.3 三个顺带小口

1. `isCredentialShaped` 的公开导出**撤回**（`src/client/index.ts` 与 README 第三行）：`grep` 全仓
   确认无消费者（只被单测从模块路径 import）；撤回后 `check:repo` 仍 RC=0。
2. `spec.secret === true` 仅对单行文本生效，写进类型注释（`config-field-specs.ts` 的 `secret`）与
   字段行实现注释（`secret` 判定的上一行）。
3. 原生形态的计数断言见 8.2 末条。

### 8.4 读数（本轮）

| 命令 | 结果 |
| --- | --- |
| RED：`pnpm -C packages/dsh-plugin-shared test` | **5 failed / 259 passed (264)**，`RED_RC=1` |
| GREEN：同命令 | **21 files / 264 tests 全绿**（本文件 50 条），`TEST_RC=0` |
| `pnpm -C packages/dsh-plugin-shared typecheck` | `RC=0` |
| `pnpm lint` | `RC=0` |
| `pnpm fmt` / `pnpm fmt:check` | `RC=0`（695 文件） |
| `pnpm check:repo` | `RC=0`（23 段 / 9 包） |
| `pnpm check:all` | **9/9 通过**，`CHECK_ALL_RC=0` |

RED 的 5 条失败点：表驱动 `displayName + John Doe`、`name + 工作账号`、`extraPath + /srv/a b`、
`endpoint + see Bearer x in docs`，以及组件级「引用名收尾但无凭据词元：含空格的展示名仍走宿主
文本字段」。

### 8.5 未做（按控制器口径登记，不在本任务内）

- 重复渲染的 DOM id：`id` 仍取 `spec.field`，同一字段重复渲染会撞 id——接口形状问题，控制器登记到 4.5。
- `select` / `textarea` / `Switch` 的宿主样式来源与 `module.css` 份数校验：规则面，控制器登记，未动。
