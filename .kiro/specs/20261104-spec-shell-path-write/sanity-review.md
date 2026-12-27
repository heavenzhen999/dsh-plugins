# Sanity Review

独立评审，未参与本 spec 生成。只读审查 + 命令实测；除 `tasks.md` 的计划口径修正（见「已就地修复」）外未改任何文件，未 commit。

> **主控补充取证（S1）**：已对仓库实际安装的宿主产物逐行核对，确认 S1 成立，并给出了修正方向。见文末「主控补充：S1 的实测取证」。该段改变了对本 spec 的处置判断。

## 结论

**FOLLOW-UP REQUIRED**

主体可执行性成立：31 条验收标准 ↔ design traceability ↔ tasks `_Requirements:_` 三方闭合无缺口，D1–D6 的粒度足够让不知情的实现者不再做判断，17 条既有用例的兼容性结论经实测成立。**照这份 spec 写代码不会把壳写错。**

但有两处「照做也不生效 / 读不到」的严重问题：

- **S1 宿主 `mutate` 的版本下限未声明。** design 的事实锚点（`config-form.ts:114-115`：`set` 即 `mutate` 糖）在本仓 DSH 检出源码上引用准确，但本仓**钉住的依赖下限** `^0.1.1-rc.2` 实现里**没有 scope 级 `mutate`**（`lib/client.js` 只有 `set` / `unset` / `write(op)` 单 op），且 transport 失败是 `catch { recover(); return }` → resolve `undefined` 而非 reject。即：在已声明下限的宿主上，全部深路径写恒落 `error`，transport 故障反而显示「已更新」。spec 没有「宿主 ≥ 某版本」的依赖声明，也没有对应的 revalidation trigger。
- **S2 `design.md` 有未闭合代码围栏。** 第 275 行以 ` ```typescript ` 开启，第 294 行的 ` ```typescript ` 带 info string、不构成闭合（CommonMark 闭合栅栏不得带 info string），此后全文再无闭合。渲染视图中 **第 276–463 行整体退化为一个代码块**——包括 17 条兼容性矩阵（:418-442）、Error Handling（:377-395）、门禁表（:444-451）与 Migration Strategy。评审对象里最有判据价值的两张表在 Markdown 视图里不可读。

另有 4 条中/低问题（M1–M3、L1–L3）与 4 处 tasks 计划内部口径错误（已就地修复）。

## 三方闭合核对

| 核对项 | 结果 |
|---|---|
| AC 计数 | R1=4 / R2=6 / R3=4 / R4=6 / R5=6 / R6=5 = **31** ✓ |
| design traceability 覆盖 | 31 行逐条有落点（1.1–6.5 全覆盖，无缺行、无多余行）✓ |
| tasks `_Requirements:_` 覆盖 | 7 个任务项并集 = **31 条全覆盖**；无「需求有、任务无」✓ |
| 引用不存在的编号 | 0 处（最大编号 6.5；无 6.6 / 7.x / 1.5 等悬空引用）✓ |
| 反向冗余 | 无任务引用未在 requirements 出现的编号 ✓ |

逐条归属（并集去重后 31/31）：1.1→2.1；1.2→1.2+3.2；1.3→1.2+3.1；1.4→1.2；2.1→1.2+3.2；2.2→1.2；2.3→1.2；2.4→1.2；2.5→3.2；2.6→2.1；3.1→1.2+3.1；3.2→2.1+3.1；3.3→1.2+3.1；3.4→2.1；4.1→1.2+3.2；4.2→1.2+3.2；4.3→1.2+3.2；4.4→1.2+3.1；4.5→1.2；4.6→2.1；5.1→1.1+4；5.2→1.1+4；5.3→1.1+4；5.4→2.2；5.5→2.1+4；5.6→1.1+4；6.1→3.1；6.2→3.2；6.3→3.1；6.4→3.2；6.5→3.2。

粒度偏弱 3 处（可接受、非缺口）：2.6 / 3.4 / 5.5 只有「不改 X」型任务句（第 2.1），无独立可观察断言——但它们的可观察面已被既有用例（`:325`、卸载清定时器、typecheck 基线）间接钉住。

