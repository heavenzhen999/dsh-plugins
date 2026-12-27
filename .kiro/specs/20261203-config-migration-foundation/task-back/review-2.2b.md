---
STATUS: DONE
VERDICT: APPROVED
TASK: 2.2 成本面板配置项字段行化与样式收口（窄范围复审 b）
RC: 0
EVIDENCE: task-back/review-2.2b.md（本文件）；logs/review-2.2b-baseline.log、logs/review-2.2b-final.log、logs/review-2.2b-final2.log（logs/ 被 .git/info/exclude 排除，关键读数已写入正文）
---

## 复核范围与方法

只判上一轮 `review-2.2.md` 的 1 Critical + 2 Important 是否闭环、有无越界与回退，不重做全量评审。所有变异均在本包内，`cp → 改 → 跑 → cp 回 → md5 比对`；开工与收尾各跑一次全量包测试，`git status` 与开工逐字相同（15 条已跟踪 + `config-fields.ts` 1 条未跟踪）。

## 机械读数

| 检查 | 命令 / 方法 | 读数 |
| --- | --- | --- |
| 回归（开工基线） | `pnpm -C packages/dsh-cost-panel test` | `RC=0`，78 files / 1970 tests 全绿 |
| 回归（变异复原后） | 同上 | `RC=0`，78 files / 1970 tests 全绿（两次复跑同读数） |
| 类型 | `pnpm -C packages/dsh-cost-panel typecheck` | `RC=0`（`tsc --noEmit` 无输出） |
| `.only` / `.skip(` / `it.todo(` | `grep -rnE` 于 `src` + `tests` | 零命中 |
| `TBD/TODO/FIXME/HACK/XXX` | 同上 | 零命中 |
| 密钥形态 | 改动文件扫 `sk-…{16,}` / `Bearer …` | 5 个交付文件各 0 命中 |
| 交付面复原 | 五个交付文件 md5 | 与回执 §8 F-2 逐个一致（下表） |
| 边界 | `git diff --stat -- packages/dsh-cost-panel` | 15 文件（14 改 + 1 删）+ 1 新增（`config-fields.ts`），全在 `packages/dsh-cost-panel/**` |
| 边界外 | `git status` | 共享面 / open-design / session-notification 的未提交改动分别属 1.6/1.7、2.5/2.6，未由本票新增；`.kiro/**` 由控制器维护 |

交付面 md5（本次实测，可逐字复核）：`cost-panel-settings-card.tsx` `d3f34c6c…`、`config-provider-card.tsx` `ffd99596…`、`cost-panel-settings-card.module.css` `c46c752c…`、`settings.spec.tsx` `938ea391…`、`tests/stubs/ui-primitives.ts` `4215e529…`；`config-fields.ts` `a6b0f854…`。F-1 口径亦已订正：`module.css` 实际 **240 行 / 19 个顶层类**。

## 逐条验收表（原驳回项 → 现状 → 读数）

