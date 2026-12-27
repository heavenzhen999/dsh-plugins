# research-form · 20261113-prompt-hub 包形态事实

> 目的：为 `dsh-prompt-hub` 的 spec 设计阶段提供**可引用的包形态事实**。
> 范围：只读源码与规范；产出仅本文件。仓库 = `.dsh/worktree/worktree/auto-a0091012`（下文路径均相对仓根）。
> 环境：`pnpm install --frozen-lockfile` RC=0（5.9s，v11.28.5）；`pnpm check:all` RC=0（9/9 通过）。
> 版本基线：`packages/dsh-ui-plus@0.3.0`、`packages/dsh-git-worktree`（本文件各证据行的当前 HEAD）。

---

## 1. 包骨架六面布局

### 结论

- `src/` 的六个一级目录按运行环境分三档，跨档即违规：Node 侧面 `tools/ commands/ routes/ behaviors/`＋包根 `src/index.ts`；浏览器侧面 `client/`；两侧共用 `shared/`（只放跨侧类型/常量与无 IO 纯函数）——`docs/standards/2-common-插件包骨架.md:14-18`。
- **配置面整体属进程侧面**：`Config` schema / `defaultConfig` / 嵌套 schema 落 `src/behaviors/config.ts`，值面落 `src/shared/config.ts`——`docs/standards/2-common-插件包骨架.md:16`。
- `src/client/` 的二级目录是**封闭表**（`settings/ panels/ components/ menu/ workspace-menu/ legacy/ usage/ badge/ assistant/ behaviors/ i18n/ contracts/`），`src/client/` 根只允许 `index.ts`；新增目录必须先改条款——`docs/standards/2-common-插件包骨架.md:48-69`、判定 `:71`。
- 动作面**一动作一文件**，且各面 `index.ts` 是清单（新增动作必须同批进清单，否则永不注册且门禁报错）；跨动作助手放该面 `shared/`，该子目录不得有 `index.ts`——`docs/standards/2-common-插件包骨架.md:109-117`。
- `dsh-ui-plus` 是**纯 client 最小形态**的活样本（无 `tools/commands/routes/`，无 `behaviors/` 业务文件，`behaviors/` 下只有 `config.ts`）；`dsh-git-worktree` 是**全六面**样本。

### 证据：`dsh-ui-plus` 的 `src/` 与 `tests/` 目录树

```text
packages/dsh-ui-plus/src/
  index.ts                                  # host 入口：原样再导出 Config schema + apply 空实现
  version.ts                                # PLUGIN_NAME / PLUGIN_VERSION（叶子模块）
  behaviors/config.ts                       # 进程侧面 Config schema（.volatile()）
  shared/config.ts                          # 值面：ConfigValues / CONFIG_DEFAULTS / Config（Volatile）
  client/index.ts                           # 浏览器入口：字典 → 样式开关 → 设置卡注册
  client/i18n/index.ts                      # NS / KEY / zh / en
  client/settings/register.ts               # 聚合 Tab 子槽注册点
  client/settings/ui-plus-settings-card.tsx # 设置卡（SettingsCardShell + SettingRow + Switch）
  client/settings/ui-plus-settings-card.module.css
  client/behaviors/styles.ts                # 行为面：样式开关（非渲染）
  client/behaviors/ui-plus.module.css
  client/contracts/css-modules.d.ts         # 类型座位

packages/dsh-ui-plus/tests/
  smoke.spec.ts                             # 注入白名单（INJECTABLE_SERVICES）
  version.spec.ts                           # 版本 lockstep
  behaviors/config.spec.ts                  # schema 与值面咬合（运行期钉住）
  client/i18n/locales.spec.ts
  client/settings/register.spec.ts
  client/settings/ui-plus-settings-card.spec.tsx
  client/behaviors/styles.spec.ts
  stubs/ui-primitives.ts                    # 替身（不在镜像判定面内）
```

### 证据：`dsh-git-worktree` 的 `src/` 与 `tests/` 目录树

