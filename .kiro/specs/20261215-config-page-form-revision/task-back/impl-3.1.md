---
STATUS: READY_FOR_REVIEW
TASK: 3.1
RC: 0
EVIDENCE: task-back/impl-3.1.log
---

## 变更摘要

- 新增 `connection-view.ts` 纯函数：按「测试进行中 > 最近测试结果 > 状态读数档位句」唯一取描述句与档位，返回按钮文案 / 禁用位；成功绿 / 失败红、测试中灰且按钮禁用、文案「测试中…」；状态读数刷新只在无结果时影响描述行。
- `FigmaMcpSettingsCard` 重排为「启用字段 → 连接测试 split 操作行 → 使用前置提示块」；移除独立状态段、状态徽章 `Tag`、旧 `verifyResultOf` / 状态分支；使用前置移到底部、内容与链接不变。
- 连接测试改共享 `ActionRow variant="split"`：左标题「连接测试」与描述行（`StateDot` + 状态句），右侧唯一「测试」按钮；不写配置，保存 / 草稿 / 恢复默认仍走宿主 `SettingsForm`。
- 字典整理：移除不再渲染的徽章短键、`status*Summary`、`statusConnecting*` 与 `testHint`；新增 `statusUntested`，状态句按稿面改为完整句（含测试中句与四档档位句）；保留启用说明与使用前置键 / 文案。
- 清理卡片 CSS 中不再使用的 `.statusRow` / `.summary`；新增与调整组件、视图、字典、注册与保存集成测试（顺序落位、四态文案 / 档位、刷新不覆盖结果、测试零写盘、恢复默认不写盘）。

## 证据明细

- 最终类型检查：`pnpm -C packages/dsh-figma-mcp typecheck` RC=0（日志 `task-back/impl-3.1.log`）。
- 最终全量测试：`pnpm -C packages/dsh-figma-mcp test` RC=0，20 files / 484 tests passed，失败 0（日志 `task-back/impl-3.1.log`）。
- RED 先写测试：`pnpm -C packages/dsh-figma-mcp test` RC=1，5 files / 13 tests failed（462 passed）；失败点为 `connection-view` 模块缺失、段序 / split 结构 / 描述行与字典新键断言（日志 `task-back/impl-3.1-red.log`）。
- 格式与 lint 复核：改动文件 `oxfmt --check` RC=0、`oxlint --deny-warnings` RC=0。
- 改动文件：
  - `packages/dsh-figma-mcp/src/client/components/settings/connection-view.ts`（新建）
  - `packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.tsx`
  - `packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.module.css`
  - `packages/dsh-figma-mcp/src/client/i18n/index.ts`
  - `packages/dsh-figma-mcp/tests/client/components/settings/connection-view.spec.ts`（新建）
  - `packages/dsh-figma-mcp/tests/client/components/settings/figma-mcp-settings-card.spec.tsx`
  - `packages/dsh-figma-mcp/tests/client/components/settings/integration-save.spec.tsx`
  - `packages/dsh-figma-mcp/tests/client/components/settings/register.spec.ts`
  - `packages/dsh-figma-mcp/tests/client/i18n/locales.spec.ts`
- 依据章节：`requirements.md` 1.1、1.2、2.1–2.6、5.2、5.3；`design.md` Boundary Commitments、Architecture、File Structure Plan、Components and Interfaces → Figma Client：FigmaMcpSettingsCard 与 connection-view、Error Handling、Testing Strategy；`ui-design.md` SC-1；`docs/standards/2-client-配置页形态.md` R-2-CL-CFG-18 / 19′ / 20′ / 22′ / 24′。
- 未改共享包、服务端路由 / `card-api.ts`、`tasks.md`；未创建提交。