## 设计裁决可执行性（D1–D6 逐条）

| 决策 | 粒度判词 | 依据与残留 |
|---|---|---|
| **D1** API 形态 | 可执行 ✓ | (a)(b)(c) 各有具体否决理由，(d) 选定并给出 1.3/3.1/3.2 三项硬约束落点；三入口共用一核，结算规则只有一份 |
| **D2** 单段走 `set`、其余走 `mutate` | 可执行 ✓（一处未测） | `pickWriter` 逐分支给了可抄实现（:300-308）：`ops.length===1 && op==='set' && path.length===1` → `scope.set(path[0], value)`；否则 `scope.mutate(ops)`；两通道皆缺 → `undefined`。**`unset` 单段的分流已明裁**（D2 末段 + :202：「`unset` 一律走 `mutate`，`scope.unset?` 保留在类型面但壳不调用」），与需求 4.1 一致，故 implementer 无需再判断 —— 该质疑不成立。**残留**：P6 只在同时具备 `mutate` 的 scope 上测 `unset`，「有 `unset?`、无 `mutate`」的 scope 上单段 unset → `error` 这一结论无任何用例钉住（L2） |
| **D3** `pathKey = join('\u0000')` | 可执行 ✓ | `normalizeTarget` **有定义**（:297）：`typeof t === 'string' ? [t] : t`；`pathKey(['completed']) === 'completed'`（单段 join 即原串），故 `statusOf('completed')` 与 `statusOf(['completed'])` 经 `normalizeTarget → pathKey` **必然同键**，等价性成立。NUL 不撞键有论证（JSON 键不含 NUL）+ U2/P4 双重覆盖 |
| **D4** `leafOf` + 严格相等 | 可执行 ✓ | 完整实现代码（:220-229、:278-286）+ 5 种情形判据表（快照缺失 / 叶相等 / 新引用 / 同引用 / 中途缺失 / `unset`），与现行 `:166-168` 逐情形对齐 |
| **D5** 一次 `mutate`、N 份账 | 可执行 ✓，且**与需求 3.3 不冲突** | 该质疑逐一核对后不成立：3.3 要的是**记账粒度**独立（「各自独立记账与显示状态，不合并为一条，也不让其中一条的状态覆盖另一条」），不是逐 op 应答。宿主 `mutate` 是单 revision fence 的原子事务，只给一个应答（`config-form-types.ts:48-58` 实测文本即「All operations share one revision fence, Host validation, persistence decision, and recovery read」）。因此「一条路径非法 → 整批被拒 → 每条各自落 `error`」正是原子批的正确投影：每条仍有独立 `marks` 条目与独立定时器，互不覆盖。伪代码（:310-337）已固定顺序：空批 → 同值过滤 → 保序去重 → 逐键 `pending+1`/`saving` → 一次发写 → `settleAll(ok)`，无待判断项 |
| **D6** 五类字段形态 | 可执行 ✓ | 6.1–6.5 各给了调用形态（`commitPath([...])` 的段数与值形态）+ 为何不动旁支；6.5 明确壳无校验层/无草稿层 |

## 既有用例兼容性实测

