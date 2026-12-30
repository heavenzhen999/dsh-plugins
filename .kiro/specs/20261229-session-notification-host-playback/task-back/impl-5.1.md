# 任务 5.1 实现回执：添加五项配置字段

## Task Brief（据 requirements 7.1–7.4、7.6 与 design 的 ConfigModel / SettingsCard / SystemNotifier「权限请求时机」）

- 配置卡九行按「音量 → 完成 / 提问 / 授权 → 等待后台任务 → 等待子 Agent → 未处理重复提醒 → 系统提醒 → 静音时段」渲染；每行一枚「恢复默认」，与默认值比较（默认态禁用、偏离可点、点复位只改草稿）。
- 重复间隔五选项（关闭 / 每 5 / 每 10 / 每 15 / 每 30 分钟），默认「每 10 分钟」；保存落地为**数值**。
- 原有音量滑块、三行事件、试听 / 上传 / 已上传 / 清除及其错误行不回归。
- 新增文案全部走字典，键在 zh 与 en 双侧齐备并被测试断言。
- 权限请求时机：只在用户把「系统提醒」保存为**开启**、浏览器支持 `Notification` 且权限为 `default` 时调用 `Notification.requestPermission()`；打开设置页（默认开启）不申请；拒绝 / 不支持静默且不影响保存。

## 实现

`packages/dsh-session-notification/src/client/components/settings/settings-card.tsx`

- `CONFIG_FIELDS` 由 4 项扩到 9 项，顺序即渲染顺序；新增字段规格全部由 `shared/fields.ts` 的 `CONFIG_FIELD_TABLE` 投影（标签键、默认值、下拉选项都取共享表，卡内不写第二份字面量）。
- 重复间隔采用「登记 / 呈现」两套规格：
  - 登记 = `kind: 'number'`（min 0 / max 30，默认 10），写回时解析成数字；
  - 呈现 = `kind: 'select'`（五选项，选中值为分钟数文本）。
  - 理由：共享 `SettingsFieldRow` 的 `select` 解析把选中值当字符串写回，而 host schema 的 `repeatIntervalMinutes` 是 `0/5/10/15/30` 的数值 union，字符串会污染配置值面；本仓 `dsh-cost-panel` 的刷新频率字段已用同一手法（按存储形状登记 + 呈现换下拉）。
- 静音时段按本任务只渲染一个多行草稿行（`kind: 'multiline'`，保存原文）。格式校验、行级添加 / 删除与非法行拦截属 5.2，**未在代码里留 TODO / 占位分支**；5.2 把该行替换成行级编辑器即可。
- 空草稿回退只给**默认文本非空**的控件（布尔 / 下拉）：它们没有空态，空草稿按已保存值（含默认值回落）显示，默认态才不会落成第一个选项；默认文本为空的多行文本里空草稿就是空态本身，不回退——否则「恢复默认」后会把旧值换回控件（round 1 整改，见下）。
- 权限请求：`requestNotificationPermission()`（`typeof Notification === 'undefined'` 与 `permission !== 'default'` 直接返回，`requestPermission()` 的拒绝被吞）+ 只跟踪**已保存值** `false → true` 跳变的 effect（页面打开本身不弹权限）。

`packages/dsh-session-notification/src/client/i18n/index.ts`：新增 10 个键（五项字段标签 + 五个间隔选项），zh / en 双侧齐备。

`packages/dsh-session-notification/tests/client/components/settings/settings.spec.tsx`

- 既有断言随九字段更新：字段行 / 复位按钮 4 → 9；注册规格表断言扩到九项（含 `defaultValue`）；事件行开关计数改为「组内各一枚」（页面另有三个顶层开关）；只读用例补三项新字段禁用。
- 新增三组用例：字段顺序与默认值、试听 / 上传未回归、五个新增字段的复位与保存（数值间隔落地）；权限申请时机（默认不申请 / 保存开启且 default 申请一次 / granted 与 denied 不申请 / 不支持静默 / 拒绝不阻断保存 / 关闭保存不申请）；新增文案键的 zh / en 契约。

## RED（实现前，TDD 证据）

命令：`pnpm -C packages/dsh-session-notification test`，结果 `Tests 14 failed | 389 passed (403)`，失败原因均为「字段未渲染 / 字典缺键」：

