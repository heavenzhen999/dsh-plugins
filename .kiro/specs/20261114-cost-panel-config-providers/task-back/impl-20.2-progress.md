# 20.2 凭据失效与候选跟随的集成用例 · 进度

- [x] 阶段 1 勘查：读 requirements 1.6 / 4.6 / 5.7、design 253–307 / 175 / 28–29；读 `state-followup-integration.spec.ts`（16.2 I1/I2）、`state-instance-broken.spec.ts`、`state-provider-unavailable.spec.ts`、`instances-integration.spec.ts` 骨架与 client panels 渲染链路。
- [x] 阶段 2 实现：新增 `tests/routes/state-credential-follow.spec.tsx`（E1 host 三轮真取数；E2 同一份回包 → 额度条与详情两处写原因）。
- [x] 阶段 3 RED 变异：三处变异各跑一次单文件，全部变红后已还原（src 零改动）。
- [x] 阶段 4 门禁：test RC=0（61 文件 / 1383 例）、typecheck RC=0（0 个 error TS）、fmt:check RC=0、src 零改动。
- [x] 阶段 5 回执：`impl-20.2.md` 已落盘（STATUS: READY_FOR_REVIEW）。