```text
packages/dsh-git-worktree/src/
  index.ts                                  # host 装配：inject=['tools','commands','subprocess','webServer']
  version.ts
  behaviors/  config.ts  manager.ts  git.ts  util.ts  workspace.ts  fork-inherit.ts
              lookup-service.ts  worktree-instruction.ts  core/{for-each-ref,management-view,repo-root,worktree-list}.ts
  commands/   index.ts（清单）  worktree.ts（/worktree）
  tools/      index.ts（清单）  worktree-create.ts  worktree-list.ts  worktree-status.ts
              shared/{resolve-cwd,tool-context}.ts
  routes/     index.ts（makeRoutes）  worktrees.ts  branches.ts  manage.ts  prune.ts  remove.ts
              activate.ts  lookup.ts  shared/route-face.ts
  shared/     config.ts  protocol.ts  worktree-switches.ts
  client/     index.ts
              badge/worktree-badge.tsx
              behaviors/{session-lookup,worktree-api,worktree-ledger,worktree-store}.ts
              components/{branch-select,reuse-select,searchable-select,worktree-manager-modal}.tsx
              contracts/{css-modules.d.ts,slot-contract.ts}
              i18n/index.ts
              legacy/{hero-arming-injection.ts,workspace-menu-adapter.ts}(+各自 .module.css)
              menu/{fork-entry-actions,fork-entry-menu,open-in-editor-entries}.ts(+css)
              panels/{worktree-panel.tsx,manager-modal-holder.tsx,worktree-manager-modal.module.css,worktree-panel.module.css}
              settings/{register-settings-card.ts,switches.ts,worktree-settings-card.tsx}

packages/dsh-git-worktree/tests/
  behaviors/{config,fork-inherit,git,index,lookup-service,manager,smoke,workspace}.spec.ts
  behaviors/core/{for-each-ref,management-view,repo-root,worktree-list}.spec.ts
  client/{client-index,error-message,legacy-hero-arming,legacy-menu,select-css}.spec.ts(x)
  client/{badge,components,panels,settings}/…  client/behaviors/…  client/i18n/…  client/menu/…
  commands/{index,worktree}.spec.ts   routes/index.spec.ts   shared/protocol.spec.ts
  tools/{index,output-schema,worktree-create,worktree-list,worktree-status}.spec.ts
  version.spec.ts   stubs/{dsh-scope,dsh-timeout,ui-primitives}.ts
```

### 证据：最简包的最少文件集与职责

| 文件 | 职责 | 依据 |
| --- | --- | --- |
| `package.json` | 清单：`name`/`version`/`exports`/`dsh`/`scripts`/依赖面 | `2-common-插件包骨架.md:36` |
| `README.md` | 安装与用法；**必带版本 blockquote** | `:36`、`packages/dsh-ui-plus/README.md:3` |
| `cordis.patch.yml` | profile 装配补丁（`insert` 一条插件行，`id` 即设置命名空间） | `:36`、`packages/dsh-ui-plus/cordis.patch.yml:5-7` |
| `tsconfig.json` | 继承 `../../tsconfig.base.json`，include `src/**` 与 `tests/**` | `:36`、`packages/dsh-ui-plus/tsconfig.json:1-3` |
| `tsconfig.build.json` | 仅产声明：`outDir lib/types`、`rootDir src` | `:36`、`packages/dsh-ui-plus/tsconfig.build.json:1-9` |
| `tsdown.config.ts` | 一行调共享工厂（包名是唯一差异） | `:36`、`packages/dsh-ui-plus/tsdown.config.ts:1-3` |
| `vitest.config.ts` | 一行调共享工厂（`packageUrl` + `stubs`） | `:36`、`packages/dsh-ui-plus/vitest.config.ts:1-3` |
| `src/index.ts` | host 入口；`export { Config } from './behaviors/config.ts'` + `apply()` | `2-common-插件包骨架.md:89`、`packages/dsh-ui-plus/src/index.ts:29,31,40` |
| `src/client/index.ts` | 浏览器入口；`export const inject` + `apply(ctx)` | `:89`、`packages/dsh-ui-plus/src/client/index.ts:37,67` |
| `src/version.ts` / `tests/version.spec.ts` | 版本 lockstep 绑定 | `2-common-包间依赖矩阵.md:33-34` |

---

## 2. 包清单与配置

### 结论

- `package.json` 新包**必须**具备：`name`（含 scope，`@heavenzhen999/dsh-*`）、`version`、`private`、`files:["lib","cordis.patch.yml","README.md"]`、`type:"module"`、`main`/`types`、`exports`（`.` + `./client` + `./src/*` + `./package.json`）、`scripts`（`build/prepare/watch/typecheck/test`）、`dsh.engines.dsh`、`dsh.bundle.patch`、`dsh.client.{inject,platform}`、`peerDependencies`、`engines.node`——形态见 `packages/dsh-ui-plus/package.json:2-83`。
- **平台包只进 peer/dev，不进 `dependencies`**；`@deepseek-ai/schemastery` 不在 `@deepseek-ai/dsh-*` 之内，故例外地写在 `dependencies`——`docs/standards/1-common-工程基线.md:92-94`、`packages/dsh-ui-plus/package.json:38-40`。
- `tsdown`/`vitest` **一律只是两行薄封装**，实现在 `scripts/lib/*.base.ts`；新包不得自写构建/测试配置主体——`packages/dsh-ui-plus/tsdown.config.ts:1`、`packages/dsh-ui-plus/vitest.config.ts:1`。
- `pnpm-workspace.yaml` **不需要改**（`packages/*` 通配）；`pnpm-lock.yaml` **必须改**——lockfile 按 importer 逐包配置，新包不跑一次 `pnpm install`（非 frozen）会让 `--frozen-lockfile` 直接失败。
- 版本 lockstep 是**五处同值**，`package.json.version` 为唯一真源；`docs/limits/<短名>.md` 只是五处之一，不是唯一落点。

