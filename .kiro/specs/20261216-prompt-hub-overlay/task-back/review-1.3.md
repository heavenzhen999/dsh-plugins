---
STATUS: APPROVED
TASK: 1.3
RC: 0
EVIDENCE: task-back/review-1.3.md
---

## 变更摘要

- 结论 APPROVED：`clip-action.ts` 删掉 `panel-anchor.ts` 的 `COMPOSER_CARD_SELECTOR` 导入，自持 `COMPOSER_CARD_EXCLUSION_SELECTOR = '[data-composer-card]'` 与既有 `COMPOSER_SEAT_SELECTOR`，排除集合换成三个自持常量；判根、排除、截断、无选区不显示流程一行未改（diff 只有注释 + 常量 + 数组元素替换）。
- 与规格一致：requirements 6.1–6.4（聊天区触发 / 输入区与浮层不触发 / 移除锚点不使排除失效 / 8000 截断与无选区不建档）由既有行为测试与新增守卫逐条对上；design:517–518（自持两常量、不动监听与截断）、design:175（同口径的改动文件说明）、Traceability 6.1–6.4（design:235–238）、Boundary Commitments `This Spec Owns` 第 4 条（design:33）与 `Out of Boundary`「仅确认并保留、不改变排除行为」（design:41）均无偏离。
- 边界 WITHIN：改动面只有 `src/client/components/panels/clip-action.ts`、`tests/client/components/panels/clip-action.spec.ts`、新增 `tests/client/components/panels/clip-action-source.spec.ts`（+ 本回执、实现者回执）；未触碰 `panel-anchor.ts`（其 `COMPOSER_CARD_SELECTOR` 删除归 1.4，design:170），无新增依赖、无跨边界隐藏耦合。
- 证据自采（不采信实现者报告）：`pnpm -C packages/dsh-prompt-hub typecheck` RC=0；`pnpm -C packages/dsh-prompt-hub test` RC=0（24 files / 568 tests，基线为 23 / 565，增量恰为新增 3 例）；`oxfmt --check` RC=0、`oxlint` RC=0；`node scripts/check-repo.mjs imports slots faces coordinates tests todo docs barrel` RC=0。
- RED 可核：`.task-back/impl-1.3.log` 首段 typecheck RC=2（`TS2305: 无导出成员 COMPOSER_CARD_EXCLUSION_SELECTOR`）、test RC=1（`clip-action.spec.ts (0 test)` 收集失败、548 passed）；另有 guard 段临时还原旧导入得到 1 failed / 1 passed RC=1，撤回后 2 passed RC=0——守卫断言可失败性成立。
- 观察（均不阻断）：① 源码守卫的否定断言比 design:175 更宽（禁止从 `panel-anchor` 的任何导入，而非仅该选择器）；② 两个 composer 常量的取值在 jsdom spec 与源码 spec 各钉一遍，同一事实两处断言；③ `[data-composer-card]` 字面量现存两份（锚点侧一份待 1.4 删除），属规格既定顺序而非本任务越界。

## 证据明细

### 自跑命令

| 命令 | 结果 |
| --- | --- |
| `pnpm -C packages/dsh-prompt-hub typecheck` | RC=0（`tsc --noEmit` 无输出） |
| `pnpm -C packages/dsh-prompt-hub test` | RC=0，Test Files 24 passed，Tests 568 passed，1.14s |
| `pnpm exec oxfmt --check <3 files>` | RC=0，All matched files use the correct format |
| `pnpm exec oxlint <3 files>` | RC=0，0 warnings / 0 errors（119 rules） |
| `node scripts/check-repo.mjs imports slots faces coordinates tests todo docs barrel` | RC=0（扫描 8 段 / 9 包） |
| `grep -nE "TBD|TODO|FIXME|HACK|XXX" <3 files>` | 无命中（rc=1） |
| `grep -niE "api[_-]?key|secret|token|password|bearer " <3 files>` | 无命中 |

### 真实 diff 与代码核对

