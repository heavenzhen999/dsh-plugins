# Brief: 20261219-remove-ui-plus-model-badge

## Problem

`dsh-ui-plus` 当前在会话头挂一枚模型徽章，并在设置卡里提供「显示模型徽章」三值配置行（`modelBadge`）。用户不再需要这项能力，要求整枚模型徽章下线：会话头不再出现该徽章，插件设置面只剩「启用侧栏样式修正」一项，相关配置、文案、测试与文档不留残余。保留一枚不再使用的功能会继续占用设置卡与文档口径，也让插件的能力边界与维护面变复杂。

## Current State

- `dsh-ui-plus` 是纯 client 插件，现有两项能力：侧栏展开态样式修正（`enabled`，默认 `true`）与模型徽章（`modelBadge` 三值 `always` / `mainOnly` / `never`，默认 `always`）。
- 模型徽章实现位于 `packages/dsh-ui-plus/src/client/badge/`（`model-badge.tsx`、`contracts.ts`、`provider-display.ts`、`badge.module.css`），通过 `conversation.session.header.actions` 槽挂载，依赖 `ctx.inject(['modelDirectories'])` 与 `ctx.remote.llm` 读模型目录；入口 `src/client/index.ts` 负责门控与摘挂。
- 配置面：`src/shared/config.ts`（`ModelBadgeMode`、`ConfigValues.modelBadge`、默认值与 `Config.modelBadge`）、`src/host/behaviors/config.ts`（schemastery schema 两键）、`src/client/settings/ui-plus-fields.ts`（两行字段表）与 `src/client/settings/ui-plus-settings-card.tsx`（两行卡）、`src/client/i18n/index.ts`（5 个 `modelBadge*` 键，zh/en 各一套）。
- 测试面：`tests/client/badge/*`（3 文件）、`tests/stubs/model-catalog.ts`、`tests/smoke.spec.ts`（63 处徽章相关断言）、`tests/client/settings/ui-plus-settings-card.spec.tsx`（rows=2 断言）、`tests/client/settings/register-render.spec.ts:163`、`tests/client/settings/ui-plus-fields.spec.ts`、`tests/client/settings/register.spec.ts`、`tests/client/i18n/locales.spec.ts`；`tests/stubs/segmented-control.spec.tsx` 在移除后将成为无消费方的孤儿。
- 文档与资产：包 `README.md` / `README.en.md`、`locale/zh.json` / `locale/en.json` 的 meta 描述、`package.json` 的 description、`docs/limits/ui-plus.md`（含三条仅徽章可用的非公开契约限制行）、`docs/projects/内部契约-ui-plus.md`、`docs/projects/配置页整包配置槽契约.md:32`、根 `README.md` / `README.en.md` 的包表描述；`assets/screenshots/overview.png` 画面含模型徽章与「显示模型徽章」设置行。
- 版本：`packages/dsh-ui-plus` 当前 `0.16.0`，lockstep 点位共 6 处：`package.json`、`src/version.ts`、`tests/version.spec.ts`、包 `README.md`、包 `README.en.md`、`docs/limits/ui-plus.md`。
- 相邻历史：`20261113-ui-plus-session-info`（已 `implementation-complete`）曾定义模型徽章的完整行为契约；本改动下线其功能，但不改写该旧 spec 的产物。

## Desired Outcome

- `dsh-ui-plus` 不再提供模型徽章：`src/client/badge/` 整目录删除；`modelBadge` 配置键及其类型、默认值、schema、字段表行、i18n 文案键、槽注册与模型目录注入全部移除。
- 插件设置卡只剩「启用侧栏样式修正」一行（`enabled`），重启/重渲染正常；会话头不再挂载任何本插件徽章、零占位。
- 用户已有配置里残留的 `modelBadge` 键不导致加载失败、不迁移、不读取（schemastery 非 strict 对未声明键静默忽略，沿用仓内既有先例）。
- 相关测试、孤儿替身与文档口径同步收口：包 README 中英、locale meta 描述、`package.json` description、limits、内部契约、配置槽契约、根 README 包表、共享包 README 使用方清单均改为「仅侧栏样式修正」事实，不再出现模型徽章口径。
- 版本号按 lockstep 升到 `0.17.0`（6 处点位一致）。
- `assets/screenshots/overview.png` 重新截取并替换为不含模型徽章与「显示模型徽章」行的画面。
- `pnpm check:all` 保持全绿，`dsh-ui-plus` 包测试、类型检查、构建通过。

