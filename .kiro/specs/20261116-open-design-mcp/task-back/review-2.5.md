---
VERDICT: APPROVED
TASK: 2.5
RC: 0
EVIDENCE: packages/dsh-open-design-mcp/src/behaviors/registration.ts + tests/behaviors/registration.spec.ts ｜ pnpm test RC=0（10 files / 109 tests）｜ pnpm typecheck RC=0 ｜ oxlint RC=0 ｜ oxfmt --check RC=0 ｜ 变异 M1–M4 与组合路径探针（探针文件已删除）
---

# 任务 2.5 复评（整改第 1 轮后）— 实现注册器（Registration）

前轮判 REJECTED，两条 Important 均在本次复核中闭合。以下结论全部来自当前文件、自跑变异与自跑门禁，实现者自述只作对照。

## 发现明细

### 1. 前轮 Important ①（dispose 幂等未被钉住）— 已闭合

`tests/behaviors/registration.spec.ts:228–243` 现取管理器侧 raw disposer（`:233`），两次 `dispose()` 后断言 `expect(raw).toHaveBeenCalledTimes(1)`（`:240`），并保留「不抛错 + 两个 Map 清空」。

**独立变异 M1**：把 `registration.ts:118` 的 `if (!live) return` 改成空块（第二次 dispose 照旧执行 `raw()`）→ **1 failed / 10 passed**，且唯一红的就是 `dispose 幂等：调两次不抛错，管理器侧的注销副作用只发生一次`。即幂等不变量**只在守卫被删时才红**，与实现者自述一致（我独立复现，未采信其自证）。复原后 `diff` 与原文件 IDENTICAL。

### 2. 前轮 Important ②（旧 disposer 抛错会破坏「不抛错」契约）— 已闭合

`registration.ts:71` 改为 `const disposeError = disposePrevious()`，`disposePrevious()`（`:96–107`）把 `previous.dispose()` 包进 try/catch，失败文案并入本次 mount 那**唯一一条**日志（`withPreviousError`，`:151–153`），不阻断本次注册。

**变异 M2**（catch 内改 `throw error`）→ 1 failed，红的正是新增用例 `旧 disposer 抛错时仍返回 ok:true，错误进那唯一一条日志`（`:245–267`）。
**变异 M3**（成功日志丢掉 `previousDisposeFailed`）→ 同一用例红（`toContain('dispose boom')` 生效）。
**变异 M4**（成功路径多发一条 `info`）→ 2 failed（该用例的 `lines.length === 1` + 日志用例的 `lines.length === 1`），证明「每次 mount 恰一条」现在被真正钉住。

### 3. 整改未引入新问题：`ok:true` 与同名冲突的交互不会静默吞掉清场失败

现有用例让桩先删条目再抛（走成功支），**组合路径**（旧 disposer 抛错且条目残留 → 本次 `register` 撞同名冲突）没有专门用例，故我写了临时探针实测（已删除，仓内无残留）：

```
ok: false  threw: false
warn_count: 1  info_count: 1
warn_line: open-design register: failed name=open-design reason=mcp-manager: server "open-design" is already configured or registered previousDisposeFailed=dispose boom
warn_has_prev_fail: true   has_upstream: true   warn_has_env_value: false
third_ok: false  warn_total: 2
```

结论：失败支仍恰一条 warn、上游冲突原文完整保留在 `message`、清场失败以 `previousDisposeFailed=` 附在同一条日志里（不吞、不另起一条）、不含 `env` 取值、不抛错；条目残留时后续 mount 继续走冲突分支且不误报成功。行为正确，只缺一条回归用例——属非阻塞（Suggestion，见下）。

### 4. Suggestion（非阻塞）— 组合路径值得补一条用例

把探针里那组桩搬进 spec（让首次注册的 disposer「先抛错、不删条目」），断言 `ok:false`、`message` 等于上游冲突原文、日志恰一条且同时含 `previousDisposeFailed` 与上游文案。可防后续把 `fail(..., disposeError)` 的第三参数删掉而无人发现。

### 5. FYI — 两处可留可不留

- `registration.ts:104` 的 `if (active === previous) active = null` 是冗余兜底：`createRegistration` 的 dispose 已在调 `raw()` **之前**把 `active` 置空（`:119–120`），走不到。保留无害，注释已说明是兜底。
- 旧 disposer 抛错后该注册被永久标记 `live = false`（无法再尝试注销），若条目残留则同名持续冲突。这是「幂等」与「不抛错」两条约束的必然取舍，失败原因进日志、界面按 3.4 呈现 `failed`，可接受。

## 逐条核实

1. **① 幂等闭合 —— 通过。** M1 唯一红、M4 证明日志条数被钉住；实现 `registration.ts:114–125` 先置 `live = false` 再 `raw()`，语义正确。
2. **① 清场抛错仍 `ok:true` —— 通过。** M2/M3 各自唯一红；用例还断言新条目命令已换值、`entries.size === 1`、`loggedLines` 相对增量为 1 且含 `dispose boom`。
3. **② 日志仍恰一条 —— 通过。** 成功支 `info` 一次、失败支 `warn` 一次，`withPreviousError` 只做字符串拼接，不额外发日志；M4 与探针双向验证（成功支 1 条、失败支 1 条）。
4. **② 清场失败不被静默吞掉 —— 通过。** 成功支把错误拼进结论日志；失败支把它作为 `fail()` 第三参数并进 warn。探针实测两条路径都不吞。
5. **③ 变异自证真实 —— 通过。** M1 结果（1 failed / 10 passed）与实现者自述逐字一致，由我独立跑出；M2–M4 为额外加的变异，均按预期变红。变异后 `diff` 复原为 IDENTICAL。
6. **前轮已通过项未回退 —— 通过。** 五键（`toEntry` `:133–141` 未动，`toEqual` + `Object.keys` 双钉在 `:147–154`）、同名冲突原样透出（`:192` `toBe` 上游原文）、管理器缺席不抛错、`ctx.logger` 注入桩可测，均仍绿。
7. **边界 —— 通过。** `git status --porcelain -uall` 仍只有两个新增文件 + 两份 task-back 回执；`src/shared/server.ts`、`src/index.ts`、`tasks.md` 未动。
8. **门禁 —— 通过。** `pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` RC=0（10 files / **109** tests，比前轮 +1）；`pnpm typecheck` RC=0；`oxlint`（2 文件）0 warnings 0 errors；`oxfmt --check` RC=0；`TBD|TODO|FIXME|HACK|XXX` 零命中。评审期间的临时探针文件已删除，工作区无残留。

## 结论

两条 Important 均已按最小改动闭合，且我独立复现了实现者声称的变异结果；组合路径（清场失败 + 同名冲突）行为经探针验证正确，仅缺一条非阻塞回归用例。可以接受为完成。
