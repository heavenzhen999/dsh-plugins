---
STATUS: DONE
TASK: 1.3
RC: test=1 typecheck=0
EVIDENCE: task-back/impl-1.3.log, task-back/impl-1.3-red.log
---

# 任务 1.3 评审回执

评审对象：`_Boundary: EditorPreferenceResolver_`、`_Requirements: 3.1, 3.2, 3.3, 3.6_`。改动集为两个未跟踪新文件（`src/shared/editor-preferences.ts`、`tests/shared/editor-preferences.spec.ts`），`git diff HEAD` 为空、无提交。

## Review Verdict
- VERDICT: APPROVED
- TASK: 1.3
- MECHANICAL_RESULTS:
  - Tests: PASS（独立复跑 `pnpm -C packages/dsh-open-in-editor exec vitest run tests/shared/editor-preferences.spec.ts --maxWorkers=1` RC=0，`Test Files 1 passed (1)` / `Tests 11 passed (11)`）。全包套件按落盘证据 `task-back/impl-1.3-red.log`/`impl-1.3.log` 为 RC=1：36 文件 / 661 用例通过，3 条红点在 `tests/client/components/settings/open-in-editor-fields.spec.ts`（字段数 2、字段名表、默认值表对齐四键），属 1.2 扩键遗留、由 3.2/3.3 的 `fields.ts` 接线承接；新增模块只被自己的 spec import（`grep -rn "editor-preferences" packages/` 仅命中该 spec），结构上无法影响其余套件，红点非本票引入。）
  - TBD/TODO grep: CLEAN（两个新增文件 0 命中 TBD / TODO / FIXME / HACK / XXX）
  - Secrets grep: CLEAN（无 api key / secret / token / password 字面量）
  - Static checks: PASS（`pnpm -C packages/dsh-open-in-editor typecheck` RC=0；`pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings` 两文件 RC=0；`pnpm check:repo` RC=0「扫描 6 项」；未新增依赖，`EDITOR_ORDER` 为既有冻结常量、`EditorPreference` 为 type-only 引入，无 type-only 当值使用）
  - Boundary: WITHIN（2 文件，全部在 `_Boundary: EditorPreferenceResolver_` 内；`src/shared/config.ts`、`src/shared/types/config.ts`、`src/shared/editor-catalog.ts`、`src/client/**`、`src/host/**`、`tasks.md` 零改动）
  - Boundary audit: CLEAN（解析输出 `{ id, visible }` 为菜单与设置卡共用的最小面；未把下游表格特有的加载/空/错误态、上移下移可禁用判定或保存桥逻辑塞进解析层；入向只有 `EDITOR_ORDER` 与 `EditorPreference` 类型，无 IO、无 React、无配置库、无新耦合）
  - RED phase: VERIFIED（`task-back/impl-1.3-red.log`；时序证据：spec mtime 19:24:38 → 红态日志 19:25:07 → 实现文件 19:25:23 → 绿态日志 19:25:37，先写测试、后补实现，属真实先红后绿；红态为 `Cannot find module '../../src/shared/editor-preferences.ts'`，`Tests no tests`）
- FINDINGS:
  1. 设计契约逐字对齐：`ResolvedEditorPreference { readonly id: EditorId; readonly visible: boolean }` 与 `resolveEditorPreferences(installedIds, preferences)` 的签名、返回只读性、落点 `src/shared/editor-preferences.ts` 均与 design「EditorPreferenceResolver」节及 File Structure Plan 一致。
  2. 需求 3.1/3.2/3.3 逐条有可观察行为承载：未列已安装项按 `EDITOR_ORDER` 追加且 `visible: true`（3.1，用例「无偏好时按名册顺序全量显示，与已安装输入顺序无关」「偏好未列出的已安装项追加在偏好项之后」）；未安装 id 与名册外 id 双向忽略且不占顺序位（3.2，用例「偏好中已安装但名册外的 id 被忽略」「已安装输入中名册外的 id 被忽略」「偏好中本机未安装的 id 被忽略，且不占据顺序位」）；重复 id 取首次出现的顺序与显示值（3.3，对应用例以 `vscode:false` 在前、`vscode:true` 在后断言保留 `false`）；3.6 所需的有序结果由偏好顺序原样保留（用例「偏好列出的已安装项按偏好顺序排列」）。design「Data Models → 不变量」三段（只留已安装∩名册、未列项按名册追加且可见、重复取首次）均被实现与用例覆盖。
  3. 测试非空架子：断言为逐项 `[id, visible]` 序列比较，删除或破坏实现即红（如按已安装输入顺序返回会在用例 2 红、忽略 `visible` 会在用例 4/6 红、不做名册外过滤会在用例 7/8 红）；「不修改输入数组」用例以 `Object.freeze` + 快照双判，原地排序或 push 会在严格模式下抛错。
  4. （Suggestion，非阻塞）用例未覆盖 `installedIds` 自身含重复项（如 `['vscode', 'vscode']`）；实现用 `Set` 去重已正确，建议后续补一条即可，不影响本票接受。
  5. （FYI）红态是「模块缺失」而非断言级失败——新文件任务的固有形态，能证明测试非空转，但不证明断言选得对；断言有效性由本次实现的变异推理（发现 3）补足。
  6. （FYI）`tasks.md` 的 1.3 行仍为 `- [ ]`，符合「评审通过后由控制器置勾」的流程位；本评审不改动代码与 `tasks.md`，也未提交。
  7. （FYI）`impl-1.3.md` 把 `open-in-editor-fields.spec.ts` 的承接票记为「2.1 / 3.3」；按 `tasks.md` 文本，`fields.ts` 的字段面扩展落在 3.2（隐藏草稿标记字段，第 106 行）与 3.3（三布尔行，第 115 行），2.1 是 i18n 与图标。归属表述略粗，不影响本票结论，控制器后续派发 3.2/3.3 时按此对齐即可。
- REMEDIATION: 无（Suggestion 项可择期补）
- SUMMARY: 解析层为设计契约的逐字实现，四条需求各有可观察行为与用例承载，红绿时序真实、边界与静态门禁干净；全包 3 条红点系 1.2 扩键遗留、由 3.2/3.3 承接，与本票无因果关系。
