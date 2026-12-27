---
STATUS: DONE
TASK: 5
RC: 0
EVIDENCE: task-back/review-5.md
---

## Review Verdict

- VERDICT: APPROVED
- TASK: 5 升版到 0.5.0 并同步文档口径（跨边界集成票）— 复评（第 2 轮）
- MECHANICAL_RESULTS:
  - Tests: PASS（依落盘证据 `task-back/impl-5.log:105-106` = `Test Files 13 passed (13)` / `Tests 191 passed (191)`，`TEST_RC=0`；本轮整改只动 README，无代码改动 → 证据仍新鲜，未复跑）
  - TBD/TODO grep: CLEAN（10 个改动文件零命中，本轮未新增文件）
  - Secrets grep: CLEAN
  - Static checks: PASS（`FMT_RC=0` / `LINT_RC=0` 取自 `impl-5.log`；本轮 README 改动面为纯文本，`fmt:check` 不覆盖 `packages/*/README.md` 之外口径不适用 → README 表列宽仍与 oxfmt 一致，`git diff` 无错位）
  - Boundary: WITHIN（`git status --porcelain -uall` 仍 10 个 `M` + 两份 `task-back/*.md`，无新增/删除文件）
  - Boundary audit: CLEAN（`diff` 两份轮次快照证明整改只落在 `packages/dsh-ui-plus/README.md`，其余 9 个文件字节级未变，见 F3）
  - RED phase: N/A（版本号与文档口径票，无行为条款）
- FINDINGS:
  1. **（整改 F7 核实 · 通过）沿革回来了，且未夹带旧键字面量**：`packages/dsh-ui-plus/README.md:98` 现为「**废弃键**：v0.4.0 的两个布尔徽章开关已于 v0.5.0 下线——…。沿革：v0.1.0 只有 `enabled` 一个键；v0.4.0 增列模型徽章与 session id 徽章两个布尔开关。本包现在只读 `enabled` 与 `modelBadge`…」。v0.1.0 / v0.4.0 两段历史刻度均在位，旧键**拼写**仍不出现 → 两条零命中判据本轮实测仍成立：`grep -rn '0\.4\.0' packages/dsh-ui-plus/src packages/dsh-ui-plus/tests packages/dsh-ui-plus/package.json` → RC=1；`grep -rn 'showModelBadge\|showSessionIdBadge' packages docs` → RC=1。
  2. **（整改 F8 核实 · 通过，且不是空话）新增 bullet 与实现逐项对得上**：`README.md` 新句「按钮的 `title` 与 `aria-label` 都取徽章的展示行（三段单行，…不是两行复制文本）；状态播报位是 1×1 的 sr-only 节点（`role="status"` + `aria-live="polite"`）」——实现侧 `src/client/components/badge/model-badge.tsx:234` `line = formatModelLine(...)`（三段展示行）、`:251-252` `title={line}` / `aria-label={line}`；两行复制文本由 `buildModelCopyText` 另路产出（`:11` 注释），故「不是两行复制文本」这句是真命题而非套话；播报位 `badge.module.css:102-108` `.badgeLive{position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden}` + `model-badge.tsx` `role="status" aria-live="polite"`，与文中「1×1 sr-only、对辅助技术可见、不挤占单行布局」一致；`COPIED_FEEDBACK_MS = 1500`（`:50`）支撑表内「1500ms 后回默认」。
  3. **（整改 F9/c 核实 · 通过）未顺手改别处**：把本轮 `git diff` 落盘（230 行）与上轮快照（229 行）做 `diff`，除 README 段的两处内容行与 hunk 行号位移外，其余 9 个文件的内容行差异为零（仅 `index` 哈希与 `@@` 行号变化）。源码面、`docs/limits/ui-plus.md`、根 `README.md`、`package.json`、两份 `.module.css`、`i18n/index.ts`、两份 spec 文件均未被本轮触碰；实现逻辑零改动维持成立。
  4. **（Suggestion · 非阻塞）废弃键行仍有同义重复**：同一行既说「v0.4.0 的两个布尔徽章开关已于 v0.5.0 下线」，又说「沿革：…v0.4.0 增列模型徽章与 session id 徽章两个布尔开关」——「v0.4.0 引入两个布尔开关」这一事实说了两遍，措辞还不完全同字（「两个布尔徽章开关」/「两个布尔开关」）。按用户「就地改写、同一事实不并存」的偏好，可压成一句，或把沿革句收窄到「v0.1.0 只有 `enabled`」这唯一未被前句覆盖的部分。另「与悬停提示同文」属同义反复（`title` 本身就是悬停提示）。
  5. **（FYI · 维持原判）控制器附加必改项 (b) 的目标句在 HEAD 不存在**：`git show HEAD:...badge.module.css | grep -i 'session id'` 与 `behaviors/ui-plus.module.css` 同查均零命中；`badge.module.css:1` 的 `v0.5.0` 是本票新增的第 2 个 CSS 版本注释点（design `112-155` 只列 `behaviors/ui-plus.module.css:1`）。整改者说明 `docs/limits/*.md` 无版本点清单、不自建结构 → 不登记属可接受处置，本条降为 FYI。
