---
STATUS: DONE
VERDICT: APPROVED
TASK: 4.2
RC: 1
EVIDENCE: /tmp/r42-test.log · /tmp/r42-tc.log · /tmp/r42-lint.log · /tmp/r42-repo.log · /tmp/r42-fmt.log · /tmp/r42-mut.log · /tmp/r42-mut2.log · task-back/impl-4.2.log
---

## 变更摘要

`RC` = `pnpm -C packages/dsh-open-in-editor test` 的退出码（1；23 项失败**全为** 5.x/6.1/8/10.1 承接的既有红点，失败文件的集合与 4.1 评审时的 `/tmp/r41-test.log` **逐行相同**）。评审对象是三个未跟踪新文件（`git status --porcelain -uall` 只有它们加 `impl-4.2.md`，无已跟踪文件被改动）。六点判定全部成立：落点偏离**可接受**（探针独立复现、面内、最小），35 项图形齐全且键集与名册双向相等，图形纯内联，无任何隐藏分支，数据与渲染严格分离，测试为全量遍历且经变异测试证明有效。判 APPROVED；一条 Important 为**控制器侧文档登记义务**（非本票代码缺陷，见 Findings 1），三条 Suggestion 与两条 FYI 不阻塞。

## 机械检查

| 检查 | 结果 |
| --- | --- |
| Tests | FAIL（`pnpm -C … test` RC=1，`Test Files 3 failed \| 22 passed (25)`、`Tests 23 failed \| 407 passed (430)`）；本票新文件 `tests/client/components/menu/icon.spec.tsx` **12/12 通过**；失败集合与基线 diff 为空（`FAILSET_IDENTICAL`，25 行两者一致） |
| 占位标记 | CLEAN（`TBD\|TODO\|FIXME\|HACK\|XXX` 三文件零命中） |
| 密钥 | CLEAN |
| typecheck | FAIL 但**未变大**：`error TS` 43 条，与 `/tmp/r41-tc.log` 的 43 条同数；错误文件全为已知红点集（`settings-card.spec.tsx` 19、`open-in-editor-settings-card.tsx` 13、`behaviors/index.spec.ts` 4、`smoke.spec.ts` 2、`service-face.spec.tsx` 2、`open-in-app-menu.spec.tsx` 2、`run-api.ts` 1），新文件 0 条 |
| lint | PASS（RC=0；放探针时 RC=1，删净后归零） |
| fmt:check | PASS（RC=0） |
| check:repo | PASS（RC=0，`扫描 18 段 / 9 包`） |
| Boundary | WITHIN（仅新增 `icon-paths.ts` / `icon.tsx` / `icon.spec.tsx`；未改 `open-in-app-menu.tsx`、`rows.tsx`、`editor-catalog.ts`、`package.json`、`tasks.md`） |
| RED 证据 | VERIFIED（`impl-4.2.log` 次段：落空表 + 返回 `null` 的桩 → `Tests 12 failed`，失败形态为断言级 `AssertionError: 缺 finder 的图形数据` / `未渲染出 svg 节点`，不是解析失败） |

## 六点判定

**1. 落点偏离：可接受。** ① **必要性**由独立探针实测确认（非采信实现者）：放入 `src/client/components/menu/editors/probe.ts` 后 `pnpm lint` RC=1，报 `路径「packages/dsh-open-in-editor/src/client/components/menu/editors/probe.ts」自仓库根起 7 段，超过上限 6（R-1-CM-NAME-3） [Error/dsh(max-path-depth)]`；删净后 RC=0，`git status` 复原到评审起点。规则实现在 `scripts/oxlint-plugin-dsh/index.mjs:76-97`（`rel.split('/').length > 6` 即报，`packages/<pkg>/src/client/components/menu/editors/x.ts` = 7 段，确定性命中）。② **最小性**：只去掉一层目录，文件与语义都留在 `menu` 面内；平铺后 `packages/dsh-open-in-editor/src/client/components/menu/icon.tsx` = 6 段，恰在限内，未改任何既有文件、未新增 barrel、未另造目录。③ **面内成立**：`menu` 在落点表十二项内（`scripts/lib/src-scan.mjs:44-57` 的 `CLIENT_TABLE_DIRS`；条款 `docs/standards/2-common-插件包骨架.md:46-71`），`check:repo` 的 `faces` 段实测 RC=0 零违规。结论：**design.md 的 `menu/editors/` 与 `R-1-CM-NAME-3` 是规范内部的既存冲突，本票选了唯一可行的合法落点**，不属「为方便而漂移」。

