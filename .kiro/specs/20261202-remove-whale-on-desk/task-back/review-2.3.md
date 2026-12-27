---
STATUS: APPROVED
TASK: 2.3
RC: 0
EVIDENCE: task-back/review-2.3.log
---

## 变更摘要

- 裁决 APPROVED：任务卡五条可观察完成全部机械复核通过，`_Boundary: C3_` 未溢出。
- 根 `README.md` 只两处改动：删包表 1 行（相邻 8 行包表逐字未变，表宽仍统一 82/21 显现列）、「7 个画设置卡」→「6 个」并删枚举项；改后枚举逐项点名 cost-panel / figma-mcp / git-worktree / open-in-editor / session-notification / ui-plus，恰好 6 项且互不重复。
- `packages/dsh-plugin-shared/README.md` 共 26 行改动 = 25 行常量表消费方单元格 + `:138` 散文枚举；逐行与 HEAD 比对，消费方名集合恒等于「旧集合减该名」，无一处多删/改名，第三列（消费点）与「等 N 处」全文零改动。
- 表结构完好：65 条 `|` 行的 `|` 计数全为 4（3 列），56 行常量表键集与 HEAD 相等（56/56）。
- 门禁：`pnpm check:repo` = **1 处**红，即 `packages/dsh-figma-mcp/src/client/index.ts:9` 的 `R-1-CM-DOC-6`（2.4 承接），README/limits 查面零新增红；占位符/密钥零命中；`git diff --check` 干净。
- 1 条 Suggestion（非阻塞）：25 行被改单元格的 padding 被重算到显现宽 161，其余 31 行仍 182，表源管道符不再统一对齐——渲染与门禁均无影响，规范面无对齐条款。
- 无 Critical / Important。无需整改。

## 证据明细

### 1. 验证命令（自跑，落盘 `task-back/review-2.3.log`）

```
ROOT_W=0
SHARED_W=0
COUNT=1
$ node scripts/check-repo.mjs
packages/dsh-figma-mcp/src/client/index.ts:9: R-1-CM-DOC-6: 注释引用了不存在的路径：packages/dsh-whale-on-desk/src/client/index.ts
check:repo失败（1 处）
REPO_RC=1
```

`REPO_RC=1` 的全部内容就是上面这一条，即任务卡声明的预期红（2.4 承接面）。`README/limits` 查表面（`R-2-CM-PKG-4` 包清单表双向等集、`R-2-CM-PKG-6` limits 齐备性）零新增报错。

### 2. 根 README（`git diff -- README.md`：+1 / -2）

| 位置 | 改动 | 核对 |
| --- | --- | --- |
| 包表 | 删 `\| [packages/dsh-whale-on-desk](…) \| 插件（host+client） \| 桌面桌宠…` 整行 | 该 hunk 内其余 3 行（cost-panel / ui-plus / prompt-hub 与其后 figma-mcp / open-design / plugin-shared）逐字未变；包表由 9 行保持统一列宽 |
| `:122` 适用对象句 | 「7 个画设置卡的插件包」→「6 个」+ 删枚举项 | `grep -c '6 个画设置卡的插件包'` = 1；`7 个画设置卡` 零命中 |

枚举逐项点名（改后原文）：`dsh-cost-panel`、`dsh-figma-mcp`、`dsh-git-worktree`、`dsh-open-in-editor`、`dsh-session-notification`、`dsh-ui-plus` = **6 项**，各出现 1 次，无重复无遗漏。

包表现存 9 行（= `packages/` 实况含 `dsh-plugin-shared`），与设计 traceability 3.1 的判据 `grep -c '7 个画设置卡' = 0` 一致；计数 6 取的是该节枚举口径，非目录数 9，与任务卡口播一致。

### 3. 共享 README（`git diff` +26 / -26）

逐行程序化比对（解析每行三列，取消费方列的 `dsh-*` 名序列）：

```
rows old/new: 56 56  keyset equal: True
rows with name-list change: 25
unexpected name changes: NONE
rows that had whale: 25
third-col changed: NONE
whale rows remaining: []
```

即：**25 行原来都含该名，改后名序列恰为「旧序列删该名」**——`HEAVEN_PLUGINS_TAB_ID` / `_TAB_ORDER` / `JSON_BODY_MAX_BYTES` / `PLUGINS_SETTINGS_CARD_ORDER` / `_ITEM_SLOT` / `_TAB_NS` / `_TAB_TEXT` / `PluginsSettingsTab` / `SETTINGS_PLUGINS_TAB_SLOT` / `SETTINGS_PLUGIN_ITEM_SLOT` / `SHELL_KEY` / `SHELL_TEXT_ZH` / `Select` / `SettingRow` / `SettingsCardShell` / `assertVersionMatchesPackageJson` / `classes` / `definePluginVersion` / `isTrustedRequest` / `pluginDisplayName` / `readJsonBody` / `registerPluginLocale` / `registerPluginsSettingsCard` / `rowStatusTextOf` / `writeJson`。没有一行出现「顺手删掉别的消费方」或改名。

表结构自查：

