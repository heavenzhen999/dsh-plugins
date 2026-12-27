---
VERDICT: APPROVED
TASK: 6.2
ROUND: 1
---

## 核查摘要

结论：**APPROVED（按本票范围）**。改动真实、在 `_Boundary: EditorsApi_` 内、缓存语义实测成立、断言可证伪、门禁无菜单面以外新红点。FINDING 1 是规格级缺口（需求 4.2 的「下次开菜单重新识别」仍不可端到端观察），不属本 diff 可整改面，需控制器裁决，故不据此驳回。

- **改动面**（`git status --porcelain`）：仅 `src/client/components/menu/editors-api.ts`（+6/−4）与 `tests/client/components/menu/editors-api.spec.ts`（+30/−5）。名册、spec 文档、三处菜单断言、`visible-editors` 均未触碰。
- **缓存语义（评审者独立探针，自造 fetch 计数假实现，不采信实现者单测；7 例全绿）**：
  - 全败 → 连续三次调用 → 三次请求；
  - **成功但空表 → 连续三次调用 → 三次请求**（空表永不缓存）；
  - 非空 → 三次调用 → 一次请求；
  - 并发非空 → 一次请求；并发空表 → 当轮一次请求、下一轮重发；
  - `resetEditorsApiCache()` 两处状态都清：缓存清空后重探（2 次请求）；in-flight 清空后另起调用立即新发请求。
- **可证伪性（实测）**：把写回条件改回 `result !== null` 后跑「spec + 探针」= 3 failed / 26 passed：实现者的「成功但空表」用例 + 探针 B/E。另三条（全败重发、非空不重发、卸载后消失）在旧实现下也绿，属守护断言，与实现者自报的「唯一 RED 点」一致；已恢复原条件并 `grep` 确认复原。
- **门禁（本机实测）**：单文件 `22 passed` RC=0；包级 `test` = **24 failed / 610 passed / 634 tests**，失败文件恰为 `open-in-app-menu` 8 / `service-face` 7 / `workspace-menu` 9（= 6.1 后基线 8/7/9，**无菜单面以外新红点**，增量 +3 例全绿）；`typecheck` RC=0；`fmt:check` RC=0（569 files）。
- **常量遮蔽 / 占位 / 密钥**：改动文件无 `TBD|TODO|FIXME|HACK|XXX`、无 `.skip`/`.only`/`it.todo`、无注释掉的断言、无恒真断言、无密钥。

## FINDINGS

1. **[Important · 规格级，不在本票边界内] 需求 4.2「下次打开菜单时重新尝试识别」在本票后仍不可端到端观察。**
   两个消费点都只在**挂载期探一次**：`src/client/components/menu/open-in-app-menu.tsx:339-351`（`useEffect(..., [])`，`open` 是组件内 state，开关菜单不重挂）；`src/client/components/workspace-menu/mount.ts:240-248`（注射装配期取一次，`src/client/index.ts:263-314` 仅在客户端安装 / 设置快照变化时装配）。因此「非空才缓存」是重试的**前提**而非兑现：空表不再占住缓存，但同一页面生命周期内没有任何调用点会再探。`design.md:69`、`:223`、`:266` 也只把缓存列为该条款的使能条件，未把「重探」落到任何票；剩余 6.3（断言面）/7.x（文档）/8.x（校验）均不承接。
   处置（控制器裁决，二选一）：补一票让调用点在打开时重探；或 8.1 登记为已知限制。**不构成本 diff 的整改项**（`_Boundary: EditorsApi_`）。
2. **[Suggestion] 第三条验收只到 api 层且不具判别力。** `tests/.../editors-api.spec.ts:157-165` 以 `resetEditorsApiCache()` 模拟刷新、断言 id 列表不含 `cursor`：该用例在旧实现（空表也缓存）下同样绿，实质与既有 `:207`「reset 后重新探测」重复，且未触及「行」（结算 → 渲染）。行级保证实际由「刷新即重挂模块」+ 6.3 的菜单断言承担。建议 6.3 补一条「卸载后刷新 → 行集合不含该 id」的菜单级断言，或在 8.1 需求矩阵点名 1.4 的行级证据位。
3. **[FYI]「全败返回空表 → 重发」用例（`:136-141`）同样在旧实现下绿**（`probeEditors` 失败返回 `null`，本就不写缓存），对本次改动无判别力，但对需求 4.2 的 api 面是有效护栏；实现者已在 `impl-6.2.md:21-22` 如实标注，非问题。
4. **[FYI] 请求量**：因调用点只在挂载期探，本票不引入重复请求。若按 FINDING 1 补「打开即重探」，一台机器一个都没装时每次打开菜单都发一次探测——与 `design.md:664`「每请求现探」一致，属预期代价，无需节流。

REMEDIATION：不适用（APPROVED）。FINDING 1 由控制器在 spec 层裁决；FINDING 2 建议并入 6.3。
