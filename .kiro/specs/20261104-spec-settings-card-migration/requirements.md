# 需求文档

## 引言

本 spec 承接重构手册第五、六、七节，把全仓 9 张设置卡的契约收口到已定型的实时写入形态。壳侧（`dsh-plugin-shared`）与样板卡（`dsh-ui-plus`）已落地，本 spec 只做**剩余 8 张消费卡的迁移**：把 render prop 从旧的草稿契约改到 `{ value, commit, statusOf, disabled }`，删掉各卡自己复写的快照订阅与三份兜底常量，把文案收缩成「通用层 shared 自持 + 自定义层各包独有」两层，删掉默认值的第二、第三个名字，并补齐行内写入反馈的接线与用例。

迁移前 6 包设置卡处于已知损坏状态：每张卡都对壳解构 `draft` / `setDraft` / `current`、传 `buildOps` 与 `titleKey` / `descriptionKey`，并在卡内自持 `useSyncExternalStore` 与 `UNAVAILABLE_SNAPSHOT` / `makeFallbackScope` 兜底。逐包 tsc 错误数：`dsh-cost-panel` 4、`dsh-figma-mcp` 3、`dsh-git-worktree` 3、`dsh-open-in-editor` 6、`dsh-session-notification` 5。由此 `pnpm check:all` 的 `typecheck` / `test` / `build` 三项长期为红，全仓门禁基线失效；本 spec 的收口判据就是这九项回到全绿。

## 边界上下文（可选）

- **范围内**：6 个包的设置卡与其文案/注册点——`dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-in-editor`、`dsh-session-notification`；每张卡所在的 `src/client/components/settings/` 目录、各包 `src/client/i18n/index.ts` 与其 `src/client/index.ts` 注册点、各包 `tests/client/components/settings/` 下的设置卡单测。
- **范围外**：`dsh-plugin-shared` 的壳 `src/client/components/settings/settings-card-shell.tsx`、通用文案层 `src/client/i18n/shell-text.ts`、`SettingRow` 与 `classes.ts`——这些是本 spec 的**既有基线，已完成、不重做、不改其契约**；`dsh-ui-plus` 作为样板卡已完成迁移，只作参照，不在此 spec 的改动面内；壳的 `revision` 围栏已删除、`mutate(ops, expectedRevision)` 仍留在 `SettingsScopeFace` 上但不被壳调用，本 spec 不改这套并发语义；不抽通用卡体（`open-in-editor` / `session-notification` 是编辑器形态，不是表单）。
- **不做的事**：不新增壳能力（不往 render prop 塞 `revision` / `status` / `writable` 一类元信息）；不改宿主平台包版本；不做写入失败自动重试（失败只标行内「更新失败」，靠用户下一次拨动重试）；不为多字段卡补批量写（实时模式下每控件独立发写，`commitMany` 不在本 spec）；不搬运 `src/` 路径（六面布局已由 `20261101-spec-src-faces` 落定）；不改条款判据、不改 `docs/standards/`。
- **相邻期望**：`pnpm check:all` 的九项（`build` / `typecheck` / `test` / `lint` / `fmt:check` / `check:repo` / `check:standards` / `check:git` / `check:gate`）在本 spec 收口时必须全绿，其中 `check:repo` 的既定登记例外不变；`dsh-plugin-shared` 的 `shell-css-consistency.spec.ts` 要求壳 CSS 顶层类名集与 `classes.ts` 导出键集双向一致，故本 spec 不得新增或删改壳的 CSS 类。

## 需求

### 需求 1：8 张设置卡按实时写入契约接线

**目标：** 作为插件维护者，我希望 8 张设置卡都只按 `{ value, commit, statusOf, disabled }` 消费壳，以便全仓只有一种设置卡接线方式，而不是「八张卡四种写法」。

