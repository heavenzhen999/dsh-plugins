# 6.4 文档与静态门禁收口 — 实现报告

## 结论

`STATUS: READY_FOR_REVIEW`。本特性引入的四项静态门禁红已按条款定点修复，包 README 重写为「九配置项 + 宿主判定 / 客户端播放 / 系统通知」架构，design.md 的 File Structure Plan 与 Modified Files 补齐实际新增与迁移文件，未跟踪的 `.research/` 已移出仓库。`pnpm check:all` 15/15 通过（`RC=0`）。本任务无新行为，未改 `tasks.md`，未提交。

## 一、任务与边界

- 任务：`tasks.md` 6.4「文档与静态门禁收口」，`_Boundary: Docs, Shared Config, Shared Types_`，依赖 5.2、6.1，关联需求 7.1 / 7.6。
- 范围外：任务勾选（控制器负责）、提交、任何新行为或无关重构。

## 二、改动清单（按门禁红分项）

### 1）`src/shared/config.ts` 值导出收窄为 `ENTRY_ID` / `CONFIG_DEFAULTS`

- 删除 `REPEAT_INTERVAL_MINUTES`，文件只留按序两个值导出；类型导入只保留 `ConfigValues`。
- 常量迁入 `src/shared/fields.ts`：它就是 `repeatIntervalMinutes` 这个 `select` 字段的取值域，与字段单表同文件同源；站内无 `shared/options.ts` 先例，不为此单开常量模块（`src/shared/` 允许平铺 `*.ts`）。
- 导入同步：`fields.ts` 自身；`tests/shared/config.spec.ts`、`tests/host/behaviors/config.spec.ts` 改为从 `fields.ts` 取该常量。
- 值与语义零变化（仍 `[0, 5, 10, 15, 30]`），host schema 的枚举约束与测试同源断言不变。

### 2）`src/shared/types/config.ts` 只留 `ConfigValues` / `Config` 两个接口

- `RepeatIntervalMinutes` 迁入 `src/shared/types/domain.ts`（领域纯类型文件），`src/shared/types/index.ts` 具名再导出。
- `types/config.ts` 自身改为纯类型导入 `RepeatIntervalMinutes`，按 `ConfigValues → Config` 顺序不变，字段键集合不变。
- 导入同步：`shared/fields.ts`、`host/behaviors/reminder-engine.ts`、`client/components/settings/settings-card.tsx`。
- 未新增文件。

### 3）`packages/dsh-plugin-shared/README.md` 使用方清单

- `createRouteErrorWriter`、`guardRoute` 两行补 `dsh-session-notification`；`SettingsResetButton` 由「无」改为 `dsh-session-notification`（对应三条 `R-PKG-SHARED-USAGE`）。

### 4）未跟踪 `.research/` 移出仓库

- 已用复制后删除原目录的方式移到 `/tmp/dsh-session-notification-research-20261230/`，三份文件（`misc-plugins.md`、`push-plugins.md`、`sound-plugins.md`）完整保留；仓库内不再有该目录，`R-REPO-LAYOUT` 红消失。

### 5）包 README 重写（中文 / 英文同步）

- `README.md`、`README.en.md`：定位段改为「宿主统一判定，页面只播放与通知」；「功能」补多页面只响一次、等待后台任务（30 秒超时）/ 等待子 Agent、未处理重复提醒、系统提醒（桌面系统通知 / Web 浏览器通知、点击回会话、无页面连接或页内发送失败时回退宿主原生通知）、多组静音时段（跨 00:00、不补发）；「配置」表格扩为九项并给九键 yaml 样例，补草稿保存与静音时段行内校验；「其他」补宿主判定与客户端播放 / 通知分工、两条 `/host` 端点与事件流回环限定。
- 删除「只做声音 / 不产生系统通知」的旧定位表述（与实现相反）。
- 保持 `R-DOCS-README-PLUGIN-FILE` 骨架（安装 / 功能 / 配置 / 其他）；`R-DOCS-BILINGUAL` 只比较两份文件的块级结构与节点标签（标题层级、列表层级与项数、表格行列数、代码块语言与文本），不比较标题文本，因此英文侧标题与正文保持英文。

### 6）`design.md` 同步