- REMEDIATION: 无（APPROVED）。F4 为可直接采纳的措辞收敛，不阻塞。
- SUMMARY: 两项整改按实核到位（沿革回位且零命中判据不受损、title/aria-label 与新 bullet 与实现逐条吻合），改动面严格限于包 README 一处，维持 APPROVED。

## 证据明细

### 1. 本轮整改的实际改动（`diff` 两轮快照，机械证明）

```
$ diff /tmp/r5.diff /tmp/r5b.diff | grep -E '^[<>]' | grep -v 'README.md'
< index 0739ee0b..fce8e0c9 100644
> index 0739ee0b..27b7a920 100644
< @@ -61,20 +61,21 @@ pnpm -C packages/dsh-ui-plus build
> @@ -61,20 +61,22 @@ pnpm -C packages/dsh-ui-plus build
< @@ -82,25 +83,25 @@ ...
> @@ -82,25 +84,25 @@ ...
```

仅 `index` 哈希与 hunk 行号位移 + README 段新增一条 bullet（+1 行），其余文件内容零变化。

### 2. 两条零命中（本轮实跑）

```
$ grep -rn '0\.4\.0' packages/dsh-ui-plus/src packages/dsh-ui-plus/tests packages/dsh-ui-plus/package.json
（无输出）RC=1
$ grep -rn 'showModelBadge\|showSessionIdBadge' packages docs
（无输出）RC=1
```

沿革句新增的 `v0.4.0` / `v0.1.0` 只出现在包 README（不在上述两条判据的面内），旧键拼写全仓仍未出现。

### 3. README 新句与实现对照表

| README 断言 | 实现点位 | 判定 |
|---|---|---|
| `title` / `aria-label` 取「展示行」 | `model-badge.tsx:234` `formatModelLine` → `:251-252` | ✓ |
| 「不是两行复制文本」 | 两行文本由 `buildModelCopyText` 另路产出（`model-badge.tsx:11` 注释 + contracts） | ✓ |
| 播报位 1×1 sr-only | `badge.module.css:102-108` `.badgeLive`（`absolute` + `1px/1px` + `-1px` + `overflow:hidden`） | ✓ |
| `role="status"` + `aria-live="polite"` | `model-badge.tsx` 播报节点 | ✓ |
| 1500ms 回默认 | `model-badge.tsx:50` `COPIED_FEEDBACK_MS = 1500` | ✓ |

### 4. 未变项（沿用首评结论，本轮无代码改动故不复核）

版本 lockstep 六处 0.5.0、limits 配置面「一个三值显示方式 + 总开关」、模型目录登记为非公开依赖契约、重排经 `-w` 词级比对零内容丢失、locale 键值改名双侧守护、191 例不增不减。