### 证据：`package.json` 字段形态

- 名称/版本：`packages/dsh-ui-plus/package.json:2-3`；`files`：`:11-15`；`type/main/types`：`:16-18`。
- `exports` 四键：`:19-30`（`.`→`lib/index.js`、`./client`→`lib/client.js`、`./src/*`→`./src/*`、`./package.json`）。
- `scripts`：`build = tsc -p tsconfig.build.json && tsdown`、`prepare = tsdown`、`typecheck`、`test = vitest run`——`:31-37`。
- 依赖面：`dependencies` 只有 schemastery（`:38-40`）；平台包在 `devDependencies`（`:41-58`）与 `peerDependencies`（`:59-63`）；`engines.node`（`:64-66`）。
- `dsh` 字段：`dsh.engines.dsh = ">=0.1.7-rc.1"`（`:67-70`）、`dsh.bundle.patch`（`:71-73`）、`dsh.client.inject` 四条包名边 + `platform:"web"`（`:74-82`）。
- `cordis.patch.yml` 形态：`insert:` 下一条 `{id: heavenzhen999-dsh-ui-plus, name: '@heavenzhen999/dsh-ui-plus'}`——`packages/dsh-ui-plus/cordis.patch.yml:5-7`；该 `id` 就是设置命名空间，与 client 的 `NS` 逐字同值（`packages/dsh-ui-plus/src/client/i18n/index.ts:23`）。

### 证据：tsdown / vitest 工厂

- `createPluginTsdownConfig({ packageName })`：索引 0 恒为 node ESM 半区（`entry {index: 'src/index.ts'}`、`platform:'node'`），`client !== false` 时索引 1 追加 browser 半区（`entry {client:'src/client/index.ts'}`、`platform:'browser'`）——`scripts/lib/tsdown.base.ts:144-151,155-156,170-176`。`packageName` 必须含 scope，否则工厂直接抛错——`:146-148`。
- `createPluginVitestConfig({ packageUrl, stubs, inlineSchemaChain?, inline? })`：固定 `environment:'node'`、`include:['tests/**/*.spec.ts','tests/**/*.spec.tsx']`（`.tsx` 必须在，否则设置卡 spec 被静默跳过）、`tsconfigPaths()` 插件——`scripts/lib/vitest.base.ts:63-84`（关键行 `:77,80,81`）。
- 替身白名单**只有四个**：`ui-primitives`、`dsh-host-webserver`、`dsh-scope`、`dsh-timeout`；越界名立即抛错——`scripts/lib/vitest.base.ts:25,28-33,68-70`。用到 host 路由的包（`dsh-cost-panel`、`dsh-session-notification`）在 `vitest.config.ts` 里加 `'dsh-host-webserver'`：`packages/dsh-cost-panel/vitest.config.ts:5`。
- workspace 侧：`pnpm-workspace.yaml:1-2` 为 `packages: ['packages/*']`；`autoInstallPeers: false`（`:4`）。lockfile 按包落 importer 段，现有 9 段（`packages/dsh-cost-panel` 起 `pnpm-lock.yaml:33`，`dsh-ui-plus` `:540`）。

### 证据：版本 lockstep 五处点位

`docs/standards/2-common-包间依赖矩阵.md:30-36` 明列：① `package.json.version`；② `src/version.ts` 常量；③ `tests/version.spec.ts` 断言；④ 包 `README.md` 版本 blockquote；⑤ `docs/limits/<短名>.md` 版本 blockquote。真源 = ①，其余四处必须一致（`:38`）。

- ② 形态：`definePluginVersion(PLUGIN_NAME, '0.3.0')`——`packages/dsh-ui-plus/src/version.ts:14`。
- ③ 形态：`assertVersionMatchesPackageJson(PLUGIN_VERSION)` + 字面量回归断言——`packages/dsh-ui-plus/tests/version.spec.ts:17-27`。
- ④ 形态：`> 当前版本：**v0.3.0**`——`packages/dsh-ui-plus/README.md:3`。
- ⑤ 形态：`> 对应当前版本：**v0.3.0**`——`docs/limits/ui-plus.md:3`。