- `src/client/components/panels/clip-action.ts`：删除 `import { COMPOSER_CARD_SELECTOR } from '../behaviors/panel-anchor.ts'`；13 行 `COMPOSER_SEAT_SELECTOR`、16 行 `COMPOSER_CARD_EXCLUSION_SELECTOR` 就地声明并导出；181 行排除集合 `[COMPOSER_SEAT_SELECTOR, COMPOSER_CARD_EXCLUSION_SELECTOR, PLUGIN_SURFACE_SELECTOR]`；179 行判根、184–186 行取锚点与角色、101–108 行取矩形、167–174 行空选区早退、189–198 行重算摘节点、217–221 行监听注册均未改。
- `src/client/components/panels/clip-action-capture.ts` 未在改动面内，8000 码点截断与建档流程原样；`tests/client/components/panels/clip-action.spec.tsx:177` 的「恰好 8000 码点不截断；超过则截前 8000 并标记截断」随全包一起通过。
- `tests/client/components/panels/clip-action.spec.ts`：仅新增 `排除选择器自持` describe（208–213 行）并把卡片用例标题去掉「面板定位的同一真源」，既有断言（116、136 行宿主标记、124–125 / 144–145 行不出浮标）未削弱——排除数组若丢掉卡片选择器，128–146 行用例必红。
- 新增 `tests/client/components/panels/clip-action-source.spec.ts`：node 环境（无 `@vitest-environment` 指令，走基座默认）、`readFileSync(new URL(..., import.meta.url))` 的形态与仓内既有 `tests/version.spec.ts:1-6`、`tests/faces-layout.spec.ts:1-6` 一致；两条断言分别守「不从锚点模块导入」与「两常量就地声明」。
- `grep -rn "panel-anchor" src/client/components/panels/clip-action.ts`：无命中；`grep -rn "composer-card\|COMPOSER_CARD" src`：仅 `panel-anchor.ts`（待 1.4）与 `clip-action.ts` 各一份字面量，与规格顺序一致。

### 规格逐条比对

- requirements 6.1：`tests/client/components/panels/clip-action.spec.ts:82-106` 聊天区选中出浮标并带状态（PASS）。
- requirements 6.2：seat（108–126）、card（128–146）、插件面标记（148–166，词库浮层与删除弹窗都挂在该标记内，`prompt-hub-panel.tsx:234`）三处选中均无浮标、状态为 `null`（PASS）。
- requirements 6.3：剪藏在锚点代码被删除前先自持常量，排除不因 1.4 的删除而失效；行为未变，符合 design:41「仅确认并保留，若未来宿主公开替代另立变迁」。
- requirements 6.4：`clip-action.spec.ts:184-205`（无范围 / 折叠 / 纯空白均不出浮标且不留节点）+ `clip-action.spec.tsx:177-188`（8000 码点截断与截断标记）随包通过。
- design Traceability 235–238 行、design:517–518、design:175 与实现逐字对齐，无静默替换。

### 不阻断观察（Suggestion / FYI）

1. `Suggestion`：`clip-action-source.spec.ts:9` 的 `not.toMatch(/from\s+['"][^'"]*panel-anchor/)` 禁止的是「任何」来自 `panel-anchor` 的导入，比 design:175 的「不再导入 `COMPOSER_CARD_SELECTOR`」更严；后续若剪藏需要复用锚点的其它公开辅助（非选择器）会被这条守卫挡下。可考虑收窄到具体具名导入，或在注释里写明「本模块不得再依赖锚点模块」是有意加严。
2. `Suggestion`：两个常量的「取值 `[data-composer-card]` / `[data-composer-seat]`」在 jsdom spec 与源码 spec 各钉一次，同一事实两处断言；合到源码 spec 一处即可，减少一处维护面。
3. `FYI`：`[data-composer-card]` 字面量在锚点模块与剪藏模块各一份，锚点侧删除由 1.4 承接（design:170）；本任务不越界处理是对的，但 1.4 收口后需回归一遍「两份变一份」的实况，避免漏删。

### 评审者使用的模型

model: deepseek-v4.1-flash；reasoning_effort: 派发未声明（按宿主默认执行）。
