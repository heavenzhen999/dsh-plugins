---
STATUS: READY_FOR_REVIEW
TASK: 2.1 目录查表规则与 provider 兜底接线
RC: 0
EVIDENCE: .kiro/specs/20261113-ui-plus-session-info/task-back/impl-2.1.log
---

## 变更摘要

- `src/client/components/badge/contracts.ts` 末尾新增「模型目录」段：结构面 `ModelProviderGroupLike` / `ModelCatalogModelLike` / `ModelReasoningLike` / `ModelReasoningEffortLike` / `ModelCatalogReader` / `CatalogNames` / `EffortView` 逐字照 design 285–319，纯本地声明，未新增包名依赖。
- `lookupCatalog(groups, providerId, modelId)`：只返回**可得**的名称（provider 未命中 → `{}`；模型未命中 → 只剩 `providerLabel`），整体 `try/catch` 收敛为 `{}`，任何路径都不抛错（需求 1.3、1.4、2.2）。
- `resolveEffort(projectedEffort, groups, providerId, modelId)`：`value` = 投影值（去空白后非空）优先、否则目录 `defaultEffort`；`label` = 目录中同 id 候选项的 `name`，缺名时 `value.toUpperCase()`；两者皆无 → `{}`（需求 1.5，整段省略仍由组件的 `formatModelLine` 承担）。
- `resolveBadgeNames(...)`：本票的接线缝。内部 `readCatalogSafe`（读表器缺席 / 读取抛错 / 非数组 → 空目录）+ 两路不重叠：目录命中则两段都是目录名称且**不调用** `resolveProviderName`；未命中/服务缺失则只有 provider 名交给既有兜底链（由调用方注入，复用 `provider-display.ts` 的 `resolveProviderName`，未新写一条），模型名回退去前缀标识、等级 label 由 `resolveEffort` 退化为大写原值。
- `modelId` 在 `resolveBadgeNames` 入口按 `modelDisplayName` 去一次 `${provider}/` 前缀，查表与回退共用同一标识，两条路径同源（design 343 的前置条件「`modelId` 已去前缀」在此被主动满足）。
- 未新增源文件（design 明示；复合与私有辅助都落在 `contracts.ts` / 既有 `provider-display.ts`），未碰徽章组件与样式（3.1/3.2）、入口门控（4.1）、i18n、`tasks.md`；无提交。
- `tests/client/components/badge/contracts.spec.ts` 增 14 例：命中、provider 命中模型未命中、未命中/空目录、目录结构异常、投影值、投影缺失走默认值、投影空白串走默认值、目录无该等级（含无 reasoning）、两者皆无、目录命中不触兜底链、兜底链接管、服务缺失、读取抛错、兜底链 reject/空串回退。

## 证据明细

- RED（先写用例、实现缺失）：`pnpm -C packages/dsh-ui-plus test -- --maxWorkers=1` → RC=1，`Test Files 1 failed | 13 passed (14)`、`Tests 14 failed | 158 passed (172)`，失败全为 `TypeError: lookupCatalog is not a function`（另两条新导出同因），即「功能缺失」而非笔误；既有 158 例当时全绿。
- GREEN（实现落地后同命令）：RC=0，`Test Files 14 passed (14)`、`Tests 172 passed (172)`，基线 158 + 新增 14，无删除、无放宽。
- 类型：`pnpm -C packages/dsh-ui-plus typecheck` → RC=0（`tsc --noEmit` 无输出）。
- 格式：`npx oxfmt --check` 两个改动文件 → 首轮 `tests/client/components/badge/contracts.spec.ts` 有超宽（printWidth 120），`oxfmt` 就地回写后复检 RC=0，回写后复跑全包用例仍 RC=0。
- 改动面（`git diff --stat`）：`src/client/components/badge/contracts.ts`（+205）、`tests/client/components/badge/contracts.spec.ts`（+164），共 2 个文件、367 insertions / 2 deletions；全部落在 `_Boundary: CatalogLookup, ProviderDisplay_`。
- 未命中路径实测返回 `{}`（`toStrictEqual({})`），模型名回退为去前缀标识（`acme-llm/acme-pro` → `acme-pro`、`deepseek-official/deepseek-chat` → `deepseek-chat`），与票面「可观察完成」逐条对齐。

## CONCERNS

- 相对 design「CatalogLookup 新增三函数」的清单，本票多出三个导出/成员：`BadgeNames`（`resolveBadgeNames` 的返回类型）、`resolveBadgeNames`（复合接线）、`readCatalogSafe`（私有，未导出）。理由：票面要求单测覆盖「目录读取抛错」与「provider 兜底链接管路径」，而本票不碰组件（3.2 承接），若不在纯函数层留一个缝，这两条路径无法在 2.1 内被独立验证。三者都在既有文件内，未新增源文件、未新增依赖。
- `resolveBadgeNames` 的 `readCatalog` 为可选入参、`resolveProviderName` 为必填入参（注入），调用侧（3.2 组件）需按此签名接线；若 3.2 已按别的形状写成两段调用，可把本函数拆回 `readCatalogSafe` + 两次查表，行为不变。
