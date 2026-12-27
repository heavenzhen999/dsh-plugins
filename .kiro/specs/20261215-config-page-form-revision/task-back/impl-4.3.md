---
STATUS: READY_FOR_REVIEW
TASK: 4.3
RC: 0
EVIDENCE: task-back/impl-4.3.log
---

## 变更摘要

- figma README / limits：配置节改为「启用字段 → 连接测试 split 操作行 → 使用前置提示块」；删去三段 / 状态段 / 徽章旧述，补描述行取句优先级（测试中 > 最近结果 > 状态读数档位句）与测试不写配置、保存走宿主表单。整改轮：README 描述行取句改为「未测试说明仅在首读在飞时显示，读数落定后即使未测试也按桥档显示四档档位句」（`connection-view.ts:27-28`、`connection-view.spec.ts:108-165`）。
- open-design README / limits：配置节只保留启用字段（唯一复位）+ 连接测试操作行；删去配置原文 / 粘贴 / 同步 / 端点摘要 / 状态段 / 徽章旧述；测试先读取最新安装信息再发 /test、保存前准备先 detect 并以最新 `rawConfig` 草稿写入、失败句与取句优先级、旧结果详情与旧结果句键已清理。
- 声音提醒 README / limits：音量改共享滑块（0–100、读数 `%`、恢复默认、无说明句与独立试听行）；三事件行保持开关 +「试听 / 上传」同排且无说明句；上传按一步式现状描述，**未**写上传中态已实现（既有差异由 5.1 登记）。
- 共享包 limits（实际文件 `docs/limits/plugin-shared.md`）：就地在「依赖的非公开契约」下补共享件对外契约——`ActionRow` split props、`ConfigFieldSpec` / `SliderFieldSpec` 与字段行滑块、`prepareSave`（`SavePreparation` / `SavePreparer`）保存前准备契约与公开导出；未写未实现能力。整改轮三处：
  - `:24` 删除「`statusTier` 越出四档或 `split` 缺字段 → 状态点映射落空 / 操作行不渲染」的猜测后果，改为按源码写明 `split` 必填字段属类型层约束、组件无运行期缺省兜底（`action` 缺失时 `actionButton` 访问 `action.disabled` 直接抛错，`action-row.tsx:66-79`）。
  - `:25` 删除「规格缺少值域或宿主字段类借用失败 → 滑块无法渲染或读数 / 复位失准」，改为：`borrowFieldClasses` 借不到返回 `{}`（`host-field-classes.ts:48-60`），只影响字段壳、标签、说明的样式回退；滑块控件、读数节点与复位按钮走共享样式与共享 `SettingsResetButton`（`settings-field-row.tsx:237-261,416-441`）；`min` / `max` 为 `SliderFieldSpec` 类型必填（`config-field-specs.ts:25-31`），值域缺失属类型 / 规格声明层错误，非运行期渲染分支。
  - `:33` 由「布尔 / 下拉 / 多行三种形态」改为「布尔 / 下拉 / 滑块 / 多行四种形态」，写明用宿主 `Switch` / 原生 `select` / `input[type="range"]` / `textarea`（滑块控件与读数走共享样式，不借用宿主输入类），并把借用失败的控件回退限定为下拉 / 多行，消除与 `:25` 的矛盾（`settings-field-row.tsx:62,152-154,237-275`）。
- 旧 `probe-result.tsx` 与旧结果句键在 3 README + 4 limits 中零残留引用；未追加补丁段 / 版本记录，未改版本号、规则文档、源码、测试、`tasks.md` 与 spec 文件。

## 证据明细

- 主门禁：`node scripts/check-repo.mjs docs limits` RC=0（扫描 2 段 / 9 包通过），失败条数 0，原始输出 `task-back/impl-4.3.log`。
- spec 门禁：`node scripts/check-repo.mjs spec` RC=0（扫描 1 段 / 9 包通过）。
- 空白 / 冲突检查：`git diff --check` RC=0。
- 源码核对证据：`host-field-classes.ts:36-61`（借不到返回 `{}`）、`settings-field-row.tsx:62,152-154,237-291,416-441`（四形态、滑块共享样式与读数、共享复位按钮、标签 / 说明 / 字段壳的宿主类回退）、`config-field-specs.ts:25-31`（`SliderFieldSpec` 必填 `min` / `max`）、`action-row.tsx:66-79,91-113`（`split` 渲染与 `action` 访问）、`connection-view.ts:25-41,44-85` 与 `connection-view.spec.ts:108-165`（首读在飞未测试说明，落定后按桥档取四档档位句）。
- 格式：`oxfmt --check` 三包 README RC=0（open-design README 配置表已由 oxfmt 对齐）；`docs/limits/**` 不在仓库 `fmt:check`（仅 `packages scripts`）范围、既有表格未按 oxfmt 对齐，故未整表重排，新增文字经 oxfmt 试运行无改动。
- 无 RED 原因：本任务为文档口径同步，非行为类，无测试先行 / RED 阶段；验证走既有文档门禁与 `git diff --check`。
- 改动文件（7）：`packages/dsh-figma-mcp/README.md`、`packages/dsh-open-design-mcp/README.md`、`packages/dsh-session-notification/README.md`、`docs/limits/figma-mcp.md`、`docs/limits/open-design-mcp.md`、`docs/limits/session-notification.md`、`docs/limits/plugin-shared.md`。
- 依据：`requirements.md` 1.1、1.2、2.1–2.6、3.1–3.6、4.1–4.5、5.1、5.2、5.3；`design.md` File Structure Plan、Components and Interfaces、Data Models；`ui-design.md` SC-1 / SC-2 / SC-3；前序回执 `impl-3.1.md`、`impl-3.2.md`、`impl-3.3.md`、`impl-4.1.md`、`impl-4.2.md`；上一轮评审 `review-4.3.md`。
- 边界：只改上述 7 份文档并写本回执与日志；未创建提交。
