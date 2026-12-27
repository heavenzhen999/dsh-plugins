# 评审：任务 2.5（允许 README.en.md 进入仓库根与包 files 白名单）

- 评审结论：APPROVED
- 任务号：2.5
- 边界：`README File Whitelist Extension`
- 依赖：2.1
- 需求：8.1, 8.2, 8.3, 8.4
- 依据：`~/.agents/skills/kiro-review/SKILL.md`、`~/.agents/skills/kiro-impl/templates/reviewer-prompt.md`（已加载 `session-hygiene`、`kiro-heaven-custom`）

## 机械检查

- 改动面：`git diff HEAD -- scripts/check-repo.mjs` 为 +2/-1，仅两处集合各追加 `README.en.md`：
  - `checkPackageJson()` 的 `allowed` 集合（`lib`、`cordis.patch.yml`、`README.md`、**`README.en.md`**、`assets`、`SKILL.md`、`locale`）——`R-1-CM-RT-10` 判定面。
  - `ROOT_ALLOWED_FILES`（`README.md` 后追加 **`README.en.md`**）——`R-1-CM-RT-11` 根文件判定面。
  - `ROOT_ALLOWED_DIRS`、报错消息、`listTrackableFiles()` / 解析函数、`check:all` 步骤均未变；无其他跟踪文件改动（`.kiro/specs/**/task-back/impl-2.5.md` 与 `review-2.5.md` 为未跟踪回执）。
- Tests: PASS
  - 基线 `node scripts/check-repo.mjs root package-json`：RC=0（`扫描 2 段 / 9 包`）。
  - 全量 `node scripts/check-repo.mjs`：RC=0（`check:repo通过（扫描 25 段 / 9 包（插件包 8 + 源码直出共享库 1））`）。
  - `pnpm exec oxlint --config .oxlintrc.json --format=unix --deny-warnings scripts/check-repo.mjs`：RC=0；`pnpm exec oxfmt --check scripts/check-repo.mjs`：RC=0。
- TBD/TODO grep: CLEAN（diff 无 `TBD`/`TODO`/`FIXME`/`HACK`/`XXX`）。
- Secrets grep: CLEAN（diff 无密钥/凭据模式）。
- Static checks: PASS（lint 与 fmt:check）。
- Boundary: WITHIN（仅 `scripts/check-repo.mjs` 两处白名单集合；未改其他段、实际 `package.json`/`files`、README、`docs/**`、`tasks.md`）。
- Boundary audit: CLEAN（无隐藏依赖；不校验 README 内容或成对性，符合设计 README File Whitelist Extension 的职责边界；`docs/standards/1-common-工程基线.md` 两条条款正文已含 `README.en.md`，本轮负例复验回执按派发口径归 3.5）。
- RED phase: N/A（静态门禁脚本无单测框架；按任务与设计 Testing Strategy 不新增测试文件，以临时注入矩阵验证；已独立复跑）。

## 独立注入复验

全部在 worktree 内执行，注入后即还原；包改动使用备份文件原样 `cp` 还原，根探针删除。

| 临时注入 | 命令 | RC | 结果 |
| --- | --- | --- | --- |
| 无（基线） | `node scripts/check-repo.mjs root package-json` | 0 | `扫描 2 段 / 9 包` 通过 |
| 仓库根创建 `README.en.md` | `node scripts/check-repo.mjs root` | 0 | 通过，无 `R-1-CM-RT-11` |
| 仓库根创建未允许文件 `rt11-probe-file.txt` | `node scripts/check-repo.mjs root` | 1 | `rt11-probe-file.txt: R-1-CM-RT-11: 仓库根出现白名单之外的条目` |
| 仓库根创建未允许一级目录 `rt11-probe-dir/a.txt` | `node scripts/check-repo.mjs root` | 1 | `rt11-probe-dir/: R-1-CM-RT-11: 仓库根出现白名单之外的目录` |
| `packages/dsh-cost-panel/package.json` 的 `files` 追加 `README.en.md` | `node scripts/check-repo.mjs package-json` | 0 | 通过，无 `R-1-CM-RT-10` |
| 同一 `files` 追加未允许条目 `src` | `node scripts/check-repo.mjs package-json` | 1 | ``packages/dsh-cost-panel/package.json: R-1-CM-RT-10: `files` 出现不允许的条目 src`` |

还原后：`node scripts/check-repo.mjs root package-json` RC=0；`git status --porcelain` 仅为 `M scripts/check-repo.mjs` 与未跟踪 `task-back/impl-2.5.md`（本次评审新增未跟踪 `review-2.5.md`）；根下无 `README.en.md`/`rt11-probe-*` 残留，`packages/dsh-cost-panel/package.json` 恢复原内容（`git diff` 不涉及它）。

## 需求与设计一致性

- 8.1/8.2：根 `README.en.md` 放行（`ROOT_ALLOWED_FILES`），其他未允许根级文件/目录仍按现行 `R-1-CM-RT-11` 消息命中；对应 System Flows 白名单表第 1–2 行与 Error Handling 第 12–13 行。
- 8.3/8.4：包 `files` 中 `README.en.md` 放行（`allowed`），其他未允许条目仍按现行 `R-1-CM-RT-10` 消息命中；对应 System Flows 白名单表第 3–4 行与 Error Handling 第 14–15 行。
- 未改动 `ROOT_ALLOWED_DIRS`、其他允许项、错误消息、机器解析函数或 `check:all` 步骤数；白名单不检查 README 内容、存在性或双语成对，符合设计 README File Whitelist Extension 的不变量与实现说明。
- 8.5 归 3.5：本次不要求在任务 2.5 回填条款；已核对 `docs/standards/1-common-工程基线.md` 的 `R-1-CM-RT-10`/`R-1-CM-RT-11` 判定方式与代码允许集一致。

## 发现

1. 无阻塞发现。无 Important/Critical/Suggestion/FYI 条目。
