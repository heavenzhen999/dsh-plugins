---
STATUS: APPROVED
TASK: 3.2 徽章组件：三段展示、主会话判定与复制
RC: 0
EVIDENCE: task-back/review-3.2.md
---

## 变更摘要

- **VERDICT: APPROVED**。19 个需求 ID（1.1–1.7 / 2.1 / 2.3 / 3.2 / 3.3 / 4.1 / 4.5–4.8）逐条核过，父控点名的 11 条判据全过，无 Critical、无 Important，仅 2 条 Suggestion + 7 条 FYI。
- 真实改动面 = `contracts.ts`（纯新增：`parentId`、`mode?`/`readCatalog?`/`subscribeCatalog?`、`ModelBadgeMode` 类型复用）、`model-badge.tsx`（129 → 268 行重写）、`model-badge.spec.tsx`（12 → 31 例）；入口门控 / 槽位注册 / session id 下线 / 设置卡均未被触碰。
- 三条关键实现点实测成立：父会话行返回 `null`（`innerHTML === ''`）；复制写 `buildModelCopyText` 两行且 `1500` 真定时器 + 假计时断言（1499 仍对勾、1501 回默认）；在途连点只写一次（`writeClipboardCalls` 长度 1）。
- 两条技术债均收口：2.2 的临时归一从拼装点删除（现传 `resolveEffort().label`），`buildModelCopyText` 已有生产调用点（`model-badge.tsx:191`）。
- 测试无删减无放宽，净增 19 例均为行为断言；全包 178 → 197 与证据一致。

## 证据明细

### 机械结果

| 项 | 结果 |
| --- | --- |
| Tests | PASS — `impl-3.2.log:357-358` `Test Files 14 passed (14)` / `Tests 197 passed (197)`；证据 mtime 18:56:01 晚于最后一次代码改动 18:55:25，按「代码在证据之后有改动才算失效」判有效，未重跑全量 |
| RED 证据 | VERIFIED — `impl-3.2.log:312-313` `16 failed \| 181 passed (197)`，失败原因均为功能缺失（三段顺序、复制按钮未渲染、`mainOnly` 未拦截），非笔误 |
| TBD/TODO 占位 | CLEAN（三文件 grep `TBD\|TODO\|FIXME\|HACK\|XXX` 无命中） |
| Secrets | CLEAN（`api_key\|secret\|token\|password` 无命中） |
| 静态检查 | PASS — 我独立复跑 `pnpm -C packages/dsh-ui-plus typecheck` → `TC_RC=0`；`oxlint --deny-warnings src/client/badge tests/client/badge` → `LINT_RC=0` |
| Boundary | WITHIN — `git status --porcelain -uall` 仅 `badge/contracts.ts`、`badge/model-badge.tsx`、`tests/client/components/badge/model-badge.spec.tsx`（+ 本票回执 md）；未动 `index.ts`、`session-id-badge.tsx`、设置卡、`tasks.md` |
| Boundary audit | CLEAN — 组件不读设置、不写持久状态；`mode` 由入口传入（design 认可的依赖方向），无跨边界隐藏依赖 |
| 回归 | 基线 178 不减少：旧 12 例全部保留（解析异步、缺项省略、无投影五种、切会话三条、三段渲染），多数由 `toContain` 收紧为精确 `toBe` |

### 逐条判据

