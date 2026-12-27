---
STATUS: READY_FOR_REVIEW
TASK: 6.3
RC: 0
EVIDENCE: task-back/impl-6.3.md
---

## 变更摘要

- 仅修复一处纯文档口径残留：`docs/standards/1-common-规则集承载.md:67` 的「当前 31 行即 32 条」改为「当前 55 行即 56 条」（三张登记表总行数实测 55 = 内置 7 + 第三方 2 + 本地 46，与同文件条款正文的「55 条规则登记 / 55 条启用」一致）；未改实现源码、入口、脚本、配置、`tasks.md` 或业务包。
- 46 条等集核对全过：规则文件 46、入口导出键 46、`.oxlintrc.json` 本地启用项 46 且级别全为 `error`、本地规则登记表 46 行且逐行 `dsh/<条款>` → `<条款>`、配置与登记中无旧规则名。
- 消息与文档口径核对全过：46 条规则共 83 条消息均带句末全角 `（R-…）` 括注，括注编号集合 = 消息全文命中集合且都在生效条款集合内；46 条条款判定方式均含 `dsh(<条款>)`，21 条完整迁移条款只写 `pnpm lint`，4 条部分迁移条款同时写 `pnpm lint` 与对应 `check-repo` 剩余半边（`tests` / `docs` / `slots` / `styles`）；归属表 19 行覆盖全部 46 条规则与 4 条部分迁移剩余半边；`R-1-CM-RT-13` 例外在条款正文、判定方式与 `check-repo.mjs` 脚本三处落位。
- 改动范围全过：`48fb65b0^..HEAD` 共 91 个文件，全部落在规则面（`scripts/**`、`docs/standards/**`、`docs/门禁规范.md`、`.oxlintrc.json`）与 spec 记录（`task-back/**`、`tasks.md`）；`packages/**`、包 `package.json`、`pnpm-lock.yaml`、`README.md`、`docs/limits/**`、`docs/plans/**`、`.github/**` 与发布面命中均为 0。
- 未迁检查段与剩余半边核对通过：`check-repo.mjs` 仍为 22 段，段函数名与基点提交比对 21/21 匹配（`package-json` 段的 `checkPackageJson` 存在，键带引号未纳入映射正则）；其 diff 的 28 行新增仅为注释、`cfg-ast` import 调整、`R-1-CM-RT-13` 命名例外与 `DOC-6` 等价条件化简，未改未迁段判据口径；`tests` / `docs` / `slots` / `styles` 剩余半边代码与段均在。
- 验证命令：`node scripts/check-standards.mjs` RC=0；`node scripts/check-repo.mjs` RC=0；`pnpm lint` RC=0；`pnpm check:all` 9/9 通过 RC=0。原始输出与 91 文件清单见 `task-back/impl-6.3.log`（`.log` 被 `.gitignore` 忽略，未提交）。
- 工作区未提交改动：`docs/standards/1-common-规则集承载.md`（唯一修改文件）与本证据文件（未跟踪）；临时验证脚本已删除，无实现源码/脚本/配置改动。

## 证据明细

### 46 集合、消息、归属与范围核对输出

以下为本次一次性核对脚本的完整输出（30 项断言全部 PASS，`SUMMARY passed=30 failed=0`）：

```text
PASS files_count_46 count=46
PASS entry_exports_count_46 count=46
PASS entry_set_equals_files entry==files
PASS entry_only_imports_registers imports=46
PASS rule_files_default_export each R-*.mjs exports default
PASS config_local_count_46 count=46
PASS config_local_set_equals_files config==files
PASS config_levels_all_error 46 x error
PASS config_no_old_names dsh keys=46
PASS registry_local_rows_46 rows=46
PASS registry_local_map_identity dsh/<id> -> <id> all 46
PASS registry_local_all_error 46 x error
PASS registry_declares_46_error 46 条全部 error
PASS registry_total_rows_55 builtin+third+local=55
PASS registry_doc_reading_current_55 当前 55 行即 56 条
PASS messages_all_tail_clause_annotations rules=46 messages=83
PASS clause_groups_46_partition 21+4+21=46 dupClause=true
PASS all_46_judge_lines_match_carrier 46 clauses
PASS rt13_exception_doc clause + 判定方式
PASS rt13_exception_code check-repo scripts 段 exception
PASS no_old_rule_names_in_docs_or_registry none
PASS ownership_rows_parsed rows=19
PASS ownership_all_46_rules_and_partials 19 rows
PASS check_repo_segments_22 segments=22
PASS remaining_halves_present tests/docs/slots/styles
PASS changed_files_scope_91 changed=91 forbidden=none
PASS no_business_pkg_test_version_release_changes none
PASS worktree_diff_only_doc_fix docs/standards/1-common-规则集承载.md
PASS check_repo_only_expected_diff_lines added=28 unexpected=0
PASS segments_same_function_names_as_base mapped=21
SUMMARY passed=30 failed=0
```

核对口径补充：

