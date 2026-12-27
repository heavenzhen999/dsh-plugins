---
STATUS: DONE
VERDICT: APPROVED
TASK: 3.2 三包版本号收口（含机制表述同步）
RC: 0
EVIDENCE: task-back/review-3.2.md
---

# 任务 3.2 评审回执

评审对象：任务 3.2「三包版本号收口」，实现回执 `task-back/impl-3.2.md`。
证据来源：自跑命令 + 自 `grep`/`git diff` 读数，实现者回执只作线索、不作证据。
变异纪律：`cp → 改 → 跑 → cp 回 → md5 比对`，未对未提交改动使用 `git checkout --`。

## 裁决

`APPROVED`。五处取值、第六断言点、根 README 卡头举例、沿革表述、边界与机械项全部实测成立；
机制表述已就地改且旧口径在三个包说明里零命中。唯一残余（根 `README.md:111` 跨包机制句）经核对
落在需求 13.1 / design:179 划定的本票范围之外，列为**承接**项并给出落点；无阻断项。

## 1. 机械读数（自跑）

| 项 | 命令 | 读数 | 判 |
| --- | --- | --- | --- |
| cost-panel 测试 | `pnpm -C packages/dsh-cost-panel test` | 81 files / 2040 passed，RC=0 | 与基线一致 |
| open-design 测试 | `pnpm -C packages/dsh-open-design-mcp test` | 24 files / 296 passed，RC=0 | 与基线一致 |
| session 测试 | `pnpm -C packages/dsh-session-notification test` | 16 files / 239 passed，RC=0 | 与基线一致 |
| typecheck ×3 | `pnpm -C packages/<pkg> typecheck` | 三个 RC=0 | PASS |
| 格式 | `pnpm exec oxfmt --check packages/{三包}` | `All matched files use the correct format.` 280 files，RC=0 | PASS |
| 版本 lockstep 门 | `pnpm check:repo`（附加取证） | RC=1，54 处；**`R-2-CM-DEP-2` 命中 0** | 版本面 PASS，见下注 |
| 聚焦 / 跳过 / 待办 | `grep -rn '.only(\|.skip(\|it.todo\|describe.skip\|test.skip'` 三包 `tests/` | 0 | CLEAN |
| 占位标记 | 对全部改动文件 `grep -n 'TBD\|TODO\|FIXME\|HACK\|XXX'` | 0 | CLEAN |
| 密钥形态 | 对改动文件 `grep -niE 'sk-[a-z0-9]{16,}\|api[_-]?key\s*[:=]\|bearer\s+[a-z0-9]{20,}\|AKIA…'` | 0 | CLEAN |

注（`check:repo` RC=1 的归属）：54 处分属 `R-1-CL-I18N-2`(30)、`R-2-CM-SHARE-4`(10)、`R-1-CM-DOC-6`(6)、
`R-2-CM-SHARE-1`(4)、`R-1-CM-TEST-6`(2)、`R-1-CM-TEST-7`(1)、`R-1-CM-DOC-4`(1)，命中文件全部是
并行任务（1.6/1.7/2.1/2.2/2.5）在改的 `src/client/**` 与 `tests/**`、以及共享包 README，**无一条落在本票
17 个改动文件上**；本票相关的 `R-2-CM-DEP-2` 为 0。即：红不是本票引入的，也不是本票该修的。
（按指令未跑根级 `pnpm test` / `check:all`；`check:repo` 是本票 lockstep 条款的唯一机械判据所在，属必要取证。）

## 2. 三包 × 五处 取值核对（自 `grep -n`）

| 包 | `package.json:3` | `src/version.ts` | `tests/version.spec.ts` | 包 `README.md:3` | `docs/limits/<短名>.md:3` |
| --- | --- | --- | --- | --- | --- |
| dsh-cost-panel | `"version": "0.13.0"` | `definePluginVersion(PLUGIN_NAME, '0.13.0')`（:13） | `toBe('0.13.0')`（:27） | `> 当前版本：**v0.13.0**` | `> 对应当前版本：**v0.13.0**` |
| dsh-open-design-mcp | `"version": "0.2.0"` | `…'0.2.0'`（:20；:19 注释同值） | `toBe('0.2.0')`（:35）+ `toContain('v0.2.0')`（:41 README / :47 limits） | `> 当前版本：**v0.2.0**` | `> 对应当前版本：**v0.2.0**` |
| dsh-session-notification | `"version": "0.8.0"` | `…'0.8.0'`（:13） | `toBe('0.8.0')`（:27） | `> 当前版本：**v0.8.0**` | `> 对应当前版本：**v0.8.0**` |

