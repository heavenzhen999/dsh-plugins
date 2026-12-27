---
STATUS: READY_FOR_REVIEW
TASK: 18.3 凭据链收敛为 provider 级单链
RC: 0（边界内两份用例 49/49 全绿）；全包 test RC=1、typecheck RC=2（红点全在边界外，见「编译中断点增量」）
EVIDENCE: .kiro/specs/20261114-cost-panel-config-providers/task-back/impl-18.3.md
---

## 变更摘要

- `src/behaviors/credentials.ts`：删两条实例级入口（`resolveInstanceCredential` / `resolveInstanceOwnCredential`）、`isInstanceCredentialRef`、`readInstanceRef`、`CredentialSourceDeps` 与共享链 `runChain` 的实例分支；`CredentialResolverDeps` **去掉 `config`**（面板自有 `providers[p].apiKey` 整级退场，实现拿不到它也就不可能回落）。
- 单链改为「来源级短路」：来源一 = DSH 侧路由上的显式 `apiKey`（遍历该家**全部**发现目标）→ 来源二 = 路由上的 `apiKeyEnv` 引用（遍历全部目标、命中即停、同 ref 一周期只问一次缝）→ 来源三 = 本地 AMR 的 `prod.controlKey`（仅 `open-design`）。
- 新增 `readSectionRaw()`：显式密钥需要明文，读面显式要求 `describe({ redactSecrets: false })`；`harness-providers.ts` 的 `readSettingsNamespace`（脱敏读面）保持不变、仍只用于读 `apiKeyEnv`。
- `tests/behaviors/credentials.spec.ts` 改写：两级来源优先级与短路、面板自有密钥不再生效（含类型钉子 `'config' extends keyof CredentialResolverDeps` 为 never）、不缓存、失败口径。
- 新建 `tests/behaviors/provider-credential-source.spec.ts`：逐家发现目标表内容、逐家「只配别家则本家解析不到」、DeepSeek 两条目标顺序、仅 `describe()` 宿主的等价读面、短路三档（同路由 / 跨目标 / 跨来源）、AMR 门控（其余四家读取函数零调用）。
- 删除 `credentials-instance.spec.ts`、`credentials-instance-own.spec.ts`、`state-instance-credentials.spec.ts`（三份文件的断言对象已不存在）。
- `tests/behaviors/credential-chain.spec.ts` 未改（归 18.4）；仓库里另有一份既存的未跟踪文件 `task-back/handoff-pause.md`，非本票产物、未触碰。

## 编译中断点增量

相对 18.2 收口时的 82 条基线：**消失 32 条**（`credentials.ts` 2 条 TS2339 + 三份已删用例 30 条 TS2353），**新增 20 条**，当前共 70 条。新增项全部落在边界外：

| 文件:行 | 错误码 | 归属 |
| --- | --- | --- |
| `src/index.ts:34` / `:35` | TS2305 无导出成员 `resolveInstanceCredential` / `resolveInstanceOwnCredential` | 18.4（包根导出与注入） |
| `src/index.ts:37` | TS2724 无导出成员 `CredentialSourceDeps` | 18.4 |
| `src/index.ts:261` | TS2353 `'config' does not exist in type 'CredentialResolverDeps'` | 18.4（构造点去 `config`） |
| `src/routes/state.ts:33` | TS2305 无导出成员 `isInstanceCredentialRef` | 18.4（凭据标记派生改读 provider 级） |
| `tests/behaviors/credential-chain.spec.ts:321,329,340,355,366,388` | TS2353 同上（6 处 `config:` 传入） | 18.4（该文件归 18.4） |
| `tests/routes/state-instances.spec.ts:23` | TS2305 + TS2724（都指向已删的两个导出） | 18.4 |
| `tests/routes/state-instances.spec.ts:194,222,251,266,297,366,384` | TS7006 `Parameter 'r' implicitly has an 'any' type`（import 失败后的连带，非独立缺陷） | 18.4 |

运行期增量（同属边界外，归 18.4）：`src/routes/state.ts:196` 仍调用已删的 `isInstanceCredentialRef` → 运行时 `TypeError` → `/state` 500。全包 test 由 18.2 的「63 文件 / 4 例红」变为「61 文件 / 61 例红」，多出的红全是该 500 及其下游（`槽位里没有额度条`、`设置卡没渲染出实例`、`GET /state 未返回 200`、`/state 返回 500`）。这是「实例级入口整体退场」在下游消费点上的必然形态，与 tasks.md:355 同一口径；边界内零红。

## 证据明细

- **RED**：把 `src/behaviors/credentials.ts` 暂存回旧实现后跑两份新用例 → RC=1，2 文件、**10 例红 / 39 例绿**（`/tmp/impl-18.3-red.log`）。10 条红逐条对应本票要新增的能力：DSH 侧显式密钥、显式级高于引用级、面板自有密钥失效（2 条）、显式级在 credentials 缺失时仍可用、不缓存、`describe()` 宿主读面、同路由/跨目标/跨来源三处短路、AMR 前不外采。
- **GREEN（边界内）**：`npx vitest run --maxWorkers=1 tests/behaviors/{credentials,provider-credential-source}.spec.ts` → **RC=0，2 文件 / 49 例全绿**（`/tmp/impl-18.3-green1.log`）。
- **全包**：`pnpm -C packages/dsh-cost-panel test` → RC=1，**48/61 文件通过、1378/1439 例通过**，61 例红全在边界外（`/tmp/impl-18.3-test.log`）。对照基线（`/tmp/impl-18.3-baseline-test.log`，RC=1、61/63 文件、1427/1431 例）：基线红为 `state-instance-credentials`（本票删除）与 `instances-integration`（18.4）。
- **typecheck**：`pnpm -C packages/dsh-cost-panel typecheck` → RC=2，**70 条** TS 错误（`/tmp/impl-18.3-tc.log`）；基线 82 条（`/tmp/impl-18.3-tc-baseline.log`）。按「文件:行:错误码」逐条 comm 得：消失 32 / 新增 20，边界内三份文件（`credentials.ts`、`credentials.spec.ts`、`provider-credential-source.spec.ts`）**零错误**。
- **`isCredentialRefName` 的依据（评审 F3 复核）**：`grep -rn 'isCredentialRefName' packages/dsh-cost-panel`（含 `lib/` 构建产物）共 15 处，去掉 `lib/types/**` 4 处后的真实引用只有两处来源：① `src/behaviors/credentials.ts` 自身——定义 1 处 + `credentialRef()` 内 1 处（它是 `credentialRef` 的唯一前置校验，也是解析链每次走缝的必经判定）；② `tests/behaviors/credentials.spec.ts:15,65,72,76`——直接断言它与 DSH `REF_PATTERN` 同形、合法/非法名判据。**`config-providers-migration-matrix.spec.ts` 里零命中**，任务原文「矩阵用例依赖它」的理由在 18.2 落地后已失真：保留的真实依据是「本模块公开出口 + 解析链前置校验 + 自有单测」，与实例级入口无关。
- **Lint / 格式**：`npx oxlint --config .oxlintrc.json --format=unix --deny-warnings <三份文件>` → RC=0；`npx oxfmt --check <三份文件>` → RC=0。
- **改动面**：3 文件改动（1 src + 1 tests 改写 + 1 tests 新建）+ 3 文件删除，`git status --porcelain -uall` 无其它改动；未改 `tasks.md`、未建提交、三份改动文件无 `TBD`/`TODO`/`FIXME`。
