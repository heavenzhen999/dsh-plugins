## 复核（第一轮）

**Verdict**: NEEDS_WORK

复核时点：目标文件 274 行，`### E` 自 :206，E 段（206–274）sha256 = `ccb81338ee94201b750859dd398a38b7dcd97e96a0f54d7ab5d4258df738edb9`。下文行号按此版本，每条结论都附原文引文；D 组整改导致行号漂移时以引文为准。

### 票面逐项对照

| # | 票面项（2.5 票面 / 需求） | 判定 | 依据 |
| --- | --- | --- | --- |
| 1 | 编号 CFG-16 – CFG-20、组标题 `### E` 追加在 A–D 之后 | 对得上 | `grep -nE '^## R-2-CL-CFG-'` 得 1–20 连续，末五条 208/222/236/250/264；`grep -nE '^### '` 得 12/44/76/132/206 |
| 2 | 五条各自「条款 / 派生约束 / 违规形态 / 判定方式 / 实测依据」齐备 | 对得上 | 五条五段逐条 grep 齐（见「前提核对」） |
| 3 | 判定方式写手段 + 期望值，且期望值可由命令/扫描重放 | 对不上 | CFG-16 判定①（:216）、CFG-17 判定④（:230）、CFG-19 判定（:258）、CFG-20 判定③（:272）四处与各自条款冲突或不可重放，见必改 1/2/3/4/6 |
| 4 | CFG-18 人工核验写出「核对步骤 + 期望值」 | 对得上 | :244 步骤 ①②③ + 期望（第五档 0 个、缺档不扣分） |
| 5 | CFG-20 人工核验写出「核对步骤 + 期望值」 | 对得上（形式） | :272 步骤 ①②③ + 期望；内容冲突记必改 6 |
| 6 | 不留「符合设计」这类无判据表述 | 对得上 | E 段 `grep -nE '符合设计|语义正确|基本符合|一般来说|适当|大体'` → RC=1 |
| 7 | 票面 CFG-16「文案在该包 `src/client/locales.ts` 的 `zh` 字典」 | 对不上但有据 | 仓内不存在 `locales.ts`（见前提核对）；条款改为 `src/client/i18n/index.ts` 并注明沿称，偏差 1 已登记且核实为真 |
| 8 | CFG-16 字典未覆盖只放行范围说明/状态说明且以句号结尾 | 对不上 | 条款 :210 有，但判定方式 :216 要求「每个可见文案节点…未命中数为 0」，把两类自拟句与宿主 chrome、运行时取值一并判红，见必改 1 |
| 9 | CFG-16 不得拼接字典之外的句子 | 对得上 | :210 判据（两段字典文案或字典+运行时拼句）；:218 已指出现行一处 `错误：${transportError}` |
| 10 | CFG-17 三段固定、段数不增不减不换序、不加段标题 | 对得上 | :224 条款 + :226 派生约束的段标题定义（只认「参数/验证/状态」三个段名标题）；段数未限展开态记建议 |
| 11 | CFG-17「测试」与状态分两行 | 对得上 | 双包实测可指：od `.row`（:341）对 `.head`（:243）；figma `.testRow`（:243）对 `.statusRow`（:266） |
| 12 | CFG-17 测试结果只在点过之后出现 | 对不上 | 条款 :224 允许 `testHint` 常驻结果区，判定方式 :230 却要求未点过「结果区内容节点数 0」；figma 未点过时结果区恒有 `testHint`（`figma-mcp-settings-card.tsx:105/263`），见必改 2 |
| 13 | CFG-17 状态随读数持续更新 | 对不上但有据 | 条款要求「保存、启用、清除等动作之后」随之更新；figma 只在挂载时拉一次（:179-193），回执 :232 未记，属待迁移未申明 |
| 14 | CFG-17 三段之后容许一个说明块、不算第四段 | 对不上但有据 | 票面/brief:51 写「三段之后」，条款 :224 放宽为「落位不参与段序判定」（figma 的「使用前置」在参数段与验证段之间），属未登记偏差，见建议 3 |
| 15 | CFG-18 四档与灰档三态 | 对得上 | :238 四档；灰档增「读数未知」由偏差 6 登记，实测 figma `statusUnknown` 确实渲染（:127） |
| 16 | CFG-18 分档判据（可自修黄 / 需先动环境红）与颜色判据到 token | 对得上 | :238 逐档写 token；宿主 `design-platform.css:290/294/295` 核实 token 存在 |
| 17 | CFG-18 四档是可用档位、不要求凑齐 | 对得上 | :240「不是必填清单…缺黄 / 红不扣分」 |
| 18 | CFG-19 徽章取状态句首分句（切「：」「，」「（」之前） | 对不上 | 双键识别规则不成立（必改 3）、切分基准两处矛盾（必改 4）、`summaryOf` 的 command 分支未覆盖（必改 5） |
| 19 | CFG-19 字典已分两键的直接用两键、不切 | 对不上 | 现行 `connected` / `connecting` 的说明文本取自 `status.command`，不是说明键（必改 5） |
| 20 | CFG-20 状态说明句须含可执行动作 | 对不上 | 条款 :266 与判定方式 :272③「动作与按钮不重复」相反（必改 6）；实测依据列了两条不渲染的死键（必改 5） |
| 21 | CFG-20 测试结果行不在判面 | 对得上 | `testFail` 在 figma `.testRow`（:86 / :243-265）、`testFailedBody` 在 od `ProbeResult`（`probe-result.tsx:162`），确属结果区 |
| 22 | 需求 9.1 每条文案可在字典查到 | 对得上但有据 | 条款 :210 收窄到「本包自持的可见文案」并排除宿主 chrome/运行时取值，偏差 2 登记；判定方式① 未落地该收窄（必改 1） |
| 23 | 需求 9.2 未覆盖句子只两类 + 句号 | 对不上 | 判定方式 :216「未命中 0」与 :210 自拟句放行冲突（必改 1） |
| 24 | 需求 9.3 不自行拼接字典之外的句子 | 对得上 | :210 / :214 拼句判据 |
| 25 | 需求 10.1 参数 → 验证 → 状态 | 对得上但有据 | 条款 :224 按需求写；设计稿 HTML 卡头徽章与需求冲突，偏差 4 登记 |
| 26 | 需求 10.2 两行 / 结果只在点过后 / 状态持续更新 | 对不上 | 判定方式④ 与条款冲突（必改 2）；figma 不回拉未记（#13） |
| 27 | 需求 10.3 四档 | 对得上 | :238；灰档「读数未知」扩展由偏差 6 登记 |
| 28 | 需求 10.4 可自修黄 / 需动环境红 | 对得上 | :238 分档判据；figma 黄/红细分由偏差 5 登记 |
| 29 | 需求 10.5 徽章取首个分句 | 对不上 | 同 #18 |
| 30 | 需求 10.6 说明句给出下一步 | 对不上 | 同 #20 |
| 31 | 需求 10.7 四档是可用档位 | 对得上 | :240 |

