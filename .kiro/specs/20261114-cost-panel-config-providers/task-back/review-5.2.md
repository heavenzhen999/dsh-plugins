---
VERDICT: REJECTED
TASK: 5.2 实例卡展示与行内编辑
RC: 0
EVIDENCE: task-back/review-5.2.log
---

## 结论摘要

机械门全绿（TC/TEST/BUILD/REPO 独立实跑 RC=0，1208 例），票面四条主判据（两段名 / 阈值只作用本实例 / 无保存按钮 / 占位非恒真）的变异全部转红，越界检查干净、还原逐字节一致。但存在 3 条 Important 与配套的判别力缺口，不能接受：

1. 改名输入框的 `aria-label` 误用 `KEY.instanceThreshold`（「阈值」），可访问名语义错误（`config-provider-card.tsx:245`）。
2. 设计稿与 `design.md:245` 明文的「自定义名带铅笔标记」在本票缺项。
3. 三条设计稿要素无判别力：删掉 `dotIdle` 类（1）、渲染处绕过 `readoutText`（2）、把「未配置凭据」pill 挪到删除之后（3）——三种变异全部 RC=0。

其中第 3 条直接命中票面重点 1「缺项/顺序不符要点名」。整改后需复评。

## 证据明细

### 1. 设计稿逐项对照（`design/cost-panel-sidebar/settings.html:117-176` + `design.md:245-248`）

| 设计稿要素 | 实现落点 | 判定 |
|---|---|---|
| 首行：状态点 `.dot`（`.dot.idle` 为未配凭据） | `config-provider-card.tsx:226-231`（`css.dot` / `${css.dot} ${css.dotIdle}`，另带 `data-dot-state`） | 元素齐，**视觉无判别力**（见 F3-a） |
| 首行：实例名两段（`.prov` 淡色只读 + 自定义名可点） | `:232-271`，`css.instanceProvider`（`--dcp-muted` / 400）/ `css.instanceLabel`（button） | 符合；MUT1 四红（C2/C6/R5/S1） |
| 自定义名「带铅笔标记」 | 无 | **缺项**（F2） |
| 首行：额度类型标签 `.tag` | `css.instanceKind` | 元素齐；**视觉与设计稿不一致**（F5，系 5.1 遗留） |
| 首行：「未配置凭据」`badge-warn` | `:276-280`，`css.badgeWarn`（`1px solid --dcp-warn`） | 条件与描边符合；**位置无判别力**（F3-c）；浅底未镜像（FYI） |
| 首行：删除（末位，hover 转 danger） | `css.instanceDelete`（`margin-left:auto` + `--dcp-danger`） | 符合；C1/C3 钉顺序与末位 |
| 次行：订阅三列「窗口名 + 当前值 + 阈值」 | `:300-333`（`css.thrGrid` 3 列，`data-thr-cell`）× 3 | 符合；C8 钉列序与三件套 |
| 次行：绝对余额只出一列金额（`.thr.one`） | `css.thrGridSingle` + 单列，无阈值输入 | 符合；MUT10 转红（C9） |
| 次行右端：凭据入口（未配置转 accent） | `:335-345` + `css.credButton[data-credential-missing='true']` | 符合；C14/C15 双向断言 |
| 当前值无数据口径 `—` | `readoutText(t)` 单点（`:78-80`、`:309-311`） | 符合；MUT4 四红（C8/C9/C10/C17），复现实现者声称 |
| 设计稿中的损坏态卡、新增入口 | 均未出现 | 正确不属本票（越界检查干净） |

### 2. 变异矩阵（改源 → 跑 `tests/client/settings` → 还原；完整输出见 `.log` §3）

| # | 变异 | 结果 | 判定 |
|---|---|---|---|
| 1 | 前缀段改用 `settledLabel`（改名顺带改 provider 前缀） | RC=1，4 红（C2/C6/R5/S1） | PASS |
| 2 | 阈值写面 `target` 恒取 `instances[0]` | RC=1，W10 红 | PASS |
| 2b | 上条 + 删掉 W10 的 `JSON.stringify` 快照断言 | 仍 W10 红（靠 `records[0].id`） | 快照断言属同义重复（FYI） |
| 3 | 首行加「保存」按钮 | RC=1，3 红（C13/R1/W7） | PASS |
| 4 | `readoutText` 返回字面 `'0'` | RC=1，4 红（C8/C9/C10/C17） | PASS，复现实现者声称 |
| 5 | 状态点去掉 `dotIdle` 类（未配凭据不再转 idle） | **RC=0，0 红** | **缺口 F3-a** |
| 6 | 改名写面 `target` 恒取 `instances[0]` | RC=1，S1b 红 | PASS |
| 7 | pill 条件取反（已配置才出） | RC=1，3 红（C1/C14/C15） | PASS |
| 8 | 渲染处绕过 `readoutText`，内联 `t(KEY.panelUnavailable)` | **RC=0，0 红** | **缺口 F3-b** |
| 9 | pill 移到删除按钮之后 | **RC=0，0 红** | **缺口 F3-c（命中票面重点 1）** |
| 10 | money 类也渲染三列阈值 | RC=1，C9 红 | PASS |
| 11 | 阈值输入 `aria-label` 去掉实例 id 前缀 | RC=1，13 红 | PASS |
| 12 | 空名不回退 provider 品牌名 | RC=1，2 红（C7/R5） | PASS |

