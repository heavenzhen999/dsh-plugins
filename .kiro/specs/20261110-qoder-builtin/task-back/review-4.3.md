---
VERDICT: APPROVED
TASK: 4.3
RC: 0
---

## 评审摘要

任务 4.3（会话头菜单呈现与默认选择）在 `_Boundary: OpenInAppMenu_` 内完成：`visible` 改由
`mergeBuiltinEditors(named, builtinEditors)` 输出，主按钮 `currentApp` 落在合并后的可见列表上，
新增 9 例组件测试覆盖需求 1.2 / 2.1 / 2.3 / 2.4 / 5.1 / 5.2 / 5.3。真实改动只有
`src/client/components/menu/open-in-app-menu.tsx`（+28/−5）与 `tests/client/components/menu/open-in-app-menu.spec.tsx`（+165），
host、协议、`builtin-editors.ts`、工作区行菜单均未触碰；点击语义（`openBuiltinEditor` + 写记忆）仍留在 4.4，
qoder 行点击与官方行同形走 `launch()`。测试 452 passed / typecheck RC=0。

派发重点核查六项结论：① 可见列表驱动 **通过**；② 默认选择三规则 **通过**（三条独立用例，断言的主按钮
`aria-label` 与 `onClick` 绑定的 `currentApp` 同源）；③ 图标兜底 **通过**（无新品牌资源，走既有
`openInAppIconUrl` + `onError` → `FallbackIcon`）；④ 行结构与键盘可达 **证据不够但可接受**（受
`tests/stubs/ui-primitives.ts` 替身能力边界所限，且该文件在任务边界之外，由特性级 `kiro-validate-impl` 承接）；
⑤ 任务切分 **通过**；⑥ 边界 **通过**。

## 证据明细

### 机械检查

| 检查 | 结果 | 依据 |
| --- | --- | --- |
| 回归安全 | PASS RC=0 | `pnpm -C packages/dsh-open-in-editor test` → `Test Files 28 passed (28)` / `Tests 452 passed (452)`，日志 `/tmp/review-4.3-test.log` |
| 静态检查 | PASS RC=0 | `pnpm -C packages/dsh-open-in-editor typecheck` → `tsc --noEmit` 无输出，日志 `/tmp/review-4.3-tsc.log` |
| TBD/TODO/FIXME/HACK/XXX | CLEAN | `rg -n 'TBD\|TODO\|FIXME\|HACK\|XXX'` 对两个改动文件零命中 |
| 硬编码密钥 | CLEAN | diff 无凭据/密钥字面量；新增常量仅 `QODER_ID`/`VSCODE_ID`/`CURSOR_ID` 三个编辑器 id |
| 边界遵守 | WITHIN | `git status --porcelain` 仅 `src/client/components/menu/open-in-app-menu.tsx`、`tests/client/components/menu/open-in-app-menu.spec.tsx`（+ 回执 `task-back/impl-4.3.md`） |
| 边界审计 | CLEAN | 未改 host 路由、`src/shared/protocol.ts`、`src/client/components/menu/builtin-editors.ts`、`src/client/components/menu/rows.tsx`；新增依赖方向 client → (已有) client 能力层，与 design.md:283「使用点」一致 |
| RED 阶段 | VERIFIED | `task-back/impl-4.3.md:20` 记录 `Tests 7 failed \| 444 passed (451)`，失败 7 例全在新 describe 内；原始输出 `task-back/impl-4.3.log` 存在 |

### 重点核查逐条

**1. 可见列表驱动 — 通过（证据够）。**
`open-in-app-menu.tsx:411-414` 的 `visible` 就是 `mergeBuiltinEditors(...)` 的返回值，官方名册（`named`）
只在入口处做 `appLabelKeyOf` 过滤与 terminal 家族折叠，没有任何 qoder 硬塞或数据层过滤（`apps` 状态保持
host 原样，qoder 不在 `apps` 里）。两条可判别用例：
- `open-in-app-menu.spec.tsx:625`（qoder 可用）断言行序 `[cursor, qoder, zed, 复制行]` 且
  `queryByText(tOf('vscode'))` 为 null —— 既钉「vscode 消失」，也钉「qoder 落在 vscode 原下标 1」
  （apps = `['cursor','vscode','zed']`，若插入位置错，顺序断言转红）。
