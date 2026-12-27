结论=MANUAL_VERIFY_REQUIRED ｜ RC=0

STATUS: MANUAL_VERIFY_REQUIRED
TASK: 7.2（完成断言 · `FEATURE_GO` 候选）
COMMIT: 663ec08（工作区 `git status --porcelain` 仅两条未跟踪的 `task-back/*.md` 证据文件，源码/测试零改动）
SMOKE_RC: 0
REQUIREMENTS_COVERED: 21/21
RAW_LOG: `task-back/assert-feature.log`｜`task-back/smoke-7.2.log`（`.log` 不跟踪）

## 判定摘要

五项要件中，**四个自动化要件全部成立**（全量套件、运行时冒烟、需求覆盖、跨任务集成、设计对齐——其中设计对齐为第 5 项，同样成立）；
但 `validate-full.md:46-58` 列出的 **3 条手动观察项至今无人在真 GUI 上确认**，`task-back/` 内无任何人工观察记录。
据本任务「结论口径（严格）」第二条与 `kiro-verify-completion` 的 `FEATURE_GO` 规则，**不得**以「测试全绿 + 冒烟 RC=0」替代实机观察，
故结论定格 **`MANUAL_VERIFY_REQUIRED`**。自动化侧 `RC=0`（无失败项）。

---

## 要件 1 · 全量套件结果 → **成立**

**证据**
- `task-back/verify-full.md`：`RC=0`、失败清单无（0 项）、9/9 门绿（lint / fmt:check / check:repo / check:standards / check:gate /
  check:git / typecheck / test / build），10 个包 210 测试文件 / 3,709 例全 passed；主体包 `dsh-open-in-editor` 28 文件 484 例。
- **新鲜性（本任务自行核实，非采信自述）**：`git log --oneline -1` = `663ec08`；`git status --porcelain` 仅输出
  `?? .kiro/.../task-back/validate-full.md`、`?? .kiro/.../task-back/verify-full.md`（证据文件本身，未跟踪），
  **`packages/**`、`tests/**` 无任何改动**。
- 全量门实测点为 `afe548e`，其后 `afe548e → 663ec08` 仅有文档整改；`validate-full.md:19-23` 已用
  `git diff --stat 663ec08~1 663ec08 -- 'packages/*/src' 'packages/*/tests'`（空输出）证明源码/测试零改动，并按纪律未重跑全量门。
  复判时补跑的最小门禁：`check:standards` RC=0、`fmt:check` RC=0。

**结论**：证据新鲜（代码在证据之后无改动 → 按 `kiro-heaven-custom`「新鲜」判据，重跑不成立，直接引用）。**成立，不重跑。**

---

## 要件 2 · 运行时冒烟 → **成立（实测，非引用）**

**前置探测（本任务实跑）**：`which dsh` = `~/.nvm/versions/host/v22.20.0/bin/dsh`，`dsh --version` = `0.2.0-rc.2`；
`packages/*/lib/index.js` 存在 9 份（`scripts/smoke.mjs:66-79` 要求的 `lib/index.js` + `lib/client.js` 逐包齐备）。
脚本注释声明的两项前置（PATH 上有 dsh CLI、`lib/` 已构建）**均满足**，无需额外构建。

**实测命令与结果**（原文见 `task-back/smoke-7.2.log`）：
```
$ pnpm smoke > /tmp/smoke-7.2.log 2>&1; echo RC=$?
RC=0
[1/6] 产物齐全：9 包 × lib/index.js + lib/client.js
[2/6] 临时 profile 就绪：.../dsh-smoke-*/profiles/smoke
[3/6] bundle 挂载：9 个包已链入 profile
[4/6] 组合校验：9 个条目均在 roster 中
[5/6] 服务已启动：http://127.0.0.1:59773/?token=***，零未激活条目
[6/6] HTTP 可达：根路径 303
验证证据：启动冒烟（9 插件真 boot）｜ RC=0 ｜ 失败清单=无
```

