---
VERDICT: APPROVED
TASK: 6.1
RC: 0
EVIDENCE: task-back/review-6.1.md
---

## 机械检查

- 改动面：23 个文件，均在任务边界内或为门禁必需的最小同步；无越界文件。边界外仅 `packages/dsh-plugin-shared/README.md`（见下条）。
- 路由清单：`src/host/routes/index.ts` 只组合 `editors → openEditor` 两条，顺序列表在前、打开在后，两条均 `exact`；`tests/host/routes/index.spec.ts` 与 `tests/host/behaviors/index.spec.ts` 同步断言两条路由与可达性门控。
- 删除面：`src/host/routes/icons.ts`、`tests/host/routes/icons.spec.ts`、`src/client/menu/visible-editors.ts`、`tests/client/menu/visible-editors.spec.ts` 均删除；`OPEN_IN_EDITOR_API.icons`、`iconUrl` 删除；全包无残留导入（tsc RC=0）。
- 残留扫描（源码+测试）：旧图标端点/注册函数/`iconUrl` 0 命中；`visible-editors`/`REMEMBERED_APP_KEY`/`resolveVisibleEditors`/本地记忆键 0 命中；`EditorGroup`/`groupOf`/`TERMINAL_FAMILY`/`group` 字段 0 命中；`src/` 无 `localStorage`。
- 占位标记/密钥扫描：diff 新增行无 `TBD/TODO/FIXME/HACK/XXX`，无硬编码凭据。
- RED 证据：`task-back/impl-6.1-red.log` 显示实现前 4 failed / 96 passed（RC=1），失败项正对应旧三键协议、旧路由清单、旧分组/终端族导出；随后实现与日志 `impl-6.1.log`（21:57）晚于全部改动（最晚 21:56:51）。
- 验证命令（评审独立复跑）：
  - `pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` → RC=0，35 文件 / 620 用例通过。
  - `pnpm -C packages/dsh-open-in-editor typecheck` → RC=0。
  - `node scripts/check-repo.mjs` → RC=0（22 段 / 9 包通过，含 R-PKG-33 共享导出使用方清单）。
  - `pnpm exec oxfmt --check packages/dsh-open-in-editor` → RC=0（共享包 README 亦按格式化校验通过）。

## 判断检查

- 需求 1.1 / 1.2：35 项名册顺序与集合未变（`tests/shared/editor-catalog.spec.ts` 照旧守官方 34 项 + 末位 `qoder`）；分组类型/字段/查询函数/终端族导出全部移除，`EditorSpec` 字段白名单测试确认不含 `group`。`app-labels` 不再重导出终端族，测试断言其运行时导出仅 `APP_LABEL_KEY`/`appLabelKeyOf`。
- 需求 2.7：可见行/本地默认记忆模块连同 `REMEMBERED_APP_KEY` 读写删除；菜单测试不再依赖旧 localStorage 键，仅保留「不读取 / 不写入」断言。
- 需求 3.3：独立图标 HTTP 路由文件、注册项与协议常量删除；客户端无 `iconUrl`；菜单/图标/工作区测试改为断言请求 URL 仅落在 `editors` 或 `openEditor`，不再以「只排除 `/icon/`」的形式弱断言；图标存储注入测试改写为校验 `/editors` 响应内联 data URI，仍验证 `iconStore.load` 被消费。
- 需求 5.1：未触碰的 `open-editor.spec.ts`、`editors.spec.ts`、`host-integration.spec.ts`、`service-face.spec.tsx` 全数通过（48/34/19/18 用例等）；本机信任围栏（`loopback-denied` 403）、405 裸状态、SSH 拒绝、8 稳定错误码与请求校验断言保留；四字段跨插件服务面组件源码未改动。
- 需求 5.2：过时测试（`icons.spec.ts`、`visible-editors.spec.ts`、`iconUrl` 段）已删除或改写为新口径；新增「名册无分组元数据/仅导出名册读面」断言。
- 设计一致性：`route-error.ts` 仅同步两处注释（裸 404 → 裸 405、只读端点只剩 `editors`），与删除图标路由后唯一裸状态码一致，无行为变更；`packages/dsh-plugin-shared/README.md` 仅改 `writeBytes`/`writeEmpty` 两行使用方清单，是删除 `icons.ts` 后 R-PKG-33 清单面继续通过所必需的最小同步，不含 7.1 的包 README/版本/限制文档改动；文档面旧表述留给 7.1，符合任务边界。
- 测试质量：改写后的断言仍能在实现回退时失败（RED 日志已证明）；无空壳/桩实现。
- 非阻塞备注（FYI）：`packages/dsh-plugin-shared/README.md` 的 `writeEmpty` 消费文件列在本任务前即写作 `editors.ts`，现实际导入点为 `route-error.ts`；该列为说明位、不参与 R-PKG-33 判定，且非本任务引入，不阻塞。

## 总结

任务 6.1 按要求完成退役与清理，机械与判断检查均通过，无阻塞发现；建议 APPROVED。
