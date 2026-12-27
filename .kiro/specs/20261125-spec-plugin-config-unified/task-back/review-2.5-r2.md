# 复核（第二轮）

**Verdict**: NEEDS_WORK

复核时点：目标文件 332 行；`### E` 在 :206，E 段 206–276（:276 为 `---`），`### F` 在 :278；条款 24 条（`R-2-CL-CFG-1` – `R-2-CL-CFG-24`），E 组五条标题在 :208 / :222 / :236 / :250 / :264。下文行号均按当前版本。第一轮 7 条必改：6 条落地、1 条部分落地；另有 2 条本轮新发现的、会在真实代码上造成误判的跨条/口径缺陷，故判 NEEDS_WORK。

---

## 一、第一轮 7 条必改逐条判定

| # | 必改 | 判定 | 一句话依据 |
| --- | --- | --- | --- |
| 1 | CFG-16 判定①取面与期望同条款冲突 | **部分落地** | :216 取面已收窄到「本包自持」并写明三类排除，读数改成分子/分母；但分母仍按「本包自持的可见文案节点数」取，把①里「单独计数、不混进字典命中」的两类自拟句又算回分母，②「中文文案字面量零命中」与③「不残留写死文案」也没有排除两类自拟句；回执称删掉「未命中 0 条」，原文仍在期望里。 |
| 2 | CFG-17 判定④读数单位 | **落地** | :230 已改为「结果条目」并写明 `testHint`/`testRunningHint`、测试按钮、进行中块不计；N0→N1 增量 1、成功失败各一轮。实测两包 settings 子集 69/69、19/19 全绿。 |
| 3 | CFG-19 双键识别规则 | **落地** | :254 改为前端取词映射（`badgeOf`/`summaryOf` 的 `KEY.*`，一徽章可对多说明键），逐支清单与 `card-model.ts:141-155`、`:167-173` 一致；读不出时转人工核验。 |
| 4 | CFG-19 切分基准矛盾 | **落地** | :254 与 :258 统一到「渲染后的状态句」（先插值再取最早分隔符）；我重放 figma 五支与假想句，结果与 :260 逐字一致。 |
| 5 | CFG-19/20 漏 `status.command` 分支、反例是死键 | **落地** | CFG-19 :254/:258 与 CFG-20 :266/:268/:272 均有命令分支；:260 把 `statusConnectingHint`/`statusConnectedHint` 移出判面并注明 `src` 面零渲染；:274 反例换成 od `statusDisabledHint`、figma `statusReady`/`statusDependencyMissing`，三支都真实渲染。 |
| 6 | CFG-20 判定③与条款相反 | **落地** | :272 已删「动作与按钮不重复」，改为①取句②逐句问③新分支同法重判 + 命令分支；`statusIdleHint` 与「粘贴配置」按钮同向，不再被判红。 |
| 7 | CFG-6 与 E 组冲突 | **落地** | :66/:68/:70 三行四处与回执描述逐字对得上，分工句在位；B 段当前哈希与回执「改后」一致（见 §三）。附一条建议（Tag 存在性断言偏宽，见建议 1），不作为必改。 |

### 1.1 必改 1 的缺半句（为什么是部分落地）

- 落地部分：`:216` ① 的取面已写「本包自持的可见文案节点」，并把宿主 chrome、端点/命令/工具名/端口/路径/错误原文、两类自拟句三处排除搬进判据；分母为 0 记「无判面」；`:212` 补了「非「。」收尾一律不合规」。
- 缺的半句：`分母 = 本包自持的可见文案节点数` 与①自己的「两类自拟整句单独计数、不混进字典命中」打架——自拟句既在「本包自持」集合里，又永远不可能命中字典，一条合规范围说明就把命中率压到 100% 以下。② 的「中文文案字面量零命中」与③的「不残留写死文案」同样没有排除两类自拟句；条款 :210 明确放行这两类，②/③ 会把它判成「写死中文文案」。回执称「删掉未命中 0 条」，但 :216 期望里仍有「未命中 0 条」。
- 结论：取面改了，但「把自拟句从分母与②/③里摘出去」这半句没落地。

### 1.2 其余六条的落地证据

