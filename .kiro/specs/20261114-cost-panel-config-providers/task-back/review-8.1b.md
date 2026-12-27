---
- STATUS: APPROVED
- VERDICT: APPROVED
TASK: 8.1 详情弹层（整改复评）
RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0 REPO=0
EVIDENCE: task-back/review-8.1b.log
---

## 结论

六条整改项**全部落地且可复现**：Blocker-1 的两处 UA 边距与裁决的基准行高都由我独立用 CDP 复测到与设计稿逐值相同（`.itemTop` 22、首段 94.38、头 48.19、读数行/阈值行行盒 19.19），整改前复刻页同样复现出 41 / 121 / 402.19；D0 的五条钉各自都有牙（M1/M2/M3/M5/M6）；Suggestion-2 的搬迁成立（`panels/` 与 `settings/` 双向 import 归零、判定只有一份定义、落点被 `R-2-CM-PKG-3` 的根文件白名单真实拦下）。残余仅两类**回执准确性问题**（1px 残差已可定位、CSS 行号漂移 7–8 行）与若干 FYI，不足以要求返工：**APPROVED**。

## 一、复核对象（`git status --porcelain -uall`，与任务书逐项一致）

`M` tasks.md（控制器改，不计越权）/ `M` `instance-dialog.module.css` / `M` `instance-dialog.tsx` / `M` `config-provider-card.tsx` / `M` `tests/client/components/panels/instance-dialog.spec.tsx` / `M` `tests/client/components/settings/config-provider-card.spec.tsx` / `??` `src/client/behaviors/instance-kind.ts`（76 行）。

## 二、整改项逐条判定

| # | 整改项 | 判定 | 我的证据（自行跑出） |
|---|---|---|---|
| 1 | **Blocker-1** UA 边距清零（`.name{margin:0}`、`.limit{margin:var(--dcp-sp-4) 0 0}`） | **落地** | 声明在 `instance-dialog.module.css:126-127`、`:171-172`；删 `.name{margin:0}`（M1）D0 转红 1 例；CDP：整改前 `.name` margin 12/12、`.limit` 4/12、`.itemTop` 41、首段 121、整张 402.19；整改后 0/0、4/0、22、94.38、342.94 |
| 2 | D0 钉住五项（`.itemTop` gap/mb、`.itemRead` gap、`.name` margin、`.limit` margin、`.sheet` line-height） | **落地** | `tests/client/components/panels/instance-dialog.spec.tsx:162-181` 逐条 `expect`；五条各有独立变异（M6/M3/M1/M2/M5）各红 1 例，失败全为 `AssertionError` |
| 3 | **裁决项** 基准行高 `line-height:1.6` 进 `.sheet` | **落地且无副作用** | 声明在 `:73`，注释指向真源 `tokens.css:80-88` 的 `body{line-height:1.6}`（我核对该文件第 87 行确为 `body` 规则内声明）；M5（删该行）D0 转红；CDP 补后 94.38 / 48.19 / 19.19 与设计稿差 0.00，整张 342.94 vs 343.94；波及面见 §三.2 —— 设计里显式行高的元素本包都有同值显式声明，继承不会覆盖它们 |
| 4 | **Suggestion-1** 1 坏 + 2 好共存 | **落地** | `spec.tsx:365-406`（`inst-sub` 订阅 / `inst-or` 金额 / `inst-broken` 坏）：段序与 `data-dialog-broken` = `['false','false','true']`、读数 `<b>` 计数 3/1/0、金额段 `[data-dialog-limit]` 为 null、坏段只有徽标+说明、`[data-dialog-note]` 全页 1 条、逐段控件 0。M7（坏段塞一枚 `<button>`）红 4 例，含本用例与「纯只读面」用例 |
| 5 | **裁决-1** 阈值只对订阅窗口段 | **落地，测试未沿用旧口径** | 实现 `instance-dialog.tsx:236` 为 `{percent && (`；测试对阈值行共 6 处断言：`:276` 订阅段有值、`:297`（D2 金额段 null）、`:349`（坏段 null）、`:395/:399/:401`（新用例：订阅有、金额无、坏段无）——**没有任何一处把「每段都有阈值」当预期**；M4（`{percent &&` → `{true &&`）红 2 例，正是这两条「金额段无阈值」的断言 |
| 6 | **Suggestion-2** `panels → settings` 反向依赖 | **成立** | `grep -rn "from '\.\./settings" src/client/components/panels/` = **0**；反向 `settings → panels` 也 = **0**（回执「不再互相 import 组件文件」经双向核实）；`isInstanceBroken`/`isPercentKind`/`kindLabelKeyOf` 全包各只有 1 处定义（`behaviors/instance-kind.ts`），`config-provider-card.tsx` 的 `^export` 只剩组件与类型，**未留兼容再导出**；新模块只依赖 `shared/types`、`shared/protocol`、`i18n` |
| 7 | 其余必查项未被整改破坏 | **未被破坏** | 全量 1379 例全绿；几何上设计稿对齐仍在（§三.1）；`isSameNode` 断言仍在（`spec.tsx:457-458`）；`as never` 0 命中；i18n/std 零改动（`git status` 不含 `i18n/`、`shared/`）；改动文件 `TBD/TODO/FIXME/HACK/XXX` 0 命中 |