第六位（根 `README.md` 卡头举例，仅 cost-panel 一位）：`:134` `…（例：`费用面板（CostPanel）v0.13.0`）…` ✓
第七位（session 附加断言点）：`tests/package-assets.spec.ts:25` 用例名 + `:26` `expect(pkg.version).toBe('0.8.0')` ✓
（与控制器定档 0.13.0 / 0.2.0 / 0.8.0 逐字一致；`v` 前缀是文档惯例，数值段同值。）

**五处之外有无漏点**：三包测试树内版本字面量穷举（`grep -rn '0.13.0|0.2.0|0.8.0|v0.13.0|v0.2.0|v0.8.0'`）
只落在 `version.spec.ts`（三包）+ `package-assets.spec.ts`（session）；`PLUGIN_VERSION` 的另两处消费
（cost-panel `account.ts:54` 上报、session `voice-cache.ts:29` 缓存击穿参数）不含硬编码断言。
⇒ 无第三处漏改。cost-panel 的 `store.spec.ts` / `client-inject.spec.ts` 里的 `v0.2.0` 是数据桥 schema 刻度，
非包版本，未随之改动是对的。

## 3. 变异自证表（判别力）

| # | 变异 | 期望 | 实测 | 复原 |
| --- | --- | --- | --- | --- |
| M1 | cost-panel `src/version.ts` → `'0.12.0'` | 红 | `2 failed / 2038 passed`（helper 一致性 + 字面量回归） | md5 一致 |
| M2 | open-design `src/version.ts` → `'0.1.0'` | 红 | `2 failed / 294 passed` | md5 一致 |
| M3 | session `src/version.ts` → `'0.7.2'` | 红 | `2 failed / 237 passed` | md5 一致 |
| M4 | session `package.json:3` → `0.7.2` | 第六点红 | `2 failed`：`package-assets.spec.ts` 的 `package.json.version` 用例 + `version.spec` helper | md5 一致 |
| M5 | open-design `README.md:3` → `v0.1.0` | 红 | `1 failed`（README blockquote 用例） | md5 一致 |
| M6 | `docs/limits/open-design-mcp.md:3` → `v0.1.0` | 红 | `1 failed`（limits blockquote 用例） | md5 一致 |
| M7 | cost-panel `README.md:3` → `v0.12.0` | 包级红？ | 包级 `3 passed`（无包内守卫）**但** `check:repo` 报 `R-2-CM-DEP-2: README 的版本 blockquote 与 0.13.0 不一致` | md5 一致 |
| M8 | cost-panel README `:8`/`:77`/`:79-80` 旧口径写回（「Heaven 插件」Tab / 自有 list 子槽 / order=70） | 有无判据？ | `81 files / 2040 passed`，无任何红 | md5 一致 |
| M9 | session README `:6` 旧口径写回（聚合页 + 自有子槽 + order） | 有无判据？ | `16 files / 239 passed`，无任何红 | md5 一致 |

复原后复跑基线：81/2040、24/296、16/239 全绿（RC=0），与量产读数逐字一致。
结论：版本断言**有判别力**（M1–M6）；三包 README/limits 的版本点由规则面 `R-2-CM-DEP-2` 兜住（M7，
条款原文见 `docs/standards/2-common-包间依赖矩阵.md:52` 的负例复验记录）；**文档机制措辞无任何自动判据**
（M8/M9），属人工核对项——本评审已逐句对照登记（见 §5）。

## 4. 沿革表述核对（未被改写）

- `packages/dsh-session-notification/README.md`：`:33` 「v0.1.0 升级注意 / v0.2.0 起」、`:35` v0.2.0→v0.3.0、
  `:37` v0.3.0→v0.4.0、`:39` v0.5.1→v0.5.2、`:41` v0.5.2→v0.6.0、`:43` v0.6.0→v0.7.0、`:134` 「v0.4.0 起」、
  `:136` 「v0.2.0 下线」——全部原样（`git diff` 未触及这些行）。
