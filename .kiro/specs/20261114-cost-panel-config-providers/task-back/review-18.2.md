---
VERDICT: APPROVED
TASK: 18.2 值面、schema 与迁移去凭据字段
RC: 0（边界内三份用例 77/77 绿）；全包 test RC=1（4 例红，全边界外）、typecheck RC=2（82 条，全边界外）
EVIDENCE: task-back/review-18.2.md（评审自跑，非实现者报告数字）
---

## 评审结论

结论：**APPROVED**。本票在边界内完成了任务原文全部四项动作，可观察完成判据经自跑实测成立；全包 test 的 4 例红与 typecheck 的 82 条报错逐条核实**全部落在边界外**，且实现者已在回执中按 18.3 / 18.4 归属列成清单，符合 tasks.md:355 的分票验收口径。

### 一、机械检查（评审者自跑）

| 检查 | 命令 | 结果 |
| --- | --- | --- |
| 全包测试 | `pnpm -C packages/dsh-cost-panel test` | RC=1，63 文件 2 红、1431 例 4 红 → 明细见 §二 |
| 类型检查 | `pnpm -C packages/dsh-cost-panel typecheck` | RC=2，`grep -c 'error TS'` = **82** |
| 边界内三份用例 | `npx vitest run --maxWorkers=1 tests/behaviors/{config,config-providers-migration,config-providers-migration-matrix}.spec.ts` | **RC=0，3 文件 77 例全绿** |
| 静态检查 | `npx oxlint --config .oxlintrc.json`（仓根配置）× 六份改动文件 | 0 warnings / 0 errors |
| TBD/TODO/FIXME | 六份改动文件 `grep -cE` | 全 0 |
| 硬编码密钥 | 六份改动文件扫 `sk-[A-Za-z0-9]{16,}` / `ghp_` / `AKIA` / `BEGIN` | 0 命中（fixture 的 `sk-legacy-${id}` / `sk-mystery` 属合成值） |
| 边界 | `git status --porcelain -uall` | 6 个修改文件全在 `_Boundary:_` 内；2 个未跟踪文件见 §五 |
| RED 证据 | 读 `/tmp/impl-18.2-red.log` | VERIFIED：3 文件 16 例红，断言口径即本票新口径（键集 / 不含 `credentialRef`） |

### 二、82 条类型报错的边界归属（逐文件核对）

评审者按 `error TS` 行头去重取实际文件集，与实现者清单逐条比对，**一致**：

| 归属 | 文件（条数） | 小计 |
| --- | --- | --- |
| 18.3 凭据链 | `src/behaviors/credentials.ts`(2)、`tests/behaviors/credentials-instance.spec.ts`(16)、`credentials-instance-own.spec.ts`(7)、`state-instance-credentials.spec.ts`(7) | 32 |
| 18.4 装配面 | `src/routes/shared/instance-ops.ts`(3)、`src/routes/state.ts`(1)、`src/behaviors/balance-scheduler.ts`(1)、`tests/shared/types.spec.ts`(1)、`tests/routes/state-instances.spec.ts`(20)、`state-instance-broken.spec.ts`(3)、`instances.spec.ts`(4)、`instances-integration.spec.ts`(2)、`refresh-instances.spec.ts`(1)、`state-followup-integration.spec.ts`(1)、`shared/config-write.spec.ts`(1)、`shared/instance-label.spec.ts`(1)、`tests/behaviors/scheduler-instances.spec.ts`(1)、`scheduler-recovery.spec.ts`(3)、`tests/client/recovery-three-face.spec.tsx`(3)、`three-face-consistency.spec.tsx`(2)、`settings/add-instance-chain.spec.tsx`(1)、`settings/delete-chain.spec.tsx`(1) | 50 |
| **边界内** | `src/shared/types.ts`、`src/shared/config.ts`、`src/behaviors/config.ts`、三份 spec | **0** |

交叉验证：82 条报错的报错信息**全部**含 `credentialRef`（`grep -vc 'credentialRef'` = 0），即无第二条独立成因混入。

运行期 4 例红的归因亦全在边界外：`state-instance-credentials.spec.ts` R1/R2（18.3 明确删除该文件）、`instances-integration.spec.ts` 创建/更新（18.4 用例清单明列该文件）。边界内三份用例**零红**。

### 三、实现核实（不信报告，读码与实测）

