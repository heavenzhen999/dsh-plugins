# 4.3 注入验证记录

> 判定方式：在真实仓库写入最小改动（或新建探针文件）→ 跑门禁 → 抄消息段（不含工具行首前缀与位置列）→ 恢复 → 复跑零命中。
> 恢复一律 `git checkout -- <路径>`；新建文件用 `rm` / `rm -rf`，未用 stash / `reset --hard`。
> 全部命令的原始输出见 `impl-4.3.log`（不入库）。第 4 轮的探针一律落在 `scripts/__probe__/`（用后 `rm -rf`），不留在工作树。

## 1 逐条注入表

| # | 轮次 | 条款 | 注入对象（真实路径） | 注入形态 | 观察到的消息段（逐字） | RC | 恢复后复跑 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 3 | `R-1-CM-NAME-1′`（文件名面） | `packages/dsh-ui-plus/tests/BadName.tsx`（新建） | PascalCase 文件名 | `dsh(file-name-case): 文件名「BadName」不是 kebab-case 形态（R-1-CM-NAME-1）` | 1 | RC=0 |
| 2 | 3 | `R-1-CM-NAME-1′`（允许集面） | `.oxlintrc.json` 的 `ignorePatterns`（追加后 `cp` 恢复） | 加一项 `**/tmp/**` | `R-1-CM-NAME-1: ignorePatterns 的静音项「**/tmp/**」越界：条款允许集是 **/lib/**、docs/**、**/node_modules/**、**/coverage/**、**/*.d.ts 五项；越界项须移出 ignorePatterns` | 1（1 处） | 恢复后 RC=0、零条目 |
| 3 | 3 | `R-1-CM-NAME-2′`（kebab 分支） | `packages/dsh-ui-plus/src/client/DoingThing/sample.ts`（新建） | PascalCase 目录名 | `dsh(dir-name-case): 目录名「DoingThing」不是 kebab-case 形态（R-1-CM-NAME-2）` | 1 | RC=0 |
| 4 | 3 | `R-1-CM-NAME-2′`（序号分支） | `packages/dsh-ui-plus/src/client/part1/sample.ts`（新建） | 段末数字 | `dsh(dir-name-case): 目录名「part1」以数字结尾（序号命名），改用语义名（R-1-CM-NAME-2）` | 1 | RC=0 |
| 5 | 3 | `R-1-CM-NAME-2′`（收窄后反证） | `packages/dsh-ui-plus/src/client/handle-thing/sample.ts`（新建） | 动词短语目录名（`′` 修订后已非违规） | 无条目 | 0 | RC=0 |
| 6 | 3 | `R-1-CM-NAME-3` | `packages/dsh-ui-plus/src/client/probe/deep/thing/leaf.ts`（新建） | 8 段路径（上限 6） | `dsh(max-path-depth): 路径「packages/dsh-ui-plus/src/client/probe/deep/thing/leaf.ts」自仓库根起 8 段，超过上限 6（R-1-CM-NAME-3）` | 1 | RC=0 |
| 7 | 3 | `R-1-CM-NAME-3`（scripts 面） | `scripts/probe/deep/thing/more/extra/leaf.mjs`（新建） | 7 段路径 | `dsh(max-path-depth): 路径「scripts/probe/deep/thing/more/extra/leaf.mjs」自仓库根起 7 段，超过上限 6（R-1-CM-NAME-3）` | 1 | RC=0 |
| 8 | 3 | `R-1-CM-NAME-4` | `packages/dsh-ui-plus/src/client/er/er.ts`（新建） | 相邻重复段 | `dsh(no-repeated-path-segment): 路径「packages/dsh-ui-plus/src/client/er/er.ts」出现相邻重复段「er」（R-1-CM-NAME-4）` | 1 | RC=0 |
| 9 | 3 | `R-1-CM-NAME-5`（barrel 层） | `packages/dsh-ui-plus/src/shared/index.ts`（新建） | 共用目录下建 barrel | `R-1-CM-NAME-5: barrel 落在共用目录 shared 之下：shared/index.ts` | 1 | RC=0 |
| 10 | 3 | `R-1-CM-NAME-5`（门面白名单成对 A） | `packages/dsh-ui-plus/src/index.ts`（追加后 `git checkout --`） | `export const inject = {}` | 无条目（`check:repo通过`） | 0 | 恢复后 RC=0 |
| 11 | 3 | `R-1-CM-NAME-5`（门面白名单成对 B） | 同上 | `export const { probeExtra } = { probeExtra: 1 }` | `R-1-CM-NAME-5: 包入口出现解构式导出，导出名无法静态核对（判定无法执行）：改为逐个具名导出 export const <名> = …` | 1 | RC=0 |
| 12 | 3 | `R-1-CM-NAME-6` | `packages/dsh-ui-plus/src/probe.ts`（新建） | `src/` 根下非白名单文件 | `R-1-CM-NAME-6: src 根只允许 index.ts / version.ts，出现 probe.ts` | 1 | RC=0 |
| 13 | 3 | `R-1-CM-NAME-7′`（类型面 · interface） | `packages/dsh-ui-plus/src/shared/probe-ident.ts`（新建，用后 `rm`） | `export interface bad_type` | `dsh(identifier-case): 类型声明名「bad_type」不是 PascalCase，改用 PascalCase（R-1-CM-NAME-7）` | 1 | 改 `BadType` → RC=0 |
| 14 | 3 | `R-1-CM-NAME-7′`（类型面 · type） | 同上 | `export type bad_alias = string` | `dsh(identifier-case): 类型声明名「bad_alias」不是 PascalCase，改用 PascalCase（R-1-CM-NAME-7）` | 1 | 改 `BadAlias` → RC=0 |
| 15 | 3 | `R-1-CM-NAME-7′`（常量面 · 正例） | 同上 | `export const badName = 'x'` | `dsh(identifier-case): 模块级常量「badName」绑定字面量，改用 SCREAMING_SNAKE（R-1-CM-NAME-7）` | 1 | 改 `BAD_NAME` → RC=0 |
| 16 | 3 | `R-1-CM-NAME-7′`（常量面 · `as const`） | 同上 | `export const badConstAsConst = 1 as const` | 同上形态（`模块级常量「badConstAsConst」绑定字面量…`） | 1 | 删除后 RC=0 |
| 17 | 3 | `R-1-CM-NAME-7′`（常量面 · 契约位） | 同上 | `export const name = 'dsh-ui-plus'` | 无条目（反向断言） | 0 | RC=0 |
| 18 | 3 | `R-1-CM-NAME-7′`（常量面 · 非字面量豁免） | 同上 | 对象 / 数组 / `new` / 箭头函数绑定 | 无条目 | 0 | RC=0 |
| 19 | 3 | `R-1-CM-NAME-7′`（函数面 · 下划线连接词） | 同上 | `export function Bad_Name()` | `dsh(identifier-case): 标识符「Bad_Name」用下划线连接词命名，改用 camelCase（R-1-CM-NAME-7）` | 1 | 删除后 RC=0 |
| 20 | 3 | `R-1-CM-NAME-7′`（函数面 · PascalCase） | 同上 | `export function DoThing()` | `dsh(identifier-case): 标识符「DoThing」不是 camelCase 形态，函数、方法与变量改用 camelCase（R-1-CM-NAME-7）` | 1 | 删除后 RC=0 |
| 21 | 3 | `R-1-CM-NAME-7′`（变量面 · PascalCase） | 同上 | `export let BadVar = 4` | 同 #20 形态（`标识符「BadVar」…`） | 1 | 删除后 RC=0 |
| 22 | 3 | `R-1-CM-NAME-7′`（变量面 · 非契约 PascalCase 对象绑定） | 同上 | `export const NotContract = {}` | 同 #20 形态（`标识符「NotContract」…`） | 1 | 删除后 RC=0 |
| 23 | 3 | `R-1-CM-NAME-7′`（变量面 · 契约位 `Config`） | 同上 | `export const Config = {}` | 无条目（包入口契约位反向断言） | 0 | RC=0 |
| 24 | 3 | `R-1-CM-NAME-7′`（方法面 · PascalCase） | 同上 | `class Widget { DoThing() {} }` | `dsh(identifier-case): 标识符「DoThing」不是 camelCase 形态，函数、方法与变量改用 camelCase（R-1-CM-NAME-7）` | 1 | RC=0 |
| 25 | 3 | `R-1-CM-NAME-7′`（方法面 · 下划线） | 同上 | `class Widget { do_thing() {} }` | `dsh(identifier-case): 标识符「do_thing」用下划线连接词命名，改用 camelCase（R-1-CM-NAME-7）` | 1 | RC=0 |
| 26 | 3 | `R-1-CM-NAME-7′`（方法面 · 正例） | 同上 | `class Widget { doThing() {} }` | 无条目 | 0 | RC=0 |
| 27 | 3 | `R-1-CM-NAME-7′`（函数面 · 正例） | `packages/dsh-ui-plus/tests/probe-name7-positive.spec.ts`（新建，用后 `rm`） | `export function goodName()` / `export const BAD_CONST = 5` | 无条目 | 0 | RC=0 |
| 28 | 3 | `R-1-CM-NAME-7′`（snake_case 面） | `packages/dsh-ui-plus/src/shared/probe-ident.ts` | `export const bad_name = 1` | `dsh(identifier-case): 标识符「bad_name」用下划线连接词命名，改用 camelCase（R-1-CM-NAME-7）` | 1 | 删除后 RC=0 |
| 29 | 3 | `R-1-CM-NAME-7′`（`_` 前缀面） | 同上 | `export const _secret = 1` | `dsh(no-underscore-member): 标识符「_secret」用下划线前缀模拟私有，改用 # 私有字段（R-1-CM-NAME-7）`（同文件另报常量面一条） | 1 | 删除后 RC=0 |
| 30 | 4 | `R-1-CM-NAME-7′`（② 条件拆开：只返回 `null` 但同文件无组件用法） | `scripts/__probe__/neg-any-name.ts`（新建，用后 `rm -rf`） | `export function AnyName(): null { return null }` | `dsh(identifier-case): 标识符「AnyName」不是 camelCase 形态，函数、方法与变量改用 camelCase（R-1-CM-NAME-7）` | 1 | 探针目录删除后 RC=0 |
| 31 | 4 | `R-1-CM-NAME-7′`（变量面含函数值声明） | `scripts/__probe__/neg-do-thing.ts`（新建） | `export const DoThing = (): number => 1` | 同上形态（`标识符「DoThing」…`） | 1 | 同上 |
| 32 | 4 | `R-1-CM-NAME-7′`（函数面 · SCREAMING_SNAKE） | `scripts/__probe__/neg-max-fn.ts`（新建） | `export function MAX(): number { return 1 }` | 同上形态（`标识符「MAX」…`） | 1 | 同上 |
| 33 | 4 | `R-1-CM-NAME-7′`（方法面 · SCREAMING_SNAKE） | `scripts/__probe__/neg-max-method.ts`（新建） | `export class Sample { MAX_VALUE(): number { return 1 } }` | 同上形态（`标识符「MAX_VALUE」…`） | 1 | 同上 |
| 34 | 4 | `R-1-CM-NAME-7′`（常量面仍放行 SCREAMING） | `scripts/__probe__/pos-max-size.ts`（新建） | `export const MAX_SIZE = 1` | 无条目 | 0 | 同上 |
| 35 | 4 | `R-1-CM-NAME-7′`（② 条件成立：null + 同文件被 JSX 使用） | `scripts/__probe__/pos-settings-card.tsx`（新建） | `export const SettingsCard = (): null => null` + `export const Host = (): JSX.Element => <SettingsCard />` | 无条目 | 0 | 同上 |
| 36 | 4 | `R-1-CM-NAME-7′`（② 条件的反证：同上形态但无同文件使用） | `scripts/__probe__/neg-settings-unused.tsx`（新建） | `export const SettingsCard = (): null => null`（无 JSX / `createElement` / 槽位引用） | 同上形态（`标识符「SettingsCard」…`） | 1 | 同上 |
| 37 | 4 | `R-1-CM-NAME-7′`（② 槽位注册实参） | `packages/dsh-git-worktree/src/client/index.ts`（未改，实仓） | `ctx.slots.register({…}, ForkEntrySessionProbe)` | 无条目 | 0 | — |
| 38 | 4 | `R-1-CM-NAME-7′`（② `createElement` 首参） | `packages/dsh-open-in-editor/tests/client/behaviors/session-path.spec.ts`（未改，实仓） | `createElement(SeatDouble, {…})` | 无条目 | 0 | — |

