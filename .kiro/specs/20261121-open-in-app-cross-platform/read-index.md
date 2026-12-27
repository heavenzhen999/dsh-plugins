# read-index · 20261121-open-in-app-cross-platform

控制器整读登记。子代理按本表行号读片段，不各自整读。

## design.md（726 行）

| 节 | 行区间 |
|---|---|
| 概览 / Goals / Non-Goals | 1-25 |
| Boundary Commitments（含 Allowed Dependencies / Revalidation Triggers） | 27-58 |
| Overrides | 60-68 |
| 架构 · Existing Architecture Analysis | 72-76 |
| 架构 · Architecture Pattern & Boundary Map | 78-127 |
| 架构 · Technology Stack | 129-136 |
| File Structure Plan · Directory Structure | 138-186 |
| File Structure Plan · Modified Files | 188-202 |
| System Flows · 探测 | 206-222 |
| System Flows · 启动 | 224-246 |
| Requirements Traceability | 248-286 |
| Components · 总表 | 288-300 |
| EditorCatalog（shared） | 303-395 |
| EditorLocator | 399-450 |
| WindowsRegistry | 452-487 |
| DesktopEntries | 489-520 |
| EditorRuntime | 522-548 |
| IconStore | 550-579 |
| Implementation Notes（跨组件汇总） | 581-591 |
| EditorsRoute / OpenEditorRoute / IconRoute | 595-611 |
| VisibleEditors（client） | 615-641 |
| Data Models | 643-669 |
| Error Handling | 671-687 |
| Testing Strategy（单元 / 集成 / E2E / 承接映射 / 真机边界） | 690-725 |

## requirements.md（107 行）

| 需求 | 行区间 |
|---|---|
| 边界上下文（含相邻期望） | 7-12 |
| 需求 1 Windows 发现 | 16-25 |
| 需求 2 Linux 发现 | 27-36 |
| 需求 3 macOS 定位范围 | 38-47 |
| 需求 4 容错 | 49-56 |
| 需求 5 启动形态与失败语义 | 58-69 |
| 需求 6 图标取用 | 71-78 |
| 需求 7 去重与落位 | 80-94 |
| 需求 8 文档与版本 | 96-106 |

## tasks.md（166 行）

| 任务 | 行区间 |
|---|---|
| 1.1 | 4-11 |
| 1.2 | 13-18 |
| 1.3 | 20-24 |
| 1.4 | 26-30 |
| 1.5 | 32-40 |
| 2.1 | 43-48 |
| 2.2 | 50-56 |
| 3.1 | 59-66 |
| 3.2 | 68-72 |
| 4.1 | 75-82 |
| 4.2 | 84-90 |
| 5.1 | 93-100 |
| 5.2 | 102-106 |
| 6.1 | 109-115 |
| 6.2 | 117-121 |
| 6.3 | 123-129 |
| 7.1 | 132-137 |
| 7.2 | 139-144 |
| 8.1 | 147-153 |
| 8.2 | 155-160 |
| 8.3 | 162-166 |

## 验收命令（控制器预检结论）

- TEST: `pnpm -C packages/dsh-open-in-editor test`（vitest run，`-- <name>` 过滤不生效，恒跑全包）
- TYPECHECK: `pnpm -C packages/dsh-open-in-editor typecheck`
- BUILD: `pnpm -C packages/dsh-open-in-editor build`
- FULL GATE: `pnpm check:all`（9 段，收尾才算）
- 中间态约定（tasks.md 1.5）：1.x–4.x 期间包级 test/typecheck 必红属预期，回绿点在 5.1；提交由控制器 `--no-verify` 并在说明里点名承接票。
