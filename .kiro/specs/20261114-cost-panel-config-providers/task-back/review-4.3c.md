---
VERDICT: APPROVED
TASK: 4.3
RC: TEST=0（1185 例 / 43 文件）· REPO=0 · 变异 A=1 · 变异 B=1 · 还原 RESTORE=0
EVIDENCE: task-back/review-4.3c.log
---

## 结论摘要

1. **门禁冲突真解决**：`src/client/` 二级目录全部落在 `CLIENT_TABLE_DIRS` 内，无 `styles/` 目录、无根级非 `.module.css`、`index.ts` 无副作用样式导入；`pnpm check:repo` 实跑 RC=0（18 段 / 9 包），且 `scripts/` 本轮零改动——冲突是消掉而非判据放宽。
2. **载体站得住**：注入链 `index.ts(apply)` → `settings/register.ts` → 卡 `tsx` → `import css`；vm 沙箱跑 `lib/client.js` 实测**不调用 apply 也注入 7 份样式**，`tagId` 命中该文件、产物 CSS 内 `:root` 与 `body[data-ds-dark-theme]` 各 1 次未被哈希。**不存在按需加载窗口**：bundle materialize 期注入与设置页是否打开无关。
3. **断言零放宽**：①浅色解析比对、②深色四对 WCAG 实算、③深浅两侧同源、④字面量多重集（`.ts` 在范围内 + 后缀集合 + 按文件登记）、⑤`declsOf` 唯一性——逐条在位，逐项核对见证据 §7。
4. **⑤ 是收窄不是放宽**：上一轮豁免面是「整份 `styles/tokens.module.css` 不进判定面」，本轮收窄到「仅 `:root` 与深色块」，该文件其余 90% 正文（含 `.card`）从整份豁免变为必须零字面量——变异 A 正是被这条新增覆盖抓到。反向对照：把豁免面改回整文件口径后变异 A **静默转绿**（RC=0）。
5. **变异 A/B 实测**：`.card` 加 `#123456` → `（未登记）: #123456`，RC=1；只改设计台深色 `--surface` → `两处深色取值不同源: 设计台深色 #1C1C22 / 插件深色 #1c1c21`，RC=1。全部还原后 `git diff --stat` 仅剩本票两项既有产出，`git status` 零残留。
6. 残留 2 条（Suggestion，非阻塞）：载体注入链**无测试守卫**（若日后把设置卡改为按需加载/改名，token 会静默从侧栏消失，而 `tokens.spec.ts` 只读源文本仍绿）；token 块内**非变量声明**不扫（`body[data-ds-dark-theme]{color:#123456}` 探针 RC=0，两轮同存且上一轮面更大）。

## 证据明细

### 1. 门禁（本评审实跑）

```
pnpm -C packages/dsh-cost-panel test > /tmp/r43c-test.log 2>&1  → TEST_RC=0
  Test Files 43 passed (43)／Tests 1185 passed (1185)
pnpm check:repo > /tmp/r43c-repo.log 2>&1                        → REPO_RC=0
  check:repo通过（扫描 18 段 / 9 包（插件包 8 + 源码直出共享库 1））
git diff --stat HEAD -- scripts → 空（门禁脚本未被放宽）
```

### 2. 目录形态（重点 1）

落点表 `scripts/lib/src-scan.mjs:47-60` = `settings panels components menu workspace-menu legacy usage badge assistant behaviors i18n contracts`（12 项）。九包 `src/client` 二级目录实列**无一表外**；`find packages -type d -name styles` 空；`find packages/*/src/client -name '*.css' ! -name '*.module.css'` 空；根级 `.css` 空；`git diff HEAD -- src/client/index.ts` 空。本包现有 `.module.css` 23 份全部与组件同名同目录。

### 3. 载体注入链（重点 2）

```
index.ts:135  registerSettingsCard(ctx, { getApi })
register.ts   import { CostPanelSettingsCard } from './cost-panel-settings-card.tsx'   ← 静态
card.tsx:55   import css from './cost-panel-settings-card.module.css'                  ← 静态
```

vm 沙箱探针（`lib/client.js` 全程不调用 `apply`）：

```
注入样式数 BEFORE factory = 0
注入样式数 AFTER factory（apply 未调用）= 7
tagId = @heavenzhen999/dsh-cost-panel/cost-panel-settings-card.module.css
css 含 --dcp-bg: true ｜ 含深色块: true ｜ :root 次数 = 1
```

产物 `const css = "…"` 内 `:root{--dcp-bg:#fafaf9;…}` 原样保留（未被 CSS Modules 哈希），深色块紧随 `…--dcp-card-h:48px}body[data-ds-dark-theme]{--dcp-bg:#131316;…}`。**若用户从未打开设置页**：样式已在 plugin bundle materialize 时注入 `<head>`，侧栏引用 `--dcp-*` 取到实值，非空值。

**风险与归属判断**（按要求给一条风险 + 判断）：风险是「载体与设置卡同生共死」——若 5.x 把设置卡改为动态 `import()` 或改名/拆薄，token 会随卡一起从侧栏路径上消失，且当前**无任何测试守着这条注入链**（`tokens.spec.ts` 只读源文本，改惰性加载不会红）。判断：这**不属 4.3 必须解决的问题**——4.3 的交付物是「token 存在且与设计台同源、深色映射覆盖」，载体的**消费者归属**本就要等 5.x/7.x 把组件接到变量上才定型；届时一并裁决「变量放设置卡样式表 / 另立合法落点（如 `components/`）」更合理。建议（非阻塞）：在 5.x 开工前补一条「载体文件仍静态可达」的断言，或把 token 块迁到届时真正被多组件共享的合法落点。

