## Review Verdict
- VERDICT: APPROVED
- TASK: 7.1
- MECHANICAL_RESULTS:
  - Tests: PASS（复评重跑 `pnpm check:docs` RC=0 扫描 12 项、`pnpm check:pkg` RC=0 扫描 25 项；首评 `pnpm -C packages/dsh-prompt-hub exec vitest run --maxWorkers=1 tests/host/behaviors/config.spec.ts` RC=0 22 tests passed、`pnpm exec oxfmt --check packages/dsh-prompt-hub/tests/host/behaviors/config.spec.ts` RC=0；复评未改代码/测试）
  - TBD/TODO grep: CLEAN（8 个改动文档 + 两份 impl 回执零 `TBD|TODO|FIXME|HACK|XXX`）
  - Secrets grep: CLEAN（复评范围零密钥模式命中）
  - Static checks: PASS（`check:docs`、`check:pkg` 复评 RC=0）
  - Boundary: WITHIN（Docs 面 8 个文件：`packages/dsh-prompt-hub/README.md`、`README.en.md`、`docs/limits/prompt-hub.md`、`docs/projects/internal-contracts/prompt-hub.md`、`docs/projects/配置页整包配置槽契约.md`、`packages/dsh-plugin-shared/README.md`、`README.en.md`、`docs/projects/internal-contracts/plugin-shared.md`；另 `packages/dsh-prompt-hub/tests/host/behaviors/config.spec.ts` 仅 oxfmt 换行、无语义变化，HEAD 原即未格式化，已在 `impl-7.1.md` 披露为跨 Docs 边界修复）
  - Boundary audit: CLEAN（旧口径在 prompt-hub README/limits/内部契约与配置页契约零命中；内部契约 §4 按钮/浮层槽注册现与 `register.ts:164-215`、`prompt-hub-overlay.tsx:58-75`、`prompt-hub-launcher.tsx` 一致）
  - RED phase: N/A（文档同步任务）
- FINDINGS:
  1. [Resolved] 上轮阻塞项（内部契约 §4 按钮槽契约与实现不符）：`docs/projects/internal-contracts/prompt-hub.md` 已改为「按钮槽注册」与「浮层槽注册」合并条：按钮 `inject = { state, trigger }`、`PromptHubLauncher` 只消费 `state`/`trigger` 不读草稿不接收回焦；浮层 `inject` 返回 `{ state, trigger, saveEntry, deleteEntry, onReturnFocus }`，`PromptHubOverlay` 消费 `useInput`（缺省空草稿）与 `inputActions`（缺省占位动作），回焦优先 `conversation.input.for(scope).focus()` 并回落触发按钮 DOM 回焦。逐项核对 `register.ts:164-215`、`prompt-hub-overlay.tsx:58-75`、`prompt-hub-launcher.tsx:19-27` 成立。
  2. [Resolved] 上轮建议（锚定 CSS 归属）：`packages/dsh-prompt-hub/README.md:46` 改为「在宿主槽锚点内经面板 CSS 锚定」，`README.en.md:50-51` 改为「inside the host slot anchor, the panel CSS anchors it」，与 `prompt-hub-panel.module.css:3-9`、`docs/limits/prompt-hub.md:14`、内部契约 §4 一致。
  3. [FYI] `packages/dsh-prompt-hub/tests/host/behaviors/config.spec.ts:135-141` 格式化保留，无语义变化且已披露（`impl-7.1.md:15`、验证节）；该文件仍位于 `_Boundary: Docs_` 之外，属非阻塞的既有未格式化修复。
  4. [Verified] 配置/入口口径与实现一致：两键 schema/default（`host/behaviors/config.ts:11-23`、`shared/config.ts:12-15`）、`FIELDS` 两项（`settings/fields.ts:11-29`）、`readPromptHubConfig` 非布尔回落默认且忽略旧键（`settings/switches.ts:14-36`）、旧键被 schemastery 原样保留但不成为可读写成员（实测确认，与内部契约 §3 一致）；浮层就地渲染 + `useAnchoredMaxHeight(panelRef, 10000, snapshot.open)` + `.panel` CSS（`prompt-hub-panel.tsx:157/365-371`、`prompt-hub-panel.module.css:3-9`）、关闭态 `return null`（`:337`）；网页动作 `id prompt-hub-clip / order 200 / locale NS`（`clip-selection-action.ts:41-46`）；桌面固定 id 右键消费者与 keyed surface（`clip-interaction.ts:13/52-81`）；两端共用 `createClipCapture` 与 `saveClipText`（`client/index.ts:238-274`）；来源仅写 `capturedAt`（`clip-action-capture.ts:99-111`）；测试目录清单与 `tests/` 实际文件逐一吻合。
  5. [Verified] 旧口径删除完整：README/limits/内部契约/配置页契约对 `clipAnchorDirection`/`四向`/`浮标`/`探针`/`ResizeObserver`/`portal`/`降级面板` 等零命中（配置页契约唯一 `portal` 为公共 `Select` 既有条目）；三项配置、三行字段、`mountClipAction`、`clip-action.ts` 等旧口径零命中。
  6. [Verified] 真实 GUI 验证摘要（`docs/limits/prompt-hub.md:53-56`）与 `host-verification-result.md:15-23/40-56/58-67/69-75` 对应：已验证项均为 6.1/6.2「通过」行；未验证项（原生桌面键盘/右键、与其它次级动作并存、8100 码点真实手势、多行草稿收展、会话滚动随动）均列入限制、未宣称通过，并明示桌面分支模拟不等同原生桌面。
- REMEDIATION: 无（上轮 FINDINGS 1 已解决；FINDINGS 2 已采纳；FINDINGS 3 为非阻塞说明）
- SUMMARY: 7.1 的 README/limits/内部契约/配置页契约与两项配置、双端入口、槽内锚定宿主依赖及真实验证限制逐项一致，旧口径零残留，上轮阻塞的 §4 槽注册契约已按实现更正，任务通过。
