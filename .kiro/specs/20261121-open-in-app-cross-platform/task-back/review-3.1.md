---
VERDICT: APPROVED
TASK: 3.1
ROUND: 2
---

## 核查摘要

- 评审依据：`kiro-review` SKILL.md（清单 / 严重级别 / 输出格式）+ `kiro-heaven-custom`；本票原文 `tasks.md:59-66`（_Boundary: EditorLocator_）；design `:383`（scan 行）、`:399-450`（EditorLocator）、`:206-246`（System Flows）、`:671-687`（Error Handling）；requirements 1.1–1.4 / 2.1–2.4 / 3.1–3.4 / 4.1–4.2。
- 一句话：上一轮唯一 `Important`（scan 未按数值感知取最新）已实现并经我自造夹具与**变异实测**复核成立；其余四条经复核为「已闭 / 成立 / 部分收口」，零新增红点，边界未溢出。

### MECHANICAL_RESULTS

- Tests（本票 spec）：PASS — `CI=true npx vitest run tests/behaviors/editor-locator.spec.ts --maxWorkers=1` → **RC=0**，`Test Files 1 passed (1)` / `Tests 27 passed (27)`（23 + 本轮 4）。
- Tests（包级）：FAIL 但零新增 — `CI=true npx vitest run --maxWorkers=1` → **RC=1**，`Test Files 14 failed | 17 passed (31)`，`Tests 67 failed | 536 passed (603)`。对照上一轮 67 failed / 532 passed：失败条数不变、通过数 +4 = 本轮新增 4 例。失败文件的**完整集合**为 `behaviors/editors-core`(28)、`behaviors/icons`(9)、`client/menu/{service-face,app-labels,open-in-app-menu,workspace-menu,visible-editors,icon,editors-api}`、`client/i18n/locales`、`routes/{index,editors,open-editor}`、`shared/protocol` —— 全部落在承接票 4.1 / 4.2 / 5.1 / 5.2 / 6.1 / 6.3 的面；`editor-locator.spec.ts` 不在失败集内。
- typecheck：FAIL 但零新增 — `pnpm typecheck` → **RC=2**，`error TS` **26** 条，与上一轮基线同数；`locator.ts` / `editor-locator.spec.ts` 命中 **0** 条。
- fmt:check：PASS — `pnpm fmt:check` → **RC=0**，570 文件全合规。
- TBD/TODO/FIXME/HACK/XXX 与 Secrets：CLEAN（三个改动文件 0 匹配）。
- Boundary：WITHIN — `git status` 仅 `M editors.ts`（+16/−3：`readDir` / `env` 两个注入项 + `ResolvedInternals` + 缺省实现 + 两处注释）、`?? src/behaviors/core/locator.ts`、`?? tests/behaviors/editor-locator.spec.ts`、`?? task-back/{impl,review}-3.1.md`。名册 `editor-catalog.ts`、`design.md` / `tasks.md` / `requirements.md`、2.1 `windows-registry.ts`、2.2 `desktop-entries.ts` **均未改**。
- Boundary audit：CLEAN — locator 只消费 2.1 的 `createRegistryView` / 2.2 的 `createDesktopIndex` / `xdgDataDirectories`，自身不建缓存；无跨边界隐藏依赖，未把 4.1（探测/启动重写）的职责提前吞入。
- RED phase：VERIFIED（本轮为语义级）——我自己把 `case 'scan'` 的 `.sort(compareNewestFirst)` 摘掉（复现改动前「readDir 原序」行为），`editor-locator.spec.ts` → **RC=1，`Tests 4 failed | 23 passed`**，失败恰为本轮新增 4 例且全是**取值断言**失败（多版本取旧、2024.9 压 2024.10、`idea-notes` 被误取、半装时 `exists` 只查 1 项）；随后 `cp` 还原，`md5` 与变异前**逐字相同**。

### 上一轮五项逐条复核（独立复核，不采信自述）