### 4. 变异 A（`.card` 内加 `color:#123456`）

```
+   "settings/cost-panel-settings-card.module.css（未登记）: #123456"
MUTA_RC=1／Tests 1 failed | 9 passed (10)
```

### 5. 变异 B（只改设计台 `tokens.css` 深色块的 `--surface:#1C1C21 → #1C1C22`）

```
AssertionError: 两处深色取值不同源: expected [ Array(1) ] to deeply equal []
+   "--surface: 设计台深色 #1C1C22 / 插件深色 #1c1c21"
MUTB_RC=1／Tests 1 failed | 9 passed (10)
```

插件侧未动，改动只落在设计台文件——同源断言验收的是**两侧对应**，不是单侧自证。

### 6. 整改实现细节核查

- `cost-panel-settings-card.module.css:+368..+457`：token 块追加在组件块之后，**未改既有任何一条声明**（diff 纯 `90 insertions`，零 deletion）。
- 变量体量：浅色 38 + 深色 15 = **53 条实声明**；回执称「55 条」含注释内 2 处示例，属计数口径，非虚报。
- `design/cost-panel-sidebar/tokens.css` 深色块本轮为新增（24 行），与插件侧逐键同源；`accent`/`accent-soft`/`warn`/`danger` 两处均未随主题改值。

### 7. 断言零放宽逐项核对（重点 3）

| 项 | 位置 | 状态 |
| --- | --- | --- |
| ① 浅色逐项解析比对 | `:276-291` missing / mismatched / invented 三条，值由 `readSource(DESIGN_TOKENS)` 解析，无常量抄写 | 在位，未削弱 |
| ② 深色四对 WCAG 实算 | `:353-357` 断插件深色块；`:137` 下限 4.5；`:147-152` 四对定义；`:343-347` 公式自检 | 在位 |
| ③ 深浅两侧同源 | `:293-307` 深色逐项；`:280-291` 浅色逐项（缺键/多键均报） | 在位 |
| ④ 字面量多重集 | `:174` `.ts` 在范围内；`:364` 后缀集合钉死 `.css/.ts/.tsx`；`:386-389` 按文件逐项比对；`:361`/`:393`/`:397` 三重空转自证 | 在位 |
| ⑤ 豁免面 | `:186-201` 仅剥 `:root` 与深色块，其余正文照扫 | **收窄**（见下） |
| 附带 | `:65` `declsOf` 选择器唯一性；`:334-341` 归一化反向自检 | 在位 |

还原态实测读数：`tokenLiterals = 30`（阈值 ≥20）；`rest 中字面量 = 0`；扫描文件 21 份、后缀集恰为 `['.css','.ts','.tsx']`；`LITERAL_DEBT` 5 条与回执一致。

**「收窄还是放宽」的判定与实证**：上一轮 carrier 是独立文件 `styles/tokens.module.css`，该文件整份不进字面量判定面（review-4.3b §3：登记集按文件判）。本轮 carrier 与组件类同文件，若沿用「整文件豁免」则 `.card` 等 90% 正文变成假绿面；实现者改为「只剥两个 token 块」，其余正文回到零字面量要求。反向对照实测：把代码改回整文件豁免口径后施加同一变异 A，**RC=0、10 例全绿**（`/tmp/r43c-scope2.log`）——说明本轮 ⑤ 是**主动收窄**，变异 A 的转红由新增覆盖提供，非既有覆盖。唯一新增漏判口子是块内非变量声明（探针 `body[data-ds-dark-theme]{color:#123456;}` → RC=0），该口子在上一轮同样存在（且上一轮整份文件更大），不构成本轮放宽。

### 8. 还原证明（重点 4）

```
git diff --stat HEAD -- packages/dsh-cost-panel/src packages/dsh-cost-panel/tests design
 design/cost-panel-sidebar/tokens.css                        | 24 +++++++++++++++
 packages/.../settings/cost-panel-settings-card.module.css   | 90 ++++++++++++++++++
 2 files changed, 114 insertions(+)
（两项均为 4.3 本票既有产出，非变异残留）

git status --porcelain -uall
 M .kiro/specs/20261114-cost-panel-config-providers/tasks.md
 M design/cost-panel-sidebar/tokens.css
 M packages/dsh-cost-panel/src/client/components/settings/cost-panel-settings-card.module.css
 ?? …/task-back/impl-4.3.md
 ?? …/task-back/review-4.3.md
 ?? …/task-back/review-4.3b.md
 ?? packages/dsh-cost-panel/tests/client/components/settings/tokens.spec.ts
```

`packages/dsh-cost-panel/src` 面除样式表 +90 行外**零差异**（`index.ts` 回退已生效、旧 `styles/` 已删、旧 spec 已迁走且无残留副本）。还原后单跑该 spec `RESTORE_RC=0`，`Tests 10 passed (10)`。

### 9. 占位与密钥

`TODO|FIXME|HACK|XXX|TBD` = 0；密钥模式 = 0。

### 10. 残留（Suggestion，非阻塞）

1. **载体注入链无测试守卫**：`tokens.spec.ts` 只断言源文本，若 5.x 把设置卡改为动态加载或改名，token 静默从侧栏路径消失而用例仍绿。建议在 5.x 开工前补「载体文件仍经静态 import 链可达 `index.ts`」的断言，或届时迁到合法共享落点。
2. **token 块内非变量声明不扫**：`splitTokenBlocks` 把整块正文都当 token 区，块内写 `color:#123456` 不被抓（探针 RC=0）。可收紧为「只豁免 `--*` 声明行」，一行正则改动即可；当前无实际风险（块内目前只有变量声明）。