- **必改 2**：`:230` 的「结果条目 = 一次测试结论渲染出的结果块（成功读数块、失败原因块各算 1 条）」与 :224「结果区内显示说明文案不算结果」同口径。我核对：figma `resultTextOf` 在 `:104-111`（`:105` `result === null` 返回 `testHint`，`:106-110` ok/fail），`.testResult` 容器在 `:254-264`、`{text}` 在 `:263`；od `probe-result.tsx:124` `probe === null` 返回 `null`、`:130` ok 块、`:156` fail 块。两包 settings 子集测试 `69 passed` / `19 passed`。
- **必改 3**：`:254` 的逐支映射与实现一致——`badgeOf`（`card-model.ts:141-155`）的 `idle` 按 `hasConfig` 分 `statusDisabled`/`statusIdle`，`unparsed` → `statusUnparsed`，`connecting` → `statusConnecting`，`connected` → `fill(statusConnected,{count})`，`failed` → `statusFailed`；`summaryOf`（`:167-173`）`unparsed` → `unparsedNote` 四键，`failed` → `fill(statusFailedHint,{reason})`，`idle` → `statusDisabledHint`/`statusIdleHint`，`connecting`/`connected` → `status.command ?? statusIdle`。i18n 行号 `:143`/`:146`/`:147`/`:148`/`:149-153`/`:154`/`:156`/`:159`/`:160` 全部对得上。
- **必改 4**：`:254`「切分基准统一为渲染后的状态句：字典模板先按运行时取值插值，再在渲染文本上取最早的分隔符」与 `:258`「单键分支取渲染出的状态句（模板已插值）」一致。重放假想句 `{reason} · 先启动 Open Design，再点「测试」重试` 插值 `{reason}`=「端口 3000 被占用，进程已退出」：插值基准徽章「端口 3000 被占用」，模板基准徽章「{reason} · 先启动 Open Design」，与 :260 的「本条取前者」一致。
- **必改 5**：`:260`「`statusConnectingHint`（:155）与 `statusConnectedHint`（:157）在 `src` 面零渲染，不在判面」；我 `grep -rn 'statusConnectingHint\|statusConnectedHint' packages/dsh-open-design-mcp/src` 得 6 行，全在 `i18n/index.ts`（键名表 `:60`/`:62`、zh `:155`/`:157`、en `:237`/`:239`），渲染面零命中。:274 的三条反例均在 `src` 面渲染。
- **必改 6**：`:272` 的三步是「① 打开该页的状态映射，把每个状态分支的说明句原文逐条取出…② 逐句问…③ 新增或修改状态分支时同法重判；命令分支按命令文本判」，不再有「不重复/不冲突」。
- **必改 7**：见 §二。

---

## 二、CFG-6 跨组改动的单独结论

**结论：3 行 4 处改动全部落地，收窄后的原需求仍被完整判定；附两条不阻塞的建议。**

### 2.1 改动落点逐字核对

| 回执声称 | 正文实际 | 判定 |
| --- | --- | --- |
| `:66` 标题改为「配置页不出现覆盖徽章」 | `:66 ## R-2-CL-CFG-6 · 配置页不出现覆盖徽章` | 对得上 |
| `:68` 首句收窄为「表达「该项已偏离默认」或「该项已保存」的徽章，不论它用哪种文案」 | :68 首句逐字一致；「已覆盖」「已更新」禁用清单、空徽章节点、第二种标记三项未动 | 对得上 |
| `:68` 判定面加「但只判覆盖徽章」并加分工句 | :68「判定面覆盖整个配置页…但只判覆盖徽章：按节点形态划…」+「连接状态徽章…与状态点不属本条：形态与档位归 `R-2-CL-CFG-18`，徽章文案归 `R-2-CL-CFG-19`，说明句归 `R-2-CL-CFG-20`」 | 对得上 |
| `:70` 判定与期望同口径收窄 | :70「只看覆盖徽章」「连接状态徽章的文案不在判面」「期望…（连接状态徽章不计入这三项读数）」 | 对得上 |

B 段当前 sha256 前 16 位 = `1e0b41185b790ab8`，与回执「改后」值一致；A/C/D/F 段当前哈希分别 `1e145c562587e2e5` / `a488dacb91195a81` / `4b82097ec3f15e17` / `478b0a7f9ed14ec1`，也与回执「改后」值一致，支持「本轮只动 B 段」的声明。

### 2.2 分工是否互不重叠、有没有没归属的面

- **形态与档位** → `R-2-CL-CFG-18`：`R-2-CL-CFG-18` 的条款 :238 与派生 :240 覆盖徽章、状态点、四档色值；`R-2-CL-CFG-6` 不再判连接徽章/状态点的形态与色。
- **徽章文案** → `R-2-CL-CFG-19`：:252/:254/:258 覆盖双键、单键、命令三种取词；`R-2-CL-CFG-6` 的 :68/:70 两次写明「连接状态徽章的文案不在判面」。
- **说明句** → `R-2-CL-CFG-20`：:266/:268/:272 覆盖内容判据与命令分支。
- **状态段位置与段数** → `R-2-CL-CFG-17`：:224「状态展示全页只放一处…不得排在参数段之前」、:226 段数与段序按展开态判。分工句没点名 17，但 17 的条款把这块接住了，不构成空洞。
- **没有重叠**：`R-2-CL-CFG-6` 只判「复述字段偏离/保存」的覆盖徽章；18/19/20 只判「表达可用性档位」的连接徽章。同一个节点按语义二分，不出现两条同时判同一文案的情况。
- **没归属的面**：说明句的「内容」归 20，但「存在」在 20 的 :268 被明确排除（「没有说明句时本条不判」），在 18 的 :240 派生里有「状态段由徽章、状态点与一句状态说明构成」，而 18 的 :242 违规形态只列「没有徽章与状态点」、:244 判定只查档位与色值。**一个只有徽章+状态点、没有说明句的页面会漏判**——这是分工句「说明句归 20」与 20 自己「没有说明句不判」之间的缝，记建议 2。

