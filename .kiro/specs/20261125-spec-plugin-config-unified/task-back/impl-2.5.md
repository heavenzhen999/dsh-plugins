READY_FOR_REVIEW · E 组五条（CFG-16 – CFG-20）已按五段式追加到目标文件末尾，A–D 组零改动、相对 HEAD 只增不删（0 删除、单一末尾 hunk）；自验四项零偏差，`check:standards` 只剩既有的「本文件未在标准索引登记」一处非零（与开工前基线相同）。

## 落点

- 文件：`docs/standards/2-client-配置项形态.md`
- 组标题：`### E 文案、MCP 三段与状态`（文件第 206 行）
- 条款区间：`## R-2-CL-CFG-16 · 配置页文案一律取自包内字典` – `## R-2-CL-CFG-20 · 状态说明句须含一个可执行动作`（第 208 – 274 行）
- 行数：202 → 274（本票自身 +72 行）；相对 HEAD（40 行）新增 234 行、删除 0 行，单一 hunk `@@ -40,0 +41,234 @@`，位于文件末尾（234 行含开工前 A–D 组已存在但未提交的增量；本票只追加 E 组，不改其任何一行）
- 每条均由「条款 / 派生约束 / 违规形态 / 判定方式 / 实测依据」五段构成；CFG-18 / CFG-20 的判定方式为「人工核验 + 核对步骤 + 期望值」
- 未改：A–D 组任何一行、文件抬头、`docs/standards/README.md`、`docs/门禁规范.md`、`packages/**`、`scripts/**`；未提交 git

## 五条要点表

| 编号 | 标题 | 一句话要点 | 判定手段 |
| --- | --- | --- | --- |
| R-2-CL-CFG-16 | 配置页文案一律取自包内字典 | 可见文案逐条命中该包 `zh` 字典（含共享通用层合并）；字典未覆盖只放行「范围说明 / 状态说明」两类整句且句号结尾；不得拼句 | 静态扫描（字典值集合比对、中文字面量与拼句扫描）+ spec（替换字典整体换词） |
| R-2-CL-CFG-17 | MCP 类配置页固定「参数 → 验证 → 状态」三段 | 段数恰三、不换序、不重复、不加段标题；说明块与操作行不计段；测试与状态分两行；测试结果只在点过之后出现；状态随读数更新 | spec（段序、段标题、行容器、三快照结果节点）+ 静态（段名字面量） |
| R-2-CL-CFG-18 | 状态四档与分档判据 | 灰（未配置 / 已停用 / 连接中 / 读数未知）、绿（能用）、黄（部分可用且可自修）、红（失败且需先动环境）；四档是可用档位、不要求凑齐；按渲染色与语义判，不按内部命名个数判 | 人工核验（列分支 → 问档位与「是否需先动环境」→ 比对宿主色），期望每分支归四档之一 |
| R-2-CL-CFG-19 | 徽章取状态句首个分句 | 切在最早的「：」「，」「（」之前，切在「（」时去掉配对「）」；字典已分两键的直接取两键、不切 | spec（徽章文本 = 首分句或徽章键值）+ 静态（徽章键无分隔符、非空、两键不互换） |
| R-2-CL-CFG-20 | 状态说明句须含一个可执行动作 | 说明句要有「动作 + 对象」，成功态同样写下一步；已完成 / 进行中事件、错误分类、判定词都不算动作；测试结果行不判 | 人工核验（逐句问「下一步做什么、对什么对象做」），期望无动作说明句 0 条 |

## 自验原文

### 1) 条款编号 1–20 连续

```text
$ grep -cE '^## R-2-CL-CFG-' docs/standards/2-client-配置项形态.md
20
$ grep -oE '^## R-2-CL-CFG-[0-9]+' docs/standards/2-client-配置项形态.md | sed 's/.*CFG-//' | paste -sd, -
1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20
$ grep -nE '^## R-2-CL-CFG-' docs/standards/2-client-配置项形态.md | sed -E 's/^(.*):## (R-2-CL-CFG-[0-9]+) · .*/\1 \2/' | tail -5
208 R-2-CL-CFG-16
222 R-2-CL-CFG-17
236 R-2-CL-CFG-18
250 R-2-CL-CFG-19
264 R-2-CL-CFG-20
```

### 2) 组标题次序

```text
$ grep -nE '^### ' docs/standards/2-client-配置项形态.md
12:### A 落点与注册
44:### B 复位与状态
76:### C 形态与写入
132:### D 组件与样式
206:### E 文案、MCP 三段与状态
```

### 3) 只增不删、单一末尾 hunk

```text
$ git diff --numstat docs/standards/2-client-配置项形态.md
234	0	"docs/standards/2-client-\351\205\215\347\275\256\351\241\271\345\275\242\346\200\201.md"
$ git diff -U0 docs/standards/2-client-配置项形态.md | grep '^@@'
@@ -40,0 +41,234 @@
$ wc -l docs/standards/2-client-配置项形态.md
     274 docs/standards/2-client-配置项形态.md
```

### 4) 规划坐标与 kiro 路径泄漏

```text
$ grep -nE '\.kiro|需求 ?[0-9]' docs/standards/2-client-配置项形态.md; echo RC=$?
RC=1
```

