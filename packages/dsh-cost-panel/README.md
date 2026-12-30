# dsh-cost-panel

简体中文 | [English](README.en.md)

DeepSeek Harness Web GUI 的只读用量与余额面板（**host + client** 插件）：配置单位是 **Config Provider 实例**——一个实例 = 一个关联的 DSH provider + 一种额度类型 + 一组三窗口阈值，同一个 provider 可以有多个实例。侧边栏常驻一条实例额度条，本包配置页里渲染实例列表，并向模型暴露两个只读工具：
`session_usage`（读当前会话的 token 用量）与 `cost_route_pick`（读取当前额度路由的判定结论）。**只做展示与读数**：不落盘会话用量、不输出任何金额、不发通知、不告警、不拦截额度、不回写账单。

本插件为非官方社区项目，与 DeepSeek、Figma、Open Design 及文内提及的产品/编辑器无关联；相关名称与商标归各自权利人所有。第三方声明与素材来源见 [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md)，完整合规提醒见仓库根同名文件。

## 安装

### 基于本地

前置：Node `^24.22.3 || >=26.13.1`（`package.json` `engines`）、pnpm 11.x、dsh CLI `>=0.4.0-rc.1 <0.5.0`（`engines.dsh`）。`<dir>` = 仓库 `packages` 目录下的包目录名（本包 = `dsh-cost-panel`）。

```sh
# 仓库根
pnpm install
pnpm -C packages/dsh-cost-panel build

# 装进 dsh web profile（需 dsh CLI `>=0.4.0-rc.1 <0.5.0`）
dsh plugin --profile web add ./packages/dsh-cost-panel
```

- **生效方式**：首次装入（或之后改了 host 半区）必须**重启 dsh web**，再打开 `http://127.0.0.1:3080`；此后只改 client 半区并重新 build，由官方 `dsh-client-hmr` 热重载，无需重启。`pnpm run dev:web` 启动的是 dsh web shell，对本仓插件**无效**（它不处理插件构建产物）。
- **回滚**：

```sh
# 仓库根
dsh plugin --profile web remove @heavenzhen999/dsh-cost-panel
```

整仓一键安装 / 卸载（`install:local` / `uninstall:local`）见 [根 README](../../README.md)。

### 基于 npm

插件包发布到 npm 后，在任意目录执行（无需本地克隆与构建）：

```sh
# 任意目录
dsh plugin --profile web add @heavenzhen999/dsh-cost-panel
```

卸载：

```sh
# 任意目录
dsh plugin --profile web remove @heavenzhen999/dsh-cost-panel
```

## 功能

### 侧边栏实例额度条

- 槽位常驻一条**实例额度条**（250×48 的两行网格，高度固定、不随实例数增长）：第一行实例名与最近刷新时间，第二行该实例各窗口的剩余额度；存在多个实例时在**同一条内轮播**，并标出当前位置与总条数。
- 卡面按实例的额度类型（`kind`）分两种：金额类（DeepSeek / OpenRouter）给绝对余额与按窗口维度的剩余比例；订阅窗口类（OpenCode Go / Command Code / Open Design）只给各窗口的已用百分比与重置时间。当前计费档（`flat` / 忙时 / 闲时）由 host 按时间判定。
- 点条打开**实例详情弹层**：逐条给该实例的 provider 名、额度类型、额度结论、三窗口阈值与最近刷新时间，脚上一枚「刷新余额」（全量刷新）；各段的刷新时间取各自实例的取数时刻，没有同步的头部时间。
- 同一实例在额度条、详情弹层与设置卡三处的读数逐字相同；非 `ok` 结论三面一律不落地数值，失败原因只写在有槽位的额度条与详情两处。
- 取不到数写破折号 `—` 或原因句（`余额获取失败` / `无公开余额接口` / `未配置凭据`），**不写 `0`**、不给危险色；损坏实例不进取数队列，余额位保持空位。
- 两条刷新触发都在、并按实例逐个取数：定时（`refreshMs`）与手动（额度条 / 详情弹层的「刷新余额」，全量）；单实例失败只影响该实例的结论，不拖累其他实例。
- 侧栏折叠态（`wide=false`）不渲染额度条，登记在 [已知限制](../../docs/limits/cost-panel.md)。
- 只读展示：本包**不**充值、不代扣、不改写任何账务数据。

### 设置卡