- **「mock 无 `mutate`，故单段必须走 `set`」属实。** `settings-card-shell.spec.tsx:66-79` 的 scope 字面量只有 `getSnapshot` / `subscribe` / `set` / `push`，无 `mutate`。小瑕疵：design 写「`:73` 注入 `set`」，实际在 `:74`（off-by-one，无害，L1）。
- **17 条清单与分组实测一致**：卡头 5（`:162/:170/:176/:182/:189`）+ 实时写入 3（`:207/:217/:226`）+ 行内反馈 6（`:236/:252/:261/:277/:286/:301`）+ 连点 2（`:313/:325`）+ 样式 1（`:356`）= 17，与 describe 结构吻合；本包现值 **14 files / 132 tests 全绿 RC=0**。
- **抽查 12 条断言形态**（超出要求的 5 条）：`:162` 默认折叠+aria-expanded=false、`:170` value='1,2'、`:176` initialDraft 9,9、`:182` 加载中占位、`:207` `set` 1 次且 `('a',2)`、`:217` 同值 `set` 零调用、`:236` saved→2000ms idle、`:252` `false`→error、`:261` reject→error、`:277` `hasSet:false`→error、`:301` status-a saved / status-b idle、`:325` 在飞 disabled=true 且 saving → 结束后 saved，均与矩阵描述一致。
- **一处理由错、判定对（M1）**：`:313`「连点两次同值 → `set` 仅 1 次」矩阵写「第二次被**同值判据**挡下」——**不成立**。第二次 `commit('a', value.a + 1)` 目标值仍是 `2`，而快照叶子是 `1`，严格相等为假 → 同值判据**放行**；真正挡住第二次点击的是 `disabled`（React 对 disabled 表单控件的 click 不派发 onClick），矩阵把这条机制只记在 `:325`。判定 ✅ 仍然正确（新旧实现该用例行为逐字相同），但理由会把实现者引向「把同值判据改成与上次发写值比较」——那是语义改动，**不可做**。属 design 文件问题，列 FOLLOW-UP。
- **结论：17 条无需改写、无一条会红** —— 可信。

## 边界自洽核对

- tasks 5 个主任务 / 6 个子任务逐条核过：**无任何一条编辑消费包**；允许触碰面仅 `settings-card-shell.tsx`、`index.ts`（+1 行）、新增 `settings-card-shell-path.spec.tsx`。1.1 与 4 只读运行门禁，不写盘到包内。
- 记一笔（M2）：工作区**已存在 staged 改动**，其中含 `packages/dsh-ui-plus/**` 10 个文件。需求 5.6 与 design 门禁表用 `git diff --name-only`（只反映未暂存差异）→ 该判据在当前现场会**假通过**（即使实现者错误地暂存了消费包改动）。tasks 4 已把判据升级为「与 1.1 基线 `git status --porcelain -uall` 逐条比对」，**兜住了**；需求/design 措辞留 FOLLOW-UP。
- `logs/**` 门禁证据不算越界：实测 `.git/info/exclude:11` 已忽略 `logs/`，故证据落盘不会污染文件面（该判据已顺带写进 tasks 4，见「已就地修复」）。

## 收口判据可达性

- **「`check:all` 九项」属实**：`scripts/lib/gates.mjs` 的 `STEPS` 实测 9 条 —— `lint` / `fmt:check` / `check:repo` / `check:standards` / `check:gate` / `check:git` / `typecheck` / `test` / `build`。
- **typecheck 判据可判**：实测 24 行 `error TS`，分布 `open-in-editor=3 / ui-plus=5 / session-notification=6`；票面基线 31 与实测不同值（实测更低） → 「报错条数不高于基线」可逐条比对，判据成立。
- **票面归因错（已就地修复）**：票面写「31 处来自 **8 个**未迁移包」——实测只有 **6 个**包红，且其中 `dsh-ui-plus`（5 处）根本不在 requirements 列的 8 包名单内，而 `cost-panel` / `figma-mcp` / `git-worktree` 现为 0 处。实现者若据此反推包数会误判基线。
- **未证部分（明示）**：按指令未跑 `pnpm check:all` 全量，故「`test` / `build` 的红项集合与基线相同」这一半只做到「可写成逐项比对」，其**具体红项集合本次未实测**。判据本身可判，但 baseline 尚未产生。
- 单包门禁可判：`pnpm -C packages/dsh-plugin-shared test` RC=0、`typecheck` 可单跑，均有明确退出码。

## 严重问题清单（FOLLOW-UP，未改 requirements/design）

