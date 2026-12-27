# Brief: 20261215-config-page-form-revision

## Problem

01 / 02 / 03 三屏的配置节与 2026-12-15 修订后的稿面不一致，且存在冗余入口：

- 01（figma-mcp）：「使用前置」实现里排在「测试」上方，而稿面要求它压在表单最下面；「测试」区仍是「按钮行 + 独立状态徽章行」，稿面已改为 00 的操作行形态。
- 02（open-design-mcp）：配置节仍保留可编辑的「配置 JSON」整段与手动「同步」入口，而新稿删除了这段与「同步」，并改为测试/保存时自动读取最新配置；测试区形态同 01。
- 03（session-notification）：音量是数字输入 + `0 – 100。` 说明 + 一条独立的「试听」行动行，新稿改为滑块、去掉说明与独立试听行。

对使用者而言，痛点是操作路径与稿面不符、02 多出手动同步与手改配置的步骤，以及 03 的输入方式笨重。

## Current State

- **稿面（已定稿）**：Open Design 项目 `dsh-plugins`（`~/Workspaces/open-design-workspace/dsh-plugins`）里 01 / 02 / 03 三屏已按新口径改完（01 run `99fc3876…` + 两次整改；02 run `d0de9cda…`、`064d4f93…`；03 run `0cb48c86…`、`12ab200c…`），共用层部件 `.cfg-action-row.is-split` 与 `.slider` 已存在；`screens.md` 第 01 / 02 / 03 行的状态列已补记。
- **实现（现状）**：
  - 01：配置节仍是「启用 → 测试按钮行 → 独立状态徽章行 → 使用前置 → 保存」；「使用前置」在测试上方。
  - 02：配置节仍是「配置 JSON 可编辑块（textarea + 恢复默认 + 说明 + 端点读数）→ 启用 → 测试按钮行 → 独立状态徽章行 → 保存」；有手动「同步」入口。
  - 03：音量是 `type="number"` 输入 + `0 – 100。` 说明 + 一条「试听」行动行；完成 / 提问 / 授权三行是开关 + 「试听 / 上传」。
- **既有 spec 对照**：`20261214-config-page-design-alignment` 的需求 4 / 5 / 7 与本轮新稿冲突（需求 5 要求「按钮在行首、说明在行尾、结果在下方」；需求 7 要求音量草稿可「试听」），设计稿已推翻这些口径。

## Desired Outcome

- 01 / 02 的测试区都是 00 的操作行形态：左侧「连接测试」标题 + `dot` 状态句（未测试 / 测试中 / 已连接 / 失败），右侧「测试」按钮；不再有独立的「状态未知」徽章行。
- 01：「使用前置」块在配置表单最下面（状态之后、保存之前）。
- 02：配置节只剩「启用」开关 + 「连接测试」操作行 + 「保存」；无「配置 JSON」可编辑块、无「同步」按钮、无对应说明；`恢复默认` 只剩「启用」一项；测试与保存都自动取最新配置（每次重新读取 Open Design 的安装信息），读取失败当场在状态行报错、不沿用旧值。
- 03：音量改为滑块（共用 `.slider` 形态，带 `80%` 读数），无 `0 – 100。` 说明，无独立「试听」行动行；完成 / 提问 / 授权三行保持（开关 + 试听 / 上传），不补说明句。
- 三屏的实现与已批准稿面一致，且不破坏既有已通过的页。

## Approach

**单份 spec，覆盖 01 / 02 / 03 三屏的形态对齐 + 02 的配置自动读取行为。** 理由：三屏同属「配置页表单」一个领域，改动面相邻（共享层部件 + 三个包的配置卡 + 02 的配置读取链），合并一份可以一次把共享层契约与三个消费包对齐，避免两份 spec 重复声明同一批共享文件；02 的行为改动与形态改动落在同一套配置节流程里，拆开审计成本更高。

稿面已在设计项目中定稿，ui-design 门走「核验已有稿子并反查屏清单、行为与异常态」的路径，不重新出稿。

## Scope

