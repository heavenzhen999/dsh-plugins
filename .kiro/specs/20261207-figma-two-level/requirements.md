# 需求文档

## 引言

`dsh-figma-mcp` 的配置页当前注册在宿主整包配置槽 `plugins.bundle.config`（`packages/dsh-figma-mcp/src/client/components/settings/register.ts:85-90`），唯一字段 `enabled` 是第二个启用闸；它把「测试连接、状态、使用前置」挤在包详情页的一张卡里，与 2026-12-01 定稿、2026-11-28 出结构决议的两级页稿不一致。本 spec 把配置页迁到宿主行配置槽 `plugins.row.config`，让包详情页（一级）只保留宿主绘制的包信息与组件列表、组件详情页（二级）只承载验证段、状态段与说明块；同批删除 `config.enabled` 字段、把桥改成懒挂载，使「行开关」成为唯一的加载与启用边界，并让契约体从 7 字段收敛为 6 字段。

## 边界上下文

- **范围内**：`dsh-plugin-shared` 新增 `plugins.row.config` 注册器与槽名常量；`dsh-figma-mcp` 的注册点从 bundle 槽迁到 row 槽；组件页拆成「验证段 → 状态段 → 说明块」；删除 `config.enabled` 字段及其 schema、默认值、patch `insert.config`、协议字段与卡分支；桥改为首次必要工具调用或「测试连接」时懒挂载，测试复用常驻客户端；状态段四档映射与文案按已定稿的四档表收敛；共享包与 figma 包的源码/测试同步改写。
- **范围外**：`docs/standards/**` 的条款修订（`R-2-CL-CFG-19` 的三段口径与 `R-2-CL-CFG-11` 的启用字段口径与本 spec 的裁定冲突，按 DECISION §5/§7 覆盖执行；标准面另立规则面 spec，不并入本条）；`docs/limits/**` 的版本 lockstep 与文档回填（归 S8/发布批次）；插件的视觉取值与像素比对；宿主 `ui-plugin-manager` 的实现（只消费既有 `plugins.row.config` 契约）；E-07 的假绿判活口径与 E-04 的真机黄档读数。
- **相邻期望**：`20261205-config-migration-tail` 已完成整包槽迁移与文案/版本口径，本 spec 不改它的文件；`20261203-config-migration-mid` 落下的 figma 整包卡结构由本 spec 替换；`docs/todo/20261206-补漏清单.md` 的 A-01 与 §8 Q1 是本 spec 的裁决源，落地后该条目的「现状」读数会过期，但不在本 spec 内改清单（归 S15）。

## 现状（2026-12-07 实测）

| 读数 | 命令 | 实读结果 |
| --- | --- | --- |
| 行槽使用数 | `grep -rn 'plugins.row.config' packages --include='*.ts' --include='*.tsx' \| grep -v node_modules \| wc -l` | `0`——仓内从未用过 `plugins.row.config` |
| 整包槽注册器 | `grep -rn 'registerBundleConfigPage' packages/dsh-plugin-shared/src \| wc -l` | `2` 行：定义在 `packages/dsh-plugin-shared/src/client/behaviors/plugins-config-slot.ts:87`，桶导出在 `packages/dsh-plugin-shared/src/client/index.ts:68`；注册器仍只有 1 个，行槽注册器不存在 |
| 协议体字段 | `grep -n 'enabled' packages/dsh-figma-mcp/src/shared/protocol.ts \| head -3` | `:30` 是 `unmounted` 的注释；`:45` 是 `BridgeStatusSnapshot.enabled: boolean`；快照为 7 字段 |
| 配置启用读数 | `grep -rn 'config.enabled\|values.enabled' packages/dsh-figma-mcp/src \| wc -l` | `2`：`packages/dsh-figma-mcp/src/behaviors/mount.ts:51`（`fingerprintOf`）与 `:144`（`apply` 的 `enabled` 门） |

宿主契约旁证（只读，未改宿主）：`plugins.row.config` 已声明在 `packages/client/ui-plugin-manager/src/client/slot-contract.ts:167`，row 页注入 `{ view: 'page', form }`（`PluginManagerPage.tsx:711`）；key 由 `config-ledger.ts:36` 的 `rowConfigKey` 形如 `<包名>#<行 id>`。当前 `cordis.patch.yml` 的插入行仍带 `config: { enabled: false }`；`packages/dsh-figma-mcp/src/client/components/settings/figma-mcp-fields.ts` 仍以 `enabled` 为唯一字段。

