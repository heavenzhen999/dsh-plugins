---
STATUS: DONE
TASK: 5.2
RC: 0
EVIDENCE: task-back/impl-5.2.md
---

## 变更摘要

只改测试：`tests/routes/{editors,open-editor,icons}.spec.ts`（`index.spec.ts` 已由 5.1 按新语义重写，本票核验后未再改动）。

1. `editors.spec.ts`：新增「三平台载荷」矩阵（darwin / win32 / linux 各一轮，核对 `resolved` 语义 —— darwin 为 bundle 路径、win32/linux 为可执行路径）+ 线字段键集不随平台变；纠正两条与新语义冲突的旧断言（`explorer` 在 darwin 上不出行、`resolved` 不再取包内主程序）。
2. `open-editor.spec.ts`：新增「启动形态按平台」（darwin `open -a <bundle>`、linux/win32 直拉可执行）+「SSH 先于解析（零解析、零存在判定、零 spawn）」+「解析全败 `command-not-found` 且 `detail.tried` 按链序」；名册全量逐项用例按「未声明本平台链=解析全败（非名册外）」重写。
3. `icons.spec.ts`：已装夹具的 `resolved` 改为应用包路径，清掉残留的包内可执行形态。

基线 3 红（editors 2 / open-editor 1）→ 现 `tests/routes` 92 passed / RC=0；包级 `test` = 25 failed / 616 passed（641），typecheck = 5 条（全 `TERMINAL_ROW_ID`）。

## 证据明细

### 覆盖矩阵（票面 5 项 → 用例）

| 票面要求 | 落点 | 用例 |
|---|---|---|
| 三平台载荷 | `editors.spec.ts` · 三平台载荷 | darwin bundle 命中（`resolved` === `/Applications/Visual Studio Code.app`）、win32 固定路径命中（=== `C:/Program Files/Microsoft VS Code/Code.exe`）、linux 命令名解析命中（=== `/usr/local/bin/code`）、键集恒 `{id,name,resolved}` |
| macOS 启动形态 | `open-editor.spec.ts` · 启动形态按平台 | darwin → `launch({command:'open', args:['-a', bundle, '<cwd>']})`；linux / win32 → `launch({command:<可执行绝对路径>, args:['<cwd>']})`（均经真实 `makeEditorRuntime` + 注入平台/磁盘视图） |
| SSH 拒绝 | `open-editor.spec.ts` · SSH 会话先于解析 | 502 + `launch-failed` + `reason:'ssh-session'`，且 `resolveExecutable` / `exists` / `launch` 三个替身零调用 |
| 解析全败的已试目标 | `open-editor.spec.ts` · 解析全败 | 400 + `command-not-found`，`detail.tried` 精确等于 `['code.desktop','code']`（vscode 的 linux 链序），`launch` 零调用 |
| 图标三种 404 / 两种 200 | `icons.spec.ts`（既有用例已覆盖，本票只清夹具） | 404：未知 id（`vim`）/ 名册内未装（`cursor`）/ 提取失败（`load → null`）+ 前缀后无 id；200：`image/png` 与 `image/svg+xml` 两种 `content-type` 且字节原样 |
| 「断言里不再出现包内可执行形态」 | 三份 spec | `grep -rn 'Contents/MacOS\|macExecutable\|包内可执行' tests/routes/` → 0 命中 |

### 每条关键断言「何时会红」