## 2 成对负例（判别力）

### 2.1 NAME-7′ 正面向的最终口径（第 4 轮定稿）

| 注入 | 声明 | 门禁读数 | 判别的是哪条 |
| --- | --- | --- | --- |
| 目标 | `.ts` 的 `export function AnyName(): null { return null }`（同文件无组件用法） | RC=1 | ② 的两个条件不能拆开 |
| 目标 | `export const DoThing = (): number => 1` | RC=1 | 函数值声明也进判定面 |
| 目标 | `export function MAX(): number` | RC=1 | SCREAMING 豁免不进函数面 |
| 目标 | `export class Sample { MAX_VALUE(): number }` | RC=1 | SCREAMING 豁免不进方法面 |
| 目标 | `.tsx` 的 `const SettingsCard = (): null => null`（无同文件使用） | RC=1 | ② 的「同文件组件使用」条件 |
| 对照 | `export const MAX_SIZE = 1` | RC=0 | 常量面保留 SCREAMING |
| 对照 | `.tsx` 的 `const SettingsCard = (): null => null` + `<SettingsCard />` | RC=0 | ② 两条件同时成立 |
| 对照 | `ForkEntrySessionProbe`（实仓，槽位注册实参） | RC=0 | ② 的槽位使用信号 |
| 对照 | `SeatDouble`（实仓，`createElement` 首参） | RC=0 | ② 的工厂首参信号 |
| 对照 | `Control`（实仓 `segmented-control.spec.tsx`，组件别名 `SegmentedControl<Mode>` + JSX 使用） | RC=0 | ② 对组件别名变量的使用面；同类另 3 处 `Component` / `Card` / `Face` 同读数 |
| 对照 | `export function goodName()` / `class Widget { doThing() {} }` | RC=0 | 正例不被误判 |
| 恢复 | 探针目录 `rm -rf`、实仓文件未改 | RC=0 | — |