| # | 原驳回项 | 现状（实现位） | 读数 |
| --- | --- | --- | --- |
| 1 | **C-1** 刷新频率下拉不持草稿（选值回弹、草稿偏离时复位仍禁用） | `cost-panel-settings-card.tsx:100` 读 `state.field('refreshMs')`；`:304` 控件渲染 `text={refreshField.text}`；`:309-311` 编辑只调 `actions.edit('refreshMs', next)`；`:312-314` 复位只调 `actions.reset('refreshMs')`；`value` 只留已保存值回落位 | ✅ 自查探针（真实注册路径 → 共享页 → 宿主 model）通过：选 15m 后 `select.value === '900000'`（不回弹 `'300000'`）、同刻复位按钮 `disabled === false`、点复位后回 `'300000'` 且 `mutateCalls`/`setCalls` 均为 0；探针读后删除（`PROBE` 残留 grep = 0） |
| 2 | **C-1 REMEDIATION** 四条断言 | `settings.spec.tsx` W1（`:680-712`）：改档回显（`:695`）、复位转可点（`:697`）、保存写数字 `{op:'set',path:['refreshMs'],value:900000}`（`:706`）；W1b（`:714-737`）：复位回默认档 + 复位/保存转禁用 + 零写入（`:730-736`） | ✅ 四条均在；变异见下表 M-A（回显 `:695`、复位可点 `:725` 红）与 M-S（写数字 `:706` 红） |
| 3 | **I-1** 样式收口只到 CSS 面、`number-field-row.tsx` 悬空引用、P4 对 JSX 无量 | `number-field-row.tsx` 已删（git 状态 `D`）；`src`+`tests` 对 `NumberFieldRow`/`number-field-row` 零引用；K1–K3 与失用导入（`classes`/`parseQuotaThreshold`）一并删除；P4 重写为四判据（`settings.spec.tsx:1374-1411`）：①引用 ⊆ 声明 ②声明 ⊆ 引用 ③白名单恰为 19 类 ④无原生控件选择器；消费者按「谁 import 这份 module」自动发现 | ✅ M3（`css.input` 写回 JSX）红于 `:1404`；M9（CSS+JSX 同时回流 `input`）红于 `:1408` 白名单；白名单 19 名逐个核对：全部是布局/文本/卡壳类（`card`/`instanceCard`/`addSlot`/`readout*`/`*Note` 等），无 `input`/`button`/`badge`/`seg*`/`controlCluster`，`addSlot` 只含 display/width/margin（无按钮自绘声明）→ 无可用类名放行该变异 |
| 4 | **I-2** 实例子项即时写（控制器裁定登记 4.5，本票不动代码） | `config-provider-card.tsx` 仍即时写：`:360-414` 的 `onRename/onThreshold/onLimitMode` → `cost-panel-settings-card.tsx:191-205,213-253` 的 `postLimitMode`/`api.updateInstance`；模块注释 `:14-18` 注明「与需求 6.1 的偏差已登记进任务 4.5」；`tasks.md:241` 九项清单第九项即该偏差；§9 CONCERNS 仍保留该条（未删） | ✅ 未改宿主/共享面：共享 `src`/`tests` 对 `configProviders`、数组项寻址零命中；宿主表单模型仍是单段路径 |
| 5 | 替身忠实性（复位文本、`clear` 的 unset 排程） | `tests/stubs/ui-primitives.ts:638-647` 复位文本取 `spec.format(base[field])`；`:698-705` 仅当 `user` 层 `Object.hasOwn` 时才排 `{op:'unset'}`；逐字对照真机 `form-model.ts:277-279`（`format(baseValue(field))`）与 `:341-343`+`:385-388`（`stored(field)` = user 层存在性）| ✅ 两处与真机同口径；且都是承重的：只把复位文本改回空串 → W1b 红于 `:730`（`'30000'` ≠ `'300000'`，即空串退回第一档）；只把 `plan()` 改回一律 unset → W1b 红于 `:732`（复位后保存键仍可点）。**未放松原有用例**：受影响面只有 W1（加强）、W1b（新增）与 P4（扩成双面 + 白名单）、K1–K3（随死组件删），`config-provider-card.spec.tsx` 的 C11/C12b 未被本轮触碰，C12b 仍逐枚断言 5 个复位按钮的禁用态与点击载荷 |
| 6 | 有无回退（上轮已认可项） | 字典键：`config-fields.ts` 规格仅 `labelKey`/`hintKey`/`options[].labelKey`，两 TSX + 规格模块去注释后 CJK 代码命中 0；分组标题门槛 `:338` 仍 `> 5`；四项字段行（P1 6 行/6 复位、C8 5 行/5 复位、R6 5 行）；G1c 仍删除（`grep` 零命中），G1（`:1156-1179` 精确 `injectCalls=['plugins.bundle.config']`、meta 无 order/priority/id）与 G2b 行为面仍在 | ✅ P2 变异（`> 5` → `> 0`）转红；P3 变异（规格塞 `label:'实例名'`）转红；P1/C8/R6 全绿 |
| 7 | 越界与机械项 | 改动清单与回执 §8/§2 一致（`src/client/index.ts` 属 2.1，见 `impl-2.1.md:28-29`；删除件与新增件均在同包） | ✅ `.only`/`.skip`/`it.todo`、`TBD/TODO/FIXME` 零命中；无密钥新增；md5 与 F-2 逐个吻合 |

## 变异自证表（本包内，`cp → 改 → 跑 → cp 回`）

