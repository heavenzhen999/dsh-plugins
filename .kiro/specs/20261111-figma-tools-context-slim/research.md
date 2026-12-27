# 调研与设计决策

## 概要

- **功能**：`20261111-figma-tools-context-slim`
- **调研范围**：扩展（既有插件包内的最小 discovery）
- **关键发现**：
  1. 工具面成本集中在编辑工具：6 个工具定义合计 10,123 字符，其中 `figma_edit` 6,404（kind 枚举 1,460、字段名 775、说明文字 2,221、结构骨架 1,948）；四个工具的说明文字合计 3,304 字符。
  2. 使用率呈长尾：本机四项目去重后 1,785 次调用里，编辑 kind 只出现 22 个（共 74），Top 10 覆盖 91%；读取 11/31；删除 3/8。
  3. 实现与文档已不一致：README 声称「关闭启用时 6 个工具从模型可见工具集中消失」，但 `src/index.ts` 的 `registerFigmaTools` 无条件调用，工具不随 `enabled` 注销。
  4. DSH 参数 schema 的根是静态 open object（`parameterSchemaSpecToJsonSchema` 固定 `type: object` + `properties`），无法按 kind 分支；enum 同时承担提示与校验，不能「只提示不校验」。
  5. `deferLoading` 在 `deepseek-flash` 路由上仍随请求发送工具声明（`serialize.ts` 无条件带 `input_schema`），不能减少常驻体积。

## 调研日志

### 工具面字符测量

- **背景**：需要一个实现期可复测的预算口径，避免「感觉变短了」。
- **参考来源**：本包 `buildFigmaToolDefinitions` 实测；计量方式为 `name.length + description.length + JSON.stringify(parameters).length`。
- **发现**：`figma_status` 146、`figma_files` 420、`figma_read` 1,785、`figma_edit` 6,520、`figma_delete` 1,106、`figma_approval_reset` 146，合计 10,123 字符；`figma_edit` 参数面 68 个属性，其中 description 2,221 字符、kind 枚举 1,460 字符。
- **影响**：需求 1.1 的预算用同一口径；设计把该口径固化为测试断言，避免后续漂移。

### 使用率实测

- **背景**：判断「74 个 kind 是否冗余」，为「是否裁能力面」提供依据。
- **参考来源**：`~/.dsh/sessions/` 下 dsh-plugins、panel-meta、skills、daily 四项目，2026-10-14~10-18，按 `(工具, kind, 时间戳)` 去掉 fork 复制的历史重复。
- **发现**：编辑 kind 22 个且 Top 10 覆盖 91%；未使用的 52 个 kind 按能力面估算占工具面约 32%，贡献 0 次调用。
- **影响**：数据支持「低频而非无用」的判断；用户拍板不裁能力面，方案收敛为说明文字外置。

### 实现与文档不一致

- **背景**：设计需求 4 之前，确认 `enabled` 当前的真实语义。
- **参考来源**：`packages/dsh-figma-mcp/src/index.ts` 的 `apply` / `sync`；`README.md` 的 130 行与 163 行。
- **发现**：桥挂载与技能注册跟随 `enabled`，工具注册不跟随；README 描述的是期望行为。
- **影响**：需求 4 不是新增能力，而是把文档已承诺的行为落到实现；同时把 README 中「6 个工具」的口径同步为 5 个。

### DSH 工具面约束

- **背景**：确认「参数说明能否改成链接」「can enum 迁出 schema」。
- **参考来源**：`@deepseek-ai/dsh-tools` 的 `schema.ts`（`parameterSchemaSpecToJsonSchema`、`validateArgs`）；`llm-deepseek` 的 `serialize.ts`。
- **发现**：参数根不允许 `oneOf` 分支；请求只带 `name / description / input_schema`，`output` 不进上下文；`defer_loading` 只影响激活时机，声明仍发送。
- **影响**：设计不迁 enum、不引入 `deferLoading`、不把说明改为 URL；只做「说明文字外置 + 三类硬约束保留」。

### 既有测试断言面

- **背景**：确定入口裁剪的改动范围。
- **参考来源**：`tests/tools/tool-registry.spec.ts`、`tests/tools/shared/tool-map.spec.ts`、`tests/behaviors/index.spec.ts`。
- **发现**：`tool-registry.spec.ts` 断言 6 个定义、末位是撤销工具、disposer 逆序含撤销工具；`tool-map.spec.ts` 断言 `FACADE_TOOL_NAMES` 六项与撤销工具不经 `mapCall`；`index.spec.ts` 覆盖 `enabled` 翻转时桥客户端释放，但未覆盖工具注册。
- **影响**：任务边界需同时改这三处断言，并新增 `enabled` 翻转的工具注册断言。