### 关于回执 §Suggestion-2 的两条事实性断言，我逐条核实

1. **「`R-2-CM-PKG-3` 根下只允许 `index.ts`」为真**：条款正文 `docs/standards/2-common-插件包骨架.md:46-48` 即「`src/client/` 目录落点表与根文件白名单」；门禁实现 `scripts/check-repo.mjs:500-508` 是**无条件**判定——`src/client/` 根下除 `index.ts` 外任何文件都 `add('R-2-CM-PKG-3', …)`，不存在基线豁免。故「根下单文件被拦、只能改落点」的结论成立（我读实现确认，比复现更硬）。
2. **「`behaviors/` 是落点表里承载非渲染逻辑的目录」为真**：同表 `:61` 词条 = 「行为面：引擎、store、订阅、轮询与音频等非渲染逻辑」，且 `src/client/behaviors/` 早已存在（`api.ts`、`store.ts`），`pnpm check:repo` RC=0 说明该二级目录已登记生效。

## 三、我自己的 CDP 实测（`chrome-headless-shell 148.0.7778.97` + Node 内置 WebSocket）

方法与回执不同处：**不复刻手写样式**——把真实 token 块（`settings/cost-panel-settings-card.module.css` 的 `:root`，花括号配平提取）+ 真实的 `instance-strip-card.module.css` + 真实的 `instance-dialog.module.css` 直接拼成页，DOM 按组件 JSX 实拍（3 段：订阅 3 窗口+阈值 / 金额 1 行 / 只有说明），与设计稿 `detail.html` 在同一浏览器实例、同一字体栈下量。

### 3.1 几何对照（单位 px）

| 量 | 设计稿 | 整改前（无 margin 清零、无行高） | 只清边距 | **整改后（当前代码）** |
|---|---|---|---|---|
| `.itemTop` 高 | 22 | 41 | 22 | **22** |
| 首段高 | 94.38 | 121 | 90 | **94.38** |
| 头部 `.head` 高 | 48.19 | 45 | 45 | **48.19** |
| `.itemRead` 行盒 | 19.19 | 17 | 17 | **19.19** |
| `.limit` 行盒 | 19.19 | 17 | 17 | **19.19** |
| 整张 `.sheet` 高 | 343.94 | 402.19 | 333.19 | **342.94** |
| `.name` margin t/b | 0 / 0 | 12 / 12 | 0 / 0 | **0 / 0** |
| `.limit` margin t/b | 4 / 0 | 4 / 12 | 4 / 0 | **4 / 0** |
| `.itemTop` gap / mb、`.itemRead` gap | 7 / 5、9 | 7 / 5、9 | 7 / 5、9 | **7 / 5、9** |
| `.sheet` 计算行高 | 20.8px（13px 文本）/19.2px（12px 文本） | normal | normal | **19.2px** |

**回执的「整改前」与「只清边距」两列数字逐值被我复现**（41 / 121 / 402.19 与 90 / 45 / 333.19 全中），整改后除整张那 1px 外全部与设计稿同值。

### 3.2 那 1px 残差：可定位，且是**有意偏离**（回执称「未定位」，不实）

逐段量：设计三段 94.38 / 71.19 / 71.19，本包 94.38 / 71.19 / **70.19**；`border-bottom-width` 设计三段均 `1px`，本包第三段 `0px`。差值 1px 全部出在**末段无边线**（回执 §四 B.1 亲自声明的设计意图，`.item:last-child{border-bottom:0}`）。即：**342.94 就是该偏离下的应有值，没有一处像素无解释**，不需要「再追」。

### 3.3 `line-height:1.6` 会不会波及不该变的行（裁决项追问）