## Approach

采用方案 A「整链删除 + 版本收口」：

- 源头删除：删 `src/client/badge/**`；清理 `src/client/index.ts` 的徽章 import、门控/目录注入/结构面与 `ModelBadgeMode`；`inject` 数组保留 `slots`（仍被共享配置页注册使用）；`shared/config.ts`、`host/behaviors/config.ts`、`client/settings/ui-plus-fields.ts` 只留 `enabled`；`client/i18n/index.ts` 删 5 个 `modelBadge*` 键；设置卡改为单字段行。
- 测试收口：删除徽章测试与 `stubs/model-catalog.ts`；改写 smoke、设置卡/字段表/注册渲染/语言包/config schema/version/locale-meta 断言；删除孤儿 `tests/stubs/segmented-control.spec.tsx`。
- 文档收口：同步更新包 README 中英、locale zh/en meta 描述、`package.json` description、limits（删三条徽章限制行并保留文档骨架）、内部契约、配置槽契约、根 README 包表；因 ui-plus 不再 import 共享槽名常量，共享包 README 中英的使用方清单必须同批删去 `dsh-ui-plus`，否则 `R-PKG-33` 必红。
- 版本与资产：6 处 lockstep 升 `0.17.0`；重新截取并替换 `packages/dsh-ui-plus/assets/screenshots/overview.png`（需宿主实测环境）；构建前先清 `lib/` 防止旧声明文件残留（`tsdown` 基座 `clean:false`）。
- 不改写 `.kiro/specs/**` 历史产物、`.kiro/steering/roadmap.md`、`docs/todo/**` 历史记录与规则面（`docs/standards/**`、`scripts/**`）。

## Scope

- **In**：
  - 删除模型徽章源码整链与 `modelBadge` 配置键（类型、schema、字段表、设置卡行、i18n 键、槽注册、模型目录注入与结构面）。
  - 保留侧栏样式修正能力与 `enabled` 开关；设置卡单字段化。
  - 删除/改写全部受影响测试并清理孤儿测试替身。
  - 文档收口：包 README 中英、locale meta 描述、`package.json` description、`docs/limits/ui-plus.md`、`docs/projects/内部契约-ui-plus.md`、`docs/projects/配置页整包配置槽契约.md`、根 `README.md` / `README.en.md` 包表、共享包 README 中英使用方清单。
  - 版本 `0.16.0` → `0.17.0` 六处 lockstep 同步。
  - 重新截取并替换 `assets/screenshots/overview.png`。
  - 接受旧配置残留 `modelBadge` 键静默忽略（不写迁移代码）。
- **Out**：
  - 不改动侧栏样式修正的现有选择器、激活机制与 `enabled` 语义。
  - 不改写 `20261113-ui-plus-session-info` 等旧 spec 产物与 roadmap 历史条目。
  - 不改写 `docs/todo/**` 历史观察记录。
  - 不改规则面条款与判据（含 `docs/standards/07-客户端运行时与界面.md` 中以 `badge/model-badge.tsx` 为举例的文本）；规则面如有需要另行单独立项。
  - 不新增第三方依赖，不做无关重构。

## Boundary Candidates