**2. 35 项齐全：成立。** 用脚本比对（非目视）：`EDITOR_ORDER` 35 项、`Object.keys(EDITOR_ICONS)` 35 项，`missing=[]`、`extra=[]`、顺序逐项相等（`orderEqKeys=true`）；逐项校验 `d` 非空数组、每条 `d` 非空白字符串、`mode ∈ {stroke, fill}`，违例 `badShape=[]`；名册内无一项落到 `FALLBACK_ICON`（`fallbackHitsInRoster=[]`）；`FALLBACK_ICON` 存在且 3 条路径；`viewBox` 在组件里是单一常量 `VIEW_BOX='0 0 16 16'`（`icon.tsx:29,44`），数据侧不写 `viewBox`（design 470 行口径），坐标经自写 bbox 解析器复核，36 个图形包围盒全部落在 16×16 内（`bboxOutliers=[]`）。

**3. 内联而非资源管线：成立。** 数据文件里无 `<img>`、无 `http(s)://`、无 `data:`、无 `.svg/.png/.jpg` 导入，`SHAPES` 全为字面量 `d` 字符串；`package.json` 依赖零改动（仍只有 `@deepseek-ai/schemastery`）；唯一 import 是 `../../shared/editor-catalog.ts` 的 `EDITOR_ORDER`（与 4.1 的 `app-labels.ts` 同形态）。

**4. 无「加载失败即隐藏」：彻底成立。** 对 `icon.tsx` 做 `onError|hidden|display|return null|\? null|&&\s*<` 全文检索，命中的 4 处**全是注释**（说明「没有该分支」），代码侧没有条件渲染、没有样式隐藏、没有事件处理；`iconOf` 的返回类型是 `IconShape`（非 `undefined`），实现为 `EDITOR_ICONS[id] ?? FALLBACK_ICON`，故渲染路径恒产出 `svg` 根节点。**变异验证**：把 `iconOf` 改成恒返回 `FALLBACK_ICON`、并在 `id === '__unknown__' || id === ''` 时 `return null`，spec 立即 3 例失败（含「未知名渲染出非空节点」）——隐藏/空节点会被测试当场拦下。

**5. 数据与渲染分离：成立。** `icon-paths.ts` 无 JSX、无 DOM 引用（`<` 仅出现在 `Record` 泛型与注释）；`icon.tsx` 内检索 `qoder|vscode|cursor|finder|terminal|jetbrains` 零命中，即组件不内嵌任何具体编辑器图形，只消费 `IconShape {d, mode}` 并按 `mode` 分派 stroke/fill 两套属性。

**6. 测试真断言：成立，且非自我循环。** 「名册 35 项每项都能取到图形」是 `for (const id of ROSTER)` 全量遍历，不是抽样；未知名除 5 个字符串外还覆盖原型链名（`constructor` / `toString` / `__proto__` 等）——这条能守住 null-prototype 表体，4.1 评审的 Suggestion 1 在此处已被同族机制满足。循环性检查：`iconOf(id) === EDITOR_ICONS[id]` 这单条断言确实同源自比（`iconOf` 内部即查该表），但同用例内的 `Object.prototype.hasOwnProperty.call(EDITOR_ICONS, id)` 与第二个用例的 `Object.keys(EDITOR_ICONS) === ROSTER`（`ROSTER` 取自 `EDITOR_ORDER` 这份真源，且 `ICON_TABLE` 是按 `EDITOR_ORDER` 重建的）才是判据，二者能独立报出缺项。**变异验证**：删掉 `qoder` 条目 → 2 例失败（「每项都能取到图形」+「键集 ≡ 名册」）；这说明断言不是同义反复，实现被破坏会红。

## Findings