### 2.2 NAME-1′ 的 `ignorePatterns` 允许集

| 注入 | 配置改动 | 门禁读数 |
| --- | --- | --- |
| A（基线） | 现配置五项 | `check:repo oxlintrc` RC=0、零条目 |
| B（目标） | 追加 `**/tmp/**` | RC=1、1 条 `R-1-CM-NAME-1`（越界项点名 `**/tmp/**`） |
| 恢复 | `cp` 回基线 | RC=0、零条目 |

### 2.3 NAME-2′ 的序号分支

| 注入 | 目录段 | 门禁读数 |
| --- | --- | --- |
| A（kebab 对照） | `client/DoingThing` | RC=1（`不是 kebab-case 形态`） |
| B（序号目标） | `client/part1` | RC=1（`以数字结尾（序号命名），改用语义名`） |
| C（收窄后反证） | `client/handle-thing` | RC=0 |
| 恢复 | `rm -rf` 三个目录 | RC=0 |

### 2.4 NAME-5 的解构式导出分支

| 注入 | 声明 | 门禁读数 |
| --- | --- | --- |
| A（对照） | `export const inject = {}` | `check:repo faces` RC=0、零条目 |
| B（目标） | `export const { probeExtra } = { probeExtra: 1 }` | RC=1、1 条 `R-1-CM-NAME-5` 失败条目 |
| 恢复 | `git checkout -- packages/dsh-ui-plus/src/index.ts` | RC=0 |

