# 实现计划

- [x] 1. 执行期前置：安装工作区依赖
  - 在工作区根执行 `pnpm install --frozen-lockfile`
  - 可观察完成：工作区 `node_modules` 存在且门禁所需本地二进制可执行；未安装前不运行依赖未安装的门禁命令
  - _Requirements: 6.4_

- [x] 2. 门禁判据实现
- [x] 2.1 调整 exports 与 files 放行/拒绝判据
  - 在非共享包导出键集中移除 `./src/*` 的要求与允许项，保留产物入口键、`./package.json` 与按需 `./locale/*.json`，共享库 `./src/**` 分支不变
  - 将 `LICENSE`、`icon.svg`、`screenshots.json` 加入 `files` 允许集并保持 `src`/`tests` 等拒绝
  - 可观察完成：`node scripts/check-repo.mjs package-json` 对临时移除的 `./src/*` 不再报 `R-1-CM-RT-2`、对加回的 `./src/*` 报未知键；`files` 合法新条目无 `R-1-CM-RT-10` 报错、非法条目仍报；还原后无残留
  - _Boundary: Package Manifest Gate_
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 2.1, 2.2_

- [x] 2.2 切换 engines.dsh 为顶层口径并禁止旧嵌套字段
  - 将全仓统一范围读取改为顶层 `engines.dsh`，缺失时报顶层字段；非共享包出现 `dsh.engines` / `dsh.engines.dsh` 时报违规
  - 保持共享库不要求 `engines.dsh` 与既有 canonical 多数比较逻辑
  - 可观察完成：临时改坏某包顶层范围、只写旧字段或加回旧嵌套字段分别命中 `R-1-CM-RT-8`；合法顶层声明通过；共享库无该报错；还原后无残留
  - _Boundary: Package Manifest Gate_
  - _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_

- [x] 2.3 增加包级发布字段结构扫描
  - 在 `checkPublishManifest()` 对非共享包校验 `private: true`、非空 description、MIT、repository.url 与 directory、homepage、keywords、publishConfig.access/registry、dsh.manifestVersion、dsh.client.platform，以及顶层 `icon` 字段存在且为非空字符串；共享库仅校验 `private: true`
  - 所有违规通过 `add('R-1-CM-RT-16', ...)` 定位到包 `package.json`，共享库不缺发布字段不报错
  - 可观察完成：逐个注入缺字段（含缺 `icon` 字段）或错值均在 `package-json` 段输出 `R-1-CM-RT-16`，共享库只对 `private` 报错，恢复合法值后这些消息消失
  - _Boundary: Package Manifest Gate_
  - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_

- [x] 2.4 增加图标、LICENSE 与 screenshots.json 资产扫描
  - 对已声明的顶层 `icon` 校验相对路径、包内、文件存在、格式扩展名、≤256 KiB 且被 `files` 覆盖；包根 `LICENSE` 存在且 `files` 直接包含；`screenshots.json` 存在、可解析、支持两种顶层形态、1–8 条有效路径或 URL，并拒绝越界或非 GitHub https
  - 所有违规按约定定位到包 `package.json` 或 `screenshots.json`，解析失败不抛出中断
  - 可观察完成：逐项注入图标越界、非法格式、超限、未列入、缺 LICENSE、缺或坏 screenshots.json（数量、类型、越界、不存在、非 GitHub URL）均命中 `R-1-CM-RT-16`，恢复后对应消息消失
  - _Boundary: Package Manifest Gate_
  - _Requirements: 5.1, 5.2, 5.3, 5.4_

- [x] 2.5 接入根 LICENSE 放行与存在性判定
  - 将 `LICENSE` 加入根文件白名单，并在 `checkRoot()` 对缺失根 `LICENSE` 报 `R-1-CM-RT-16`
  - 保持根目录白名单外条目判定与必需目录检查不变
  - 可观察完成：临时存在根 `LICENSE` 不报 `R-1-CM-RT-11`；删除后报 `R-1-CM-RT-16`；越界探针仍报 `R-1-CM-RT-11`；还原后无残留
  - _Boundary: Root Layout Gate_
  - _Requirements: 2.3, 2.4, 5.5_

- [x] 3. 规则文档与登记
- [x] 3.1 改写既有条款并新增 R-1-CM-RT-16 条款、判定方式与负例复验段
  - 就地改写 RT-2/8/10/11 口径与判定方式，保留历史原口径括注；追加 RT-16 的发布字段、资产、根 LICENSE 扫描口径与判定方式
  - 在 3.1 内写全负例复验段：消息以 2.1–2.5 已完成的注入复验实际输出为准；若某条尚未实测，则在 3.1 内对该条做一次定向注入并当场还原后记录
  - 可观察完成：`docs/standards/1-common-工程基线.md` 的条款、判定方式、负例复验段完整且与门禁消息一致，`node scripts/check-standards.mjs` 通过，旧条款无矛盾口径
  - _Boundary: Standards Clauses_
  - _Requirements: 6.1_

- [x] 3.2 (P) 同步规则索引与门禁归属说明
  - 依赖主任务 2 已完成；与 3.1 修改不同文件（`docs/standards/README.md`、`docs/门禁规范.md` 对 `docs/standards/1-common-工程基线.md`），无数据依赖，可并行执行
  - `docs/standards/README.md` 的 RT 族区间更新到 `R-1-CM-RT-16` 并补充范围描述；`docs/门禁规范.md` 的 RT 族状态说明登记 RT-16 落 `package-json` / `root` 段
  - 可观察完成：`pnpm check:standards` 通过且索引与归属行均含 RT-16 对应描述
  - _Boundary: Rule Registry_
  - _Depends: 2.1, 2.2, 2.3, 2.4, 2.5_
  - _Requirements: 6.2_

