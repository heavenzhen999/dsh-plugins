STATUS: READY_FOR_REVIEW
TASK: 6 open-design 页显示重设计（参数段收敛 / 动作收窄 / 删 CommitChannel）
RC: 0
EVIDENCE: /tmp/t6-red1.log（RED RC=1，46 条断言级失败）/ /tmp/t6-verbose.log（包全量 25 files 333 tests RC=0，逐用例）/ /tmp/t6-tc-final2.log（typecheck RC=0）/ /tmp/t6-lint.log（oxlint RC=0）/ /tmp/t6-fmt3.log（fmt:check 本包 RC=0）/ /tmp/t6-repo.log（check-repo RC=1，6 条 R-2-CM-SHARE-4，承接 8.2）

## 变更摘要

- 参数段收敛为「JSON 字段行 → 同步 ActionRow → 一行端点摘要（`[data-endpoint-summary]`）→ 就地提示 → 启用布尔行」；删 `parse-preview.tsx`（七行键值表）与其 spec。
- 端点摘要取值由草稿就地解析、草稿为空回落已保存原文（与 `POST /test` 服务端回落同源），点同步回填草稿后随之更新。
- 动作只剩「同步」「测试」两条，均从 shared barrel import `ActionRow`；按钮文案固定动作词，删「测试中… / 重新测试」状态词逻辑。
- 删「清除配置」按钮与其 `commit` props、`CommitChannel` 类型，连带删 `src/client/index.ts` 的 `PATCH_FIELDS` / `createCommitChannel` / scope 取数 与 `register.ts` 的 deps；写回只剩宿主保存键。
- 样式同删 `.kv` / `.kvRow` / `.kvKey` / `.kvVal` 与 `.kvRow + .kvRow` 的 `border-top`（`.spinner` 的 `border-top-color` 按票面保留），新增 `.endpoint`；`actionRow` / `note` 随共享动作行退场。
- 字典 zh+en 同步：删 `buttonClear` / `buttonRetest` / `testRunning` / 九项 `preview*`；`buttonAutofill`→`buttonSync`、`buttonTestConnect`→`buttonTest`、`hintAutofill`→`hintSync`；新增 `syncTitle` / `verifyTitle` / `testHint` / `endpointSummary` / `endpointAbsent`；四支失败文案改「同步失败」。
- 测试面：`draft-harness` 去 commit、`register.spec` 十处调用改无参、`probe-result.spec` 按钮文案断言改「不变」且摘要按段位取、`locales.spec` 分组重排 + 删键两组、`copy-audit` 分母 59→52、`probe-result-css` 增四类已删类名，新增 `card-source-face.spec.ts` 承接源码零命中面。

## 证据明细

| 可观察完成 | 取证 |
| --- | --- |
| 无键值表 | `settings-card.spec`: `<dl> / <dt> / <dd> 零个，端点摘要恰一处` ✓；`parameters-section.spec`: `可解析草稿给出一行端点摘要` ✓ |
| 动作按钮恰 2 个 | `settings-card.spec`: `DOM 内 [data-action-row] 恰 2 个…各一行一按钮` ✓（标签逐字 `[同步, 测试]`，每行恰一枚 button） |
| 状态只一处 | `settings-card.spec`: `连接状态只在正文末段一处：徽章恰一枚且在状态段，参数段与验证段都没有` ✓ |
| 点同步后摘要更新 | `parameters-section.spec`: `点同步后端点摘要随草稿更新` ✓（先空值词 → `POST /detect` 回填后出现读到的端点） |
| `buttonClear` 键已删 | `locales.spec`: `KEY / zh / en 三处零命中` ✓；`rg -c buttonClear packages/dsh-open-design-mcp/src` → 0 |
| `.kvRow` 零命中 | `card-source-face.spec`: `src/** 内键值表类名 kvRow 与已删的解析预览组件 parse-preview 零命中` ✓；`rg -c kvRow …/src` → 0 |
| DOM 内 `[data-action-row]` 恰 2 | 同「动作按钮」行；另有 `两行都是共享 ActionRow 产出的形态` + `卡从 shared barrel import ActionRow，卡内不自绘 data-action-row 锚点` ✓（`rg -c data-action-row …/src/client` → 0） |
| 布尔行渲染为堆叠 | `parameters-section.spec`: `承接共享字段行：布尔行是堆叠形态（标签在自有头行、开关不在头行内）` ✓（另判复位键在头行） |
| 单包 test | `pnpm -C packages/dsh-open-design-mcp test` → RC=0，`Test Files 25 passed (25)` / `Tests 333 passed (333)` |
| typecheck | `pnpm -C packages/dsh-open-design-mcp typecheck` → RC=0（`$ tsc --noEmit` 无输出） |
| 删类型无悬空引用 | `card-source-face.spec`: `CommitChannel / createCommitChannel / PATCH_FIELDS / buttonClear 零命中` ✓；`rg -c CommitChannel …/src` → 0 |
| 格式 / lint | `oxfmt --check packages/dsh-open-design-mcp` RC=0；`oxlint --deny-warnings` RC=0 |
| 仓内自查 | `node scripts/check-repo.mjs` RC=1，6 条全为 `R-2-CM-SHARE-4`（见 CONCERNS），本票代码面 0 命中 |
| 变更面 | `git status --porcelain` 16 项，全部落在 `packages/dsh-open-design-mcp/{src,tests}`（未触 tasks.md / 他包 / 文档） |

## CONCERNS

- `check:repo` 的 6 条 `R-2-CM-SHARE-4` 全在 `packages/dsh-plugin-shared/README.md` 的使用方清单。其中「`ActionRow` 未登记」因本票使 open-design 成为实际消费包而扩展（figma 那一半自 5.2 起既有），另四条（`SettingsFieldRow` / `booleanOnlyFieldRowLabels` / `PLUGINS_ROW_CONFIG_SLOT` / `registerBundleConfigPage` / `registerRowConfigPage`）为 5.2–5.3 既有。design.md:146 已把该文件登记给票 **8.2**，本票未越界改文档。
- `packages/dsh-open-design-mcp/README.md` 与 `docs/limits/open-design-mcp.md` 仍写「清除配置」「七行键值表」口径，属票 **8.2** 文档面（design.md:153）。
- `card-model.ts` / `card-api.ts` / `src/routes/**` / `src/index.ts` 的注释仍用「自动填充」一词：前者票面明令只读不改，后者是进程侧面命名（能力仍叫 detect），渲染面已无该词。
