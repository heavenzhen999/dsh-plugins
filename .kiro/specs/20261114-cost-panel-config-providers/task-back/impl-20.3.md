---
STATUS: READY_FOR_REVIEW
TASK: 20.3 已知限制与版本 lockstep 收口
RC: 0
EVIDENCE: /tmp/impl-20.3-test.log, /tmp/impl-20.3-tc.log, /tmp/impl-20.3-fmt.log, /tmp/impl-20.3-lint.log
---

## 变更摘要

- 五处版本 lockstep 同值递增 0.8.0 → **0.9.0**（package.json / src/version.ts / tests/version.spec.ts / README / docs/limits）。
- `docs/limits/cost-panel.md` 两条就地改写：「凭据只读」→「凭据唯一来源 = DSH 模型配置、实例不再持有凭据、面板无凭据面」；「候选面三条边界」第②点 → 「凭据可解析的自定义通道与预置通道同等进候选」。
- 包 README 配置单位改为「provider + 额度类型 + 阈值」，并清掉实例持有凭据的四处陈旧表述（:5-7 / :82 / :89-91 / :183 整行删除）、`/state` 与 `PATCH` 语义同步。
- 技术债登记 `docs/todo/20261119-cost-panel-config.md`（实例投影双装配点）。
- 设计台两份 html、三处「形态取自凭据弹层」失效引用、i18n `KEY.description` 中英双语同步收口。
- 票面外同族补收 2 处（均在 `docs/limits` 文件面内，见下方说明）——`credential-dialog.module.css` 失效引用、「实例承载凭据引用」。
- 边界内未动任何 `src/**` 行为代码；除版本断言外未改任何用例，版本断言只改字面量。

## 五处版本点位

| # | 文件:行 | 旧值 | 新值 |
| --- | --- | --- | --- |
| 1 | `packages/dsh-cost-panel/package.json:3` | `"version": "0.8.0"` | `"version": "0.9.0"` |
| 2 | `packages/dsh-cost-panel/src/version.ts:13` | `definePluginVersion(PLUGIN_NAME, '0.8.0')` | `definePluginVersion(PLUGIN_NAME, '0.9.0')` |
| 3 | `packages/dsh-cost-panel/tests/version.spec.ts:27` | `expect(PLUGIN_VERSION.version).toBe('0.8.0')` | `toBe('0.9.0')` |
| 4 | `packages/dsh-cost-panel/README.md:3` | `> 当前版本：**v0.8.0**` | `**v0.9.0**` |
| 5 | `docs/limits/cost-panel.md:3` | `> 对应当前版本：**v0.8.0**` | `**v0.9.0**` |

定位方式：`grep -rn '0\.8\.0' packages/dsh-cost-panel README.md docs/limits/cost-panel.md`（排除 `dist/`／`node_modules`；首次全量 grep 误扫打包产物，已按文件类型过滤重跑）。

**属沿革记载、未改的命中**：

- `docs/limits/cost-panel.md` 内 19 处 `0.8.0`——均为 `（v0.8.0 起，据实登记）` / `（v0.8.0 收口，…）` 形式的追溯刻度，以及 :62「v0.8.0 只读该文件」的历史陈述。
- 同文件 4 处 `0.8.1` 沿革（:62/:63/:64）。
- 包头 README `vX.Y.Z` 类历史提及与 `历史计划归档`——不在本票文件面，未触碰。

升级后 `packages/dsh-cost-panel` 内 `0.8.0` 剩余 0 处（排除 dist）；`tests/version.spec.ts` 3 例通过。

## 四项遗留收口