- 本包配置页渲染**实例列表** + 「新增实例」入口，零实例时是带入口的空态；配置单位是实例（一张卡 = 一个实例），同一 provider 可以有任意多个实例，各持自己的阈值。
- 实例卡：标题为实例名（空名回退 provider 名），次行是「当前值 + 阈值」两段——当前值取该实例的 `quota`（无数据一律 `—`），阈值为三窗口（`5h` / 周 / 月）剩余百分比下限，行内可改。provider 与额度类型创建后不可变，要改只能删了重建。
- 新增走两级弹窗：第一级选当前已配置的 DSH provider，第二级选额度类型；两级都必选，缺名时基名取 provider 品牌名，同 provider 下重名追加 ` 2`、` 3`…。
- 实例列表底部两枚入口并存：「新增实例」走上面的两级弹窗，「快速添加」先重读 `/state` 再开弹窗——弹窗只列 host 能**确定**匹配到读数方案的通道（官方通道按官方身份、自定义通道仅在地址精确命中已登记的官方端点时列出；中转 / 自建网关、空地址与歧义地址不列），默认全选、可逐条取消。确认后按列表顺序逐条创建所选实例：全部成功即关窗并刷新实例列表，部分失败保留弹窗、点名失败项并可再次确认重试；未选中任何项或创建期间不可提交。取消 / 关闭不创建实例、不改配置；既有实例与手动入口不受影响。
- 凭据**不在实例上**：设置卡与实例卡都没有凭据输入控件、凭据状态标记或进入凭据界面的入口；凭据一律经宿主服务自动发现——发现探针从脱敏设置投影取该通道的 `apiKeyEnv` 引用名，再经 `credentials.resolve(ref)` 取数；同一 provider 的多张实例共用 DSH 模型配置里该 provider 的那一份凭据，额度结论相同。唯一例外是
  open-design：它不走宿主凭据服务，只认本机 AMR 档案的 `profiles.prod.controlKey`（`source: 'amr-profile'`）。
- 凭据状态（`configured` / `source` / `masked` / `writable`）除 open-design 的 AMR 合成项（`amr-profile` / `masked: null` / 不可写）外，全部来自宿主 `credentials.describe(ref)`；`masked` 由宿主给出，给不出即 `null`。
- 损坏态：实例关联的通道（DSH provider）在 DSH 侧消失时，卡保留并标「已损坏」——禁编辑内容、只留删除，并说明可经 DSH 侧把 provider 改好后自动恢复；恢复不需要任何用户操作。
- 删除只移除目标实例，其他实例的取值不变；删到零回到空态。

### 模型工具

- `session_usage`：只读读取当前会话的四桶 token（不含缓存的输入 / 缓存读 / 缓存写 / 输出）、reasoning 累计与 `reasoning/output` 比例，并给出 `coverage` 覆盖度元数据说明该比例是否可信；读数**不含计价与金额**，不提供时间窗 / 轮次 / 模型筛选。
  可选并入后代会话（`scope='session-with-subagents'`）或取自本会话上次调用以来的增量（`mode='delta'`）；只读、无副作用，不发网络请求、不落盘。
- `cost_route_pick`：只读读取当前额度路由的判定结论（该用哪一档），按设置页优先级列表从高到低推荐一个条目，并说明其余条目未入选的原因；数据缺失与明确不可用分开表达。阈值档与不可用档按每个实例自身配置的限制模式判定；只读，不发网络请求、不落盘、不触发刷新、不重算结论。
- 本包**无**任何写工具，也不注册斜杠命令。

## 配置

**实例与路由的唯一真源是宿主持久化领域 `cost_panel`**：版本 1、单表 `state`、唯一键 `current`，记录两个可选字段 `configProviders` 与 `route`（字段缺失 = 从未持久化，与已持久化的空数组 / 空映射严格区分）。写面先经 zod 校验再异步写入，成功后立即可读，**不再把实例或路由写回插件配置，也不触发插件重挂**；未就绪 / 形状非法
/ 后端持久化失败一律原样上抛，端点回 `500 write-failed`，写入前的数据不被覆盖。宿主未提供该服务时按只读降级：读回落旧配置键的投影、写一律失败，服务在启动后出现时下一次读取即惰性打开并恢复读写（详见[已知限制](../../docs/limits/cost-panel.md)）。