| 级别 | 问题 | 证据 |
|---|---|---|
| S1 | 宿主 `mutate` 版本下限缺失；在声明下限 `^0.1.1-rc.2` 上深路径写恒 `error`，transport 失败表现为成功 | `node_modules/.pnpm/@deepseek-ai+dsh-client-ui-settings@0.1.1-rc.2/.../lib/client.js`：`set(field,value){ return this.write({op:'set',path:[field],value}) }`、`write(op)` 单 op、`catch { await this.recover(generation); return; }`；无 scope 级 `mutate`。DSH 检出 HEAD 才有 `set → this.mutate([...])`（`config-form.ts:114-115`，引用准确） |
| S2 | `design.md:275` 起代码围栏未闭合，276–463（含兼容性矩阵 / Error Handling / 门禁表）在渲染视图里整体变成代码块 | 全文仅 8 个栅栏行（82/92/110/131/217/229/275/294），294 带 info string 不能闭合，其后无闭合行 |
| M1 | 兼容性矩阵 `:313` 的成立理由错（真实机制是 `disabled` 门，不是同值判据）；判定 ✅ 正确 | 见上「既有用例兼容性实测」 |
| M2 | 需求 5.6 / design 门禁表的 `git diff --name-only` 判据弱于意图，可假通过 | 工作区已有 staged 的 `packages/dsh-ui-plus/**`；tasks 4 已用 baseline 比对兜住 |
| M3 | 需求 5.5 末句「使未迁移的包把宿主 `ConfigForm` 直接透传时仍通过类型检查」与实测冲突：5 个消费包当前就有 23 处红 | typecheck 实测（该条真正的可判代理量是 5.3 的计数基线） |
| L1 | design 「`:73` 注入 `set`」应为 `:74` | `spec.tsx:74` |
| L2 | 「有 `unset?`、无 `mutate`」的 scope 上单段 `unset` 无任何用例（D2 已裁 → `error`） | P6 仅在含 `mutate` 的 scope 上测 |
| L3 | design §Testing 的 U1–U4 写成对 `pathKey`/`leafOf` 的纯函数直调，但二者是模块级**非导出**符号，设计自身也未导出 → 原样执行不了；tasks 3.1 已就地改为经 render prop 的行为等价断言（处置正确），建议 design 回填 | `design.md:399-400` vs `:294-345` |

## 已就地修复（仅 tasks.md，4 处）

1. 1.1 基线归因：删掉「来自 8 个未迁移包」，改为实测的 31 处 / 6 包明细。
2. 1.1 `check:all` 预期红项：补「红项集合一律以实测为准，不按预期口径裁剪」。
3. 4「类型面基线」：票面归因改为「本机实测 31 处 / 6 个包，归因见 1.1」。
4. 4「文件面」：明确 `logs/**` 门禁证据已由 `.git/info/exclude` 忽略、不计入文件面判定。

## 已实核的命令结果（≤6 行）

1. `pnpm -C packages/dsh-plugin-shared test` → RC=0，`Test Files 14 passed` / `Tests 132 passed`
2. `pnpm -r --no-bail typecheck` → RC=1，`error TS` 共 31 行，分布 6 包（明细见上）
3. `node -e require('./package.json').scripts` + `scripts/lib/gates.mjs` → `check:all` 聚合 9 项（lint/fmt:check/check:repo/check:standards/check:gate/check:git/typecheck/test/build）
4. 宿主 rc.2 `lib/client.js` → scope 面只有 `set`/`unset`/`write(op)`，无 `mutate`；transport 失败 `catch → return`（resolve `undefined`）
5. DSH 检出 `config-form.ts:114-115` = `set` 即 `this.mutate([...])`；`config-form-types.ts:48-58 / 63-68 / 69-76`、`classes.ts:38-60`、`shell-css-consistency.spec.ts:107 / :129`、`index.ts:16-19` 引用**全部准确**
6. `design.md` 栅栏行统计 = 8（275 未闭合）；`git status --porcelain -uall` 评审前现场 = 16 条 staged 改动（shared 8 + dsh-ui-plus 8）+ 12 条未跟踪文件（含相邻迁移 spec 与 specs 元数据）

> 本 spec 的 requirements / design / tasks / spec.json 均为未跟踪文件，故上述 tasks.md 4 处修正不出现在 `git diff` 里，只体现为文件内容。

## 主控补充：S1 的实测取证