1. **技术债登记**（新建 `docs/todo/20261119-cost-panel-config.md`）：按仓库惯例以「位置 / 标准值 / 现状 / 影响 / 建议」表格登记。位置 `src/routes/state.ts:341-343`（`/state` 内联 map）与 `:181-193`（`buildInstanceViews`）；标准值 = 逐实例投影只有一处组装；现状 = 两处等价实现、互不调用，差异仅在 `active` 缺席时前者不下发 `broken`；影响 = 双装配点覆盖不对称、`state.ts:169-174` 的 JSDoc 宣称「两处共用本函数」与实现不符；建议 = `/state` 改用 `buildInstanceViews` 并补「`/state` 与 `/refresh` 实例投影逐字段相等」用例。债源 `346cc3b` 已用 `git log` 核实存在（标题「v0.7.0/v0.8.0 额度通道与 Config Provider 多实例」）。
2. **设计台两份 html**：`design/cost-panel-sidebar/settings.html:94` 的 `.panel-desc` 由「凭据与阈值各存一份」改为「阈值各自一份」（与改后的 i18n zh 逐字一致）；`add-instance.html:92` 的说明行由「名称、凭据、阈值都落在实例卡上改」改为「名称与阈值都落在实例卡上改」。
3. **三处失效的来源引用**（六处文件已删，改为不依赖它的自述）：`add-provider-dialog.module.css:12` 由「遮罩取自凭据弹层的同款形态」改为「遮罩为独立一层（`position: fixed; inset: 0`、z-index 40）……按『铺满视口、不随卡片伸缩』自述」；`add-provider-dialog.tsx:37` 改为「按同包弹层的既有规则自述：独立一层、z-index 40、不随卡片伸缩」；`sidebar-strip-panel.tsx:33` 由「与凭据弹层同一层级口径」改为「与同包另两处弹层（`add-provider-dialog` / `instance-dialog`）同一层级口径：`z-index: 40`、低于官方模态层 1000」。三处均就地改写，未新增补丁段落。
4. **i18n 陈旧措辞**：`src/client/i18n/index.ts:150`（zh）由「凭据与阈值各存一份」改为「阈值各自一份」；`:241`（en）由 `credentials and thresholds are stored per instance` 改为 `keeps its own thresholds`，保持单句、未扩写。

**票面外同族补收（2 处，均落在票面点名的 `docs/limits/cost-panel.md` 文件面内，未越文件面）**：

- `docs/limits/cost-panel.md:61`——「实例承载凭据引用与三窗口阈值」改为「实例承载名称与三窗口阈值」。理由：该句直接违反「可观察完成」的硬判据（文档中不得有「实例独立保存凭据」类表述）；只删该短语，条目其余内容与「不修的理由」原样保留。
- `docs/limits/cost-panel.md:58`——「同包另两处弹层（`credential-dialog.module.css`、`add-provider-dialog.module.css`）」改为「同包另一处弹层（`add-provider-dialog.module.css`）」。理由：与票面第 3 条同类（被引文件已随 19.3 删除，引用失效），属新旧并存。

两处均为最小文字替换，未改任何事实结论。若评审认为应留给后续票，可整段回退这两句，不影响其余改动与门禁结果。

## 证据明细

| 项 | 命令 | 结果 |
| --- | --- | --- |
| 包测试 | `pnpm -C packages/dsh-cost-panel test > /tmp/impl-20.3-test.log 2>&1` | `RC=0`；`Test Files 61 passed (61)`、`Tests 1383 passed (1383)`；基线为 61 文件 / 1383 例，逐项相等 |
| 类型检查 | `pnpm -r typecheck > /tmp/impl-20.3-tc.log 2>&1` | `RC=0`；`grep -c 'error TS'` = **0** |
| 格式门 | `pnpm fmt:check > /tmp/impl-20.3-fmt.log 2>&1` | `RC=0`（改后先对 8 个改动文件跑过一次 `oxfmt`，`FMT_RC=0`） |
| 版本逐字相等 | `grep -rn '0\.9\.0'` 四个点位 | 四行全部 `0.9.0`／`v0.9.0`；另 `src/version.ts:13` 单独确认为 `'0.9.0'` |
| 版本断言用例 | `tests/version.spec.ts`（3 tests） | 通过（含 `toBe('0.9.0')` 字面量回归） |
| 残留扫描 | `grep 'TBD\|TODO\|FIXME'` 全部改动文件 | 0 命中 |
| 残留扫描 | `grep -c 'credential-dialog'` docs/limits + README | 各 0 命中 |
| 残留扫描 | `grep '实例承载\|实例独立保存凭据\|各持一份凭据\|一份凭据'` docs/limits + README + 两份 html | 仅剩 `docs/limits:30`「实例**不再持有凭据**」（否定式，符合新口径）与 README「共用…那一份凭据」（provider 级共用，非实例持有） |
| 工作区 | `git status --porcelain -uall` | 11 个 ` M`（全在边界内）+ 2 个 `??`（新建的技术债文件、开工前已存在的 `task-back/handoff-pause.md`）；未创建任何 git 提交 |

验证日志：`/tmp/impl-20.3-test.log`、`/tmp/impl-20.3-tc.log`、`/tmp/impl-20.3-fmt.log`、`/tmp/impl-20.3-lint.log`。

