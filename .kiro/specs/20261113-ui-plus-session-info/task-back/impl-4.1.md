---
STATUS: READY_FOR_REVIEW
TASK: 4.1 入口接入模型目录注入与三值门控
RC: 0
EVIDENCE: .kiro/specs/20261113-ui-plus-session-info/task-back/impl-4.1.log
---

## 变更摘要

- `src/client/index.ts`：模型徽章整段移进 `ctx.inject(['modelDirectories'], scope => …)` 依赖作用域——服务缺席时回调不执行、徽章不挂；字典 / 样式修正 / provider 绑定 / 设置卡仍在注入之外，照常生效。静态 `inject` 白名单仍是 `slots` / `locale` / `configForms` 三项。
- 新增本地结构面 `InjectSeam` / `UiPlusInjectedScopeLike` / `ModelDirectoriesLike`（`directoryFor(sessionId).store.getSnapshot().groups` + `store.subscribe`），不 import 平台类型包。
- 新增 `createCatalogAccess`：读表器按会话取句柄再取快照，`directoryFor` 抛错折成空目录（需求 2.2）；订阅器按需登记监听者、store 首次被读到时才挂通告，故「组件先订阅、后在 effect 里读目录」的时序下仍能自愈。
- 门控判据严格为 `switches.enabled && switches.modelBadge !== 'never'`，摘挂仍由 `gateBadgeSlot` 的翻转比较去抖：同值广播不重挂，显示方式在「显示 / 仅主会话」之间切换也不重挂。
- 徽章渲染函数新增透传 `readCatalog` / `subscribeCatalog`（稳定引用）与 `mode`；`mode` 在**每次渲染**现取 `readBadgeSwitches(scope).modelBadge`，故改完显示方式不重挂也即时生效（需求 5.2、3.3）。
- `tests/smoke.spec.ts`：`createFakeContext` 扩为支持依赖作用域注入（服务缺席时回调不执行）并内置目录服务替身，新增 6 条用例；顺手把 `204–268` 的旧 5.x 编号刷到 3.1 / 3.4 / 3.6（session id 面标为「4.2 下线」）。
- 越界声明：未碰 session id 面（配置键 / 设置卡行 / 文案键 / 槽内 sid 条目）、未改徽章组件内部逻辑、未改 `tasks.md`、未创建提交。

## 证据明细

- RED（TDD 强制）：实现前同命令 **RC=1**，**4 条新用例失败 / 199 通过（共 203）**；失败原因均为功能缺失（旧入口不传 `mode` → 子会话行照常渲染徽章；旧入口不问目录服务 → 缺服务仍注册；不传读表器 → 目录显示名取不到），非笔误。见 log 第 1 段。
- GREEN：`pnpm -C packages/dsh-ui-plus test -- --maxWorkers=1` **RC=0**，`Test Files 14 passed (14)` / `Tests 203 passed (203)`（基线 197，+6 为本票新增，无删减无放宽）。见 log 第 2 段。
- 类型：`pnpm -C packages/dsh-ui-plus typecheck` **RC=0**（无输出），见 log 第 3 段；构建：`pnpm -C packages/dsh-ui-plus build` **RC=0**（`lib/client.js` 93.83 kB），见 log 第 4 段。
- Lint：`npx oxlint --deny-warnings` 扫 `src/client` 与 `tests` **RC=0**，0 warnings / 0 errors，见 log 第 5 段。
- 格式：`npx oxfmt --check` 两个改动文件 **RC=0**（printWidth 120），见 log 第 6 段。
- 可观察完成四项：① 槽内 id 集合随显示方式变化——`always` / `mainOnly` → `['model-badge']`，`never` → `[]`（用例「三种显示方式在槽内的注册结果」）；② 缺目录服务时 `apply` 不抛错，样式激活类名、字典与设置卡照常（用例「目录服务缺席时不抛错」）；③ 总闸关闭不挂、翻回按原值 `mainOnly` 重挂，并用「子会话行零渲染」区分「保留原值」与「落回默认显示」（用例「总闸关闭不挂，翻回后按原值重挂」）；④ 目录接线——渲染注册项得到目录显示名（`DeepSeek 官方` / `DeepSeek Chat`）、服务收到的 sessionId 来自槽 props、推新目录后徽章自愈（用例「入口把目录读取器与目录变化订阅器接到徽章上」）。
- 需求 2.3（切会话不残留）由 3.2 组件侧闭合；本票只保证入口按槽 props 的 `sessionId` 取值（上述 ④ 断言 `requested` 含该 id），未重复立面。
- 一处取证瑕疵：首轮 RED 因替身导入路径写错（`../stubs/` 应为 `./stubs/`）导致整文件解析失败，修正后重跑得到真 RED（4 条失败）；log 只保留修正后的真 RED。
- 结论：需求 1.1、3.1、3.4、3.6、5.2（外加 3.3 的入口接线与 2.2 的降级口径）在入口侧闭合；session id 下线（4.2）与版本 / 文档口径（第 5 节）仍待后续票。
