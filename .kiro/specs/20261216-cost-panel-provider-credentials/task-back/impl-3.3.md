---
STATUS: DONE
TASK: 3.3
RC: 0
EVIDENCE: task-back/impl-3.3.md
---

# impl-3.3 · 重写凭据解析与投影测试

## 变更摘要

只改四个凭据测试文件（`git status` 仅这四项 `M`，未触碰 `src/**`、`routes/**`、`apply.spec.ts`、`tasks.md`，未创建提交）：

- `packages/dsh-cost-panel/tests/behaviors/credentials.spec.ts`（36 用例）——单链单元面：引用名语法（保留）；按 `credentialRefOf` 取引用、经 `credentials.resolve` 取值（来源随引用透传 / 空白来源回落 `discovered` / 值 trim）；未配置、无值对象、空白值、`resolve` 抛错、服务缺席 / getter 抛错 / 方法缺失、非法引用名（不触达宿主）、`credentialRefOf` 缺失 / 抛错 / 非字符串，一律 `no-credentials` 且不抛；结论面无明文（键集合固定）、`withSecret` 明文只在回调参数、消费回调抛错向上传播；不缓存（同一 resolver 读到轮换值、每周期各问一次）；就绪一次性回调（就绪即触发、幂等、`probeReadiness` 语义、服务缺席不触发、延迟挂载补一次、getter 抛错后恢复、钩子抛错被吞、就绪与是否命中解耦）；依赖面无 `settings` / `config` 键、塞入设置读面也不改变结论。
- `packages/dsh-cost-panel/tests/behaviors/credentials-by-channel.spec.ts`（15 用例）——按通道驱动：两条自建通道各用自身引用（不串用）、未登记通道名同样可解析、本通道无引用不借用、账号类通道无引用即无凭据且不触达宿主、映射按通道标识取用；Open Design 只认 AMR（宿主引用映射与宿主 `resolve` 均不被调用、AMR 缺失不回落、空白控制密钥、读取抛错、其余四家 AMR 零调用）；出口无明文；依赖面无「通道 → 预置凭据目标」硬编码表（类型钉子）。
- `packages/dsh-cost-panel/tests/behaviors/credential-chain.spec.ts`（21 用例）——链语义：引用 → 宿主取值、来源随引用透传、每周期一次、宿主无该引用 / 非法引用 / 宿主抛错（均不回落 AMR 或设置）、设置读面注入不改变结论；AMR 唯一来源（命中 `amr-profile` / `ref: null` / 档案每次读一次、缺失不回落、读取抛错、其余通道零调用）；真实 `readAmrProfile`（`AMR_HOME` 指向临时目录：prod 命中、缺文件、空白控制密钥、非 JSON / 缺 prod / 原始值）；无凭据语义（全缺席不抛、`withSecret` 仍执行回调并传入统一结论、`resolve` 与 `withSecret` 一致、延迟挂载恢复且不缓存负结果）。
- `packages/dsh-cost-panel/tests/behaviors/provider-credential-source.spec.ts`（23 用例）——按 design「File Structure Plan」从解析器来源面改写为 `CredentialStateReader` 只读投影面：`configured/source/masked/writable` 逐项透传且 `describe` 收到通道自身引用；掩码缺失（env 来源）→ `null`；`writable` 未声明 → `false`；`source` 缺失 / 空串 → 无该键；`masked` 非字符串 → `null`（面板不补掩码）；描述缺失 / 未配置 / 抛错 / `describe` 未实现 / 服务缺席 / getter 抛错 / `credentialRefOf` 抛错一律未配置常量且 `refresh` 不抛；最小描述 → 「已配置、无来源、空掩码、不可写」；Open Design 投影 `{configured: true, source: 'amr-profile', masked: null, writable: false}`（不调用 `describe` / `credentialRefOf` / `withSecret`，解析器抛错降级）；出口无明文字段且宿主引用通道从不上解析器取值；`get` / `peek` / `refresh` 快照语义（`peek` 未刷新为未配置、`get` 不写快照、`refresh` 现取覆盖、按通道隔离、延迟挂载恢复）。

其余改动要点：全部夹具改由 `tests/stubs/host-services.ts` 驱动（`createCredentialsStub` 的 `resolve`/`describe`/`omit`/`throws`、`serviceGetter` / `absentServiceGetter` / `throwingServiceGetter`、`placeholderSecret`），仅保留三个各文件内的小助手（`refMapOf`、可变 getter、投影用的解析器 spy）。已删除：本地掩码函数的全部测试（不再出现对该导出的任何调用、导出或缺失断言）、显式 `apiKey` 优先级断言（该生产路径已删除）、`settings.yaml` 夹具、形如真实密钥的明文夹具——现在所有凭据值都是 `placeholderSecret(...)` 生成的占位值，掩码夹具用 `stub-mask:***`。