## 3 第 3 轮 B 项的核对（撤 export、改真实消费）

| 核对项 | 命令 / 读数 |
| --- | --- |
| 15 个别名的 `export` | `grep -rn 'export type \(RouteVerdictExact\|…\|FacePropsFrozen\)' packages` → 0 处 |
| 别名的引用方 | 四处 spec 文件的 `TYPE_CONTRACTS` 元组标注 + `it('全部成立')` 里的 `expect(TYPE_CONTRACTS.every(Boolean))` |
| 新增导出面 | 无：本轮未新增任何 `export`，`check:repo faces` 仍 RC=0 |
| 回归 | `pnpm typecheck` RC=0、`pnpm lint` RC=0、`pnpm test` RC=0 |

## 4 验收命令读数

| 命令 | RC / 读数 |
| --- | --- |
| `node scripts/check-repo.mjs`（20 段，含 `oxlintrc` 段） | 0（`扫描 20 段 / 10 包（插件包 9 + 源码直出共享库 1）`） |
| `node scripts/check-repo.mjs faces` / `barrel` / `halves` / `oxlintrc` | 各 0 |
| `pnpm lint` | 0 |
| `pnpm typecheck` | 0 |
| `pnpm test` | 0（271 files / 5589 tests，0 failed） |
| `pnpm check:standards` | 0（19 个族登记、143 条条款、21 条规则登记 / 21 条启用） |
| `pnpm fmt:check` | 0 |
| `grep -c '未复核' docs/standards/1-common-命名与目录.md` | 0 |
| `git status --porcelain` | 只有本票改动，无探针残留 |

## 5 第 4 轮文档面读数

| 项 | 整改内容 | 复核读数 |
| --- | --- | --- |
| F1+F2 | `dsh(identifier-case)` 的 ③ 面按最终口径重写；`returnsOnlyNull` 不再单凭自身放行；`isTsx` / `isComponentAlias` 删除 | 探针 #30–#38 逐条可检；整仓 `pnpm lint` RC=0，且未改一处标识符 |
| F3 | `docs/门禁规范.md` NAME 行、`docs/todo/` §12.2 NAME-7 行、`inventory.md` NAME-7 行三处按最终口径重写 | 三处均不含「判据面与正文一致」；`grep -c '判据面与正文一致'` = 0（`docs/` 与 `inventory.md` 全仓） |
| F4 | `inventory.md` NAME-1 差异列补 `oxlintrc` 段偏差（第 5 个新段、23 vs 22、取舍理由、当前 20 项） | `grep -c '第 5 个新段' inventory.md` = 1 |
| 条款面 | NAME-7 判定方式 + 负例复验同批更新 | `check:standards` RC=0；`未复核` 计数 0 |
