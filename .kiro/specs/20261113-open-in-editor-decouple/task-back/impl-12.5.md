---
STATUS: DONE
TASK: 12.5
RC: 0
EVIDENCE: task-back/impl-12.5.md
---

## 变更摘要

1. `icon.tsx`：`EditorIcon` 改为**图像优先**——先渲染 `<img src={iconUrl(id)} width/height=draggable={false} alt="">`，`onError` 置实例失败态（`{ id, failed }`，id 变化自然重置）后改渲染线稿；空串 id 直接走线稿、不发请求。无「失败即隐藏」分支，任何状态恒有一个可见节点。
2. `editors-api.ts`：新增 `iconUrl(editorId)`（`<icons>/<id>`，本包前缀，只拼地址不发请求）；头注改为「三条路由」。
3. `icon-paths.ts`：口径就地改写为「兜底线稿表」，去掉「随包图形数据 / 唯一真源 / 主打图标」定位陈述（`EDITOR_ICONS` / `FALLBACK_ICON` / `iconOf` 名字与数据不变）。
4. 三处调用点（会话头菜单行、主按钮、工作区行、跨插件服务面）本就用同一 `EditorIcon`，本票只同步注释口径，无各站点内联 `<img>`（grep 复核）。
5. 单测：`icon.spec.tsx` 重写为图像优先/线稿兜底两组用例；`editors-api.spec.ts` 新增 iconUrl 三例；`open-in-app-menu` / `workspace-menu` / `service-face` 三处旧「内联 svg、无 img」断言改为「img 地址逐一比对 + error 后线稿」，服务面 `iconPaths()` 先打失败再取线稿并新增 `iconSrcs()` 比对。

## 证据明细

- RED（实现前）：`pnpm -C packages/dsh-open-in-editor test` → RC=1，`14 failed | 472 passed (486)`，`/tmp/t-12.5-red.log`；失败要点为 `iconUrl is not a function`（3 例）与 `未渲染出图像节点: expected null not to be null`（组件/调用点用例）。
- GREEN（实现后）：同命令 → RC=0，`486 passed (486)`，0 失败，`/tmp/t-12.5.log`；用例总数与 RED 同批（486），无删测。
- 类型检查：`pnpm -C packages/dsh-open-in-editor typecheck` → RC=0（`/tmp/t-12.5-tsc.log`）。
- lint / 格式：`oxlint --deny-warnings` 变更 10 文件 → RC=0；`oxfmt --check` 首轮命中 `editors-api.spec.ts` 排版，已 `oxfmt` 就地重排后复检 RC=0，并复跑包测试仍 RC=0。
- 范围：`git status --porcelain` 仅 10 文件（5 源 + 5 测），未触碰 host 侧（`icons.ts` / 路由 / `protocol.ts`）、名册、`tasks.md`；无 git 提交。
