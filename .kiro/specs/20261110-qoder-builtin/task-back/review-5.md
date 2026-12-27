---
VERDICT: APPROVED
TASK: 5
RC: 0
EVIDENCE: task-back/review-5.md
---

# review-5 · 任务 5「版本收口与门禁：lockstep 到 v0.10.0」

## 变更摘要

独立复核（未采信实现者报告）：`git status --porcelain` + `git diff` 显示改动恰为 6 文件 / 8 行纯版本字面量，
与 `tasks.md:88` 点名点位逐条对应，无功能代码改动、无新增、`tasks.md` 未被改动。
`package.json` = `src/version.ts` = 包 README blockquote = `docs/limits` blockquote = `0.10.0`；
包内测试 28 文件 / 478 用例全绿（RC=0），typecheck RC=0。APPROVED，2 条 FYI 不阻塞。

## 证据明细

### 事实来源（自行采集，非实现者转述）

- `git status --porcelain`：6 个 M + 1 个未跟踪 `task-back/impl-5.md`；`tasks.md` 零改动（`git status --porcelain -- .kiro/specs/20261110-qoder-builtin/tasks.md` 空输出）。
- `git diff --stat`：`6 files changed, 8 insertions(+), 8 deletions(-)`。
- `git diff --name-only`：`docs/limits/open-in-editor.md`、`packages/dsh-open-in-editor/{README.md,package.json,src/version.ts,tests/version.spec.ts,tests/client/components/settings/settings-card.spec.tsx}`。
- 验证证据（本轮实测，非复用）：
  - `pnpm -C packages/dsh-open-in-editor test` → `RC=0`，`Test Files 28 passed (28)` / `Tests 478 passed (478)`（日志 `/tmp/review-5-test.log`）。
  - `pnpm -C packages/dsh-open-in-editor typecheck` → `RC=0`，无诊断（日志 `/tmp/review-5-tsc.log`）。
- 残留检索：`grep -rn '0\.9\.1'` 在 `packages/dsh-open-in-editor/{src,tests,README.md,package.json}`、`docs/limits/open-in-editor.md`、根 `README.md` 为**零命中**；全仓剩余命中**全部**落在 `历史计划归档`（历史计划文档，预期）。

### 重点核查逐条结论

**1. 完整性 — 通过。** 当前版本语义处全部为 `0.10.0`，逐处实测：

| 点位 | 实测值 |
|---|---|
| `packages/dsh-open-in-editor/package.json:3` | `"version": "0.10.0"` |
| `packages/dsh-open-in-editor/src/version.ts:13` | `definePluginVersion(PLUGIN_NAME, '0.10.0')` |
| `packages/dsh-open-in-editor/tests/version.spec.ts:27` | `toBe('0.10.0')` |
| `tests/client/components/settings/settings-card.spec.tsx:477,479` | `v0.10.0`（两处） |
| `packages/dsh-open-in-editor/README.md:3` | `> 当前版本：**v0.10.0**` |
| `packages/dsh-open-in-editor/README.md:136` | `# dsh-open-in-editor v0.10.0 配置片段` |
| `docs/limits/open-in-editor.md:3` | `> 对应当前版本：**v0.10.0**` |
| 根 `README.md` | 不列本包版本（`:9` 包清单表无版本列） |

另核查了易漏载体且确认「无版本语义」：`packages/dsh-open-in-editor/cordis.patch.yml` 无版本字面量；
`pnpm-lock.yaml` 的 workspace importer 块不记包版本（先例：历史升版提交 `e5abf0e` 只改各包 `package.json`，未动 lockfile）；
`packages/dsh-plugin-shared/README.md` 提本包但不带版本；跨包对本包版本的断言仅 `settings-card.spec.tsx:479` 一处。**无遗漏点位。**

**2. 未误改沿革 — 通过（且与本仓既有裁决一致）。** 逐读上下文确认三处均为沿革而非当前版本：
`README.md:49`「19 个文件 / 265 用例全绿（v0.9.0 实测，2026-09-19）」= 历史实测记录位；
`README.md:151`「`showWorkspaceMenu` 曾在此列，v0.9.0 起已恢复为现行键」=「起」字沿革叙述；
`docs/limits/open-in-editor.md:24`「注入行样式需自备（v0.9.2 起两级策略）」= 能力起点标注。
本仓对这两条早有书面裁决：`历史计划文档` 明确「正文 `README.md:49/:151` 的 `v0.9.0` 为 A11 实测记录位 + 沿革叙述，按裁决保留」，
`历史计划文档` 明确「`vX.Y.Z 起` 类沿革注释……→ 沿革未被误改」。
故 `README:49/:151` 与 `limits:24` 保持原样是**正确**的；`历史计划归档` 属历史计划文档，不改亦正确。**无「应改却漏改」。**