### 证据：新包要新增哪些文件才能过门禁

1. 七个必备文件（`2-common-插件包骨架.md:36` 判定于 `:40`）：`package.json`、`README.md`、`cordis.patch.yml`、`tsconfig.json`、`tsconfig.build.json`、`tsdown.config.ts`、`vitest.config.ts`。
2. `src/index.ts` + `src/client/index.ts` 双入口（`:89`，判定 `:91`）。
3. `src/behaviors/config.ts` + `src/shared/config.ts` + 包根原样再导出（`1-host-配置与设置.md:14,18`）。
4. `src/version.ts` 与 `tests/version.spec.ts`（`2-common-包间依赖矩阵.md:33-34`）。
5. `docs/limits/prompt-hub.md`（短名 = 包名去 `dsh-`）+ 根 `README.md` 包清单表一行（`2-common-插件包骨架.md:79`，判定 `:81`；现表形态 `README.md:11,13`）。
6. `docs/limits/` 固定三节：`## 依赖的非公开契约` / `## 已知功能缺口（不修的理由）` / `## 共存与冲突结论`，每条限制必须给四选一后果词（`静默失效`/`信息丢失`/`报错 / 拒绝`/`数值回退`），禁计划期坐标——`2-common-插件包骨架.md:99`。
7. 若用到 host 路由：`tests/stubs/` 加对应替身 + `vitest.config.ts` 的 `stubs` 数组（`scripts/lib/vitest.base.ts:25-33`）。

---

## 3. 配置面四咬合（`dsh-ui-plus` 完整实现路径）

### 结论

四咬合 = **值面 → schema 面 → client 读快照 → 设置卡实时写入**，四个落点固定、方向单向（schema 引用值面，值面不反向依赖）：

| 咬合 | 落点 | 关键形态 |
| --- | --- | --- |
| 值面 | `src/shared/config.ts` | `ConfigValues`（全字段）+ `CONFIG_DEFAULTS`（唯一默认值真源）+ `Config`（`Volatile<T>` 引用面）；零 IO、零 schema 库 import |
| schema 面 | `src/behaviors/config.ts` | `z.object({ ... .default(CONFIG_DEFAULTS.x).volatile() })`；`.volatile()` 决定「进不进设置表单」，`.default()` 决定「输出是 `Volatile<T>` 而非 `Volatile<T|undefined>`」 |
| 再导出 | `src/index.ts` | `export { Config } from './behaviors/config.ts'`（loader 从模块根读 schema；别名/包装/裸 `export *` 均门禁报错） |
| client 读 | `src/client/index.ts` | `inject = ['slots','locale','configForms']`；`configForms.get(NS).getSnapshot().value ?? CONFIG_DEFAULTS` |
| 写入 | `src/client/components/settings/ui-plus-settings-card.tsx` | `SettingsCardShell` + `SettingRow` + 官方 `Switch`，`commit(field, next)` 实时写入，无保存按钮 |

### 证据：值面 40 行内关键形态

`packages/dsh-ui-plus/src/shared/config.ts:21-41`（节选，保留结构）：

```ts
import type { Volatile } from '@deepseek-ai/cordis'

export interface ConfigValues {
  enabled: boolean
}

export const CONFIG_DEFAULTS: ConfigValues = { enabled: true }

export interface Config {
  enabled: Volatile<boolean>
}
```

### 证据：schema 面（`.volatile()` 硬约束）

`packages/dsh-ui-plus/src/behaviors/config.ts:32-43`：

```ts
import z from '@deepseek-ai/schemastery'
import { CONFIG_DEFAULTS } from '../shared/config.ts'

export const Config = z.object({
  enabled: z.boolean().default(CONFIG_DEFAULTS.enabled).volatile(),
})
```

- 只有 `.volatile()` 字段进表单（`dsh-settings` 的 `isVolatilePath` 投影），漏标 = 设置页空表单——同文件 `:22-24`。
- 刻意不加 `z<Config>` 注解：schema default 是原始值、输出却是引用，注解必 TS2322——`:26-28`。
- 多键样本（四开关 + 一个非 volatile 普通配置）：`packages/dsh-git-worktree/src/behaviors/config.ts:48-54`；**非 volatile 键不进设置卡**的理由见 `:31-32`。

### 证据：注册点

`packages/dsh-ui-plus/src/client/components/settings/register.ts:69-84`：

