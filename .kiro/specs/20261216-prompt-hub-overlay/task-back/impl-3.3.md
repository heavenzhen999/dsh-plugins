---
STATUS: DONE
TASK: 3.3
RC: 0
EVIDENCE: task-back/impl-3.3.log
---

## 变更摘要

- `docs/limits/prompt-hub.md` 就地改写：依赖面表新增「输入区浮层槽」（`conversation.input.overlay`，经 shared `CONVERSATION_INPUT_OVERLAY_SLOT` 引用）与「槽探针锚点」（探针实测矩形 + `ResizeObserver`，不查私有标记、不读宿主 CSS 变量）两行，新增「删除确认弹窗」（宿主 `@deepseek-ai/dsh-client-ui-primitives` 的 headless `Modal`）行；删除 composer 卡片锚点与 CSS 变量降级行。
- 保留剪藏选区排除依赖：`[data-composer-seat]`/`[data-composer-card]`/自身 portal 标记 + `[data-conversation-scroll]` 判根，并写明这套标记只服务剪藏、不参与浮层定位；会话缺席时回焦改为退到该会话触发按钮。
- 已知缺口补「浮层无降级面板」（探针无有效几何即不渲染），删除确认改述为宿主 Modal；共存结论补浮层槽 order 12 独占。全文只留新口径。
- `README.md`：版本头 `v0.17.0`；功能面改述浮层经 `conversation.input.overlay` 挂载、按槽内探针同宽定位并 portal 到 `document.body`，新增「删除确认走宿主 Modal」一条；删去「骨架期（v0.1.0）」「composer 卡片实测」等旧口径。
- 五处版本 lockstep 收口到 `0.17.0`：`package.json`、`src/version.ts`（`definePluginVersion` 字面量点位）、`tests/version.spec.ts`、`README.md`、`docs/limits/prompt-hub.md`；共享包四处点位保持 `0.17.0` 未动，未设 `0.18.0`。
- 未改 `tasks.md`、未创建提交。

## 证据明细

- RED：`pnpm -C packages/dsh-prompt-hub exec vitest run --maxWorkers=1` RC=1（`1 failed | 633 passed`，版本常量仍为 `0.16.0`）；`task-back/impl-3.3.red.log`。
- GREEN：test RC=0（`634 passed`）、typecheck RC=0；`task-back/impl-3.3.log`。
- 门禁：oxlint RC=0、oxfmt --check 五处改动文件 RC=0、`node scripts/check-repo.mjs` 全段（25 段）RC=0、相关段（docs packages limits deps spec）RC=0；`task-back/impl-3.3.log`。
- 版本核对：本包五处全为 `0.17.0` 且无 `0.16.0` 残留；共享包 `package.json`/`tests/version.spec.ts`/`README.md`/`docs/limits/plugin-shared.md` 四处仍为 `0.17.0`，共享 `src/version.ts` 无版本字面量。
- 口径核对：limits 与 README 无已删锚点链措辞（CSS 变量名、贴视口底降级形态、`composer 卡片实测`）；`data-composer-card` 只出现在剪藏排除行。

model: deepseek-v4.1-flash
reasoning_effort: high