**3. 一致性与断言 — 通过。** `package.json.version` 与 `src/version.ts:13` 同为 `0.10.0`，并由 `tests/version.spec.ts:17-20` 双保险咬住（`assertVersionMatchesPackageJson` + 显式 `toBe(pkg.version)`）。
渲染侧实现取常量而非复制字面量：`src/client/components/settings/open-in-editor-settings-card.tsx:625` `metaVersion={PLUGIN_VERSION.version}`，
故 `settings-card.spec.tsx:477/479` 的 `v0.10.0` 断言是**跟着实现走的真实渲染值**。
断言未被放宽：diff 内三处均为等值字面量替换，`toBe`/`getByText`/`toContain` 的严格度前后一致，无删除用例、无 `toMatch`/正则放宽、无 `skip`/`todo`；测试总数 478 与实现者 RED 阶段（476 passed / 2 failed）同口径，说明无 «把断言改到通过» 的反向修改。

**4. 语义合理 — 通过。** 0.9.1 → 0.10.0 为 minor。本仓既有口径：`package.json` 版本史为 `0.6.2→0.7.0`（新增 `/open-list` 命令）、`0.7.0→0.8.0`（自建打开菜单，feature）、`0.8.0→0.9.0`（工作区行菜单恢复，feature）、`0.9.0→0.9.1`（`e5abf0e` 八包 lockstep，仅分隔线语义/文案归一 = patch）。
本 feature 新增内置编辑器表与两条路由（`design.md:29-30`）、client 合并规则与 `copy-path` 行（`:31-32`）皆属 feature 级，minor 提升与既有口径相符，未提前占用也未跳号。

**5. 边界 — 通过。** 改动面 = 任务卡 `tasks.md:88` 点名点位全集，无一处外溢；无功能代码改动（`src/` 下仅 `version.ts` 常量一行）；无新增功能；`tasks.md` 未被实现者改动。

### 机械检查（kiro-review §1–§6）

- 回归安全：PASS — `test` RC=0（478/478），`typecheck` RC=0。
- 残留占位：CLEAN — 新增行 `TBD|TODO|FIXME|HACK|XXX` 命中 0。
- 硬编码密钥：CLEAN — 新增行 `secret|token|api_key|password|Bearer` 命中 0。
- 边界遵守：WITHIN — 6 文件，全部命中任务卡点位。
- 边界审计：CLEAN — 未引入新依赖、无跨边界协作、未把下游行为推入上游。
- RED 阶段：VERIFIED — `impl-5.md:35-37` 给出先改断言后改实现的失败输出（`expected '0.9.1' to be '0.10.0'`，`Tests 2 failed | 476 passed`），与 diff 「断言与实现同批升版」的形态自洽。
- 静态抽查：PASS — 仅字符串字面量与 Markdown，无 type-only import 当值用、无运行期敏感新增。

### 判断检查（kiro-review §7–§12）

- 真实性：真实常量与真实断言，无桩无空壳。
- 验收标准覆盖：`tasks.md:89` 两个可观察项（两 spec 断言绿；`package.json` 与 `src/version.ts` 一致）均在本轮实测中达成。
- requirements 一致性：`_Requirements: 2.1, 2.4_` 见 FYI-2。
- design 一致性：无结构/接口改动，不涉及 `design.md:27-51` 的任何承诺项。
- 测试质量：`version.spec.ts:27` 为硬字面量回归（误升/误降即红），`settings-card.spec.tsx:477/479` 断言真实渲染串；破坏实现（改回 `0.9.1`）必然使该 3 处转红。
- 错误处理：N/A（纯版本字面量与文档）。

### FINDINGS

1. **FYI** — `docs/limits/open-in-editor.md:24`「v0.9.2 起两级策略」指向一个**从未发布**的版本：`package.json` 版本史为 `0.9.0→0.9.1→（本次）0.10.0`，`git log -S'0.9.2'` 仅命中 `d39b1cd`（在 `e5abf0e` 升到 0.9.1 之后提交的 menu-cell 借用桥修复），即该能力实际首发于 0.10.0。属**先于本任务存在**的文档失真，且按本仓 `vX.Y.Z 起` 沿革不改的既有裁决（`W3-merge.md:29`）本就在任务 5 边界之外，故不构成缺陷；建议另开文档勘误任务把它改为 `v0.10.0 起`。
2. **FYI** — `tasks.md:91` 的 `_Requirements: 2.1, 2.4_` 与版本 lockstep 无可追溯关系（需求 2 是「两个菜单的呈现」，见 `requirements.md:26-35`），且 `design.md:27-33`「This Spec Owns」未列任何版本条目，`_Boundary: VersionLockstep_` 缺 design 背书。属规划期追溯性缺口（非实现缺陷），建议在特性级 validation 收口时补正 spec 映射。

### 结论

实现与任务卡、边界、可观察标准三者对齐，机械门禁全绿，沿革处理正确，无阻塞项。**APPROVED**。