- 规则文件集合：`scripts/oxlint-plugin-dsh/R-*.mjs` 46 个，文件名 stem 与入口 `plugin.rules` 导出键、`.oxlintrc.json` 中 46 条 `dsh/<条款>` 键、本地登记表 46 行 `dsh/<条款>` → `<条款>` 四者双向等集，入口仅 46 条 import 与注册映射、无规则实现。
- 配置级别：`.oxlintrc.json` 主 `rules` 面的 46 条 `dsh/*` 全部为 `error`，`overrides` 中无额外交错；登记表头部声明「46 条全部 `error`」，解析器读出的 46 条本地登记状态全为 `error`。
- 消息：83 条消息逐条核对编号形态、句末括注、括注内编号与全文命中编号集合相等、编号在生效条款集合内、规则名等于条款编号；46 条条款的 `判定方式` 逐条核对实际承载面，完整迁移 21 条不残留 `check-repo`，部分迁移 4 条写明 `check:repo` 对应段。
- 归属表与例外：19 行归属表对 46 条本地规则逐条命中前缀行并写明 `dsh(<条款>)` 与 `pnpm lint` 命令；4 条部分迁移族行同时写明 `scripts/check-repo.mjs` 及其 `tests` / `docs` / `slots` / `styles` 段；归属表、条款文档与登记表均无 22 个旧规则名作为生效名。`R-1-CM-RT-13` 条款正文/判定方式写明 `scripts/oxlint-plugin-dsh/R-*.mjs` 例外，`check-repo.mjs` 的 `scripts` 段含对应例外常量。
- 未迁段与剩余半边：解析 `check-repo.mjs` 的 `SEGMENTS` 得 22 段，段对应函数名全部仍可在基点提交的 `function check*` 中找到；`tests` / `docs` / `slots` / `styles` 的剩余半边标识（`TEST_SPEC_SUFFIX` / `checkForbiddenTestFileNames`、`注释引用了不存在的路径`、`styles/`、`NON_MODULE_CSS_MESSAGE` / `STYLES_DIR_MESSAGE`）均存在；`git diff 48fb65b0^..HEAD -- scripts/check-repo.mjs` 的新增 28 行经白名单核对无意外代码行（`added=28 unexpected=0`），删除面为完整迁移条款的既有检查与相关注释。

### 改动文件清单与范围判定

`git -c core.quotepath=false diff --name-only 48fb65b0^..HEAD` 输出 91 个文件（完整原始逐行清单存于 `task-back/impl-6.3.log` 的 `$ git diff --name-only 48fb65b0^..HEAD` 段），按目录归组：

- `.kiro/specs/20261216-oxlint-rule-migration/tasks.md`（1）
- `.kiro/specs/20261216-oxlint-rule-migration/task-back/impl-{1,2,3.1,3.2,3.3,4.1,4.2,4.3,5,6.1,6.2}.md` 与 `review-{1,2,3.1,3.2,3.3,4.1,4.2,4.3,5,6.1,6.2}.md`（22）
- `.oxlintrc.json`（1）
- `docs/门禁规范.md`、`docs/standards/1-client-{locales与样式,注册与槽位,组件形态}.md`、`docs/standards/1-common-{命名与目录,工程基线,注释与文档,测试形态,类型与依赖,规则集承载}.md`、`docs/standards/1-host-{生命周期,路由与端面,配置与设置}.md`、`docs/standards/2-common-插件包骨架.md`（14）
- `scripts/check-repo.mjs`、`scripts/check-standards.mjs`（2）
- `scripts/lib/{oxlint-plugin-helpers.mjs,oxlint-plugin-text-helpers.mjs,plan-coordinate.mjs,view-scan.mjs}`（4）
- `scripts/oxlint-plugin-dsh/index.mjs` 与 `scripts/oxlint-plugin-dsh/R-*.mjs`（47）

范围判定：91 个文件全部属于规则面或本次 spec 的 `task-back` 记录；按路径模式扫描 `^packages/`、包 `package.json`、`pnpm-lock.yaml`、`^README\.md$`、`^docs/limits/`、`^docs/plans/`、`^\.github/`、`CHANGELOG` 命中 0 个，业务包源码、测试、版本号、依赖与发布面均未改动。本任务工作区自身仅改 `docs/standards/1-common-规则集承载.md` 并新增本证据文件（未跟踪）；无暂存、无提交、未改 `tasks.md`。

### 验证命令结果

| 命令 | RC | 证据位置（`task-back/impl-6.3.log`） |
| --- | --- | --- |
| `node scripts/check-standards.mjs` | 0 | `CHECK_STANDARDS_RC=0` |
| `node scripts/check-repo.mjs` | 0 | `CHECK_REPO_RC=0` |
| `pnpm lint` | 0 | `LINT_RC=0` |
| `git diff --name-only 48fb65b0^..HEAD` | 0 | 91 文件，`CHANGED_COUNT=91` |
| `pnpm check:all`（9 项） | 0 | `ok lint` … `ok build`，`check:all 通过（9 项）`，`CHECK_ALL_RC=0` |