- Directory Structure：补 `src/shared/config-runtime.ts`、`src/host/behaviors/event-stream.ts`、`src/client/components/settings/quiet-hours-editor.module.css`；`shared/types/` 展开为 `config.ts`（只留两接口）/`domain.ts`（迁入取值域类型）/`index.ts`（再导出）；测试树按实际文件重写（补 `system-notifier.spec.ts`、`host-playback-notification.spec.ts`、`shared/{config,quiet-hours,reminder-types}.spec.ts`、`copy-audit` 与 `client-inject` 修改项）。
- Modified Files：补配置运行期、事件流写端、静音时段编辑器与样式的条目；`shared/config.ts`、`fields.ts`、`types/*` 条目写明常量与类型的落点；README 条目改为「九配置项 + 宿主判定 / 播放 / 系统通知架构重写」；补 `packages/dsh-plugin-shared/README.md` 使用方清单条目。
- 全部用仓内相对路径，未引入本机绝对路径。

### 7）项目内文档一致性

- `docs/projects/internal-contracts/session-notification.md` §5 共用面清单同步：`REPEAT_INTERVAL_MINUTES` 归 `fields.ts`，`types/` 三文件职责写明。

### 8）格式化

- `pnpm fmt` 修掉 6 个文件：4 个本任务改动文件 + 2 个既有未格式化文件（`tests/client/behaviors/notification-bridge.spec.ts`、`tests/host/behaviors/reminder-engine.spec.ts`，纯格式、无行为改动）；`pnpm fmt:check` 通过。

## 三、验证证据

| 项 | 命令 | 结果 |
| --- | --- | --- |
| 修复前红点 | `check:code` / `check:pkg` / `check:repo` | 各 `RC=1`，7 条报警（见 `task-back/impl-6.4-precheck.log`） |
| 修复后静态门禁 | `check:code` / `check:pkg` / `check:docs` / `check:repo` | 各 `RC=0` |
| 包测试 | `pnpm -C packages/dsh-session-notification test` | 24 files / 451 tests passed |
| 类型 | `pnpm -C packages/dsh-session-notification typecheck` | `RC=0` |
| 格式化 | `pnpm fmt:check` | `RC=0` |
| 全量门禁 | `pnpm check:all` | `RC=0`，15/15 ok（lint、fmt:check、check:repo、check:pkg、check:code、check:docs、check:test、check:host、check:client、check:config、check:gov、check:rule-cases、typecheck、test、build） |

全量日志：`task-back/impl-6.4-check-all.log`（末行为 `check:all 通过（15 项）`；其中本包 `Test Files 24 passed / Tests 451 passed`）。round 1 整改后的重跑结果见 §五。

## 四、注意点

- 常量落点选 `shared/fields.ts` 而非新建 `shared/options.ts`：取值域即该下拉字段的元数据，同文件避免单一常量模块；已在 design.md 记明。
- README 只对有回环信任围栏的事件流端点写「只接受本机回环请求」，语音路由无该围栏，故未把两条端点都写成回环限定。
- 两个既有未格式化测试文件被 `pnpm fmt` 一并整理，属任务允许的「既有未格式化文件格式化」，无行为改动。

## 五、round 1 整改（评审 REJECTED 后）

评审四条逐条处置：

1. `README.en.md` 六个标题还原为英文：`## Installation` / `### Local mode` / `### npm mode` / `## Features` / `## Configuration` / `## Other`；英文正文未动。
2. 中英 README「系统提醒」条补宿主原生回退：无 `role=notify` 页面连接或向页面发送失败时转宿主原生通知（Electron 通知优先，其后 macOS / Linux / Windows 命令桥）；两者都不可用或通知权限缺失时静默跳过、不影响声音，并写明页面全部关闭时的系统提醒就走这条回退路径。口径与 `src/host/behaviors/system-notifier.ts` 的模块说明一致（客户端优先 → 原生回退 → 失败静默）。
3. 删除 §二 第 5 项里 `R-DOCS-BILINGUAL`「同标题」的误述，改为规则实际口径：只比较块级结构与节点标签（标题层级、列表层级与项数、表格行列数、代码块语言与文本），不比较标题文本。
4. 重跑定向校验与全量门禁：

| 命令 | 结果 |
| --- | --- |
| `pnpm check:docs` | `RC=0`（`check:docs通过（扫描 12 项）`） |
| `pnpm fmt:check` | `RC=0`（`All matched files use the correct format.`） |
| `pnpm check:all` | `RC=0`，15/15 ok（本包 `Test Files 24 passed / Tests 451 passed`） |

整改后日志：`task-back/impl-6.4-remediation-checks.log`（docs + fmt，两段 RC 均 0）、`task-back/impl-6.4-check-all.log`（全量，已由本轮重跑覆盖）。
