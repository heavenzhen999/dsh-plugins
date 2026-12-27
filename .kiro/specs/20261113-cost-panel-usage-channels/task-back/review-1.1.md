---
STATUS: APPROVED
TASK: 1.1
RC: typecheck=2（12 条 error TS，1.1 归属文件 0 条、view.ts 0 条）；vitest=1（1.1 边界 10/10 绿；全包 40 failed / 709 passed）
EVIDENCE: task-back/review-1.1.md
---

## Review Verdict
- VERDICT: APPROVED
- TASK: 1.1
- MECHANICAL_RESULTS:
  - Tests: PASS（任务边界）/ FAIL（全包 40 例，既定连带）— `cd packages/dsh-cost-panel && npx vitest run --maxWorkers=1` → RC=1，`Tests 40 failed | 709 passed (749)`、`Test Files 10 failed | 17 passed (27)`；`✓ tests/shared/types.spec.ts (10 tests)`、`✓ tests/client/components/panels/panels.spec.tsx (77)`、`✓ tests/client/components/panels/anchor.spec.ts (7)`。抽样全部为「三键 vs 五键」/「缺 command-code 配置条目」同类断言（`/tmp/rv-test-1.1.log` 行 344/410/453/531/622/762），与控制器既定连带口径一致，无新失败类别
  - Typecheck: RC=2，12 条 `error TS`，分布 `registry.ts`1（4.1）、`behaviors/config.ts`1 / `shared/config.ts`1 / `index.ts`1 / `cost-panel-settings-card.tsx`1 / `tests/{apply,cache,credential-chain,scheduler,routes/index}`5（1.2）、`pricing-table.ts`1（4.4）、`harness-providers.ts`1（见 FINDINGS-1）；错误码 10×TS2739 + 2×TS2322，根因均为「三键对象缺两键」；`grep -c 'panels/view.ts'` = **0**，`src/shared/types.ts` = 0
  - TBD/TODO grep: CLEAN（types.ts / view.ts / types.spec.ts 命中 0）
  - Secrets grep: CLEAN（0；改动面无密钥或凭据字面量）
  - Static checks: PASS — 无 type-only import 当值用、无未解析全局、无新依赖；`PROVIDER_COLORS` 未对包外导出（`grep 'panels/view' src/index.ts src/client/index.ts package.json` 均无），放宽键类型不构成公开 API 破坏
  - Boundary: WITHIN — `src/shared/types.ts`（design.md:119-120）、`tests/shared/types.spec.ts`（源码镜像测试）、`src/client/components/panels/view.ts`（控制器裁决追加）、`docs/todo/20261114-cost-panel-rail-colors.md`（裁决登记）；未触 `tasks.md`（`git status --porcelain -- tasks.md` 空），未触 1.2/4.1/4.2/4.4 归属文件
  - Boundary audit: CLEAN — 零新增色值字面量（diff 仅注释 + 类型放宽）；无新增隐藏耦合或共享所有权；view.ts 上方注释写明色值唯一来源（`docs/standards/2-client-Figma设计稿.md`）与回填条件
  - RED phase: VERIFIED — `/tmp/red-1.1.log`（8.3 KB，含 7 failed：成员清单 deeply equal 与 `PROVIDER_KINDS` 未定义）+ 上轮 typecheck 13 条 `TS2741`（本轮 12）；两处 RED 均与本任务验收判据同源
