---
VERDICT: APPROVED
TASK: 2.1
ROUND: 1
---

# 评审 · 2.1 (P) Windows 注册表解析与一次读取

## 核查摘要

**机械检查（全部由评审自己跑，不采信实现者报告）**

| 检查 | 命令 | 结果 |
|---|---|---|
| 单文件用例 | `CI=true npx vitest run tests/behaviors/windows-registry.spec.ts --maxWorkers=1` | RC=0，15 passed |
| 全包用例 | `pnpm -C packages/dsh-open-in-editor test -- --maxWorkers=1` | RC=1，67 failed / 484 passed（551） |
| 类型检查 | `pnpm -C packages/dsh-open-in-editor typecheck` | RC=2，26 条（windows-registry 相关 0 条） |
| 格式门 | `pnpm fmt:check` | RC=0 |
| 占位标记 | `grep -nE 'TBD\|TODO\|FIXME\|HACK\|XXX'` 两文件 | 0 命中 |
| 硬编码密钥 | 两文件 | 0 命中 |
| `any` | 两文件 | 0 命中 |
| 边界 | `git status --porcelain` | 仅 3 个未跟踪新增：impl 回执 + 2 个新文件；名册 / `tasks.md` / `design.md` 未动 |
| RED 阶段证据 | `task-back/impl-2.1.log:12`（实现前 1 suite failed）+ :20-21（GREEN 15 passed） | VERIFIED（弱：模块缺失型 RED）；同文件 :25-31 的 67/484(551) 与基线 67/469(536) 与本次实测逐位一致 |

**零新增红点**：67 failed 与控制器基线逐位相同；失败集分布在 `editors-core`(28) / `icons`(9) / `client/menu/*`(22) / `routes/*`(5) / `client/i18n`(2) / `shared/protocol`(1)，均为待重写消费方（3.1–6.3 承接）。新增模块无任何既有文件 import（`grep -rn windows-registry` 只命中它自己与自身 spec），故不可能向既有用例注入新红。

**签名逐字对照（design.md:466-483）**：`RegistryInternals{run,platform}`、`InstallRecord{displayName,installLocation,displayIcon}`、`parseRegistryDump(dump)` 返回 `ReadonlyMap<string, ReadonlyMap<string,string>>`、`createRegistryView(internals)`、`WindowsRegistryView{appPaths,installRecords}` —— 五个导出与设计逐字一致，无自创接口、无漏实现。

**注入面**：实现文件零 import（不碰 `node:child_process` / `node:fs`），子进程只经 `internals.run('reg.exe', ['query', root, '/s'])`；解析层是纯函数，单测全部喂文本夹具，未真跑 Windows 注册表（宿主机 macOS 无此物）。

**解析实测（自造探针 8 条，跑完即删）**：真/日/德非英文默认值标签、空数据值、缺类型列的值行、8KB 超长行、值内含双空格、带引号的默认值、嵌套子键不进 App Paths、`"…exe"` 与 `,…,3` / `…,-1` 的索引剥除、`C:\Vendor, Inc\c.exe` 不被误剥、非 win32 零子进程 —— 7 条通过；唯一不过的一条见 FINDINGS-3（单 TAB 分隔，真实 `reg.exe` 不产生）。

**不变量可证伪性实测（变异测试，改后按 sha256 核对还原）**
- 删掉 dump 层记忆化 → 15 条**全绿**（见 FINDINGS-1）。
- 两层记忆化全删 → 4 条红，含 `expect(calls).toHaveLength(3)`：「同一次视图内三条根各只查询一次」**确实能失败**，且靠计数假注入而非调用计数桩。
- 删掉括号归一 → 3 条红（含三语种命中用例），解析断言同样能失败。

## FINDINGS

1. `Suggestion` — `dumps` 这一层记忆化当前不可观测。三条根**跨视图不相交**（`appPaths()` 只查两条 App Paths 根，`installRecords()` 只查 Uninstall 根），因此「两个视图共用同一份 dump」（windows-registry.ts:14-16、:256-258 注释）在本实现里不会发生；删掉该层后 15 条用例全绿，不变量实际由 `appPathsOnce` / `installRecordsOnce` 承载。两层都在时行为正确，但注释宣称的复用理由是错的。建议二选一：删 dump 层，或把注释改成「防御层：视图层缓存失效时仍保证每条根一次」。
2. `Suggestion` — 两条 App Paths 根的优先级在 design 与需求里都没有裁定。`loadAppPaths`（:238-241）取「用户级覆盖系统级」，而 design.md:31 的括注写「用户级安装在系统级缺失时补位」（读作机器级优先），用例名却标「（需求 1.1）」——需求 1.1 只管「装了要出行」，不裁双装时选哪份。行为上两者都可接受（都能出行），但这是把未登记取舍写进了测试名。建议在注释记一句取舍来源，并把需求引用从 1.1 挪开。
3. `Suggestion` — 值行分隔符假设未登记：`VALUE_LINE` 要求 `[ \t]{2,}`，单空白/TAB 分隔的值行解析不出来。真实 `reg.exe` 用 ≥4 空格对齐列，故不构成缺陷，但这是「不依赖本地化文案」之外的另一条隐含前提，建议在 :47 注释点明「列间为 ≥2 空格」。
4. `FYI` — CONCERN ① 成立。design.md:460「`Map<displayName 前缀, 记录>`」按已批准签名无法在注册表层成立（`parseRegistryDump(dump)` / `installRecords()` 都不接名册输入，硬编码前缀即越界）。键取小写完整 `displayName`、前缀匹配交 3.1 用 `startsWith` 是唯一自洽读法，但这是 3.1 的接线义务，须在 3.1 票面确认，别再建前缀表。
5. `FYI` — CONCERN ② 可接受。视图内非 win32 守卫（:265）超出 design.md:485「其余平台不实例化」，但其可观察后果与「查询失败 → 空表」等价，未越界；3.1 仍应按平台只建 win32 视图。接线注意：`ResolvedInternals.platform` 是可选，`RegistryInternals.platform` 是必填，3.1 处需 `?? process.platform`。
6. `FYI` — 三条根不含 `WOW6432Node` 与 HKCU 卸载记录（票面与 design.md:461 都只列三条，本票未跑偏）。后果是「仅由 32 位安装器写入 WOW6432Node 的编辑器」可能漏行，属需求 1.1 的规格级缺口而非本票缺陷；建议 8.1 在 `docs/limits/open-in-editor.md` 登记为已知缺口。

## REMEDIATION

无（APPROVED）。FINDINGS 1–3 为建议项，可在本票或 3.1 接线时择机处理；FINDINGS 4–6 需在 3.1 / 8.1 落实，不在本票整改。

## SUMMARY

解析与视图实现在 WindowsRegistry 边界内，签名逐字照设计，15 条用例真绿且关键断言经变异测试证伪成立，零新增红点，仅剩冗余层与未登记假设三条建议。
