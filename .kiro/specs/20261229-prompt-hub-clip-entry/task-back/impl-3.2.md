---
STATUS: READY_FOR_REVIEW
TASK: 3.2 文档与共享使用方清单收口
RC: 0
EVIDENCE: .kiro/specs/20261229-prompt-hub-clip-entry/task-back/impl-3.2.log
---

# 任务 3.2 回执 · 文档与共享使用方清单收口

## 变更摘要

### 文档（就地改写，无补丁段）

- `docs/limits/prompt-hub.md`
  - 移除「设置卡只剩『提示词』按钮开关一项」「只有 `promptButtonEnabled`」等旧口径；设置卡改为三项配置表述。
  - 新增依赖契约：桌面端文本交互（`uiConversation.interactions.register` + `conversation.chat.text-interaction` keyed 槽，固定 id/key `prompt-hub-clip`，仅右键且 `readText()` 非空才阻止默认并打开）与 `dshDesktop` 运行环境标记；逐条写失效后果（缺 `uiConversation`/`interactions`/`register` → 静默不出现、不抛错、不注册槽、其它功能照常）。
  - 更新剪藏选区排除（网页端 `[data-conversation-scroll]` 与三类排除选择器；桌面端交给宿主文本交互）。
  - 已知限制补充：环境互斥与桌面方向保留不生效；桌面端来源角色只记采集时间（`role` 不写入）；桌面端键盘唤起/焦点（Shift+F10/菜单键）与原生右键菜单行为作为**待人工验证**登记（对应 `host-verification-result.md` K1/K2，不写成已通过）；真实宿主验证总结论保持 `MANUAL_VERIFY_PENDING` 口径。
- `docs/projects/internal-contracts/prompt-hub.md`
  - 配置与设置卡契约改为三键 schema（两布尔 + 四向枚举，叶子 volatile，默认取 `CONFIG_DEFAULTS`）、三项字段表 `FIELDS`、共享 `SettingsFieldRow` + `booleanOnlyFieldRowLabels` 渲染、单字段复位与常驻「恢复默认」。
  - 删除 `readButtonSwitches` / `registerClipAction` /「剪藏无开关」/ `createBooleanOnlySettingsCard` 旧口径；改为 `readPromptHubConfig`、`mountClipAction`、`clipButtonEnabled` 门控。
  - 客户端契约补桌面/网页分流：桌面 `uiConversation` 可选、keyed surface 注册、缺服务 fail-open、`{ text, role: null }`、引擎侧 `clearSelection`/`dismiss` 为 no-op 且成功收尾仅由 surface 执行；网页四向定位、对侧回退、视口夹取、方向热更新。
  - 共享面、客户端源码与测试目录清单同步为新文件（`shared/clip-anchor.ts`、`types/clip-anchor.ts`、`behaviors/environment.ts`、`panels/clip-interaction.ts`、`prompt-hub-clip-action.tsx`、新增/既有 spec 清单）。
- `docs/projects/配置页整包配置槽契约.md`：`dsh-prompt-hub` 配置面由 `promptButtonEnabled` 更新为两开关 + 一四向锚点方向。
- `packages/dsh-prompt-hub/README.md` 与 `README.en.md`（结构一致）
  - 顶部简介与功能描述补桌面右键入口、网页四向浮标、环境互斥、剪藏开关与失败重试、桌面角色只记采集时间。
  - 配置表由单行扩为三项（类型、默认值、说明）；设置卡说明改为三行（两开关 + 四向下拉，常驻「恢复默认」，无「已覆盖」，编辑只改草稿，保存走宿主底部操作行）。
- `packages/dsh-plugin-shared/README.md` 与 `README.en.md`
  - 导出使用方清单：`CONVERSATION_CHAT_TEXT_INTERACTION_SLOT` 由「无 / —」登记为 `dsh-prompt-hub`；`SettingsFieldRow`、`booleanOnlyFieldRowLabels` 增加 `dsh-prompt-hub`；`createBooleanOnlySettingsCard` 移除 `dsh-prompt-hub`（仅余 `dsh-git-worktree`）。
  - 消费文件清单同步：新增 prompt-hub 的 `panels/register.ts`、`panels/clip-interaction.ts`、`settings/settings-card.tsx` 与相关测试文件；移除 prompt-hub 的设置卡文件在 `createBooleanOnlySettingsCard` 下的登记。
- `docs/projects/internal-contracts/plugin-shared.md`：使用方说明同步 `dsh-prompt-hub` 对 `CONVERSATION_CHAT_TEXT_INTERACTION_SLOT`、`SettingsFieldRow`、`booleanOnlyFieldRowLabels` 的消费，设置卡遍历本地字段表、逐行用共享字段行渲染。

