---
VERDICT: APPROVED
TASK: 6.3
ROUND: 2
---

## 核查摘要

本轮为第 1 轮 REJECTED 后的复评，被评对象 = 控制器按 REMEDIATION 落实的文档整改；代码面应零改动。

| 检查 | 命令 | 结果 |
|---|---|---|
| 工作区 | `git status --porcelain` | 空（全部已入 `88aa76e9`） |
| 改动面 | `git diff --name-only 2bfe18b0 88aa76e9` | `tasks.md`(+2) + 3 份菜单 spec + `icon-paths.ts` + `task-back/impl-6.3.md`、`review-6.3.md`——与「仅 tasks.md + 第 1 轮 4 文件（+ 回执）」一致，无越界 |
| 包级测试 | `pnpm -C packages/dsh-open-in-editor test --maxWorkers=1` | RC=0，`Test Files 31 passed (31)` / `Tests 634 passed (634)` |
| 类型 | `pnpm -C packages/dsh-open-in-editor typecheck` | RC=0（`tsc --noEmit` 无输出） |
| 格式 | `pnpm fmt:check` | RC=0（569 文件全符合） |

**1. 遗留条目是否真落进 `## Implementation Notes`**：是。该节起于 `tasks.md:170`（全文 201 行，全文件唯一 `## Implementation Notes`），`:199` 为「6.3 契约」、`:200` 为「6.3 遗留（8.1 登记）」，均在节内、非 impl 回执。

**2. 条目是否准确描述 6.2 / 6.3 实际现状**（自己读代码，未采信文字）：
- `editors-api.ts:62-79`：`editorsCache` 仅在 `result !== null && result.length > 0` 时写入；失败回 `[]` 且不写缓存；`editorsInFlight` 单飞。→ 条目「非空才写」成立。
- `tests/client/components/menu/editors-api.spec.ts:136/143/150`：全败→下次重发、成功但空表→下次重发、非空→第二次不再发请求。→ 条目「由 6.2 的 api 层单测守住」成立。
- `open-in-app-menu.tsx:339-351`：`useEffect(..., [])`，注释明写「挂载探测一次（path 变化不重探）」。→ 同一挂载内无二次探测入口，成立。
- `workspace-menu/mount.ts:240-248`：`install()` 内 `listInstalledEditors().then(...)` 写 `builtinEditors` 快照。→ 「装配期取一次」成立。
- 第三面（服务面）复用会话头组件，故「两处调用点」的计数正确。
→ 条目所述事实与代码逐条一致，无夸大、无淡化。

**3. 是否违反其它登记约定**：否。命名与既有 `2.1 / 2.2 / 3.1 / 3.2 / 5.1 遗留（8.1 登记）` 同形；恰好满足 `tasks.md:196`「一并处理**或**显式登记 8.1」的后者；未另开第二条登记渠道（未动 limits、未新造文件）。`8.1` 票面（`tasks.md:149-155`）本身要求「列出未满足项」，本条可直接被其消费。

**4. REMEDIATION 是否完整落实**：是。要求的唯一动作（`## Implementation Notes` 追加 6.3 遗留（8.1 登记）一条）已就地落盘，语义覆盖：4.2 不可端到端观察 → 两处调用点各探一次 → api 层语义另有守护 → 交 8.1 复核或在 limits 登记。控制器额外附的「6.3 契约」条（`:199`）事实层已逐项复核为真（见下 FINDINGS 1），不构成越权或漂移。

**抽验第 1 轮关键项（仍在）**：三处同形仍用同一输入 `[vscode,qoder,cursor,zed,ghostty]` + 记忆 `zed` → `['vscode','zed','ghostty']` / 默认 `zed`（`open-in-app-menu.spec.tsx`「与另两处菜单同形」内新增两条显式字面断言、`service-face.spec.tsx:602-607` 的 `EXPECTED`、`workspace-menu.spec.tsx`「与另两处菜单同形」的 `shared.visible` / `shared.current`）；`ROWS_CURSOR_QODER_PENDING_6_3` 0 命中；`tests/client/components/menu/**` 的 `skip` / `only` / `todo` 0 命中；旧口径仅存退役断言 5 处（`editor-catalog.ts:19` 声明退役、`editor-catalog.spec.ts:10/136/248/251` 断言 `replacedByQoder` 不在名册项），属正确反向守卫，非残留实现。改动文件内 `TBD/TODO/FIXME/HACK/XXX` 与密钥模式均 0 命中。

## FINDINGS

1. **FYI — 额外的「6.3 契约」条事实为真。** `tasks.md:199` 的六项断言逐项复核：634/634 与 RC=0（本轮实测一致）、三处同字面（见上）、`icon-paths.ts` 的 `terminal` 条目已删（该文件 diff 仅删 4 行，`ICON_TABLE` 由 `EDITOR_ORDER` 重建故不可达）、占位常量已删（0 命中）。与各票既有「契约」条同形，非新增口径。

2. **Suggestion（非阻塞）— 一处需求引用多带了限定语。** `workspace-menu.spec.tsx:525` 与 `impl-6.3.md:89` 把卸载口径写成「需求 1.4 第三句」，而 `requirements.md:25` 的 1.4 是单句（卸载某编辑器并刷新后不再出现该行），「第三句」为多余限定；建议改为「需求 1.4」。断言本身正确、被测行为正是 1.4，不影响本票判定，可在 8.1 波次顺手改。

3. **FYI — `tasks.md:196` 与 `:200` 不是「同一事实新旧并存」。** `:196` 是 6.2 时点留下的处置义务（「或显式登记 8.1」），`:200` 是该义务的履行结果；该节按票追加的日志语义下两者是「义务 → 结论」两段记录，不构成需就地合并的重述。

4. **FYI — 簿记收口仍属控制器动作。** `tasks.md:125` 的 6.3 仍为 `[ ]`，本复评只判内容；勾选与本轮 `review-6.3.md` 的提交由控制器收口。

## 结论

第 1 轮唯一 Important（6.2 遗留未登记）已闭环且记述准确；整改只动文档，三项门禁独立复跑全绿，第 1 轮已通过的关键判据未回退。无 Important 级遗留，本票通过。

SUMMARY: 6.3 第 2 轮 APPROVED——文档整改完整落地、事实准确、门禁 634/634 + typecheck + fmt 全绿，仅余一条非阻塞的需求引用措辞建议。
