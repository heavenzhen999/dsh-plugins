---
STATUS: APPROVED
TASK: 1.2
RC: 0
EVIDENCE: task-back/review-1.2.md
---

## Review Verdict
- VERDICT: APPROVED
- TASK: 1.2
- MECHANICAL_RESULTS:
  - Tests: PASS (N/A — 本任务零代码改动，未重跑；沿用 `task-back/baseline.md` 的 `test=0 / typecheck=0`，代码未变故证据仍新鲜)
  - TBD/TODO grep: CLEAN (0 matches，两份新文件均无 `TBD|TODO|FIXME|HACK|XXX`)
  - Secrets grep: CLEAN (0 matches)
  - Static checks: SPOT_CHECKED（只读复核 evidence：`app.asar` 内 `"sidebar.session.action":{kind:`hoc`,scope:`root`}` = 1、`renderSlot(`sidebar.session.action`)` = 1、`chain.render` 的 `layers.length===0?renderHocContent:composeHocLayers(...)`、默认 children = `Tooltip{delayMs:500,disabled:wide}` 内单 `button.newSession`（内部仅 `span` 节点）；仓内 `sidebar.session.action`：`packages/**` = 0、`docs/**` = 1（`docs/todo/20261230-0.4.0-限制升级调查.md:28`，非注册方）；对照槽 `sidebar.footer.action` = 12/12；`slot-names.ts` = 12 条常量且无该常量；`kind: 'hoc'` 全仓 0）
  - Boundary: WITHIN（`git status --porcelain` 仅两条 untracked：`task-back/verify-b14-slot-occupants.md`、`task-back/impl-1.2.md`；源码/测试/配置/正式文档/`tasks.md` 零改动，未 commit）
  - Boundary audit: CLEAN（未跨入 2.x 的实现面，未预先改 C3/C4；记录中以「将标注未迁移」表述，属承诺而非越界写入）
  - RED phase: N/A（取证型任务，无可测行为变更）
- FINDINGS:
  1. 四段齐备且结构合规：`verify-b14-slot-occupants.md` 含「一、取证方式／二、槽内占用者清单与各自控件形态／三、结论／四、复核触发条件」，另含 C5 要求的「不可实测部分（可达性限制）」（第 43–47 行），满足任务 1.2 与 design C5 的必含项。
  2. 两条来源为真取证、非照抄 `research.md`：来源 A 给出命令要点、1/1 计数、产物版本与快照范围声明（第 11–26 行），来源 B 给出三重判据（字面量／共享槽名登记面／动态拼接面）与对照读数（第 28–41 行）；并且第 2.3 节把 `research.md:9` 的「槽内先经过若干 HOC 包裹层」修正为「无层时按钮即直接子元素、≥1 层时直接子元素变为该层渲染根」——该修正由 `chain.render=layers.length===0?renderHocContent:composeHocLayers(...)` 与 `HocOutlet` 的 `renderLayers===renderHocContent return children` 支撑，我复核两处均在产物中成立，属独立取证所得，`impl-1.2.md` 第 34 行也如实披露了这处口径收紧。
  3. 结论严格限定「未证实」且两类证据分列：标题行与第 3.1／3.2 节分设「已证实（仅限以下条目）」与「未证实（不得写成已证实）」，第 2.2 表另有「证据级别」列；第 3.1 仅列「宿主只放一个按钮」「kind=hoc/scope=root 与 display:contents」「本仓无包注册包裹层」「隔层与否取决于 profile」四项，未把第三方 profile 的 HOC 缺席写成事实，第 3.2 第 1、2、4 条明确标为不可实测／静态反证。
  4. 分支判定与 spec 一致：第 3.3 节写明需求 2.2 触发条件（「每个占用者都是同形按钮」）不成立 → 走保留支（S2 不动），并同步 C3／C4 判「未迁移」、按 2.5 说明保留 S2 的命中范围、按 2.7 说明记录与样式表选择一致、按 2.4 说明不适用；与 design C5（第 279 行）、`Decisions & Residual Risks` 第 1 条（第 311 行）、`Revalidation Triggers` 第 1–2 条逐条对齐。我核对 `packages/dsh-ui-plus/src/client/behaviors/ui-plus.module.css:12` 现选择器即 `.armed button[class*='newSession']:not([class*='collapsed'] *)`，与记录所述 S2 一致，无「一处替换、一处保留」。
  5. 复核触发条件达任务下限并覆盖 design：第 111 行含「kind 变化」（`hoc`↔`list` 或 scope 变化）、第 112 行含「仓内或有插件向该槽注册包裹层／注入控件」，另补锚点属性名与 display:contents、默认 children 结构、宿主小版本升级（单版本快照）、可登录后补运行期 DOM 取证。
  6. 无本机绝对路径泄漏：两文件 `grep -E '/Users/|/Applications/|heaven'` 零命中，宿主路径以「本机桌面端安装包内的 `app.asar`」指代；证据日志写系统临时目录（`/tmp/b14-*.txt`），不入仓、不落私有标识，符合 `AGENTS.md` 的发布面口径。
  7. Suggestion（非阻塞）：第 2.2 表只有「控件形态＋证据级别」，需求 2.1 字面要求的「替换结论」在第 3.3／3.4 处集中给出；日后复审可给该表补一列逐占用者结论，使单表自足。
  8. Suggestion（非阻塞）：第 3.3 节「因宿主确实渲染该槽」严格说只由打包产物存在 `renderSlot` 出口支撑（静态）；第 3.2 第 2 条已把运行期 DOM 列为未证实，两处不矛盾，但措辞可收紧为「打包产物中存在该槽出口」。
  9. FYI：第 41 行的动态拼接判据只覆盖 `sidebar.${...}` 模板字面量形态，字面量拆分拼接理论上可逃逸；我另做全仓含隐藏文件扫描（排除 `node_modules`／`.git`），该槽 key 仅出现在 `docs/todo/…调查.md` 与本 spec 四份文档，`packages/**` 零命中，故该残余面在本次结论下不影响判定。
  10. FYI：`impl-1.2.md` 除模板要求的 `## 变更摘要`／`## 证据明细` 外多出 `## 边界与偏差` 一节；内容为本任务必需的偏差披露（口径收紧、未跑测试理由、无绝对路径），信息价值高于结构洁癖，建议保留，不按结构偏差处置。
- REMEDIATION: 无（APPROVED；第 7–8 条为可选改进，随任务 4.x 的 C3／C4 同步时一并处理即可）
- SUMMARY: 取证为两条来源实测且计数经我复核成立，「已证实／未证实」分列、结论严守未证实、保留支与 design C5 及需求 2.2/2.3/2.5/2.7 一致，边界与路径纪律干净，准予通过。