```ts
export function registerUiPlusSettingsCard(ctx, options): (() => void) | undefined {
  const { scope } = options
  if (scope === undefined) return undefined            // fail-open
  return registerPluginsSettingsCard(ctx, {
    id: 'ui-plus',
    order: PLUGINS_SETTINGS_CARD_ORDER['ui-plus'],      // order 一律取共享常量表
    localeNs: NS,
    scope,
    card: UiPlusSettingsCard,
    tab: PluginsSettingsTab,
  })
}
```

- 槽名、卡 order 表、Tab 标题文案的唯一来源都在 `@heavenzhen999/dsh-plugin-shared/client`——`packages/dsh-plugin-shared/src/client/index.ts:42-52,60`。
- 设置卡与面板的边界另受 `R-2-CL-SURFACE-4` 约束（`docs/standards/2-client-设置卡与面板形态.md:42`）。

### 证据：卡体（实时写入 / 无草稿态）

`packages/dsh-ui-plus/src/client/components/settings/ui-plus-settings-card.tsx:63-77`：

```tsx
return (
  <ul className={css.list}>
    <SettingRow label={t(KEY.enabledLabel)} first last status={status} statusText={statusTextOf(t, status)}>
      <Switch
        checked={value.enabled}
        onChange={(next) => { commit('enabled', next) }}
        label={t(KEY.enabledLabel)}
        disabled={disabled}
      />
    </SettingRow>
  </ul>
)
```

`SettingsCardShell` 承担卡头 chrome / 快照订阅 / 行内写入反馈 / 在飞禁点：`:104-121`；样式跟**快照值**走（写入被接受 → 快照推新 → effect 同步）：`:59-61`。

### 证据：`ToggleRow` 与「模型选择行」的现成形态（本仓位置）

- **`SettingRow`**（共享行壳）：`packages/dsh-plugin-shared/src/client/components/base/setting-row.tsx`，导出面 `packages/dsh-plugin-shared/src/client/index.ts:10`。
- **`SettingsCardShell`**（共享卡壳）：`packages/dsh-plugin-shared/src/client/components/settings/settings-card-shell.tsx`，导出面 `:11-20`。
- **`ToggleRow`（开关行，本仓唯一现成实现，私有于包内）**：`packages/dsh-open-in-editor/src/client/components/settings/open-in-editor-settings-card.tsx:326-363` —— `SettingRow(label, desc, first, last, status, statusText, onClick=点文案也切换)` + 官方 `Switch(checked, disabled, label, onChange)`。它**不是共享导出**，`dsh-plugin-shared` 未导出 `ToggleRow`（`packages/dsh-plugin-shared/src/client/index.ts:1-81` 全表无此名），新包要么自建同形私有组件、要么直接用 `SettingRow`+`Switch`（`dsh-ui-plus` 走后者）。
- **「模型/供应商选择行」现成形态**：`SettingRow` + 共享 `Select` + `commit(field, next)` —— `packages/dsh-cost-panel/src/client/components/settings/cost-panel-settings-card.tsx:149-165`（`Select{ label, disabled, value, options, onChange→commit('refreshMs', Number(next)) }`），共享 `Select` 导出面 `packages/dsh-plugin-shared/src/client/index.ts:7`。多段深路径写入用 `commitPath`/`commitOps`：`packages/dsh-cost-panel/src/client/components/settings/provider-panel.tsx:177-178`。

### 实况补充（对新包有直接约束）

- client 侧**不缓存**配置、改为订阅：`dsh-git-worktree` 用 `readWorktreeSwitches(scope)` 每次现读 + `scope.subscribe(mount)` —— `packages/dsh-git-worktree/src/client/components/settings/switches.ts:42,55`、`packages/dsh-git-worktree/src/client/index.ts:386-413`。`dsh-ui-plus` 的 apply 期单次快照（`packages/dsh-ui-plus/src/client/index.ts:89-90`）是其自身已知取舍，不是可照抄范式。
- 按钮「受配置开关挂摘」的现成范式：`ctx.slots.inject(...)` 返回 disposer，开关翻转时 `dispose()` + 重挂，且**值未变不重挂**（防白打请求）——`packages/dsh-git-worktree/src/client/index.ts:384-418`。

---

## 4. JSON 持久化 + 徽章（`dsh-git-worktree`）

### 结论

