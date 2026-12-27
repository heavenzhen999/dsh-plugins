---
VERDICT: APPROVED
TASK: 3
RC: 0
REVIEWER: 独立任务评审者（kiro-review 协议）
---

# review-3 · Core：client 合并层（`_Boundary: BuiltinEditorsClient_`）

评审依据：`kiro-review/SKILL.md` 机械化检查 1–6 + 判断检查 7–12；证据取自工作树实际状态
（`git status --porcelain`）、两新增文件全文、design.md 257–280 / 289–310 / 99–132、requirements.md 21–25、43、
research.md 74–79 / 86–91、tasks.md 35–42。实现者回执 `impl-3.md` 仅作上下文，未采信其结论。

## 事实基线

```
$ git status --porcelain
?? .kiro/specs/20261110-qoder-builtin/task-back/impl-3.md
?? packages/dsh-open-in-editor/src/client/components/menu/builtin-editors.ts
?? packages/dsh-open-in-editor/tests/client/components/menu/builtin-editors.spec.ts
$ git diff --stat        # 无输出：对已跟踪文件零改动
```

即：本任务只新增「实现 + 测试」两个文件，未触碰任何既有文件（无 React 组件、无槽注册、无 host、
无 `shared/protocol.ts`、无组合根改动）。design.md:112 的 `client/menu/builtin-editors.ts # 新` 与之逐字吻合。

## 机械检查

| 检查 | 结果 |
| --- | --- |
| 1 回归安全 | `pnpm -C packages/dsh-open-in-editor test` → **RC=0**，`Test Files 28 passed (28)` / `Tests 438 passed (438)`（日志 `/tmp/review-3-test.log`） |
| 2 占位标记 | `rg 'TBD\|TODO\|FIXME\|HACK\|XXX'` 两文件 → 无命中（RC=1） |
| 3 硬编码密钥 | `rg -i 'api[_-]?key\|secret\|password\|token\|bearer'` → 无命中（RC=1） |
| 4 边界遵守 | **WITHIN**：仅 `src/client/components/menu/builtin-editors.ts` + `tests/client/components/menu/builtin-editors.spec.ts`，均在 `BuiltinEditorsClient_` 内 |
| 5 RED 阶段证据 | **VERIFIED**：`task-back/impl-3.log` 有 `RC=1` 与 `Cannot find module '.../builtin-editors.ts'`，其后同文件 `RC=0` |
| 6 运行时敏感静态检查 | `pnpm -C packages/dsh-open-in-editor typecheck`（`tsc --noEmit`）→ **RC=0**（日志 `/tmp/review-3-tsc.log`）。包内无 lint 脚本，按 diff 定向抽查：类型 import 全部带 `type` 修饰、`OPEN_IN_EDITOR_API` 是唯一值 import 且按值使用、无未解析全局、无新增运行时依赖 |
| 边界审计 | **CLEAN**：无跨边界隐藏依赖；探测缓存与合并的消费方（菜单/`mount.ts`）全部留在任务 4.x |

## 判断检查

### 需求 1.1–1.4 逐条对应（requirements.md:21-24）

| 需求原文 | 实现（`builtin-editors.ts:112-128`） | 用例（断言顺序与成员） |
| --- | --- | --- |
| 1.1 qoder 位置 = VSCode 在官方名册中的位置 | `vscodeIndex` 取自**移除 vscode 前**的 `base`，插入到移除后的列表同一下标（`insertAt` + `copy` + `splice`，末位时按 splice 语义落末尾） | spec:144 `['cursor','vscode','iterm'] → ['cursor','qoder','iterm']`（`toEqual` 全量成员+顺序） |
| 1.2 qoder 可用时从两个菜单可见列表隐藏 VSCode | 同一分支 `base.filter(id !== 'vscode')`（research.md:86-91「隐藏只在可见层」） | 同上，末尾断言无 `vscode` |
| 1.4 vscode 不在 → 插 cursor 之后；cursor 也不在 → 首位 | 两分支各一行（`cursorIndex + 1` / `0`） | spec:149 `['zed','cursor','warp'] → ['zed','cursor','qoder','warp']`；spec:154 `['zed','warp'] → ['qoder','zed','warp']` |
| 1.3 qoder 未装 → 原样返回 | `if (!editors.some(...)) return apps` | spec:159 **`expect(merged).toBe(apps)`**（引用相等）+ 内容相等 |

结论：四组边界各有独立用例，全部以 `toEqual` 断言**完整数组**（顺序 + 成员），无一例仅断言长度或 `toContain`。
任务「可观察：四组合并边界用例全绿」成立。

### 纯函数性（design.md:269、279「Risks：合并必须幂等」）

- 无 I/O、无 React/ctx/locale 依赖（模块头文档声明，实际 import 仅 `../../shared/protocol.ts` 类型 + 一个路由常量）。
- 不改入参：先 `filter`/`[...apps]` 再 `splice`，`editors` 只做 `some` 读；spec:166 用快照断言 `apps`/`editors` 均未变。
- 「未装返回同一引用」语义（design.md:273「同引用即可」）**一致实现**并以 `toBe` 写在测试注释与断言里（spec:5、spec:159）；
  返回类型是 `readonly string[]`，使下游在 TS 层无法就地改写共享名册（`app-labels.ts` 的常量）。见 FINDINGS 2。
- 幂等（design.md:279）：已在列表内先摘除再插入；spec:177 对三组输入连续合并两次断言内容稳定且 `qoder` 不重复，
  spec:190 额外覆盖 `['cursor','qoder','vscode']` 异常输入。

