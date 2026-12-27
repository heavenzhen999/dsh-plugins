---
STATUS: READY_FOR_REVIEW
TASK: 1.4 补齐设计稿的六态覆盖与双宽度证据
RC: 0
EVIDENCE: design/open-design-mcp/{card-states.html,card-expanded.html,components.css}；check_design 五屏 × 390/1280 零问题（见下「双宽度证据」）
---

## 变更摘要

设计台稿件核对票，不写业务代码（`packages/**` 零改动）。核对结论：**六态已全覆盖**（全部落在 `card-states.html`），**五屏 `<title>` 统一**。核对中发现三处形态/取值缺口，按票面「缺口直接在该屏里补」就地修正，未新开屏、未改屏数量。

改动文件（`git status --porcelain -uall` 仅此三条）：

| 文件 | 改动 |
|---|---|
| `design/open-design-mcp/card-states.html` | 「已配置 · 已停用」卡徽标由 `<span class="badge">已停用</span>` 改为 `<span class="badge is-off"><span class="dot"></span>已停用</span>`（:59），使该态与空态在视觉上可分 |
| `design/open-design-mcp/components.css` | 新增 `.badge.is-off`（中性虚线边框 + 空心点，:147-149 区段），与空态的「实线、无点」形成对照；注释「五态样张」改为「六态样张」（改动前 :341、改动后 :344，与实际六卡一致） |
| `design/open-design-mcp/card-expanded.html` | 解析预览区两处取值订正：环境变量行删去幻影键名 `OD_MCP_BOOTSTRAP_COMMAND`（:79）；脚本行由与参数行逐字相同的 `…/prebundled/daemon/daemon-cli.mjs mcp` 改为脚本路径本身（:80） |

未改动：五屏文件名/屏数量、`tokens.css`、各屏文案（票面第 6 条：文案随 3.3 字典由 4.2 就地改，本票不重写）、`tasks.md`、`docs/standards/2-client-Figma设计稿.md`、`packages/**`。无提交。

## 证据明细

### 一、六态各在哪一屏（就地记录，逐屏 pin 到行）

六态全部落在 `card-states.html`（同屏六张卡，`h1` 即「折叠态的六种形态」:24）：

| # | 状态（需求 6.2 口径） | 屏 | 卡区间 | 徽标位置 |
|---|---|---|---|---|
| 1 | 空态（`idle` 未配置分支） | card-states.html | :28–47 | :38 `未配置` |
| 2 | 已配置未启用（稿上「已配置 · 已停用」，同义） | card-states.html | :49–71 | :59 `已停用`（本次改 `is-off`） |
| 3 | 配置无法解析（`unparsed`） | card-states.html | :73–94 | :83 `配置无法解析` |
| 4 | 连接中（`connecting`） | card-states.html | :96–115 | :106 `连接中…` |
| 5 | 已连接（`connected`） | card-states.html | :117–139 | :127 `已连接 · 22 个工具` |
| 6 | 连接失败（`failed`） | card-states.html | :141–163 | :151 `连接失败` |

需求 6.2 的另一半（展开态结果区三态）落在 `card-testing.html`：测试进行中 :28–56、测试成功 :58–97、测试失败 :99–131。折叠态与展开态的成功形态另由 `card-collapsed.html`（:65–84）与 `card-expanded.html`（:28–117）承载，手机形态由 `card-mobile.html`（:26–105）承载。

无缺口 → 未新开屏。

### 二、`<title>` 是否统一

五屏全部为 `open-design-mcp - <屏名>`，零例外：

```
card-collapsed.html:7  <title>open-design-mcp - 折叠态</title>
card-expanded.html:7   <title>open-design-mcp - 展开态</title>
card-mobile.html:7     <title>open-design-mcp - 手机</title>
card-states.html:7     <title>open-design-mcp - 折叠态六态</title>
card-testing.html:7    <title>open-design-mcp - 结果区三态</title>
```

### 三、六种徽标形态（按状态语义）

| 状态 | 徽标类 | 形态 | 语义 |
|---|---|---|---|
| 空态 | `.badge` | 中性实线、**无点** | 从未保存过配置 |
| 已配置未启用 | `.badge.is-off` | 中性**虚线** + **空心点** | 配置仍在，工具已注销 |
| 配置无法解析 | `.badge.is-warn` | 警示色 + 实心点 | 粘贴内容校验未过 |
| 连接中 | `.badge` + `.spinner` | 中性 + **转圈** | 刚保存/正在重连，尚未成功 |
| 已连接 | `.badge.is-ok` | 成功色 + 实心点，带工具数 | 工具已注册可调用 |
| 连接失败 | `.badge.is-fail` | 危险色 + 实心点 | `lastError` 一行说明 + 下一步 |

修正前空态与已停用共用同一 `.badge` 无点形态（五种可辨形态覆盖六态），与票面「六种徽标形态」不符 → 已补 `.badge.is-off` 使其可分。

### 四、「连接中」与「测试进行中」是两处不同形态

| 维度 | 连接中 | 测试进行中 |
|---|---|---|
| 落屏 | `card-states.html:96–115`（折叠态） | `card-testing.html:28–56`（展开态） |
| 容器 | 标题行徽标 `.badge`（:106） | 结果区 `.result.is-pending`（虚线框，:50–53） |
| 动效载体 | 徽标内 `.spinner` | `result-head` 内 `.spinner` |
| 状态语义 | 注册态本身是 `connecting` | 注册态仍是「已连接」（:38 徽标不变），只有一次测试在跑 |
| 按钮形态 | 唯一动作「取消」（:111） | 两个触发口同时禁用：标题行「测试」`disabled`（:42）、面板「测试中…」`disabled`（:48） |
| 占位 | — | `role="status" aria-live="polite"`，结果位先占高度防跳动（:50–52） |

