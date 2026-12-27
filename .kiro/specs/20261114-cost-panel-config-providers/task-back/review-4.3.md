---
VERDICT: REJECTED
TASK: 4.3 设计 token 镜像与深色映射
RC: TC=0 TEST=0 BUILD=0 LINT=0 FMT=0
EVIDENCE: task-back/review-4.3.log
---

## 结论摘要

核心判别力经实测成立：浅色比对**真解析**设计台文件（无常量抄写）、深色对比度**真算** WCAG 公式（四对均为深色值，最小 6.55:1 复算一致）、`accent`/`accent-soft`/`warn`/`danger` 有不变断言、两处同源**含深色**两侧逐项比对、三次变异均转红。四项门禁 RC=0（1185 例）。

阻塞点在字面量守卫的覆盖面：扫描只含 `.css`/`.tsx`，而运行期真正上色的 8 处字面量在 `.ts`（`panels/tokens.ts` 的 `STATE_COLORS`/`TIER_*`、`panels/view.ts` 的 provider 品牌色），既未纳入扫描也未登记欠账 —— 票面「组件一律引用变量，不写字面量色值」的守卫面不完整，后续在 `.ts` 里新增色值不会被任何用例挡住。

次要：`declsOf` 用 `exec` 只取第一个匹配块（当前设计台仅一个 `:root`，属隐患而非现发）；`DARK_ATTRIBUTE` 出处标成 `ui-layout`，实为 `ui-theme`（机制结论正确）。

裁决：REJECTED（Important 1 条，修复量小；不涉及重写实现）。

## 证据明细

### 门禁（本评审复跑，非采信回执）

| 命令 | RC | 备注 |
| --- | --- | --- |
| `pnpm -C packages/dsh-cost-panel typecheck` | 0 | |
| `pnpm -C packages/dsh-cost-panel test` | 0 | 43 文件 / 1185 例全绿 |
| `pnpm -C packages/dsh-cost-panel build` | 0 | |
| `pnpm lint`（根，oxlint） | 0 | 单包包内无 lint/fmt 脚本，须在根跑 |
| `pnpm fmt:check`（根，oxfmt --check） | 0 | 594 文件 |

### 对比度复算（独立 python 实现，不读测试代码）

| 对 | 深色 | 浅色 |
| --- | --- | --- |
| `text` on `bg` | 15.8711 | 16.9633 |
| `text` on `surface` | 14.5242 | 17.7168 |
| `muted` on `bg` | 7.1626 | 5.0573 |
| `muted` on `surface` | **6.5547** | 5.2820 |

深色最小值 6.5547 与实现者「6.55:1」一致。测试确实实现了 `toLinear`（0.03928/12.92/1.055^2.4）+ 相对亮度 + `(hi+0.05)/(lo+0.05)`，并带「纯黑白=21:1、同色=1:1」自检；四对断言取自 `pluginDark`（实际生效值），非设计台浅色块。

### 两次（实为三次）变异

| 变异 | 动作 | 结果 |
| --- | --- | --- |
| M1 | 插件深色 `--dcp-text: #ededf0` → `#2a2a2e` | RC=1；「深色对比度」红 + 「深色同源」红（2 failed） |
| M2 | **只改设计台**深色 `--surface:#1C1C21` → `#222228` | RC=1；「深色逐项同源」红（1 failed）→ 同源验收的是深色，非仅浅色 |
| M3 | 插件浅色 `--dcp-bg` → `#fafaf8` | RC=1；「浅色逐项相等」红 |

还原后 `git diff --stat HEAD -- packages/dsh-cost-panel/src` = `index.ts | 5 +++++`（本次交付的副作用导入），`git status --porcelain -uall` 与评审前逐行一致：零残留。

### 解析逻辑核查（评审重点 1）

`declsOf` 先剥注释、再按选择器取块、逐条 `matchAll(--x: v;)` 建 `Map`；`normalizeValue` 只做语义等价（hex 小写/3 位展开、引号、逗号空白、前导零），并带「`#FAFAF9` ≠ `#FAFAF8`」的反向自检防归一抹平。未出现「抄常量自证」——两侧只有 `PREFIX` 一个字符串常量。发现单点：`pattern.exec` 只取首个匹配块，若将来出现第二个 `:root` 会静默漏比对。