设计稿里显式写行高的只有三处：`detail.html:40` `.item-kind{1.5}`、`:60` `.item-note{1.6}`、`app.css:31/44/52/112` 的侧栏 `.quota-*`（1.2 / 1.5）。本包对应选择器各自**显式声明同值**（`.kind{1.5}`、`.note{1.6}`、条卡 `.quotaName`/`.quotaWhen`/`.quotaRead{1.2}`、`.badgeBroken{1.5}`），显式声明优先于继承，容器 1.6 不会改写它们；其余文本位（`.title`、`.when`、`.name`、`.itemRead`、`.limit`、`.btn`）在设计稿里同样无显式行高、同样从 `body` 继承 1.6。**容器级声明与设计的继承链同构，无副作用。**

## 四、变异实验（7 条，含 Blocker-1 与 M5；逐条 `cp` 备份 → 单处替换 → 全包 test → `cp` 还原 → `cmp`）

全部经 python3 `assert count==1` 锚定唯一后替换，语法有效（无 `SyntaxError` / `PARSE_ERROR` 冒充红），失败原因全为 `AssertionError`。

| # | 文件:行 | 原片段 → 改后片段 | 红掉的用例 | 失败数 | AssertionError |
|---|---|---|---|---|---|
| M1 **Blocker-1** | `instance-dialog.module.css:126-127` | `.name{margin: 0;` → 删该行 | D0「段内间距与边距钉住设计取值」 | 1 | 1 |
| M2 | `:171-172` | `margin: var(--dcp-sp-4) 0 0;` → `margin-top: var(--dcp-sp-4);` | D0 同上 | 1 | 1 |
| M3 | `:163` | `.itemRead` 的 `gap: 9px` → `gap: 20px`（上轮判别力探针） | D0 同上 | 1 | 1 |
| M4 | `instance-dialog.tsx:236` | `{percent && (` → `{true && (` | D2「绝对余额口径不出百分比阈值行」、新用例「一段损坏 + 两段正常共存」 | 2 | 2 |
| M5 **基准行高** | `instance-dialog.module.css:73` | 删 `.sheet` 的 `line-height: 1.6;` | D0 同上 | 1 | 1 |
| M6 | `:123` | `.itemTop` 的 `margin-bottom: 5px` → `6px` | D0 同上 | 1 | 1 |
| M7 | `instance-dialog.tsx:198-200` | 坏段 `</p>` 后插一枚 `<button>` | 「损坏段内控件数为 0…」；「纯只读面…每段控件 0」；新用例「一段损坏 + 两段正常共存」；「反向自证…脚上两个按钮」（计数由 2 变 3） | 4 | 4 |

补充：`npx vitest run --root packages/dsh-cost-panel` 这种非包内脚本的调用方式会让无关的 `tests/version.spec.ts`（版本 lockstep）因 cwd 差异假红（我第一发 M1 就撞上了），故 M1 已用 `pnpm -C packages/dsh-cost-panel test` 重跑，上表是包内脚本的结果。

## 五、还原证明

```
M1 RESTORE IDENTICAL
M2 RESTORE IDENTICAL
M3 RESTORE IDENTICAL
M4 RESTORE IDENTICAL
M5 RESTORE IDENTICAL
M6 RESTORE IDENTICAL
M7 RESTORE IDENTICAL
```

每条均为 `cp /tmp/mut-8-1c/<n>.bak <源文件>` 覆盖后 `cmp` 逐字节相等；**未使用** `git checkout --` / `git restore` / `git stash` / `git reset`。还原后 `git status --porcelain -uall` 与开工时逐行一致（5 M + tasks.md + 2 ?? 回执 + 1 ?? 新文件，无残留变异、无 `.bak` 落进仓库）。

## 六、门禁（自跑，两次：整改态 / 还原后，均串行、均 `--maxWorkers=1`）

| 门 | 命令 | 整改态 RC | 还原后 RC | 读数 |
|---|---|---|---|---|
| TC | `pnpm -C packages/dsh-cost-panel typecheck` | 0 | 0 | 无输出 |
| TEST | `pnpm -C packages/dsh-cost-panel test -- --maxWorkers=1` | 0 | 0 | 52 文件 / **1379 例**全过 |
| BUILD | `pnpm -C packages/dsh-cost-panel build` | 0 | 0 | 构建完成 |
| LINT | `pnpm lint`（oxlint） | 0 | 0 | 零 finding |
| FMT | `pnpm fmt:check` | 0 | 0 | 全合规 |
| REPO | `pnpm check:repo` | 0 | 0 | 扫描 18 段 / 9 包通过 |

## 七、机械检查

