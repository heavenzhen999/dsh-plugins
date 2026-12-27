STATUS: DONE
TASK: 4.1
RC: 2
EVIDENCE: task-back/impl-4.1.md

## 变更摘要

- `packages/dsh-cost-panel/src/behaviors/config-write.ts` 唯一源码改动（`+23/−37`）：按 design 的 `#### ConfigWriteSurfaces` 重写两个写面，删除 `ConfigEditorLike` 声明、`configEditor`/`entry` 依赖与 `persist` 写插件配置路径（旧错误 `no config write surface: configEditor / loader entry unavailable` 一并消失；3.1 评审指认的重复声明由本任务收口，`storage-migration.ts` 保留自己那份）。
  - 依赖形状改为 `ConfigWriteDeps { store: Pick<CostPanelDomainStore, 'writeConfigProviders' | 'writeRoute'>; onCommitted?(): void }`；两个导出名与调用形状不变（`createConfigProvidersWriter` 返回 `(next) => Promise<void>`，`createRouteConfigWriter` 返回 `{ write(next): void; settled(): Promise<void> }`），`RouteConfigWriteSurface` 仍导出。
  - 实例写面：`await store.writeConfigProviders(cloneJson(next))` → 成功后 `onCommitted` 至多一次；store 的任何失败（未就绪 / zod 校验 / 后端）原样 reject，不吞错、不回调。
  - 路由写面：`write` 同步受理（当场把 `store.writeRoute(payload)` 的 Promise 压入按发起顺序的 pending 队列，挂空 catch 防 unhandledRejection）；`settled()` 取最早一次未被等待的写并 await，每个请求只等自己那次（前者失败不污染后者），成功写后回调 `onCommitted`。
  - 保留 `cloneJson` 交接（JSON 形状深拷贝，切断与调用方对象的引用）；`onCommitted` 自身抛错就地吞掉——否则「已落盘」会被改写成 `write-failed`，而清旧键的告警与重试由迁移层自管（design Error Handling「清理失败可重试」）。
- 未碰 `shared/config.ts`、`index.ts`、`storage-domain.ts`、`storage-migration.ts`、tests/**、`tasks.md`；未建提交；主工作区未动。

## 证据明细

- TDD（临时自验用例 `tests/behaviors/tmp-config-write-domain.spec.ts`，4 例；跑完即删，正式覆盖归 4.3）：
  - RED（实现前）：4/4 失败、`RC=1`，实例写未调用 store、路由写未入队（旧实现只认 `configEditor`/`entry`）。
  - GREEN（实现后）：4/4 通过、`RC=0`；用例覆盖「成功写后 await store 再回调恰好一次」「失败 `rejects.toBe` + 不回调 + 交出克隆（调用方事后 push 不影响已交出的数组）」「路由 write 同步返回 undefined、FIFO 与各自 settled 配对」「首个写失败只影响自己的 settled，第二个成功且只回调一次」。
- 残留扫描（任务指定命令）：`rg -n "configEditor|entry\?|ConfigEditorLike" packages/dsh-cost-panel/src/behaviors/config-write.ts` → `RC=1`、0 命中。
- 包级门禁（全文与退出码见 `task-back/impl-4.1.log`，均为**已知中间态**，`docs/规范维护.md` §6.4 授权）：
  - `typecheck` `RC=2`（39 条 TS 错误）：`src/index.ts` 3 条（→ 5.1）；`tests/behaviors/config-write.spec.ts` 14、`tests/behaviors/instances-integration.spec.ts` 3、`tests/behaviors/channel-members-e2e.spec.ts` 3、`tests/client/components/settings/delete-chain.spec.tsx` 4、`tests/client/components/settings/add-instance-chain.spec.tsx` 4、`tests/three-face-consistency.spec.tsx` 4、`tests/recovery-three-face.spec.tsx` 4（全部 → 4.3）。
  - `test` `RC=1`：6 文件 / 27 例失败、1946 例通过；失败集合 = `config-write.spec.ts` 9、`instances-integration.spec.ts` 5、`delete-chain.spec.tsx` 5、`channel-members-e2e.spec.ts` 3、`three-face-consistency.spec.tsx` 3、`add-instance-chain.spec.tsx` 2，全部为仍按 `configEditor`/`entry` 装配写面的既有测试（→ 4.3）。`recovery-three-face.spec.tsx` 仅类型面红，运行时 5 例仍过。
  - `build` `RC=2`：3 条错误全部来自 `src/index.ts`（同上 → 5.1）。
- 工作树：`M packages/dsh-cost-panel/src/behaviors/config-write.ts`；`task-back/` 产物不进 git；worktree 内无临时文件残留。

### CONCERNS

- 临时自验用例已删除（不与 4.3 争测试归属），故 RED/GREEN 证据只在本日志；4.3 需按 tasks.md 用例矩阵重写实例/路由写面覆盖（含「不调用 configEditor」与失败隔离）。
- 包级三命令按计划全红，非本任务可修：`src/index.ts` 的写面装配由 5.1 改传 `store`；`tests/**` 夹具由 4.3 改。请在 4.3/5.1 派发时把上述精确文件清单带上，避免误判为回归。
- 设计 `## File Structure Plan` 只点名 `tests/three-face-consistency.spec.tsx` / `recovery-three-face.spec.tsx` 的 Writer 夹具，未点名 `tests/client/components/settings/{delete-chain,add-instance-chain}.spec.tsx` 与 `tests/behaviors/{channel-members-e2e,instances-integration}.spec.ts` 也在用 `createConfigProvidersWriter({ configEditor, entry })`——这几处的夹具改造归属 4.3，建议在 4.3 派发文本里显式补上。
- `onCommitted` 抛错被就地吞掉：为保证「domain 写入成功即 200」不被清键钩子改写成 `write-failed`。若后续要求把通知异常上报，需要 design 明确错误归属（当前 design 未规定）。
