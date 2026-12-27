---
STATUS: DONE
TASK: 4.3
RC: 0
EVIDENCE: task-back/impl-4.3.log
---

## 变更摘要

- 核对既有同步结果：`.oxlintrc.json` 以 `dsh/<条款编号>` 启用 46 条本地规则且均为 `error`；`1-common-规则集承载.md` 登记表 46 行与规则文件、配置启用面集合一致，无旧规则名生效项。
- 就地修正 `R-1-CM-RT-13` 条款正文与判定方式：命名例外写成 `R-<条款编号>.mjs`（如 `R-1-CM-TYPE-1.mjs`）与 `scripts/oxlint-plugin-dsh/R-*.mjs`，与 `scripts/check-repo.mjs` 正则放行面一致。
- 就地修正 `R-1-CM-NAME-7` 判定方式中合并后重复的规则名表述，合并静音账中同一规则名（10 条 + 1 条 → 11 条）。
- 就地同步 `1-host-生命周期.md` 判定方式口径：移除「ROUTE 族规则落地前」的过期欠账句，改为由 `R-1-HS-ROUTE-1/6` 承接。
- 就地同步 `2-common-插件包骨架.md` `R-2-CM-PKG-1`、文件头判定方式口径与 `docs/门禁规范.md` 对应归属行：CFG-1 纯度面载体为本地规则 `dsh(R-1-HS-CFG-1)`（`pnpm lint`）。
- 就地同步 `1-client-locales与样式.md` 文件头判定方式口径：补入 `oxlint` 本地规则（`I18N-3` / `-5`、`I18N-4` 运行期样式注入半边）与 `locales` / `styles` 段，移除与 I18N-3/4/5 及 `docs/门禁规范.md` 矛盾的旧口径。
- 就地同步 `1-common-规则集承载.md` RS-2 / RS-4 实测读数：31 条 → 46 条本地规则、55 条规则登记 / 启用、145 条条款（2026-12-17）。
- 未改规则文件、入口与检查脚本（工作区既有的 `scripts/check-standards.mjs` 未提交修改原样保留）；不暂存、不提交。

## 证据明细

- 一致性证据（`task-back/impl-4.3.log` 第 1204–1207 行）：`ruleFiles=46 registryRows=46 enabledDsh=46 levels="error"`；`setsEqual=true`；`oldRuleNameHits=none`；`rt13Wording=true`。
- 验证命令（全文落 `task-back/impl-4.3.log`，只回 RC 与尾部）：
  - `node scripts/check-standards.mjs` → RC=0（19 族 / 145 条款 / 55 规则登记与启用）
  - `node scripts/check-repo.mjs` → RC=0（22 段 / 9 包）
  - `pnpm lint` → RC=0
  - `pnpm check:all` → RC=0（9 项全过）
  - 整改后复跑（log 第 1230 行起）：check-standards RC=0；check-repo RC=0；`pnpm check:all` RC=0（9 项）
- 4 条部分迁移条款判定方式已核对：`R-1-CM-TEST-2`（lint `.spec` 后缀面 + `tests` 段 `*.test.*`/`__tests__/`）、`R-1-CM-DOC-6`（lint 注释形态面 + `docs` 段存在性与裸名唯一性）、`R-1-CL-SLOT-7`（lint `.tsx` 注册助手面 + `slots` 段 `styles/` 目录面）、`R-1-CL-I18N-4`（lint 形态三 + `styles` 段形态一/二），与规则文件注释及 `check-repo.mjs` 实际分支一致。
- 改动文件（仅规则面文档）：`.oxlintrc.json`（既有）、`docs/standards/1-common-工程基线.md`、`1-common-命名与目录.md`、`1-common-规则集承载.md`、`1-host-生命周期.md`、`2-common-插件包骨架.md`、`1-client-locales与样式.md`、`docs/门禁规范.md` 及工作区既有同步的受影响的 `docs/standards/*.md`。
