---
STATUS: DONE
TASK: 7.2
RC: 0
EVIDENCE: task-back/verify-static.log
---

## 核对结论（需求 5.1–5.4）

| 核对项 | 依据（实现 / 规格 / 文档） | 结论 |
| --- | --- | --- |
| 路由清单 | `src/host/routes/index.ts` 只组合 `editors` → `openEditor` 两条；`src/shared/protocol.ts` `OPEN_IN_EDITOR_API` 只含 `editors` / `openEditor`，无 `icons`；`src/host/routes/` 无 `icons.ts`；client 无 `iconUrl` / 图标端点拼装；设计 Host Routes 与内部契约路由表同为两条并注明旧图标路由退役 | 一致 |
| 名册 | `EDITOR_ORDER` 35 项（首 `finder`、末 `qoder`），`EDITOR_SPEC_LIST` 35 项且顺序相同；`terminal` darwin 为 `fixed` `/System/Applications/Utilities/Terminal.app`；docs/limits、包 README 中英文、内部契约同写 35 项 = 官方 34 项顺序 + 末位 `qoder`、macOS `terminal` 固定定位 | 一致 |
| 配置 | `src/shared/config.ts` `Config` / `CONFIG_DEFAULTS` 恰两键 `showMenuItems`、`showWorkspaceMenu`（默认均 `true`）；`src/host/behaviors/config.ts` 两键 `.volatile()` schema（非 strict 忽略旧键残留）；`OPEN_IN_EDITOR_FIELDS` 两行；i18n 无 `showWorkspaceEditorRows*`，有 `appTerminal`；工作区贡献由 `showWorkspaceMenu` 整块门控，路由 OR 门由两键共同决定；内部契约与 README 配置表两行 | 一致 |
| 默认项 | `last-opened-store.ts`：领域 `open_in_editor` v1、单表 `state`、键 `current`、`{ lastEditorId: string }`（`min(1)`）；`editors.ts` `default` 用 `lastOpenedId !== null && editor.id === lastOpenedId` 精确命中；`open-editor.ts` 成功路径 `await lastOpenedStore.write(result.editorId)` 忽略结果；存储缺席/打开/读写失败降级 `null`/`false` 不 reject；无旧 `localStorage` 读写与迁移；设计 Data Models/Physical Data Model 与文档同口径 | 一致 |
| 图标 | `editors.ts` `toIconDataUri` 输出 `data:<contentType>;base64,...` 或 `null`；`EditorIcon` 非空字符串先 `<img>`，`icon` 为 `null`/空串或加载失败回落 `iconOf(id)`（该 id 随包线稿，名册外 id 回落 `FALLBACK_ICON`）；`icon-paths.ts` 35 项线稿键集与 `EDITOR_ORDER` 逐项相等，含 `terminal` 专属线稿；无独立图标路由/请求 | 一致 |
| 版本 lockstep | `package.json`、`src/version.ts`、`tests/version.spec.ts`、`README.md`（两处）、`README.en.md`（两处）、`docs/limits/open-in-editor.md` 全部为 `0.18.0`，包内与相关文档无 `0.17.0` 残留；locale-meta / settings-card / i18n 无版本字面量；`package.json.description` 与 `locale/en.json.meta.description` 一致（35 项 + 内联图标） | 一致 |
| 文档与规格口径 | `docs/limits/open-in-editor.md`、包中英文 README、`docs/projects/内部契约-open-in-editor.md` 与设计 Documentation & Version、需求 5.3 一致：无分组去重、服务端持久化与降级、无迁移、图标内联与线稿兜底、两配置与整块工作区开关 | 修正 1 处措辞后一致 |

说明：需求 3.4 的条件「名册项没有专属随包线稿且提取失败 → 通用兜底图形」由 `iconOf(id)` 的 `FALLBACK_ICON` 分支承接；设计已为 `terminal` 增加专属线稿，二者不矛盾。

## 发现的不一致与修正

- `docs/projects/内部契约-open-in-editor.md` 图标兜底段原写「即换随包线稿，空串直接走兜底图形」，与实现（`EditorIcon` 空串/失败回落 `iconOf(id)`，即该 id 名册线稿；名册外 id 才回落通用兜底）及设计不一致；已就地改写为「或 `icon` 为 `null`/空串、加载失败时，回落该 id 的随包线稿 `iconOf(id)`（名册外 id 回落通用兜底图形）」。未改其他文档、规格、源码、测试或包版本。

## 静态门禁（完整输出见 `task-back/verify-static.log`）

| 命令 | RC |
| --- | --- |
| `node scripts/check-repo.mjs` | 0（扫描 22 段 / 9 包通过） |
| `node scripts/check-standards.mjs` | 0（10 个族登记、176 条条款、54 条规则登记 / 54 条启用） |
| `node scripts/check-gate.mjs` | 0（9 个步骤） |
| `pnpm run fmt:check` | 0 |
| `pnpm run lint` | 0（oxlint 静态） |

未运行 `pnpm test` / `typecheck` / `build` / `smoke`（按任务要求不重复全量测试套件，由收尾统一取证）。
