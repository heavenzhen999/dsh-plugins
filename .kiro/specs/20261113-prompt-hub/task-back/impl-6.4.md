---
STATUS: READY_FOR_REVIEW
TASK: 6.4
RC: 0
EVIDENCE: task-back/impl-6.4.log（四条验收命令各带命令回显与 `RC=0`，全包 529 例通过；末条 `rg` 非零命中即退出 0）、task-back/impl-6.4-red.log（首轮 RED 18 例，全为断言级）、task-back/impl-6.4-mutation.log（四次变异各 `RC=1`、各自 `RESTORED_OK`，还原后与备份 `diff` 一致）
---

# 6.4 列表、搜索与标签过滤 — 实施回执（整改第 1 轮后）

## 变更摘要

- 新增 `client/panels/filter.ts`：`filterEntries(entries, query, tags)` **三参**（对齐设计契约）+ `resolveListState(entries, filter)`；后者出参 `{ entries, empty }`，`empty` 的 `none` / `no-match` / `no-entries` 三值就是**交 6.5** 渲染两种空态的接口，6.4 不产空态 DOM。
- 关键词：`trim` + `toLowerCase` 后对标题与正文做连续子串包含；关键词归一化提到循环外做一次（`needle` 预归一），不随条目数重复。
- 标签：`tags.every()` 求「同时具备」，标签名精确匹配；与关键词在同一谓词里取交集。
- 开关语义：只用真实 `createPanelState().toggleTag()` 写 `filter.tags`；用例断言条目数组引用与各条目标签前后逐项一致。
- 组件接线（仅搜索框）：受控于 `snapshot.filter.query`，`onChange` 写 `setQuery`；列表项与两种空态 DOM 交 6.5。
- 几何①：`null` 时宽度按设计降级链兜底——**优先读 `--dsh-chat-content-width`**，读不到才退「视口宽 − 32px」，两者都与视口可用宽取小且写成显式像素值。
- 几何②：降级哨兵判据由 `>=` 收紧为**精确相等** `===`（实测卡片滚出视口时 `left`/`width` 仍可用，留在锚定态）。
- 几何③：锚定态 `maxHeight` 增可见下限 `PANEL_MIN_HEIGHT`（120px）。
- 用例：`filter.spec.ts` 18 例；`prompt-hub-panel.spec.tsx` 24 例（null 两条变量分支、搜索框接线 2、几何分支 4），几何常量改为从生产 import、测试零复制。
- 未动三份规格文档（`tasks.md` 里 6.5 票面的改动是裁决落盘，非本票房），未引依赖，未建提交；`panel-anchor.ts` 与 CSS 未改。

## 证据明细

### RED（断言级，非模块缺失）

首轮先落签名骨架（`filterEntries` 原样返回入参、`resolveListState` 恒 `none`），失败因此全是断言不成立：

```
$ pnpm -C packages/dsh-prompt-hub exec vitest run tests/client/components/panels/filter.spec.ts tests/client/components/panels/prompt-hub-panel.spec.ts --maxWorkers=1
RC=1
 FAIL  … > 关键词命中标题或正文任一处即保留，两处都不含的条目被排除
AssertionError: expected [ 'a', 'b', 'c', 'd' ] to deeply equal [ 'a', 'b' ]
 FAIL  … > 多选标签按同时具备过滤，缺任一标签的条目被排除
AssertionError: expected [ 'a', 'b', 'c', 'd' ] to deeply equal [ 'd' ]
 FAIL  … > 有条目但筛选后零命中判「无匹配」，不是引导态
AssertionError: expected 'none' to be 'no-match'
 FAIL  … > 卡片上边缘贴近视口顶时仍给可见高度下限…
AssertionError: expected +0 to be 120
 FAIL  … > 搜索框受控…
AssertionError: expected '' to be 'hello'
      Tests  18 failed | 22 passed (40)
```

整改轮先写「变量可读」分支用例、不动实现，失败同样是断言级：

```
$ pnpm -C packages/dsh-prompt-hub exec vitest run tests/client/components/panels/prompt-hub-panel.spec.tsx --maxWorkers=1
RC=1
 FAIL  … > 锚点返回 null 且聊天内容区宽度可读时，宽度按该变量渲染并附 max-width
AssertionError: expected 992 to be 748
      Tests  1 failed | 23 passed (24)
```

### 变异自检（`task-back/impl-6.4-mutation.log`）