- 同文件 `:635`（`editors: 'fail'`）断言行序 `[cursor, vscode, 复制行]` 且无 qoder 行。
两者输入不同、期望互斥，实现若退化成「不过滤」或「总插入」，各自必有一条转红。

**2. 默认选择三规则 — 通过（证据够）。**
实现 `:426` `const currentApp = visible.find((id) => id === readRememberedApp()) ?? visible[0]`，与
design.md:283 / 可追溯性 183-185 逐字一致；隐藏发生在 `visible` 之上下，5.2 的回落无需二次判断。
三条独立用例且都具备判别力（不是「恰好首项相同」）：
- 5.1 `:708-714`：记忆 `qoder`，`visible = [cursor, qoder]` —— 记忆项**不是**首项，断言
  `open.title{app=qoder}`，若实现退化为 `visible[0]` 则得到 cursor、转红。
- 5.2 `:717-723`：记忆 `vscode`（被隐藏），断言回落 `cursor`；若忽略可见性判断直接返回记忆，
  会渲染出 vscode 主按钮、转红。
- 5.3 `:726-732`：无记忆、apps `['vscode','cursor']` → `visible = [qoder, cursor]`，断言首项 qoder，
  同时间接钉住需求 1.4 的「首位落位」。
断言面（`aria-label = open.title{app: labelOf(currentApp)}`）确实绑定主按钮实际指向：同一 `currentApp`
同时供给 `:562` 的 `aria-label`、`:570` 的 `disabled`、`:575-576` 的 `launch(currentApp, ...)`，且
`:619` 的 `selectedId`；既有用例（如 `:516`）已用同一 label 定位主按钮并驱动点击路径，故「label 即绑定 id」
这一代理关系在被测组件里是单源的，不是测试侧猜测。

**3. 图标兜底 — 通过（证据够）。**
`git status` 无新增资源文件；行图标与主按钮图标都走既有 `openInAppIconUrl(id)`（`apps-api.ts:44-46`，
通用路由 `/open-in-app/icon/<id>`）+ `onError` → `failedIcons` + `FallbackIcon`（`:182-191`，
`data-testid="open-in-app-icon-fallback"`）。没有新增品牌图标、没有引用不存在的静态资源路径。
用例 `:671-683` 用 `fireEvent.error` 模拟 host 不提供 Qoder 品牌图标，断言 `img[src=.../qoder]` 消失且
fallback 出现 —— 覆盖需求 2.3 的「图标位」在主按钮侧的兜底行为。

**4. 键盘可达与行结构 — 不够但可接受（非本任务缺陷）。**
事实核对：`tests/stubs/ui-primitives.ts:150-194` 的 Menu 替身只渲染 `entry.label` 到
`button[type=button][role=menuitem]`，`renderEntry` 完全不读 `entry.icon`、无 roving tabindex/方向键逻辑。
因此本任务能拿到的证据上限就是实现者所述的两条：`rowShape()` 逐属性同形（`:646-656` 与 `:657-670`，tag/type/role/
disabled/haspopup/keyshortcuts 全等）与「原生 button 可聚焦」（`:687-702`）。
判断：这两条**不足以直接观测**需求 2.3 的「图标位」与真实菜单的方向键可达性（`:688` 的
`qoderRow.focus()` + `activeElement` 断言只是「原生按钮能获得焦点」，接近同义反复，判别力弱）。
但这属测试基建能力边界，不属本任务实现缺陷，理由有三：
(a) qoder 行与官方行**由同一段代码产出**——`:495-513` 的 `officialItems = visible.map(...)` 是唯一的行
构造点，行内没有任何按 id 分叉（icon 也走同一 `failedIcons.has(id) ? FallbackIcon : <img>` 表达式），
故「与其它编辑器行一致」在源码层是构造性成立的，不需要逐行断言；
(b) 要观测 icon 槽必须扩 `tests/stubs/ui-primitives.ts` 的 `renderEntry`，而该文件不在
`_Boundary: OpenInAppMenu_` 内，本任务扩它反而是边界外改动；
(c) 真实 Menu 的 roving focus / 图标槽属平台包行为，插件侧只负责「同形入口」，跨包行为应由特性级在
真实 shell 核验。
承接方：`tasks.md:97` 那条依赖 4.3–4.7 的**特性级校验任务**（`kiro-validate-impl`）在真实界面核验
qoder 行的图标位、勾选态与方向键可达；若后续要自动化补强，需在派发中显式放行
`tests/stubs/ui-primitives.ts` 扩 `icon` 槽渲染。本项按 Suggestion 记，不阻塞。