settings 命名空间 = `dsh-cost-panel`。**插件配置里只剩升级期旧键与宿主侧刷新参数**：领域为空且旧配置仍有 `configProviders` / `route` 时，旧值先规范化为领域记录并等待持久化成功，之后才清除这两个旧键（清除失败只告警、领域数据仍为准，下次启动或下一次成功写入后重试；清除那一次走宿主收敛，会触发一次插件重载）。旧 `providers`
行只为迁移保留，不迁移、不退役、不改写。

### 领域记录字段（`cost_panel` 的 `state/current`）

- **`configProviders`**
  - 类型：object[]
  - 默认：字段缺失 = 未持久化
  - 说明：实例数组。**字段缺失 ≠ 空数组**：缺失时按既有规则由 `providers` 行生成实例，`[]` = 用户已删空
- **`configProviders[].id`**
  - 类型：string
  - 默认：无（必填）
  - 说明：稳定 id，删除后不复用；迁移生成的实例为 `legacy-<providerId>`
- **`configProviders[].label`**
  - 类型：string
  - 默认：`''`
  - 说明：实例名；空串 = 未命名（展示回退 provider 名），只含空白算「用户给了名字」，按原样保存
- **`configProviders[].sourceProviderId`**
  - 类型：`ChannelId`
  - 默认：无（必填）
  - 说明：关联的 DSH provider 通道标识（任意非空字符串），创建后不可变
- **`configProviders[].kind`**
  - 类型：`ConfigProviderKind`
  - 默认：无（必填）
  - 说明：额度类型（五套方案之一），创建后不可变；不要求与通道同名或同族
- **`configProviders[].thresholds`**
  - 类型：object
  - 默认：`{ rolling: 20, weekly: 10, monthly: 10 }`
  - 说明：三窗口**剩余**百分比下限（严格小于即不可用），各自钳制 `[0,100]`
- **`route`**
  - 类型：object
  - 默认：字段缺失 = 取默认路由
  - 说明：条目数组顺序即优先级；限制模式映射的孤儿键（实例已删）原样保留，与 `configProviders` 同在一条记录、同一次写入

### 插件配置键（settings 命名空间 `dsh-cost-panel`）

- **`configProviders`**
  - 类型：object[]
  - 默认：`[]`（schema 默认；升级期原始键缺失仍按 loader 原始配置判定是否导入旧键）
  - 说明：**升级期旧键**：仅首次启用且领域为空时一次性导入，持久化成功后清除，之后不再读写
- **`route`**
  - 类型：object
  - 默认：schema 默认空路由（原始键缺失即不导入）
  - 说明：**升级期旧键**：同上
- **`providers.<id>.apiKey`**
  - 类型：string（`secret`）
  - 默认：`''`
  - 说明：旧行键：迁移闸门与退避签名摘要读该键，取数凭据走宿主凭据服务（调度器默认解析器仅在未注入时回落读它）。`role('secret')` 声明使明文永不随设置快照进浏览器
- **`providers.<id>.baseUrl`**
  - 类型：string
  - 默认：`''`
  - 说明：旧行键，无读取点：仅参与迁移闸门判定；计费端点改由发现探针取宿主设置投影的 `baseURL`
- **`refreshMs`**
  - 类型：number
  - 默认：`300000`
  - 说明：余额刷新间隔，钳制 `[30000, 3600000]`

- 默认值来源 = `src/shared/config.ts` 的 `DEFAULT_*` 常量与 `src/host/behaviors/config.ts`、`src/host/behaviors/storage-domain.ts` 的 schema `.default(...)`，设置卡不另存一份
- **旧 `providers` 行的可编辑字段在实例化后没有卡面写入面**：`warnThreshold` / `lowThresholdPercent` / `progress.dimension` / `quota.*` 仍被读到（进度维度、额度路由判定的阈值消费方），要改只能手改宿主的 provider 配置（profile 的 `cordis.patch.yml`，经 settings
  服务生效）；按实例的阈值请配在实例上
- **已删键不迁移**：`idleBusy`、`priceTable`、`priceOverrides`，以及已移除的 `enabled`、`forceInCarousel`、`autoDisabledAt` / `autoDisableReason`、顶层 `autoDisable` 与逐家 `progress.show`（进度条显隐开关）。旧配置文件里的残留**不会报错、
  不会崩**，被 schema 原样透传后忽略，且已无任何读点

## 其他

- 隐私边界：只读本机运行时数据，不读会话 JSONL、不上传任何数据。
- 凭据一律自动发现，设置卡与实例卡不提供凭据输入控件；凭据明文不随设置快照进入浏览器。