| # | 变异 | 期望 | 实测 | 复原 |
| --- | --- | --- | --- | --- |
| M-A | 刷新行 `text` 改回按已保存值渲染（`text={String(refreshMs)}`，即退回 `state.value` 面） | 草稿判据红 | ❌ 红：`2 failed / 46 passed`，W1 `:695`（回显）、W1b `:725`（复位可点） | card md5 回 `d3f34c6c…` |
| M-S | `CONFIG_FIELDS` 的 `kind` 由 `number` 改 `text`（保存会写字符串） | 「保存写数字」红 | ❌ 红：W1 `:706`（`{op:'set',value:'900000'}` ≠ `900000`） | `config-fields.ts` 回 `a6b0f854…` |
| M3 | 把已删类名 `css.input` 写回 JSX | P4 红 | ❌ 红：P4 `:1404`（悬空引用） | card md5 一致 |
| M9 | `.input` **同时**写回 CSS 与 JSX | P4 白名单红（验证白名单不放行） | ❌ 红：P4 `:1408`（声明集 ≠ 19 类白名单） | card + module.css md5 回交付值 |
| M-P2 | 分组标题门槛 `> 5` 改 `> 0` | P2 红 | ❌ 红：P2（`1 failed / 47 passed`） | card md5 一致 |
| M-P3 | `INSTANCE_NAME_FIELD` 塞 `label: '实例名'` | P3 红 | ❌ 红：P3（`1 failed / 47 passed`） | `config-fields.ts` md5 一致 |
| M-Stub① | 仅把替身复位文本改回 `''` | W1b 红 | ❌ 红：`:730`（`'30000'` ≠ `'300000'`） | stub md5 回 `4215e529…` |
| M-Stub② | 仅把 `plan()` 的 clear 改回「一律排 unset」 | W1b 红 | ❌ 红：`:732`（复位后保存键仍可点） | stub md5 回 `4215e529…` |

复原后复跑全量：`RC=0`，78 files / **1970** tests；`typecheck` `RC=0`；`git status` 与开工逐字相同。

## 越界与回退核对

- **越界**：本票改动全部落在 `packages/dsh-cost-panel/**`；共享面的未提交改动可逐条对上 1.7 的 `FILES_CHANGED`（`plugin-config-page.tsx` / `settings-field-row.tsx` / `config-field-specs.ts` / `plugins-config-slot.ts` / 共享替身），未发现本票新增的跨包改动。I-2 的「不动宿主/共享面」成立（共享无数组项寻址，卡内仍即时写）。
- **回退**：字典键、分组标题门槛、四项字段行、G1c 删除四项上一轮认可项全部仍在且判据有判别力（P2/P3 变异红、P1/C8/R6/G1 绿）；S-2（刷新频率双规格）仍留在 §9 CONCERNS，未被静默删。
- **回执一致性**：§9 的 FILES_CHANGED 与本轮实际改动一一对应；§8 的测试数变化有据（1972 − K1–K3 三条 + W1b 一条 = 1970）；F-1/F-2 的读数已改为可复核口径（240 行 / 19 类、md5 与交付面一致）。

## 必修项

**0 条。** 三个原驳回项均闭环，未发现越界或回退。

## 非阻塞备注（FYI，不构成本轮整改）

| # | 事项 | 建议落点 |
| --- | --- | --- |
| F-1 | 共享 `README.md` 的消费方表仍列已删的 `src/client/components/settings/number-field-row.tsx`（`SettingRow` 与 `rowStatusTextOf` 两行，HEAD 即存在，2.2 删除后成悬空文档引用） | 属共享文档面，交由 1.6/1.7/3.2 的文档收口时一并改；2.2 按边界不得动共享包 |
| F-2 | 本包替身 `field()` 对「无草稿」仍恒回 `overridden:false`，真机回 user 层存在性（1.7 已修共享替身）；本卡只消费 `text`/`invalid`，无断言被此差异掩盖 | 若 S-4（替身属性锚点）后续整改，同批对齐 |
| F-3 | P4 ④ 的原生控件选择器正则只拦「行首 / `}` 后」的元素选择器，`.card input` / 嵌套写法可绕过；类名面仍被 ①②③ 三重约束 | 后续可把 ④ 改为「元素选择器出现在任意位置即红」，非本轮必需 |
| F-4 | §8 措辞「四个 `ConfigCardState` 夹具……（共 5 处）」自相矛盾，实为 5 处 | 回执文字订正 |

## 一句话总结

刷新频率已改读 `state.field` 草稿文本且四条断言经变异自证有判别力，`NumberFieldRow` 与 K1–K3 随死代码删净、P4 已成双面一致性并可拦双向回流，实例子项即时写按裁定只登记不动代码——三个原驳回项闭环，无越界无回退，予以通过。
