---
STATUS: APPROVED
TASK: 6
VERDICT: APPROVED
EVIDENCE: task-back/impl-6.md ｜ /tmp/t6-verbose.log（25 files 333 tests RC=0，16:01:44 晚于全部源码 mtime）｜ /tmp/t6-tc-final2.log ｜ /tmp/t6-lint.log ｜ /tmp/t6-fmt3.log ｜ /tmp/t6-red1.log（46 断言级失败）｜ /tmp/t6-repo.log（6×R-2-CM-SHARE-4，均指 shared README）
---

## 变更摘要

- 删除型集成票按票面删净：`CommitChannel` / `createCommitChannel` / `PATCH_FIELDS` / `ConfigPageDeps` / `ConfigFormsLike` / `ConfigValues` 与 `registerConfigPage` 的 deps 参数、卡内 `commit` props、「清除配置」按钮及其 TODO 链全部消失；`packages/dsh-open-design-mcp/src` 内四个符号零命中，无 `as any`、无空接口、无 `@ts-ignore` 之类的假删除。
- 参数段真收敛：`parse-preview.tsx` 与其 7 行键值表、`<dl>/<dt>/<dd>`、`.kv` / `.kvRow` / `.kvKey` / `.kvVal`、`.kvRow + .kvRow` 的 `border-top` 一并删除；改为单个 `<p data-endpoint-summary>`「端点 <侧车路径>」，取值由草稿就地解析（草稿空回落已保存原文，与 `POST /test` 同源）。
- 动作恰两条且复用共享行：同步 / 测试都从 `@heavenzhen999/dsh-plugin-shared/client` barrel 取 `ActionRow`，卡内零 `data-action-row` 字面量；DOM 内 `[data-action-row]` 恰 2、各 1 按钮，文案 `[同步, 测试]`，按钮不承载状态词。
- 状态只一处：删掉 clear 后状态只剩状态段一行（`Tag` + `StateDot` + 摘要）；卡头只有标题，参数 / 验证段断言零 `[data-tone]`、零 `[data-status-row]`。
- `card-model.ts` / `fields.ts` 零改动（`git diff --stat` 空），`ENABLED_FIELD` 仍 `kind: 'boolean'`，新版式下断言为堆叠形态（开关盒是行根直接子节点、不在头行内，复位键在头行）。
- `.spinner` 的 `border-top-color` 保留；源码面用例断言卡样式表内 `border-top*` 声明**只剩这一条**，故 `border-top` 与 `.spinner` 的结论同时被机械锁定。
- i18n zh / en 对称：删 11 键（`buttonClear` / `buttonAutofill` / `buttonTestConnect` / `buttonRetest` / `testRunning` / 9 项 `preview*` 中的对应侧）、改 4 支失败文案（自动填充→同步）、新增 5 键，两侧逐键对应；`satisfies Record<OpenDesignMcpKey, string>` + `locales.spec` 的「声明键 = KEY 全集」等式兜住漏键。
- 证据新鲜：包内 `src` / `tests` 全部 mtime 早于 `t6-verbose.log` 的 16:01:44 起点，按 kiro-heaven-custom「新鲜」判据无需重跑；本次仅读落盘证据，未重跑全量。

## 证据明细