**它到底验了什么**（读 `scripts/smoke.mjs` 后确认，不是「起得来就算过」）：① 逐包断言构建产物齐全（`:66-79`）；
② 用宿主 web 模板在临时 `DSH_HOME` 建 profile（`:85-95`）；③ 9 个 bundle 链入 profile（`:106-127`）；
④ 组合一次配置、断言每个插件条目进 roster（`:137-152`）；⑤ 真 boot 一次 web 服务，判据落在 **`did not activate` / `failed to import`
零命中 + 打印出可访问 URL**（`:216-225`；脚本注释明写 dsh 对插件 import 失败只降级 warning 且退出码照旧正常，
故必须判「零未激活条目」）；⑥ 对启动 URL 发一次请求断言 2xx/3xx（`:234-240`）。

**边界（如实标注）**：这是**无头启动冒烟**，证明「9 个插件产物真 boot 到第一个可用状态、服务可响应」；
它**不渲染 GUI**，因此**不能**替代下述三条手动观察项（会话头图标位 / 键盘焦点序 / 两菜单实机并存）。

**结论**：**成立**，SMOKE_RC=0。

---

## 要件 3 · 需求覆盖 → **成立（21/21，抽样自验 5 条）**

**证据**：`task-back/validate-full.md` §二覆盖矩阵 21 行，逐条给「实现位（文件:行）」+「测试位（文件 › 测试名）」，
统计行为 `21/21 条有实现位与测试位；满足 21；未满足 0；证据不足 0`（`:102`）。

**抽样自验（本次实读源码行，未采信矩阵自述）**

| 需求 | 矩阵所述实现位 | 实读结果 | 结论 |
| --- | --- | --- | --- |
| 1.2 | `builtin-editors.ts:122` filter 掉 vscode | `base.filter((id) => id !== VSCODE_ID)` 于 `mergeBuiltinEditors` 内，与 vscode 下标顶替同段 | ✅ 命中 |
| 2.2 | `rows.tsx:178-193` `visibleWorkspaceItems` | 函数确在 `:178`，`:183` 用 `new Set(mergeBuiltinEditors(...))`，`:184` `qoderAvailable` 前置，`:185-189` 保序过滤，`:193` 末尾追加 `copy-path` | ✅ 命中 |
| 3.5 | `rows.tsx:112-140` 可重置 inFlight 门 | `inFlight = useRef(false)`；在飞 `return` 整次忽略；`.then`/`.catch` 两路均 `inFlight.current = false`（注释明写「失败也释放（需求 3.5）」） | ✅ 命中 |
| 4.4 | `rows.tsx:326-331` `copyPath.failed` 行内 | 非 ok 分支 `setError(t('copyPath.failed'))` 且**不** `onClose()`；reject 分支同样 | ✅ 命中 |
| 6.1 | `worktree-manager-modal.tsx:634-640` 不传 `showCopyPath` | `<OpenInAppMenu path={row.path}` 后紧接注释「不传 showCopyPath（契约缺省 → 渲染复制行，需求 6.1）」，确无该 prop | ✅ 命中 |

另核对需求条数：`requirements.md` 六条需求下验收标准实为 4+4+5+4+3+1 = **21**，与矩阵行数一致。

**结论**：**成立**，21/21，抽样 5 条全部命中矩阵所述行号与行为。

---

## 要件 4 · 跨任务集成 → **成立**

**4.1 三条路由在组合根可达**
- 注册表：`src/routes/index.ts:28-35` `makeRoutes` 返回 `[makeRunRoute(deps), makeEditorsRoute(...), makeOpenEditorRoute(...)]`，三条共用同一份 `RouteDeps`（注释明写「三条路由共用同一份 RouteDeps」，`editorRuntime` 在组合根装配一次、寿命 = fiber）。
- 组合根真实装配：`src/index.ts:100` `const editorRuntime = makeEditorRuntime(ctx)`；`src/index.ts:117` `makeRoutes({ dirExists: realDirExists, runtime, editorRuntime }).routes.map(...)` —— 装配 → 注册链闭合。
- 测试：`tests/routes/index.spec.ts:140-146` 断言 `routes.map(r => r.path)` 恰为 `[run, editors, open-editor]` 全清单且全 `kind === 'exact'`；`:151` 断言路径无重复。

