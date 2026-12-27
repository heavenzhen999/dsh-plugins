---
VERDICT: REJECTED
TASK: 22.1
EVIDENCE: task-back/impl-22.1.log
---

## 发现

### 已核实的实现面（非阻断，逐条对照 prompt 的六个核实点）

1. **发现表**（`src/behaviors/harness-providers.ts:173-183`）：`'open-design': []` 成立；表首注释（161-172 行）已改为「四家订阅通道各列目标（`open-design` 刻意留空）」，并写明 `amr-link`（模型网关）与 `amr-api`（计费接口，恒 401）两种钥匙不通用。**通过**。
2. **链首分岔**（`src/behaviors/credentials.ts:476-502`）：`runChain()` 第一行即 `if (providerId === 'open-design') return amrOnly(deps)`，在 `settingsOf` / `routesOf` 之前返回；`amrOnly()`（510-515 行）只读 `profiles.prod.controlKey`。是「链首分岔」，不是「先试 DSH 两级、失败再兜底」。**通过**。
3. **其余四家两族来源**：diff 显示来源一（显式 `apiKey`，485-488）与来源二（`apiKeyEnv`，491-499）两个循环的代码、顺序、`tried` 去重与短路均**一字未动**；仅把原来源三的 `if (providerId === 'open-design')` 块抽出为 `amrOnly()`，并让函数尾统一 `return { ...NO_CREDENTIAL }`。对四家而言该分支原本恒假，语义等价。**通过**。
4. **用例真的钉住「DSH 侧配了该家模型密钥仍取 `amr-profile`」**：
   - `tests/behaviors/credentials.spec.ts:156-178`：显式 `apiKey` 与 `apiKeyEnv` 同时配齐，断言 `source: 'amr-profile'`、`value` 为控制密钥、`seam.resolve` 零调用、`amrProfile` 调用 1 次。
   - `tests/behaviors/provider-credential-source.spec.ts:285-296`：同样配齐两级，断言 `amr-profile` 且凭据缝零调用。
   - 同文件 374-388 与 `credential-chain.spec.ts:375-396`：即便 `discoveryRoutes` 显式注入同名目标，仍取控制密钥——证明门控在**链上**而不只在表里。
   - 反转了原两条「DSH 命中时不再读本地档案」（原 346-370 行区间）。
   不只是改断言文本，行为面被反转钉住。**通过**。
5. **`docs/limits/cost-panel.md`**：仍是同一 bullet（第 30 行）内就地补例外，未新起条目。**通过**（但见 F1）。
6. **越界与占位**：`git diff -- packages/dsh-cost-panel` 只触及 `src/behaviors/{credentials,harness-providers}.ts` 与 `tests/behaviors` 下 5 个 spec，均在 `_Boundary` 内；`.kiro/specs/**` 的改动属规格侧真源修订（`design.md`/`requirements.md`/`spec.json`/`tasks.md`），非实现者越界产生。改动文件内 `TODO`/`FIXME`/`TBD`/`HACK`/`XXX` 零匹配；无硬编码密钥形态。

### 机械检查

- **测试**：读 `task-back/impl-22.1.log`（11:22:53 落盘）→ `Test Files 61 passed (61)`、`Tests 1383 passed (1383)`、`TEST_RC=0`；`TYPECHECK_RC=0`。证据新鲜性成立：源码最后改动 11:22:06、`docs/limits/cost-panel.md` 11:22:33，均早于测试启动 11:22:39 与落盘 11:22:53，其后无代码改动；未重复跑全量。
- **RED**：`task-back/impl-22.1.red.log`（11:22:06 落盘，测试启动 11:21:39）→ `Tests 11 failed | 1372 passed (1383)`、5 个 spec 文件失败，失败点正是本次改动的断言（`provider-credential-source.spec.ts:45` 的 `value` 比对等）。与本任务验收标准相关，非空壳。**VERIFIED**。

### F1（Important，边界内）— `docs/limits/cost-panel.md:30` 以错误的需求出处断言已被删除的语义

本次就地改写后的同一句仍写着：

> …**同一 provider 的多张实例共用同一份凭据、额度结论相同（需求 2.7）**。

而同一次修订已把 `requirements.md` 2.7 改写为（第 44 行）：