#### 验收标准
1. 当 `packages/dsh-cost-panel/src/client/components/settings/cost-panel-settings-card.tsx` 渲染时，系统应当从 `SettingsCardShell` 的 children 只解构 `value` / `commit` / `statusOf` / `disabled`，不再解构 `draft` / `setDraft` / `current`，也不再向壳传 `buildOps`（当前 `:232` / `:233` / `:246`）。
2. 当 `packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.tsx` 渲染时，系统应当按同一 render prop 面接线，并删除该文件 `:263` / `:275` 传入的 `buildOps`。
3. 当 `packages/dsh-git-worktree/src/client/components/settings/worktree-settings-card.tsx` 渲染时，系统应当按同一 render prop 面接线，并删除该文件 `:102` / `:103` / `:125` 的 `buildOps` 函数与 prop。
4. 当 `packages/dsh-open-in-editor/src/client/components/settings/open-in-editor-settings-card.tsx` 渲染时，系统应当按同一 render prop 面接线，并删除该文件 `:15` / `:28` / `:69` / `:459` 的 `buildOps` 相关声明。
5. 当 `packages/dsh-session-notification/src/client/components/settings/notifications-section.tsx` 渲染时，系统应当按同一 render prop 面接线，并删除该文件 `:14` / `:169` / `:289` 的 `buildOps` 相关声明。
9. 当上述任一卡内的控件被拨动时，系统应当按字段的路径深度选择写入口：单段标量字段调用 `commit('<field>', next)`；非单段路径字段调用 `commitPath(['<segment>', ...], next)`；同一次交互需要写多处时调用 `commitOps(ops)`。控件的选中/取值取自壳传入的 `value`，可编辑性取自壳传入的 `disabled`。
9a. 卡内不得调用 `scope` 的写方法（`set` / `unset` / `mutate` / `write`），也不得自造写通道或包装 scope 以绕过壳的记账；`SettingsPathOp` 只作为 `commitOps` 的入参类型出现，不得在卡内直接发往宿主。壳只做写回、不提供读能力的情形（需求 7 第 1、5、6 条的只读直读）不受本条约束。
10. 当上述任一卡渲染某一行设置时，系统应当把 `statusOf('<field>')` 作为该 `SettingRow` 的 `status` 传入，把 `statusTextOf(t, status)` 作为 `statusText` 传入。

### 需求 2：卡内快照订阅与兜底常量清零

**目标：** 作为壳的维护者，我希望「快照订阅 + 当前值推导」只有壳这一处，以便消费卡不再重复订阅、也不再各自发明兜底快照。

#### 验收标准
1. 如果 6 个包的 `src/client/components/settings/` 下仍出现 `useSyncExternalStore`，那么除 `dsh-figma-mcp` 为读 `status` 保留的一处、且已在注释写明理由者外，系统应当判定该包未迁移。判据命令须排除基线包本身：`rg -n "useSyncExternalStore" packages/*/src/client/components/settings/ --glob "!packages/dsh-plugin-shared/**"` 应仅剩豁免的那一处——壳 `settings-card-shell.tsx` 自身持有 2 处订阅，属已完成基线，不在本 spec 的判定面内。
2. 在迁移完成的情况下，系统应当使 `rg -n "UNAVAILABLE_SNAPSHOT|makeFallbackScope" packages/*/src/client/components/settings/` 零命中；当前命中点为 `dsh-figma-mcp` 的 `:76` / `:259`、`dsh-git-worktree` 的 `:73` / `:100`，均须消失。
3. 在设置卡渲染期间，系统应当只经壳的 `value` 取得当前已保存值；卡体内不得再以 `scope.getSnapshot()` 作为渲染值来源（`dsh-open-in-editor` 的 `:419` / `:478` 两处按需求 7 第 4 条处置）。
4. 当壳尚未就绪、快照无值时，系统应当由壳回落 `initialDraft` 提供 `value`；卡内不得自造 `loading` / `unavailable` 兜底快照对象。
5. 当卡体需要「已保存值变化 → 命令式副作用」时，系统应当把 `useEffect` 写在卡体组件内、依赖取 `value` 派生出的标量；不得为 `value` 另起一层包裹组件或纯透传的 Body 容器。