| 面 | 结论 | 证据 |
| --- | --- | --- |
| 路径解析 | 仓库根下 `.dsh/<namespace>/<file>.json`；`DIR_NAME='.dsh'`、`NAMESPACE='worktree'`、`manifestPath(root)` 拼出 | `packages/dsh-git-worktree/src/behaviors/manager.ts:34,36,111` |
| 原子写 | `mkdir -p` → 写 `<file>.tmp-<pid>` → `rename()` 覆盖；不 fsync、不写前备份 | `manager.ts:221-228`（关键 `:225-227`） |
| 版本信封 | 文件带 `version` 字段（`MANIFEST_VERSION = 1`）+ 数组字段；形态不符按损坏处理 | `manager.ts:32,207` |
| 损坏/缺失降级 | `ENOENT` → 返回 `null`（当空处理）；其余（JSON 解析失败、形态不符）→ 抛 `WorktreeError('MANIFEST_CORRUPT', '… is unreadable: <msg>')` —— 宿主侧**显式失败**而非静默伪造 | `manager.ts:202-219`（`:212` / `:213-217`） |
| 锁 | `mkdir` 原子锁目录 + 超时 + 孤儿接管（写入侧串行化） | `manager.ts:231-244` |
| host 路由注册 | `inject` 含 `'webServer'`；`ctx.effect(() => makeRoutes(deps).routes.map(r => ctx.webServer.register(r)), 'label')` | `src/index.ts:36,200-257`（`:255`） |
| 路由定义 | 一动作一文件：`makeWorktreesRoute(deps)` 返回 `{ kind:'exact', path, handler }`；面 `index.ts` 汇成 `makeRoutes` | `src/routes/worktrees.ts:1-20`、`src/routes/index.ts:38` |
| 守卫与错误信封 | `guardCommon`：loopback 围栏 → `readJsonBody({objectOnly})` → 字段校验，任一失败已写响应并返回 `null`；`writeCodeError` 输出 `{error:{code,detail?}}` | `src/routes/shared/route-face.ts:109-130,92-101` |
| client 调用 | **同源相对路径** `fetch(GIT_WORKTREE_API.worktrees, …)`，非 2xx 由本包映射成本地化文案 | `src/client/behaviors/worktree-api.ts:36-37`；路径常量 `src/shared/protocol.ts:11-25` |
| 共享 HTTP 助手 | `writeJson` / `readJsonBody` / `JSON_BODY_MAX_BYTES=64KiB` 一律取自共享库，禁止各包自写 | `packages/dsh-plugin-shared/src/host/routes/http.ts:13,29,61`；导出面 `packages/dsh-plugin-shared/src/index.ts:10` |
| 徽章 | `badge/worktree-badge.tsx` 组件 + 会话头槽注册；开关翻转才挂摘；负 `order`（静态上下文优先于交互操作） | `src/client/components/badge/worktree-badge.tsx:68`；注册 `src/client/index.ts:392-410`（`order: -30` `:398`） |

### 对新包的可引用推论（事实层，不含设计选择）

- 本仓**没有**「`~/.dsh/<pkg>/` 用户目录单文件 JSON」的先例：`dsh-git-worktree` 的 JSON 落在**被操作仓库**的根下（`.dsh/worktree/manifest.json`），路径由 `root` 参数决定，与 `os.homedir()` 无关——`manager.ts:111`、`saveManifest(root, …)` `:221-222`。brief 里 `~/.dsh/prompt-hub/prompts.json` 需新写路径解析（本仓无现成 helper）。
- 本仓**没有**「损坏即降级为空库并继续」的先例：唯一 JSON 持久化路径对损坏是**显式报错**（`MANIFEST_CORRUPT`）。`R-2-CM-DEGRADE-3` 要求降级不得伪造数据、须让上层可判「不可读」——因此「损坏 → 空库」必须带上可判定的不可读标记，不能静默返回 `[]` 冒充空库（`docs/standards/2-common-能力降级.md:34`）。

---

## 5. 测试与门禁

### 结论

- `tests/` **镜像** `src/` 的面与二级目录，且 `tests/` 下不得出现 `src/` 不存在的目录（`stubs/` 除外）——`docs/standards/1-common-测试形态.md:14,18`。
- 单包测试脚本恒为 `vitest run`（`packages/dsh-ui-plus/package.json:36`）；仓根过滤不生效，`-- <name>` 无用（`AGENTS.md` 验证节）。
- `pnpm check:all` 是**九项顺序门禁**（`lint` / `fmt:check` / `check:repo` / `check:standards` / `check:gate` / `check:git` / `typecheck` / `test` / `build`），逐项落盘 `logs/<name>.log` 并在末尾打 ok/FAIL 表。
- 实测：本机 `pnpm install --frozen-lockfile` RC=0（5.9s）；`pnpm check:all` RC=0，9/9 全绿。故新包的门禁基线是「全绿」，任何新增文件都必须先让九项保持全绿。

### 证据

