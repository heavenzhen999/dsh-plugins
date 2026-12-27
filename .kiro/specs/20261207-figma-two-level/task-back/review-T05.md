---
VERDICT: APPROVED
TASK: T05
---

## SC-20 逐条判定（≤12 行）

1. **段序**验收：`[data-config-section]` 实测 `toEqual(['verify','status'])`（文档序），无 `parameters`、无段标题、无第四段——过。
2. **无字段**：`[data-settings-field-row]` = 0，页内 0 个「保存」「恢复默认」节点、0 个草稿控件——过。`[data-plugin-config]` = 1 属宿主绘制面（本页与 shared 包装均不产出该属性），本票不可自证，归 6 号票替身断言。
3. **验证段**：`button` 数 = 1；`disabled={testing}`；未点只提示句（`[data-test-result]` 为 null）；进行中按钮文案「测试中…」+ 旧结果清空；完成后结果节点恰 1 条；成功行含文件数 4 与耗时 9；失败行含 `E_BRIDGE` + `boom` + 「使用前置…测试连接」下一步——过。
4. **状态段**：`StateDot` + `Tag` + 说明句三段齐全；实测六支 `ready`→green「已连接」、`plugin-disconnected`→yellow「桥已启动」、`dependency-missing`→red「依赖未安装」、`unmounted`/`null`/闭集外→gray「状态未知」（`data-status-row`、`data-status-dot`、徽章、说明句逐字等于字典值）；徽章不含「：」「，」「（」（含半角）——过。
5. **灰档三支可辨**：`unmounted` 说明句写「首次调用工具或点『测试连接』后启动」、`null` 写「重开本页会重新拉取」、闭集外写「无法识别的读数…重开本页」——过。
6. **读数与不回填**：挂载拉 1 次；点测试后 `statusCalls` 1→2；重拉落 `dependency-missing` 后徽章变「依赖未安装」，探测结果未进状态段——过。
7. **说明块**：`[data-guide]` 含「使用前置」+ 桌面版/Import plugin from manifest/下载链接三行 + 3055 提示另起一行，块内 `[data-config-section]` = 0——过。
8. **文案字典化**：26 键、zh/en 双侧 `satisfies Record<FigmaMcpKey,string>` 等键锁（typecheck `src/` 0 错即证），组件内 0 条硬编码中文/英文文案；唯一非字典串为 `resultTextOf` 的 `'unknown'` 错误码兜底（`card-api` 各路径均给非空 `error`，不可达）——过（Suggestion 见证据 6）。
9. **页头不重复绘制**：组件不渲染面包屑/图标/行开关/标题/行 id/模块名/描述——过（标题/描述字典键仍在，是宿主页头取词所需，非冗余）。

## 改名裁决

**结论：保留改名（`figma-mcp-settings-card.tsx`/`.module.css` → `figma-mcp-component-page.*`），不退回原名。**