### 1.2 评审遗留文案与门禁必需机械修正（不改功能行为）

- `packages/dsh-prompt-hub/src/client/components/settings/register.ts`：JSDoc 由「单字段卡」改为「三项字段的设置卡」。
- `packages/dsh-prompt-hub/src/client/i18n/index.ts`：`settingsDescription` 由单字段口径改为三项配置表述（zh/en 同步）。
- 为满足仓库静态门禁（`check:pkg` / `check:code` / `check:client`）且不改行为：
  - `R-PKG-SHARED-CONFIG-FILE`：`CLIP_ANCHOR_DIRECTIONS` / `isClipAnchorDirection` 从 `src/shared/config.ts` 移到新文件 `src/shared/clip-anchor.ts`；`src/shared/config.ts` 仅保留 `ENTRY_ID` / `CONFIG_DEFAULTS`。
  - `R-CODE-SHARED-TYPES-CONFIG-FILE`：`ClipAnchorDirection` 从 `src/shared/types/config.ts` 移到新文件 `src/shared/types/clip-anchor.ts`，`types/index.ts` 继续再导出；`types/config.ts` 仅保留两个接口（类型导入新文件）。
  - `R-CLIENT-DISPOSER-EFFECT`：`registerDesktopClipInteraction` 更名为 `mountDesktopClipInteraction`（与既有 `mountClipAction` 命名一致，注册/清理语义不变），同步 `client/index.ts` 与模块测试调用名，断言语义未改。
  - 同步调整相关测试的导入路径（`fields.spec.ts`、`switches.spec.ts`、`host/behaviors/config.spec.ts`），断言内容不变。
  - 对既有格式不合规文件运行 `oxfmt`（`clip-action.ts`、`clip-action.spec.ts`、`prompt-hub-clip-action.spec.tsx`、`settings-card.spec.tsx` 等），仅格式变化；`fmt:check` 通过。

## 证据明细

- 验证日志：`.kiro/specs/20261229-prompt-hub-clip-entry/task-back/impl-3.2.log`（本次全部命令原始输出与退出码）。
- 指定命令 `node scripts/check-repo.mjs` 在本仓不存在（`MODULE_NOT_FOUND`；`package.json` 仅有分项 `check:repo` / `check:pkg` / `check:docs` 等）；以仓库对应分项静态门禁替代：
  - `r-repo` RC=0（6 项）、`r-pkg` RC=0（25 项，含共享使用方清单等集）、`r-code` RC=0（3 项）、`r-docs` RC=0（12 项）、`r-test` RC=0（5 项）、`r-host` RC=0（6 项）、`r-client` RC=0（8 项）、`r-config` RC=0（1 项）、`r-gov` RC=0（150 条规则）。
- `oxfmt --check` RC=0；`oxlint --deny-warnings` RC=0。
- `pnpm -C packages/dsh-prompt-hub typecheck` RC=0。
- `pnpm -C packages/dsh-prompt-hub test -- --maxWorkers=1` RC=0：33 个测试文件 / 759 用例全部通过。
- 旧口径检索（`剪藏无开关|单字段卡|单行布尔|单键 schema|只剩「提示词」按钮开关一项|readButtonSwitches|registerClipAction|createBooleanOnlySettingsCard`，范围为本任务更新文档）：0 命中；`packages/dsh-prompt-hub` 对 `createBooleanOnlySettingsCard` 的引用：0 命中。
- 共享使用方清单与真实 import 校验：以 `r-pkg` 的 `R-PKG-SHARED-USAGE` 全绿为准（双向等集：消费包列与各包 `src`/`tests` 实际 import 一致）。
- 文档绝对路径检查：0 命中（全部为仓内/相对路径）。
- 需求/设计核对：requirements 6.4；design File Structure Plan · Modified Files 文档清单、Boundary Commitments、Testing Strategy；宿主已知限制口径对照 `task-back/host-verification-result.md`（K1/K2 仍为 `MANUAL_VERIFY_PENDING`，未写成已通过）。

## 备注与关注点

- 门禁暴露的 1.2/2.5 源码规则违规（shared/config.ts 额外导出、types/config.ts 额外类型、disposer-effect 命名）不在 3.2 原文档边界内，但不修则 `check:pkg` / `check:code` / `check:client` 无法清零；本次已按「行为不变」的最小机械修正处理，并在上文列明。
- 真实宿主未运行：`host-verification-result.md` 的 `MANUAL_VERIFY_PENDING` 事实未改变；键盘可达性与原生右键菜单行为已在 `docs/limits/prompt-hub.md` 登记为待人工验证/已知限制。