- 九项清单唯一真源：`scripts/lib/gates.mjs:14-25`（逐行：`lint`、`fmt:check`、`check:repo`、`check:standards`、`check:gate`、`check:git`、`typecheck`、`test`、`build`）。
- 执行器：按序 spawn、逐条写 `logs/<name>.log`（头部两行 + 末行 `# exit:`）、末尾汇总并以非零退出——`scripts/check-all.mjs:49-68`；注意它会**清空 `GIT_*` 环境变量**（`:35-46`），避免测试内的 `git init` 被劫持进真仓库。
- 根脚本：`check:all` → `node scripts/check-all.mjs`——`package.json:15`。
- 实测日志（本次）：`/tmp/ph-checkall.log` 尾部 9 行全 `ok`，末行 `check:all 通过（9 项）`，RC=0；`/tmp/ph-install.log` 末行 `Done in 5.9s using pnpm v11.28.5`，RC=0。
- 单包命令：`pnpm -C packages/<pkg> test`（`AGENTS.md` 验证节）；包内 `test` 只调 `vitest run`，配置来自 `vitest.config.ts` 的共享工厂。

### 证据：`docs/limits/` 现成形态（`docs/limits/ui-plus.md`，30 行，节选）

```markdown
# dsh-ui-plus 已知限制

> 对应当前版本：**v0.3.0**

> 本文只写本包"会坏在哪、坏了什么表现"…

## 依赖的非公开契约

| 依赖（非公开契约） | 失效后果 |
| --- | --- |
| … | 对应微调**静默失效**，无任何提示 |

## 已知功能缺口（不修的理由）

- **只提供总开关、不提供逐项开关**：… 不修的理由：该能力属定位之外…

## 共存与冲突结论

- 本包现与其他 7 个插件包…在**同一个聚合 Tab「Heaven 插件」**内共存…
```

三节标题必须逐字一致（`docs/limits/ui-plus.md:7,19,24` 对照 `2-common-插件包骨架.md:99`；另一包同形：`docs/limits/git-worktree.md:7,29,42`）。

---

## 6. 条款清单（与 brief 引用逐条核对）

### 结论

brief 引用的 9 个条款 ID **全部存在**且含义与 brief 的转述**不冲突**；两处需在 design 里写准：

1. `R-1-HS-CFG-1` 不止「schema 落 `behaviors/`、值面留 `shared/`」——还硬性要求包根**原样再导出**、`src/shared/**` 全域禁 `@deepseek-ai/schemastery`（值/类型 import 皆然）、值面单落点不得二次转出。
2. `R-1-HS-CFG-6` 管的是**凭据类字段**，不直接管「模型名」；把模型名也挡在日志外属于 design 的加严，不能挂在这条条款名下当既有义务。

### 证据（条款 ID · 一句话含义 · 位置）

| 条款 ID | 一句话含义 | 位置 |
| --- | --- | --- |
| `R-1-HS-CFG-1` | schema、`defaultConfig`、嵌套 schema 落 `src/behaviors/config.ts`；值面留 `src/shared/config.ts`（禁 schemastery、禁二处转出）；包根以 `export { Config } from './behaviors/config.ts'` **原样**再导出 | `docs/standards/1-host-配置与设置.md:12,14,18` |
| `R-1-HS-CFG-2` | 用户可编辑字段一律 `.volatile()`；进程级常量不得 volatile | `:24,26` |
| `R-1-HS-CFG-3` | 现值经 `readConfigValues()` 现取，禁 apply 期缓存整份快照长期复用 | `:34,36` |
| `R-1-HS-CFG-5` | 默认值真源只在 schema `.default(...)`；任何第二处（含消费面回退字面量）都违规 | `:54,56` |
| `R-1-HS-CFG-6` | 凭据类字段不得进日志、错误响应、明文落盘；对外只允许 `configured/source/masked` 这类投影 | `:64,66` |
| `R-1-CM-TYPE-6` | 面隔离：浏览器侧面不得 import Node 侧面（含 `import type` 与跨行语句） | `docs/standards/1-common-类型与依赖.md:62,68` |
| `R-1-CM-RT-9` | `@deepseek-ai/dsh-*` 平台包只进 peer/dev，禁进 `dependencies`；workspace 包写 `workspace:*` | `docs/standards/1-common-工程基线.md:92,94` |
| `R-1-CM-TEST-1` | `tests/` 镜像 `src/` 的面与二级目录；`tests/` 不得有 `src/` 不存在的目录（`stubs/` 除外） | `docs/standards/1-common-测试形态.md:12,14` |
| `R-2-CM-DEP-2` | 版本 lockstep 五处同值，`package.json.version` 为真源 | `docs/standards/2-common-包间依赖矩阵.md:28,30-38` |
| `R-2-CM-DEGRADE-1` | 可选能力缺失必须降级（fail-open、返回约定降级值）而非抛错，不得让宿主启动失败 | `docs/standards/2-common-能力降级.md:12,14` |
| `R-2-CM-DEGRADE-2` | 每条降级路径必须有 spec 覆盖（构造服务缺失上下文，断言不抛 + 断言降级取值） | `:22,24` |
| `R-2-CM-DEGRADE-3` | 降级不得伪造数据：读作空/零并让上层可判「不可读」，不得填看起来正常的假值 | `:32,34-36` |