- 无残留占位标记：改动 5 文件 + 新模块，`TBD/TODO/FIXME/HACK/XXX` **0** 命中。
- `R-1-CM-TYPE-2`（禁 `as never`）：`src` + `tests` **0** 命中。
- `R-1-CL-I18N-4`（样式与组件同名同目录、运行期不注入）：本次未新增/改名样式表，`src/client/` 下无 `styles/` 目录。
- `R-2-CM-PKG-3`：二级目录 `behaviors/` 在落点表内；根文件白名单未被触碰（REPO=0）。
- `R-1-HS-CFG-6`（凭据不进日志/明文）：本次改动不读写任何凭据字段，`credentialRef` 仅出现在测试夹具。
- 零硬编码中文：新模块与组件内无中文字符串字面量（仅注释）；新增 i18n 键 **0 条**（`i18n/`、`shared/` 零改动）。
- 新 CSS 的字面色值扫描面：`tokens.spec.ts` 的 `styleAndViewFiles()` 递归遍历 `src/client` 下 `.css/.ts/.tsx`，`instance-dialog.module.css` 与新增的 `behaviors/instance-kind.ts` **都在扫描面内**；本轮新增声明只有 `margin` / `line-height`（无 `#hex` / `rgb()`）。
- `var(--dcp-sp-4)` **确实存在**：定义在 token 载体 `settings/cost-panel-settings-card.module.css` 的 `:root` 块（`:606`）。渲染成无效值的风险不成立，CDP 实测 `margin-top` 为 `4px` 而非 `0`。
- 边界：改动溢出到 `settings/config-provider-card.tsx`、`tests/client/components/settings/config-provider-card.spec.tsx` 与新增 `behaviors/instance-kind.ts`——这是上一轮 Suggestion-2 指定的整改动作，回执 §Suggestion-2 已声明理由，**属授权范围内的溢出**。

## 八、严重级别发现

**Blocker：无。**

### Suggestion-A（回执准确性，非阻塞）· `fix-8.1.md §四 E.1` 的「1.00px 未定位」应就地改写

实测 1px 出在末段 `.item` 的 `border-bottom`（设计 1px / 本包 0px，段高 71.19 vs 70.19），正是该回执 §四 B.1 自己声明的「末段无边线」设计意图——**已定位、且是应有值**。建议按「同一事实不得新旧并存」的口径就地改写成「残差 = 末段无边线（B.1 的有意结果）」而不是留「未定位」，免得下一轮又去追一个不存在的问题。

### Suggestion-B（回执准确性，非阻塞）· 行号指针漂移 7–8 行

`fix-8.1.md §一` 写 `.name` `:119`、`.limit` `:164`，`§五` 写 M1 `:118`、M2 `:164`、M3 `:155`；按当前文件实际是 `.name{margin:0}` `:126-127`、`.itemRead{gap:9}` `:163`、`.limit{margin:…}` `:171-172`（`.sheet` 的 `:73` 是对的）。头注释插入后未回填。不影响判定，建议按现文件重取。

### FYI-1 · `behaviors/` 落点成立，但它是「非渲染逻辑」而非「行为/取数」

落点表词条是「行为面：引擎、store、订阅、轮询与音频等非渲染逻辑」。本模块是无状态纯判定，靠「非渲染逻辑」这半句成立；两条更差替代（`shared/` 会把 `client/i18n` 拖进共享面、`panels/` 内再被 `settings/` 引用）都比它差。结论：**落点恰当，不必改**。

### FYI-2 · 源码注释里出现进程性指代

`behaviors/instance-kind.ts:16` 左右引用了「8.1 评审 Suggestion-2」；`src/` 里没有其他文件用 `Suggestion` 指代评审轮次（只有 `5.4 / 需求 4.1` 这类 spec 任务号）。建议改述为依赖方向规则本身（「`panels/` 不得依赖 `settings/` 组件文件」），让注释脱离评审轮次仍成立。

### FYI-3 · 标准文件的一处陈旧描述（非本票范围）

`docs/standards/2-common-插件包骨架.md` §R-2-CM-PKG-3「实测依据」段末尾写「当前读数：…根文件子项 72 条」，与本 worktree `REPO=0` 不符；条款本身与门禁实现一致，不影响本票判定，登记备查。

## 九、一句话

两行边距 + 一行基准行高的修法被我用同一浏览器、同一真实样式表重新量到与设计稿逐值相同（22 / 94.38 / 48.19 / 19.19，整张只差末段那条被有意去掉的 1px 边线），D0 的五条钉各有独立变异证明有牙，`panels → settings` 反向依赖双向归零且判定只剩一份定义，六门禁两次全绿——整改通过，仅回执里「1px 未定位」与行号指针需就地修正。