### 需求 3：文案两层化，通用层由 shared 自持

**目标：** 作为插件作者，我希望壳 chrome 文案只由 `dsh-plugin-shared` 维护、各包只写本包独有键，以便同一个壳在 9 个插件里不再渲染出两种标点与两套同义异名。

#### 验收标准
1. 当 6 个包的 `src/client/i18n/index.ts` 提供字典时，系统应当不再包含壳 chrome 键（`settings.updated`、`settings.updateFailed`、`settings.loading` 以及保存/放弃类历史键），这些键由 `packages/dsh-plugin-shared/src/client/i18n/shell-text.ts` 的 `SHELL_KEY` 与 `SHELL_TEXT` 自持。
2. 各包设置卡不得声明 `TITLE_KEY` / `DESCRIPTION_KEY` / `CARD_META.title` 一类标题常量，也不得向 `SettingsCardShell` 传 `titleKey` / `descriptionKey`；当前须删的调用点为 `dsh-cost-panel` `:240` / `:241`、`dsh-figma-mcp` `:269` / `:270`、`dsh-git-worktree` `:119` / `:120`、`dsh-open-in-editor` `:453` / `:454`、`dsh-session-notification` `:283` / `:284`。
3. 各包注册点应当把 `ctx.locale.register(NS, { zh, en })` 换成 `registerPluginLocale(locale, NS, { zh, en })`；当前须改的落点含 `dsh-cost-panel/src/client/index.ts:97`、`dsh-figma-mcp/src/client/index.ts` 的 `:10` / `:41` / `:61`、`dsh-git-worktree/src/client/index.ts:195`、`dsh-open-in-editor/src/client/index.ts:161`、`dsh-session-notification/src/client/index.ts:244`。
4. 当包内定义键集时，系统应当采用 `export const KEY = { ... } as const` 常量对象形态（与 shared 的 `SHELL_KEY` 同形），`zh` / `en` 用 `[KEY.x]` 计算属性键、组件内写 `t(KEY.x)`；不得保留 `XXX_KEYS = [...] as const` 数组形态，也不得在数组、`zh`、`en` 三处重复写键名。
5. 如果包内仍使用旧键名 `settings.cardTitle` / `settings.cardDescription`（`dsh-git-worktree/src/client/i18n/index.ts` 的 `:22` / `:23`），那么系统应当把它们改名为 `settings.title` / `settings.description`。
6. 当壳渲染卡头时，系统应当以 `SHELL_KEY.title` / `SHELL_KEY.description` 取键；通用层只提供兜底占位，各包须以同名键覆盖为本包真实文案（`registerPluginLocale` 内以 `{ ...SHELL_TEXT.zh, ...text.zh }` 垫底、本包覆盖）。
7. 在字典类型层面，系统应当保证 `zh` / `en` 完整覆盖本包 `KEY` 的全部取值（`satisfies Record<XxxKey, string>` 形态），键名拼错、缺键或多键仍在 `tsc` 阶段报错，不得退化成 `string`。

### 需求 4：默认值纪律——一份默认值只有一个名字

**目标：** 作为维护者，我希望设置卡的默认值与读值只指向一个权威常量，以便「同一份默认值有三个名字、缺一个 lockstep 测试就漂移」的局面不再出现。

#### 验收标准
1. 在 6 个包的 `src/` 内，系统应当使 `rg -n "INITIAL_DRAFT"` 零命中（当前 `dsh-figma-mcp` 的 `:73` / `:262` / `:274`），不得保留 `INITIAL_DRAFT = CONFIG_DEFAULTS` 这类别名常量。
2. 卡内的读值兜底应当整体删除：`rg -n "read[A-Z]\w*\(draft\)"` 零命中，控件取值直接读壳传入的 `value.<field>`，不得再出现 `?? <字面量>` 形式的二次兜底。
3. 各卡的 `initialDraft` prop 应当直连本包唯一的默认值落点——`dsh-figma-mcp` 的 `src/shared/config.ts` 中的 `CONFIG_DEFAULTS`；其余包引用各自 `src/shared/config.ts` 现有的默认值来源；不得为迁移新造别名常量或就地写默认值字面量。
4. 包内类型别名（`type XxxSettings = ConfigValues` 一类）应当删除，直接用 `ConfigValues`；同一份配置类型在包内只保留一个名字。
5. 当设置卡、行为入口与 schema 三处引用同一默认值时，系统应当只指向同一常量，不得出现字面量复写的第三份真源。

