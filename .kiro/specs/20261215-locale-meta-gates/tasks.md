# 实现计划

- [x] 1. 执行期前置：安装工作区依赖
  - 在工作区根执行 `pnpm install --frozen-lockfile`
  - 可观察完成：工作区 `node_modules` 存在且门禁所需本地二进制（`oxlint`、`tsc` 等）可执行；未安装前不运行依赖未安装的门禁命令
  - _Requirements: 5.1_

- [x] 2. 规则面实现
- [x] 2.1 扩展 package-json 门禁判据，放行并校验 locale 元数据导出与 files 允许项
  - 在 `R-1-CM-RT-2` 的非共享包判定中把 `./locale/*.json` 作为资源导出键放行：目标值必须为 `./locale/*.json`，不要求 `types` / `default` 双键；包根存在 `locale/` 目录时必须声明该键，不存在时不强制。
  - 保持既有产物键（`.` 与 `./client` 的 `types` / `default`）校验与未知键拒绝不变，不把 locale 键并入产物键循环。
  - 在 `R-1-CM-RT-10` 的 `files` 允许集中加入 `locale`，不新增完整性或内容校验。
  - 可观察完成：在当前仓库运行 `node scripts/check-repo.mjs package-json` 退出码 0；临时加入合法的 `./locale/*.json` 导出与 `files` 的 `locale` 条目不报违规，还原后无改动残留。
  - _Boundary: Package Manifest Gate_
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 2.1, 2.2, 3.1, 3.2, 5.2_

- [x] 2.2 修订 R-1-CM-RT-2 与 R-1-CM-RT-10 条款正文与判定方式
  - 就地改写两条条款：写明 `./locale/*.json` 资源导出键、目标值、`locale/` 目录存在时的必齐条件，以及 `files` 允许 `locale`；保留原口径括注并按规范维护记录修订。
  - 更新两条条款的判定方式段，使其与判据实际判定面、报错消息一致；不新增条款编号、不改索引与门禁归属表。
  - 可观察完成：`node scripts/check-standards.mjs` 退出码 0；两条条款包含上述口径与判定方式。
  - _Boundary: Standards Clauses_
  - _Requirements: 4.1, 4.2, 4.3_

- [x] 3. 集成验证：注入式负例复验与条款负例复验回填
  - 显式集成任务：跨 Package Manifest Gate 与 Standards Clauses 两个边界；临时注入会触及 `packages/**`，只用于注入验证并当场还原、不提交。
  - 按设计测试策略在临时改动上依次验证：合法 locale 导出通过、错误目标报错、有 `locale/` 目录缺导出键报错、产物键回归报错、未知键报错、`files` 含 `locale` 通过而含 `src` 报错；每次注入后还原。
  - 将实测消息段与日期写入两条条款的负例复验段，确认 `git diff` 只含规则面两文件、无临时残留。
  - 可观察完成：复验命令全部按预期返回退出码；还原后 `node scripts/check-repo.mjs package-json` 与 `node scripts/check-standards.mjs` 退出码 0；条款负例复验段与实测输出逐字一致；提交范围只含规则面文件。
  - _Boundary: Package Manifest Gate, Standards Clauses_
  - _Depends: 2.1, 2.2_
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 2.1, 2.2, 3.1, 3.2, 4.3, 5.2, 5.3_

- [x] 4. 收尾：特性级校验
- [x] 4.1 全量套件与覆盖矩阵
  - 跑一次全量测试套件，输出落盘为验证证据：首行给出 `RC` 与失败清单，末行为退出码
  - 本规则面 spec 的全量套件命令为 `pnpm check:all`，通过判据为 9/9 通过
  - 逐条给出需求 ID 的实现位与测试位，列出未满足项
  - 跨任务一致性核对：同一契约在实现、测试、文档三处的表述无矛盾
  - 设计端到端对齐核对：design.md 的组件与契约在代码中均有落点
  - 可观察完成：`task-back/validate-full.md` 存在，结论为 `GO` / `NO-GO` / `MANUAL_VERIFY_REQUIRED` 之一，并点名全部未满足需求 ID
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 2.1, 2.2, 3.1, 3.2, 4.1, 4.2, 4.3, 5.1, 5.2, 5.3_

- [x] 4.2 完成断言
  - 用例：`FEATURE_GO`（本 feature 可交付）
  - 新鲜证据：证据产生之后代码无改动；有改动则重跑后再判
  - 要件逐项核对并各附一线证据：全量套件结果、运行时冒烟、需求覆盖、跨任务集成、设计对齐
  - 可观察完成：断言结论落盘，`MANUAL_VERIFY_REQUIRED` 时写明缺哪个要件，不得以「测试通过」代替其余要件

- [x] 4.3 证据落盘与复核
  - 证据文件首行给出 `RC` 与失败清单，末行为退出码；逐段与逐条款计数按需附上
  - 确认 V1、V2 与逐任务评审读的是同一份证据，没有各跑一次
  - 可观察完成：证据文件路径写回 `spec.json` 或 `tasks.md` 末尾，且能按该路径复跑得到相同退出码

## Implementation Notes

- 验证证据：task-back/verify-full.md ｜ RC=0 ｜ 失败清单=无（2026-12-16 复核；兄弟 spec `20261215-plugin-display-meta` 初始化并完成后，`pnpm check:all` 恢复 9/9）