## 架构模式评估

| 选项 | 描述 | 优势 | 风险 / 局限 | 备注 |
|--------|-------------|-----------|---------------------|------|
| 说明文字外置 | 参数定义只留硬约束，说明写入技能正文 | 能力面零损失 | 模型未加载技能时少提示 | 选定 |
| 裁 kind | 删除低频 kind 与专属参数 | 省字符最多 | 能力缩水、需发版 | 否决 |
| 拆分工具 | 按语义拆成多个小 schema 工具 | 每组 schema 更窄 | 工具数上升、契约重写 | 否决 |
| deferLoading | 延迟声明低频工具 | 不占激活前判断 | 该路由仍发送声明 | 否决 |
| 合并 status/files | 少一个工具位 | 省约 140 字符 | 改动契约与测试 | 否决 |

## 设计决策

### 决策：说明文字外置到技能正文

- **背景**：说明文字 3,304 字符占工具面约 33%，且与技能重复维护。
- **考虑过的备选**：1) 全量删除说明；2) 只删编辑工具的说明；3) 保留说明、压缩措辞。
- **选定的做法**：删除四组参数上的 description，仅保留三类硬约束；在 `SKILL.md` 增加「kind → 参数速查」节。
- **理由**：技能正文按需加载，不常驻；硬约束留在一处（工具声明），避免与技能正文两说。
- **取舍**：模型不加载技能时，参数提示仅剩参数名与枚举；以速查表覆盖 74 个编辑 kind 来补偿。
- **后续事项**：实现期用测试断言「参数定义中无中文说明」。

### 决策：删除 `figma_approval_reset`

- **背景**：本版写操作无审批，该入口调用零副作用；实测 4 个项目出现 4 次调用，均无实际作用。
- **考虑过的备选**：1) 保留为兼容入口；2) 改名并入 `figma_status`；3) 删除。
- **选定的做法**：删除工具文件、`TOOL_UNITS` 条目、`FACADE_TOOL_NAMES` 末项、`mapCall` 的本地分支常量，并同步测试与 README。
- **理由**：零副作用入口只增加工具面与判断负担；口径随本次版本一起收口。
- **取舍**：旧会话若引用该工具名，会得到「工具不存在」；属预期行为。

### 决策：工具注册跟随 `enabled`

- **背景**：README 已承诺的行为未实现；关掉的插件仍留 5 个不可用工具在模型可见面。
- **考虑过的备选**：1) 保持现状、只改文档；2) 注册时检查配置但不注销；3) 每次配置变更同步注册/注销。
- **选定的做法**：把工具注册移到 `sync` 生命周期内，与桥重挂、技能注册同一次配置变更驱动；注销走既有 disposer。
- **理由**：与既有「桥 / 技能跟随 enabled」模式一致，复用 `loader/volatile-update`。
- **取舍**：配置翻转频率低，注册/注销成本可忽略；需保证 disposer 幂等，防重复注册。

### 决策：enum 与参数名保留

- **背景**：enum 1,460 字符是硬边界（`validateArgs` 依据）。
- **考虑过的备选**：1) 迁 enum 到技能；2) 只保留常用子集。
- **选定的做法**：全部保留。
- **理由**：迁出后非法 kind 从 schema 校验退化为映射层文案，排障质量下降；只保留子集等于删能力。
- **取舍**：保留约 2.2k 字符的硬成本，接受。

## 风险与缓解

- 模型未加载技能时参数写错 — 保留三类硬约束；速查表按高频 kind 排序；测试断言说明不存在于 schema。
- 测量口径漂移 — 把「5 个工具声明合计 ≤ 7,000 字符」固化为测试。
- `enabled` 翻转重复注册 — 注册前先 dispose，且 disposer 幂等；新增翻转两次的断言。
- `SKILL.md` 体积增长 — 按需加载，不进入常驻；仅影响加载技能的那一次请求。

## 参考资料

- `@deepseek-ai/dsh-tools`：`packages/core/tools/src/schema.ts`（参数编译与校验）。
- `@deepseek-ai/dsh-llm` + `llm-deepseek`：`serialize.ts` 的工具三件套与 `defer_loading`。
- `@figwright/mcp@0.6.0`：上游工具参数与 `z.strictObject` 校验。
- 本包 `docs/limits/figma-mcp.md`：工具面分档与限制口径。