## 需求

### 需求 1：两级导航与包详情页的边界

**目标：** 作为装插件的用户，我希望从插件列表先看包、再进组件，以便包页只回答「这个包有什么」，不把配置混进来。

依据：DECISION-two-level §2、§3；2026-12-06 前置裁定 1–2。

#### 验收标准

1. 当用户从插件列表点该插件的名称时，系统应当打开包详情页（一级），页内呈现该包的标题、包开关、卸载与「包含的组件」列表。
2. 当包详情页渲染时，页内承载配置页的节点（`[data-plugin-config]`）数应当为 0；该包不得在 `plugins.bundle.config` 注册配置页。
3. 当用户点「包含的组件」中的组件行时，系统应当打开该行的组件详情页（二级），面包屑应当给出返回包标题的入口。
4. 当组件详情页打开时，宿主应当绘制页头（面包屑、图标、行开关、标题、行 id、模块名、描述），本包内容不得重复绘制这些元素。
5. 在插件行关闭期间，该包的 client 半区不加载、组件详情页不可达；不得以页内禁用态或提示替代宿主的生命周期行为。
6. 包开关与行开关的读写、锁定说明与文案由宿主承担；本包不得在页内另造第三个启用开关。

### 需求 2：组件详情页的段结构与无字段边界

**目标：** 作为使用 figma-mcp 的人，我希望组件页只给我「测一下、看状态、按前置准备」三件事，以便不用在一个空字段上再保存一次。

依据：DECISION-two-level §5、§6；2026-12-06 前置裁定 4–6。

#### 验收标准

1. 当组件详情页展开时，本包内容应当按「验证段 → 状态段 → 说明块」的文档顺序呈现；不得出现参数段、段标题或第四段。
2. 组件详情页应当不渲染任何配置字段行（`[data-settings-field-row]` 为 0），也不渲染「保存」「恢复默认」或草稿类控件。
3. 验证段应当只有「测试连接」一个主行动；未点过测试时只显示提示句，不显示结果条目。
4. 当测试进行中，按钮应当禁用并显示「测试中…」，上一次结果应当清空；同一轮不得并发发起第二次测试。
5. 当测试完成，结果区应当恰有一条结果（成功或失败）；成功显示可达文件数与耗时，失败显示错误码、原因与下一步。
6. 说明块应当包含「使用前置」标题与三行前置（桌面版、在目标文件导入插件、下载链接），并另起一行给端口 3055 冲突的排错提示；说明块不计段数。
7. 在组件详情页持续显示期间，页面文案应当全部取自该包字典的 `zh` / `en`，不出现硬编码文案。

### 需求 3：配置落行槽与共享行槽注册器

**目标：** 作为维护本仓的人，我希望单行配置只经 `plugins.row.config` 落位，以便包级槽与行级槽不再各存一份说法。

依据：DECISION-two-level §4；2026-12-06 前置裁定 3；A-01「shared 新增注册器」；`R-2-CL-CFG-1` / `-3` / `-4`。

#### 验收标准

1. 共享包应当提供行槽注册器：一次调用落一条 `plugins.row.config` 注册项，name 为槽名、key 为 `<包名>#<行 id>`、locale 为配置命名空间，且不带 `order`。
2. `dsh-figma-mcp` 的注册点应当只使用行槽注册器；该包在 `plugins.bundle.config` 的注册项应当为 0，组件详情页的 `[data-plugin-config]` 应当为 1。
3. 同一 ctx 上同一 key 重复注册应当返回同一个 disposer；调用该 disposer 后再次注册，应当重新注入且页面可渲染。
4. 注册器应当同时处理 `view: 'summary'` 与 `view: 'page'`：`summary` 只渲染一行摘要，`page` 渲染完整页面；两个分支都不挂宿主配置表单。
5. 注册器应当接受宿主传入的 `form`（存在或缺席）而不把宿主注入对象透传给卡；本包组件页不消费 `form`，也不出现字段行与保存动作。
6. 行 id 应当取 profile 条目 id（`heavenzhen999-dsh-figma-mcp`），包名取 npm 包名（`@heavenzhen999/dsh-figma-mcp`）；两者不同名的映射只出现一次。
7. 缺 `configForms` 服务时注册仍应成功；组件页不依赖配置表单服务。

### 需求 4：`config.enabled` 退场与协议收敛

**目标：** 作为维护本仓的人，我希望行开关是唯一的加载边界，以便不再出现「行关着、配置里却写着启用」的两套开关。