### 2.3 收窄后原需求是否仍被完整判定

- 需求 3.1（不出现「已覆盖」「已更新」这类状态徽章）：:68 首句 + 禁用清单 + 「与之同类」兜底仍在；:70 的「徽章类节点与 `Tag` 节点的文案对禁用清单零命中」仍扫这两类节点。✓
- 需求 3.2（只由「恢复默认」按钮启用态表达，不追加第二种标记）：:68「不叠加第二种标记」+ 违规形态「用状态点、着色标签等第二种标记复述偏离状态」；:70 还有「偏离态下除「恢复默认」按钮外不新增任何标记节点」的差值读数，能抓住偏离态才出现的第二种标记。✓
- 没有因为收窄而放过「徽章形态」的覆盖标记：徽章/Tag 文案、空徽章节点、宿主字段组件的覆盖分支、偏离态新增标记四项都在。
- 唯一的口径缝：**纯文本「已覆盖」**若在默认态与偏离态都出现，既不在「徽章类节点与 Tag 节点」的文案扫描里，也不会被「偏离态新增标记节点」的差值抓到（它不是新增节点）。这不是「徽章」而是「第二种标记」，属需求 3.2 的面，记建议 3。
- Tag 存在性断言（建议 1）：:70 的「断言配置页内无覆盖徽章类节点与 `Tag` 节点」若照字面执行会禁掉所有 Tag 节点，而 :68 的判定面只约束徽章/Tag 的**文案**，分工又把连接状态徽章交给 18/19。当前配置页零 Tag（`grep -rn 'Tag' packages/*/src/client/settings` 无输出），ui-design 的 SC-01/SC-02 状态徽章取 `.badge`/`.dot`，所以不是当前阻塞；但标准是给后续迁移页用的，建议把断言收窄为「无承载覆盖文案的徽章类节点与 Tag 节点」。

### 2.4 CFG-16 缩到「本包自持文案」后，宿主自带文案有没有人管

**没有形成空洞。** :210 的排除有明确限定词：「宿主组件**自带、按宿主字典取词**的 chrome 文案」，两条同时满足才排除。包内传给宿主组件的标签/文案不是「宿主组件自带」、也不「按宿主字典取词」，仍属「本包自持」，① 的取面照样取它；宿主自身 chrome 的文案由宿主字典负责，组件来源由 `R-2-CL-CFG-11` 判。边界是「宿主字典来源的 chrome」而不是「宿主组件里的所有文字」，所以不存在「包内文案借宿主组件逃逸」的洞。真正的洞不在宿主文案，在 §五 必改 1/2 的两类文本（两类自拟句、单键切分出的徽章/说明句）。

---

## 三、重放读数（我方重跑原文）

以下命令均在 `worktree/auto-cc3168e4` 根执行；`node_modules` 已装（根 `node_modules/.bin/vitest` 可用，两包 `node_modules` 齐全），测试未出现缺依赖。

### 3.1 文件与条款面

```text
$ wc -l docs/standards/2-client-配置项形态.md
     332 docs/standards/2-client-配置项形态.md
$ grep -cE '^## R-2-CL-CFG-' docs/standards/2-client-配置项形态.md
24
$ grep -nE '^## R-2-CL-CFG-' docs/standards/2-client-配置项形态.md | tail -6
250:## R-2-CL-CFG-19 · 徽章取状态句首个分句
264:## R-2-CL-CFG-20 · 状态说明句须含一个可执行动作
280:## R-2-CL-CFG-21 · 凭据类取值默认遮蔽并带显示切换
294:## R-2-CL-CFG-22 · 「测试」用编辑区当前草稿值
308:## R-2-CL-CFG-23 · 两层启用开关各自独立生效
322:## R-2-CL-CFG-24 · 运行期界面落宿主槽位、不带复位、命中区有下限
$ grep -nE '^### ' docs/standards/2-client-配置项形态.md
12:### A 落点与注册
44:### B 复位与状态
76:### C 形态与写入
132:### D 组件与样式
206:### E 文案、MCP 三段与状态
278:### F 凭据、开关与运行期界面
$ git diff --numstat -- docs/standards/2-client-配置项形态.md
292	0	"docs/standards/2-client-\351\205\215\347\275\256\351\241\271\345\275\242\346\200\201.md"
$ git diff -U0 -- docs/standards/2-client-配置项形态.md | grep '^@@'
@@ -40,0 +41,292 @@
```

### 3.2 段哈希（当前文件）

```text
$ for r in "A:12,42" "B:44,74" "C:76,130" "D:132,204" "E:206,276" "F:278,332"; do ...; done
A: 1e145c562587e2e5
B: 1e0b41185b790ab8
C: a488dacb91195a81
D: 4b82097ec3f15e17
E: 64273fe8be1632f9
F: 478b0a7f9ed14ec1
```

与回执自验的「改后」六段值逐段相等；B 段是唯一在回执「改后 / 反向还原」间不等的段，与「本轮只跨组改了 CFG-6 三行」一致。

### 3.3 门禁与泄漏

