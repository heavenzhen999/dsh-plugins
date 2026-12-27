# 3.1 装配守卫验证 · 回执

- 守卫核对：`src/client/index.ts:361` `if (statusSource === undefined) return` 成立，早退发生在 locale（步骤 3）与设置卡（步骤 2）之后、引擎接线（步骤 5）之前 —— 未改实现。
- 帧收窄核对：G4/G5 已断言推入引擎的帧只含 `origin === 'main'` 行（2.1 落地），本票仅验证。
- 缺口与补测：原有用例无「状态面缺失 → 引擎未启动」直接断言，故在 `tests/client/client-inject.spec.ts` 补 G1d：缺 `sessionStatus` 时 `await fiber` 不抛错、`engineMock.state.deps` 仍为 undefined、设置卡两条注册照旧（降级只跳过判定链）；同用例附对照分支（状态面可用 → deps 已定义），证明该断言可区分、非空转。
- 文件面：仅 `tests/client/client-inject.spec.ts`（+1 用例 + 夹具开关 `statusSourceMissing`）；src 零改动。
- 验证：`pnpm -C packages/dsh-session-notification test` → TEST_RC=0，15 文件 / **209 用例**全绿（基线 208，+1）；`typecheck` → TSC_RC=0。
- 模型：deepseek-v4.1-flash（inherit）；未 git add / commit。
