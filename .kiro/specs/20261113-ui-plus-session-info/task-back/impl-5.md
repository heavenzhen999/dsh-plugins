---
STATUS: READY_FOR_REVIEW
TASK: 5 升版到 0.5.0 并同步文档口径（跨边界集成票）
RC: 0
EVIDENCE: .kiro/specs/20261113-ui-plus-session-info/task-back/impl-5.log
---

## 变更摘要

- 版本 lockstep 五处同值 0.5.0：`package.json:3`（真源）、`src/version.ts:14`（常量）、`tests/version.spec.ts:27`（断言）、`README.md:3` 与 `docs/limits/ui-plus.md:3`（两份文档的**当前版本行**，沿革行未动）。
- 样式表头部版本注释同步：`ui-plus.module.css:1` 改为 `v0.5.0`；`badge.module.css:1` 补上 `v0.5.0`（该文件此前无版本注释）。
- 包 README 就地重写「会话头徽章」「配置」两节：单枚模型徽章（provider / 模型 / 思考等级三段，复制两行 label 行 + id 行），配置面改为「三值 `modelBadge` + `enabled` 总开关」，session id 徽章与两个布尔徽章键的现状描述整段删除。
- 限制文档：配置面口径改为「一个三值显示方式加总开关」并删掉 session id 徽章条目；「模型目录服务 `ctx.modelDirectories` 快照」登记为非公开依赖契约（新增一行）。
- 根 README 按包表里 `packages/dsh-ui-plus` 包名锚点改本包描述（单枚模型徽章 + 两行复制 + 三值显示方式），未写行号；oxfmt 因此重排了该表列宽。
- 两处必改：① 旧布尔键的现状描述已改三值口径，且旧键字面量已从 `packages` / `docs` 全部移除（下线键名登记在 §2，避免判据误红）；② `badge.module.css` 头部在 4.2 时已无 session id 徽章现状陈述（本票实核包内 `src` 零命中），故只补版本注释、无残句可改。
- 源码面唯一改动：`src/client/i18n/index.ts` 与 `tests/client/i18n/locales.spec.ts` 的 locale 键名字符串 `settings.showModelBadge.label|description` → `settings.modelBadge.label|description`（纯键名字面量；取值、文案、组件读取路径 `KEY.*` 均未变，用例数不变）。
- **整改（评审后）**：① 恢复被删的 v0.1.0 沿革——`README.md:98` 的「废弃键」段改为「下线陈述 + 沿革」两句，沿革仍写 v0.1.0 只有 `enabled`、v0.4.0 增列两个布尔开关，但不复述旧键字面量，零命中判据维持；② 恢复 `title` / `aria-label` 细节——新增「复制按钮的提示与播报」一条（`README.md:78`），写明两者都取展示行、播报位是 1×1 sr-only 的 `role="status"` + `aria-live="polite"`。③ limits 文档无「版本点清单」段（全仓 `docs/limits/*.md` 均无该段），故该条不适用，未新增结构；徽章样式表点位登记在本回执 §1。
- 实跑：test 191 例全过（基线同数）、build RC=0、10 文件 oxfmt check 通过、oxlint 0 warning 0 error、两条 grep 判据均 RC=1 零命中。详见 `impl-5.log`。

## 证据明细

### 1. 版本值 — 五处 + 两处注释，全部 0.5.0

| 点位 | 现值 | 角色 |
|---|---|---|
| `packages/dsh-ui-plus/package.json:3` | `"version": "0.5.0"` | lockstep 唯一真源 |
| `packages/dsh-ui-plus/src/version.ts:14` | `definePluginVersion(PLUGIN_NAME, '0.5.0')` | 常量跟随 |
| `packages/dsh-ui-plus/tests/version.spec.ts:27` | `toBe('0.5.0')` | 断言跟随 |
| `packages/dsh-ui-plus/README.md:3` | `> 当前版本：**v0.5.0**` | 包 README 当前版本行 |
| `docs/limits/ui-plus.md:3` | `> 对应当前版本：**v0.5.0**` | 限制文档当前版本行 |
| `packages/dsh-ui-plus/src/client/behaviors/ui-plus.module.css:1` | `/* dsh-ui-plus v0.5.0 —— …` | 样式表头部注释 |
| `packages/dsh-ui-plus/src/client/components/badge/badge.module.css:1` | `/* dsh-ui-plus v0.5.0 —— …` | 徽章样式表头部注释（本票新增） |

