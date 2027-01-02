---
STATUS: DONE
TASK: 5.1
RC: 0
EVIDENCE: task-back/impl-5.1.log
---

## 变更摘要

- `src/client/components/panels/clip-action-capture.ts`：`ClipCaptureShares` 收窄为 `create/notify/t/now?/onSaved?`（删 `dismiss`、`clearSelection`），删除 `mountClipAction`、`ClipActionMount`、`ClipActionMountShares` 与 `ClipActionHandle` 依赖；`ClipSourceRole`、`ClipTextSelection` 移入本模块并导出；`run()` 建档成功只发提示 + `onSaved`，不再清选区、不再关入口；标题 40 码点、正文 8000 码点截断与截断提示、来源角色/采集时间、在飞去重口径未变。
- 删除 `src/client/components/panels/clip-action.ts`、`tests/client/components/panels/clip-action.spec.ts`、`tests/client/components/panels/clip-action-source.spec.ts`。
- 重写 `tests/client/components/panels/clip-action.spec.tsx`：17 例，覆盖打包/来源/保存反馈（成功不自行清选区、失败保留选区）/提示渲染/面板与草稿不被触碰；无浮标、四向定位、mousedown 用例。
- 验证：定向 vitest 2 文件 28 例 RC=0；`check:test`、`check:code`、oxlint 均绿；本包 `tsc --noEmit` 剩 8 错，全部落在 `client/index.ts`（5）与 `tests/index.spec.ts`（3），由 5.3 收口。

## 证据明细

- 需求 2.3（点击建档、标题/截断/来源、成功提示与刷新、不开浮层不改草稿）：`buildClipDraft`/`buildClipCapture`/`createClipCapture` + 用例「多行选中：标题取第一个有内容的行」「恰好 8000 码点不截断」「成功：载荷含来源与采集时间…刷新词库」「建档成功的收尾不碰面板与草稿」。
- 需求 2.4（角色不可判定只记采集时间）：用例「角色判不出时 source 里没有 role 键」。
- 需求 2.5（成功由调用方清选区与关入口，引擎不清理；失败保留）：`run()` 内已无 `clearSelection`/`dismiss` 调用；用例「成功…不自行清选区」断言 `document.getSelection().rangeCount === 1`（RED 阶段该断言为 0，即旧实现自行清选区），失败用例断言 `rangeCount === 1` 且不调 `onSaved`。
- 需求 6.2（存储与剪藏口径不变）：提示语气/截断 hint、`CLIP_BODY_MAX_LENGTH = 8000`、来源三键（`title`/`body`/`source`）与 `onSaved` 刷新回调均保持；用例「超 8000 码点：只存前 8000，并在提示里带上截断说明」「在飞期间连点两次只建一条」。
- 禁止标识（本任务文件面内）：`grep -rn 'createClipAction|mountClipAction|positionOf|PLUGIN_SURFACE_|clipAnchorDirection' packages/dsh-prompt-hub/src/client/components/panels packages/dsh-prompt-hub/tests/client/components/panels` 无命中；剩余命中只在 `client/index.ts`（20/21/141/276/280 行）与 `tests/index.spec.ts`（31 行等），属 5.3 文件面。
- 类型检查残留（精确清单见 `impl-5.1.log` 末段）：`client/index.ts` 第 20、21、255、277、280 行；`tests/index.spec.ts` 第 31、1351、1355 行。前三条与第 31 行由本任务删除/收窄引起，其余为配置项删除的既有旧引用，均由 5.3 承接。
- 命令与退出码：`pnpm exec vitest run tests/client/components/panels/clip-action.spec.tsx tests/client/components/panels/prompt-hub-clip-action.spec.tsx --maxWorkers=1` RC=0（28 passed）；`pnpm check:test` RC=0；`pnpm check:code` RC=0；`pnpm check:docs` RC=0；`pnpm exec oxlint --config .oxlintrc.json --deny-warnings <两个改动文件>` RC=0（0 warnings 0 errors）。
