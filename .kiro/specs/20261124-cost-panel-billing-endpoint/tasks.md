# 实现计划

- [ ] 1. 基线：依赖与既有测试基线
- [x] 1.1 安装依赖并记录基线
  - 在 worktree 内执行 `pnpm install --frozen-lockfile`
  - 跑包级 `pnpm -C packages/dsh-cost-panel test` 与 `typecheck`，记录退出码与用例数
  - 可观察完成：两条命令的退出码与用例数落盘，作为后续零回归的对照数据
  - 本票为环境前置，不承接验收条目
  - _Requirements: —_

- [ ] 2. 端点规则
- [x] 2.1 新增端点规则并覆盖五套方案
  - 穷举分派五条规则：同域方案原样用通道地址、Command Code 用固定计费根、Open Design 用本地账户档案的计费地址、OpenRouter 缺地址时回落官方默认
  - 只有 Open Design 分支读取本地档案，其余方案对该读取器零调用
  - 缺失分支返回「无端点」，不抛错、不带尾斜杠、不返回空白串
  - 可观察完成：单测逐方案断言返回值；缺失分支返回空；非 Open Design 方案上「读取器零调用」有断言
  - _Boundary: BillingBaseResolver_
  - _Requirements: 1.1, 3.1, 4.3_

- [ ] 3. 读数装配
- [x] 3.1 端点解析先于凭据解析
  - 在读数入口调用规则，非空结果作为适配器上下文的地址
  - 为空时早返回「无端点」，不解析凭据、不发请求
  - 增加可注入的本地档案读取缝（默认读真实档案），超时与错误归一不变
  - 可观察完成：注入 `() => null` 时零请求且结果为「无端点」；注入 `{ apiUrl, controlKey }` 替身时按 `apiUrl` 发请求
  - _Boundary: BalanceRegistry_
  - _Requirements: 1.1, 4.1_

- [ ] 4. 集成、用例迁移与发版
- [x] 4.1 (P) 五套方案的端点路由、用例迁移、同源与错误分级
  - 用 fetch 捕获断言五条规则各自命中的 URL（三家新地址、同域两家原地址）
  - 401 → 未授权、404 → 读取失败、无端点 → 零请求，三者互不混淆
  - 同源断言：在临时 `AMR_HOME` 下写一份同时含 `apiUrl` 与 `controlKey` 的 `config.json`，走真实凭据链与真实 registry 取数，断言请求主机取自 `apiUrl`、鉴权头取自同一文件（做法照 `credential-chain.spec.ts:455`）
  - 迁移 `scheduler-instances.spec.ts`：openrouter 缺端点改为命中默认地址；其它方案仍为「无端点」且零请求
  - 复用既有四态并存用例（`scheduler-instances.spec.ts:296-349`）守护「单实例失败不拖累其它」，不新增
  - 迁移 `apply.spec.ts`：无发现结果时 deepseek / opencode-go 仍「无端点」，command-code / openrouter 落「无凭据」，open-design 在既有空 `AMR_HOME` 下恒「无端点」
  - 替身分两档：registry 级注入 `amrProfile`；route 级沿用 `AMR_HOME` 空临时目录，不为调度层新增接线口
  - 回归：`/state` 实例读数形状不变；实例 schema 与 client 面 diff 为空；缓存键仍按通道地址，复用既有四分量撞键用例不新写
  - 实例级：以 command-code 实例加注入凭据，刷新后 status 为 ok 且 `fetchedAt` 前进
  - 可观察完成：新增与迁移用例全绿，既有用例不红
  - _Boundary: 测试面 registry / scheduler / 路由_
  - _Depends: 3.1_
  - _Requirements: 1.2, 1.3, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 3.1, 3.2, 3.3, 4.1, 4.2, 5.2_

- [x] 4.2 (P) 限制登记
  - 限制文档改写端点表：固定计费根、自建中转不兼容、本地档案缺失时呈现为读取失败
  - 注明「上游变更时安全降级」由 4.1 的 404 用例承接
  - 可观察完成：三条登记就位
  - _Requirements: 5.1_

- [x] 4.3 版本 lockstep 至 v0.12.0
  - 五个点位逐处核对：`packages/dsh-cost-panel/package.json:3`、`src/version.ts:13`、`tests/version.spec.ts:27`、包 `README.md:3`、`docs/limits/cost-panel.md:3` 各命中 `0.12.0`
  - 沿革与白名单不动：`docs/limits/cost-panel.md:62`、根 `README.md` 的举例位、`历史计划归档`
  - 点位行号可能因前序任务改动位移，验收按符号定位（版本行、版本常量、断言），不硬抠行号
  - 可观察完成：五个点位逐处命中 `0.12.0`；沿革行保持原值；`packages/dsh-cost-panel` 内无旧版本残留
  - _Requirements: —_

- [ ] 5. 收尾三票
- [x] 5.1 全量套件与覆盖矩阵
  - 跑一次全量测试套件，输出落盘：首行给出 `RC` 与失败清单，末行为退出码
  - 逐条给出需求 ID 的实现位与测试位，列出未满足项
  - 跨任务一致性核对：同一契约在实现、测试、文档三处的表述无矛盾
  - 设计端到端对齐核对：design.md 的组件与契约在代码中均有落点
  - 可观察完成：`task-back/validate-full.md` 存在，结论为 `GO` / `NO-GO` / `MANUAL_VERIFY_REQUIRED` 之一，并点名全部未满足需求 ID
  - _Requirements: 1.1, 1.2, 1.3, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 3.1, 3.2, 3.3, 4.1, 4.2, 4.3, 5.1, 5.2_

- [x] 5.2 完成断言
  - 用例：`FEATURE_GO`
  - 新鲜证据：证据产生之后代码无改动；有改动则重跑后再判
  - 五项要件各附一线证据：全量套件结果、运行时冒烟、需求覆盖、跨任务集成、设计对齐
  - 可观察完成：断言结论落盘；`MANUAL_VERIFY_REQUIRED` 时写明缺哪个要件，不得以「测试通过」代替其余要件
  - _Requirements: 1.1, 1.2, 1.3, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 3.1, 3.2, 3.3, 4.1, 4.2, 4.3, 5.1, 5.2_

- [x] 5.3 证据落盘与复核
  - 证据文件首行给出 `RC` 与失败清单，末行为退出码
  - 确认 5.1、5.2 与逐任务评审读的是同一份证据，没有各跑一次
  - 可观察完成：证据路径写回 `spec.json` 或本文件末尾，且能按该路径复跑得到相同退出码
  - _Requirements: 1.1, 1.2, 1.3, 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 3.1, 3.2, 3.3, 4.1, 4.2, 4.3, 5.1, 5.2_

## 验证证据

- 特性级证据：`task-back/validate-full.md`（首行 `RC=0 ｜ 失败清单=无`，末行 `EXIT_CODE=0`；结论 `GO` / `VERIFIED`）
- 覆盖与设计对齐明细：`task-back/validate-matrix.md`（17 条需求矩阵，GAPS: 无）
- 5.1、5.2 与收尾门禁读的是同一份证据（`pnpm check:all` 一次 + `pnpm smoke` 一次），未各跑一次
- 证据对应代码状态：HEAD `19e68e54`，工作区干净；复跑方式见 `task-back/validate-full.md` 末节