**4.2 两处菜单共用同一能力层**
- 会话头：`open-in-app-menu.tsx:431` `const visible = mergeBuiltinEditors(...)`，`:485` `openBuiltinEditor(editorId, target, ...)`。
- 工作区行：`workspace-menu/rows.tsx:183` `new Set(mergeBuiltinEditors(appIds, editors))`，`:130` `openBuiltinEditor(QODER_ID, props.cwd)`。
- 两处 import 同一模块（`open-in-app-menu.tsx:29`、`rows.tsx:43` 均自 `menu/builtin-editors.ts`），无第二份合并实现。

**4.3 关键断言（一线）**
- `tests/routes/index.spec.ts:139-151`：全清单 + 无重复（上引）。
- `tests/behaviors/index.spec.ts:198`「两个开关都关 → 三条路由（含两条新路由）一起不可达；单开一个 → 全部恢复可达」——把三条路由当作一个整体做门控断言；`:274` 另断言 `/open` 与 `/open-list` 命令始终注册、不受两开关门控。
- `tests/client/components/menu/service-face.spec.tsx:476`「四 props（只给 path，其余走契约缺省）→ **Qoder 行在、vscode 行不在、复制行在末尾**」；`:491`「git-worktree 弹窗真实调用（path + onError，不传 showCopyPath）→ 同上三断言」——**服务面与工作区弹窗共吃同一份呈现能力**的直接证据。

**结论**：**成立**——组合根一处装配、三条路由一次注册、两处菜单同一 `mergeBuiltinEditors` / `openBuiltinEditor`，服务面三方复用同一能力层。

---

## 要件 5 · 设计对齐 → **成立（逐条 `文件:符号`）**

| design.md 组件/契约 | 代码落点（`文件:符号`） | 结论 |
| --- | --- | --- |
| `EditorRuntime`（design.md:192-223） | `src/behaviors/core/editors.ts:51` `interface EditorRuntime`、`:75` `makeEditorRuntime(ctx, internals)`、`:40` `class EditorLaunchError` | ✅ 落点齐（detect/launch 形状、SSH 先于解析、复用错误码见 `validate-full.md:187`） |
| `EditorsRoute`（:225-241） | `src/routes/editors.ts:29` `makeEditorsRoute(deps: EditorsRouteDeps): WebRoute` | ✅ |
| `OpenEditorRoute`（:241-256） | `src/routes/open-editor.ts:62` `makeOpenEditorRoute(...)`；状态码表单源 `:42-52` `STATUS_BY_CODE`（`launch-failed → 502`） | ✅ 校验序 loopback→JSON→字段→目录→表内→启动 逐段对应 |
| `BuiltinEditorsClient`（:259-279） | `src/client/components/menu/builtin-editors.ts:63` `loadBuiltinEditors`（缓存/单飞）、`:91` `resetBuiltinEditorsCache`、`:112` `mergeBuiltinEditors`（合并四规则）、`:146` `openBuiltinEditor` | ✅ 四符号齐，命名与 design 的「客户端合并层」一致 |
| 使用点 ①（:281-287） | `src/client/components/menu/open-in-app-menu.tsx:431` `visible = mergeBuiltinEditors(...)`、`:446` 记忆命中校验 | ✅ |
| 使用点 ②（:281-287） | `src/client/components/workspace-menu/rows.tsx:178` `visibleWorkspaceItems`、`:130` `openBuiltinEditor(QODER_ID, props.cwd)`、`:309-350` `CopyPathRow` | ✅ |
| 装配器 / 语言订阅（:281-287、2.4） | `src/client/components/workspace-menu/mount.ts:129` `visibleWorkspaceItems(...)`、`:248` `deps.subscribeLocale?.(() => renderRows())`；`src/client/index.ts:291` `subscribeLocale` | ✅ |
| 依赖方向（:43-50） | `builtin-editors.ts` 无 `@deepseek-ai/*` 值依赖；`menu/builtin-editors` 被两个使用点引用、无反向 import | ✅ |

