---
STATUS: APPROVED
TASK: 6.1
RC: 0
EVIDENCE: task-back/impl-6.1.md
---

## 变更摘要

- 评审对象：`docs/standards/2-common-能力降级.md` 仅新增 `open-in-editor-context-menus`、`git-worktree-context-menus` 两条登记行（另含 oxfmt 对既有行空白对齐）；任务回执 `task-back/impl-6.1.md`。
- 条款正文（`## 降级点登记` 之前全部内容）与 HEAD 逐字一致；既有登记行去掉空白后数据零变化，仅表头分隔行与既有行空白被 oxfmt 对齐。
- 两行行号均与当前读取口一致：`open-in-editor/src/client/index.ts:157`、`git-worktree/src/client/index.ts:157` 均命中 `ctx.get('contextMenus')`；两包该能力各一处读取口。
- 两行 spec 文件均存在且 `// degrade: <能力键>` 紧贴用例之上（open-in-editor 标记 L600、下一行即 `it(`；git-worktree 标记 L1683、下一行即 `it(`），断言语义为服务缺失时不抛错、不注册菜单贡献、不注入 DOM。
- 门禁：`degrade` / `shared` / `slots` / `imports` 均 RC=0；`shared` 段覆盖 R-2-CM-SHARE-4，README 导出使用方清单 `CONTEXT_MENU_ICON_SLOT` 消费包与两包实际 `import` 一致。
- RED 证据：`impl-6.1.log` 记录加行前 `degrade` RC=1（2 处未登记），加行后 RC=0。
- 边界：仅改 `docs/standards/2-common-能力降级.md`（DegradeRegistry）与任务回执，未改条款正文、源码、测试、tasks.md，未提交。
- 非阻塞备注：登记表其它既有行号存在既有漂移（基线 df09e04d 即如此：open-in-editor:197→实 144、git-worktree:266/554→实 192/403、460→实 337）；按设计「仅改本 spec 两条登记行」本任务不动，留待 roadmap 所述阶段最终收口者校正。
- 结论：满足任务 6.1 全部可观察完成，批准。

## 证据明细

- 真实 diff：`git diff` 中本任务相关改动仅 `docs/standards/2-common-能力降级.md`（新增 2 条数据行、既有行空白对齐、分隔行空白）；`.kiro/steering/roadmap.md` 为控制器侧预先改动，非本任务；`task-back/impl-6.1.log` 为未跟踪排障日志。
- 门禁复核（本次实跑）：`node scripts/check-repo.mjs degrade` RC=0；`shared` RC=0；`slots` RC=0；`imports` RC=0。
- 格式/静态检查：`npx oxfmt --check docs/standards/2-common-能力降级.md` RC=0；`git diff --check` RC=0；改动文件无新增 `TBD`/`TODO`/`FIXME`/`HACK`/`XXX` 与密钥字面量。
- 登记行核对：去空白比对 diff 仅新增 2 条数据行、删除 0 条既有数据行；`docs/standards/2-common-能力降级.md` 条款正文与 HEAD 逐字相同。
- 读取口与标记：`packages/dsh-open-in-editor/src/client/index.ts:157`、`packages/dsh-git-worktree/src/client/index.ts:157` 为各自唯一 `ctx.get('contextMenus')`；标记 `packages/dsh-open-in-editor/tests/client/client-index.spec.ts:600`、`packages/dsh-git-worktree/tests/client/client-index.spec.ts:1683` 紧贴各自 `it(` 用例，用例构造缺 `contextMenus` 的上下文并断言 `apply` 不抛错、不注册菜单贡献/图标槽、不注入菜单 DOM。
- 共享清单：`packages/dsh-plugin-shared/README.md:54` 登记 `CONTEXT_MENU_ICON_SLOT` 消费包 `dsh-git-worktree`、`dsh-open-in-editor`，与两包 `src/client/components/menu/context-menu-register.ts` 及测试实际 `import` 一致，`shared` 段 RC=0。
- 评审 model：deepseek-v4.1-flash；reasoning_effort：未随本评审派发显式回显。