- [x] 4. 集成验证与提交核对
- [x] 4.1 注入式负例复验与输出契约验证
  - 显式集成任务：跨 Package Manifest Gate、Root Layout Gate；临时注入只用于现场验证并立即还原，不修改条款文档
  - 按设计 Testing Strategy 逐一注入 RT-2/8/10/11/16 的正反对照，确认实际输出消息、`<文件>[:<行>]: <条款编号>: <消息>` 行形态与命中时退出码 1；还原后对应注入消息消失；与条款负例复验段逐字一致，不一致即作为阻塞回到对应实现/文档任务修正后重跑
  - 可观察完成：每条规则注入后命中预期条款消息、还原后对应注入消息消失；输出行形态与退出码 1 符合条款；`node scripts/check-standards.mjs` 与 `node scripts/check-repo.mjs spec` 通过；无临时改动残留
  - _Boundary: Package Manifest Gate, Root Layout Gate_
  - _Depends: 2.1, 2.2, 2.3, 2.4, 2.5, 3.1, 3.2_
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 2.1, 2.2, 2.3, 2.4, 3.1, 3.2, 3.3, 3.4, 3.5, 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 5.1, 5.2, 5.3, 5.4, 5.5, 6.3, 6.5_

- [x] 4.2 规则面提交与范围核对
  - 将四个规则面文件制成一次规则提交（除 `.kiro/specs/20261216-package-manifest-gates/**` 的规格与 task-back 产物外）；不包含 `packages/**`、`docs/todo/**`、许可证/图标/截图资产或发布改动
  - 若因规则已改、功能面 `20261216-plugin-publish-metadata` 尚未落地而使该提交单独运行 `pnpm check:all` 失败，预期失败覆盖旧包未迁移导致的 `R-1-CM-RT-2`（旧 `./src/*` 导出）、`R-1-CM-RT-8`（旧 `dsh.engines` 且缺顶层 `engines.dsh`）、`R-1-CM-RT-16`（缺发布字段/资产）；按 `docs/规范维护.md` §6.4 在提交说明写明由 `20261216-plugin-publish-metadata` 承接，不使用包或资产改动让该提交变绿
  - 可观察完成：规则提交完成，`git show --name-only --format= HEAD` 只列出四个规则面文件（加规格/任务回执产物）；`git show -s --format=%B HEAD` 含上述三类预期失败与承接说明；工作区无临时注入残留
  - _Boundary: Package Manifest Gate, Root Layout Gate, Standards Clauses, Rule Registry_
  - _Depends: 4.1_
  - _Requirements: 6.4, 6.6_

- [x] 5. 收尾：特性级校验
- [x] 5.1 全量套件与覆盖矩阵
  - 全量套件命令明确为 `pnpm check:all`（不是仅 `pnpm test`），只运行一次并输出落盘为验证证据：首行给出 `RC` 与失败清单，末行为退出码；最终分支需 9/9 通过且退出码 0
  - 若兄弟功能面 `20261216-plugin-publish-metadata` 尚未落地，预期失败只允许是旧包未迁移导致的 `R-1-CM-RT-2`、`R-1-CM-RT-8`、`R-1-CM-RT-16` 报错（分别对应旧 `./src/*` 导出、旧 `dsh.engines`/缺顶层 `engines.dsh`、缺发布字段或资产）；出现其他失败即 `NO-GO`，此中间态结论记 `MANUAL_VERIFY_REQUIRED` 并说明由功能面收口
  - 逐条给出需求 ID 的实现位与测试位，列出未满足项；核对 4.1 证据中的违规输出形态与命中退出码 1，以及最终通过退出码 0
  - 跨任务一致性核对：同一契约在实现、测试、文档三处的表述无矛盾
  - 设计端到端对齐核对：design.md 的组件与契约在代码中均有落点
  - 可观察完成：`task-back/validate-full.md` 存在，结论为 `GO` / `NO-GO` / `MANUAL_VERIFY_REQUIRED` 之一，并点名全部未满足需求 ID
  - _Requirements: 6.4, 6.5_

- [x] 5.2 完成断言
  - 用例：`FEATURE_GO`（本 feature 可交付）
  - 新鲜证据：证据产生之后代码无改动；有改动则重跑后再判
  - 要件逐项核对并各附一线证据：全量套件结果、运行时冒烟、需求覆盖、跨任务集成、设计对齐
  - 可观察完成：断言结论落盘，`MANUAL_VERIFY_REQUIRED` 时写明缺哪个要件，不得以「测试通过」代替其余要件

- [x] 5.3 证据落盘与复核
  - 证据文件首行给出 `RC` 与失败清单，末行为退出码；逐段与逐条款计数按需附上
  - 确认 V1、V2 与逐任务评审读的是同一份证据，没有各跑一次
  - 可观察完成：证据文件路径写回 `spec.json` 或 `tasks.md` 末尾，且能按该路径复跑得到相同退出码

验证证据：task-back/validate-full.md ｜ RC=0 ｜ 失败清单=无（`pnpm check:all` 9/9 通过）；功能面 20261216-plugin-publish-metadata 已落地，旧包 RT-2/8/16 预期失败与 spec 缺失已清零；复跑命令 `pnpm check:all`。