1. **① [Important] scan 版本排序 — 已闭合。** `compareSegmentNewestFirst:140` / `compareNewestFirst:157` / `case 'scan':301-321` 与 design.md:383 的「版本化目录按数值感知排序取最新」一致：数字段去前导零后按「长度 + 字符」比（不经 `Number`、不用 `localeCompare`）；含数字段名字恒优先于纯文本名；公共段相同则长者更新；平局返回 0 由稳定排序保留 `readDir` 序。**我自造夹具（11 支探针，跑完即删，不入库）实测**：
   - `/opt` `idea-2023.1` + `idea-2024.2`（2023 先枚举）→ `idea-2024.2`（PASS，旧实现红）；
   - `idea-2024.9` + `idea-2024.10` → `2024.10`（PASS，非字典序）；
   - `IntelliJ IDEA`（无版本）+ `IntelliJ IDEA 2024.2` → 取 `2024.2`（PASS，无版本目录不误取）；
   - `idea-2024.10` + `idea-2024.10.1` → 取 `2024.10.1`（PASS，多段数字按段序）；
   - 最高版本目录存在但 `<relativeLauncher>` 不在 → 回落次新（`tried` 序证明先查 2024.2 再落 2023.1；PASS）。票面「链内首个命中即赢」与 design 的「取最新」在「半装」处存在张力，回落是本票可辩护的读法，且 `tried` 可事后观察，**不判缺陷**；
   - 附缀/大小写/分隔符差异：见 FINDINGS 3–5（均为 Suggestion / FYI 级，不违反 design 明文）。
2. **② [Suggestion] 「三项系统能力」 — 部分收口。** `:103`、`:185` 已就地为五项（`readFile` / `run` / `home` / `readDir` / `env`），但 `:187` 仍留「design.md「EditorRuntime · EditorInternals **三项**均可选、有真实缺省」」，与同函数 `resolveInternals` 填五项缺省并存；实现者「grep 全文无同类陈旧注释」的自述不成立。见 FINDINGS 1。
3. **③ [Suggestion] iconOf 判据分叉 — 已闭合。** 现按 `hit.path.endsWith('.app')` 判，与 design.md:450 同形；三态齐备：bundle→`app-bundle`（带 path）、非 `.app`→`executable`、`desktop`→`desktop`（带 desktopId）。无新缺口：名册 `fsNames` 全部以 `.app` 结尾（grep 0 例外）、`xcode` 有显式 `.app` 前检，故不存在「bundle 命中却取可执行图标」的路径；`launchOf` 仍按 kind，与 design「`app` / `xcode` 命中恒为 `open -a`」同形。
4. **④ [FYI] tried 含标识项 — 结论成立，同意不改。** design.md:445 的「候选/路径」含定位器身份项（`idea64.exe`、`desktopId`、`root`、`xcode-select -p`、`displayNamePrefix`），且 `labelOf` 兜底只在异常且零候选时触发；不如此则 `command-not-found` 的 `tried` 在这些链上会为空（与票面「`command-not-found` 的已试目标非空」冲突）。
5. **⑤ [FYI] RED 形态 — 已升级为语义级，我独立复现（见 MECHANICAL_RESULTS · RED phase）**：摘掉排序即 4/4 取值断言失败，不再是「模块缺失」弱形态。

### 上一轮已确认语义的抽验（本轮改动仅 scan / iconOf / 注释，结构与其余分支未动）

- 首命中即赢：`spec:202` 断言 App Paths 命中后 `resolveExecutable` 为空、`file` 候选未查；`spec:454` 断言 `exists` 只查最新一个候选（我跑通，27/27）。
- 逐条 catch + `tried` 按链序：`resolve` 的 for 内 try/catch，候选试前先入 `tried`，异常且零候选时 `labelOf` 兜底（`locator.ts:384-393`）。
- 名册外 id / 本平台未声明 → `ok:false` 且 `tried` 为空（`:378-381`，断言在 `spec:280`）。
- darwin `app` / `xcode` 命中 → `{command:'open', args:['-a', bundle, ...args]}`（`:239-244`，断言在 `spec:145/539`）；非 darwin → argv 直拉（`:243`，断言在 `spec:583`）。
- 一次 pass 各读一次：注册表 `run` 计数、desktop `readFile` 计数由 2.1 / 2.2 视图记忆化保证（`spec:348/360`）。