依据：DECISION-two-level §3；2026-12-06 前置裁定 7–10；§8 Q1；2026-12-08 作者裁定（配置面保留为空面）。

#### 验收标准

1. `packages/dsh-figma-mcp/src/shared/config.ts` 的配置值面应当是**空面**：`ConfigValues` 无字段、`CONFIG_DEFAULTS` 为空对象；`packages/dsh-figma-mcp/src/behaviors/config.ts` 应当保留一张空 schema（`z.object({})`），包根 `src/index.ts` 应当以 `export { Config } from './behaviors/config.ts'` 原样再导出。
2. `packages/dsh-figma-mcp/cordis.patch.yml` 的 `insert.config` 应当删除，插入行只保留 `id` 与 `name`。
3. `BridgeStatusSnapshot` 应当恰为 6 字段（`state`、`pluginVersion`、`fileCount`、`boundFile`、`entryPath`、`lastError`），`enabled` 退场。
4. `GET /figma-mcp/status` 的响应体应当逐字段来自挂载快照，不再以配置值覆盖任何字段。
5. 包源码内 `config.enabled` / `values.enabled` 应当 0 命中；`mount.ts` 不应再有按 `enabled` 的挂载门与指纹。
6. 协议少一个字段属对上游的形态变更；旧字段在源码与测试的字段断言中应当 0 残留（沿革说明除外）。
7. 空 schema 下，未传 config 的加载路径不应报 schema 错、不应因缺字段崩溃。

### 需求 5：行开关为唯一边界与桥懒挂载

**目标：** 作为装插件的用户，我希望行开就能用、且不在安装后就常驻一个桥进程，以便开关语义与资源占用都清楚。

依据：DECISION-two-level §3；2026-12-06 前置裁定 8；§8 Q1「桥改懒挂载」；A-01「启用门交给宿主行开关」。

#### 验收标准

1. 当插件行开启时，包加载后应当注册 5 个 `figma_*` 工具与随包技能；注册不再以配置字段为门。
2. 在包加载后、首次需要桥的工具调用或「测试连接」之前，桥进程不应启动；`GET /figma-mcp/status` 应当回 `unmounted`。
3. 当模型首次调用 `figma_files` / `figma_read` / `figma_edit` / `figma_delete` 之一时，桥应当挂载并完成该调用；同一生命周期内只启动一个常驻客户端。`figma_status` 只读状态，不触发挂载。
4. 当用户点「测试连接」时，桥应当挂载；探测应当复用该常驻客户端，不另起第二个桥客户端。
5. 在插件行关闭期间，整包不加载，工具不注册、桥不起；不得以页内状态模拟行关闭。
6. 如果挂载失败（入口缺失、子进程失败），插件应当保持加载，失败原因落状态面（`dependency-missing` / `unmounted` / `lastError`），不抛到宿主。
7. 当插件卸载时，常驻客户端应当释放，不留下子进程。

### 需求 6：状态段四档与读数

**目标：** 作为用 figma-mcp 的人，我希望状态段只给我一档结论和下一步，以便一眼看出卡在桥、插件还是依赖上。

依据：DECISION-two-level §6；2026-12-06 前置裁定 4、9；`R-2-CL-CFG-20` / `-21` / `-22`。

#### 验收标准

1. 状态段应当由状态点、徽章与说明句组成，同一时刻只显示一档。
2. 四档映射应当为：`ready` → 绿；`plugin-disconnected` → 黄；`dependency-missing` → 红；`unmounted` / 读数缺失 / 闭集外读数 → 灰；不得出现第五档或无档可归的分支。
3. 每档的徽章与说明句应当各取一条字典键；徽章不得含「：」「，」「（」；说明句应当含一个用户可执行的动作与对象。
4. 徽章文案应当为：绿「已连接」、黄「桥已启动」、红「依赖未安装」、灰「状态未知」。
5. 当组件详情页打开时，系统应当拉取一次读数；读取失败应当落灰档，不空白、不抛错。
6. 状态段只由「测试在飞」与最新一次读数决定；测试结果不得回填状态段；测试完成后应当重拉一次读数。
7. 灰档的未挂载分支说明句应当写「首次调用工具或点测试后启动」的动作；读数缺失分支应当写重开本页的下一步。
8. 真实 Figma 环境缺失时，黄档读数不应当由本 spec 伪造；四档应当可在测试替身下逐档断言；真机黄档读数归 E-04 / E-07。