### 硬伤（必改）

**必改 1 · CFG-16 判定方式的取面与期望值同条款冲突（会把合规文本判红）**
- 位置：`:216`「① 取配置页渲染树里每个可见文案节点的文本…断言每条都能在包 `zh` 字典（含注册时并入的 `SHELL_TEXT_ZH`）的值集合里同形命中，未命中数为 0」，同句期望「字典未命中 0 条、…自拟句结尾合规 100%」；对照 `:210`「字典未覆盖时只放行两类整句自拟」「判定面只取本包自持的可见文案…宿主组件自带、按宿主字典取词的 chrome 文案不按本条判」。
- 为什么是硬伤：条款与需求 9.2 明确允许字典未覆盖的两类自拟句，判定方式① 却要求「每个可见文案节点」都命中字典、「未命中 0 条」——同一行的期望值里又写「自拟句结尾合规 100%」，自相矛盾。照字面执行会判红三类合规文本：① 两类自拟句；② 宿主组件 chrome（不在包字典）；③ 端点、错误原文、命令这类运行时取值（条款明确不算文案）。偏差 2 的收敛只落在条款，没有落到判定方式。
- 建议改法：① 的取面改为「本包自持的可见文案节点」，并按偏差 2 写明三类排除；断言拆两条——字典命中数（对字典条目）与自拟句合规数（对两类 + 以「。」结尾）分开计数，期望值分别写 0 与 100%。