```text
$ pnpm check:standards > /tmp/rv25r2-std.log 2>&1; echo RC=$?; tail -n 5 /tmp/rv25r2-std.log
RC=1
docs/standards/2-client-配置项形态.md: -: 主题文件未在 docs/standards/README.md §1 登记
check:standards失败（1 处）
```

失败项只剩既有的「标准索引未登记」（3.1 票），与开工前基线同项；未新增失败。

```text
$ grep -nE '待补|未查|待收口|需求 ?[0-9]|\.kiro' docs/standards/2-client-配置项形态.md; echo RC=$?
RC=1
```

零命中（含 E 段与 CFG-6）。E 段判定方式里没有需求编号、没有 `.kiro`、没有「待补/未查/待收口」；`实测依据` 里的「属待迁移现状」「待断言落地后…复验」不在条款/判定方式面，按票面口径不算泄漏。

### 3.4 CFG-16 的取词点与字面量

```text
$ for f in card-model.ts parse-preview.tsx open-design-mcp-settings-card.tsx probe-result.tsx; do grep -cE 't\(KEY\.|translate\(KEY\.' packages/dsh-open-design-mcp/src/client/components/settings/$f; done
11
9
23
8
$ grep -cE 't\(KEY\.|translate\(KEY\.' packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.tsx
16
# 合计 67
```

与回执的「5 文件 67 行」一致（card-model 11、parse-preview 9、od 卡 23、probe-result 8、figma 卡 16）。

```text
$ node -e '<去块注释/行注释，扫 10 个包 src/client/settings 的引号字面量>'
dirs=10 hits=1
packages/dsh-open-design-mcp/src/client/components/settings/card-api.ts:globalThis.fetch 不可用
# 定位：card-api.ts:76  if (typeof impl !== 'function') throw new Error('globalThis.fetch 不可用')
```

与回执的「仅 1 处、是异常消息」一致。另扫两包 settings 目录里「注释/字符串/模板串之外的中文」（用于抓 JSX 文本自拟句）：

```text
$ node -e '<剥注释与引号字面量后按行找中文>'
（无输出）
```

即两包当前自拟句 0 条，回执「无判面」的读数成立。注意：这只证明**当前两包没有**自拟句，不能证明判定方式 ②/③ 对将来合规自拟句不误判（见必改 1）。

### 3.5 CFG-17 ④ 的结果条目

```text
$ grep -n 'function resultTextOf\|result === null\|{text}\|styles.testResult' packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.tsx
104:function resultTextOf(t: Translate, result: TestResultView | null): string {
105:  if (result === null) return t(KEY.testHint)
219:  const text = resultTextOf(t, result)
257/259/260:  css.testResult / testResultOk / testResultFail
263:          {text}
$ grep -n 'probe === null\|data-state' packages/dsh-open-design-mcp/src/client/components/settings/probe-result.tsx
124:  if (probe === null) return null
130:      <div className={styles.result} data-state="ok" ... role="status">
156:    <div className={styles.result} data-state="fail" ... role="status">
```

- figma：`.testResult` 容器在 `:254-264`（容器的 `<div>` 从 :254 起，`:263` 是 `{text}`；回执摘要里的「容器 :263」不精确，但「容器常驻、文本初始为 `testHint`」的读数成立）。初始 `testHint` 不计结果条目 ⇒ N0=0；点过后 `testOk`/`testFail` 一行为 1 条 ⇒ N1=1；`runTest` 在 :197 `setResult(null)`，第二轮不重挂也回到 0。
- od：`:124` `probe === null` 返回 `null` ⇒ N0=0；`:130` ok 块 / `:156` fail 块各 1 条 ⇒ N1=1；`card-model.ts:229` 测试前置 `probe: null`，第二轮同样回到 0。
- 两轮 N0=0、增量 1，与条款期望一致。

### 3.6 两包测试（子集与全包）

```text
$ cd packages/dsh-open-design-mcp && ../../node_modules/.bin/vitest run tests/client/settings
 Test Files  7 passed (7)
      Tests  69 passed (69)
$ cd packages/dsh-figma-mcp && ../../node_modules/.bin/vitest run tests/client/settings
 Test Files  2 passed (2)
      Tests  19 passed (19)
```

与回执的 `od 69 passed`、`figma 19 passed` 一致。另跑全包（更强口径）：

```text
$ pnpm -C packages/dsh-open-design-mcp test
 Test Files  20 passed (20)
      Tests  224 passed (224)
$ pnpm -C packages/dsh-figma-mcp test
 Test Files  18 passed (18)
      Tests  455 passed (455)
```

两包全绿，无失败项。`probe-result.spec.tsx` 15 条覆盖三态：`:167` pending、`:176` `queryByTestId(...).toBeNull()`、`:184` ok（`:215` 另有 fail），与回执行号一致。

### 3.7 CFG-19 的五支切分与假想句

```text
$ node -e '<按 :254/:258 的规则：取最早「：」「，」「（」；切在「（」去配对「）」；去句首连词>'
徽章「已连接」 说明句「Figma 插件在线」
徽章「桥已启动」 说明句「Figma 插件未连接（在目标文件里运行 Figwright 插件）」
徽章「未启用」 说明句「打开上方开关并在 Figma 里运行插件」
徽章「依赖未安装」 说明句「找不到 @figwright/mcp 入口」
徽章「状态未知」 说明句「宿主未返回状态面；打开本卡会重试一次」
插值基准: 端口 3000 被占用
模板基准: {reason} · 先启动 Open Design
```

