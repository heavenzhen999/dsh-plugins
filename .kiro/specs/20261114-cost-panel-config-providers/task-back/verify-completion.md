RC=0 ｜ 失败清单：无 ｜ 七项全文：`task-back/verify-completion.log`（首行 RC + 末行 `exit_code=0`）

# 11.2 完成断言 — 特性 `20261114-cost-panel-config-providers`

```md
## Verification Result
- STATUS: MANUAL_VERIFY_REQUIRED
- CLAIM_TYPE: FEATURE_GO
- CLAIM: 本 feature（cost-panel 多 provider 实例配置）可交付，走出 FEATURE_GO
- EVIDENCE: 七项全量门禁串行一跑（RC 全 0，4051 例全过）+ 五要件逐项核对（下表）
- GAPS: 运行时冒烟未取证 —— 本 worktree 无 `dsh` CLI，`pnpm smoke` 无法到达第一个可用状态
- NOTES: 在带 `dsh` CLI 的环境跑一次 `pnpm smoke` 得 RC=0，本结论当场改判 `FEATURE_GO`
```

**断言口径**：不是 `NOT_VERIFIED`（没有一条失败命令、没有一条过期证据、没有一条未满足需求、阻塞项 0），也不是 `FEATURE_GO`（`kiro-verify-completion` 的 FEATURE_GO 要件含「运行时冒烟启动结果，证明构建产物到达第一个可用状态」，这一件是**无法执行**而不是**通过**）。把未执行的检查记成通过就是拿空白冒充证据，故取 `MANUAL_VERIFY_REQUIRED`，且**唯一**缺件是运行时冒烟。

## A. 新鲜证据元信息（这次断言凭什么算「新鲜」）

| 项 | 值 |
| --- | --- |
| worktree | `.dsh/worktree/worktree/auto-50d60526`（全程只在此目录操作） |
| HEAD（门禁跑前） | `cc432184783e3f04b9f598a55492140c0ff71c44` |
| HEAD（门禁跑后） | `cc432184783e3f04b9f598a55492140c0ff71c44`（**逐字相同**） |
| `git status --porcelain -uall`（跑前） | 0 条（工作区干净） |
| `git status --porcelain -uall`（跑后） | 0 条（工作区干净） |
| 门禁跑的开始 / 结束 | `2026-11-17T17:09:45+08:00` / `2026-11-17T17:10:33+08:00`（wall-clock 48 s） |
| 复跑校验开始 / 结束 | `2026-11-17T17:12:48+08:00` / `2026-11-17T17:13:43+08:00`，HEAD 仍 `cc43218`、status 仍 0 条 |
| 本文件落盘后 | 只新增 `task-back/*.md` / `*.log` 与 `spec.json` 的 `evidence` 字段，**零代码改动、零 commit** |

判据成立：证据产生于「当前代码状态的最后一次改动之后」——跑前跑后 HEAD 同值、工作区跑前跑后均空，即门禁所跑的代码树 = 现有代码树。

## B. 五要件逐项核对（每项各附一线证据，不用「测试通过」代替其余）