**必改 2 · CFG-17 判定方式④ 的读数单位与条款的排除项不对齐**
- 位置：`:230`「④ 以「未点过」「点过且成功」「点过且失败」三个快照各断言一次结果区内容节点数（依次为 0、1、1）」；对照 `:224`「结果区内显示说明文案（字典 `testHint` 一类）不算结果」。
- 为什么是硬伤：figma 未点过时结果区恒渲染 `text = t(KEY.testHint)`（`figma-mcp-settings-card.tsx:104-111`，:263 渲染 `{text}`），按「内容节点数」得 1，与期望 0 冲突；od 成功态 `ProbeResult` 渲染标题、正文、工具列表与耗时（`probe-result.tsx:126-150`），节点数远大于 1，与期望 1 冲突。照字面执行会把两包都判红，且期望值无法重放（违《规范维护》§2.3「期望值须能由命令或扫描重放」）。
- 建议改法：读数单位写死为「结果条目数（成功读数 / 失败原因 / 耗时）」，并注明 `testHint` 类说明文案不计；三个快照的期望值保持 0 / 1 / 1。

**必改 3 · CFG-19 的双键分支识别规则在现行实现上不成立、且排除了唯一可机械执行的路径**
- 位置：`:254`「双键分支按「字典里同时存在徽章键与说明键两个条目」指认（如 `statusConnected` / `statusConnectedHint`），不按前端拼键名推断」；`:258`「双键分支改为断言徽章文本等于徽章键值、说明文本等于说明键值」。
- 为什么是硬伤：`open-design` 的 `statusUnparsed` 是「1 个徽章键 + 4 个说明键」（`i18n/index.ts:149-153`：`statusUnparsed` + `InvalidJson` / `MissingServers` / `MissingEntry` / `InvalidField`），不是「两个条目」；说明键由 `unparsedNote(state.failure, t)` 按 failure 分支取（`card-model.ts:167-173`），不存在「固定的说明键值」。同时规则排除了「拼键名」与「前端取键映射」两条唯一可执行的识别路径，执行者无法判定某分支是单键还是双键。判定方式因此不可执行。
- 建议改法：按前端取键映射指认（徽章键取 `badgeOf` 该分支的 `KEY.*`，说明键取 `summaryOf` 该分支的 `KEY.*`；一徽章对多说明键的写成集合），或按 `<status>Hint` 命名约定写死；二选一，不能两条都排除。

**必改 4 · CFG-19 切分基准自相矛盾（模板 vs 先插值）**
- 位置：`:254`「切分在字典模板上做：占位符 `{…}` 视为不可切的整体，插值出来的运行时文本不参与分句」；`:258`「按本条切分规则从状态句原文（字典模板先插值）算首个分句」。
- 为什么是硬伤：同一判据给出两个不同答案。含占位符的单键状态句（例如把 `{reason}` 类占位符放进单键状态句）在插入「连接超时，请重试」后，按 :258 会在插入文本的「，」处切，按 :254 不会。判定方式先执行，spec 与条款会得出不同徽章。现有实测依据没有覆盖含占位符的单键状态句，所以这个矛盾没被演练暴露。
- 建议改法：判定方式改为「在字典模板上切分，占位符整体参与、其内部不切；插值后只做逐字比对」，与派生约束统一。