- FINDINGS:
  1. **Important（越出 1.1 边界、批次收口前须由控制器处置，不阻断本任务接受）** `src/behaviors/harness-providers.ts:125` 的 `PANEL_DISCOVERY_ROUTES: Readonly<Record<PanelProviderId, …>>` 在五键扩容后报 TS2739，但 `design.md` 的 File Structure Plan（113-163）、New Files / Modified Files、以及 `tasks.md` 全部任务正文与 `_Boundary` **均未提及该文件**（`grep -c 'harness-providers' tasks.md`=0）。控制器将其记入 4.2 名下，但 4.2 正文只写「解析顺序保持「显式配置 → 路由发现」不变」+「组合根装配一行」，未指示为两家新通道补发现路由（留空数组 / 放宽为 `Partial` / 不参与发现，三种口径结论不同）。执行者按现文只会卡在编译错误上自行发明口径，并按现计划批次无法收敛到 typecheck RC=0。
  2. **Important（同类，测试侧，不阻断本任务接受）** `packages/dsh-cost-panel/tests/behaviors/scaffold.spec.ts` 的 `S4 types exports complete > PANEL_PROVIDERS is exported` 断言长度为 3，被 1.1 的扩容打红（实测 `expected … to have a length of 3 but got 5`，`/tmp/rv-test-1.1.log:762`，该文件 3 例失败）；design 与 tasks.md 同样无任何任务承载它（`grep -c 'scaffold' tasks.md` = 0），全量套件因此无法按计划收敛到 0。FINDINGS-1/2 都修不了 1.1 边界内该修的位置，故不驳回本任务。
  3. **Suggestion** 裁决 2 的放宽本身不引入行为退化：`PROVIDER_COLORS` 三家键俱在，使用点 `balance-footer-card.tsx:323` 取值不变；两家新通道取 `undefined` → 不写底色，与只有三家时一致（`tests/client/panels` 84 例绿）。代价是 `Partial` 允许任意子集，既有三家品牌色失去编译期保障，且包内无任何测试钉 `PROVIDER_COLORS` 键集。建议补一例仅钉键名、不写色值：`expect(Object.keys(PROVIDER_COLORS).sort()).toEqual(['deepseek','opencode-go','openrouter'])`（放 `tests/shared` 或 `tests/client/panels`）。
  4. **Suggestion** `docs/todo/20261114-cost-panel-rail-colors.md` 五字段齐全（位置/标准值/现状/影响/建议 成列，符合 AGENTS.md 判据），但「影响」一栏偏轻：`.avatar` 只设 `color: #fff` 且无 `background-color`（`balance-footer-card.module.css:85-96`，注释明示「底色由组件按 provider 行内写」），缺色时是**白字透明底**，首字母实际不可见，建议把「无底色（透明）…视觉不一致」改写为「首字母不可见（白字无底）」。
  5. **FYI** `tests/shared/types.spec.ts` 中「三类均可表达（含「不支持」）」一例只断言本地常量 `LEGAL_KINDS` 含 `'unsupported'`（自证，不触达实现），属弱断言；其余九例（成员位置、显示名齐整、类别齐整、三类合法性）钉得住实现。
  6. **FYI** `design.md:120` 把「`WindowDimension` 注释」列为 `types.ts` 的改动项，但 `tasks.md` 无任务正文承载它（1.1 只列三件）。请控制器确认并入 4.2/4.3 还是显式放弃。
  7. **FYI** `design.md` 目录树的 `tests/` 段（133-143）未列 `tests/shared/types.spec.ts`（`grep -c 'tests/shared' design.md`=0）；实现新增该目录符合「测试镜像源码」既有约定，建议收口时回填 design，避免后续评审误判越界。
- REMEDIATION: 不适用（未驳回）。FINDINGS-1/2 为**批次级**动作，须由控制器在收口前处置：为 `src/behaviors/harness-providers.ts`（`PANEL_DISCOVERY_ROUTES` 两家新通道的口径）与 `tests/behaviors/scaffold.spec.ts`（长度断言改五键）指派归属任务或补任务正文；两者都不应由 1.1 承担——1.1 改之即越界。FINDINGS-3/4 可在批次收口或回填时同批处理。
- SUMMARY: 三条任务要点逐项落地且与 design.md:442-452 的代码块逐字一致，顺序/显示名/类别常量与 RED→GREEN 证据齐备，边界内零越界、零新增色值，view.ts 放宽不引入行为退化；仅遗留两个 spec 层面的无主连带文件需控制器补位。