五支徽章/说明句与 :260 逐字一致；假想句两基准的取值与条款「取插值基准」一致。figma 源句在 `i18n/index.ts:88-92` 逐条可指；od 双键/命令分支的键位在 `i18n/index.ts:143/146/147/148/149-153/154/156/159/160`、`card-model.ts:141-155/167-173`、`behaviors/status.ts:55` 逐条可指。

### 3.8 CFG-20 的 11 支

按条款口径逐支对：

| 包 | 分支 | 说明句（取词后） | 判定 |
| --- | --- | --- | --- |
| od | idle 无配置 | `statusIdleHint`「粘贴 Open Design 的配置后即可在会话里调用它的工具」 | 过（动作：粘贴） |
| od | idle 有配置 | `statusDisabledHint`「配置已保存 · mcp__open-design__* 已从工具列表移除」 | 不过（待迁移） |
| od | unparsed ×4 | 「… · 展开配置区去改」 | 过（动作：展开配置区） |
| od | connecting | `status.command` | 过（命令分支） |
| od | connected | `status.command` | 过（命令分支） |
| od | failed | `statusFailedHint`「{reason} · 先启动 Open Design，再点「测试」重试」 | 过（动作：启动、点「测试」） |
| figma | ready | 「Figma 插件在线」 | 不过（待迁移） |
| figma | plugin-disconnected | 「Figma 插件未连接（在目标文件里运行 Figwright 插件）」 | 过（动作：运行插件） |
| figma | unmounted | 「打开上方开关并在 Figma 里运行插件」 | 过（灰档正例） |
| figma | dependency-missing | 「找不到 @figwright/mcp 入口」 | 不过（待迁移） |
| figma | unknown | 「宿主未返回状态面；打开本卡会重试一次」 | 过（动作：打开本卡） |

合计 11 支：过 8（含命令分支 2 支）、不过 3，与回执一致。三条不过的都是 `src` 面真实渲染的分支（od `statusDisabledHint` 在 `summaryOf` 的 idle+hasConfig 支；figma `statusReady`/`statusDependencyMissing` 在 `bridgeStatusTextOf` :130/:128，状态行 `:266-268`）。命令分支的「过」按条款的命令文本判；回执没有记录实际命令原文（用例里是 `/usr/local/bin/od-helper`，`settings-card.spec.tsx:174`），见建议 5。

### 3.9 CFG-18 的色值

```text
$ awk 'NR>=50&&NR<=105{...}' packages/dsh-open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.module.css
57 .badge          66 color: var(--dsw-alias-label-secondary)
72 [data-tone='ok']   74 color: var(--dsw-alias-state-success-primary)
77 [data-tone='warn'] 79 color: var(--dsw-alias-state-warn-primary)
82 [data-tone='fail'] 84 color: var(--dsw-alias-state-error-primary)
88 [data-tone='off']  虚线边框
97 .dot             101 background: currentColor
$ grep -n 'dsw-alias-state-idle-primary\|dsw-alias-state-warn-label\|dsw-alias-state-warn-primary' ~/Workspaces/deepseek-harness/packages/client/ui-theme/src/styles/design-platform.css
290 / 294 / 295（label-secondary :260、error/success/idle :288/291/290）
```

与 CFG-18 实测依据的 CSS 行号与档位映射一致：`idle`/`off`/`connecting` → 灰、`ok` → 绿、`warn` → 黄、`fail` → 红，五个 tone 名归四档、无第五色。

---

## 四、条款互检结论

1. **CFG-16 ↔ CFG-19**：单键分支的徽章/说明句是字典句的切分结果，不是独立字典条目；CFG-16 的逐节点字典命中会判红它们。见必改 2。这是 E 组内部最硬的一处跨条冲突，且 brief 的 figma 五支表（`brief.md:68-72`）与标准自己的 :260 演练都要求这两段。
2. **CFG-19 ↔ CFG-20**：命令分支口径一致；单键空说明句的「存在」在 20 被排除、在 18 的违规形态/判定里没有落点（建议 2）；内容判据（动作+对象）没有冲突。
3. **CFG-17 ↔ CFG-18/19/20**：状态段位置与段数归 17，形态/档位归 18，徽章文案归 19，说明句内容归 20，无重叠；17 的「测试按钮与状态展示两行」与 18 的「状态段构成」不冲突。
4. **CFG-6 ↔ 18/19/20**：见 §二；分工句在位，内容面无重叠，存在面有两条建议。
5. **CFG-6 ↔ 需求 3.1/3.2**：3.1 的徽章/Tag 文案与 3.2 的第二种标记（偏离态差值）均仍被判；纯文本常驻「已覆盖」是唯一口径缝（建议 3）。
6. **CFG-16 收窄 ↔ 宿主 chrome**：无空洞（§2.4）；包内传给宿主组件的文字仍在判面。
7. **可执行性/泄漏**：E 段判定方式无需求编号、无 `.kiro`、无「待补/未查/待收口」、无作者私有绝对路径；`check:standards` 只剩索引登记一处。