**必改 5 · CFG-19 / CFG-20 未覆盖 `summaryOf` 的 `status.command` 分支，实测依据把两条死键当反例**
- 位置：`:260`「徽章与说明分由 `badgeOf`（`card-model.ts:141-155`）与 `summaryOf`（同文件 :167-173）取键，互不代取」；`:258`「双键分支…说明文本等于说明键值」；`:274` 反例列 `statusConnectingHint` / `statusConnectedHint`；`:268`「字典里存在但未渲染的条目不判」。
- 为什么是硬伤：`summaryOf` 对 `connecting` / `connected` 返回 `status.command ?? t(KEY.statusIdle)`（`card-model.ts:167-173`），`command` 在「启用且解析成功」时给出（`behaviors/status.ts:55`）；即这两支实际渲染的说明句是运行时命令，而不是 `statusConnectingHint` / `statusConnectedHint`（两键在 `src` 面零渲染，见前提核对）。后果三重：① :260 的「取键、互不代取」与 :258 的「说明文本等于说明键值」会把现行页面判红（说明文本是命令）；② :274 把两条不渲染的死键列为「待迁移反例」，违反 :268「未渲染的条目不判」，且这两条若被当成字典条目判又会误红；③ 真正未判的 `connecting` / `connected` 说明句（命令）在 CFG-20「动作必须写在字典文本自身」下实为违规，回执「两包全部状态分支判过一遍」不成立。
- 建议改法：在 CFG-19 派生约束写明「`summaryOf` 的 `status.command` 分支：说明句是运行时命令，不属双键说明键，不切」；CFG-20 删掉两条死键反例，改列 `connecting` / `connected` 的 command 说明句（并决定判违规待迁移，或声明命令即动作、豁免「须写在字典文本」）；同步改正 :260 的「取键」表述。

**必改 6 · CFG-20 判定方式③「动作与按钮不重复」与条款「按钮不豁免」相反**
- 位置：`:272`「③ …并核对说明句写的动作与页面上按钮、徽章的动作不重复、不冲突」；对照 `:266`「动作已经由按钮或徽章承接也不构成豁免，说明句自身要写出动作」。
- 为什么是硬伤：条款要求说明句必须写动作（即使按钮已有），判定方式③ 要求动作与按钮「不重复」。按③，条款自己的正例 `statusIdleHint`「粘贴 Open Design 的配置后即可在会话里调用它的工具」（`i18n:146`）与页面「粘贴配置」按钮（`open-design-mcp-settings-card.tsx:257-261`）重复，会被判红；「不冲突」也没有定义，无法重放。
- 建议改法：删「不重复」，只保留「不冲突」并给出可指定义（如「说明句不得指示与按钮行为相反的操作」），或整句删掉只留「同法重判」。

**必改 7 · E 组新增的状态徽章/状态点与 B 组 CFG-6 首句正面冲突，E 组未写分工**
- 位置：`:68`（`R-2-CL-CFG-6` 条款）「配置页不出现状态徽章…判定面覆盖整个配置页（页头、分组标题、配置项、控件右侧同等适用）」；对照 `:240`（CFG-18 派生约束）「状态段由徽章、状态点与一句状态说明构成」、`:244` 判定方式③「把渲染出的徽章与状态点的色值与该档的宿主色比对」。
- 为什么是硬伤：同一文件对同一节点给出相反判定。照 `R-2-CL-CFG-6` 的标题与首句，MCP 页的状态徽章（od 现渲染在卡头 `:247-250`，figma 补徽章后同样）与状态点都属违规；照 CFG-18/19，没有徽章与状态点又属缺状态段。CFG-6 的判定方式只扫「已覆盖 / 已更新」清单（机械上不咬），但条款首句与标题是绝对表述，人工复核会照它判红。本条不重判 CFG-6 本身，只判 E 组没有消歧。
- 建议改法：在 CFG-18 派生约束加一句分工（「`R-2-CL-CFG-6` 只禁字段级偏离 / 保存徽章，本族状态段的徽章与状态点按本族判」），并在收口票按《规范维护》§2.5 最小消歧收窄 CFG-6 首句（该条原意本来就是字段级徽章，不改语义）。

### 建议（不阻塞）

