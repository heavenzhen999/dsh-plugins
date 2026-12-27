---
VERDICT: APPROVED
TASK: 3.4
RC: 0
EVIDENCE: task-back/review-3.4.md ｜ 第 2 轮复评：test 181 passed / typecheck / build / oxfmt 全 RC=0（本人复跑）｜两次变异各 2 failed，复原后 17 passed
---

# 任务 3.4 评审（第 2 轮复评，已完成）

依据：`kiro-review` 协议 + `kiro-heaven-custom` 覆盖层。评审范围 = 第 1 轮驳回项闭合情况 + 整改是否引出新问题；实现者自述一律不作为证据。

## 第 2 轮复评判定（四项）

### ① 原 Important 已闭合：两支 `unparsed` 文案各有专属断言，变异只红这两条

- 新用例位置：`tests/client/components/settings/settings-card.spec.tsx:145-153`（`missing-servers`）与 `:155-166`（`invalid-field`）。
- **不是都落到兜底键**：前者 `settled(zh[KEY.statusUnparsedMissingServers])`，后者 `settled(fill(zh[KEY.statusUnparsedInvalidField], { field: 'command' }))`——两条各取自己的专属字典键，且后者钉住 `{field}` 插值；两条另各断一次徽标 `zh[KEY.statusUnparsed]`。与既有的 `missing-entry`（`:123`）、`invalid-json`（`:135`）合起来，`unparsedNote` 四支在 UI 层逐一有行为断言。
- **我自跑两次变异（不采信回执）**：
  - 变异 A（复现实现者做法）：把两支映射各换成 `statusUnparsedInvalidJson` → `settings-card.spec.tsx` **RC=1，恰 2 failed**（与回执「2 failed | 15 passed」一致）。
  - 变异 B（互补：把两支映射互换并各带自己的文案）→ **RC=1，恰 2 failed**，失败信息成对分离：`expected '字段 servers 不合法 · 展开配置区去改' to be '缺 servers 对象 · 展开配置区去改'`、`expected '缺 servers 对象 · 展开配置区去改' to be '字段 command 不合法 · 展开配置区去改'`。证明两条用例各自钉住**专属分支**（含插值支），不是同键冗余断言。
  - 两次变异后均 `cmp` 复原一致（`RESTORED_IDENTICAL`），工作区无残留。

### ② 回执陈述已与事实一致

- 验收表该行已就地改写为「`settings-card.spec.tsx` 四条用例各断 `statusUnparsed` 徽标 + 各自摘要……四支都在 UI 层有行为断言，**无跨文件代偿**」，删去了原「另两支在 `card-model.spec.ts` 走同一映射函数」的失实说法；实测四条用例确实都在 `settings-card.spec.tsx`，且 `grep 'badgeOf\|summaryOf\|actionsOf' tests/` 仍为零命中（不需要、也不再被宣称需要容器侧代偿）。
- 用例数 181 与实测一致（`Test Files 15 passed / Tests 181 passed`）；回执引用的 `logs/impl-3.4-round2-*.log` 三件均在 `task-back/logs/`（该目录 round2 前缀共 20 件），无悬空引用。

### ③ 顺手项未改出新问题

- 两条改名后语义与正文一致：`:193`「connecting 且状态缺命令时，摘要回落字典的「未配置」兜底词」（正文渲染的正是无 `command` 的 `connecting`，断言 `zh[KEY.statusIdle]`）；`:258`「连接中态只给展开开关：点展开即展开，不发测试请求」（正文保留 `aria-expanded=false` 断言与「无测试请求」断言，均未削弱）。
- `card-model.spec.ts` 删掉 `deferred` 与 `gate`/`void gate` 后，`:135-159` 的 `busy='testing'→idle` 断言链完整（`pending` 前后各断一次），未丢用例：全包 179→181 恰为 +2（仅新增两条 `unparsed`），无净删除。
- 连点用例 `:172-198` 改为 `postCalls` 双点断言（`:191` 在途时 = 1、`:196` 结束后仍 = 1），比原先「靠挂起兜达标」硬；本地计数不与他人共享，未使其他用例变弱。
- 残留（不阻塞）：`:137,158` 仍留一个只为 `expect(...busy).toBe('idle')` 而建的 `store`，该断言恒真（无槽位参与），与同文件其余用例无耦合；可在 3.5 顺手删。

### ④ 设计稿差异只登记未改稿

