---
VERDICT: APPROVED
TASK: 3.6 实现解析预览区（UI 行为）· 第 3 次评审（整改 2 轮后）
RC: 门禁全绿（test 202 passed RC=0 / typecheck RC=0 / oxfmt RC=0）；第 2 轮 Important 已闭合，无阻塞项
EVIDENCE: /tmp/rev36-t3-test.log · /tmp/rev36-t3-tc.log · /tmp/rev36-t3-fmt.log · /tmp/rev36-red.log
---

# 3.6 终评明细（解析预览区）

批准依据：任务边界内七项键值全部落地且逐项有断言；`CardModel.parsed` 的归属表述在本轮已在本包内
统一为单一口径；功能代码与测试自批准面起未再变动（`parse-preview.tsx` 98 行、
`tests/client/components/settings/parse-preview.spec.tsx` 252 行，`wc -l` 与首轮一致）。

## 逐条核实（本轮）

### ① 第 2 轮 Important 是否闭合 —— 闭合

逐句读同一文件的两处：

- `card-model.ts:5-7`：「3.5 只管往 `draft` 写、保存前校验结果落 `parsed`；3.6 只管从 `draft`
  派生预览、不写 `parsed`；3.7 只管把 `probe` 渲染成结果区——三个区块都不另建状态。」
- `card-model.ts:42-44`：「`parsed`：**3.5 保存前校验**的槽位（保存动作写入结果、其余动作置
  `null`，不落盘）；3.6 的解析预览从 `draft` 局部派生、不写它——写入会让 3.5 的提示在逐键输入时
  就地报错，与「保存时才提示」互斥。」

两处对 3.6 的归属一致（都不写 `parsed`），不存在相反表述。`:88` 的层级说明也已同步为
「3.5 的 `draft` / `detect` / 保存前校验结果、3.7 的 `probe`」。`design.md:578`（预览由 `draft`
就地重算、不写 `CardModel.parsed`）与 `design.md:227`（接口列 `parsePastedConfig`、`CardModel.draft`）
同口径，后者恢复了列语义（列接口名而非行为描述），上轮 Suggestion 一并关闭。

### ② 「保存动作写入结果、其余动作置 `null`」是否改准 —— 是，且不损 3.5 状态

实现侧 `parsed` 的四个写入点（`rg -n 'parsed' open-design-mcp-settings-card.tsx`）：

| 行 | 动作 | 写入值 |
|----|------|--------|
| `:189` | `save()` 本地解析后 | `result`（成功或失败的校验结果） |
| `:158` | `changeDraft()` 改名 | `null` |
| `:176` | `autofill()` 成功回填 | `null` |
| `:224` | `clear()` 清除配置 | `null` |

即「保存动作写入结果、其余动作置 `null`」是**对实现的准确描述**，不是把契约改成迁就实现：
`design.md:596` 只要求「保存前客户端先跑一次解析」，未要求 `parsed` 在其它时机保有值。

清空不丢 3.5 的校验状态：`save()` 每次都用当前 `draft` 重新 `parsePastedConfig` 并写回结果
（`:187-189`），清空只发生在用户改草稿 / 清除配置时——那正是「输入即清掉上一轮提示」的设计意图
（`settings-card.tsx:155` 的注释同口径）；3.5 侧对两条路径都有用例：保存失败就地提示
（`expanded-config.spec.tsx:338`）、清除时「编辑区与校验结果一起清掉」（`:278`）。

### ③ 125 处分层核对 —— 可信（抽查 4 处服务端层，均未被误改）

- `src/routes/test.ts:37-44`：`deps.readers.getResolved().parsed`——服务端 `ResolvedConfigView.parsed`。
- `tests/behaviors/status.spec.ts:71/78-79`：`resolved: { parsed: okParsed() }` / 原文为空时 `parsed === null`——服务端快照。
- `design.md:398`（「未启用时 `parsed` 仍可非空」）与 `:515`（`command` 取 `parsed.server.command`）——服务端读取器层。
- `tasks.md:60/103`（`ResolvedConfigView.parsed`）——服务端层。

这些属另一层事实，且 `git status --porcelain -uall` 证明它们所在文件**本轮及上轮均未改动**
（改动面始终为 6 个文件：`design.md`、`i18n/index.ts`、`card-model.ts`、`.module.css`、
`settings-card.tsx`、`locales.spec.ts`），故「未误改」由改动面直接成立，不依赖自述。

### ④ 有无引入新问题 —— 无阻塞项

- 改动面仍是文本与注释：`git diff --stat` = 6 files / +54 −8；未触 `src/shared/**`、`design/**`、
  3.7 结果区、折叠态。
- 门禁实跑：`test --maxWorkers=1` → `Tests 202 passed`，RC=0；`typecheck` RC=0；
  `oxfmt --check packages` RC=0。
- 字典红验（首轮实跑并复原）：改 `zh[KEY.previewCommand]` → `Tests 1 failed | 7 passed`。

## 遗留（Suggestion，不阻塞本票）

1. `card-model.ts:42` 的「其余动作置 `null`」严格说应为「其余**写入**动作置 `null`」——`runTest` /
   展开收起 / `refreshStatus` 不触碰 `parsed`（保留上次结果）。措辞精度问题，不影响判读。
2. `parse-preview.tsx` 的 `<dl>` 未落设计稿 `card-expanded.html:76` 的 `aria-label="解析结果"`（需新字典键）。
3. `previewValueAbsent` 与 `previewIgnoredEmpty` 同为「无/None」，语义有别故独立保留。
