---
VERDICT: APPROVED
TASK: 15.2
---

## Review Verdict
- VERDICT: APPROVED
- TASK: 15.2
- MECHANICAL_RESULTS:
  - Tests: PASS（独立复跑 `pnpm exec vitest run tests/client/components/settings/add-provider-dialog.spec.tsx --maxWorkers=1` → RC=0，`Tests 16 passed (16)`；全量证据 `task-back/impl-15.2.log`：`Test Files 61 passed` / `Tests 1420 passed`、`TEST_RC=0`，log mtime 23:04:42 晚于末次改动 23:04:09）
  - Typecheck / Lint / Fmt: PASS（证据 log `TYPECHECK_RC=0` / `LINT_RC=0` / `FMTCHECK_RC=0` / `OXFMT_RC=0`，均在末次改动之后）
  - TBD/TODO grep: CLEAN（改动文件 0 匹配；亦无 `any`）
  - Secrets grep: CLEAN（仅测试断言与数据字面量，无凭据）
  - Boundary: WITHIN（`git diff --name-only` 仅 `packages/dsh-cost-panel/tests/client/components/settings/add-provider-dialog.spec.tsx`，+49/−5；`git status --porcelain src/` 空 = 实现零改动）
  - Boundary audit: CLEAN（未改 `add-provider-dialog.tsx`；未改 14.x 契约产出端；未改 `tasks.md`）
  - RED phase: N/A（本票为补全既有实现的覆盖，范围裁决已明示合规；经突变实验确认新用例具备判别力）
  - 突变实验（评审方自做，验证非假通过）: A「`reasonKeyOf` 两档返回同一键」→ U1、U4 转红（`2 failed | 14 passed`）；B「去掉 `unavailable.length > 0` 恒渲染说明行」→ U2 转红（`1 failed | 15 passed`）；实验后已从 `/tmp` 备份还原，工作区仍只有测试文件一个 `M`
- FINDINGS:
  1. **文案键双侧齐备（核对成立）**：`src/client/i18n/index.ts:116-119`（`KEY` 声明）、`:245-248`（zh）、`:351-354`（en）四键齐全；两档原因两语种**各不相同**（zh `本面板不支持读数` ↔ `凭据不可解析`；en `Readings are not supported by this panel` ↔ `Credentials cannot be resolved`）；`instanceUnavailableItem` 插值模板两侧对齐（`{label}（{reason}）` ↔ `{label} ({reason})`）。双侧键集与占位符由既有守卫强制：`tests/client/i18n/instances-locales.spec.ts:103-131`（D1/D2 键集相等与互覆）、`tests/client/i18n/locales.spec.ts:60-102`（L1 键集一致、L3 占位符一致）。符合范围裁决「键已由 15.1 完成」。
  2. **组件无裸字面量（核对成立）**：`add-provider-dialog.tsx:176-188` 说明行的 lead / 条目模板 / 原因全部经 `t(KEY.instanceUnavailable*)`；条目内容只用传入 `entry.label` 与 `reasonKeyOf(entry.reason)`（`:96-100`）；文件内无中文文案字面量。
  3. **四条覆盖齐备且非 15.1 三条的复抄**：
     - ① 条目集合 = U1（`:483-512`）：`items` 条数 `toHaveLength(UNAVAILABLE.length)`（数与传入一致），逐条 `toContain(entry.label)` + 本档原因 + `not.toContain` 另一档原因（防串台），并断言说明行位于第二级字段之后的文档序。
     - ② 两档原因文案 = **U4 新增**（`:546-581`）：两条条目共用同一 label、仅原因码不同；条目全文 `toBe(fill(t(KEY.instanceUnavailableItem), {label, reason: t(KEY.*Reason*)}))` 逐字核对；另断言两档常量 `not.toBe`、两条文本 `not.toBe`、互不含另一档原因。
     - ③ 零条不渲染 = U2（`:514-523`）：`unavailable: []` 与**键缺席**（`renderDialog()` 缺省 props 无 `unavailable`，`:64-71`）两档都断言 `noteOrNull()` 为 `null`，非"渲染空行"。
     - ④ 行内零控件 = U3（`:525-545`）：`note.querySelectorAll('button, a, input, select, [role="button"], [tabindex]')` 长度 0，六个选择器一个不落，且 `note` 取自 `[data-add-dialog-unavailable]` 说明行容器（非整窗）；另有角色位/列表框计数 0 与整窗可交互控件恰 4 个的反向自证。
  4. **文案断言取常量**：U1/U4 的文案比对全部走 `t(KEY.*)` 与 `fill(t(KEY.instanceUnavailableItem), ...)`；唯二字面量 `'Kimi'` / `'智谱'` 属传入的 `entry.label` 数据而非文案，不构成中文句子字面量比对。
  5. **两档原因真不同（非假通过）**：实现 `reasonKeyOf` 两档映射到两个不同键、字典两档取值不同，测试断言的是两个不同常量并额外比较二者不相等 —— 突变实验 A 已实证该断言在"两档同文案/写反"时转红，不存在"两档同文案 + 断言同一常量"的假通过。
  6. **未改实现（成立）**：`git diff` 只有测试文件；`add-provider-dialog.tsx` 的末次改动属 15.1（`e79b64a`），15.2 未触碰渲染逻辑，也没有为造 RED 而写错用例（突变实验 B 同时证明 U1/U3 在正确实现下稳定绿）。
  7. `Suggestion`：U4 的期望全文用生产 `fill()` 拼装，helper 自身缺陷不会被该条捕获（正向反向同源）；占位符一致性已由 `locales.spec.ts` L3 兜住，故不阻断。可考虑后续以字面期望串补一条锚点。
  8. `Suggestion`：U3 的六选择器断言与 `interactiveControlsIn` / 角色位查询存在交叠（作者已声明为"收紧而非冗余"），保留可接受；若后续维护成本上升，可合并为单条断言块。
  9. `FYI`：`describe` 标题改为「15.1 / 15.2」，U1/U2/U3 在 15.2 名下无独立标签，任务级追溯靠标题前缀；不影响判据。U1 用 `toContain(entry.label)` 时若某 label 恰为另一档原因文案的子串会削弱判别力（当前数据不成立，低风险）。
- REMEDIATION: 无（非 REJECTED）
- SUMMARY: 四条用例齐备且经突变实验证明有判别力，文案断言全部取常量、组件无裸字面量、实现零改动、证据晚于末次改动，批准。
