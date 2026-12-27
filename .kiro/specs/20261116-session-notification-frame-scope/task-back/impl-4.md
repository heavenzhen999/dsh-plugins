## Status Report
- STATUS: READY_FOR_REVIEW
- TASK: 4

- 版本 0.7.0 → 0.7.1 六点位同步：`package.json:3`、`src/version.ts:13`、`tests/version.spec.ts:27`、`tests/package-assets.spec.ts:25-26`（按裁决只改这两行字面量）、`README.md:3` 与 `:124`、`docs/limits/session-notification.md:3`；`README.md:43` 沿革条目未动。
- 限制文档就地改写：L15 措辞按评审收窄为「帧只承载主会话行——子代理与列表行缺失（`unknown`）的会话行在成帧时即被丢弃」（与 `README.md:87` 口径一致，列表行在但 `origin` 缺失仍按主会话 fail-open）；L22 待交互快照行补「成帧时只取主会话行」；刷新条目补「已播请求记忆（最近 10 次播放）」重置。
- 新增两条限制：①判重窗口 = 最近 10 次播放（键 `sessionId|kind|key`，插入序淘汰、命中不续命、完成音不入记忆）；②窗口外同标识重现仍再播一次，并注明 512 条状态表淘汰因入帧收窄已不可达（正文只引实现，不写行号）。
- 依据：`engine.ts` 的 `MAX_PLAY_MEMORY = 10` / `MAX_SESSIONS = 512`、`status-frame.ts` 成帧丢弃 `origin !== 'main'`、`dispatchPending` 仅挂起派发走查重。
- 验证实测（措辞修订后重跑）：`pnpm -C … test` → TEST_RC=0，15 文件 / 213 用例全过；`oxfmt --check packages/dsh-session-notification docs/limits/session-notification.md` → OXFMT_RC=0「All matched files use the correct format」。
- 改动面：6 个文件 + 本回执；未 git add / commit；根 `README.md` 与 `历史计划归档` 未动。