---

## 五、必改清单

> 只收会导致漏判或误判的；三条都附了可直接替换的句子。

### 必改 1 · CFG-16 判定方式未把「两类自拟句」从分母与 ②/③ 里排除（第一轮必改 1 的缺半句）

- **位置**：`:216` ①「读数分子 = 命中的文案节点数，分母 = 本包自持的可见文案节点数」；期望「本包自持文案命中率 100%（…分母 = 本包自持文案节点数、未命中 0 条）」；②「扫配置页源文件…去注释后的中文文案字面量，断言零命中（异常消息除外）」；③「…断言可见文案随字典整体换词、不残留写死文案」。
- **对照**：`:210`「字典未覆盖时只放行两类整句自拟，且以句号「。」结尾」；`:212`「非「。」收尾一律不合规」。需求 9.2 与 brief 的「两类自拟句为例外」同向。
- **为什么判不了/判错**：两类自拟句按定义不在字典值集合里，又是源码里的中文文案。① 的分母按「本包自持的可见文案节点数」取，包含它们；分子只含字典命中——一条合规范围说明就把 100% 压到 100% 以下。② 的「中文文案字面量零命中」与 ③ 的「不残留写死文案」会把它判成写死文案。即：一个完全按条款写、带一句合规范围说明的页面必被判红。回执称「删掉未命中 0 条」，但 :216 期望里仍有该短语。
- **改成什么**（三处选一并写死）：
  - 分母改为「本包自持的**字典条目类**可见文案节点数（不含两类自拟句）」；
  - ② 改为「中文文案字面量零命中（异常消息**与两类自拟整句**除外）」；
  - ③ 改为「断言字典条目类文案随字典整体换词、**两类自拟整句按「。」结尾单独读数**」。
  - 不建议删掉两类自拟句放行——那与需求 9.2、brief 的「两类自拟句为例外」冲突。

### 必改 2 · CFG-16 的逐节点字典命中与 CFG-19 的单键切分互相冲突（单键页的徽章/说明句不是独立字典条目）

- **位置**：CFG-16 `:210`「配置页渲染出的每一条可见文案（…状态徽章与状态说明…）都必须能在该包文案字典的 `zh` 里逐条查到」；`:216` ①「断言每个节点都能在包 `zh` 字典（含注册时并入的 `SHELL_TEXT_ZH`）的值集合里命中」；对照 CFG-19 `:252`「徽章文案取状态句的首个分句…分隔符之后的部分为说明句」、`:258`「单键分支取渲染出的状态句…断言与徽章节点文本逐字相等」、`:260` figma 五支单键切分。
- **为什么判不了/判错**：单键分支的徽章与说明句是从一条字典句切出来的子串，不是字典里的独立条目。以 figma `statusReady` =「已连接：Figma 插件在线」（`src/client/i18n/index.ts:88`）为例，徽章「已连接」、说明句「Figma 插件在线」都不在 `zh` 的值集合里，CFG-16 的逐节点命中会把它们判红。brief 的 figma 表（`brief.md:68-72`）明确要求这两段，标准 `:260` 也演练了它们——按 CFG-19 加徽章的单键页，必被 CFG-16 判红。这是「条款之间不得互相矛盾」的硬冲突，不是措辞问题。
- **改成什么**（二选一，不能两处都不写）：
  - 在 CFG-16 的判定面或 ① 加一句：「由 `R-2-CL-CFG-19` 从字典状态句切出的徽章与说明句，按源句命中字典即算命中，不要求独立字典条目」；
  - 或在 CFG-19 的双键/单键口径里写明：「单键分支的徽章/说明句是字典句的切分结果，`R-2-CL-CFG-16` 按源句判，不按切分后的节点单独判」。

### 必改 3 · CFG-19 判定方式对双键/命令分支的「等于键值」缺插值口径，现行 od 的 connected 徽章、failed 说明句、unparsed invalid-field 说明句会被判红

- **位置**：`:258`「双键分支断言徽章文本等于徽章键值、说明文本等于说明键值（一徽章对多说明键的逐支断言）…命令分支（说明句为 `status.command`）只断言徽章文本等于徽章键值」。
- **对照**：`:252`「状态句的取词仍受 `R-2-CL-CFG-16` 约束」；CFG-16 `:210`「含占位符的条目…按模板比对：渲染文本把占位符位置换成运行时取值后与条目逐字相同即命中」；现行实现 `connected` 徽章是 `fill(t(KEY.statusConnected), { count })`（`card-model.ts:141-155`）、`failed` 说明句是 `fill(t(KEY.statusFailedHint), { reason })`（`:167-173`）、`unparsed` 的 `statusUnparsedInvalidField` 说明句带 `{field}`（`i18n/index.ts:153`）；现行用例正是用 `fill(...)` 断言：`tests/client/components/settings/settings-card.spec.tsx:177`（`fill(zh[KEY.statusConnected], { count: '22' })`）、`:206`（`fill(zh[KEY.statusFailedHint], { reason: 'daemon could not be discovered' })`）、`:164`（`fill(zh[KEY.statusUnparsedInvalidField], { field: 'command' })`）。
- **为什么判不了/判错**：照字面执行「等于键值」，`zh[KEY.statusConnected]` =「已连接 · {count} 个工具」与渲染文本「已连接 · 22 个工具」不等；`zh[KEY.statusFailedHint]` =「{reason} · 先启动 Open Design，再点「测试」重试」与渲染文本「daemon could not be discovered · 先启动…」不等。现行合规实现与现行用例同口径，却会被条款判红；期望值不可重放。
- **改成什么**：在双键与命令分支的断言统一写「等于键值（含占位符的按 `R-2-CL-CFG-16` 的模板比对，即插值后逐字相等）」；`R-2-CL-CFG-16` 的模板比对已是现成口径，只需引用，不另立规则。

