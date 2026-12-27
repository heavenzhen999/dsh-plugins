---
VERDICT: APPROVED
TASK: 1.9
RC: 0
EVIDENCE: task-back/review-1.9.md（复核实测：test 39 passed RC=0 / typecheck RC=0 / check:repo RC=0 且 R-1-CL-I18N-1 零命中 / oxlint RC=0 / build RC=0）
---

# 任务 1.9 评审 · 本包 i18n 骨架、注册点与占位卡（包内）

结论：**APPROVED**。三件产物真实、在边界内、与 design §SeatRegistration / §SettingsCard（占位子集）一致，机械门全绿；无 Critical / Important 发现。

## 发现明细

1. `Suggestion` — `tests/client/i18n/locales.spec.ts:17-20` 的 yml 回读用「文件中第一条 `- id:` 行」。当前 `cordis.patch.yml` 恰有 1 条（`rg -c '^\s*- id:'` = 1），判据成立；但 roster 若增至多条，正则无锚点、会静默取到首条。建议改为定位 `- insert:` 段，或补一条 `expect(matches).toHaveLength(1)`。非阻塞（现有 spec 下行为正确）。
2. `Suggestion` — `tests/client/components/settings/register.spec.tsx:85` 的 order 断言与被测实现同源取值（都读 `PLUGINS_SETTINGS_CARD_ORDER[PLUGIN_SHORT]`）；若该表丢键，两侧同为 `undefined` 会让断言假绿。当前由 `PLUGIN_SHORT` 的 literal 类型 + tsc 索引检查兜住（`register.ts:27,57`），实际不会发生；补一句 `expect(typeof card!.meta.order).toBe('number')` 即可闭死。
3. `FYI` — shared 两处「9 张卡注册于此」注释已过期（`packages/dsh-plugin-shared/src/client/contracts/slot-names.ts:14`、`.../behaviors/plugins-settings-seat.ts:26`；常量表实为 10 条，含 `open-design-mcp: 100`）。本票边界不含 shared，未改是对的；登记给 shared 侧（1.6 产物）后续修正。
4. `FYI` — 占位卡状态位取「未配置」，尚未含需求 5.2 的「提示展开配置区完成粘贴」。属 3.3 填词 + 3.4 折叠态承接，占位文件头已写明；需求 5.1 在 1.9 / 3.3 / 3.4 三票间分摊（tasks.md:81、159、172），无孤儿。

## 逐条核实

### 1. `NS` 逐字等于 patch 条目 id，且用回读而非硬编码比对

- `src/client/i18n/index.ts:20` `NS = 'heavenzhen999-dsh-open-design-mcp'`；`cordis.patch.yml:10` `- id: heavenzhen999-dsh-open-design-mcp`，两字符串逐字相同（无引号、无空格差）。
- 比对的**来源是文件回读**：`tests/client/i18n/locales.spec.ts:17-20` 用 `readFileSync(new URL('../../../cordis.patch.yml', import.meta.url))` + `/^[ \t]*- id:[ \t]*(\S+)/m` 抓 id，`:26` 断言 `NS === entryId`，不是第二份字面量。RED 阶段该 spec 先红（`task-back/logs/impl-1.9-red-test.log:17-18`：Cannot find module `src/client/i18n/index.ts`），先红后绿成立。
- 仓检同判据独立复核：`scripts/check-repo.mjs` 内 `R-1-CL-I18N-1` 的失败文案为「NS「…」与 patch 条目 id「…」不一致」，即脚本自身也从 patch 取 id；`pnpm check:repo` RC=0 且该规则零命中。

### 2. order 取自 `PLUGINS_SETTINGS_CARD_ORDER`，包内无 order 字面量

- `src/client/components/settings/register.ts:27` `PLUGIN_SHORT = 'open-design-mcp'`；`:57` `order: PLUGINS_SETTINGS_CARD_ORDER[PLUGIN_SHORT]`——取键为 plugin-short、取值为 shared 常量表索引，无第二个数值来源。
- shared 侧确有该键：`packages/dsh-plugin-shared/src/client/behaviors/plugins-settings-seat.ts:73` `'open-design-mcp': 100`（1.6 已交付）。
- `rg -n '\b100\b' packages/dsh-open-design-mcp/src` → 零命中；扩到整包（`--glob '!lib/**'`）亦零命中，即测试文件也没抄一份数值。
- 注册项字段与 shared 契约逐项对齐（`registerPluginsSettingsCard` opts：`id`/`order`/`localeNs`/`scope`/`card`/`tab`，见 plugins-settings-seat.ts:218-232）：`id`=短名、`order`=常量值、`localeNs`=`NS`。`typecheck` RC=0 证明形参面吻合。

### 3. 占位卡只是占位；`CommitChannel` 未引 node 半区

- `open-design-mcp-settings-card.tsx` 全文 54 行，组件体仅 `<section>` → `<h3>{title}</h3>` + `<p role="status">{statusIdle}</p>`（:47-52）。**没有**折叠/展开容器、粘贴框、保存/测试按钮、结果区、解析预览七项键值表——3.4–3.7 的面一个都没提前做。
- import 面只有 `../i18n/index.ts` 与同名 `.module.css`（:19-20）；无 `behaviors/config.ts`、无任何 `node:` / server 半区模块。`CommitChannel`（:28）是本地两字段类型 `{ enabled?, rawConfig? }`，模块头（:23-27）写明 client 不得引那份 schemastery schema，属正确的最小自述而非隐藏耦合。
- design 对应面：§SettingsCard 的「经 shared 卡壳挂到设置列表」属完整卡（design.md:595），本票未做，由 3.4 承接（tasks.md:161-172），不构成 10/10.5 的边界违约。