### 注入安全（评审重点 6）

- `scripts/lib/tsdown.base.ts:99` 以 `style[data-plugin-css="<tagId>"]` 判存在，注入一次；`lib/client.js` 中 `tokens.module.css` 编译为单个 `\0dsh-css` 虚模块（`css$7`），`body[data-ds-dark-theme]` 出现 1 次。
- `--dcp-` 前缀在 DSH checkout 的 `packages/**/*.css` 零命中，本仓其它插件无此前缀。
- 深色标记属实：`~/Workspaces/deepseek-harness/packages/client/ui-theme/src/boot-theme.ts:42` `document.body.toggleAttribute('data-ds-dark-theme', dark)`。回执与注释把出处写成 `ui-layout` 的 `DARK_ATTRIBUTE`，包名标错、机制结论正确（Suggestion）。

### 字面量扫描实测（评审重点 5）

测试正则 `#[0-9a-fA-F]{3,8}\b|\brgba?\(`，扫 `src/client/**` 的 `.css`+`.tsx`（10 个文件，`>=6` 有非空转自证，token 文件 30 处计数自证）：

| 文件 | 命中 | 处置 |
| --- | --- | --- |
| `styles/tokens.module.css` | 30 | token 定义文件，白名单 |
| `panels/balance-footer-card.module.css` | 7 | `LITERAL_DEBT` 已登记 |
| `panels/balance-row.module.css` | 5 | `LITERAL_DEBT` 已登记 |
| `panels/hover-group.module.css` | 4 | `LITERAL_DEBT` 已登记 |

16 处与回执一致，且**未为凑绿改任何 `.tsx`**（diff 只有 `index.ts` 5 行导入）。

**逃逸清单（未覆盖、未登记）**——`src/client/**` 的 12 个 `.ts` 中：

- `panels/tokens.ts:17` `STATE_COLORS = { ok:'#2ea043', low:'#d29922', error:'#d33' }`（含 3 位 hex）
- `panels/tokens.ts:20` `TIER_OFFPEAK_COLOR = '#d29922'`；`:23` `TIER_PEAK_BORDER = '#4d6bfe'`
- `panels/view.ts:40-42` `deepseek:'#4d6bfe'` / `'opencode-go':'#0f9d58'` / `openrouter:'#8b5cf6'`

其中 `STATE_COLORS[texts.state]` 经 `balance-row.tsx:123` 以 `style={{backgroundColor: ...}}` 直接上色——是组件取色主通道之一，属本任务守卫对象。

### 票面与 spec 一致性

- 需求 7.5：四对 ≥ 4.5:1 由深色用例覆盖；但本任务交付的 `--dcp-*` 当前**零消费者**（`grep -- '--dcp-' packages/dsh-cost-panel/src` 除注释外无引用），「切换主题后对比度 ≥4.5」在浏览器里尚未成立，要等 5.x/7.x/8.x 把组件接到变量上。这不构成本任务缺陷（票面定位就是建镜像），但验收口径应记为「token 文件层面成立」。
- design.md「与深色主题的关系」要求 `bg`/`surface`/`text`/`line` 换值、`accent`/`warn`/`danger` 不变：实现覆盖并扩展了 `line-soft`/`primary`/`on-primary`/`ok`/`idle`/`shadow`，是语义补齐，不冲突。

### 必需整改

1. 把 `.ts` 纳入字面量扫描（`styleAndViewFiles` 后缀集合加 `.ts`，token 文件白名单保留），并在 `LITERAL_DEBT` 里为 `panels/tokens.ts`（5 处）与 `panels/view.ts`（3 处）各登记一条，理由写明「provider 品牌色属数据、状态色归 5.x/7.x 改造」；或给出等价的可执行论证说明为何 `.ts` 不在守卫面内。改完重跑 `tokens.spec.ts`，并复做 M1/M2 变异确认仍红。
2. 给 `declsOf` 加一条「选择器块唯一」断言（或改为全局收集后断言数量为 1），消除只取首块的静默漏项。
3. 顺带修正 `DARK_ATTRIBUTE` 的出处标注：`ui-theme` 的 `boot-theme.ts`，不是 `ui-layout`。