**结论**：**成立**。五项组件/契约在代码中均有真实符号落点，两处使用点各就其位。
（非阻塞规格侧欠账保留：`design.md:129` 未回填 Notes 138 的 `writeClipboard` 取值导入裁定，`tasks.md:91` 任务 5 的 `_Requirements_` 追溯错配——
两项均属文档/规格面，不影响本要件的代码对齐判定，按边界本任务不改。）

---

## 手动观察项清单（**未完成——本次结论的唯一阻断源**）

以下 3 项在 `validate-full.md:46-58` 即被列为「无法由单测覆盖」，本任务核对 `task-back/` 全部产物，
**无任何人工在真 GUI 上的观察记录**；无头启动冒烟（要件 2）不渲染 GUI，不能替代。

| # | 观察项 | 在哪观察 | 什么算通过 | 对应需求 | 状态 |
| --- | --- | --- | --- | --- | --- |
| M1 | 会话头 Qoder 行**图标位** | 已装 Qoder 的实机 GUI（`dsh web` 起本仓 profile）→ 会话头「打开方式」菜单 | Qoder 行图标与相邻官方编辑器行图标落在**同一图标槽**内对齐，无空槽、无错位 | 2.3（「图标位」一半） | ⏳ 未观察 |
| M2 | **键盘焦点序与焦点环** | 同上，打开会话头菜单后按 `Tab` / 方向键 | 焦点在「官方行 → Qoder 行 → 复制行」间顺序移动；Qoder 行可获得**可见焦点环** | 2.3（「键盘可达性」一半） | ⏳ 未观察 |
| M3 | **两菜单实机并存** | 会话头「打开方式」菜单 **与** 工作区行「…」菜单各开一次 | 两处**都**出现 Qoder 行、**都无** VSCode 行；两处点开 Qoder 均成功启动（`design.md:336` 的手动 E2E） | 2.3 / 2.1 / 1.2 / 3.2 | ⏳ 未观察 |

**归属说明（不构成 `NO-GO`）**：M1/M2 缺的是平台包 `@deepseek-ai/dsh-client-ui-primitives` 的真实 `Menu`
渲染行为（`MenuItem.icon` 槽、roving focus），本 feature 既不能实现也不能在自己的测试里观测（单测用 `tests/stubs/ui-primitives.ts` 替身），
归属 **UPSTREAM**；本插件侧由「单一 `officialItems.map` 为每行供同一 `icon` 槽」（`open-in-app-menu.tsx:555-578`，无按 id 分叉）构造性保证。

---

## 未满足要件

| 要件 | 状态 | 缺什么 |
| --- | --- | --- |
| 1 全量套件结果 | ✅ 成立 | — |
| 2 运行时冒烟 | ✅ 成立（RC=0） | — |
| 3 需求覆盖 | ✅ 成立（21/21） | — |
| 4 跨任务集成 | ✅ 成立 | — |
| 5 设计对齐 | ✅ 成立 | — |
| **手动观察项 M1–M3** | ❌ **未满足** | 无人在真 GUI 上确认图标位对齐 / 焦点序与焦点环 / 两菜单实机并存；见上表「在哪观察 / 通过判据」 |

**→ 补齐方式**：由人在已装 Qoder 的实机 GUI 依上表三项逐一观察并回填结论（通过 / 不通过 + 观察记录）后，
方可改判 `FEATURE_GO`。**不得**以「测试 3,709 例全绿 + 冒烟 RC=0」替代这三项。

---

## 交付登记（承接 `validate-full.md:216-217` 整改项 3）

`dsh-git-worktree` **本期未提版本（保持 0.14.2，用户 2026-11-10 裁决）**。但该包用户可见行为已变：
`worktree-manager-modal.tsx:634-640` 不再抑制复制行，管理弹窗行下拉现多出「复制工作区绝对路径」。
**该行为变化将在下次发版时随 `docs/limits/git-worktree.md` 与 README 一并对齐**。本 feature 已在本文件登记，避免下一版无从追溯。

**BLOCKED_TASKS**：无（`tasks.md` 无 `_Blocked:_` 标记）。
