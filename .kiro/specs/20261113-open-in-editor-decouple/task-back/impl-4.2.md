---
STATUS: DONE
TASK: 4.2
RC: 0
EVIDENCE: task-back/impl-4.2.log
---

## 变更摘要

1. 新建 `src/client/components/menu/icon-paths.ts`：名册 35 项 id → 内联 SVG path 图形数据（`IconShape { d, mode: 'stroke' | 'fill' }`），统一 `viewBox 0 0 16 16` 坐标系；另导出 `FALLBACK_ICON`（16 坐标矩形 + 提示符，沿用既有 `cmd:` 通用图标几何）与取值函数 `iconOf(id)`。表体 null-prototype + `Object.freeze`，键表按 `EDITOR_ORDER` 重建（不另持 id 副本）。零图片资源、零新增依赖、零外链。
2. 新建 `src/client/components/menu/icon.tsx`：`EditorIcon({ id, size, className })` 统一渲染——`viewBox` 恒 `0 0 16 16`，像素尺寸只由 `size` 定，恒 `aria-hidden="true"`；`stroke` / `fill` 两种画法各走各的 SVG 属性；**无 `onError`、无 `<img>`、无任何隐藏分支**，未知 id 由 `iconOf` 回兜底后照常渲染出可见节点。
3. 新建 `tests/client/components/menu/icon.spec.tsx`（12 例）：名册 35 项逐项取到图形且非兜底；表键集 ≡ 名册；兜底自身可绘制且与名册任一图形不同形；未知名（含空串、大小写变体）与原型链名（`constructor` / `toString` / `__proto__` 等）回兜底；名册每项渲染出非空 svg（viewBox / aria-hidden / path 数与数据逐条对应）；尺寸 18/15/14 逐档透传；`className` 透传；`error` 事件后仍可见（证明无隐藏分支）；描边与填充各走各的属性；图形数据不含外部资源引用。
4. **落点与任务卡不一致（已自行改落，理由见下）**：任务卡指定的 `src/client/components/menu/editors/` 在 `R-1-CM-NAME-3`（自仓库根不超过 6 段，`dsh/max-path-depth`）下是**7 段**，`pnpm lint` 直接报错。故按 `menu/` 落点平铺为 `src/client/components/menu/icon-paths.ts` / `src/client/components/menu/icon.tsx`（图标面仍落在 `menu` 落点内，`check:repo` faces 段通过），测试落 `tests/client/components/menu/icon.spec.tsx`（与任务卡一致）。
5. 未改 `open-in-app-menu.tsx` / `rows.tsx`（归任务 8）、未改 `editor-catalog.ts`；未 `git add` / `git commit`、未碰 `tasks.md` 勾选。

## 证据明细

RED（`task-back/impl-4.2.log`，两段）：
- 首段：测试先落盘、实现不存在 → `Failed to resolve import ".../editors/icon.tsx"`，属解析失败，不足以为 RED 证据。
- 次段（正式 RED）：落空表 + 返回 `null` 的桩后跑 `vitest run tests/client/components/menu/icon.spec.tsx` → RC=1、`Tests 12 failed`，失败形态为断言级：`AssertionError: 缺 finder 的图形数据: expected false to be true`、`expected [] to deeply equal [ 'finder', … ]`、`FALLBACK_ICON 无可绘制路径: expected 0 to be greater than 0`、`未渲染出 svg 节点: expected null not to be null`。

落点探测（同 log）：`npx oxlint …/menu/editors/probe.ts` → RC=1，`dsh(max-path-depth): 路径「packages/dsh-open-in-editor/src/client/components/menu/editors/probe.ts」自仓库根起 7 段，超过上限 6（R-1-CM-NAME-3）`；建在 `editors/` 的 `icon-paths.ts` 同样被拦。探针文件已删除。

GREEN 与四条验证（改动定格、格式化之后）：
- `npx vitest run tests/client/components/menu/icon.spec.tsx --maxWorkers=1` → RC=0，`Test Files 1 passed (1)`、`Tests 12 passed (12)`。
- `pnpm -C packages/dsh-open-in-editor test` → RC=1，`Test Files 3 failed | 22 passed (25)`、`Tests 23 failed | 407 passed (430)`；失败文件仅 `tests/behaviors/index.spec.ts`、`tests/client/components/settings/settings-card.spec.tsx`、`tests/smoke.spec.ts`（全在已知红点清单内）。
- `pnpm -C packages/dsh-open-in-editor typecheck` → RC=2，`error TS` 43 条，`grep -c menu/icon` = 0；错误文件全为 `src/client/components/menu/run-api.ts`、`src/client/components/settings/open-in-editor-settings-card.tsx`、`tests/behaviors/index.spec.ts`、`tests/client/components/menu/open-in-app-menu.spec.tsx`、`tests/client/components/menu/service-face.spec.tsx`、`tests/client/components/settings/settings-card.spec.tsx`、`tests/smoke.spec.ts`（已知红点集）。
- `pnpm lint` → RC=0（首次跑因 `editors/` 路径深度 RC=1，改落点后归零）。
- `pnpm fmt:check` → RC=0（首次 RC=1 命中 `icon-paths.ts`，`oxfmt` 就地格式化后归零）。
- `pnpm check:repo` → RC=0，`check:repo通过（扫描 18 段 / 9 包）`；开工前同命令 RC=0（`/tmp/t42b-repo0.log`）。
- `git status --porcelain -uall`：仅三个 `??` 新文件，无 `M`。

## 遗留与承接

- **落点偏离任务卡**：`src/client/components/menu/editors/` 与 `R-1-CM-NAME-3` 冲突，无法两全。已改落 `src/client/components/menu/` 平铺（`icon-paths.ts` / `icon.tsx`）。若后续任务（8 / 9）按 design.md 的 `menu/editors/` 路径书写导入，需同步改为 `menu/icon.tsx`、`menu/icon-paths.ts`；design.md 的目录树描述也仍是 `editors/` 子目录，属文档与门禁的既存冲突，未在本次修改。
- 包级 test 23 项失败与 typecheck 43 错均为既有红点，文件面与派发单一致，本任务未增加；由 5.x / 6.1 / 8 / 10.1 承接。
- 任务 8 消费本组件：`rows.tsx` 的 `<img>` + `onError` 隐藏分支与 `open-in-app-menu.tsx` 的官方图标地址需改为 `<EditorIcon id={appId} size={14 | 18} />`，尺寸按 design（菜单 18、主按钮 15、工作区行 14）。
- 未执行任何 `git add` / `git commit`，未触碰 `tasks.md` 勾选状态。