「重复触发被禁用的样子」即 :42 与 :48 两处 `disabled`，已落在 `card-testing.html`，无需补。

### 五、展开态解析预览区 = 七行键值

`card-expanded.html` 的 `.kv`（:76–84）恰七行，逐行对照 `design.md:578` 与 `api-findings.md` 第 7 项：

| # | 键 | 值（本期） | 判定 |
|---|---|---|---|
| 1 | 命令 | `…/Open Design Helper.app/Contents/MacOS/Open Design Helper` | = `command` |
| 2 | 参数 | `…/prebundled/daemon/daemon-cli.mjs mcp` | args 全量（`args[0]` 脚本 + `args[1]` `mcp`） |
| 3 | 环境变量 | `OD_DATA_DIR · OD_SIDECAR_CLIENT_ENDPOINT · ELECTRON_RUN_AS_NODE` | **只列键名、不显示值**；与同屏粘贴框 env（:61–65）三键逐一对应 |
| 4 | 脚本 | `…/prebundled/daemon/daemon-cli.mjs` | `args[0]` 本身（订正前与第 2 行逐字相同） |
| 5 | 数据目录 | `…/namespaces/release-stable/data` | = `env.OD_DATA_DIR` |
| 6 | 端点 | `…/od-sidecar-501/2c8aed90…c5d3.sock` | = `env.OD_SIDECAR_CLIENT_ENDPOINT` |
| 7 | 被忽略的条目 | `无` | `ignored` 空时显示「无」 |

两处订正理由：

- **删 `OD_MCP_BOOTSTRAP_COMMAND`**：该键既不在同屏粘贴框的 `env` 里，也不在 `api-findings.md` 第 7 项列出的上游五键（`command` / `args` / `env.OD_DATA_DIR` / `env.OD_SIDECAR_CLIENT_ENDPOINT` / `ELECTRON_RUN_AS_NODE`）内，属无来源的幻影键名；`design.md:578` 要求 `parsed` 随 `draft` 重算，键名集合必须与草稿一致。
- **脚本行去重**：`api-findings.md` 第 7 项明确 `args = [cliPath, "mcp"]`，`args[0]` 即脚本；脚本行回脚本路径、参数行保留全量，两行语义不再重叠。

### 六、双宽度证据（check_design）

先 `preview_page` 打开 `design/open-design-mcp/card-collapsed.html`（同目录五屏并排），再 `check_design`，`sizes=["390x844","1280x800"]`：

- 量了 **5 屏 × 2 种尺寸 = 10 组，零问题**（无截断、无重叠、无溢出、无对比度不足、无点区过小、无脚本报错、无样式/字体未载入）。
- 页面高：card-collapsed 390/1280 均 844/800（一屏放下）；card-mobile 844/800（含 1 块独立滚动区，textarea）；card-testing 1241/1030、card-expanded 1423/1054、card-states 1137/924（长于屏幕，正常滚动，未设固定栏）。
- 跳转：查 6 个站内链接，全部可打开。
- 视觉复核（`look_design`）：`.state-item:nth-child(2)` @1280 → 已停用徽标呈「虚线 + 空心点」；`.kv` @390 → 七行齐、环境变量行 3 个键名、脚本行不含 `mcp`。

### 七、改动面与硬约束

- `git status --porcelain -uall`：仅 `M design/open-design-mcp/{card-expanded.html,card-states.html,components.css}` 三条，均在 `design/open-design-mcp/` 内。
- 未触碰：`tasks.md`、`packages/**`、`docs/standards/2-client-Figma设计稿.md`、其它设计目录；未提交。

### 八、验证命令与实测

- `grep -o 'class="badge[^"]*"...' card-states.html` → 六条，类名各不相同（`.badge` / `.badge.is-off` / `.badge.is-warn` / `.badge`+spinner / `.badge.is-ok` / `.badge.is-fail`）。
- `grep -c 'class="kv-row"' card-expanded.html` → `7`；`kv-key` 依次为 命令、参数、环境变量、脚本、数据目录、端点、被忽略的条目。
- `grep -h '<title>' *.html` → 五条均为 `open-design-mcp - <屏名>`。
- `check_design`（390 与 1280）→ 五屏零问题，退出无诊断。

### CONCERNS

1. **`is-off` 属新增徽标变体**：`.badge.is-off` 只在本稿启用，无仓内既有 token 依据（`tokens.css` 未定义 off 专用色，故复用中性 `--line`/`--muted` 靠边框样式与空心点做区分，未引入新色值）。若后续要在实现侧对齐，`components.css` 的这两条规则即唯一真源。
2. **文案未动**：三处订正只改徽标类名与预览区取值，未改任何标签/说明文案；标签（「环境变量」「脚本」等）的最终措辞仍归 3.3 字典、由 4.2 就地改并复跑本屏断言。
3. **手机屏未列键值块**：`card-mobile.html` 的展开态只保留粘贴框 + 结果区、不渲染七行 `.kv`（窄屏取舍，与 `meta-endpoint` 在 ≤720px 隐藏同口径）。若要求手机也展示七行，属结构变更，需另行裁决。
4. **`card-mobile.html` 粘贴样例 env 只有两键**（`OD_SIDECAR_CLIENT_ENDPOINT`、`ELECTRON_RUN_AS_NODE`），与展开屏三键不同——该屏不展示键值块，不构成解析预览的取值矛盾，故未改。
