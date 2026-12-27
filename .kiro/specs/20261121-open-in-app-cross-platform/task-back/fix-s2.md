---
STATUS: DONE
TASK: S2
RC: 0
EVIDENCE: task-back/fix-s2.md
---

## 变更摘要

选 (a) 视图层表达：根序是解析侧事实（`design.md:332` 的 `Locator` 形状 `{kind:'app-paths', exe}` 无根序字段），放到定位层等于让它自造根序知识，与视图的合并结果互为两套真源；改成有序视图后，合并覆盖这一错误语义在源头消失。
- `windows-registry.ts`：`loadAppPaths`（单张 Map、后入覆盖）→ `loadAppPathViews`，返回固定两项 `[用户级, 系统级]`，同一 exe 两条根各自保留；接口 `appPaths()` → `appPathViews()`（唯一消费方是 locator）。两条根仍 `Promise.all` 并行，一次 pass 各一次，调用次数不变。
- `locator.ts:322` 的 `app-paths` 分支：按序逐视图查同键 → 存在即赢，否则试下一根；`tried` 依次记两条根各自解析出的路径。
- `windows-registry.spec.ts:242` 就地改写：由「用户级覆盖系统级」改为「两张有序视图 + 同键各自保留」，并断言视图恰好两项。
- `locator.spec.ts` 新增跨根回退用例（HKCU 有同键但路径不存在、HKLM 同键存在 → 命中 HKLM）；净增 1 条测试，634 → 635。

## 证据明细

1. **RED**（`task-back/fix-s2.log` §1）：新增用例在旧实现下 `Tests 1 failed | 27 passed (28)`，失败形状为 `tried = ['code.exe', 'C:\Program Files\Old VS Code\Code.exe', 'C:/Program Files/Microsoft VS Code/Code.exe', 'code']`、`ok:false`——HKCU 覆盖了 HKLM，于是整环判空、跳到 `file`/`cli`。
2. **GREEN**（§2）：三个受影响 spec 70/70 通过；**包级全量 635/635 全绿、31 文件**（§3），`typecheck` RC=0（§4）。
3. **改写后的断言**（`tests/behaviors/windows-registry.spec.ts:242`）：解构 `[userPaths, machinePaths, ...rest]`，`rest === []`（视图恒两项）、`[...userPaths.keys()] === ['code.exe','qoder.exe']`、`[...machinePaths.keys()] === ['code.exe','devenv.exe']`，且 `code.exe` 在两张视图取值不同——正是旧实现里被后者覆盖丢掉的那条系统级候选。
4. **三条根各查一次仍成立**：`windows-registry.spec.ts:204` 原断言保留（`calls` 长度 3，`reg.exe query ... /s` 三条根各 1 次），只把取值改为 `appPathViews().map(size) === [2,2]`；新用例另证一次 pass 内 `calls.run` 长度 2（两条 App Paths 根各一次，回退不触发重查）。
5. **门禁**（本票收口时刻）：`pnpm -C packages/dsh-open-in-editor test --maxWorkers=1` RC=0（635 passed；S12 并行收口后为 636）、`typecheck` RC=0；本票 4 个文件 `oxfmt --check` RC=0。全仓 `pnpm fmt:check` 在本票收口时刻 RC=1，唯一命中当时处于并行未提交状态的 `tests/routes/icons.spec.ts`；该并行改动（S12）收口后全仓复跑 RC=0。