---

## 六、建议清单（不阻塞）

1. **CFG-6 的 Tag 存在性断言比条款宽（建议收窄）**：`:70`「断言配置页内无覆盖徽章类节点与 `Tag` 节点」照字面会禁掉所有 Tag 节点；`:68` 只约束徽章/Tag 的**文案**，分工又把连接状态徽章交给 18/19。当前配置页零 Tag（`grep -rn 'Tag' packages/*/src/client/settings` 无输出），ui-design 的 SC-01/SC-02 状态徽章取 `.badge`/`.dot`，所以不是当前阻塞；建议改为「断言配置页内无承载覆盖文案的徽章类节点与 `Tag` 节点」，或把 Tag 从零节点断言里摘出、只保留文案扫描。
2. **CFG-18 的「说明句存在」没有违规形态/判定**：`:68` 分工句说「说明句归 `R-2-CL-CFG-20`」，但 `:268` 明确「没有说明句时本条不判」；`:240` 的派生约束说「状态段由徽章、状态点与一句状态说明构成」，`:242` 的违规形态只列「没有徽章与状态点」，`:244` 的判定只查档位与色值。一个只有徽章+状态点、没有说明句的页面会漏判。建议在 `:242` 补「状态段缺说明句（只有徽章与状态点）」，并在 `:244` ①断言每个分支的说明句节点非空；或把 `:268` 改成「没有说明句即违规」。
3. **CFG-6 的纯文本覆盖标记**：「按节点形态划」只扫徽章/Tag；一个「已覆盖」纯文本若在默认态与偏离态都出现，既不在徽章/Tag 的文案扫描里，也不会被「偏离态新增标记节点」的差值抓到。建议加一条全页文本扫描（排除保存后 `role="status"` 回执），或把「按节点形态划」改成「按文案取，不按节点形态限定」。
4. **CFG-17④ 的 figma 容器行号**：`.testResult` 容器在 `:254-264`，`:263` 是 `{text}`；回执摘要的「容器 :263」不精确，建议按 `:254-264` 写（N0/N1 读数不受影响）。
5. **CFG-20 命令分支的证据**：connecting/connected 两支的「过」按命令文本判，但回执没有记录实际命令文本（用例里是 `/usr/local/bin/od-helper`，`settings-card.spec.tsx:174`）；「含可执行程序与目标」对一条只有程序路径的命令是否成立，建议写明读数用的命令，或把判据放宽为「非空、首段是可执行程序」。
6. **CFG-16 ② 的扫描范围**：判定写「`src/client/components/settings/**` 与配置页组件」，重放只扫了 `settings/**`；当前 10 包的配置卡都在 `settings/` 下，读数覆盖，但「配置页组件」这部分没有对应的重放命令。建议把条件收窄到 `settings/**`，或补扫 `settings/` 外的配置页组件。
7. **CFG-19 配对「）」的实测**：`:252` 已写「不论该「）」落在说明句末尾还是句中」，但 `:260` 的两支演练都是句末；回执的切分脚本 `cut` 只在 `rest.endsWith('）')` 时去括号（`impl-2.5.md:138`），句中配对没有演练。建议补一条句中配对的假想句（如「已连接（仅本机）：3 个工具」切后「仅本机」），否则「句中」这半句没有读数。
8. **CFG-17④ 的「两轮 N0 都是 0」**：figma `runTest` 在 `:197` `setResult(null)`、od `card-model.ts:229` 测试前置 `probe: null`，所以不重挂也能回到 0；但判定方式没写「每轮从空结果起算」，建议补一句「每轮在新挂载或测试前置空结果的状态下取 N0」。
9. **impl 回执的旧「偏差 7」未同步**：`impl-2.5.md:235` 仍列 `statusConnectingHint`/`statusConnectedHint` 为反例，与整改后的 :274 三条反例冲突；建议在回执里标注旧条目已被整改 supersede（这是回执问题，不是标准问题）。

---

## 七、第一轮 10 条建议处置是否可接受