**5. 任务切分 — 通过。**
点击语义未在本任务落地：`:628-632` 对非自定义 id 一律 `launch(id, resolvedPath, ...)`（走官方
`openWithApp`），与官方行完全同形；`open-in-app-menu.tsx` 未 import `openBuiltinEditor`（仅
`loadBuiltinEditors` / `mergeBuiltinEditors`），`writeRememberedApp` 仍只在 `launch` 成功后调用。
tasks.md:63 的 4.4 承接该语义，与本任务边界吻合。
附带 FYI（非缺陷）：在 4.3 合并落地的此刻，点击 qoder 行会以 `app=qoder` 打到官方 `/open-in-app/open`
并被 host 拒绝——这正是 4.4 要替换的中间态，范围划分上可接受，但意味着 4.3 单独上线时 qoder 行「可见不可用」。

**6. 边界 — 通过。** 见机械检查「边界遵守 / 边界审计」两行；`loadBuiltinEditors` 的接口与缓存语义
沿用任务 3 的实现，本任务只做消费（design.md:277「OpenInAppMenu 在挂载 effect 内调用探测并合并」）。

### 非阻塞发现

1. **Suggestion** — `open-in-app-menu.spec.tsx:635` 用例名为「探测失败 / 空表」，但只断言了 `'fail'`
   分支；`editors: []` 的空表分支没有独立断言（默认 stub 会返回空表，但未被 4.3 用例显式钉住）。
   建议后续补一条 `stubFetch({ apps: ['cursor','vscode'], editors: [] })` 用例，与 1.3「未装」语义对齐。
2. **Suggestion** — 行结构与图标位的真实态证据缺口（第 4 条），承接见上。
3. **FYI** — 探测竞态：`apps` 与 `builtinEditors` 是两个独立 await，若 qoder 结果先到而 `apps` 仍为
   `null`，`visible` 会瞬时为 `['qoder']`（`merge([], [qoder])` 走「首位落位」），主按钮短暂指向 qoder，
   随后 `apps` 到达再跳位到 vscode 原下标。既有实现同样是「apps 未到时列表为空」（`:419` 只对
   `apps !== null` 判空态），属同一类加载态抖动，量级一帧，不构成需求违反；若后续要求无闪断，
   可在 `apps === null` 时延迟渲染 qoder 行。
4. **FYI** — `:426` 在 `Array.prototype.find` 的谓词内逐元素调用 `readRememberedApp()`（每次读一次
   localStorage），列表长度量级下无性能问题，仅为可读性备注（提到渲染期一次读取会更直白）。

### 测试判别力自查

若把 `visible` 回退为 `named`（不合并），用例 1（qoder 行出现 / vscode 消失）与 5.1/5.3 转红；若把
`currentApp` 改为 `named.find(...)` 或去掉 `?? visible[0]`，5.2 转红；若删除 `onError` → `FallbackIcon`
兜底，用例 3 转红；若把行文案改成渲染期快照（不在渲染时取 `t`），用例「切换语言」转红。四条破坏路径
均有对应用例，未发现「搭架子式」空断言。
