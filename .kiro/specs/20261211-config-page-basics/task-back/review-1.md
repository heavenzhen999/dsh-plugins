---
STATUS: DONE
TASK: 1. 执行期前置与基线
VERDICT: APPROVED
EVIDENCE: task-back/slot-contract.md、task-back/pre-batch-status.txt、packages/dsh-plugin-shared/src/client/{behaviors/plugins-config-slot.ts,settings/plugin-config-page.tsx}、~/.dsh-plugins-workspace/profiles/web/package.json
---

## 变更摘要

本票交付两文件（工作区未提交）：`task-back/pre-batch-status.txt`（2 行）、`task-back/slot-contract.md`（5 条结论）。逐条核实结论与源码相符，基线形态与安装落点均成立，无越界改动。无 Important/Critical 项，裁决 APPROVED；三条非阻塞意见见下。未跑全量门禁（票面明文豁免），故无测试证据需求。

## 证据明细

### 1. 槽契约五条 vs 源码（逐条实测，行号取 HEAD 30046349）

| 结论 | 源码事实 | 判定 |
|---|---|---|
| ① 四字段 | `plugins-config-slot.ts:62-69` 恰为 `packageName`/`namespace`/`fields`/`card` 四项；首部注释 4-7、64-66 明示「槽 key = 包名、namespace = profile 条目 id，二者不同名」 | 相符 |
| ② 注入 props | `plugin-config-page.tsx:87-90` `BundleConfigPageProps = { view?: 'summary'\|'page'; t?: ConfigPageTranslate }`；`:80-84` `ConfigCardProps = { state, actions, t }`；`makePageComponent`（slot.ts:139-141）把宿主注入面原样透传、卡不接触宿主键 | 相符 |
| ③ 保存通道 | slot.ts:93 `ctx.configForms?.get(namespace)` → :95 `projectConfigScope` → :96 `new SettingsFormModel` → :98-99 `configPageModelOf`（其内 :149 `model.bind` 仅此一次，注释 96-97 说明理由）；px:50-69 `state.value`(:53)/`field()`(:68)，px:72-77 `edit/reset/save`（另有不写盘的 `test?`）；slot.ts:107 `locale: options.namespace` 作字典 NS | 相符 |
| ④ 重复注册 | slot.ts:77 WeakMap<ctx, Map<packageName, disposer>>；:90-91 命中即 `return existing`（不抛错，抛错属宿主 keyed 槽层，见文件头注释 11）；:114-118 disposer 依次清去重键(:115)→`model.dispose()`(:116)→`disposeInjection()`(:117) | 相符，含「返回既有外层 disposer」这一关键语义 |
| ⑤ inject 必含 slots | slot.ts:47-59 `ConfigSlotContext` 中 `slots` 必需、`configForms?` 可选（另有未提及的 `locale?: unknown`，:58，本文件内未被消费，不影响结论）；8 个客户端入口 `inject` 实测均含 `'slots'`（cost-panel:64、figma-mcp:44、git-worktree:182、open-design-mcp:40、open-in-editor:80、prompt-hub:86、session-notification:79、ui-plus:46） | 相符 |

结论口径核对：`HANDOFF.md:98` 与票面列表要求「五条结论各一行」，交付物为五条；`tasks.md:10` 写「四条」属 spec 侧笔误，不影响交付物（四项内容被拆成五条，无信息损失）。

### 2. 基线形态

- 首行 `30046349317a7226c0c2c768c3c28e74fb3a5236`：长度 40、全十六进制、与 `git rev-parse HEAD` 逐字相等；文件以单个 `\n` 结尾。
- 次行 `?? .kiro/specs/20261211-config-page-basics/task-back/slot-contract.md` 为 porcelain 原样格式；文件不含自身条目（自我写入时的固有现象）。
- 形态满足票面「首行 40 位 SHA + 其后 status 原样」。

### 3. 安装落点（`~/.dsh-plugins-workspace/profiles/web`）

- `package.json`（mtime 12-12 14:53）`dependencies` 含 8 条 `@heavenzhen999/*` 且全部为 `link:` 指向本 worktree 的 `packages/*`；`dsh.profile.bundles` 同 8 条 + 宿主自有 4 条（base/web-app/dshmarket/ocg-session-head），`patchReload: live`。
- `node_modules/`（40 项）与 `.plugin-manager/` 均 14:53 更新，`scripts/install-local.mjs` 明确「profile 目录 = $DSH_HOME/profiles/<name>」，DSH_HOME 钉死 `~/.dsh-plugins-workspace`，落点与命令一致。
- 反证：`~/.dsh/profiles/web/package.json` mtime 仍为 12-11 10:52，未被写——「3080 本批不装」成立。
- build 佐证：8 个包 `lib/` 各 4 个产物、mtime 12-12 14:53（今日重建），与 `pnpm -r build` RC=0 自洽；`node_modules/.pnpm` mtime 为 12-11，install 属满足既有状态的快速通过，与 RC=0 不矛盾（未复跑，避免写库改写 node_modules）。

### 4. 建议项（非阻塞）

1. **3081 实例重启未留证据**：票面第 7 行「装完重启该实例」。实测 `lsof -nP -iTCP -sTCP:LISTEN` 正常可用，30xx 端口无监听、无任何 dsh 进程；控制器报告也未提及重启。若票 10 特性级校验需要该实例在线，请在验收前启动并记录时间与 URL；若实例本未运行，需在回执中明写该步改由人工/收尾时执行。
2. **基线的时点语义**：porcelain 已含本票产物 `slot-contract.md`，故它只能读作「代码批（票 2–10）前」而非「开工前干净态」；后续若用它回答「批前仓库是否干净」会得到含本票产物的答案。建议后续同类票在开工命令序列最前取基线，并在交付说明里点明时点。
3. ⑤ 的接口枚举漏了可选成员 `locale?: unknown`（slot.ts:58），补上更完整；不影响「inject 必含 slots」。