评审指出的 S1 经逐行核对全部成立，并比原描述更具体。核对对象是仓库实际安装的宿主产物：

`node_modules/.pnpm/@deepseek-ai+dsh-client-ui-settings@0.1.1-rc.2_*/node_modules/@deepseek-ai/dsh-client-ui-settings/lib/client.js`

| 事实 | 取证 | 含义 |
| --- | --- | --- |
| 8 个消费包都把宿主钉在 `^0.1.1-rc.2` | `packages/*/package.json` 的 `"@deepseek-ai/dsh-client-ui-settings": "^0.1.1-rc.2"` | 这是本仓声明的依赖下限 |
| rc.2 的 scope **没有** `mutate` 成员 | `grep -c mutate lib/client.js` = 1，且唯一命中是 `this.api.settings.mutate({...})`（底层 RPC 调用，不是 scope 方法） | 设计 D2 的 `scope.mutate(ops)` 在该版本上恒为 `undefined` |
| rc.2 的 scope 实际方法面 | `getSnapshot` ×11 / `set` ×8 / `subscribe` ×5 / `unset` ×1 / **`write` ×3** | 有一条设计未使用的通路 `write` |
| `write(op)` 接受任意 `path` 数组 | `lib/client.js:1035-1042` —— `write(op)` 内部 `ops: [op]`，`op` 形如 `{ op: 'set', path: [field], value }` | **深路径写在 rc.2 上是可行的**，只是入口叫 `write` 不叫 `mutate` |
| `set` 是 `write` 的糖 | `lib/client.js:1017-1022` —— `set(field, value)` 即 `write({ op:'set', path:[field], value })` | 与设计「单段走 set」的等价论证同向 |
| 失败语义与设计假设相反 | `lib/client.js:1045-1051` —— `catch { await this.recover(generation); return }`；`!response.result.ok` 也是 `recover(); return` | **resolve `undefined`，既不 reject 也不返回 `false`**；壳现有判据 `accepted !== false` 会把失败读成成功 |

### 对设计的冲击

设计 D2 建立在「`scope.mutate(ops)` 存在且返回 `Promise<boolean>`」上。在声明的依赖下限上：

1. 深路径写恒落 `error`（`mutate === undefined` → 设计规定的「直接 error，不降级」）；
2. 更糟的是**失败会被显示成「已更新」**——rc.2 的 `write` 失败时 resolve `undefined`，而壳判据是 `accepted !== false`，`undefined !== false` 为真。

第 2 条是安全问题，且它同样影响**当前已在使用的 `set` 通路**——不是本 spec 引入的，但本 spec 若照搬 `Promise<boolean>` 假设会把它固化进路径写。

### 三条可行路线（需用户裁决）

| 路线 | 做法 | 代价 |
| --- | --- | --- |
| **R1** | 壳优先用 `mutate`，缺失时回退到 `write(op)`，两者都缺失才落 `error`；并把结算判据从 `accepted !== false` 收紧为「显式成功才 saved」（rc.2 的 `undefined` 落 `error`） | 无需改依赖；但 `write` 是 rc.2 的非公开形态，需确认在更高版本上的兼容性 |
| **R2** | 把 8 包的宿主依赖下限抬到有 scope 级 `mutate` 的版本（需先确认是哪个版本），再按现设计实现 | 干净，但改 8 个 `package.json` 并可能需要 `pnpm install`／lockfile 变更，属依赖面改动 |
| **R3** | 只做单段通路，放弃深路径，把 5 包的深路径字段登记为已知限制 | 最小改动，但 5 包迁移仍被阻断，等于否定了本 spec 的存在理由 |

**建议 R1**：它不需要动依赖声明，且顺带修掉「失败显示成成功」这个既有安全缺陷。但 R1 的结算判据收紧会**改变既有 17 条用例里 `:252`（`false` → error）之外的语义**——需要新增「resolve `undefined` → error」的用例，且要确认现有 mock 的 `set` 返回形态不会因此变红。

_routes 的选择属方案取舍，按约定由用户拍板。_