- 条款链成立且是**强制**的：`tasks.md:62` 与 `design.md:278` 都把座位写成 `<FigmaMcpComponentPage …>`（组件名被点名）；`R-1-CL-VIEW-1`（`docs/standards/1-client-组件形态.md:14-16`）判据为 `PascalCase(kebab-basename) === exportName`，`scripts/oxlint-plugin-dsh/index.mjs:1485-1528` 的 `check()` 是 `exportName === expected` 否则报 `exportName`。即：文件名保留 + 导出 `FigmaMcpComponentPage` → `pnpm lint --deny-warnings` 必红。实现者的「合 R-1-CL-VIEW-1」是**必要条件式的正确**（规则只约束一致性，不是改名动机，但被点名的组件名把一致性变成了强制）。
- `design.md:159`「文件名保留以减少引用漂移」与上述三条**互斥**；实现者取了「组件名 + 门禁绿」一侧，理由（减少漂移）在 6 号票本来就要整篇重写该 spec 的前提下已不成立。这不是「静默替换」：报告第 7 条明写理由，lint/views 双绿可复核。
- **对 6 号票的影响**：`R-1-CL-VIEW-1` 判定面是 `packages/*/src/client/**` 的 `.tsx`（`COMPONENT_TSX`），**tests/** 不在面内**——测试文件名不受条款约束，6 号票可保留 `tests/client/components/settings/figma-mcp-settings-card.spec.tsx` 文件名，只需把 import 改指 `figma-mcp-component-page.tsx`（该文件本就在 6 号票「整篇改写」范围内，不构成越界，也无需退回本票）。
- 遗留为**规格面文档漂移**（非代码缺陷）：`design.md:146/150/159` 的文件名与 `tasks.md:69` 的「本票删 `figma-mcp-fields.ts` 后 … 旧 import 会短时红」一句仍按旧名叙述，需在 spec 侧补一行改名说明（归 spec 所有者，不属本票代码面）。

## 证据明细

1. **真实 diff（工作区，未提交）**：`git status --porcelain` 恰 8 行——`M i18n/index.ts`、`M client/index.ts`、`M settings/card-api.ts`、`RM figma-mcp-settings-card.module.css -> figma-mcp-component-page.module.css`、`RM figma-mcp-settings-card.tsx -> figma-mcp-component-page.tsx`、` D settings/figma-mcp-fields.ts`、`M settings/register.ts`、`?? task-back/impl-T05.md`。改名以 `R`（rename）形态出现（`git diff --cached --stat` 两条 `=>`），**不是删一个加一个**。`tests/**`、`packages/dsh-plugin-shared/**`、`docs/**`、`package.json`（版本 0.6.0）、`src/shared/**`、`src/behaviors/**`、`src/routes/**`、`src/tools/**` **0 改动**——边界内。
2. **rowId 逐字**：`register.ts:74-79` 传 `packageName: PLUGIN_PACKAGE_NAME`（= `PACKAGE_NAME` = `@heavenzhen999/dsh-figma-mcp`，`shared/config.ts:19`，与 `package.json:2` 逐字一致）、`rowId: ENTRY_ID`（= `heavenzhen999-dsh-figma-mcp`，`shared/config.ts:16`，与 `cordis.patch.yml:8` 逐字一致）、`namespace: NS`（`i18n/index.ts:29` `NS = ENTRY_ID`）。槽 key 落 `@heavenzhen999/dsh-figma-mcp#heavenzhen999-dsh-figma-mcp`，合需求 3.1/3.6。
3. **不消费 `form`**：`register.ts:70` 座位签名只接 `RowConfigCardProps`（shared `row-config-slot.ts:32-34` 只有 `t`）；shared `makePageComponent` 只在 `view==='summary'` 与整页两分支渲染，`injected.form` 既不读也不透传——需求 3.5 的 UI 侧成立。`client/index.ts:44` `inject = ['locale','slots']`（`configForms` 已退）。
4. **typecheck 归属（复跑）**：`pnpm -C packages/dsh-figma-mcp typecheck` → **RC=2**，`78 error TS`，`grep -c '^src/'` = **0**；全落在 `tests/**`（tools/index 22、port-card spec 21、fields spec 20、locales 6、routes 4、tool-registry 2、register 1、card-api 1、bundle-entry-id 1）。
5. **tests/client 红的性质（复跑）**：`vitest run tests/client` → RC=1，`4 failed | 1 passed` 文件、`5 failed | 9 passed` 用例；失败形态全是旧断言/旧引用：`figma-mcp-fields.spec.ts`（模块已删）、`figma-mcp-settings-card.spec.tsx`（旧 `./figma-mcp-settings-card` 路径 + 旧 `FIGMA_MCP_FIELDS`/`CONFIG_CARD` props）、`locales.spec.ts`（旧键 `statusSnapshotPending*`/`statusUnmounted*`）、`register.spec.ts`（`registerSettingsCard is not a function` ×3 + 旧 bundle 槽断言）。**无一条指向本票实现缺陷**，与票面「短时红承接 6 号票」一致。
6. **自验复现（独立脚本，已删）**：自写 `tests/client/components/settings/zz-review-t05.spec.tsx`（`react-dom/client`+`act`，独立 `api` 替身与真实 `zh` 字典）4 例全绿，断言面即上文 SC-20 第 1/3/4/6/7 条；跑完 `rm` 并复核 `git status` 无 `tests/**` 变更。
7. **门禁**：`pnpm lint` **RC=0**、`component-file-case` 命中 0；`node scripts/check-repo.mjs views` **RC=0**（`R-1-CL-VIEW-1`/`-4` 绿）；`oxfmt --check` 报告称 RC=0（未复跑，非本票判据核心）。
8. **残留/密钥**：改动文件 `TBD|TODO|FIXME|HACK|XXX` 0 命中；`git diff` 密钥模式 0 命中；`src/client` 内 `FIGMA_MCP_FIELDS`/`registerBundleConfigPage`/`registerSettingsCard`/`enabled` 均 0 命中（`SettingsFieldRow` 1 处、`configForms` 4 处全在负例注释里）。
9. **i18n**：删除键 7 组全 0 残留；新增 `statusNotMounted*`(zh/en)、`guidePort`(zh/en) 在位；26 键双侧等键由 `satisfies` 锁（src typecheck 0 错即证）。
10. **RED 证据**：`impl-T05.md:21` 有实现前失败读数（旧卡体 `figma-mcp-fields.ts:29` 读 `CONFIG_DEFAULTS.enabled` 崩）+ 静态负例，日志 `task-back/logs/impl-T05-red.log`、`-green.log`、`-client/-typecheck/-lint/-fmt.log` 均在盘——VERIFIED。
11. **非阻断 FYI**：① `'unknown'` 字面量（`figma-mcp-component-page.tsx:82`）兜底错误码，建议改字典键或稳定 token；② `package.json` 的 `dsh.client.inject` 仍留 `@deepseek-ai/dsh-client-ui-settings`（`configForms` 已离开 `inject`），是否可随之下移需先确认 `slots` 的提供方（在边界外，本轮不改）；③ 本票改动**未提交**、`impl-T05.md` 未跟踪，提交与 `tasks.md` 勾选由控制面收口。