1. **实测依据行号漂移**：`figma-mcp-settings-card.tsx` 的 `resultTextOf` 在 :104-111（回执 :232 写 :112-116 / :105-110，按 :112-116 找不到 `testHint`）。建议按当前行号回填，或只引符号名（`resultTextOf` 三支）。
2. **CFG-19 缺 brief 的「句首连词剥离」规则**：`brief.md:64` 定「句子…若以连词（`但` / `且` / `并`）开头则去掉该连词」，`brief.md:66-70` 的表格（`statusPluginDisconnected` 行在 :68）把该支的句子写作「Figma 插件未连接（…）」；CFG-19 的演练输出是「但 Figma 插件未连接（…）」（:260）。两份底稿给出不同句子且未登记偏差 → 补规则或补登记并转收口。
3. **说明块落位口径比票面/brief 宽**：票面与 `brief.md:51` 写「三段之后容许一个说明块」，并举例 figma「使用前置」；该块实测在参数段与验证段之间（`figma-mcp-settings-card.tsx:235-242`，前有 :224、后有 :243）。条款 :224 改为「落位不参与段序判定」，比票面宽且未登记 → 补登记偏差 + 收口确认。
4. **CFG-19 配对「）」只处理句末、半角符号未纳入**：切在「（」时只去掉句末配对「）」，句中配对右括号（如「已连接（仅本机）：3 个工具」切后得「仅本机）：3 个工具」）会残留；半角「:」「,」「(」既未纳入切分也未纳入徽章禁入，字面判会把「已连接: Figma」整句当徽章判过。建议补「去掉与切点配对的右括号」与半角符号口径。
5. **段数「恰为三」未限定展开态**：:224 只把段序限定展开态（「折叠态…不做段序判定」），:230 也从展开态取三段；折叠态下「段数恰为三」照字面不成立。建议把「段数与段序均按展开态判」写进条款或派生约束。
6. **CFG-17 实测依据缺记 figma 不回拉**：条款要求「保存、启用、清除等动作之后」读数更新；figma 只在挂载时 `fetch(FIGMA_MCP_ROUTES.status)`（:179-193），保存/启用后不回拉。回执 :232 未记这点，建议补记为待迁移。
7. **CFG-18 灰档两个候选色的读法**：:244 步骤③ 对灰给 `--dsw-alias-label-secondary` / `--dsw-alias-state-idle-primary` 两个候选，期望却写「逐档等于上述四项」。建议写成「灰取两者之一；绿 / 黄 / 红各等于 …」。
8. **CFG-18 派生约束的「构成」缺违规形态**：:240 要求状态段「由徽章、状态点与一句状态说明构成」，:242 的违规形态闭集里没有「缺徽章 / 状态点」或「档位无渲染色载体」；figma 现状（`figma-mcp-settings-card.tsx:266-268` 只有一行文本）只能靠「待迁移」口头记。建议补一条对应违规形态，否则判定方式③ 对无色页无法落。
9. **CFG-20 灰档「连接中」的动作口径**：:266 把进行中事件排除出动作，:274 又把 `statusConnecting` 的说明键当反例，但条款没给「连接中」可接受的动作写法（如「长时间未连上就点「测试」重试」）。建议给一个正例，否则该支在 CFG-20 下必然违规而无指引。
10. **句号口径**：条款 :210 锁「以句号「。」结尾」，英文句点、问号、感叹号、括号收尾的自拟句都会判违规（与需求 9.2 一致，不算误红）；建议在派生约束补一句「非「。」收尾一律不合规（含 `.` `?` `!` `）`）」，减少复核争辩。

### 偏差逐条判

1. **字典文件路径 → 合理取舍**。核实：`find packages -name 'locales.ts'` 零命中；9 个消费包均为 `src/client/i18n/index.ts` 且有 `export const zh`（od :141、figma :78）；通用层 `SHELL_TEXT_ZH` 在 `shell-text.ts:47-53`、`:97-99` 以 `{ ...SHELL_TEXT_ZH, ...text.zh }` 合并，两包都调 `registerPluginLocale`（od `client/index.ts:88`、figma `client/index.ts:68`）。票面路径在仓内不存在，条款取真实落点并注明沿称，判断正确。附带：`AGENTS.md` 仍写 `src/client/locales.ts`，建议收口票顺手修正，否则后续会照旧写错路径。
2. **文案判定面边界 → 合理取舍，但未落到判定方式**。条款 :210/:212 的收敛本身有据；判定方式①（:216）仍按「每个可见文案节点…未命中 0」取判，偏差 2 实际未生效 → 不转收口，按必改 1 改判定方式即可。
3. **段序判定面（折叠态） → 合理取舍**。折叠态没有三段可判，不豁免会把所有折叠卡判红。但「段数」未同口径豁免，记建议 5。
4. **设计稿卡头徽章与需求段序冲突 → 合理取舍，必须转收口待办**。独立核对：`design/open-design-mcp/card-expanded.html` 的徽章在 `card-title-row`（卡头）；`docs/standards/2-client-Figma设计稿.md` §7.10 卡壳配方（:506-511）的卡头只有「标题 / 插件名 / 版本 / 描述 / chevron」，没有徽章位，§7.8 的「状态点」是侧栏余额卡的（:474）。即设计稿 HTML 是离群件，需求 10.1 与 Figma 标准同向，条款按需求写是对的。**转收口**：① 设计稿重绘/改造票改落位；② od 实现迁移票（状态段移到验证段之后）；不能只写「后续稿子票承接」而无票号。
5. **figma「插件未连接」的黄 / 红 → 合理取舍，转收口确认**。核实：`brief.md:62` 明写 figma 黄 = 「桥已启动，但 Figma 插件未连接（去 Figma 里跑插件）」；`design.md:471` 的核对步骤把「装依赖、启动外部程序」列红。条款把「运行插件」判黄、「启动程序」判红，是两分法的自洽细化；但「Figma 未启动 → 红」是新增分支，两份底稿都没写。**转收口**：对齐 brief 与 design.md 的例表，否则后续实现按哪份都可能被复核打回。
6. **灰档纳入「读数未知」 → 合理取舍，转收口**。核实：figma `statusUnknown` 确实渲染（`figma-mcp-settings-card.tsx:127` → `i18n:92`）；四档是可用档位（需求 10.7），未知态既非能用也非故障，归灰自洽。**转收口**：需求 10.3 的灰档枚举补「读数未知」，或在标准处注明扩展依据，否则需求与条款字面不一致。
7. **CFG-20 严格度与测试结果行排除 → 原则合理，取证不实**。成功态无豁免有据（需求 10.6 不限定故障态）；`testFail` 在 figma `.testRow`、`testFailedBody` 在 od `ProbeResult`（`probe-result.tsx:162`），排除成立。但「本轮对两包全部状态分支判过一遍」不成立（见必改 5）——这不是偏差本身的问题，是实测依据缺陷。
8. **配对「）」 → 合理取舍**。逐字切会留残括号，figma 两支演练已复现；但规则只处理句末配对，句中配对与半角符号未覆盖，记建议 4。

### 前提核对（读数原文）

```text
$ grep -nE '^## R-2-CL-CFG-' docs/standards/2-client-配置项形态.md | wc -l
20          # 末五条：208/222/236/250/264，1–20 连续
$ grep -nE '^### ' docs/standards/2-client-配置项形态.md
12:### A 落点与注册 / 44:### B 复位与状态 / 76:### C 形态与写入 / 132:### D 组件与样式 / 206:### E 文案、MCP 三段与状态
$ git diff --numstat docs/standards/2-client-配置项形态.md
234	0	"docs/standards/2-client-\351\205\215\347\275\256\351\241\271\345\275\242\346\200\201.md"
$ git diff -U0 -- docs/standards/2-client-配置项形态.md | grep -c '^@@'
1
$ git diff -U0 -- docs/standards/2-client-配置项形态.md | grep '^@@'
@@ -40,0 +41,234 @@
$ grep -nE '\.kiro|需求 ?[0-9]' docs/standards/2-client-配置项形态.md; echo RC=$?
RC=1        # 零命中（规划坐标与 .kiro 泄漏均无）
$ pnpm check:standards > /tmp/rv_std.log 2>&1; echo RC=$?
RC=1
docs/standards/2-client-配置项形态.md: -: 主题文件未在 docs/standards/README.md §1 登记
check:standards失败（1 处）
$ wc -l docs/standards/2-client-配置项形态.md
274
$ sed -n '206,274p' docs/standards/2-client-配置项形态.md | shasum -a 256
ccb81338ee94201b750859dd398a38b7dcd97e96a0f54d7ab5d4258df738edb9
$ ls packages/*/src/client/locales.ts; find packages -name 'locales.ts' -not -path '*/node_modules/*'
No such file or directory / 空输出
$ grep -c 'export const zh' packages/*/src/client/i18n/index.ts
9 个消费包各 1（cost-panel / figma / git-worktree / open-design / open-in-editor / prompt-hub / session-notification / ui-plus）
$ ls -d packages/*/src/client/settings | wc -l
10
$ grep -cE 't\(KEY\.|translate\(KEY\.' <od 四文件 + figma 卡>
card-model.ts 11 / parse-preview.tsx 9 / open-design-mcp-settings-card.tsx 23 / probe-result.tsx 8 / figma-mcp-settings-card.tsx 16   # 合计 67
$ grep statusConnectingHint|statusConnectedHint|statusConnectedSummary in packages/dsh-open-design-mcp/src（去 i18n）
0 / 0 / 0
$ sed -n '167,173p' packages/dsh-open-design-mcp/src/client/components/settings/card-model.ts
if (state.kind === 'unparsed') return unparsedNote(state.failure, t)
if (state.kind === 'failed') return fill(t(KEY.statusFailedHint), { reason: state.reason })
if (state.kind === 'idle') return t(status.hasConfig ? KEY.statusDisabledHint : KEY.statusIdleHint)
return status.command ?? t(KEY.statusIdle)
$ grep -n 'command' packages/dsh-open-design-mcp/src/behaviors/status.ts
55:  const command = resolved.enabled && parsed !== null && parsed.ok ? parsed.server.command : undefined
$ grep -n 'resultTextOf\|testHint\|testFail' packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-settings-card.tsx
104:function resultTextOf / 105:if (result === null) return t(KEY.testHint) / 106-110: testOk / testFail
$ grep -n 'testFailedBody' packages/dsh-open-design-mcp/src/client/components/settings/probe-result.tsx
162: <p className={styles.resultText}>{fill(t(KEY.testFailedBody), { message: probe.message })}</p>
$ grep -n 'statusIdle\|statusDisabled\|statusUnparsed\|statusConnecting\|statusConnected\|statusFailed' packages/dsh-open-design-mcp/src/client/i18n/index.ts
143/146, 147/148, 149-153, 154/155, 156/157, 159/160
$ grep -n 'statusReady\|statusPluginDisconnected\|statusUnmounted\|statusDependencyMissing\|statusUnknown\|testFail' packages/dsh-figma-mcp/src/client/i18n/index.ts
86, 88, 89, 90, 91, 92
$ grep -rn --include=*.css 'dsw-alias-state-idle-primary\|dsw-alias-state-warn-label\|dsw-alias-state-warn-primary' ~/Workspaces/deepseek-harness/packages/client/ui-theme/src/styles/design-platform.css
290 / 294 / 295（label-secondary :260）
$ grep -n 'errorPrefix' packages/dsh-open-design-mcp/src/client/i18n/index.ts
207: '错误：'
$ sed -n '156p' packages/dsh-open-design-mcp/src/client/components/settings/open-design-mcp-settings-card.tsx
? `${translate(KEY.errorPrefix)}${transportError}`
$ grep -n "throw new Error('globalThis.fetch 不可用')" packages/dsh-open-design-mcp/src/client/components/settings/card-api.ts
76
```

### 本票未判范围

- A–D 组条款内容（含 `R-2-CL-CFG-6` 本身该不该收窄，仅按 E 组消歧需要记冲突与改法方向）。
- D 组（当前 :132 – :202）并发整改的结果与行号变化；E 组判定独立于 D 组整改。
- 「E 组是否被 D 组整改碰过」：`git diff` 只有一个 hunk `@@ -40,0 +41,234 @@`（A–D 组增量也未提交，`git show HEAD` 该文件仅 40 行），hunk 边界无法隔离 E 段；据复核时点 `### E` 在 :206、E 段 206–274（69 行）与票面记录一致、E 段 sha256 `ccb81338…edb9` 留档。建议整改者提交前比对该哈希，哈希不变即未被动过。
- 门禁脚本与断言本体（判定方式里的 spec 段仍未落地）、`docs/standards/README.md` 登记（3.1 票）、`docs/门禁规范.md` §1 归属（3.2 票）。
- 实现迁移（od 状态段位置、figma 徽章/状态点、说明句补动作、`错误：` 拼句）与设计稿重绘，均属后续实现票 / 稿子票，本票只判条款。

model=deepseek-v4.1-flash
reasoning_effort=high