- 65 条 `|` 行，`|` 计数全部 = 4（3 列）；首页 awk 口径 `NF!=5` 零命中。
- 分隔行仅 2 条（`:38` 能力面表头、`:49` 常量表表头），常量表 48–105 行、56 条数据行，未被改动截断。
- 第三列（消费点文件与「等 N 处」）零改动；`等 4 处` / `等 7 处` 等数字均在原位。
- 散文 `:138`：「目前 7 个消费包为…」→「6 个」，枚举剩 cost-panel / figma-mcp / git-worktree / open-in-editor / session-notification / ui-plus = 6 项（`grep -c '6 个消费包'`=1、`7 个消费包`=0），与常量表口径一致。

该名在两份文档内零命中（`grep -c whale` = 0 / 0；大小写不敏感同为零）。

### 4. 范围与边界（`_Boundary: C3_`）

- 本任务文件面 = `README.md`、`packages/dsh-plugin-shared/README.md`，与 `impl-2.3.md` 的 `FILES_CHANGED` 逐字一致。
- `git status --porcelain` 其余条目均可归因到别处：`packages/dsh-whale-on-desk/**`(94 删) + `scripts/whale-*`(4 删) + `docs/limits/whale-on-desk.md` + `pnpm-lock.yaml` → 1.x（见 `impl-2.1.md` 的 FILES_CHANGED）；`plugins-settings-seat.ts` / `.spec.ts` → 2.2（见 `impl-2.2.md`）；`.kiro/steering/roadmap.md` 的 `M` 与 `.kiro/specs/20261202-remove-whale-on-desk/` 的 `??` 属开工前既有。无本任务引入的越界改动。
- 该名在非计划面仍有残留，但**均不属 2.3**：`docs/limits/plugin-shared.md:33`「消费方为 7 个…」与 `docs/limits/ui-plus.md:29`「其他 6 个…」→ design Modified Files 明列给 4.4；`packages/dsh-figma-mcp/{src/client/index.ts,src/client/i18n/index.ts,tests/behaviors/config.spec.ts}`、`dsh-open-in-editor/src/client/index.ts`、`dsh-session-notification/tests/…/settings.spec.tsx`、`dsh-open-design-mcp/src/client/i18n/index.ts` → 3.2 / 2.4；`docs/standards/**`、`docs/规范维护.md`、`docs/todo/**` → 4.x / 5.x；`历史计划归档`、`.kiro/specs/**` → 5.x。未越界处理，符合 C3。

### 5. 机械检查

| 检查 | 结果 |
| --- | --- |
| 回归安全 | `pnpm check:repo` 唯一红 = 预期的 2.4 承接面（见 §1） |
| 占位符 `TBD/TODO/FIXME/HACK/XXX` | 两个改动文件零命中 |
| 硬编码密钥/凭据 | 零命中 |
| `git diff --check`（行尾空白/冲突标记） | RC=0 |
| 模式/换行/BOM 变化 | 无（`git diff --summary` 空） |
| 表格列数 | 3 列全绿（见 §3） |
| RED 阶段证据 | N/A（纯文档删改，无新增行为；`impl-2.3.md` 已声明） |
| 真实性 | 真实删改，非占位/推迟 |

### 6. 需求与设计一致性

- **3.1**（根 README 包表无该行、计数 = 6）：满足——表行删净、计数 6、枚举 6 项。
- **3.3**（shared README 常量表消费方不含该名、其余消费方不变）：满足——25 处删名 + 散文同口径，其余名逐行比对零变化。
- **design Modified Files 第 3、4 行**：`README.md`「删包表行 + 7→6 + 删枚举项」、`packages/dsh-plugin-shared/README.md`「消费方单元格删该名」逐条落地。
- **design traceability 3.1 / 3.3**：两条机械判据（`grep -c '7 个画设置卡'`=0、`grep -c whale`=0）均实测成立。
- **design 的「6 行常量表」**：实况为常量表 56 行、实际改 25 行；按控制器裁定以「该 README 内零命中」为判据，不构成判据缺口，已在此记录口径分歧。

### 7. 发现

1. **Suggestion**（非阻塞，`packages/dsh-plugin-shared/README.md`，25 行）：改动行的第二列被重算 padding 到显现宽 **161**，而其余 31 行仍是 **182**（OLD 为 56/56 全 182），表源管道符由统一对齐变成两档（字符位置 202–209 与 225–230 并存）。渲染不受影响、`check:repo` 无 markdown 对齐判据、`oxfmt` 只覆盖 `packages`/`scripts` 的 JS/TS、`docs/README编写规范.md` 无对齐条款，故不构成违规；若愿意收口，最小改法是在 25 行被删名处补回等宽空格（该名显现宽 = 「、」2 + `dsh-whale-on-desk` 17 = 19），使该列回复 182；整表重排到 161 会多动 31 行，不建议。
2. **FYI**：`impl-2.3.md` 摘要写「25 行表格行（**两张**常量表）」，实况是**一张**常量表（`:48`–`:105`，56 行）加一张能力面表（`:37`–`:44`，不含该名）。行数 25 正确，表数表述不准，不影响改动本身。
3. **FYI**：本任务未处理 `docs/limits/{plugin-shared,ui-plus}.md` 的同名消费方枚举（各含该名 1 处），按 design 归属 4.4，属正确的边界划分；此为提醒后续任务别漏。

### 8. 结论

实现真实、完整、在 C3 内，需求 3.1 / 3.3 与设计第 3、4 行逐条落地，机械证据自跑复核通过。唯一缺陷是表源对齐的 Suggestion（非阻塞）。**APPROVED**。