### 需求 5：行内写入反馈的两态语义与生命周期

**目标：** 作为使用者，我希望拨动开关后当场看到「已更新」或「更新失败」，以便实时写入不需要保存按钮也能知道写没写成。

#### 验收标准
1. 当某字段写回成功时，系统应当在该行 `SettingRow` 上显示 `t(SHELL_KEY.updated)`（「已更新」），以 `role="status"` 呈现，并在 2 秒后自动消失。
2. 如果宿主拒绝该次写入（返回 `false`、抛错或缺失 `set()`），那么系统应当在该行显示 `t(SHELL_KEY.updateFailed)`（「更新失败」），以 `role="alert"` 呈现，并保留至该行下次改动。
3. 在 `saving` / `idle` 状态持续期间，系统应当不渲染任何行内提示（`statusTextOf(t, status)` 返回 `undefined`）。
4. 每个可写字段都应当接线 `status={statusOf('<field>')}` 与 `statusText={statusTextOf(t, status)}`，不得出现「已 `commit` 但未接状态」的行。
5. 当用户把控件拨到与 `value.<field>` 相同的档位时，系统应当不发出写入（由壳比较 `snapshot.value[field]` 短路），该行不出现「已更新」。
6. 在一次写入进行期间，系统应当通过壳传入的 `disabled` 阻断同卡后续点击；卡内不得自写防抖、串行队列或代际号。
7. 当写入失败后用户再次拨动同一控件时，系统应当重新发起一次写入；本 spec 不引入自动重试或补偿写回。

### 需求 6：设置卡单测随迁移补齐

**目标：** 作为评审者，我希望每个迁移包都有一条能抓住新契约的用例，以便契约回退时门禁能立刻报红。

#### 验收标准
1. 6 包的设置卡单测应当各补至少一条迁移后用例，落点为 `dsh-cost-panel/tests/client/components/settings/settings.spec.tsx`、`dsh-figma-mcp/tests/client/components/settings/figma-mcp-settings-card.spec.tsx`、`dsh-git-worktree/tests/client/components/settings/settings-register.spec.tsx`、`dsh-open-in-editor/tests/client/components/settings/settings-card.spec.tsx`、`dsh-session-notification/tests/client/components/settings/settings.spec.tsx`。
2. 每包补的用例应当覆盖「同值不发写」与「行内 `saved` / `error` 两态」中至少一项，并以 `pnpm -C packages/<pkg> test` 通过体现。
3. 当测试为壳构造 scope 时，系统应当改用带 `set` 的 mock 形态（`dsh-ui-plus` 的 `makeScope` 为模板），以便断言 `commit` 的调用参数；不得继续断言已不存在的 `buildOps` / `save` / `draft`。
4. 在文案相关用例中，系统应当断言本包字典不再持有壳 chrome 键、通用层提供行内提示；引用键集时用 `Object.values(KEY)`，不得断言已删除的数组常量。
5. `dsh-plugin-shared/tests/client/components/settings/settings-card-shell.spec.tsx` 的既有 17 条用例应当保持通过且不被改写，其中「`value` 不随点击变化」与「快照无值时回落 `initialDraft`」两条语义钉点不得删除。

### 需求 7：逐包特殊形态的保留与删除判据

**目标：** 作为迁移执行者，我希望每个「本包特殊」点都有明确的保留/删除判据，以便统一化成机械照抄时不误删各卡的业务判断。