- `packages/dsh-cost-panel/README.md`：`:105` v0.4.0 移除、`:134` v0.10.0 之前、`:193` v0.7.0 移除、
  `:202` v0.4.0 口径——原样。
- `docs/limits/cost-panel.md`：`:62` 「v0.8.1 起 / v0.9.0 改口径 / v0.11.0 起」及 `:46–:61` 的 v0.8.0/v0.8.1
  条目原样；`docs/limits/session-notification.md:15` 「取自 v0.2.0…实测」原样。
- session `README.md:124` 的配置片段首行注释 `v0.7.2 → v0.8.0`：属**当前态示例**（不是「起 / 实测」），
  与 `dsh-open-in-editor` README 同类注释的点位惯例一致 ⇒ 接受，不计为沿革改写。

## 5. 机制表述核对（就地改，非新增段）

| 位置 | 判 |
| --- | --- |
| cost-panel `README.md:8`（开头段） | 句内替换：「设置页本仓「Heaven 插件」Tab」→「本包配置页（宿主按包配置槽 `plugins.bundle.config`）」。无新增段 |
| cost-panel `README.md:77`（小节标题） | 「设置卡（本仓「Heaven 插件」Tab）」→「设置卡（宿主按包配置槽）」 |
| cost-panel `README.md:79-80`（注册点条目） | 两行原条目 → 两行新条目（「自有 list 子槽 / 聚合 Tab / order=70」全删，改为按包槽 + 不写 order + 按 profile 条目 id 取数） |
| session `README.md:6` | 整句替换，两段旧叙述并置留下的病句随之消除；无第二段解释存活 |
| open-design `README.md` | 本票 diff 只 `:3`；`:6`、`:26-29`、`:68` 的机制段已由任务 2.5 就地改（同 worktree 未提交），旧口径零命中 |
| 旧口径残留检查 | 三包 README 内 `自有 list 子槽 / 聚合 Tab / heaven.plugins.settings.item` **零命中**；`order` 仅出现在新句「包内不写 order」 |
| 事实核对 | 新句与 `packages/dsh-cost-panel/src/client/components/settings/register.ts` 模块头契约逐条相符（槽 key 逐字等于包名、注册项不带 `order`/`priority`、取数用配置命名空间 NS = profile 条目 id），非凭记忆编写 |
| 判据状态 | 无（M8/M9 变异全绿）⇒ 条款面机制措辞为人工核对项，已按上表逐句核对，不作为自动门 |

## 6. 实现者五条 CONCERNS 的判断

- **③ `docs/limits` 三处「注册点」保持原样——判断正确**。工作区 `AGENTS.md` 把 `docs/limits/**` 计入规则面，
  规则面改动须单独立项、不与版本发布同 spec/同提交；本票只取「版本 blockquote」这一数据位（它由
  `R-2-CM-DEP-2` 判定，不属条款改写）。`tasks.md` 4.5 的待裁定文本亦已把该改写登记为「需用户裁定」。
  残余点位复核**准确且已列清**（自 `grep -rn '自有子槽|自有 list 子槽|聚合 Tab|席位'`）：
  `docs/limits/cost-panel.md:11`、`:53`；`docs/limits/open-design-mcp.md:19`、`:25`；
  `docs/limits/session-notification.md:24`。未被列出者亦正确排除：`docs/limits/cost-panel.md:70` 的
  `order = 100` 是侧栏槽序、非设置卡注册点。
- **④ 根 `README.md:111` 跨包机制句——判为不属本票漏改**。依据：需求 13.1 明写「根 `README.md` **只在
  卡头举例处有一位**，另两个包在该文件没有展示位」，design:179 与 design:266 同口径；`tasks.md` 3.2 的
  「卡头举例所在的机制句」在该文件里指 `:133-134` 那句（只规定卡头 = 展示名 + 版本号，取词来源交代在
  `:135-137`），其中不含任何注册点叙述，可改的只有版本举例。`:111` 是覆盖 8 个包的跨包契约（5 包未迁），
  单包迁移期写成单一事实就会对另外 5 包说谎。**落点建议**：把「根 `README.md:111` 跨包机制句待整体重写」
  追加进 4.5 的差异登记（现十项未含此条），或在 8 包全部迁移后随最后一批迁移改写；不建议在本票内改。