- `每个配置项都成为字段行…（9 = 9）` → `AssertionError: expected […] to have a length of 9 but got 4`
- `九个字段按…排列`、`默认值：…`、`原有试听 / 上传未回归…`、`每个新增字段默认态复位禁用…`、`保存把五项字段…` 全部失败（找不到「等待后台任务」「未处理重复提醒」「静音时段」等控件）
- `保存把系统提醒从未开启改为开启…`、`权限已授予或已拒绝…`、`浏览器不支持 Notification…`、`权限申请被拒绝…`、`把系统提醒关闭并保存…` 全部失败（控件与申请入口都不存在）
- `十个新增键在 zh / en 都有取值…` → 新键在字典与 `KEY` 里都不存在

round 1 整改的 RED 另存为 `task-back/impl-5.1-red.log`：新增两例先失败（保存非默认静音时段点「恢复默认」后控件仍是旧值，`expected '23:00-08:00' to be ''`；手动清空同样被旧值覆盖），`Tests 2 failed | 403 passed (405)`。首轮 RED 的全量日志已被首次 GREEN 运行覆盖，上面 14 条失败是本报告保留的抄录。

## GREEN（最终验证，全部 RC=0）

- `pnpm -C packages/dsh-session-notification test` → `Test Files 23 passed (23)` / `Tests 405 passed (405)`；日志 `task-back/impl-5.1.log`
- `pnpm -C packages/dsh-session-notification typecheck` → `tsc --noEmit` 通过
- `node scripts/check/r-client/index.mjs` → `check:client通过（扫描 8 项）`
- `npx oxfmt --check <三个改动文件>` → 格式通过

## 与 design 的对应关系

- ConfigModel（`shared/config.ts` / `fields.ts` / `types/config.ts`）：依赖任务 1.2 已就位，本任务只消费共享表，未改共享面、未引入 schemastery。
- SettingsCard 节：九行 + 每行「恢复默认」+ 文案全走 `t(KEY.*)` / 共享表 labelKey + 试听 / 上传原样保留；`ConfigCardProps.state/auth` 复用未变。
- SystemNotifier 节「权限请求时机」：页面侧入口落在设置卡（本任务覆盖需求 5.4 / 5.5 的页面侧），通知桥仍只读权限状态，未改 4.2 的桥。
- File Structure Plan 的 `quiet-hours-editor.tsx` 属 5.2，本任务未创建。

## 整改（round 1 评审）

阻断项：`rowOf` 的空草稿回退 `draft.text === '' ? String(savedValue) : draft.text` 对静音时段也生效——已保存非默认值时点「恢复默认」，宿主模型把草稿置空，卡却用旧保存值回填，控件显示与复位判据都停在旧值，复位看起来无效。

修法：
- `FieldRowSpec` 收窄为「带 `defaultValue` 的字段规格」（`Extract<ConfigFieldSpec, { defaultValue: unknown }>`），让默认值可参与判据。
- 回退条件改为 `draft.text === '' && spec.defaultValue !== ''`：只对布尔 / 下拉这类默认文本非空的控件回退（它们没有空态）；默认文本为空的 `multiline`（静音时段）空草稿就是空态本身，直接用 `draft.text`，同时保留默认值页的空白草稿行为。

新增用例（先失败后通过）：
- 已保存非默认静音时段点「恢复默认」→ 控件清空、复位转禁用、保存写 `unset` 且快照回落空。
- 手动清空静音时段 → 控件保持空，保存写 clear（`unset`），不把旧值写回。

## 范围与遗留

- 只改 SettingsCard、client i18n 字典与相关测试；未改 host / client index、未改 tasks.md、未提交。
- 静音时段当前是普通多行文本框（保存原文、不做行级校验）：行级编辑器、`HH:MM` 校验、非法行拒绝保存由 5.2 承接；5.1 要求的九字段顺序 / 默认值 / 复位已可观察。
- 权限申请跟随「已保存值」跳变而非「本地点击」：宿主别处把该值由 false 改 true 也会申请一次（无害，且避免卡内另持一份判定真值）。
- 未跑 `pnpm check:all`（全量门禁由控制器在集成阶段执行）；本任务三项指定验证 + 格式检查均绿。
