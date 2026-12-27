---
VERDICT: APPROVED
TASK: 18.3 凭据链收敛为 provider 级单链
RC: 0（边界内两份用例 49/49 全绿）；全包 test RC=1（61 例红，逐条核实全在边界外）、typecheck RC=2（70 条，新增 20 / 消失 32，新增项全在边界外）
EVIDENCE: task-back/review-18.3.md（评审自跑；实现者 /tmp 日志仅作对照，未采信其数字）
---

## 评审结论

**APPROVED**。任务原文四项动作在边界内全部落地：provider 级单链改造成三来源按序短路、面板自有 `providers[p].apiKey` 整级退场（依赖面里已无 `config`）、两条实例级入口与三份旧用例文件均已消失、`credentials.spec.ts` 改写 + 新建 `provider-credential-source.spec.ts` 覆盖四项规定能力。可观察完成判据经评审自跑逐条成立。全包红点（61 例 / 70 条类型错误）**全部落在边界外**，且实现者已在回执中按 18.4 归属列表，符合 tasks.md:355 的分票验收口径。

### 一、机械检查（评审自跑）

| 项 | 结果 | 证据 |
| --- | --- | --- |
| 边界内用例 | **PASS** | `npx vitest run --maxWorkers=1 tests/behaviors/{credentials,provider-credential-source}.spec.ts` → RC=0，2 文件 / **49 例全绿** |
| 全包 test | RC=1（**不构成缺陷**） | 13 文件 / 61 例红、1378 例绿；放缓/基线对照见下节 |
| typecheck | RC=2（**不构成缺陷**） | 70 条；按「文件:行:错误码」与基线（stash 后重跑，82 条）逐条 comm：**新增 20 / 消失 32** |
| 边界内三文件类型错误 | **零** | `src/behaviors/credentials.ts`、`tests/behaviors/credentials.spec.ts`、`tests/behaviors/provider-credential-source.spec.ts` 均不在错误清单中 |
| TBD/TODO/FIXME/HACK/XXX | CLEAN | 三份改动文件零命中 |
| 硬编码密钥 | CLEAN | `sk-[A-Za-z0-9]{20,}` / `AKIA…` / `-----BEGIN` 零命中（测试内为 12–18 字符 fixture） |
| 静态检查 | PASS | `npx oxlint --config .oxlintrc.json --format=unix --deny-warnings <三份文件>` RC=0（**仓库根**执行）；`npx oxfmt --check` RC=0 |
| Boundary | WITHIN | 3 改（1 src + 2 tests）+ 3 删；`git status --porcelain -uall` 无其它源码改动 |
| RED 阶段 | **VERIFIED**（评审自跑复现） | 将 `credentials.ts` 换回 HEAD 版后跑两份新用例 → RC=1、**10 例红 / 39 例绿**，与实现者 `RED_PHASE_OUTPUT` 逐数一致；随后已恢复工作区（`git diff --stat` 与评审前一致，无 stash 残留） |

### 二、61 例红与 20 条新增类型错误是否全在边界外（逐条核实）

**类型错误新增 20 条**（`comm` 精确比对，非计数差）：

| 文件 | 条数 | 归属 |
| --- | --- | --- |
| `src/index.ts:34,35,37,261` | 4 | 18.4（包根导出与注入、构造点去 `config`） |
| `src/routes/state.ts:33` | 1 | 18.4（`isInstanceCredentialRef` 调用点） |
| `tests/behaviors/credential-chain.spec.ts:321,329,340,355,366,388` | 6 | 18.4（该文件归 18.4，tasks.md:379 明写） |
| `tests/routes/state-instances.spec.ts:23(×2) + 194,222,251,266,297,366,384` | 9 | 18.4（import 失败 + TS7006 连带） |

消失 32 条 = `credentials.ts` 2 条 TS2339 + 三份已删用例 30 条 TS2353，与回执一致。**新增项无一落在边界内。**

**61 例红**：13 个失败文件全部由同一条运行时根因链驱动——`src/routes/state.ts:196` 仍调用已删的 `isInstanceCredentialRef` → `TypeError: isInstanceCredentialRef is not a function`（10 处直击）→ `/state` 500（16 处 `GET /state 未返回 200` + 13 处 `expected 500 to be 200`）→ client 侧「槽位里没有额度条 / 设置卡没渲染出实例 / store 实例数为 0」等下游断言。该调用点属 18.4「状态视图的凭据标记派生（改读 provider 级解析）」，与 tasks.md:383 的 boundary 逐字对上。对照基线（18.2 收口）：4 例红 / 2 文件 → 现 61 例红 / 13 文件，**扩散部分全部是该单点 500 的下游**，不是边界内新增行为失败。

### 三、额外要核事项

**1. `isCredentialRefName` 保留依据（自跑核实）**

`grep -rn 'isCredentialRefName' packages/dsh-cost-panel`（排除 `lib/`）实测命中面：
- `src/behaviors/credentials.ts`：定义 1 处 + `credentialRef()` 内校验 1 处 + 注释 2 处；
- `tests/behaviors/credentials.spec.ts:18,66,73,77`：直接断言同形与合法/非法判据。

`tests/behaviors/config-providers-migration-matrix.spec.ts` **零命中**（`grep -c` 返回 0、exit 1）。任务原文「矩阵用例依赖它」的理由**确实已失真**——实现者判断正确，并已按就地改写纪律把该事实写进 `credentials.ts:46-49` 的注释，而非另加补丁段落。