**交接（覆盖不可丢）**：`credential-chain.spec.ts` 原含经 `apply()` 真装配的集成用例（自定义 ref 走 Bearer、首帧 `/state` 的 configured/masked/usable、仅 `describe` 读面的发现、真实 AMR 两跳 Bearer、AMR 缺失零请求）。design 把该文件定位为「引用解析 + AMR + 无凭据」，且组合根接线属 4.1，故这些 apply 级用例改由 4.2（`apply.spec.ts`）承接，语义清单见上；本任务未删减任何凭据/投影语义断言，也未改 `apply.spec.ts`。

## 证据明细

1. **RED → GREEN**：重写前跑定向命令 `RC=1`，`Test Files 4 failed (4)`、`Tests 32 failed | 38 passed (70)`（旧断言期待本地掩码 `sk-1***cdef`、显式 `apiKey` 优先、`settings` 路由；实得未配置常量或宿主描述形态）。重写后 `RC=0`，`Test Files 4 passed (4)`、`Tests 95 passed (95)`（36 / 15 / 21 / 23）。
2. **定向验证**（`pnpm -C packages/dsh-cost-panel exec vitest run <四个文件> --maxWorkers=1`）：`RC=0`，全绿。
3. **全包**（`pnpm -C packages/dsh-cost-panel test`）：`RC=1`，`Test Files 4 failed | 81 passed (85)`、`Tests 6 failed | 1871 passed (1877)`——四个凭据文件在包内全绿，失败面全在边界外：`apply.spec.ts` 3 例（旧 `settings.yaml` 装配，承接 4.1/4.2）、`channel-members-e2e.spec.ts` 3 例（经 `apply()` 的发现/候选，承接 4.1/4.2）、`routes/state-provider-candidates.spec.ts` 与 `routes/state-provider-unavailable.spec.ts`（导入已删除的 `parseHarnessSettings`，承接 5.1）。
4. **类型检查**（`pnpm -C packages/dsh-cost-panel typecheck`）：`RC=2`，共 5 处错误——`src/index.ts` 3 处（`SettingsReader` 导入、旧 `settings` 依赖、`credentials` 未按 getter 传入 → 4.1）＋两个 routes 测试各 1 处（`parseHarnessSettings` → 5.1）；按文件名过滤，本任务四个文件 0 处错误。
5. **残留扫描**：`rg -n "maskSecret|settings\.yaml|redactSecrets: false" <四个文件>` → `RC=1`、0 行命中；`rg "sk-[A-Za-z0-9]"` 同样 0 行（无明文形态夹具）。边界外仍存的同类残留（归 5.1 收口）：`apply.spec.ts:674,676`、`harness-providers.spec.ts:306`（`settings.yaml` 夹具）、`quota.spec.ts:341`（用例标题措辞）；`src/**` 内的命中为注释 / 类型注释历史表述，按 design 豁免口径处理。
6. **静态检查**：四个文件 `oxlint --deny-warnings` `RC=0`；`oxfmt --check` 初次 4 文件待格式化，`oxfmt` 就地规范化后 `RC=0`，随后重跑定向套件仍 `RC=0`。
7. **规格一致性**：逐条对照 design 的 `#### CredentialResolver`（引用只来自 `credentialRefOf`、宿主 `source` 透传/回落、失败归一、就绪一次性）、`#### CredentialStateReader`（四字段透传、掩码真源只取宿主、未配置常量、Open Design 定值、惰性 getter）、`## Security Considerations`（出口无明文、无本地掩码、非法引用不问宿主）与 `## Testing Strategy`（凭据解析 / 只读投影两组用例清单）——实现行为与条文逐项吻合，未发现生产缺陷，故无 BLOCKED / 越界修改。
8. **需求覆盖**：2.1（只经宿主服务取值）、2.2（描述驱动投影）、2.3（缺失/未配置降级）、2.4（AMR 唯一来源与宿主引用隔离）、2.5（引用名按非敏感信息处理）、2.6（日志/输出无明文）、3.3（服务延迟挂载恢复）、3.4（服务缺席可观测降级）、4.5（投影形状与未配置常量不变）、5.2（桩驱动、夹具无明文）。
9. **原始输出**：`.kiro/specs/20261216-cost-panel-provider-credentials/task-back/impl-3.3.log`（RED / 定向 / 全包 / typecheck / 残留 / lint+fmt 各段与退出码）。