### 3. 行为探针（临时 spec，跑完即删）

Enter 提交后紧接 blur → `onRename` 1 次（不重复写）；Esc 后紧接 blur → 0 次（不误提交）。Enter/Esc 路径无缺陷，非本票缺口。

### 4. 机械门（本评审独立实跑，非转抄）

`pnpm -C packages/dsh-cost-panel typecheck` RC=0 ｜ `test` RC=0（44 files / 1208 tests）｜ `build` RC=0 ｜ `pnpm check:repo` RC=0。`TBD/TODO/FIXME/HACK/XXX` 扫描 CLEAN；密钥模式扫描 CLEAN；新文件无中文字符串字面量（全走 `KEY`）；新增/改动样式全引 `--dcp-*`（`tokens.spec.ts` 绿）。

### 5. 边界

改动面 = `src/client/components/settings/{config-provider-card.tsx(新), cost-panel-settings-card.tsx, cost-panel-settings-card.module.css, provider-panel.tsx}` + `tests/client/components/settings/{config-provider-card.spec.tsx(新), settings.spec.tsx}` + `docs/limits/cost-panel.md`（单条）。`tasks.md` 的 1 行 diff 是控制器裁决 B 写入的「范围与裁决」段，非实现者改动（回执第 8 条亦自述未改）。未接损坏态（5.4）、凭据弹层（5.3）、新增入口（5.5）；删除接线止于 `api.removeInstance(id)`，失败分支留空注释指向 10.3。**WITHIN / CLEAN。**

### 6. 还原证明

`md5 -q config-provider-card.tsx` = `ef6d00cccaf8f5f70f8d67d7ceb63736`，与备份 `/tmp/cpc.orig.tsx` 一致；`cost-panel-settings-card.tsx` = `00c27886d805ad84a0dac3770e22ea89`，与备份一致。还原后 `vitest run tests/client/settings` RC=0（58 passed），`git status --porcelain -uall` 与评审开始前逐行相同，无临时文件残留。

### 7. Findings

| 级别 | 位置 | 发现 |
|---|---|---|
| Important | `config-provider-card.tsx:245` | 改名输入框 `aria-label={`${instance.id} ${t(KEY.instanceThreshold)}`}` 读作「inst-a 阈值」，语义错误（该框是实例名）。C5/C6 均未断言此可访问名，故不红。 |
| Important | `:232-271` | 设计稿 `.pencil` + `design.md:245`「带铅笔标记」缺项；本票是唯一承接实例卡形态的票（5.4 只损坏态、5.6 只测试）。 |
| Important | `:226-231` `:309-311` `:276-280` | 三处要素无判别力，见 §2 第 5/8/9 行；其中「pill 位置」为票面重点 1 明文要求。 |
| Suggestion | `css.instanceKind` | 设计稿 `.tag` 是中性别描边 + `muted` 文字；实现是 `--dcp-accent-soft` 底 + `--dcp-accent` 字（5.1 留下的偏差，本票重写卡面未纠正）。 |
| Suggestion | `css.badgeWarn` | `settings.html:71` 另有浅底 `#FDF6EC`；票面只要求 `warn` 描边，实现符合，仅记录未镜像。 |
| FYI | `:129` `:150` `:238` | `≥` / `%` / `' · '` 为符号字面量（非中文文案），未走字典；与仓内既有做法一致，不作整改项。 |

### 8. 必需整改（REJECTED）

1. 改名输入框的可访问名改为语义正确的文案键（新增「实例名」键或复用合适键），并补一条断言钉住该 `aria-label`。
2. 补上自定义名段的铅笔标记（`aria-hidden` 装饰，移向设计稿），或用例 + 控制器书面裁决确认转承。
3. 补三条判别用例：① `credentialConfigured === false` 时状态点带 idle 类（按 `className` 或可稳定选取的落点断言，不能只断 `data-dot-state` 自证属性）；② 断言渲染处取值经 `readoutText`（如 `spyOn` 该导出或让该函数参与可观察输出）；③ 钉首行元素序列含 pill 的绝对位置（tag 之后、删除之前）。
4. 第 3 项三项完成后重跑门禁并回执复评（续用本会话）。
