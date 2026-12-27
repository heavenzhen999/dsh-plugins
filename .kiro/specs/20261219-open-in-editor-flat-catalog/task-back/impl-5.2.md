---
STATUS: DONE
TASK: 5.2
RC: 0
EVIDENCE: task-back/impl-5.2.log
---

## 变更摘要

- `workspace-menu-contribution.ts` 的 `resolve` 改用 `listInstalledEditors(signal)` 全部条目，按服务端顺序输出，不再调用 `resolveVisibleEditors`/本地记忆读写。
- 动作图标按条目 `default` 选择 `'default' | 'regular'` key；`icon` 非空时携带 `{ src: entry.icon }`，为 `null` 时不带 `src` 回落线稿。
- 编辑动作 `run` 仅 `await openEditor(editorId, target.path)`（默认缓存由数据层同步），失败保留 `contextMenus.notify(openEditorFailureText(...))`，保留在飞去重与注销语义。
- 末尾 `copy-path` 动作、`failureLabel` 与失败抛出语义不变；`observe` 的 locale 观察源机制不变。
- 同步 `workspace-menu-contribution.spec.ts`：全量条目与顺序、默认/普通图标 key、内联 `src`/无 `src`、无默认不回退首项、不读不写本地存储、打开成功缓存默认更新、失败通知、复制目录与语言切换。

## 证据明细

- RED（改实现前运行）：`pnpm -C packages/dsh-open-in-editor exec vitest run tests/client/menu/workspace-menu-contribution.spec.ts --maxWorkers=1` → RC=1，5 failed / 19 passed；关键失败：动作集合顺序/条目不全（`expected [ 'editor:finder', …(4) ] to deeply equal [ 'editor:ghostty', …(8) ]`）、默认图标 key 与内联 `src` 缺失、不回退首项断言失败、打开成功时 `setItem` 被调用 1 次。受限日志见 `task-back/impl-5.2-red.log`。
- 格式化：`pnpm exec oxfmt --check packages/dsh-open-in-editor` → RC=0（93 files correct format；先对两个改动文件执行了 `pnpm exec oxfmt`）。
- 包测试：`pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` → RC=0，Test Files 36 passed，Tests 667 passed（含 `workspace-menu-contribution.spec.ts` 24 tests 全绿）。
- 类型检查：`pnpm -C packages/dsh-open-in-editor typecheck` → RC=0。
- 仓库静态检查：`node scripts/check-repo.mjs` → RC=0（22 段 / 9 包通过）。
- 完整验证日志：`task-back/impl-5.2.log`（含各命令 RC 行）；测试路径：`packages/dsh-open-in-editor/tests/client/menu/workspace-menu-contribution.spec.ts`；实现路径：`packages/dsh-open-in-editor/src/client/menu/workspace-menu-contribution.ts`。