跟随关系仍由用例机械咬住（`version.spec.ts:18` 走 `assertVersionMatchesPackageJson`，`:19` 再 `toBe(pkg.version)`），不存在只改注释的通过路径。两份文档已无 `v0.4.0` 的**当前版本**口径；包 README `:98` 仍出现 v0.4.0，但那是旧键下线陈述与 v0.1.0 沿革（历史刻度，不承担当前值判定，且不含旧键字面量），`历史计划归档` 未触碰。

### 2. 零命中判据 — 两条均零命中，`lib/` 不计入

```
$ grep -rn '0\.4\.0' packages/dsh-ui-plus/src packages/dsh-ui-plus/tests packages/dsh-ui-plus/package.json
（无输出）GREP_RC=1

$ grep -rn 'showModelBadge\|showSessionIdBadge' packages docs
（无输出）GREP_RC=1
```

- `packages/dsh-ui-plus/lib/**` 是 `packages/dsh-ui-plus/.gitignore:2` 忽略的构建产物（`git ls-files` 计数 0）。本票已重跑 `build` 使其实体同步，故**照票面的字面命令**也零命中，无需 --exclude。
- 旧键登记（供人读核验）：v0.4.0 引入两个布尔徽章键 `showModelBadge`（模型徽章）与 `showSessionIdBadge`（session id 徽章）；v0.5.0 起前者由三值 `modelBadge`（`always` / `mainOnly` / `never`，默认 `always`）取代、后者随 session id 徽章删除，本包只读 `enabled` 与 `modelBadge`。README「废弃键」行按此写下线陈述，但不再复述旧键拼写——否则该行本身就是 `packages` 内的判据命中。旧键名字在此留档，涉及迁移时可据此比对。
- `历史计划归档` 本次零命中（无需改历史），历史计划文件未触碰。

### 3. 文档口径改写面（逐文件对账）

**包 README（`packages/dsh-ui-plus/README.md`）**
- 首段：`会话头模型 / session id 徽章 + 一张设置卡（三行开关）` → `会话头模型徽章 + 一张设置卡（两行：显示方式三选一 + 总开关）`；同段「挂两枚徽章」改为「挂**一枚模型徽章**」并补三段与两行复制口径、点明 session id 徽章已下线。
- 「总控」行：末句由「逐项开关只存在于两枚会话头徽章上」改为「徽章侧同样只有一个三值显示方式与 `enabled` 总开关」。
- 「会话头徽章」节：单枚徽章说明 + 能力表（展示 / 复制 / 反馈三行），删掉 `session-id-badge` 行；保留 provider 显示名真源与兜底链口径，新增「目录晚到自愈」「session id 徽章已下线」两条。
- 「配置」节：卡内两行说明 + 字段表（`modelBadge` 三值、`enabled`）替换原三键表；`settings.yaml` 示例改 `modelBadge: always`；「废弃键」行重写为下线陈述。

**限制文档（`docs/limits/ui-plus.md`）**
- `:24`（已知功能缺口）改为「徽章侧同样只有『一个三值显示方式 + 总开关』……session id 徽章与它的布尔键已下线」，删掉 `showModelBadge` / `showSessionIdBadge` 两枚开关的说法。
- `:18`（会话头槽 props 形状）删掉「`sessionId` 缺失时 session id 徽章同样不渲染」这半句，其余口径不动。
- 新增「模型目录服务 `ctx.modelDirectories` 的会话目录快照」一行：登记为**非公开依赖契约**（`ctx.inject(['modelDirectories'])` + `directoryFor(sessionId).store`；形状 `groups` → 模型 → 思考等级），失效表现写明「服务被裁剪 → 徽章不挂；字段漂移 → 退回 provider 兜底名 + 模型标识 + 大写等级，不抛错不打日志」。

**根 README（`README.md`）**
- 以包表里的 `packages/dsh-ui-plus` 包名锚点定位本包行（未用行号），描述改为「纯运行时样式注入：展开态侧边栏收紧垂直占用 + 会话头**一枚**模型徽章（provider / 模型 / 思考等级三段，可复制两行；显示方式三值 + 总开关，配置走「Heaven 插件」Tab）」。oxfmt 随之重排该表列宽，其余行文字未变。

### 4. locale 键名改动 — 纯字面量，行为不变量

