STATUS: READY_FOR_REVIEW
TASK: 2.2 三段行与两行复制文本
RC: 0
EVIDENCE: .kiro/specs/20261113-ui-plus-session-info/task-back/impl-2.2.log
---

## 变更摘要

- `formatModelLine` 入参按 design 142 改为已落地的显示文本：`providerLabel` / `modelLabel` / `effortLabel?`（原 `modelName` / `reasoningEffort`），函数只拼不改写——大写化与兜底留在取值侧（`resolveEffort`），可读名原样呈现（需求 1.5 不再被拼接二次改写）。
- 缺项省略口径统一为「空白串即缺项」：`A · · B` 不会出现；缺等级时整段（含全角空格）不出现、无尾随分隔（1.6）；前两段皆空时只剩等级段且**不带前导分隔**（1.7，本票修掉的唯一行为缺口）。
- 新增 `buildModelCopyText({providerLabel, modelLabel, providerId, modelId, effort: EffortView})`：第一行三项显示名、第二行对应三项标识，同序、项间 ` / `（design Data Models 366–367 的形态），恒返回恰好两行；等级两项成对出现（只给 `value` 或只给 `label` 时整段略去），两行段数始终一一对应（4.2、4.3、4.4）。
- `model-badge.tsx` 仅做签名适配（`modelLabel: modelName`、`effortLabel: reasoningEffort.toUpperCase()`）与注释同步，行为与视觉不变；渲染与样式仍归 3.1/3.2。
- 未碰 2.1 的查表逻辑、入口门控、设置卡、i18n、`tasks.md`；无提交、未新增源文件。

## 证据明细

- RED（先写用例）：`pnpm -C packages/dsh-ui-plus test -- --maxWorkers=1` → RC=1，`Tests 10 failed | 168 passed (178)`；失败含 `TypeError: buildModelCopyText is not a function` 与新签名下 `formatModelLine` 的取值不符，属功能缺失而非笔误。
- GREEN（实现落地 + `oxfmt` 回写后复跑同命令）：RC=0，`Test Files 14 passed (14)`、`Tests 178 passed (178)`；基线 172 + 本票新增 6 例，无删除、无放宽（原 4 条 `formatModelLine` 用例按 design 142 的新入参改写，场景与断言强度不变，并补「两端皆空只剩等级段」1 条）。
- 类型：`pnpm -C packages/dsh-ui-plus typecheck` → RC=0（`tsc --noEmit` 无输出）。
- 格式：`npx oxfmt --check` 三个改动文件 → 首轮 `contracts.ts` / `contracts.spec.ts` 超宽（printWidth 120），`oxfmt` 就地回写后复检 RC=0，回写后用例与类型复跑仍全绿。
- 改动面（`git diff --stat`）：`src/client/components/badge/contracts.ts`（+54/−10）、`src/client/components/badge/model-badge.tsx`（+5/−2）、`tests/client/components/badge/contracts.spec.ts`（+79/−8），共 3 文件；全部落在 `_Boundary: CatalogLookup_`（组件文件仅签名适配）。

## CONCERNS

- 复制文本项间分隔取 ` / `（斜杠两侧半角空格），依据是 design Data Models 366–367 的逐项写法与 368「不加行首行尾空白」；requirements 4.3 仅写「以斜杠分隔」，未规定间距。若评审要求无空格形态（`a/b/c`），只需改 `COPY_SEPARATOR` 一处与两处断言。
- `formatModelLine` 不再做大写化，故 `model-badge.tsx` 在 3.2 重写前临时在调用点做 `toUpperCase()`（与旧行为逐字等价，既有 `model-badge.spec.tsx` 的 `HIGH` 断言不变）；3.2 改为传 `resolveEffort().label` 时该行应随之删除。
- 徽章三段的分隔符（` · ` 与全角空格）沿用既有实现，未按 1.2 重设——1.2 只要求「可见分隔」，形态属既有契约，3.1/3.2 若要改由样式与组件承接。