| # | 要件 | 判定 | 一线证据（命令输出原文 / 文件行号） |
| --- | --- | --- | --- |
| 1 | 全量套件结果 | **满足** | `pnpm test` RC=0；9 个包 `Tests 4051 passed (4051)`、`Test Files … passed`，`failed`/`skipped` 命中 0 行。本 spec 所属包 `packages/dsh-cost-panel` = `Tests 1354 passed (1354)`（`Test Files 57 passed`）。复跑同一读数 4051 |
| 2 | 运行时冒烟 | **未取证（唯一缺件）** | `command -v dsh` → 无输出、rc=1（PATH 上无 CLI）；`pnpm smoke` → **RC=1**，原文三行：`$ node scripts/smoke.mjs` / `[dsh-plugins] 未找到 dsh CLI（ENOENT）。` / `本仓插件要求 dsh >=0.1.5-rc.1，请先装好 dsh CLI 再重跑。`（`ELIFECYCLE Command failed with exit code 1.`）。原件 `task-back/smoke-attempt.log` |
| 3 | 需求覆盖 | **满足** | `task-back/validate-full.md` §B 38 条矩阵：满足 **37** / 部分满足 **0** / 未满足 **0** / 不实现（已裁决）**1**（需求 2.7）/ 阻塞 **0**。抽 3 条 ID 自行 `grep` 复核，实现位与测试位**都真的在**：<br>· 需求 1.5 → `src/routes/shared/instance-ops.ts:185 export function defaultLabelFor(`；`tests/routes/shared/instance-label.spec.ts` 存在（`L1/L2` 命中 3 处）<br>· 需求 4.1 → `src/client/behaviors/instance-kind.ts:40 export function isInstanceBroken(`；`tests/routes/state-provider-candidates.spec.ts` 存在<br>· 需求 7.1 → `src/shared/protocol.ts:286 quota?: InstanceQuotaView`、`:227 export interface InstanceQuotaView {`；`tests/client/three-face-consistency.spec.tsx:473 it('C1 订阅窗口类…` |
| 4 | 跨任务集成 | **满足** | 抽 2 组跨票接缝，两端都在位：<br>· **9.1 → 10.1**：`src/client/index.ts:178 quotaOf: (instanceId) =>`（`:168` 注释「`quotaOf` 自 9.1 起**接线**」）→ 额度条 `src/client/components/panels/instance-strip-card.tsx:319` props 声明 / `:346` 解构消费；三面同值用例 `tests/client/three-face-consistency.spec.tsx:473`「C1 订阅窗口类：设置卡当前值列 / 额度条 / 详情段的窗口值逐字相同」、`:610`「C6 绝对金额类实例取数失败…三面同结论」<br>· **10.2 → 损坏态**：`src/client/components/settings/cost-panel-settings-card.tsx:418 providerCandidates={state.providerCandidates}`（`:415` 注释点名「缺这一行时 `isInstanceBroken` 恒走『候选面缺席』」）→ `src/client/components/settings/config-provider-card.tsx:232 const broken = isInstanceBroken(instance, providerCandidates)`；三态用例 `tests/client/components/settings/config-provider-card.spec.tsx:687`「C18b 判定函数三态：候选含该 provider = 不损坏；候选为空（host 空发现）= 损坏；他人 provider 不算」<br>另：恢复面 `tests/client/recovery-three-face.spec.tsx:389`「C1 只靠一次轮询恢复：三面同时脱离损坏态，且恢复路径没有任何写请求」 |
| 5 | 设计对齐 | **满足（附 2 处 design 文本过期，非阻塞）** | 抽 3 个 `design.md` 点名物的落点：<br>· `resolveInstanceCredential(instance, ctx)`（`design.md:159`）→ `src/behaviors/credentials.ts:476 export async function resolveInstanceCredential(`（另 `:451 resolveInstanceOwnCredential`）<br>· `ConfigProviderInstance{id,label,sourceProviderId,kind,credentialRef,thresholds}` 六字段（`design.md:152/184`）→ `src/shared/types.ts:311 export interface ConfigProviderInstance {`<br>· 19 条文案键（`design.md:264-266`）→ `src/client/i18n/index.ts:33 export const KEY =`；19 个键按 `[KEY.<key>]:` 形态在 `zh`(`:164`) / `en`(`:265`) 各命中 1 次（逐键校验 miss=0）<br>旁证：设计 token 真源镜像 `src/client/components/settings/cost-panel-settings-card.module.css` 中 `--dcp-*` 出现 155 次。过期表述两处见 `validate-full.md` §D 末段（`hover-group.tsx`、card props 的 `broken`/`onEdit`），属 design 文本自身矛盾，实现有据可依 |
| 6 | 阻塞任务 | **无** | `tasks.md` 除收尾票 11.1/11.2/11.3 外全勾；7.4 折叠态已由 2026-11-17 裁决移出本 spec（`docs/todo/20261117-cost-panel-strip-collapsed.md` 范围归属段），不再计入缺口 |

## C. 七项门禁读数（本次新鲜一跑）

| # | 命令 | RC | 关键读数 |
| --- | --- | --- | --- |
| 1 | `pnpm typecheck` | 0 | 仓级 `pnpm -r typecheck`，9 包逐个类型检查，末行 `Done`，零诊断输出 |
| 2 | `pnpm test` | 0 | 9 包共 `Tests 4051 passed (4051)`，0 failed / 0 skipped |
| 3 | `pnpm build` | 0 | 仓级 `pnpm -r build`，各包 `Build complete`（含 `lib/index.js` / `lib/client.js` 产物），末行 `Done` |
| 4 | `pnpm lint` | 0 | `oxlint --config .oxlintrc.json --format=unix --deny-warnings packages scripts` 无告警输出 |
| 5 | `pnpm fmt:check` | 0 | `All matched files use the correct format.`（614 files / 30ms） |
| 6 | `pnpm check:repo` | 0 | `check:repo通过（扫描 18 段 / 9 包（插件包 8 + 源码直出共享库 1））` |
| 7 | `pnpm check:standards` | 0 | `check:standards通过（19 个族登记）` |

失败清单：**无**。汇总 `RC=0`，与 `task-back/verify-completion.log` 首行一致，该文件末行为 `exit_code=0`。

## D. 与 `task-back/validate-full.md` 的关系（同一份证据 vs 各跑一次，写清）