| # | 建议 | 处置 | 我的核对 |
| --- | --- | --- | --- |
| 1 | `resultTextOf` 行号漂移 | 采纳 | :104-111 已对；容器行号仍不精确（建议 4），实质读数对。可接受。 |
| 2 | 缺「句首连词剥离」 | 采纳 | :254 补「连词连同其后空白去掉」；:268/:272 同口径；figma 第二支说明句为「Figma 插件未连接（…）」。可接受。 |
| 3 | 说明块落位放宽未登记 | 采纳 | :224 补放宽理由；偏差 3 增记。属收口项，已登记。可接受（待收口确认）。 |
| 4 | 配对「）」只处理句末、半角未纳入 | 部分采纳 | :252 改为「不论末尾还是句中」；:254 半角不纳入切分、纳入徽章禁入。理由（URL/命令行/工具名）成立；「句中」缺读数（建议 7）。可接受。 |
| 5 | 段数「恰为三」未限展开态 | 采纳 | :226 首句「段数与段序均按展开态判」。可接受。 |
| 6 | 未记 figma 不回拉 | 采纳 | :232 写明只在挂载时拉一次、属待迁移。可接受。 |
| 7 | 灰档两个候选色的读法 | 采纳 | :244「灰取两候选中任一，绿/黄/红各等于对应一项」。可接受。 |
| 8 | 缺徽章/状态点无违规形态 | 采纳 | :242 新增「状态段只有一行文本、没有徽章与状态点」；说明句的存在仍缺（建议 2）。可接受。 |
| 9 | 「连接中」缺含动作的正例 | 采纳（换实证） | 灰档正例改用 figma `statusUnmounted`；connecting 走命令分支，`statusConnectingHint` 是死键。可接受。 |
| 10 | 句号口径 | 采纳 | :212 末句「非「。」收尾一律不合规（含 . ? ! ））」」。可接受。 |

10 条全部有处置；1 条部分采纳且有理由；2 条仍有读数/口径残留，已进建议区，不作为必改。

---

## 八、实际读过的文件与行号

- `docs/standards/2-client-配置项形态.md`：1–332（全读；重点 66–70 CFG-6、206–276 E 段）。
- `.kiro/specs/20261125-spec-plugin-config-unified/task-back/review-2.5.md`：1–171（全读）。
- `.kiro/specs/20261125-spec-plugin-config-unified/task-back/impl-2.5.md`：1–468（全读，含「整改（复核第一轮）」255–468）。
- `.kiro/specs/20261125-spec-plugin-config-unified/requirements.md`：1–174（重点 25–42 需求 3、96–118 需求 9/10）。
- `.kiro/specs/20261125-spec-plugin-config-unified/design.md`：172–213（覆盖表）、288–305（CFG-6）、434–500（CFG-16–20）。
- `.kiro/specs/20261125-spec-plugin-config-unified/ui-design.md`：40–58（SC-01/SC-02）。
- `.kiro/specs/20261125-spec-plugin-config-unified/brief.md`：40–75（MCP 三段、四档、切分表、下一步）。
- `docs/standards/README.md`：1–116（全读）。
- `packages/dsh-open-design-mcp/src/client/components/settings/card-model.ts`：90–180。
- `packages/dsh-open-design-mcp/src/client/components/settings/probe-result.tsx`：110–170。
- `packages/dsh-open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.tsx`：130–145、240–260、295–345、370–382。
- `packages/dsh-open-design-mcp/src/client/components/settings/card-api.ts`：70–80。
- `packages/dsh-open-design-mcp/src/client/i18n/index.ts`：138–170、207。
- `packages/dsh-open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.module.css`：50–105。
- `packages/dsh-open-design-mcp/src/behaviors/status.ts`：40–100。
- `packages/dsh-open-design-mcp/src/shared/server.ts`：44–70。
- `packages/dsh-open-design-mcp/tests/client/components/settings/probe-result.spec.tsx`：130–190、236–335（grep 行号）。
- `packages/dsh-open-design-mcp/tests/client/components/settings/settings-card.spec.tsx`：100–110、160–180、206–226。
- `packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.tsx`：96–155、170–205、236–270。
- `packages/dsh-figma-mcp/src/client/i18n/index.ts`：76–100。
- `packages/dsh-plugin-shared/src/client/i18n/shell-text.ts`：44–56、92–102。
- `~/Workspaces/deepseek-harness/packages/client/ui-theme/src/styles/design-platform.css`：253、260、288、290、291、294、295。

---

## 九、结论

第一轮 7 条必改 6 条落地、1 条部分落地（CFG-16 判定①的分母与②/③仍把两类自拟句算进去）。本轮重跑的两包测试与全部关键读数（67 个取词点、1 处中文字面量、figma/od 结果条目 N0/N1、CFG-19 五支切分与两基准、CFG-20 的 8/3 支）与回执一致，没有发现读数造假。阻塞项是三条口径/跨条缺陷：CFG-16 的自拟句排除不完整（必改 1）、CFG-16 与 CFG-19 单键切分的命中口径冲突（必改 2）、CFG-19 判定缺占位符插值口径导致现行 od 页面被误判（必改 3）。三条都给了可直接替换的句子，改完即可进入下一轮。

model=deepseek-v4.1-flash
reasoning_effort=high