保留是否合理：**合理，非死代码**。`credentialRef()` 是 `resolveViaSeam()` 的唯一入口，每次走缝必经 `isCredentialRefName`；它同时是本模块的公开出口并被自有单测钉住。删除它会连带删掉「非法 ref 名读作未设置、不抛错」这条失败口径的承载点。

**2. 失败口径是否仍成立**

- **不可解析返回统一结论**：`NO_CREDENTIAL` 单一常量（`{ref:null, value:null, source:'none', configured:false}`），三处兜底分支（无显式密钥 / 引用全未命中 / AMR 缺失或空白）全部返回它。
- **永不抛错**：`seamOf` / `settingsOf` / `safeAmrProfile` / `readSectionRaw` / `targetNode` / `readExplicitKey` / `resolveViaSeam` 七处各自 try；`onServiceAvailable` 回调抛错被吞；`runChain` 无外层 catch 亦无逃逸路径。用例覆盖 credentials 抛错、settings 抛错、AMR 抛错/返回 null/空白四类。
- **明文只进请求参数**：`value` 唯一消费点 `balance/registry.ts:92`（进请求鉴权）；`credential-state.ts:79-80` 取它只为 `maskSecret` 生成 `masked`，随即丢弃原值。
- **不回传不落盘**：`credentials.ts` 内零 `logger` / `console.` / `writeFile` / `JSON.stringify`；`/state` 下发的 `credential` 对象只有 `configured/source/writable/masked`，无明文字段。

四项均成立。

### 四、发现

1. **F1 · Important（上报项，非本票整改项）**｜`design.md` 208–251 的终态契约**没有落地，也没有票承接**：design 234-240 规定 `ProviderCredentialResolution = { state:'configured'; ref; source } | { state:'no-credentials' }` 与 `ProviderCredentialSource { namespace, route }`，而实现仍返回既有 `CredentialResolution { ref, value, source, configured }`（design 244 后置条件「**返回值不含凭据明文**」，实现恰恰以 `value` 作为明文出口）。该重写需同时改 `index.ts` / `state.ts` / `credential-state.ts` / `registry.ts` 四个消费点，全在 18.3 boundary 之外；而 tasks.md:383-389 的 18.4 只写「投影去掉凭据标记」「调用点切换」，**未写凭据解析返回形状去明文**。判为**不阻塞本票**（本票任务原文明确「失败口径不变」、boundary 不含消费点），但须由父控制器在派发 18.4 或修订 spec 时显式承接，否则 design 244 的安全后置条件将永久悬空。
2. **F2 · Suggestion**｜`src/behaviors/harness-providers.ts:125` 的注释「红线：cost-panel 全程不接触 key 值」在 18.3 之后已失真——本票新增 `readSectionRaw()` 以 `describe({ redactSecrets: false })` 主动读明文。两个读面的分工在 `credentials.ts:328-331` 已说明，但旧红线表述需在 20.3 / 21.1 文档收口时同步，否则仓内留存一条与实现相反的断言式注释。
3. **F3 · Suggestion**｜61 例红只给了根因与四类代表性症状，**未逐文件列清单**；而 18.4 的修复面比 18.2 收口时的预估显著扩大（2 文件 → 13 文件）。建议派发 18.4 时附本评审第二节的失败文件清单，避免其按旧预估排期。
4. **F4 · Suggestion**｜回执里的 lint 命令未标 cwd：包目录内**没有** `.oxlintrc.json`（实测 RC=1，`No such file or directory`），须在仓库根执行才得 RC=0。复现性瑕疵，不影响结论。
5. **F5 · FYI**｜实现者主动记录了任务原文理由失真（F3 复核），并按「就地改写」纪律覆写源注释而非另起补丁段落——与本仓写作纪律一致，无需整改。

### 五、一致性核对（requirements / design）

- **1.3**（候选三条件之「凭据可解析」）：`resolve(providerId)` 现按 provider 走单链，入口面已无实例参数，判据成立；候选表装配属 19.1，不在本票断言面。
- **1.12**（用户不必填写或确认凭据）：面板自有 `providers[p].apiKey` 整级退场，且 `CredentialResolverDeps` **无 `config` 键**；`credentials.spec.ts:215-235` 以 `as unknown` 强塞该字段后实测仍解析不到，并附编译期类型钉子。
- **2.7**（同 provider 多实例共用同一凭据）：`provider-credential-source.spec.ts:304-326` 断言连续两次 `resolve` 结果逐字相同且每周期现取（不缓存）。
- **5.7**（凭据不可解析 → 无数据态）：解析面统一返回 `source:'none' / configured:false`，无数据侧的呈现属 19.2/20.2。
- **design 218-222**（一条链三来源按序短路、面板自有密钥退场、实例不参与、出口唯一、不可解析统一结论）：逐条对上。**design 248-251 校验项**中「五家发现目标齐全」由 `provider-credential-source.spec.ts:85` 逐家钉住；「AMR 兜底只对 open-design」「面板自有 apiKey 不再生效」各有专测；「command-code 进候选」「凭据消失后不损坏」属 19.1/20.2，非本票断言范围。

### 六、一句话

边界内零红、RED 证据经复现、实例级入口与三份旧用例确有消失、失败口径四项俱全；全包红点经逐条 comm 证实全在边界外且已归属 18.4，唯 design 208–251 的终态契约需在 18.4 显式承接（F1，上报）。