### 证据：brief 未列但本 feature 必然触到的条款族（供 design 直接引用）

| 条款族/条 | 为什么与本 feature 相关 | 位置 |
| --- | --- | --- |
| `R-2-CM-PKG-1` | 六面分档；`shared/` 禁组件/样式/IO | `docs/standards/2-common-插件包骨架.md:12,14-18` |
| `R-2-CM-PKG-2` | 七个必备文件集 | `:34,36` |
| `R-2-CM-PKG-3` | `src/client/` 二级目录封闭表 + 根只允许 `index.ts`（词库浮层应落 `panels/`，卡片落 `settings/`，共享控件落 `components/`） | `:48-63,67` |
| `R-2-CM-PKG-4` | 新增包必须同批更新 `docs/limits/<短名>.md` 与根 `README.md` 表 | `:77,79` |
| `R-2-CM-PKG-6` | limits 固定三节 + 后果词四选一 | `:97,99` |
| `R-2-CM-PKG-7` | 一动作一文件 + 面 `index.ts` 清单同步（CRUD 路由各占一文件） | `:107,109,111,113` |
| `R-2-CL-SURFACE-4` | 设置卡与面板的边界（面板不得含配置写入面） | `docs/standards/2-client-设置卡与面板形态.md:42` |
| `R-2-CL-SURFACE-1/3` | 卡一律经共享注册点；卡 `order` 一律取共享常量表 | `:12,32` |

### 实况提示（供 design 的槽位章节先核实再做）

- 本仓 `dsh-plugin-shared` 的槽名常量只覆盖 6 条上游槽（`conversation.session.header.actions/utilities`、`conversation.view`、`conversation.chat.node`、侧边栏两条）——`packages/dsh-plugin-shared/src/client/contracts/slot-names.ts:21-30`。
- 全仓 `src/` **无任何** `conversation.input.left` / `conversation.input.dock` 的使用点（grep 仅命中 `历史计划归档`、`docs/limits/git-worktree.md`、`packages/dsh-git-worktree/README.md` 与一份测试）。brief 的面板与两个按钮所依赖的 composer 槽属**待核实的外部契约**，本仓无先例可抄，须在 design 里以宿主能力面为证据落定。

---

## 7. 一页纸引用清单（给 design 直接抄路径）

| 需要的形态 | 直接读 |
| --- | --- |
| 纯 client 包最小形态 | `packages/dsh-ui-plus/{package.json,cordis.patch.yml,tsconfig*.json,tsdown.config.ts,vitest.config.ts}` |
| 全六面形态（路由/命令/工具） | `packages/dsh-git-worktree/src/{index.ts,routes/,tools/,commands/}` |
| 配置四咬合 | `packages/dsh-ui-plus/src/shared/config.ts` + `src/behaviors/config.ts` + `src/index.ts` + `src/client/{index.ts,settings/*}` |
| 多键 schema + 开关订阅 | `packages/dsh-git-worktree/src/behaviors/config.ts:48-54` + `src/client/components/settings/switches.ts:42` |
| 开关行组件 | `packages/dsh-open-in-editor/src/client/components/settings/open-in-editor-settings-card.tsx:326-363` |
| 选择行组件 | `packages/dsh-cost-panel/src/client/components/settings/cost-panel-settings-card.tsx:149-165` |
| 原子写 + 损坏处理 | `packages/dsh-git-worktree/src/behaviors/manager.ts:202-244` |
| host 路由注册 + 守卫 | `packages/dsh-git-worktree/src/index.ts:200-257` + `src/routes/shared/route-face.ts:92-130` |
| client 调 host | `packages/dsh-git-worktree/src/client/behaviors/worktree-api.ts:36-37` |
| 徽章 / 槽挂摘 | `packages/dsh-git-worktree/src/client/index.ts:384-418` + `src/client/components/badge/worktree-badge.tsx:68` |
| 版本五处 | `packages/dsh-ui-plus/{package.json:3,src/version.ts:14,tests/version.spec.ts:17-27,README.md:3}` + `docs/limits/ui-plus.md:3` |
| 门禁九项 | `scripts/lib/gates.mjs:14-25` + `scripts/check-all.mjs:49-68` |
