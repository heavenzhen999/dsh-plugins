RC=0 | 失败清单=无

# 特性级校验（任务 4.1）

- 验证命令：`pnpm check:all`（一次全量，15/15 项通过；原始输出 `task-back/validate-full.log`）；`pnpm smoke` 因当前环境/仓库外部 `dsh` 启动脚本路径问题未通过（见下），不计为通过。
- 代码状态：提交 `44fe809`（任务 3.2）后仅同步 `design.md` 文件路径/接口名口径，未再运行代码改动；包测试 33 文件 / 759 用例通过，`check:all` 的 lint、fmt、repo、pkg、code、docs、test、host、client、config、gov、rule-cases、typecheck、test、build 全部通过。
- 结论：**MANUAL_VERIFY_REQUIRED**。自动化实现、包测试、全量门禁与静态设计对齐均通过；真实 DSH 桌面端/网页端界面验证（含 K1 键盘焦点与 K2 原生右键菜单）仍按 `host-verification-result.md` 待人工验证，且当前环境 `pnpm smoke` 不可用，不能宣称运行时启动已通过。未满足实现的需求 ID：无；待环境验证项见下。

## 需求覆盖矩阵

| 需求 | 实现落点 | 测试/验证落点 | 结果 |
| --- | --- | --- | --- |
| 1.1 | `src/shared/types/clip-anchor.ts`、`src/shared/config.ts`、`src/host/behaviors/config.ts` | `tests/host/behaviors/config.spec.ts`、`tests/client/components/settings/fields.spec.ts` | 满足 |
| 1.2 | `src/client/components/settings/settings-card.tsx`、`fields.ts`、i18n | `tests/client/components/settings/settings-card.spec.tsx`、`fields.spec.ts` | 满足 |
| 1.3 | `settings-card.tsx` 单字段复位 | `settings-card.spec.tsx` | 满足 |
| 1.4 | `src/client/index.ts` scope 订阅与门控 | `tests/index.spec.ts` | 满足 |
| 1.5 | `src/shared/config.ts` 默认值、`switches.ts`/`fields.ts` 引用 | `config.spec.ts`、`switches.spec.ts`、`fields.spec.ts` | 满足 |
| 2.1 | `src/client/index.ts` 按环境挂载剪藏入口 | `tests/index.spec.ts` | 满足（真实宿主待验证） |
| 2.2 | `src/client/index.ts` 门控卸载 | `tests/index.spec.ts` | 满足 |
| 2.3 | `src/client/index.ts` 门控重挂 | `tests/index.spec.ts` | 满足 |
| 2.4 | `src/client/components/settings/switches.ts`、`src/client/index.ts` 独立开关 | `switches.spec.ts`、`tests/index.spec.ts` | 满足 |
| 2.5 | `src/client/index.ts`、`clip-interaction.ts`、`clip-action.ts` 开关关闭保护 | `tests/index.spec.ts`、`clip-action.spec.ts` | 满足 |
| 3.1 | `src/client/components/panels/clip-interaction.ts`、`prompt-hub-clip-action.tsx` | `clip-interaction.spec.ts`、`prompt-hub-clip-action.spec.tsx`、`tests/index.spec.ts` | 满足（真实宿主待验证） |
| 3.2 | `prompt-hub-clip-action.tsx` 点击建档、`clip-action-capture.ts` 复用 | `prompt-hub-clip-action.spec.tsx`、`clip-action.spec.tsx`、`tests/index.spec.ts` | 满足 |
| 3.3 | `prompt-hub-clip-action.tsx` 成功清理与关闭、`tests/index.spec.ts` 唯一收尾 | `prompt-hub-clip-action.spec.tsx`、`tests/index.spec.ts` | 满足 |
| 3.4 | `clip-action-capture.ts` `ClipTextSelection`、`src/client/index.ts` `role: null` | `tests/index.spec.ts` | 满足 |
| 3.5 | `clip-interaction.ts` 触发/选区守卫 | `clip-interaction.spec.ts` | 满足 |
| 3.6 | `prompt-hub-clip-action.tsx` 点击守卫 + 宿主 surface 关闭语义 | `prompt-hub-clip-action.spec.tsx`、`clip-interaction.spec.ts` | 满足（宿主 Esc/外点待真实宿主验证） |
| 3.7 | `src/client/behaviors/environment.ts`、`src/client/index.ts` 分流 | `environment.spec.ts`、`tests/index.spec.ts` | 满足 |
| 3.8 | `clip-interaction.ts` 与 `src/client/index.ts` 可选服务 fail-open | `clip-interaction.spec.ts`、`tests/index.spec.ts` | 满足 |
| 4.1 | `clip-action-capture.ts`、`clip-action.ts`、`src/client/index.ts` 网页挂载 | `clip-action.spec.ts` / `.spec.tsx`、`tests/index.spec.ts` | 满足 |
| 4.2 | `src/client/components/panels/clip-action.ts` `positionOf` 四向与渲染测量 | `clip-action.spec.ts` | 满足 |
| 4.3 | `clip-action.ts` 对侧回退与视口夹取 | `clip-action.spec.ts` | 满足 |
| 4.4 | `clip-action.ts` `getDirection`、`src/client/index.ts` scope 重算 | `clip-action.spec.ts`、`tests/index.spec.ts` | 满足（真实宿主待验证） |
| 4.5 | `src/shared/clip-anchor.ts` 守卫、`switches.ts` 回落 | `switches.spec.ts`、`environment.spec.ts` | 满足 |
| 4.6 | `src/client/index.ts` 仅桌面注册交互 | `tests/index.spec.ts` | 满足（真实宿主待验证） |
| 4.7 | `clip-action.ts` 既有选区排除与挂载条件 | `clip-action.spec.ts` | 满足 |
| 5.1 | `fields.ts`、`settings-card.tsx` 三字段两端渲染 | `fields.spec.ts`、`settings-card.spec.tsx`、`register-render.spec.ts` | 满足（真实宿主待验证） |
| 5.2 | `switches.ts`、`environment.ts`、`src/client/index.ts` 桌面行为边界 | `switches.spec.ts`、`environment.spec.ts`、`tests/index.spec.ts` | 满足（真实宿主待验证） |
| 5.3 | `switches.ts`、`src/client/index.ts`、`clip-action.ts` 网页三项生效 | `switches.spec.ts`、`clip-action.spec.ts`、`tests/index.spec.ts` | 满足（真实宿主待验证） |
| 5.4 | `src/shared/types/config.ts`、`fields.ts` 固定三项字段 | `config.spec.ts`、`fields.spec.ts` | 满足 |
| 6.1 | 既有按钮/浮层/面板代码未改语义 | `tests/index.spec.ts`、既有 `tests/client/behaviors/*` 与面板测试 | 满足（真实宿主回归待验证） |
| 6.2 | `clip-action-capture.ts`、`store`/`api` 既有行为未改 | `clip-action.spec.ts(x)`、既有存储/路由测试 | 满足 |
| 6.3 | `src/client/i18n/index.ts` zh/en 新键 | `locales.spec.ts`、`settings-card.spec.tsx`、`prompt-hub-clip-action.spec.tsx` | 满足 |
| 6.4 | `docs/limits/prompt-hub.md`、两包 README、内部契约与共享使用方清单 | `check:all` 的 `check:docs`/`check:repo`；`host-verification-result.md` | 满足（K1/K2 保持待人工验证） |

