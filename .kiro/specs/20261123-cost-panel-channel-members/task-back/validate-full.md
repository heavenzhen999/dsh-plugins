RC=0 失败清单=无

# 特性级校验（tasks.md 7.1）

- feature: `20261123-cost-panel-channel-members`
- 校验时 HEAD: `28e8d61b`
- 结论：**GO**
- 失败清单：无（`pnpm check:all` 9/9 通过，`pnpm smoke` RC=0）
- 末行退出码：0

## 1. 机械校验

| 项 | 命令 | 结果 | 证据 |
| --- | --- | --- | --- |
| 全量门禁（9 项） | `pnpm check:all` | RC=0，9/9 通过 | `task-back/gate-all.log` |
| 单包套件 | `pnpm -C packages/dsh-cost-panel test` | 76 文件 / 1891 例全绿 | 同上（`test` 段） |
| 类型检查 | `pnpm typecheck`（全仓递归） | RC=0 | 同上（`typecheck` 段） |
| 构建 | `pnpm -r build`（8 包） | RC=0 | 同上（`build` 段） |
| 运行期冒烟 | `pnpm smoke` | RC=0：8 插件真 boot、roster 8 条目、零未激活条目、根路径 HTTP 303 | `task-back/smoke.log` |
| 残留标记 | `rg 'TBD|TODO|FIXME|HACK|XXX'` | 0 命中 | `task-back/verify-mechanical.md` |
| 硬编码密钥 | `rg` 四个赋值形态 | 12 命中全为测试替身/标识符，真值 0 | 同上 |

冒烟环境说明：PATH 上无 `dsh` 可执行，用 `deepseek-harness` checkout 的 dev CLI（0.2.2-rc.2）做临时 shim 驱动 `scripts/smoke.mjs`；插件产物为本仓 `pnpm -r build` 的 `lib/`，未替换。

## 2. 需求覆盖

`requirements.md` 五个需求、22 条验收标准：**22/22 满足，未满足项：无**。
逐条的实现位（文件 + 函数/分支）与测试位（spec + 用例名）见 `task-back/verify-coverage.md` §2；判定标准是「实现位真的做了 + 测试位会在该行为坏掉时变红」。

## 3. 四条 Revalidation Triggers 的承接

| # | 触发器（design.md:54-59） | 承接任务 | 落点 |
| --- | --- | --- | --- |
| 1 | `ConfigProviderInstance` 字段集合或语义变化 → `20261114-cost-panel-quota-router` 复核其读取与校验 | **6.3** | 实例形状放宽后下游读取/入参校验与注释对齐；`isProviderRowKey` 与旧 `PANEL_PROVIDERS.includes` 同表同义 |
| 2 | `InstanceQuotaStatus` 枚举变化 → 显示面（Sidebar 额度条、详情弹层）与 i18n 复核 | **5.1**（+ 7.1 收口） | 四态文案各自成文、互异；本轮 7.1 追加退役不可达值 `unsupported`，使闭集与 design 四态表一致 |
| 3 | `ModelCandidate.provider` 类型放宽 → 路由面板候选集变化，quota-router 门禁与工具入参复核 | **6.3** | `attachReasoningEfforts` 按 `group.id` 直配；`?provider=` 由「必属预置五家」放宽为「非空通道标识」；判定规则零改动 |
| 4 | 发现结果字段（`activeChannels`）形状变化 → host 与 client 全部损坏态判据复核 | **2.2**（形状）+ **4.2**（判据） | `isChannelDiscovered` 单一判据、候选/不可选/损坏态同源一次 `getActive()`；client 只读下发布尔 |

四条均有承接任务与落盘位置，无「无承接」项。

## 4. 跨任务一致性

`task-back/verify-coverage.md` §7 逐条核过五组共享契约，本轮整改后全部一致：

- `activeChannels` / `ChannelSnapshot`：实现、注释、用例三处同口径；
- `ConfigProviderInstance`（`sourceProviderId: ChannelId` + `kind: ReadingSchemeId`）：类型、schema、创建校验、迁移投影四处一致，且不再断言二者相等；
- `InstanceQuotaStatus`：整改后恰为 design 的 Error Handling 四态（`no-credentials` / `unauthorized` / `error` / `disabled`），不可达值已退役；
- `ProviderUnavailableView.reason`：两档（`account-credential` / `no-credentials`）在类型、`/state` 产出、client 白名单、i18n 两键、用例五处一致；
- 读数缓存键：`[channelId, scheme, baseUrl, dimension]` 四分量在唯一构造点、其注释、用例三处一致。

## 5. 设计端到端对齐

整改后 `design.md` 与实现逐项对齐：调度器契约块按实现签名重写；`ChannelBinding.baseUrl` 类型改 `string | null`；凭据解析形状按实现记为判别联合；`/state.activeChannels` 元素类型改 `ChannelSnapshot`；补记 `/refresh` 入参放宽；Modified Files 补齐 16 个漏登记文件。依赖方向无违规（唯一 `shared → behaviors` 为基线既有且无循环）。File Structure Plan 与实际文件布局一致。

## 6. 阻塞任务

`tasks.md` 内 `_Blocked:_` 条目：**零**。

## 7. 本轮整改（NO-GO → GO）

首轮特性级校验判 NO-GO，列出 9 项，逐项处置：

| 项 | 内容 | 处置 |
| --- | --- | --- |
| B1 | `/refresh` 入参放宽未在 design 声明 | 补记 design 的 This Spec Owns |
| B2 | 进度维度仍按通道名查以方案为键的旧行表（真缺陷） | 改按 `instance.kind` 取；补同方案双通道同维度用例 |
| B3 | `unsupported` 枚举残值（无生产者） | 退役该值及全部连带引用，闭集与 design 四态一致 |
| C1–C4 | design 契约块 / `baseUrl` 类型 / 凭据解析形状 / 元素类型名与实现不符 | design 按实现就地改写 |
| C5 | 两处陈旧注释仍称 400 `incompatible-kind` / `isCompatiblePair` | 就地改写为当前规则 |
| C6 | 包 README 与 `docs/limits` 仍写旧原因码与旧机制名 | 改为现状（版本号等 lockstep 点位零改动） |
| 注 161 | `optionNameOf` 回落无测试钉住 | 补判别断言（`deepseek-official` → `DeepSeek`），变异对照落 `fix-code.log` |
| File Structure | 16 个改动文件未登记 | 补进 design 的 Modified Files |

整改批次经独立评审两轮（第 1 轮驳回：design 两条描述归错、PIN 用例无判别力；第 2 轮驳回：门禁证据早于改动），补跑门禁后转 APPROVED。

## 8. 判定

**GO**。证据与本文件同批落盘，`gate-all.log` 与 `smoke.log` 的 mtime 均晚于最后一次源改动与最后一次提交。
