---
STATUS: APPROVED
TASK: 12.6
RC: 0
EVIDENCE: task-back/review-12.6.md
---

## 评审摘要

1. 第 2 轮复评：三处整改均落到纸面（`limits:24`、`limits:45`、`README:55`、`README:58`），独立核对代码后口径一致，判定 APPROVED。
2. `limits:45` 已为「三条 host 路由」并逐条列出 `GET /editors`、`GET /icon/<id>`、`POST /open-editor`，与 `src/routes/index.ts:32-40` 同为三条、同为常驻注册。
3. `limits:24` 已收窄为「探测与启动两条数据面路由」，并注明图标由 `<img>` 直取；`editors-api` 确实只调这两条。
4. `README:58` 首句已统一为已装判定口径且与 `limits:38` 逐字同口径；`README:55` 已补 `finder` / `terminal` 的 `open -a` 包装例外，候选 `open` / `xdg-open` 与名册一致。
5. 全仓 grep 旧口径关键词（可解析到 / 可执行文件探测 / 两条路由 / 两条 host）零命中，未引入新的新旧并存。
6. 未改坏别处：diff 新增仅上述四处，三节结构、版本头 `v0.11.0`、测试矩阵沿革均原样；`pnpm check:repo` RC=0。
7. 遗留 Suggestion：`limits:24` 新句有双「由」语病（不阻断）；design.md:60-68 缺 Windows/Linux 图标的 Revalidation Trigger 仍待 13.1 承接（本票边界外）。

## 证据明细

### 机械检查

- 门禁：`pnpm check:repo` → `RC=0`，「check:repo通过（扫描 18 段 / 9 包（插件包 8 + 源码直出共享库 1））」（`/tmp/r126-gate2.log`，本次复评自行运行）。
- TBD/TODO/FIXME/HACK/XXX：两文件零命中（第 1 轮已核，本轮 diff 未引入新文本外的标记）。
- 密钥模式：零命中。
- 旧口径残留 grep：`可解析到|可执行文件探测|两条路由|两条 host` 在 README 与 limits 上零命中（`grep` RC=1）。
- Boundary：改动仍为 `docs/limits/open-in-editor.md` + `packages/dsh-open-in-editor/README.md`；未跟踪文件为 `task-back/impl-12.6.md`、`task-back/review-12.6.md`（流程产物）。
- diff 增量：首轮 81 行 → 本轮 97 行，多出的正是四处整改，无其它段落被改写。

### 逐处核实（对照代码，不采信自报）

1. `docs/limits/open-in-editor.md:45`：现文「本包三条 host 路由（`GET /api/dsh-open-in-editor/editors`、`GET /api/dsh-open-in-editor/icon/<id>` 与 `POST /api/dsh-open-in-editor/open-editor`）常驻注册，不随开关摘除」；`routes/index.ts:32-40` 三条路由无条件装配，`routes/icons.ts:126` 以 `prefix` 注册，与 README:92 的「三条」一致。✓
2. `docs/limits/open-in-editor.md:24`：现文「它按本包探测与启动两条数据面路由取数据（图标由 `<img>` 由浏览器直取 `/icon/<id>`，不经菜单模块）」；`client/menu/editors-api.ts` 只含探测与打开请求，`icon.tsx:60` 由 `<img src>` 发起取图。事实成立。文字层面「图标由 `<img>` 由浏览器」双「由」，属语病（Suggestion，不阻断）。✓
3. `packages/dsh-open-in-editor/README.md:58`：现文首句「该行是否出现只由已装判定决定（macOS 看 `/Applications/Qoder IDE.app` 是否存在，其余平台按 `qoder` 命令名解析），无单独开关」；`editor-catalog.ts:387-391` 的 qoder 声明 `macApp: ['/Applications/Qoder IDE.app']`、`candidates` 首项 `qoder`，`behaviors/core/editors.ts:193-227` 对已声明安装源的行不退回命令解析。与 `limits:38` 同口径，与 `README:55` 无矛盾。✓
4. `packages/dsh-open-in-editor/README.md:55`：现文补「`finder` / `terminal` 等 `open -a` 包装行例外，其启动命令是包装命令本身（`open` / `xdg-open`），仍按候选名解析一次」；`editors.ts:230-238` 的 `usesOpenWrapper` 分支与 `editor-catalog.ts:133-137`（finder）、`:357-363`（terminal）的 `candidates: ['open', 'xdg-open']`、`args: ['-a', …]` 完全对应。✓

### 其余判据复核

- 三节结构：仍为 7 / 28 / 41 三节，无第四节；`R-2-CM-PKG-6` 满足。
- 不该动的没动：README:3 与 `limits:3` 仍 `v0.11.0`；README 测试矩阵沿革、limits 版本头均未进入 diff。
- 缺口口径：limits 三条新缺口（不打包品牌图标 / 仅 macOS 提取 / 失败回落且缓存）与 design.md:25、:29·:51、:309 一致；`:774` 与 Revalidation Triggers 的缺漏属 design 自身问题，仍由控制器在 13.1 跨任务一致性核对时补一条 trigger，本票不动 design.md（Suggestion，边界外）。