- `git status --porcelain -uall design/` 零输出，`design/open-design-mcp/*.html` 未被改动。
- 差异已落盘登记于 `task-back/impl-3.4.md` 末段（`card-states.html:64` 停用态「启用」→ 归 3.5 配置写回；`:111` 连接中「取消」→ 需 3.7 探测中止能力；依据 = tasks 3.4 折叠态按钮清单 + 「折叠态不写配置」），并写明承接方「交 4.2 逐项核对」。判为已登记。
- 附条件（FYI）：`task-back/impl-3.4.md` 虽随任务提交进版本库，但 4.2 若只核不转，两处设计真源差异会长期悬空；收口时须转成 3.5 的任务备注或 `docs/todo/` 条目之一，否则本条只算「有记录、无处置」。

## 门禁（本人复跑，非转述）

`pnpm -C packages/dsh-open-design-mcp test --maxWorkers=1` RC=0（15 files / 181 passed）；`typecheck` RC=0；`build` RC=0（client 半区 Build complete，纯度门未触）；`node_modules/.bin/oxfmt --check packages` RC=0（596 files）。`src/shared/**`、`package.json`、`settings/register.ts`、`design/**` 在 `git status` 中均零改动——边界仍成立。

## 第 1 轮发现处置

| # | 第 1 轮级别 | 内容 | 处置 |
| --- | --- | --- | --- |
| 1 | Important | `unparsed` 的 `missing-servers` / `invalid-field` 两支无行为断言，回执该行失实 | **已闭合**（四支用例 + 回执订正 + 变异复现见①） |
| 2 | Suggestion | `:170` / `:235` 用例名与正文不符 | **已闭合**（改名后与正文一致，见③） |
| 3 | Suggestion | `card-model.spec.ts` 死代码；连点用例无计数断言 | **基本闭合**（死代码删除、计数已加；`store` 恒真断言残留，见③） |
| 4 | Suggestion | 设计稿按钮差异未按需求 6.3 收口 | **已登记未改稿**（见④，含 4.2 转派附条件） |
| 5 | FYI | 端点缺口（`StatusView` 无 `endpoint`，需求 4.4 归 3.7）、插件图标属宿主 chrome | 维持原判定，承接方 3.7 / 宿主 |

## 逐条核实（关键项，均本人实测）

1. `inject` 恰为 `['locale','slots','configForms']`（`src/client/index.ts:38`），引用 1.9 注册点 `registerSettingsCard`，未自建挂载；`client-index.spec.ts` 在真实 cordis Context 上断精确相等 + 缺 `locale` 抛 `cannot get property "locale" without inject`。复评未改动该面。
2. 1.9 占位卡（`<section><h3/><p role="status">`）已被真实卡替换，`register.spec.tsx` 旧的两条断言（状态位恒等、`commit` 未被触发）已删除并改为「回拉后徽标/摘要就位 + 首调 = status 路由」，非假装绿。
3. 六形态逐态有断言：`idle` 未配置（`:104`）/ `idle` 已配置停用（`:113`）/ `unparsed` 四支（`:123,:135,:145,:155`）/ `connecting`（`:181`）/ `connected`（`:168`）/ `failed`（`:198`）。字典为输入：改 `statusIdleHint` 后该文件 RC=1、复原 RC=0（第 1 轮实测）；改 `statusDisabledHint` 仍绿，反证取词自字典而非写死。
4. 折叠点「测试」双断言（`:236-256`：展开 `data-testid` + `POST` 到 `OPEN_DESIGN_MCP_ROUTES.test`），容器侧另有 `card-model.spec.ts:161-170`。
5. 展开/收起只由 `expanded` 与 `busy` 驱动（`card-model.ts:246-254`、组件 `:64-131` 不读 `parsed`）；收起后空壳消失且摘要/徽标不变（`:274-292`）。
6. 折叠态不写配置：`commit` 全仓无调用点（仅通道构造、座位透传、props 声明），`card-model.ts` 不含 `commit`/`mutate`。
7. CSS 陷阱已避开：`.card` 显式 `line-height:1.6`、`.title`（h3）`margin:0`+显式行高、`.summary`（p）`margin:4px 0 0`+行高——无全局 reset 下段高不会跑偏。
8. CONCERNS ② 端点缺口 = 既存契约问题（承接 3.7 结果区 + 设计刷新）；③ 图标属宿主 chrome（shared 座位 `plugins-settings-tab.tsx:63` 不注入图标，兄弟包同形）。
9. 边界：改动仅 `src/client/**`、`tests/client/**`、`i18n` 头注释；展开态为空壳，`update()` 留给 3.5–3.7。
10. 门禁四项 RC=0（见上），与回执一致。