1. **实例五键形状**：`ConfigProviderInstance` 现为 `id` / `label` / `sourceProviderId` / `kind` / `thresholds`，与 design.md:202 与 Logical Data Model（design.md:334-344）逐字一致；`instanceSchema` 必填面收敛为三键，`label` / `thresholds` 仍带默认。
2. **剥离点唯一且在值面**：`projectInstance()` 白名单投影，`migrateLegacyProviders()` 的两个分支（已持久化 / 旧行迁移）统一经它输出。评审者独立实测确认「schema 层不透传剥离」这一技术前提为真：构造带 `credentialRef: 'KEEP_ME'` 的实例过 `Config` schema，输出键集为 `[...五键, "credentialRef"]` 且值原样保留。故 **design.md:206「zod 未知键剥离语义」在当前栈上不可由 schema 承担**，剥离只能落在值面——实现者的判断成立，非自我开脱。
3. **旧明文密钥保留作判据**：`hasLegacyWrite()` 仍以 `apiKey` / `baseUrl` 非空白作为「该行当年被写入过」的第一判据（shared/config.ts），迁移分支不再搬它；`readProviderRow()` 仍只透传，未新增加密/解析。
4. **再持久化不含该键**：写面 `createConfigProvidersWriter` 整体覆盖 `configProviders` 键（`nextRaw['configProviders'] = payload`），payload 来自已投影值面，故旧键不可能随写回复活；空数组仍按「值」写入、不 `delete`（迁移闸门不被重开）。
5. **测试可证伪性**：三份用例的键集断言（`Object.keys(instance).sort() === 五键`）结合上条实测（schema 透传）构成可证伪链——删掉 `projectInstance` 的白名单，`credentialRef` 必然出现在键集里使断言红。序列化断言（`not.toContain('credentialRef')` / `sk-legacy-` / `legacy.example`）覆盖了「不落回新配置」；新增的「含旧键样例加载 → 可读可写 → 再持久化不含该键 → 写回再加载不复活」正对任务的可观察完成条款。
6. **边界审计**：`migrateLegacyProviders` 保持纯函数、零 routes 依赖，未把下游（投影、载荷、调度）行为推入上游；未新增跨边界耦合。

### 四、发现

- **F1（Important · 跨票跟踪，非本票缺陷）** `src/routes/state.ts:162` 投影仍下发 `credentialRef` 与 `credentialConfigured`，故任务原文「不经状态视图下发」在票内未达成。该文件属 18.4 边界（18.4 正文第一条即在投影与协议去这两项），且 355 行口径已裁定分票验收不假装能绿；实现者已列清单。**18.4 必须以「响应里实例字段集合不含任何凭据键」收口，否则 1.12 / 2.6 的界面保证不成立。**
- **F2（Important · 跨票跟踪）** `src/routes/shared/instance-ops.ts` 的 `patchFromBody` 对未声明键返回 `400 invalid-field`（第 269 行 `firstUnexpectedKey`），与 design.md:431 及 18.4 正文「带旧字段的载荷按未知键剥离语义忽略、**不报错**」相冲突；同一函数 279/305 行的 `credentialRef` 分支会把该键写回实例。18.4 需同时改判定语义与删分支，否则旧载荷被拒 400 / 旧键被写回。缓解事实见 F7。
- **F3（Suggestion）** tasks.md 内 18.3 行仍写「`isCredentialRefName` 助手保留：`config-providers-migration-matrix.spec.ts` 依赖它」，而本票已按任务原文把 matrix 断言改为「不含凭据键」、并移除该 import——该理由已失真（现只有 `credentials.spec.ts:65,72` 仍测它，而该文件在 18.3 改写面内）。建议父控制器在派发 18.3 时按实际状态裁定，勿据过时理由保留死助手。
- **F4（FYI）** design.md:206 以「zod 的未知键剥离语义」表述，实现为「schemastery 透传 + 值面白名单投影」。语义等价（未知键确被丢弃、不回写不下发），且已在 `behaviors/config.ts:150-158` 注释与回执中明示，不构成静默替换；建议 18.4 收口时把该句改为实现口径，避免后续据字面误判。
- **F5（FYI）** 回执的 lint 命令形态不可复现：`npx oxlint --config .oxlintrc.json` 在包目录下无该文件（评审实测报 `Failed to parse config … NotFound`）。用仓根配置对六文件实跑 = 0 warning / 0 error，结论成立。
- **F6（FYI）** `config.spec.ts` 新增的 schema 键集断言经 schemastery 内部结构（`.dict` / `.inner.dict`）。库升级改形状时 `instanceDict` 退化为 `{}` 会让 `toEqual([...])` 直接红（非静默通过），可接受；若想区分「内部结构变了」与「字段错了」，可加一条长度前置断言。
- **F7（FYI · 正面事实）** 值面白名单是写面失守时的兜底：即便 F2 的 PATCH 分支在 18.4 之前仍把 `credentialRef` 写回并落盘，下一次读入都会被 `projectInstance()` 剥离。故「任何界面都拿不到」的最终保证不依赖写面是否清理干净，单点剥离的选型是稳健的。

### 五、边界与残留

改动面恰为 6 文件（3 src + 3 tests），`git status --porcelain -uall` 无其它修改。两个未跟踪文件：`task-back/impl-18.2.md`（本票回执，按 kiro-heaven-custom 应随票提交）、`task-back/handoff-pause.md`（时间戳 20:50，早于本票回执，属上一轮 pause 遗留，不计入本票改动面）。未建提交、未改 `tasks.md`。

综上：边界内零红、可观察完成判据实测成立、RED 证据有效、82 条越界报错逐条落位并已归属下游票，**批准**。