| 断言 | 红的条件 |
|---|---|
| `editorOf(payload,'vscode')?.resolved === bundle`（darwin） | 定位器把展示目标取成包内主程序路径，或 darwin 落到命令行解析（旧断言 `${bundle}/Contents/MacOS/Electron` 正是这样红的——见基线日志） |
| `not.toContain('explorer')`（darwin）/ `not.toContain('finder')`（win32、linux） | 平台专属行被错误地回落到 `resolveExecutable` 兜底（旧语义：未声明安装源的平台仍走可执行解析） |
| `expect(editorIdsOf).toContain('finder')`（darwin 只装命令行用例） | Finder 的 macOS 应用根失效，或载荷整体为空（该断言即「正控」，防止缺席断言变成假通过） |
| `launch` 收 `{command:'open', args:['-a', bundle, cwd]}` | darwin 应用包命中后仍直接拉可执行，或 `-a` / 参数序 / `{path}` 展开任一环节变了 |
| `launch` 收 `{command:'/usr/local/bin/code'}`（linux）/ `{command: exe}`（win32） | 非 darwin 也走了 `open`，或 argv 丢弃了 cwd |
| SSH 用例的 `resolve` / `exists` / `launch` `not.toHaveBeenCalled()` | SSH 判定被挪到定位之后（哪怕仍返回 502，也是零调用断言先红）——已由变异实验证实 |
| `detail.tried` 等于 `['code.desktop','code']` | `tried` 未按链序累积、只记最后一项、或桌面项不再被记为已试目标 |
| 名册逐项：`error.code !== 'entry-not-found'` + 声明行 200 / 未声明行 400 `command-not-found` | 名册收窄导致某项被判名册外，或平台链声明变化后未声明行仍被启动 |
| `launch` 调用次数 === 声明 linux 链的行数 | 未声明链的行仍起了进程，或声明行被跳过 |

### 变异实验（证伪能力，非仅推理）

临时把 `src/behaviors/core/locator.ts` 的 darwin bundle 分支与 `src/behaviors/core/editors.ts` 的 SSH 判定各加 `&& false`，跑两份 spec：恰好 2 红 —— `darwin 命中应用包 → open -a …` 与 `SSH 会话 → 502 …`；随后按备份还原，`git status --short -- src/` 空。证明这两条新断言确实是活的（原始输出见 impl-5.2.log 第 3 段）。

### 逐条验收标准核实

- 「三份路由测试全绿」：`CI=true npx vitest run tests/routes --maxWorkers=1` → RC=0，`Test Files 4 passed / Tests 92 passed`（4 份文件 = 票面三份 + 5.1 承接的 `index.spec.ts`）。
- 「断言里不再出现包内可执行相关形态」：`tests/routes/` 0 命中（`Contents/MacOS` / `macExecutable` / `包内可执行`）。`macExecutable` 唯一残留在 `tests/shared/editor-catalog.spec.ts:136` 的 `RETIRED_FIELDS` 清单里——那是 1.1 的「已退役字段不得回归」守卫，不在本票边界内。
- 中间态：包级 `test` = **25 failed / 616 passed**（641），恰好比 5.1 基线（28 failed / 605 passed / 633）少 3 红、多 8 条新用例；`typecheck` = 5 条，全 `TERMINAL_ROW_ID`（与 5.1 契约一致，未触碰）。
- `pnpm fmt:check` → RC=0（`icons.spec.ts` 夹具改短后经 `oxfmt --write` 归一）。

### 失败清单归属（25 条，全部 6.1/6.3）

`tests/client/components/menu/app-labels.spec.ts` 5、`service-face.spec.tsx` 6、`open-in-app-menu.spec.tsx` 4、`workspace-menu.spec.tsx` 3、`visible-editors.spec.ts` 2、`tests/client/i18n/locales.spec.ts` 2、`editors-api.spec.ts` 1、`icon.spec.tsx` 1、`tests/shared/protocol.spec.ts` 1。均属 `TERMINAL_ROW_ID` / 名册基数 34 / 去重语义面，本票零改动、零越界。

### 两处旧断言与新语义冲突的判断（非实现缺陷，CONCERNS 无）

- `editors.spec.ts` 旧「`explorer` 未声明 macOS 安装源 → 仍走可执行解析」= 旧语义（未声明则回落命令行）；新语义为「平台键缺省即本平台不声明」（tasks.md:175 的 1.4 教训），该行在 darwin 上不出行。已改为断言缺席 + Finder 正控。
- `open-editor.spec.ts` 旧「名册 35 项逐项 200」= 旧语义（任何 id 都起进程）；`finder` 无 linux 链 → 链空 → `command-not-found`（400）。已按「名册认识它、只是本平台未安装」重写，并保留 `!= entry-not-found` 的值域断言。