零命中。RC=1 是 grep「无匹配」的约定，不是命令写错。

### 5) `pnpm check:standards`

```text
$ pnpm check:standards > /tmp/s25.log 2>&1; echo RC=$?; tail -n 20 /tmp/s25.log
RC=1
$ node scripts/check-standards.mjs
docs/standards/2-client-配置项形态.md: -: 主题文件未在 docs/standards/README.md §1 登记
check:standards失败（1 处）
[ELIFECYCLE] Command failed with exit code 1.
```

失败项只剩「本文件未在标准索引登记」一类，即 3.1 票的登记面；本票开工前对同一文件跑基线也是同一处 1 条（`check:standards失败（1 处）`），未新增失败。

### 6) 五段式齐备（逐条）

```text
$ for n in 16 17 18 19 20; do printf 'CFG-%s: ' "$n"; awk "/^## R-2-CL-CFG-$n /{f=1;next} /^## R-2-CL-CFG-/{f=0} f" docs/standards/2-client-配置项形态.md | grep -oE '^\*\*(条款|派生约束|违规形态|判定方式|实测依据)\*\*' | paste -sd, -; done
CFG-16: **条款**,**派生约束**,**违规形态**,**判定方式**,**实测依据**
CFG-17: **条款**,**派生约束**,**违规形态**,**判定方式**,**实测依据**
CFG-18: **条款**,**派生约束**,**违规形态**,**判定方式**,**实测依据**
CFG-19: **条款**,**派生约束**,**违规形态**,**判定方式**,**实测依据**
CFG-20: **条款**,**派生约束**,**违规形态**,**判定方式**,**实测依据**
```

### 7) 写入前照字面预跑判定（补充读数）

（a）CFG-16 中文字面量扫描，脚本 `/tmp/cfg16-scan.cjs`（去块注释与行注释后，扫 `packages/*/src/client/components/settings/**` 的引号字面量）：