`src/client/i18n/index.ts` 的 `KEY.modelBadgeLabel` / `KEY.modelBadgeDescription` 的**值**由 `settings.showModelBadge.label` / `.description` 改为 `settings.modelBadge.label` / `.description`。这是字典内部的键名字符串：

- 组件读取走 `t(KEY.modelBadgeLabel)`（`ui-plus-settings-card.tsx:80,89`），常量名未变，取值与中英文文案逐字未变；
- 键集仍由 `satisfies Record<UiPlusKey, string>` 编译期锁，`locales.spec.ts` 的 `SESSION_INFO_KEYS` 字面量清单同步改两行；
- 用例数不变（191 → 191），无断言放宽。

### 5. 实跑（命令与输出全文见 `impl-5.log`）

| 检查 | 命令 | 结果 |
|---|---|---|
| 构建 | `pnpm -C packages/dsh-ui-plus build` | `BUILD_RC=0` |
| 单测 | `pnpm -C packages/dsh-ui-plus test -- --maxWorkers=1` | `TEST_RC=0`，`Test Files 13 passed`、`Tests 191 passed`（整改后复跑同一结果） |
| 格式 | `npx oxfmt --check`（10 个改动文件） | `FMT_RC=0`，`All matched files use the correct format.` |
| 静态检查 | `npx oxlint --config .oxlintrc.json --deny-warnings`（4 个改动 .ts） | `LINT_RC=0`，`Found 0 warnings and 0 errors.` |

失败条数：0。`test` 的 stderr 里有既有 `act(...)` 警告（模型徽章异步取值用例，先于本票存在），不影响 RC 与用例数。

### 6. 边界与未越界

- `git status --porcelain -uall` 只有 10 个 `M`：根 README、`docs/limits/ui-plus.md`、包 README、`package.json`、两份 `.module.css`、`i18n/index.ts`、`version.ts`、两份 spec。无新增/删除文件（`.tmpbase` 基准比对目录已清除）。
- 未改：`tasks.md`、`历史计划归档`、`src/client/components/badge/*.tsx`、`src/client/index.ts`、`src/client/components/settings/**`、`src/shared/config.ts`、`src/behaviors/config.ts`、`cordis.patch.yml`——实现逻辑（徽章、入口、配置面、设置卡行为）一律未动。
- 既有 191 条用例不增不减、无 `skip` / 放宽（`it.skipIf` 属原样式探针，未触碰）。

### 7. 披露：`docs/limits/ui-plus.md` 的格式面

该文件在 HEAD 时已是 `oxfmt --check` 不通过的（用 HEAD 版内容复跑确认，非本票引入）。本票既已改写其配置面与契约表，就一并让该文件通过 `oxfmt --check`，因此 diff 里含表列宽重排等纯格式行；文字内容只落在 §3 列出的三处。`fmt:check` 门禁只覆盖 `packages` / `scripts`，此举不影响门禁口径。

### 8. 整改记录（评审意见逐条）

| 评审项 | 处置 | 证据 |
|---|---|---|
| ① 沿革被删 | **已恢复**：`README.md:98` 的「废弃键」段改为「下线陈述 + 沿革」两句——仍写 v0.1.0 只有 `enabled`、v0.4.0 增列两个布尔开关，但不复述旧键字面量，`grep -rn 'showModelBadge\|showSessionIdBadge' packages docs` 仍 `RC=1` | `impl-5.log` §2 |
| ② `title` / `aria-label` 细节被删 | **已恢复**：新增 `README.md:78`「复制按钮的提示与播报」一条——两者都取徽章展示行（三段单行，不是两行复制文本）；播报位是 1×1 sr-only 的 `role="status"` + `aria-live="polite"`，对辅助技术可见且不挤进单行布局（与 `model-badge.tsx` 的 `title={line}` / `aria-label={line}`、`badge.module.css` 的 sr-only 规则一致） | 本回执 §3、§4 |
| ③ 徽章样式表进 limits 的版本点清单 | **不适用**：`docs/limits/ui-plus.md` 没有「版本点清单」段（`grep -rn '版本点\|lockstep' docs/limits/*.md` 零命中），新增该结构超出本票「只改版本与文档口径面」的边界，故不新建；`badge.module.css:1` 的 `v0.5.0` 已登记在本回执 §1 的 lockstep 表内 | §1 |