### 4. `tests/stubs/ui-primitives.ts` 只镜像实际用到的符号，且替身必要

- 替身槽位**先于本票声明**：`vitest.config.ts:7` `stubs: ['ui-primitives', 'dsh-host-webserver']`（文件头 :4 注明「替身文件随首次写对应用例的票据落进 tests/stubs/」），路径由 `scripts/lib/vitest.base.ts:53-56` 按 `tests/stubs/<name>.ts` 派生。
- 只镜像 2 个符号：`IconChevronDownOutlineRegular`、`Menu`（:26、:31）。与 shared 的真实 import 面精确相等——`components/select.tsx:9` import 二者，`settings/settings-card-shell.tsx:20` 只 import 前者；shared 的 `client/index.ts:3` 明确 `Switch` 不归 shared。没有把替身扩成假实现（`Menu` 返回 `null`、图标返回空 `svg`，均无行为模拟）。
- 替身是否掩盖真实依赖缺失：**没有**。① 生产侧该包列在 `scripts/lib/tsdown.base.ts:38` 的 `CLIENT_EXTERNALS`（宿主 module table 运行期提供），本包 `package.json:44` 亦声明 peer `@deepseek-ai/dsh-client-ui-primitives ^0.1.7-rc.1`；② 替身确实必要：实测 `node --input-type=module -e "import('@deepseek-ai/dsh-client-ui-primitives')"` → `ERR Unknown file extension ".css"`，Node 无法直接加载官方产物，与替身文件头注释一致。

### 5. 门禁实测（本评审自己跑，不采信自述）

| 命令 | 结果 |
|---|---|
| `pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` | **RC=0**，`Test Files 5 passed (5)` / `Tests 39 passed (39)`（含新增 `register.spec.tsx` 3 例、`locales.spec.ts` 3 例） |
| `pnpm -C packages/dsh-open-design-mcp typecheck` | **RC=0**（`tsc --noEmit` 无输出） |
| `pnpm check:repo` | **RC=0**（`扫描 18 段 / 10 包`），`R-1-CL-I18N-1` 零命中 |
| `oxlint --config .oxlintrc.json packages/dsh-open-design-mcp` | **RC=0**（0 warnings / 0 errors，17 files） |
| `pnpm -C packages/dsh-open-design-mcp build` | **RC=0**（`lib/index.js` 2.52 kB、`lib/client.js` 0.73 kB），`lib/types/client/{settings,i18n}/` 均有 d.ts 产出 |

机械检查另三项：`TBD/TODO/FIXME/HACK/XXX` 在 8 个新增文件零命中；无密钥/凭据模式；RED 证据存在且与验收相关（2 failed / 33 passed，失败原因为源文件缺失）。

### 6. `.module.css` 的打包面

- 不需要「复制」：CSS Modules 由 `scripts/lib/tsdown.base.ts:47-103` 的虚 id 插件在构建期用 lightningcss 编成类名映射 + `style[data-plugin-css]` 注入，`:198` 的 client bundle 配置已挂该插件；因此 `files: ["lib"]`（package.json）里没有 `.css` 不是缺口，运行期也不会丢样式。
- 本票不涉及 3.4 / 也不欠账：`lib/client.js` 目前 0.73 kB，因为 `src/client/index.ts` 挂载段仍为空（归 3.4），新增卡与注册点尚未被入口可达——这是任务设计使然，不是打包缺陷；`lib/types/**` 已含 `open-design-mcp-settings-card.d.ts` 与 `register.d.ts`，类型面已落库。
- 样式内容侧：容器 `line-height: 1.6`、文本位显式 `margin: 0`（.module.css 的 `.card` / `.title` / `.status`），符合本仓无全局 reset 的既有结论；token 取 `--dsw-alias-label-primary` / `-secondary`，与 `dsh-open-in-editor`、`dsh-think-zh-expand` 同款既有用法。

### 7. 越界核查

- `git status --porcelain -uall` 仅 8 条 `??`（6 源/测 + 1 css + 1 回执），**零** ` M` / `A` / `D`：`tasks.md`、`design/**`、`packages/dsh-plugin-shared/**`、其它包、根文档全部未动。
- `src/client/index.ts` 未出现在改动清单中，其 :10-11 仍写「设置卡在后续票据落地，届时 apply 内补 registerPluginLocale 与设置卡注册」——挂载段确实归 3.4，本票未越界。
- `tests/stubs/ui-primitives.ts` 为包内新增，与 vitest 配置的替身约定同域，不算跨边界协作。

### 判断检查（真实性 / 验收覆盖 / 测试质量）

- 真实性：三件都是生产代码（注册点走 shared 真座席，未 mock shared）；占位是**任务明写**的占位，非空壳。
- 验收覆盖（tasks.md:74-78 四条）：① `NS` 常量与 patch 逐字一致 → 已落 + 单测回读；② `register.ts` 按短名取 order、无字面量 → 已落 + `rg` 零命中；③ 占位卡标题与状态位就位，桩 `commit` 可驱动注册点渲染 → `register.spec.tsx:100-112` 断言 `screen.getByText(zh[KEY.title])`、`getByRole('status').textContent`、`commit` 未被调用；④ 注册点可被单测直接调用 → 导出 `registerSettingsCard`，用例直调。
- 测试质量（会否因实现被移除而红）：删掉 `order:` 会被 :85 抓；改 `id`/`locale` 会被 :84/:86 抓；卡不渲染标题会被 :109 抓；`NS` 与 yml 漂移会被 `locales.spec.ts:26` 与仓检双抓。非只搭架子。
- 无静默吞错的失败路径：`registerSettingsCard` 在缺 `slots` 时 fail-open 返回 `undefined`（`register.ts:55` 起），与 shared 座位同口径，已在模块头声明；本票无可抛错的业务分支。