```bash
cat > /tmp/cfg16-scan.cjs <<'EOF'
const fs = require('fs'), path = require('path')
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(d, e.name)
  return e.isDirectory() ? walk(p) : /\.(ts|tsx)$/.test(e.name) ? [p] : []
})
const dirs = fs.readdirSync('packages').map((p) => `packages/${p}/src/client/settings`).filter((d) => fs.existsSync(d))
let hits = []
for (const d of dirs) for (const f of walk(d)) {
  const s = fs.readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
  for (const m of s.matchAll(/(["'`])((?:(?!\1).)*[\u4e00-\u9fff](?:(?!\1).)*)\1/g)) hits.push(`${f}:${m[2].trim()}`)
}
console.log(`files=${dirs.length} hits=${hits.length}`)
hits.forEach((h) => console.log(h))
EOF
```

```text
$ node /tmp/cfg16-scan.cjs
files=10 hits=1
packages/dsh-open-design-mcp/src/client/components/settings/card-api.ts:globalThis.fetch 不可用
```

唯一命中是 `throw` 的异常消息，按 CFG-16 的判面边界不渲染、不判红。

（b）CFG-19 切分演练与双键徽章键检查，脚本 `/tmp/cfg19-split.cjs`：

```bash
cat > /tmp/cfg19-split.cjs <<'EOF'
const fs = require('fs')
const entries = (f) => {
  const s = fs.readFileSync(f, 'utf8')
  const b = s.slice(s.indexOf('export const zh = {'), s.indexOf('} satisfies'))
  return [...b.matchAll(/\[KEY\.(\w+)\]:\s*(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")/g)].map((m) => [m[1], m[2] ?? m[3]])
}
const cut = (s) => {
  const i = s.search(/[：，（]/)
  if (i < 0) return [s, '']
  let rest = s.slice(i + 1)
  if (s[i] === '（' && rest.endsWith('）')) rest = rest.slice(0, -1)
  return [s.slice(0, i).trim(), rest]
}
console.log('== figma 状态句按 CFG-19 切分 ==')
for (const [k, v] of entries('packages/dsh-figma-mcp/src/client/i18n/index.ts').filter(([k]) => k.startsWith('status'))) {
  const [badge, sentence] = cut(v)
  console.log(`${k} | 徽章=${badge} | 说明句=${sentence}`)
}
console.log('== open-design 徽章键含分隔符? ==')
for (const [k, v] of entries('packages/dsh-open-design-mcp/src/client/i18n/index.ts').filter(([k]) => /^status(Idle|Disabled|Unparsed|Connecting|Connected|Failed)$/.test(k))) {
  console.log(`${k} | ${/[：，（]/.test(v)} | ${v}`)
}
EOF
```

```text
$ node /tmp/cfg19-split.cjs
== figma 状态句按 CFG-19 切分 ==
statusReady | 徽章=已连接 | 说明句=Figma 插件在线
statusPluginDisconnected | 徽章=桥已启动 | 说明句=但 Figma 插件未连接（在目标文件里运行 Figwright 插件）
statusUnmounted | 徽章=未启用 | 说明句=打开上方开关并在 Figma 里运行插件
statusDependencyMissing | 徽章=依赖未安装 | 说明句=找不到 @figwright/mcp 入口
statusUnknown | 徽章=状态未知 | 说明句=宿主未返回状态面；打开本卡会重试一次
== open-design 徽章键含分隔符? ==
statusIdle | false | 未配置
statusDisabled | false | 已停用
statusUnparsed | false | 配置无法解析
statusConnecting | false | 连接中…
statusConnected | false | 已连接 · {count} 个工具
statusFailed | false | 连接失败
```

两支切在「（」处，配对「）」按本条去掉；未去掉时演练会得到「…运行插件）」的残括号句，故正文补了配对规则。六个徽章键的 `/[：，（]/` 检查全为 `false`，双键分支与切分规则不冲突。

（c）CFG-18 色调底稿：

```text
$ rg -n '^\.badge|data-tone|color: var\(--dsw-alias-(label-secondary|state-success-primary|state-warn-primary|state-error-primary)' packages/dsh-open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.module.css | head -12
56:/* —— 状态徽标（色调由 `data-tone` 决定） —— */
57:.badge {
66:  color: var(--dsw-alias-label-secondary);
72:.badge[data-tone='ok'] {
74:  color: var(--dsw-alias-state-success-primary);
77:.badge[data-tone='warn'] {
79:  color: var(--dsw-alias-state-warn-primary);
82:.badge[data-tone='fail'] {
84:  color: var(--dsw-alias-state-error-primary);
88:.badge[data-tone='off'] {
92:.badge[data-tone='off'] .dot {
148:  color: var(--dsw-alias-label-secondary);
```

57–70 是默认灰（`--dsw-alias-label-secondary`，:66），72/77/82 是绿 / 黄 / 红，88 的 `off` 只加虚线边框、`idle` 不另立规则，两者同落默认灰；五个 tone 名归四色档、无第五色，这是 CFG-18「不按内部命名个数判」的实测底稿（:148 是 `.ghost` 按钮的普通字色，不属徽章色调）。

（d）CFG-19 无「取首分句」实现：

```text
$ rg -n "split\(/\[：，（\]|indexOf\('：'\)|首分句|firstClause" packages/*/src -g '*.ts' -g '*.tsx'; echo RC=$?
RC=1
```

零命中。故 CFG-19 的切分只能由 spec 从状态句原文计算，正文已写明。

## 偏差与遗留

1. **字典文件路径**
   - 票面写什么：CFG-16「文案在该包 `src/client/locales.ts` 的 `zh` 字典逐条可查」。
   - 实际怎么做：正文写「现行落点是 `packages/<包名>/src/client/i18n/index.ts` 的 `export const zh`（仓内注释与用例沿称 `locales.ts`）」。
   - 为什么：仓内不存在 `src/client/locales.ts`（`find packages -name locales.ts` 零命中；实际字典在 `src/client/i18n/index.ts`，两包分别为 :141 与 :78），而键集用例恰名为 `tests/client/i18n/locales.spec.ts`，共享包注释（`plugins-settings-seat.ts:43`、`src/host/i18n/text.ts:3`）也沿称 `locales.ts`。写 `locales.ts` 会指向不存在的路径、条款不可复跑，故取真实路径并注明沿称。

2. **文案判定面的边界**
   - 票面写什么：CFG-16 要求「配置页上的每一条文案」都能查到，未区分字典合并层、宿主组件 chrome、运行时取值、异常消息。
   - 实际怎么做：正文把判定面收敛为「本包自持的可见文案」，并把注册时并入的共享通用层 `SHELL_TEXT_ZH` 计入同一份字典；宿主组件 chrome、包短名 / 端点 / 错误原文这类运行时取值、`throw` 异常消息明确不在判面。
   - 为什么：不收敛会把共享壳的「已更新」「更新失败」、卡头 `（dsh-figma-mcp）` 括注、`globalThis.fetch 不可用` 这类非本包文案判红；边界已在正文与实测依据逐项写明，不留「一般不判」的活口。

3. **段序的判定面**
   - 票面写什么：CFG-17 只写「配置页固定按 参数 → 验证 → 状态」，未说折叠态与卡头怎么算。
   - 实际怎么做：正文写「段序按展开态页面的文档顺序判（卡头与卡体一并计入）；折叠态只显示状态与动作，不做段序判定」。
   - 为什么：折叠态只有状态与动作、参数段与验证段都不在屏上，按段序判会把所有折叠卡判红；展开态才是三段并存的阅读面。

4. **设计稿落位与段序冲突（遗留）**
   - 票面 / 需求写什么：固定「参数 → 验证 → 状态」。
   - 实际怎么做：正文按需求写段序（状态段不得先于参数段），实测依据把 `open-design-mcp` 现状（状态徽章与摘要在卡头，`open-design-mcp-settings-card.tsx:247-254`，参数段从 :300 起、验证段 :341-361）记为待迁移现状。
   - 为什么：设计稿 `design/open-design-mcp/card-expanded.html:36` 也把徽章放在卡头（先于参数段），与需求的段序口径不一致；按需求写条文，设计稿与实现的落位同属待迁移（实现票与后续稿子票承接），本票不改设计件与实现。

5. **分档口径：figma「插件未连接」的黄 / 红**
   - 票面 / 需求写什么：可自修取黄、需先动环境取红；`design.md` 的分档核对步骤把「启动外部程序」列为红。
   - 实际怎么做：正文把「在被操作的应用里运行它的插件」列入黄、把「启动或重启外部程序 / 桥进程」列入红；实测依据把 `statusPluginDisconnected` 归黄，并写明若后续细分为「Figma 未启动」分支则该分支归红。
   - 为什么：设计稿把该支判黄（`brief.md:62` 与状态句表），需求侧核对步骤又把「启动外部程序」列举为红，两份底稿在「运行插件算不算动环境」上不重合；按需求的可自修 / 需动环境两分法把它细化为「应用已开着、只是没连」（黄）与「应用没起」（红），避免该支无判据。

6. **灰档纳入「读数未知」**
   - 票面写什么：CFG-18 灰 = 未配置 / 已停用 / 连接中。
   - 实际怎么做：正文灰档括注「以及读数未知这类非判定态」，并在派生约束里写明暂态与未知态不取黄 / 红。
   - 为什么：figma 的 `statusUnknown`「状态未知（…）」是实际渲染的分支（`figma-mcp/src/client/i18n/index.ts:92`），不归灰就无档可归，会撞「每个状态分支归四档之一」；未知态既不表示能用也不是故障，与灰档语义一致。

7. **CFG-20 的严格度与测试结果行排除**
   - 票面写什么：需求「状态说明句应当给出下一步操作」未限定故障态；票面未说测试结果行怎么算。
   - 实际怎么做：正文对全部状态说明句判（含成功态），并把测试结果行（`testFail` / `testFailedBody`）明确排除；实测依据列出 5 条现状反例：open-design 的 `statusDisabledHint` / `statusConnectingHint` / `statusConnectedHint`，figma 的 `statusReady` / `statusDependencyMissing`。
   - 为什么：需求与设计核对步骤都没有给成功态豁免；测试结果行回答「刚才那次测试的结果」而不是「现在通不通」，设计说明里也逐字保留、不按本条改写，不排除会把结果行判红。

8. **CFG-19 切在「（」后配对「）」的处理**
   - 票面写什么：CFG-19「切在『：』『，』『（』之前」，未说切在「（」之后剩下的配对「）」怎么办。
   - 实际怎么做：正文补「切分点是「（」时，说明句末尾与之配对的「）」一并去掉」，并在实测依据的切分演练里对 figma 的 `statusUnmounted` / `statusUnknown` 两支验证。
   - 为什么：逐字切分会得到「打开上方开关并在 Figma 里运行插件）」这种带残括号的说明句（预跑已复现），与设计给的无括号说明句不一致；补一句配对规则后判定可复跑。

## 未做

- 不登记标准索引 `docs/standards/README.md`（3.1 票承接）、不登记 `docs/门禁规范.md` §1 归属表（3.2 票承接）。
- 不改任何包实现、样式、测试与设计稿；本票只交付条款与口径，实现迁移（OD 状态段位置、figma 徽章、状态说明句补动作、错误前缀拼句等）由后续实现票承接。
- 不改 A–D 组既有条款与文件抬头，不改 `packages/**`、`scripts/**`、`docs/standards/README.md`。
- 不新增门禁脚本与断言本体（判定方式里的 spec 段为待补断言，门禁归属仍为「待落地」）。
- 不提交 git、不推远端。

---

派发信息：`model=deepseek-v4.1-flash`、`reasoning_effort=high`（由 lead 经 cost_route_pick 路由，条目 opencode-go-2）。

## 整改（复核第一轮）

来源：`task-back/review-2.5.md`（NEEDS_WORK：7 条必改 + 10 条建议）。整改时点：目标文件 332 行，E 段 `:206`–`:274`，F 段 `:278`–`:332`（他人所写，本次未参与改动）。改动只落在 CFG-6 与 CFG-16 – CFG-20 六条；A / C / D / F 段逐段指纹在「改后 / 反向还原后」相等（见自验 3）。

### 必改 7 条

1. **CFG-16 判定①自相矛盾 → 改**（条款 :210 未动；派生约束 :212、判定方式 :216）
   - 改法：取面改成「本包自持的可见文案节点」，把条款里的三处收窄搬进判据本身（宿主 chrome 不取、归 `R-2-CL-CFG-11`；端点 / 命令 / 工具名 / 端口 / 路径 / 错误原文不取；条款放行的两类自拟整句单独计数、不混进字典命中）；读数改成分子 / 分母明确的命中率（分母为 0 记「无判面」，不记 0/0），自拟句另立一个 100% 读数，删掉「未命中 0 条」这个与条款打架的口径。派生约束补「非「。」收尾一律不合规」。
   - 重放读数：两包的文案节点全部经 `t(KEY.*)` / `translate(KEY.*)` 取词，共 5 文件 67 行（`card-model.ts` 11、`parse-preview.tsx` 9、`open-design-mcp-settings-card.tsx` 23、`probe-result.tsx` 8、`figma-mcp-settings-card.tsx` 16）；去注释后的中文字面量只剩 1 处 `card-api.ts:76` 的异常消息（不渲染成节点）；两类自拟句 0 条 ⇒ 该读数记「无判面」。期望因此可重放：命中率 100%、未命中 0 条、自拟句判面为空。

2. **CFG-17 判定④读数单位 → 改**（判定方式 :230，实测依据 :232）
   - 改法：单位从「结果区内容节点数」换成「结果条目数」（一次测试结论一块 = 1 条；`testHint` / `testRunningHint` 一类提示句与「测试」按钮不计；进行中的「测试中…」块不计）；写成三步重放（初始取 N0 → 触发测试 → 再取 N1，断言 N1 − N0 = 1，成功 / 失败各一轮）；实测依据按两包各给一条读数。
   - 重放读数：`figma` 结果区文本由 `resultTextOf` 算（`figma-mcp-settings-card.tsx:104-111`，`result === null` 返回 `testHint` 在 :105，成功 / 失败读数在 :106-110），`.testResult` 容器常驻、:219 取文本、:263 渲染 `{text}` ⇒ 初始 N0 = 0、点过后 N1 = 1；`open-design` 的 `ProbeResult` 在 `probe === null` 时 `return null`（`probe-result.tsx:124`）⇒ N0 = 0，点过后 1 个 `.result` 块（`data-state="ok"` :130 / `"fail"` :156）⇒ N1 = 1。
   - 实测跑：`vitest run tests/client/settings` 两包全绿（od 69 passed、figma 19 passed）；`probe-result.spec.tsx` 15 条覆盖三态——`:176` 未点过无结果节点、`:167` 进行中块 `data-state="pending"`、`:184` 成功块 `data-state="ok"`。

3. **CFG-19 双键识别不成立 → 改**（派生约束 :254，判定方式 :258）
   - 改法：识别规则换成「按前端取词映射指认」——徽章键取 `badgeOf` 分支里的 `t(KEY.*)` / `fill(t(KEY.*), …)`，说明键取 `summaryOf` 分支返回表达式的键（转辅助函数的按函数内各 `KEY.*` 成集合，一徽章可对多说明键）；并把 `dsh-open-design-mcp` 的逐支映射写进条款正文（idle 无配置 / idle 有配置 / unparsed 四说明键 / failed / connecting + connected 命令分支）；删掉「不按前端拼键名推断」这句与可执行路径对冲的话；取词函数读不出时改写为人工核验，并给核对步骤与期望（键值逐字相等）。
   - 重放读数：死键 `grep -rn 'statusConnectingHint\|statusConnectedHint' packages/dsh-open-design-mcp/src` → 6 行，全在 `i18n/index.ts`（键名表 :60 / :62、zh :155 / :157、en :237 / :239），`src` 渲染面零命中 ⇒ 两条按「未渲染的条目不判」移出判面；双键分支逐支可在 :254 的映射清单里查到键名。

4. **CFG-19 切分基准两处相反 → 改**（派生约束 :254，判定方式 :258）
   - 改法：统一到「渲染后的状态句」——字典模板先插值、再在渲染文本上取最早分隔符，占位符不再是不可切整体；判定方式同步改写（单键分支按渲染句算首个分句；说明句 = 切点之后剩余部分，切在「（」时去掉配对「）」、再去掉句首连词及其后空白）。
   - 重放读数：见「字面重放 · CFG-19」——五支 figma 单键句的徽章与说明句；假想句 `{reason} · 先启动 Open Design，再点「测试」重试` 插值 `{reason}` =「端口 3000 被占用，进程已退出」后，插值基准得徽章「端口 3000 被占用」、模板基准得「{reason} · 先启动 Open Design」，本条取插值基准。现行字典里没有「占位符落在首个分隔符之前」的单键句，故两包逐句结果不因基准选择而变。

5. **CFG-19 / CFG-20 漏 command 分支、反例是死键 → 改**（条款 :266；派生约束 :254 / :268；判定方式 :258 / :272；实测依据 :260 / :274）
   - 改法：CFG-19 写明 `connecting` / `connected` 是命令分支（说明句 = `status.command`，不切分、不判双键）；CFG-20 在条款 / 派生约束 / 判定方式三处都补命令分支口径（命令即可执行形态，只要求非空、含可执行程序与目标，不套用「动作须写在字典文本自身」；命令缺省落到 `statusIdle` 兜底键时按字典值判）；反例换成 `src` 面真实渲染的三支（od `statusDisabledHint`、figma `statusReady` 与 `statusDependencyMissing`），两条死键移出判面并注明原因。
   - 重放读数：`summaryOf` 返回式 `card-model.ts:167-173`（`return status.command ?? t(KEY.statusIdle)`）；`command` 只在「启用且解析成功」时给出（`behaviors/status.ts:55`）；类型 `command?: string`（`shared/server.ts:64`，注释 :58）⇒ connecting / connected 的说明句实际是运行时命令，按命令判，不按字典键判。

6. **CFG-20 判定③与条款相反 → 改**（判定方式 :272）
   - 改法：删掉「动作与按钮、徽章的动作不重复、不冲突」，③ 改成「新增或修改状态分支时同法重判」+ 命令分支判法。条款正例 `statusIdleHint`（与「粘贴配置」按钮同向）不再被判红。
   - 重放读数：`statusIdleHint`「粘贴 Open Design 的配置后即可在会话里调用它的工具」（`i18n:146`）与卡头「粘贴配置」按钮（`open-design-mcp-settings-card.tsx:258-259`）都指向「粘贴配置」这一动作，按改后判据判过。

7. **CFG-6 与 E 组冲突 → 跨组修订**：见下节「跨组修订（CFG-6）」。

### 建议 10 条

| # | 建议 | 处置 | 落点 / 理由 |
| --- | --- | --- | --- |
| 1 | `resultTextOf` 行号漂移 | 采纳 | CFG-17 实测依据改引 :104-111（`result === null` 在 :105、读数在 :106-110），可复跑 |
| 2 | 缺 brief 的「句首连词剥离」 | 采纳 | CFG-19 派生约束补「连词连同其后的空白一起去掉」；CFG-20 判定①取句同口径；figma 演练说明句改为「Figma 插件未连接（…）」 |
| 3 | 说明块落位放宽未登记 | 采纳 | CFG-17 条款补放宽理由（不承载三段内容、落位不改变内容次序）；偏差 3 增记「放宽」，转收口 |
| 4 | 配对「）」只处理句末、半角未纳入 | 部分采纳 | 配对右括号改为「不论末尾还是句中」（条款 :252）；半角「:」「,」「(」纳入徽章禁入集、不作切分点（派生约束 :254）——URL / 命令行 / 工具名里半角常见，纳入切分会切坏端点与命令 |
| 5 | 段数「恰为三」未限展开态 | 采纳 | CFG-17 派生约束首句：段数与段序均按展开态判 |
| 6 | 未记 figma 不回拉 | 采纳 | CFG-17 实测依据写明「只在挂载时拉一次…属待迁移现状」 |
| 7 | 灰档两个候选色的读法 | 采纳 | CFG-18 判定③「灰取…之一」，期望改「灰取两候选中任一，绿 / 黄 / 红各等于对应一项」 |
| 8 | 「缺徽章 / 状态点」无违规形态 | 采纳 | CFG-18 违规形态新增「状态段只有一行文本、没有徽章与状态点（档位无渲染色载体）」；figma 现状因此落违规，实测依据标待迁移 |
| 9 | 「连接中」缺含动作的正例 | 采纳（换实证） | 灰档正例改用 figma `statusUnmounted`（灰 + 「打开上方开关并在 Figma 里运行插件」），写进 CFG-20 实测依据；「连接中」支走命令分支、不另立字典句，依据写进 CFG-18 实测依据 |
| 10 | 句号口径 | 采纳 | CFG-16 派生约束末句：非「。」收尾一律不合规（含 `.` `?` `!` `）`） |

不采纳 0 条；部分采纳 1 条（建议 4）。

### 跨组修订（CFG-6）

- 授权：lead 裁决（复核必改 7），允许动 B 组一处。
- 实际改了 3 行 4 处（B 段 32 行里只这 3 行变）：
  1. `:66` 标题：「配置页不出现状态徽章」→「配置页不出现覆盖徽章」。
  2. `:68` 条款首句：「配置页不出现状态徽章，不论该徽章表达的是…」→「配置页不出现覆盖徽章——表达「该项已偏离默认」或「该项已保存」的徽章，不论它用哪种文案」；禁用清单（「已覆盖」「已更新」）、空徽章节点、第二种标记三项不变。
  3. `:68` 判定面句：加「但只判覆盖徽章」，并新增分工句「连接状态徽章（状态段里表达可用性档位的徽章）与状态点不属本条：形态与档位归 `R-2-CL-CFG-18`，徽章文案归 `R-2-CL-CFG-19`，说明句归 `R-2-CL-CFG-20`」。
  4. `:70` 判定方式与期望：判定改成「对覆盖徽章禁用清单零命中（连接状态徽章的文案不在判面）」「不存在只有容器类、其内无文案的覆盖徽章节点」「断言无覆盖徽章类节点」；期望三项加注「连接状态徽章不计入这三项读数」。
- 为什么：CFG-6 正文禁的是「已覆盖」「已更新」这类覆盖徽章（与 `R-2-CL-CFG-4` 的「恢复默认」按钮启用态是一对），标题与「覆盖整个配置页」的字面却把 E 组要求的连接状态徽章一并吞掉。收窄只改判定面、不改语义，`R-2-CL-CFG-4` 的「不得出现覆盖徽章」仍只出现在 CFG-6 一处，没有重述到别处。
- 谁判的：lead（复核派发方）。
- 越界自查：B 段指纹变、A / C / D / F 段指纹不变（见自验 3）。

### 字面重放（figma 与 open-design 两包）

前置：两包依赖已装；`cd packages/dsh-open-design-mcp && ../../node_modules/.bin/vitest run tests/client/settings`，figma 包同法。

#### CFG-16 ①

```text
$ grep -cE 't\(KEY\.|translate\(KEY\.' packages/dsh-open-design-mcp/src/client/components/settings/*.ts[x]? packages/dsh-figma-mcp/src/client/components/settings/*.tsx
card-model.ts:11  parse-preview.tsx:9  open-design-mcp-settings-card.tsx:23  probe-result.tsx:8
figma-mcp-settings-card.tsx:16  （合计 67；card-api.ts / register.ts 为 0，未列）
$ grep -rnE "'[^']*[一-龥][^']*'|\"[^\"]*[一-龥][^\"]*\"" <两包 settings> | grep -vE ':[0-9]+:\s*(\*|//|/\*)' | wc -l
1
$ grep -rnE "'[^']*[一-龥][^']*'|\"[^\"]*[一-龥][^\"]*\"" <两包 settings> | grep -vE ':[0-9]+:\s*(\*|//|/\*)'
packages/dsh-open-design-mcp/src/client/components/settings/card-api.ts:76:  if (typeof impl !== 'function') throw new Error('globalThis.fetch 不可用')
```

读数：67 个取词点在渲染时给出字典值（`settings-card.spec.tsx:104-107`、:168-178 逐条断言徽章 / 摘要等于 `zh[...]`）⇒ 未命中 0；中文字面量唯一 1 处是异常消息、不渲染成文案节点；两类自拟句 0 条 ⇒ 自拟句读数「无判面」。与条款改动后的期望一致。

#### CFG-17 ④

```text
$ grep -n "result === null\|{text}\|const text = resultTextOf" packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.tsx
105:  if (result === null) return t(KEY.testHint)
219:  const text = resultTextOf(t, result)
256:            result === null
263:          {text}
$ grep -n "probe === null\|data-state" packages/dsh-open-design-mcp/src/client/components/settings/probe-result.tsx
124:  if (probe === null) return null
130:      <div className={styles.result} data-state="ok" data-testid={PROBE_RESULT_TESTID} role="status">
156:    <div className={styles.result} data-state="fail" data-testid={PROBE_RESULT_TESTID} role="status">
```

读数：figma 初始容器内是 `testHint`（说明文案，不计条目）⇒ N0 = 0，点过后文本换成 `testOk` / `testFail` 插值文本 ⇒ N1 = 1；od 未点过不渲染 ⇒ N0 = 0，点过后 1 个结果块 ⇒ N1 = 1。两包增量均 1，与期望「未点过 0 条、点过后新增 1 条」一致。
实测跑：od `Test Files 7 passed (7) / Tests 69 passed (69)`，figma `Test Files 2 passed (2) / Tests 19 passed (19)`。

#### CFG-19

```text
$ node -e '<本节末的重放脚本>'
徽章「已连接」 说明句「Figma 插件在线」
徽章「桥已启动」 说明句「Figma 插件未连接（在目标文件里运行 Figwright 插件）」
徽章「未启用」 说明句「打开上方开关并在 Figma 里运行插件」
徽章「依赖未安装」 说明句「找不到 @figwright/mcp 入口」
徽章「状态未知」 说明句「宿主未返回状态面；打开本卡会重试一次」
插值基准: 端口 3000 被占用
模板基准: {reason} · 先启动 Open Design
```

读数：五支徽章与条款算出的首个分句逐字相等、都不含两组禁入符号（全角 / 半角）；说明句切在「（」的两支去掉配对「）」、figma 第二支去掉句首「但」。od 侧是双键 / 命令分支，按 :254 映射清单逐支取键、不切分；六枚徽章键值对两组禁入符号逐键零命中。

#### CFG-20（人工核验面按核对步骤重放）

| 包 | 分支 | 说明句（取词后） | 判定 |
| --- | --- | --- | --- |
| od | idle（无配置） | `statusIdleHint`「粘贴 Open Design 的配置后即可在会话里调用它的工具」 | 过（动作：粘贴） |
| od | idle（有配置） | `statusDisabledHint`「配置已保存 · mcp__open-design__* 已从工具列表移除」 | 不过（待迁移） |
| od | unparsed ×4 | 「… · 展开配置区去改」 | 过（动作：展开配置区） |
| od | connecting | `status.command` | 过（命令分支：非空 + 可执行程序与目标） |
| od | connected | `status.command` | 过（同上） |
| od | failed | `statusFailedHint`「{reason} · 先启动 Open Design，再点「测试」重试」 | 过（动作：启动、点「测试」） |
| figma | ready | 说明句「Figma 插件在线」 | 不过（待迁移） |
| figma | plugin-disconnected | 说明句「Figma 插件未连接（在目标文件里运行 Figwright 插件）」 | 过（动作：运行插件） |
| figma | unmounted | 说明句「打开上方开关并在 Figma 里运行插件」 | 过（灰档正例，动作：打开开关、运行插件） |
| figma | dependency-missing | 说明句「找不到 @figwright/mcp 入口」 | 不过（待迁移） |
| figma | unknown | 说明句「宿主未返回状态面；打开本卡会重试一次」 | 过（动作：打开本卡） |

合计 11 支：过 8（其中命令分支 2 支）、不过 3（均为待迁移现状，已在实测依据列出）。

#### CFG-19 重放脚本（`node -e "$(...)"` 可直接复跑）

```js
const F=["：","，","（"];
function c(s){let i=-1;for(const d of F){const j=s.indexOf(d);if(j>=0&&(i<0||j<i))i=j}
 if(i<0)return[s.trim(),""];let r=s.slice(i+1);
 if(s[i]==="（"){const k=s.indexOf("）",i+1);if(k>=0)r=s.slice(i+1,k)+s.slice(k+1)}
 return[s.slice(0,i).trim(),r.trim().replace(/^(但|且|并)\s*/,"")]}
const L=["已连接：Figma 插件在线","桥已启动，但 Figma 插件未连接（在目标文件里运行 Figwright 插件）","未启用（打开上方开关并在 Figma 里运行插件）","依赖未安装：找不到 @figwright/mcp 入口","状态未知（宿主未返回状态面；打开本卡会重试一次）"];
for(const s of L){const [b,r]=c(s);console.log("徽章「"+b+"」 说明句「"+r+"」")}
const T="{reason} · 先启动 Open Design，再点「测试」重试",R="端口 3000 被占用，进程已退出";
console.log("插值基准:",c(T.replace("{reason}",R))[0]);console.log("模板基准:",c(T)[0])
```

### 自验原文

```text
$ grep -nE '^## R-2-CL-CFG-' docs/standards/2-client-配置项形态.md | wc -l
24
$ grep -nE '^## R-2-CL-CFG-' docs/standards/2-client-配置项形态.md | tail -2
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
292	0	"docs/standards/2-client-配置项形态.md"
$ git diff -U0 -- docs/standards/2-client-配置项形态.md | grep '^@@'
@@ -40,0 +41,292 @@
$ grep -nE '\.kiro|需求 ?[0-9]' docs/standards/2-client-配置项形态.md; echo RC=$?
RC=1
$ wc -l docs/standards/2-client-配置项形态.md
332
$ pnpm check:standards > /tmp/s25fix.log 2>&1; echo RC=$?; tail -n 20 /tmp/s25fix.log
RC=1
docs/standards/2-client-配置项形态.md: -: 主题文件未在 docs/standards/README.md §1 登记
check:standards失败（1 处）
[ELIFECYCLE] Command failed with exit code 1.
```

内容级比对（不是行数）：

```text
$ python3 /tmp/s25_verify3.py
反向还原 E 段 sha256: ccb81338ee94201b750859dd398a38b7dcd97e96a0f54d7ab5d4258df738edb9
复核基线           : ccb81338ee94201b750859dd398a38b7dcd97e96a0f54d7ab5d4258df738edb9
A: 改后 1e145c562587e2e5 / 还原 1e145c562587e2e5 / 等
B: 改后 1e0b41185b790ab8 / 还原 5df7e9e740f5c1df / 不等
C: 改后 a488dacb91195a81 / 还原 a488dacb91195a81 / 等
D: 改后 4b82097ec3f15e17 / 还原 4b82097ec3f15e17 / 等
E: 改后 64273fe8be1632f9 / 还原 974b649989c15158 / 不等
F: 改后 478b0a7f9ed14ec1 / 还原 478b0a7f9ed14ec1 / 等
```

说明：把本轮改动逐条反向还原后，E 段（206–274）sha256 等于复核记录里的基线 `ccb81338…edb9`——既证明改动就是这些替换、也证明 E 段之外没被动过；A / C / D / F 段在「改后 / 还原后」指纹相等。B 段不等是本轮唯一的跨组修订（CFG-6 三行）。

### 偏差登记增量

- **偏差 3 补记（说明块落位放宽）**：票面与 brief 写「三段之后容许一个说明块」，条款写成「落位不参与段序判定」（figma 的「使用前置」实测在参数段与验证段之间）。放宽理由已写进条款正文；按《规范维护》§2.5 属需收口确认的口径，转收口。
- **偏差 8 修订（配对「）」与半角符号）**：配对右括号改为「不论落在末尾还是句中」；半角「:」「,」「(」不纳入切分点（理由：URL / 命令行 / 工具名里常见，纳入会切坏端点与命令）、纳入徽章禁入集。前半句是原偏差的补全，后半句是本轮新增取舍。
- **偏差 9 新增（CFG-6 跨组收窄）**：见「跨组修订（CFG-6）」，属跨组修订、单列登记，未悄悄改。
- 偏差 4 / 5 / 6 的收口项不变（设计稿卡头徽章落位、figma 黄 / 红细分、灰档「读数未知」扩展）。

### 遗留（11 条）

1. 判定方式的 spec 段与静态段仍无断言本体（门禁归属 3.2 票）。
2. 标准索引未登记（3.1 票），`check:standards` 仍报且只报这 1 处。
3. figma 状态行只在挂载时拉一次，保存 / 启用 / 清除后不回拉（CFG-17 待迁移）。
4. figma 状态段仍无徽章与状态点、没有档位色（CFG-18 违规形态，待迁移）。
5. od 状态段在卡头、正文缺状态段，与段序不符（CFG-17 待迁移）。
6. od `statusDisabledHint` 说明句无动作（CFG-20 待迁移）。
7. figma `statusReady` / `statusDependencyMissing` 说明句无动作（CFG-20 待迁移）。
8. od `connecting` / `connected` 说明句是运行时命令、无可读动作（判法已豁免，可读性待补）。
9. od 展开态 `错误：` + 原文的拼句（CFG-16 待迁移）。
10. 设计稿卡头徽章落位与需求段序冲突（转收口，需重绘票）。
11. 说明块落位放宽、灰档「读数未知」扩展、figma 黄 / 红细分三项待收口确认。

---

派发信息：`model=deepseek-v4.1-flash`、`reasoning_effort=high`（本回执由整改轮续写，路由沿用）。