- **In**：01：使用前置块的顺序、测试区改为操作行（四态）、删独立状态徽章行；02：测试区改为操作行、删配置 JSON 整段与同步入口、删对应说明与端点读数、恢复默认只剩启用、测试/保存时重新读取最新配置并在读取失败时当场报错；03：音量改滑块、删说明句、删独立试听行；三包对应的测试与文档（README / limits / screens.md 对应行）；共享层若有部件契约调整（动作行、字段行、滑块）。
- **Out**：稿面生成（已在设计项目完成）；其余五屏（04 / 06 / 07 / 08 / 09）的配置页；宿主自身样式（`SettingsForm` 间距等上游问题）；像素级视觉回归与截图比对；需求 12（八包展示名与描述元数据，仍挂在 `20261214-config-page-design-alignment` 的 3.5，规则面另开 spec）；README 展示名以外的包描述改动。

## Boundary Candidates

- **共享层部件契约**：动作行（标题 / 描述行状态 / 按钮在右）与字段行的滑块形态，是否由 `dsh-plugin-shared` 统一承载。
- **三个包的配置卡**：figma-mcp / open-design-mcp / session-notification 各自的表单结构与顺序。
- **open-design-mcp 的配置来源**：安装信息读取链、测试链、保存链三处的「取最新配置」语义与失败处理。
- **稿面与实现的一致性记录**：`screens.md`、`ui-design.md` 的屏清单与实现落点。

## Out of Boundary

- 需求 12 的包展示元数据（locale 导出 / files 条目）与 `R-1-CM-RT-2` / `R-1-CM-RT-10` 的规则面冲突。
- 其余五个插件页的配置节形态与行为。
- 宿主 `SettingsForm` / `fields.module.css` 的上游样式。
- 设计稿的再生成与再评审（稿面已由用户确认）。

## Upstream / Downstream

- **Upstream**：`dsh-plugin-shared` 的 `ActionRow` / `SettingsFieldRow` / `PluginConfigPage` 既有实现；宿主 `SettingsForm` 与 `fields.module.css`；`dsh-open-design-mcp` 现有的「自动检测 / 安装信息读取」实现（`src/behaviors/autodetect.ts` 等）；已批准的稿面 00 底座与 01 / 02 / 03 最新稿。
- **Downstream**：若 02 的「测试/保存自动取最新配置」链定型，后续其它插件若要自动读取本机安装信息可复用该模式。

## Existing Spec Touchpoints

- **Extends**：无（本 spec 是新边界）。
- **Adjacent / Overrides**：`20261214-config-page-design-alignment` 的需求 4 / 5 / 7 与稿面 01 / 02 / 03 的相关条目（该 spec 已在 feat 分支收口）；本轮新口径由本 spec 的 design 在 Overrides 一节显式声明推翻，避免双口径。
- **Adjacent**：`20261207-figma-two-level`（figma 页一级形态）不动；`20261214-config-page-design-alignment` 的其余需求保持。

## Constraints

- 设计稿以 Open Design 项目 `dsh-plugins` 的 01 / 02 / 03 最新产物为准（01 `assets/reports/_/01-figma-mcp-test-row.md`、02 `assets/reports/_/02-open-design-mcp-test-row.md` 与 `02-open-design-mcp-drop-json.md`、03 `assets/reports/_/03-session-notification-volume-slider.md`）。
- 02 的行为语义由用户确认：**每次「测试」与「保存」都重新读取 Open Design 的最新安装信息/配置**；读取失败当场在状态行报错，不沿用旧值。
- 工作基线：现有 worktree `auto-da2e0d15`，分支 `feat/config-page-design-alignment`（含 20261214 spec 的实现与设计对齐成果，master 尚无这些改动）。
- 仓规：`.kiro/specs/` 产物只由对应 kiro 技能生成；改动走 `pnpm check:all` 门禁；不推远端。
- 版本号 lockstep 若触及：按各包 `package.json` / `src/version.ts` / 测试 / README / `docs/limits` 点位同步。