### FINDINGS

1. **`Suggestion` · `editors.ts:187` 仍是陈旧口径，与 `:103` / `:185` 新口径并存。**
   - 位置：`packages/dsh-open-in-editor/src/behaviors/core/editors.ts:186-188`（`resolveInternals` 的注释）。
   - 事实：注释引「EditorInternals 三项均可选、有真实缺省」，紧邻的 `resolveInternals` 已填**五项**缺省；design.md:533 原文是「扩 `readFile` / `run` / `home`（均可选、有真实缺省）」，故该括注既非 design 原文、也已落后于实现。
   - 后果：代码内同一事实新旧并存（README/注释层面），下一位读者无法判断注入面到底是几项；不影响行为，故非阻塞。

2. **`Suggestion` · 测试文件名与 design File Structure Plan 分叉。**
   - 位置：`design.md:171`、`design.md:698` 计划 `tests/behaviors/locator.spec.ts`；实现落在 `tests/behaviors/editor-locator.spec.ts`（本票 spec 头注释把 `locator.spec.ts` 让给 3.2 的矩阵）。
   - 后果：本身合理（本票只钉执行器、矩阵归 3.2），但 3.2 落地时须确认最终形态不是「两个矩阵文件并存、计划里的单一 `locator.spec.ts` 永远不出现」；届时要么文件合并、要么在 8.1 把命名分叉登记为计划修订。

3. **`FYI` · scan 的「长者更新」使 EAP / 附缀目录压过正式版。** 实测 `IntelliJ IDEA 2024.1-eap` 优先于 `IntelliJ IDEA 2024.1`、`IntelliJ IDEA 2024.2 EAP` 优先于 `IntelliJ IDEA 2024.2`（两者都有启动器时）。design.md:383 只写「取最新」，未规定预发布顺序，故不判缺陷；但若同一根下 EAP 与正式版并存，用户点「IntelliJ IDEA」会得到预览版。建议 8.1 在 `docs/limits/open-in-editor.md` 记一条判据，或把名册前缀收到 SKU 级。

4. **`FYI` · scan 前缀匹配会跨 SKU 命中。** 实测 `IntelliJ IDEA Community Edition 2024.3` 会被当作 `intellij` 的最新版（`namePrefix: 'IntelliJ IDEA'` 前缀命中）；Toolbox 式命名 `idea-IU-2024.1` 恒优先于 `idea-IC-2024.2`（文本段 `IU` > `IC`）。这是「名册前缀粒度 × 取最新规则」的组合结果，不是执行器缺陷；建议 8.1 登记，避免下一位读者把它当回归。

5. **`FYI` · 大小写与分隔符差异。** `IDEA-2024.2` 不被 `idea-` 前缀命中（Linux 大小写敏感，合理）；`idea-2024.1` 与 `idea-2024-10` 并存时前者胜（`.`, 46 > `-`, 45，在数字段之前分出胜负）。同一安装根混用分隔符的实际概率极低，记录备查。

6. **`FYI` · design.md:412 注入面清单滞后。** 现写六项（`exists` / `resolveExecutable` / `run` / `readFile` / `home` / `platform`），实现为九项（+`readDir` / `env` / `developerDirectory`）；实现者 CONCERNS 记「八项」，漏数 `platform`。不影响判定，登记 8.1 一次性补记（连同 3–6 条）。

### REMEDIATION

无（非阻塞）。FINDINGS 1、2 建议随 4.1 / 3.2 就近收口；3–6 一并进 8.1 的文档登记与 limits。

### SUMMARY

上一轮唯一 Important（scan 版本数值排序）已真实现，我用自造夹具 + 摘排序变异双向复核成立；RED 已成语义级，零新增红点、边界未溢出，余下仅注释与命名层面的非阻塞建议，本票通过。