- 配置与 schema 面：`src/shared/config.ts`、`src/host/behaviors/config.ts`、`src/client/settings/ui-plus-fields.ts`、`src/client/i18n/index.ts`（`modelBadge` 键与文案）。
- 客户端运行时面：`src/client/badge/**` 删除 + `src/client/index.ts` 门控/注入/结构面精简 + 设置卡组件单行化。
- 测试面：徽章测试删除、smoke/设置卡/字段表/注册/语言包/config/version/locale-meta 断言改写、孤儿替身清理。
- 文档与资产面：包 README 中英、locale meta、package.json 描述、limits、内部契约、配置槽契约、根 README 包表、共享包 README 使用方清单、版本 lockstep、screenshot 替换。

## Out of Boundary

- 不重新设计或替换模型徽章的其他形态。
- 不处理历史 spec / roadmap / todo 记录中的模型徽章描述（只保留历史原样）。
- 不改共享包槽名常量本身（`CONVERSATION_SESSION_HEADER_ACTIONS_SLOT` 仍被 `dsh-git-worktree` 使用），只同步共享 README 使用方清单。
- 不做规则面条款改写与判据实现。
- 不发布 npm / 不推远端（非部署不推）。

## Upstream / Downstream

- **Upstream**：`20261113-ui-plus-session-info`（被下线的模型徽章契约来源，不改写其产物）；`dsh-plugin-shared` 的槽名常量与使用方清单门禁 `R-PKG-33`；`20261216-plugin-publish-metadata` 引入的 `screenshots.json` 与截图资产门禁；`locale-meta` 测试的 zh/en/package.json 描述三方一致约束。
- **Downstream**：`dsh-ui-plus` 后续版本与公开发布资产（截图与描述需与当前能力一致）；未来若重加会话头增强能力，应另立新 spec。

## Existing Spec Touchpoints

- **Extends**：无。本功能为下线，不扩展既有 spec。
- **Adjacent**：`20261113-ui-plus-session-info`（历史契约保留，不改写）；`20261214-config-page-design-alignment` 与 `20261215-plugin-display-meta`（设置卡形态与 locale meta 描述既有口径，本次按新事实同步文案）；`20261216-readme-bilingual-rules` / `20261217-readme-bilingual-refactor`（README 双语形态约束必须遵守）。

## Constraints

- 规格产物只由 `/kiro-spec-*` 生成；本 spec 目录名与 `brief.md` 标题、`spec.json` 的 `feature_name` 逐字一致。
- 项目启用 UI 设计门：本 spec 触及会话头组件删减与设置卡行删减，`requirements` 阶段按 `.kiro/settings/rules/ui-design-gate.md` 判定 `ui_design.required`（不得预设 false；判定在 requirements 批准前置完成）。
- 旧配置键兼容：schemastery 非 strict 对象解析对未声明键静默保留/忽略且不抛错，实测与先例均支持「不迁移、不读取」；不新增兼容代码。
- 设置卡单字段渲染：共享配置页按字段数组遍历，已有单字段先例（`dsh-prompt-hub`），无需改共享包代码；共享包仅 README 使用方清单同步。
- 文档门禁：双语 README 标题层级与围栏代码块正文必须逐字一致（删 `modelBadge: always` 示例行须中英同改）；插件 README 二级节骨架固定；`R-DOCS-8` 要求 `src/**` 注释中仓内路径真实存在；`docs/limits/ui-plus.md` 三节骨架保留。
- 构建与产物：`scripts/lib/tsdown.base.ts` 的 `clean:false`，删除组件后构建前先清 `lib/`，避免发出已删组件的 `.d.ts`。
- 截图需在宿主实测环境重拍（`overview.png`），且 `screenshots.json` 条目保持不变。
- 验证：worktree 内首次开工先 `pnpm install --frozen-lockfile`；单包测试 `pnpm -C packages/dsh-ui-plus test` 恒跑全包（`-- <name>` 过滤不生效）；验收/门禁命令输出 ≤40 行且带退出码；提交前 `pnpm check:all` 9 项全绿；PR 一律 merge commit；非部署不推远端。