先说结论：**五个要件里只有「门禁命令」重跑了一次，其余四项读的是同一份 `validate-full.md`，没有各跑一次。**

1. **需求覆盖、跨任务集成、设计对齐**（上表 3/4/5 项）：本次**不重跑**任何核对，直接引用 `validate-full.md` §B（38 条矩阵）、§C（5 组契约三面）、§D（19 项契约→落点）。本票只做抽查（3 条需求 ID + 2 组接缝 + 3 个 design 落点的 `grep`/`ls` 复核），复核结论与矩阵一致，未推翻任何一条。
2. **门禁命令**：`validate-full.md`（证据时刻 `2026-11-17T16:47`，日志 `task-back/validate-full.log`，末行 `退出码=0`）跑的是 **包级** 三项 + 仓级四项：
   - 包级：`pnpm -C packages/dsh-cost-panel typecheck|test|build`（读数 `Tests 1354 passed`）
   - 仓级：`pnpm lint|fmt:check|check:repo|check:standards`
   本票按 11.2「新鲜证据」要求重跑，形态改为**仓级七项**（`pnpm typecheck|test|build|lint|fmt:check|check:repo|check:standards`），即 typecheck/test/build 从「本包」扩到「全仓」——本次 4051 例**包含**上一次的 1354 例，读数更大而非更小，7 项 RC 全 0，与上一份结论一致，无冲突。
3. **为什么重跑不算「各跑一次」的重复计费**：`git diff --name-only 26eb15b cc43218` 只有 3 个文档（`validate-full.md`、`tasks.md`、`docs/todo/20261117-cost-panel-strip-collapsed.md`），**零源码改动**；工作区跑前跑后皆空。也就是说 16:47 那份证据与本次 17:09 的七项跑在**同一棵源码树**上。重跑的实际增量是「把范围从包级扩到仓级 + 满足 11.2 对新鲜性的成文要求」，不是把同一件事再买一遍——矩阵、集成、设计三项的核对成本没有重复支付。
4. **V1 / V2 / 逐任务评审读的是同一份**：三者读的都是 `validate-full.md` + `validate-full.log`；本次的 `verify-completion.log` 是 11.2 的门禁原始输出，与它们同源同树，不是第三套判据。

## E. 缺口与改判条件

| 缺口 | 内容 | 改判条件 |
| --- | --- | --- |
| **G1（唯一）** | 运行时冒烟未取证：本 worktree PATH 无 `dsh` CLI（`command -v dsh` rc=1），`pnpm smoke` RC=1 报 `[dsh-plugins] 未找到 dsh CLI（ENOENT）`，构建产物**没有**被执行到「第一个可用状态」（`scripts/smoke.mjs` 的 6 步：产物齐全 → 临时 profile → 挂 bundle → 组合校验 → boot 打印 URL → HTTP 可达，一步都没进入） | 在带 `dsh >=0.1.5-rc.1` 的环境、先 `pnpm -r build`，跑 `pnpm smoke` 得 **RC=0**（且输出 `零未激活条目` 与 `HTTP 可达`），则本文件 STATUS 当场改判 `FEATURE_GO`。与 `docs/limits/cost-panel.md:43` 登记的人工验收 `R-14` 同源 |

**不是缺口因此不列入**：需求 2.7（已裁决不实现，出处 `docs/limits/cost-panel.md:30`、`tasks.md:112`，2026-11-16 用户拍板）；7.4 折叠态（已移出本 spec）；design 两处过期表述（实现有据可依，非阻塞）。

## F. 11.3 证据落盘与复核

- 证据路径：`task-back/verify-completion.log`（首行 `RC=0 ｜ 失败清单：无`，末行 `exit_code=0`）；冒烟原件 `task-back/smoke-attempt.log`；复跑校验 `task-back/verify-completion-rerun.log`（同批七项命令再跑一遍：7 项 RC 全 0、HEAD 仍 `cc43218`、status 仍空、测试仍 4051 例，末行 `exit_code=0`）→ **按该路径复跑得到相同退出码**。
- 路径回写：已写入 `.kiro/specs/20261114-cost-panel-config-providers/spec.json` 的 `evidence` 数组（新增键）。
- 回写后再验：`spec.json` JSON 解析通过；写完后复跑 `pnpm check:repo`（RC=0，`扫描 18 段 / 9 包`）与 `pnpm check:standards`（RC=0，`19 个族登记`），未因新增 `evidence` 键破坏文档门禁。
- `.log` 不入版本库（`task-back/*.log` 命中 `.gitignore:15 *.log`，不 `git add`、不 `-f`），`.md` 与 `spec.json` 由控制器随 11.2/11.3 交接收口。
