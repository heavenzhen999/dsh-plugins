---
STATUS: READY_FOR_REVIEW
TASK: 3
RC: 0
EVIDENCE: .kiro/specs/20261110-qoder-builtin/task-back/impl-3.log
---

# impl-3 · Core：client 合并层（BuiltinEditorsClient）

## 变更摘要

- 新增 `src/client/components/menu/builtin-editors.ts`：`loadBuiltinEditors` / `mergeBuiltinEditors` / `openBuiltinEditor` / `resetBuiltinEditorsCache`；形态照 `apps-api.ts`（纯 fetch 面，值 import 只有 `src/shared/protocol.ts`）。
- 探测缓存三态：成功（含空表）才写模块级缓存；失败（非 2xx / 网络错 / 非法 JSON）返回 `[]` 且不写缓存，下次调用重试；无缓存时并发/重复调用共享同一 in-flight Promise（单飞）。
- 调用方 `signal` 只作用于本次等待（abort → 本次得 `[]`），不取消共享请求、不污染缓存。
- 合并纯函数四规则：`qoder` 可用时插在 `vscode` 下标并移除 `vscode`；`vscode` 缺席则插 `cursor` 之后；`cursor` 也缺席则插首位；`qoder` 未装返回入参原样（**同一引用**）。
- 纯函数无 I/O、无副作用、不改入参（先 `filter`/`copy` 再 `splice`）；已含 `qoder` 先摘除再插入，重复合并结果稳定（幂等）。
- `openBuiltinEditor`：POST `OPEN_IN_EDITOR_API.openEditor`，body `{ editorId, cwd }`；非 2xx 抛 `open-editor: HTTP <status> (<code>)`（有 `detail` 时附 `detail=<json>`）。
- 新增 `tests/client/components/menu/builtin-editors.spec.ts`（21 例）：缓存 7 例、合并 7 例、打开 6 例、载荷校验 1 例。
- 未改动 React 组件、槽注册、host 侧、`shared/protocol.ts`、组合根、`tasks.md`。

## 证据明细

- RED（实现前）：先落盘单测跑 `pnpm -C packages/dsh-open-in-editor test` → `RC=1`，`Error: Cannot find module '../../../src/client/components/menu/builtin-editors.ts'`；既有 417 例全绿、1 个新套件 import 失败（日志 `===== RED` 段）。
- GREEN（实现后同命令）：`RC=0`，`Test Files 28 passed (28)` / `Tests 438 passed (438)`＝417 基线 + 21 新增。
- 类型：`pnpm -C packages/dsh-open-in-editor typecheck` → `RC=0`（RED 期曾因测试内 `catch` 收窄到 `void | Error` 报 3 处 TS2339，已改为 `then` 拒绝分支并复跑）。
- 格式：`pnpm exec oxfmt packages/dsh-open-in-editor/src packages/dsh-open-in-editor/tests` → `RC=0`（四轮均为 0）。
- 残留：两文件 `rg 'TODO|FIXME|TBD'` 无命中。
- 契约对照（design.md 组件与接口 · client 域 · BuiltinEditorsClient）：
  - 缓存语义逐条对齐 `apps-api.ts` 注释：缓存命中直接 `Promise.resolve`、`editorsInFlight ??=` 单飞、失败不写缓存、`signal` 只包本次等待（abort 用例断言共享请求仍 resolve 并写缓存）。
  - 合并位置＝`vscode` 在**官方入参**中的下标（需求 1.1「位置等于 VSCode 在官方名册中的位置」），实现的 `insertAt(baseWithoutVscode, vscodeIndex, 'qoder')` 下标取自移除前的 `base`，故与 vscode 原位一致；`vscode` 在末位时 `splice` 落到末尾亦成立。
  - 需求 1.3「原样返回」采用**引用相等**语义，测试以 `expect(merged).toBe(apps)` 明写；同时断言内容相等。
  - 需求 1.4 两分支（`cursor` 后 / 首位）各一例，`iterm`、`zed`/`warp` 作他人占位。
  - design.md「Risks：合并必须幂等」以「对合并结果再合并一次」三组输入钉住，并额外断言 `qoder` 不重复。
  - 打开调用形态照 `run-api.ts`（本插件自有路由用相对路径，不走官方 host base）：`content-type: application/json`、`signal` 透传；错误信封解 `{ error: { code, detail } }`，体非 JSON 时只留状态码（与 `apps-api.ts` 的 `openInAppErrorOf` 同形）。
- 未做（属后续任务边界）：图标/文案/记忆回落（4.2–4.3）、菜单消费与 in-flight 门（4.4–4.6）、装配期取用（4.5 `mount.ts`）。