1. **Important（控制器动作，不否决本票代码）— design 偏离必须登记，且登记面比候选清单更靠前。** 现存冲突不在代码里，在文档里：`design.md:176-177`（文件结构计划的 `editors/` 目录）、`:109`（架构图的 `client/menu/editors/`）、`:136`（新组件理由段）、`:641`（`faces` 段口径「`menu/editors/` 落点合法」）四处仍写旧路径；`src/shared/editor-catalog.ts:13` 的文档注释也写「图形在 client `menu/editors/`」（该行由 `bae2c2d3` 引入，非本票改动，属越界，未要求本票修）。**登记位置建议**：首选 `design.md` **就地改写**这四处路径（`design.md` 是下游 8 / 9 / 9.1 写 import 的直接依据，不改则下游会照旧路径书写并构建失败——这是比登记本身更要紧的实害）；并配 `tasks.md` 的 `## Implementation Notes` 补一条（行 208 已有该节、已有 1.1 / 2.1 先例，格式对齐「2.1 可顺手项」那种一行式）。**不建议落 9.2 的 limits 改写**：`docs/limits/open-in-editor.md` 的语义是「依赖的非公开契约」与「已知功能缺口」，路径落点不属该文档承载范围；9.2（tasks.md:148-155）自己列的三节改写内容也不含路径。实现者未改这些文档是**正确**的——任务 4.2 的 `_Boundary_` 是 `EditorIcon`，改 `design.md` 反而越界，故本条不构成 REJECTED 理由，但控制器须在本票接受后立即登记，否则下游票会踩。

2. **Suggestion — spec 的 `describe` 标签与实际路径不一致。** `tests/client/components/menu/icon.spec.tsx:37` 写 `describe('01 · menu/editors/icon')`，实际文件是 `menu/icon.tsx`；同目录惯例是 `01 · menu/app-labels`（`app-labels.spec.ts:60`）、`01 · menu/builtin-editors`（`builtin-editors.spec.ts:53`）。建议改为 `01 · menu/icon`，与 1 的登记同步，避免日后按标签反查路径踩空。（本票边界内，可随手改。）

3. **Suggestion — `iconOf` 是 design 契约块之外的导出。** `design.md:475-484` 的契约块只列 `IconShape` / `EDITOR_ICONS` / `FALLBACK_ICON` / `EditorIcon`，未列 `iconOf`；同时 `:470` 的文字写「`icon.tsx` 负责取图与兜底」，实现把「取图 + 兜底」下沉到 `icon-paths.ts` 的 `iconOf`、组件只消费结果。行为上等价且更符合「数据只答 id → 图形、组件只答图形 → DOM」，`iconOf` 也未出现在包导出面（`src/client/index.ts` 与 `package.json` 的 `exports` 均无），故不构成「静默替换 design 强制选项」。建议在第 1 条登记时一并对齐措辞（要么把 `iconOf` 补进契约块，要么把该行改成「`icon-paths` 提供取值+兜底，`icon.tsx` 只渲染」）。

4. **FYI — 兜底图形与旧 `cmd:` 图标不是逐字同形。** design:471 要求「沿用其几何」，旧实现（`164fc84` 的 `workspace-menu/rows.tsx` `RowIcon` 兜底支）是 `<rect x=1.75 y=2.75 width=12.5 height=10.5 rx=2>`；新 `FALLBACK_ICON` 的矩形路径是 `1.75→15.25` 宽 13.5、圆角 r=1（宽了 1px、圆角略小），提示符两条路径逐字相同。视觉连续成立，仅为记录。

5. **FYI — 文件权限与同目录其它文件不同。** `tests/client/components/menu/icon.spec.tsx` 权限 `0600`，同目录其余为 `0644`。git 只跟踪可执行位，故不影响提交与门禁，落盘时顺手 `chmod 644` 即可。

## 整改要求

无（APPROVED）。Finding 1 为控制器侧的文档登记义务，须在下游票（8 / 9）开工前完成；Finding 2 可在本票提交时随手修正；Findings 3–5 不阻塞。

SUMMARY：落点偏离在探针实测下必要且最小、面内合法，35 项图形与「无隐藏分支」「数据渲染分离」「测试真断言」四项均以脚本与变异测试独立验证通过，判 APPROVED，唯一实害是 design.md 四处旧路径须在控制器侧登记改正。