> 成本面板**不得对同一 provider 下多张实例的读数数值关系作任何约定**：…读数是否相同取决于凭据是否同源，**不属显示一致性**。

即文档把「额度结论相同」标为需求 2.7 的要求，而 2.7 现在明文禁止作此约定。`docs/limits/cost-panel.md` 在 22.1 的 `_Boundary` 内，且该句正是本任务「就地改写」的那一行——任务卡要求补该家例外时应当同步这个已被推翻的引用，否则同一修订在文档面留一条反向口径。

### F2（Important，规格真源，需控制器裁决）— `design.md` 内部两套口径并存

- 组件节 `### 凭据解析（behaviors/credentials.ts）`（214、218、245、250 行）已是新口径（族分岔、`open-design` 不入表）。
- 但 `## System Flows` 的 `### 凭据解析`（168、169 行）仍是旧口径：「按 `providerId` 走**三级链**……本地 AMR（仅 `open-design`）」与「路由发现表 `PANEL_DISCOVERY_ROUTES` **五家齐全**……`open-design`（`llm-pi-ai.providers.<同名键>`）」；第 171 行仍写「因此额度结论**必然相同**（2.7）」。
- 第 7 行同义（「同一 provider 的多张实例共用一份凭据、额度结论相同」）。

两份口径对同一张表给出相反内容（五家含 `open-design` vs 该家为空），评审无法从 design 判定唯一权威 → 按协议上报，不糊过去。实现选择的是组件节口径（与 requirements 1.3/1.12 一致），但真源不自洽属必须闭合项。

### F3（Important，规格真源，需控制器裁决）— `spec.json` 的 claim 与落点不符

`spec.json` 新增 approvals 条目声称「**删除 20.1 的跨实例数值相等断言**」，但：

- `tasks.md:421-427` 的 20.1 仍写「彼此逐字相同」「两张同 provider 实例读数逐字相等」；
- `tests/client/three-face-consistency.spec.tsx:786` 的 D1 仍断言 `expect(settingsB).toEqual(settingsA)`、`expect(dialogB).toEqual(dialogA)`。

声称已删而实际未删，且 20.1 的 `_Requirements: 2.7` 已与新 2.7 冲突。二者择一：真删，或更正 claim 文本。

### F4（Suggestion）— 残留旧措辞

- `credentials.spec.ts:8` 文件头仍称「**AMR 兜底**与逐家发现目标……」，与「唯一来源、不是兜底」相反。
- `credential-chain.spec.ts:294、318` 的节标题仍为「凭据链第三级」，可读作三级链残留。

### F5（Suggestion）— `spec.json` 的 `updated_at` 倒退

由 `2026-11-19T06:10:00Z` 改为 `2026-11-19T03:20:00Z`（更早），与本次修订时间不符，易误导「新鲜证据」判断。

## 整改（REMEDIATION）

1. **必须**：`docs/limits/cost-panel.md:30` 把「同一 provider 的多张实例共用同一份凭据、额度结论相同（需求 2.7）」改为与新 2.7 一致——删除「额度结论相同」的需求归属（可改为「各自按该 provider 当前的凭据取数，读数是否相同不作约定」），或改引实际承载该口径的需求号（如 7.1 三面一致性）。
2. **必须（控制器侧）**：`design.md` 的 `## System Flows › ### 凭据解析`（168-169 行）与第 7、171 行同步为族分岔口径，或显式标注为历史段并指向组件节；消除「五家齐全含 `open-design`」与「该家空数组」并存。
3. **必须（控制器侧）**：`spec.json` claim 与 20.1 落点对齐——要么真删 `three-face-consistency.spec.tsx` D1 的跨实例相等断言并改 `tasks.md` 20.1 文本，要么更正 claim。
4. **建议**：`credentials.spec.ts:8`、`credential-chain.spec.ts` 节标题的「兜底」「第三级」措辞同步为「唯一来源」；`spec.json` 的 `updated_at` 回填为本次修订实际时间。

整改 1 落在本任务边界内，可直接执行；整改 2、3 在 `.kiro/specs/**`，需控制器裁决后实施。整改 1–3 完成后无需重跑全量——无源码改动时按 kiro-heaven-custom「不计入轮次的重跑」处理。