1. **三段渲染** — 目录命中：`tests/.../model-badge.spec.tsx:215-241` 断言文本恰为 `DeepSeek 官方 · DeepSeek Chat\u3000High`、不含 `deepseek-chat`、且 `providerNameCalls === 0`（不走兜底链）。未命中：:290-312 `DeepSeek 官方 · unknown-model`（`modelDisplayName` 去前缀，`contracts.ts:103-106`）。兜底链只接 provider：`:325-344`（目录抛错 → 空目录 + `OpenAI 官方`）。思考等级三级：投影值（:215）、目录默认值（`:348` → `Medium`）、空省略（:379）；缺名退化大写原值在 `contracts.ts:270` 与用例 :366 的 `LOW`。
2. **缺项省略** — `formatModelLine`（`contracts.ts:122-132`）对空白段过滤后 `join`，`:379-396` 断言文本不含 `\u3000`；复制侧 `:682-705` 断言 `endsWith(' / ') === false`；契约用例 `tests/client/components/badge/contracts.spec.ts:72-97` 覆盖缺段 / 空段 / 两端皆空。无空段、无尾随分隔。
3. **三种回落形态** — 目录服务缺失 `:314-323`（全标识）、目录读取抛错 `:325-344`、查表未命中 `:290-312`（provider Label + 模型标识），三例均不抛错；`readCatalogSafe`（`contracts.ts:315-326`）与 `lookupCatalog`/`resolveEffort` 的 `try/catch` 双层兜底。
4. **父会话不渲染** — `model-badge.tsx:131,229`；用例 `:531-540` 断言 `container.innerHTML === ''`（零占位）。另六道前置门（`useSessions` 缺失 / 行缺失 / `projectionValues` 缺失 / 双 null / 两段皆空 / `never`）在 `:471-527` 均断言 `innerHTML === ''`。
5. **复制四点** — 两行文本见 `:589-602`（`DeepSeek 官方 / DeepSeek Chat / High\ndeepseek-official / deepseek-chat / high`），由 `buildModelCopyText`（`model-badge.tsx:191`）产出、不是旧格式；成功态 `COPIED_FEEDBACK_MS = 1500`（`model-badge.tsx:50,216-218`）用 `window.setTimeout` 真定时器，`:649-680` 以 `vi.useFakeTimers({toFake:['setTimeout','clearTimeout']})` 断言 1499ms 仍对勾、再推进 2ms 回默认（假计时咬的是真实常量）；失败 `ok=false` 与 reject 同路只改 `badgeLive`、图标不变（`:604-632`，断言 `hasCopyIcon()` 真 / `hasCheck()` 假）；在途 `inFlightRef`（`model-badge.tsx:203`）+ `:634-647` 断言 `writeClipboardCalls` 长度 1。
6. **切会话不残留 + 定时器清理** — 落地键含 sessionId（`model-badge.tsx:83-85,137`），`:709-837` 三条用例覆盖换会话不残留显示名、迟到旧结果不落地、同 provider 换会话不顶替；`:839-866` 覆盖复制成功后切会话回默认（对勾消失、`liveText === ''`）。定时器清理在 `model-badge.tsx:176-189`（切会话 effect 与卸载 effect 各清一次），实现成立（见 S1：无用例断言）。
7. **播报位对辅助技术可见** — `role="status" aria-live="polite"`（`model-badge.tsx:263`）+ `.badgeLive` 走 `clip-path: inset(50%)` / 1×1 sr-only（`badge.module.css:106-116`，显式注明不用 `display:none` / `visibility:hidden`）；`:243-268` 断言播报位在徽章容器之外且 `role`/`aria-live` 正确。
8. **两条技术债** — (a) 2.2 的临时归一已删：旧调用点 `selection.reasoningEffort.toUpperCase()`（见 `review-2.2.md:27` 的删除要求）不再出现，拼装改传 `names.effort.label`（`resolveEffort` 给出「投影值 → 目录默认 → 大写原值」）；`baseNames`（`model-badge.tsx:93-99`）的 `toUpperCase()` 是首帧占位、不承担归一职责，故判已收口。(b) `buildModelCopyText` 生产调用点 = `model-badge.tsx:191`，非空接线。
9. **不越界** — `git status` 未见 `src/client/index.ts`（入口门控与槽位注册，4.1）、`session-id-badge.tsx`（4.2）、设置卡（已收口）的任何改动；`tasks.md` 未被本票改写（3.2 仍为 `[ ]`，留待控制器的收口动作）。
10. **`contracts.ts` 回改** — 纯增量：`SessionRowLike.parentId`（:58，注释说明不读 `origin`）、`ModelBadgeProps.mode?/readCatalog?/subscribeCatalog?`（:82-86）、`ModelBadgeMode` 以 `import type` 复用 `shared/config.ts` 单一真源；`resolveModelSelection` / `modelDisplayName` / `formatModelLine` / `lookupCatalog` / `resolveEffort` / `buildModelCopyText` / `resolveBadgeNames` 一行未改 → 2.1/2.2 已批准的取值与拼装口径未变。
11. **用例净增 19 条** — 12 → 31，逐条为行为断言（按 `it` 统计：三段 2 + 回落 4 + 等级兜底 3 + 异步替换 3 + 前置门 6 + 主会话 3 + 复制 6 + 切会话 4）。

### 发现

1. **[Suggestion]** 定时器清理只有代码审阅证据：`model-badge.tsx:176-189` 确实在切会话与卸载各清一次，但 `:839-866` 只断言状态回默认，未断言 `clearTimeout` 生效。建议在该用例末尾补 `expect(vi.getTimerCount()).toBe(0)`，并为卸载路径加一条同形断言，防后续改动把清理丢掉而不变红。
2. **[Suggestion]** 「缺名退化大写原值」现在两处同口径：`contracts.ts:270`（`value.toUpperCase()`）与 `model-badge.tsx:97`（首帧占位）。二者漂移会让「落地前 / 落地后」形态不一致，建议在 `baseNames` 注释里指名 `resolveEffort`，或把规则抽成一个纯函数共用。
3. **[FYI]** 名称落地前点击复制，第一行会写标识（`names` 还在 `base`）。这与需求 1.4「显示名暂不可得时先用标识」同源，不判违反 4.3。
4. **[FYI]** 失败态无复位定时器：连续两次失败时 `badgeLive` 文本不变（`model-badge.tsx:240`），个别读屏可能不重复播报。需求未要求失败态复位，不阻塞。
5. **[FYI]** `index.ts:216` 仍只按 `switches.modelBadge !== 'never'` 挂摘、未传 `mode`/`readCatalog`，因此生产上「仅主会话」与目录显示名要等 4.1 接线；本票未越界，属预期的中间态。
6. **[FYI]** `parentId` 字段已与宿主对齐（`deepseek-harness/packages/api/session-controller/src/client/sessions/service.ts:34,660` 的 `SessionSummary.parentId`，来源是 `parentSessionId`），不是凭空造的字段名，主会话判定不会静默失效。
7. **[FYI]** RED 段 `impl-3.2.log:39` 的用例名是「高亮模式为「不显示」」，最终文件为「显示方式为「不显示」」（`:520`）——RED 之后测试名有编辑；失败原因仍是功能缺失，RED 成立。
8. **[FYI]** 旧断言「最右不放按钮」（`querySelector('button')` 为 `null`）被删除，方向相反是 4.1 的强制要求（徽章须提供复制动作），属规范驱动的合法反转，不是放宽。

### REMEDIATION

无（APPROVED）。上述 Suggestion 为可选加固，不阻塞接受的 `[x]` 标记。

### SUMMARY

组件把取值时序、五道前置门与复制交互在 `ModelBadge` 边界内做全：三段与三种回落形态、父会话 `null`、两行复制文本与 1500ms 回退、失败只播报、在途去重、sr-only 播报位，均有能咬住实现的行为用例；2.1/2.2 已批准口径未被改写，两条技术债收口。