- **⑤ fmt 误跑已回退——核实为真**。`git diff --numstat`：根 `README.md` 2/1、`docs/limits/*.md` 各 2/1，
  即每个文档恰好 1 行替换、无表格重排行；根 `package.json` 的 `fmt` 确为 `oxfmt packages scripts`，不含根
  README 与 `docs/limits/**`，因此这四个文件不做格式化是对的。
- **① 第六断言点**：`tests/package-assets.spec.ts:25-26` 确已同步为 `0.8.0`，且 M4 变异证明它真有判别力
  （改回 0.7.2 即红）。另两包无同类漏点（§2 穷举）。保留硬编码可接受：它咬的是 `package.json` 与
  `R-2-CM-DEP-2` 同一点位，重复但无害，改成读常量会让「package.json 与常量同错」一起漏过。
- **② session `README.md:124` 配置片段注释**：接受（当前态示例，非沿革；见 §4）。

## 7. 边界

- 本票改动面 = 17 个文件（根 README 1 + 3 个 limits + 三包各 5 处含两处附加位）+ 本回执；`git diff --stat`
  与回执 §5 逐行吻合（`17 files changed, 37 insertions(+), 35 deletions(-)`）。
- 全 worktree diff 的版本字面量增删**只落在上述文件内**（对 `git diff -U0` 逐行过滤 `0.13.0|0.12.0|0.2.0|0.1.0|0.8.0|0.7.2|v0.11.0` 核对）。
  唯一额外命中：`packages/dsh-cost-panel/src/client/components/settings/cost-panel-settings-card.module.css` 删掉 3 条
  `/* —— v0.2.0：… —— */` 设计版本注释——属任务 2.2 的样式收口，非本票、亦非 lockstep 点位（记录备查）。
- 三包业务代码：本票未加行（同名文件内的改动全部可归 2.1/2.2/2.5 的迁移面，版本/机制文字未涉入）。
- `docs/standards/**`、`scripts/**`、`docs/门禁规范.md`、`docs/规范维护.md`：`git status` 零改动。
- `tasks.md`：3.2 行仍为 `- [ ]`，未被本票改写；现存改动是 1.6/1.7/2.1/2.2 勾选与 4.5 登记文本（并行任务）。
  `design.md` 现存改动为 1.6/1.7/2.5 面。二者都不构成本票越界。
- `packages/dsh-plugin-shared/README.md` 的既有未提交改动未触碰（属并行文档任务）。
- 未提交、未推送（与回执一致）。

## 8. 必修项

**阻断：无。**

**承接（非阻断，建议由 4.5 / 规则项落）**

1. 根 `README.md:111` 的跨包机制句（聚合 Tab 口径）仍在；应把该条追加进 `docs/todo/20261203-配置页迁移差异.md`
   的登记清单（现十项未含），否则它只活在实现回执的 CONCERNS 里，4.5 收口后会丢。
2. `docs/limits` 五处注册点旧口径维持原样（已登记待裁定）——改它须单独立项，勿并入后续功能票。
3. 若控制器对 `tasks.md` 3.2「卡头举例所在的机制句」的口径是**也含** `:111`，则按第 1 条的落点一次性重写为
   「三包按包槽 + 五包仍聚合」的双态陈述；但那会与需求 13.1「根 README 只一位」冲突，应先改需求再改文档。

**建议（FYI，非本票范围）**

- 文档机制措辞目前无任何自动判据（M8/M9 全绿）。若要机械化，落点应是 `check-repo.mjs` 的 `residual`
  一类禁词扫描（禁 `heaven.plugins.settings.item` / 聚合 Tab 出现在三包说明），属规则面，另立 spec。
- cost-panel 与 session 的 `version.spec.ts` 只咬常量与 `package.json`，其 README/limits 版本点靠
  `check:repo R-2-CM-DEP-2`（已实测生效，M7）；若希望包级自洽，可把 open-design 的「第 3 行 blockquote」
  两条用例复制过去——非必需。

## 9. 一句话总结

三包版本与文档 lockstep 五处逐字同值、第六断言点已同步且有判别力、机制表述就地改到按包槽口径且旧口径
在三包说明内零命中、沿革表述与边界均成立；唯一残余（根 `README.md:111`）经需求 13.1/design:179 核对不属
本票漏改，列为承接并给出落点。