## 跨任务一致性

- 配置默认值、枚举与守卫单出处；`ConfigValues`、host schema、`FIELDS` 与读取面键集一致，缺失/非法值回落默认。
- 桌面与网页路径在组合根互斥；提示词按钮与剪藏入口开关分别门控；方向热更新走 scope 重算。
- 桌面端成功收尾唯一归属 `PromptHubClipAction`（桌面 capture 传 no-op），网页端既有 capture 收尾，无双重清理。
- 旧出口 `readButtonSwitches` / `registerClipAction` 已移除，包内无残留引用；共享 README/内部契约使用方与实际 import 等集一致（3.2 验证通过 `check:all`）。
- 3.2 为满足共享配置面与 disposer 门禁，将方向常量/类型拆到 `shared/clip-anchor.ts` / `shared/types/clip-anchor.ts`，并将桌面注册函数命名为 `mountDesktopClipInteraction`；设计文档已同步该口径，行为契约未变。

## 设计端到端对齐

- `design.md` 的 PromptHubConfig、ConfigReader、SettingsCard/FIELDS、EnvironmentProbe、DesktopClipInteraction、PromptHubClipAction、WebClipEntry/ClipPosition/ClipCapture、ClientCompositionRoot 在代码中均有落点。
- 契约与测试映射见上表；门禁机械命名/文件拆分已同步 design，不留下与代码矛盾的设计表述。

## 未完成/待验证项

- 真实宿主界面验证未运行：`task-back/host-verification-result.md` 中 S1–S5、D1–D8、W1–W7、G1–G3 及 K1/K2 均为 `MANUAL_VERIFY_PENDING`；当前环境无法加载 worktree 构建到实际 DSH 桌面端/网页端。
- `pnpm smoke` 未通过：缺少 dsh CLI 时先报 ENOENT；PATH 修正后因既有 `scripts/base/install/shared.mjs` 的 `REPO_ROOT` 路径解析指向 `scripts/packages` 而失败（与本次 feature 改动无关，未修改该外部脚本）。因此不能把运行时冒烟写成通过。
- `pnpm check:all` 全量 15 项已通过；包测试 33 files/759 tests 通过；构建通过。

0