| 核点 | 判据 | 结论 |
| --- | --- | --- |
| 1 删干净 | `rg` 全仓：`src/**` 内 `CommitChannel`/`createCommitChannel`/`PATCH_FIELDS`/`buttonClear`/`kvRow`/`kvKey`/`kvVal`/`parse-preview` 零命中；仓内其余命中只在 `.kiro/specs/**` 历史文档与用例的「零命中」负例字面量；`git diff` 无 `as any` / 空接口 / 占位标记 | PASS |
| 2 参数段收敛 | `rg '<dl\|<dt\|<dd' packages/dsh-open-design-mcp/src` → 0；`card-model` 转出 `parsePastedConfig` 就地解析，摘要为单个 `<p>`（`settings-card.spec:228`、`parameters-section.spec:267`） | PASS |
| 3 动作两行 | `settings-card.spec:201` 断言 `[data-action-row]` 恰 2、按钮 `[buttonSync, buttonTest]`、每行 1 按钮、段位正确；`card-source-face.spec` 断言从 shared barrel import 且卡内零 `data-action-row` | PASS |
| 4 状态一处 | `settings-card.spec:239`：`[data-tone]` 恰 1 且在状态段、`[data-status-row]` 恰 1、参数 / 验证段为 0；两条 ActionRow 的 description 是静态说明（`hintSync` / `testHint`），不是状态读数 | PASS |
| 5 同步后摘要更新 | `parameters-section.spec:223`：点前摘要含 `endpointAbsent`，点后含 `DETECTED_ENDPOINT` 且不再含空值词——断言落在摘要内容，不是按钮 disabled；另有空草稿回落（:298）、不可解析与缺端点（:284/:291）三支 | PASS |
| 6 只读消费 | `git diff --stat card-model.ts fields.ts` 为空；`fields.ts:39-45` `ENABLED_FIELD.kind === 'boolean'`；`parameters-section.spec:317` 断言堆叠形态 | PASS |
| 7 边框结论 | CSS `:191-192` `.spinner { border: 2px solid border-l2; border-top-color: label-primary }` 保留；`card-source-face.spec` 断言全文 `border-top*` 只剩该条 | PASS |
| 8 zh/en 同步 | `src/client/i18n/index.ts` diff：两侧逐键同删 / 同改 / 同增，键集由 `satisfies Record<OpenDesignMcpKey, string>` 强制补齐；`locales.spec:164-190` 有删键三处零命中 + `declaredKeys === KEY` 等式 | PASS |
| 机械门 | test 25 files 333 tests RC=0；typecheck RC=0；oxlint RC=0；oxfmt 61 files RC=0；变更面 16 项全在 `packages/dsh-open-design-mcp/{src,tests}`；无密钥、无 TBD/FIXME/TODO/HACK | PASS |
| RED | `/tmp/t6-red1.log`：24 files 中 7 files / 46 tests 失败（含 `settings-card` 13 条），时间早于绿灯，属断言级 | VERIFIED |
| 边界 | 未触 `tasks.md` / 他包 / 文档 / shared；`check-repo` 的 6 条 `R-2-CM-SHARE-4` 全指 `packages/dsh-plugin-shared/README.md`（design.md:146 已登记给票 8.2） | WITHIN |

### 非阻断发现

1. **FYI · `check:repo` 仍 RC=1**：6 条全为 `R-2-CM-SHARE-4`，落在 shared README 的使用方清单；其中 `ActionRow` 未登记一条因本票使 open-design 成为实际消费包而新增。本票边界不含该文件，票 8.2 承接；须在 9.1 的 `check:all` 之前落地，否则全量门无法 GO。
2. **Suggestion · `ENDPOINT_ENV_KEY` 字面量双写**：卡内 `'OD_SIDECAR_CLIENT_ENDPOINT'` 与 `behaviors/probe.ts:41` 各一份。client 半区不得 import behaviors（进程侧面），沿用旧 `parse-preview.tsx` 的既有形态；已在模块注释写明来源，本轮不要求改。
3. **FYI · 回执证据仅存 `/tmp`**：`impl-6.md` 的 `EVIDENCE` 给的是 `/tmp/t6-*.log`，`.md` 首段也未带 YAML 三横线；本票内容已足够判定，但这些日志不随仓迁移，后续审计需重跑命令才能复现。
4. **Suggestion · `inject` 仍列 `configForms`**：入口自身已不取 scope，但 `registerBundleConfigPage` 在注册期读 `ctx.configForms`（`shared/behaviors/plugins-config-slot.ts:54` 为可选项），保留是正确的最小注入面，勿在后续票里顺手删。