### 缓存三态（design.md:268「成功才缓存、失败不缓存、并发单飞，语义照 apps-api.ts」）

逐行对照 `apps-api.ts:72-106`：缓存命中直接 `Promise.resolve`、`editorsInFlight ??=` 单飞、失败不写缓存、
`signal` 只包本次等待——**同形同语义**，非近似复刻。

- 成功（含空表）缓存：spec:62 两次调用后 `expect(calls).toHaveLength(1)`；spec:69 空表同样只发一次。
- 失败可重试（硬断言）：spec:87 预设非 2xx / 网络 reject / 非法 JSON / 成功 四段响应，前三次均 `[]`，**第四次成功并写缓存**，第五次命中缓存；
  `stubFetch` 对多余调用直接 `throw 'unexpected fetch call'`，故「失败后重试确实再发请求」由响应序列与第五次缓存命中双向钉死。
- 并发单飞（硬断言）：spec:108 `Promise.all` 两次并发 → `expect(calls).toHaveLength(1)`（请求计数）。

### `openBuiltinEditor`（design.md:274、252）

- 非 2xx 抛错，message 同时含状态码与错误码：spec:210 `'open-editor: HTTP 400 (entry-not-found)'`（`rejects.toThrow` 精确串）；
  spec:215 断言 `502` + `launch-failed` + `ssh-session`（对齐 design.md:318 SSH → 502/launch-failed/`detail.reason=ssh-session`）。
- 错误信封解析 `payload.error.code` / `.detail` 与 host 实际发出形状一致（`routes/open-editor.ts:54-57` `{error:{code,detail?}}`，protocol.ts:119-121 `OpenError`）。
- 请求体形状 = `OpenEditorRequest`：`const body: OpenEditorRequest = { editorId, cwd: path }`（编译期收口），spec:202 断言 JSON 逐字段相等。
- 2xx → 不抛错（spec:205），`signal` 透传（spec:241）。

## FINDINGS

1. **[Suggestion] `openBuiltinEditor` 的错误只以 message 承载状态码与错误码，未留本地化缝**
   —— 就任务 3 与 design.md:274（「非 2xx 抛带状态码与错误码的 Error」）而言**合规**，但与同包姊妹实现形成口径差：
   `run-api.ts:19,35` 用共享包 `openErrorMessage(error, t)` 抛**已本地化**文案，`workspace-menu/rows.tsx` 的注释亦为
   「错误文案优先用底层 `Error`（已是本地化文案）」。`builtin-editors.ts:138` 抛的是
   `open-editor: HTTP 400 (entry-not-found) detail=…`。**后果**：若任务 4.4 直接把它交给行组件，中文界面会出现英文原文；
   若要复用 `openErrorMessage`，4.4 需从 message 里正则抠码，或给本文件加 `t` 形参（而 4.4 的 `_Boundary` 是
   `OpenInAppMenu`/`WorkspaceMenuRows`，改本文件属越界）。**建议**：由控制器在 4.4 派发时明确「错误本地化在哪一层落地」，
   二选一并写进派发文本；本任务的三个纯函数保持无 locale 是正确的，但 `openBuiltinEditor` 是唯一的错误出口，值得显式定夺。
   不阻塞本任务。

2. **[FYI] 「成功空表也缓存」的可见后果** —— design.md:268 只写「成功才缓存」，而空表是合法成功载荷
   （protocol.ts:65「空表合法」，design.md:315「探测失败 → 返回空表；client 当作未装」），故此策略**被 design 允许**，
   不构成需求 1.1 的违反（1.1 的成立时点是探测时）。可见后果：会话进行中才装好 Qoder 时，菜单不会自愈，
   须刷新页面或调用导出的 `resetBuiltinEditorsCache()`（该函数目前仅测试使用，生产无刷新入口）。
   需求 1.1 未要求实时重探，故**非阻塞**；若产品要「装完即刻可见」，属新需求而非本任务缺陷。

3. **[Suggestion] 200 但载荷非法被当作「成功空表」缓存**（spec:69 明写该语义）—— `toBuiltinEditors` 对解析不到的载荷
   返回 `[]` 并按成功写缓存，于是「一次畸形的 200」会让 Qoder 在本会话内一直判为未装，而 design.md:268 的原则是
   「失败不缓存」。建议把「载荷非法」归入失败（`probeBuiltinEditors` 返回 `null`）以保留重试能力；当前行为有测试与注释
   表明是刻意的，故不阻塞。

4. **[Suggestion] 可再加固两处机械性**：`isBuiltinEditorStatus` 只接受 `id === 'qoder'`（本期 `BuiltinEditorId` 只有一个值，
   与 design.md:292 一致，但将来加编辑器要记得放开）；失败重试用例未显式写 `expect(calls).toHaveLength(4)`，
   现依赖 `stubFetch` 的「多余调用即 throw」间接固定，显式计数更直观。

5. **[FYI] 空表/未装返回同一引用** —— 语义与 design.md:273 一致且在测试与 `readonly` 返回类型上双重收口，
   `apps-api.ts` 无此先例但不冲突；下游（任务 4.x）须遵守「不改写可见列表」的约束，勿对返回值 `sort`/`splice`。

## 结论

任务 3 的三项交付（探测缓存三态、合并四规则、打开调用）均有可判别用例与硬断言，边界未外溢，回归与类型门全绿。
判定 **APPROVED**；FINDINGS 1 是 4.4 的派发约束，2–4 为非阻塞改进。