#### 验收标准
1. 在 `dsh-figma-mcp` 的「测试连接」状态行渲染期间，`packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.tsx` 应当保留对 `scope` 的直读以判定 `status !== 'ready'`，且该直读不得演变成对当前值的第二次订阅。
2. 在 `dsh-git-worktree` 中，`packages/dsh-git-worktree/src/client/components/settings/worktree-settings-card.tsx` 的 `makeFallbackScope()` 整个函数应当删除，`worktree-settings-card.tsx` 内不再出现伪造快照 `{ status: 'ready', value: draft }` 的构造；卡内取值改为直接读壳传入的 `value`。`src/client/components/settings/switches.ts` 的 `readWorktreeSwitches(scope)` 应当**保持签名与 fail-open 三态口径不变**（scope 缺席 / 非 ready → 全开），因为它在 `src/client/index.ts` 另有 4 处行为侧调用者依赖该三态；取值判据抽为接受 `value` 的纯函数并由 `readWorktreeSwitches` 复用，卡内走纯函数，行为侧走原函数，两者共用同一套 `!== false` 判据。
4. 在 `dsh-open-in-editor` 中，`open-in-editor-settings-card.tsx` 的 `:406` 订阅应当删除，`:419` 与 `:478` 两处裸读 `scope.getSnapshot()` 应当改为消费壳传入的 `value`（或经壳裁决的等价面），使该卡的渲染值来源唯一。
5. 在 `dsh-cost-panel` 中，`packages/dsh-cost-panel/src/client/components/settings/settings-model.ts` 的 `toShellScope` 应当整体删除——它的 `getSnapshot` / `subscribe` 透传与快照订阅（`cost-panel-settings-card.tsx:212` 的 `useSyncExternalStore`）一并消失，卡内取值改读壳传入的 `value`；不得为此再造一层包装 scope。写回一律经壳的 `commitPath` / `commitOps`，`settings-model.ts` 的 `buildOps` 改为只产出 op 列表供 `commitOps` 消费，不得再经 `applySettingsPathOps` 发往宿主。原 `onSaved` 的「写回成功 → 清 `apiKey` 暂存与阈值文本中间态」不再经壳回调触发（壳不提供写成功事件，`statusOf` 的 `saved` 会在 2 秒后回 `idle`、且同一行连续失败会吞掉中间态，不可作为事件源）：`apiKey` 在实时写入下改为**逐字符原文直写**，不再有跨渲染的暂存草稿，故该清理对象随之消失；阈值文本的中间态若仍需保留，应当在输入框失焦时提交，不得依赖写回回调。

### 需求 8：门禁基线与迁移收口

**目标：** 作为仓库维护者，我希望本次迁移把 `pnpm check:all` 从长期三红恢复到九项全绿，以便门禁重新成为全仓可依赖的基线。

#### 验收标准
1. 当本 spec 的改动全部落定后，`pnpm check:all` 应当九项全绿且退出码为 0（`build`、`typecheck`、`test`、`lint`、`fmt:check`、`check:repo`、`check:standards`、`check:git`、`check:gate`）。
2. `pnpm -r --no-bail typecheck` 应当零报错，确认没有其他包因壳契约或文案层改动被波及。
3. 逐包 `pnpm -C packages/<pkg> typecheck` 与 `pnpm -C packages/<pkg> test` 应当通过，覆盖全部 6 个迁移包：`dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-in-editor`、`dsh-session-notification`。
4. 在迁移完成后，6 包设置卡应当不再产生 `Property 'draft' / 'setDraft' does not exist`、`Property 'buildOps' does not exist` 一类 `tsc` 报错；`dsh-cost-panel` 应当不再出现 `applySettingsPathOps` 无导出成员的错误。
5. 由于本 spec 不新增或删改壳 CSS 类，`dsh-plugin-shared` 的 `shell-css-consistency.spec.ts` 应当保持通过，该包既有 132 条用例应当全绿。
6. 在 6 包迁移完成的情况下，`packages/*/src/client/components/settings/` 内 `rg -n "INITIAL_DRAFT|UNAVAILABLE_SNAPSHOT|makeFallbackScope|buildOps"` 应当零命中，作为迁移收口的可机检判据。