## 整改（评审第 1 轮）

评审结论 **REJECTED**：只指出两处改写只改了一半、句子另一半仍指向已删的凭据弹层。两处均已改正，其余内容无改动。

| # | 位置 | 旧 | 新 |
| --- | --- | --- | --- |
| ① | `docs/limits/cost-panel.md:58` | 用例 D4 只钉「`< 1000` 且等于**凭据弹层**」，不钉真实层级顺序。 | 用例 D4 只钉「`< 1000` 且等于 **`add-provider-dialog` 的 `.overlay`**」，不钉真实层级顺序。 |
| ② | `src/client/components/panels/sidebar-strip-panel.tsx:33-34` | 才与同包**另两处弹层**（`add-provider-dialog` / `instance-dialog`）同一层级口径 | 才与同包**另一处弹层**（`add-provider-dialog`）同一层级口径 |

落实依据：

- ① 与实作 D4 对齐：`tests/client/components/panels/sidebar-strip-panel.spec.tsx:634-643` 的对照物是 `zIndexOf('settings/add-provider-dialog.module.css', '.overlay')`，断言 `expect(dialogZ).toBe(peerZ)`；原句写「等于凭据弹层」既与同句前半段矛盾，也与该断言不符。
- ② `instance-dialog` 正是本组件经 `createPortal` 渲染的那个详情弹层，把它算进「另两处弹层」等于把自己当对照物；同包现存另一处弹层只有 `add-provider-dialog`。

过程留痕（首轮为何未生效）：第一次尝试以「`「`< 1000`」且等于凭据弹层，`」为锚点，实际原文是 `「`< 1000` 且等于凭据弹层」`——整句在「」内、逗号在引号外，`assert` 失败后 python 中止，两处**均未落盘**（同一轮跑出的门禁因此测的是未改状态，属无效证据）。已改用短锚点「且等于凭据弹层」「同包另两处弹层（…）」并在脚本内断言唯一性后重做，落盘后重跑了全部三道门禁。

### 门禁复跑（改动落盘后）

| 命令 | 结果 |
| --- | --- |
| `pnpm -C packages/dsh-cost-panel test` | `RC=0`；`Test Files 61 passed (61)`、`Tests 1383 passed (1383)` |
| `pnpm fmt:check` | `RC=0` |
| `pnpm lint` | `RC=0`（`oxlint --config .oxlintrc.json --deny-warnings`，无告警输出） |

### `grep -rn '凭据弹层'` 全量命中与逐条处置（19 条）

| 分组 | 条数 | 内容性质 | 处置 |
| --- | --- | --- | --- |
| `packages/dsh-cost-panel/lib/**`（`client.js` 4、`client.js.map` 1、`types/client/settings/credential-dialog.d.ts` 2） | 7 | 构建产物；`.gitignore:2` 已忽略、`git ls-files --error-unmatch` 确认**未跟踪**；其中 `credential-dialog.d.ts` 是已删组件的陈旧类型残留 | 不手改（下次 `pnpm build` 由编译重生成） |
| `docs/limits/cost-panel.md:30` | 1 | 本次新写的「凭据弹层与相关文案键**已随 19.3 删除**」——陈述已删事实 | 不改（正是新口径本身） |
| `src/client/components/settings/config-provider-card.tsx:12` | 1 | 「卡内**没有**凭据入口、**没有**凭据弹层触发点」（19.2 守卫说明） | 不改（否定式，属现口径；且在票面点名的三个源文件之外） |
| `src/client/components/settings/cost-panel-settings-card.tsx:19` | 1 | 「设置卡**不持有**凭据弹层开关」（19.2 守卫说明） | 不改（同上） |
| `tests/client/**`（`settings.spec.tsx` 5、`config-provider-card.spec.tsx` 2、`add-provider-dialog.spec.tsx` 1、`sidebar-strip-panel.spec.tsx` 1） | 9 | 均为「19.3 **已删**…迁入」「**不再持有**」「对照物是现存另一处弹层」类沿革与守卫说明；`settings.spec.tsx:1569` 本身是测试名「设置卡**不再持有**凭据弹层开关」 | 不改（句意正确；改动用例超出本票边界） |

结论：19 条命中中**无一条仍是指向已删文件的有效引用**；两处真正的自相矛盾（① ②）已消除，措辞与实作 D4 一致。
