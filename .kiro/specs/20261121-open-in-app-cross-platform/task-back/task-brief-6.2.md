# Task Brief · 6.2 探测缓存改为非空才缓存

## 范围（tasks.md 6.2，逐条照做，不扩范围）
- 已装探测只在结果**非空**时写模块级缓存 `editorsCache`；空表不缓存，下次打开菜单重新探测。
- 并发 `editorsInFlight` 语义不变（同一时刻只发一个请求）；`resetEditorsApiCache` 仍清空 cache + in-flight。
- 边界：EditorsApi（`src/client/components/menu/editors-api.ts` + 其主测 `tests/client/components/menu/editors-api.spec.ts`）。
- 不改：名册、spec 文件、三处菜单面断言（归 6.3）。

## 依据
- design.md:664：「图标缓存与探测缓存分离：前者进程内按 id 一次（成功/失败都缓存），后者由 client 每请求现探、**非空结果才缓存（空表不缓存）**」。
- design.md:668：「刷新后消失」由「无进程级探测缓存」保证（client 模块级缓存随页面刷新清空）。
- requirements.md:25（1.4 卸载后刷新不再出现）、:56（4.2 全败视为空集且下次打开菜单重新识别）。

## 三条可观察完成 → 断言映射（均在 editors-api.spec.ts，能失败）
1. 全败返回空表 → 下一次调用重新发请求：两次 `nonOk(500)` / 网络错，`calls` 长度 2。
2. 成功但空表 → 不写缓存：`okEditors([])` 后 `okEditors([qoder])`，第二次拿非空且 `calls` 长度 2（RED 点：旧实现空表缓存，`calls` 长度 1）。
3. 非空结果 → 第二次调用不再发请求：`calls` 长度 1。
4. 卸载某编辑器后刷新 → 该行不再出现：`[qoder,cursor]` → `resetEditorsApiCache()`（刷新）→ `[qoder]`，断言不含 `cursor`。

## 验证命令（照抄不自造）
- 单文件：`CI=true npx vitest run tests/client/components/menu/editors-api.spec.ts --maxWorkers=1`（在 packages/dsh-open-in-editor 下）
- 包级：`pnpm -C packages/dsh-open-in-editor test`（恒跑全包）
- 类型：`pnpm -C packages/dsh-open-in-editor typecheck`
- 格式：`pnpm fmt:check`
- 中间态基线（6.1 后）：24 failed / 607 passed（8/7/9 全在三处菜单面，归 6.3）；typecheck RC=0；fmt:check RC=0。

## 红线
- 不引入菜单面以外的新红点；typecheck 保持 RC=0；不创建 git 提交；不越界改菜单面文件。