① 多标签 AND 改 OR（`tags.every` → `tags.length === 0 || tags.some`）：红「多选标签按同时具备…」「标签开关只改筛选条件…」「只保留同时满足关键词与标签的条目」（3 failed / 14 passed），`RESTORED_OK`。
② 关键词只查标题、不查正文：红「大小写不敏感…」「标题为空时正文首行…」「交集…」等（5 failed / 12 passed），`RESTORED_OK`。
③ 两种空态判反：红「有条目但筛选后零命中…」「标签条件零命中…」「词库本来零条…」（3 failed / 14 passed），`RESTORED_OK`。
④ 兜底宽度忽略聊天内容区变量、恒用「视口宽 − 32」：红「锚点返回 null 且聊天内容区宽度可读时…」（1 failed / 23 passed），`RESTORED_OK`。第 4 条同时证明本轮新增的变量分支用例真的咬住实现。

### 交 6.5 的接口（两种空态）

`resolveListState(entries, filter)` 只按**入参条目数**与**命中数**判，三值语义固定：

- `no-entries`：`entries.length === 0` → 引导态（可剪藏或新建），6.5 渲染 `empty.noEntries`；筛选条件有无都一样，用例用空条件与带条件两种入参钉住；
- `no-match`：有条目但命中为零 → 空态 + 「清除筛选」（`panel.clearFilter` 调 `panel-state.clearFilter`），6.5 渲染 `empty.noMatch`；
- `none`：有命中，按 `entries` 渲染列表。

6.4 只交付判定，不产任何空态 DOM；组件侧仅把搜索框接成受控写 `filter.query`。

### 三处几何缺口

① **兜底宽度按设计降级链**：`rect === null` 时先读 `--dsh-chat-content-width`，读不到才退「视口宽 − 32px」，两者都与「视口宽 − 32px」取小并写成显式像素值。这样 `max-width` 回到上界角色、面板宽度不再被 shrink-to-fit 压成内容宽（此前空内容 ≈18px，`max-width` 永不生效）。用例两条分支：变量 748 → `width: 748`；变量缺失 → `992`（视口 1024 − 32）。设计文档未改。
② **哨兵判据取精确相等** `rect.top === viewport.height`，采用「收紧判据」而非显式降级标记（后者要扩 `PanelAnchorRect`、动 `panel-anchor.ts` 契约，已登记归 6.5，本票不碰）。判据：降级链的哨兵由 `degrade()` 直接用 `viewportHeight()` 给出，与判据同源同整，无浮点误差；`>=` 会吞掉「卡片实测后滚出视口」——那时 `top` 只是更大，`left`/`width` 仍可用。用例：`top = innerHeight + 200` 断言仍为 `anchor` 且取实测值；`top = innerHeight` 断言 `viewport`。
③ **高度下限 120px**：`maxHeight: Math.max(PANEL_MIN_HEIGHT, viewport.height - bottom - VIEWPORT_EDGE)`。卡片贴顶时原式算成 0、面板整块不可见；120px 放得下搜索框与至少一行条目，超出视口顶的部分由内容区自滚。用例断言 `maxHeight === PANEL_MIN_HEIGHT` 且 `> 0`。
- 三条分支用例已补：宽度夹取（实测宽 1624 → 1008）、左缘夹取（`left` 924 → 376）、高度归零（→ 120）。前两条在现有实现下即绿，作用是回归护栏（删掉 `Math.min` / `clamp` 会红）；③ 与 ① 是行为改动，RED 阶段已先红。

### 签名对齐与两条 suggestion

- `filterEntries` 改 `(entries, query, tags)` 三参，`resolveListState` 内部按 `filter.query` / `filter.tags` 传参；新增「三参直调」用例，断言与经筛选状态求值一致。
- 关键词归一化一次性完成：`needle = normalizeQuery(query)` 在 `filterEntries` 里算一次，`matchesQuery(entry, needle)` 只做标题/正文的小写化比对，行为不变（既有 18 例全绿）。
- 测试不再复制几何数值：`PANEL_GAP` / `VIEWPORT_EDGE` / `WIDTH_CLEARANCE` / `PANEL_MIN_HEIGHT` 由 `prompt-hub-panel.tsx` 导出、用例直接 import（新增 `export` 仅扩导出面，不改行为）。

### 边界与交接

- 文件面：新增 `src/client/components/panels/filter.ts`、`tests/client/components/panels/filter.spec.ts`；修改 `src/client/components/panels/prompt-hub-panel.tsx`（搜索框接线 + 三处几何 + 常量导出）、`tests/client/components/panels/prompt-hub-panel.spec.tsx`。
- 6.3 的焦点/关闭语义 23 例仍全绿；未接取数、未动草稿通道、未做条目渲染。
