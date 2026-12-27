# Task Brief · 5.2 技能正文断言

## 任务边界

| 项 | 内容 |
|---|---|
| 任务号 | 5.2 |
| 原文 | 技能正文断言：断言速查覆盖全部 kind、正文无项目规格字样；可观察完成：测试全绿 |
| 需求 | requirements.md 2.1（加载技能即得 kind → 参数速查，覆盖全部编辑 kind）、2.2（正文仍只含工具调用与作业流程，不含任何项目的色值 / 字号 / 画板尺寸 / 版式预设） |
| 设计 | design.md Testing Strategy › 集成测试 3（技能正文含速查节且覆盖全部 kind，正文不含色值 / 尺寸字样）、Components and Interfaces › 文档 › SkillGuide |

## 断言设计

| 断言 | 判据 | 来源 |
|---|---|---|
| 速查节存在 | 正文含 `## 9. kind → 参数速查`，且含 `### 9.2` / `### 9.3` / `### 9.4` 三个分节标记 | 需求 2.1 |
| kind 逐字覆盖 | 从三张表首列抽 kind，与 `READ_KINDS` / `EDIT_KINDS` / `DELETE_KINDS` 排序后 `toEqual`，并核行数 31 / 74 / 8、无重复行 | 需求 2.1、6.1 |
| 正文洁净 | 全篇匹配不到 hex 色值、px/pt 数值、`W×H` 画板尺寸、画板 / 尺寸 / 字号 / 字体后跟数字、本仓 feature 名、本仓标准路径 | 需求 2.2 |

## 提取口径

- `sectionText(body, marker)`：从标记处截到下一个 `##` / `###` 标题，得到单节正文。
- `guideKinds(section)`：只取 `|` 起始行，剥首尾 `|` 后取首列，跳过空列、表头 `kind` 与 `---` 分隔行，去反引号。
- 逐字比对用「排序后 toEqual」：既抓漏项 / 多项，也抓 kind 名拼写漂移。

## 负例（证明断言不是空转）

1. 把 §9.2 的 `outline` 行改成 `outline2` → 排序比对必须判为不相等。
2. 把色值 / 尺寸 / feature 名塞进样本文本 → 规格扫描器必须报出对应标签；干净正文必须报空。

## 落点与完成定义

- 只改 `packages/dsh-figma-mcp/tests/skill-bundle.spec.ts`（design 指定落点：`skill-bundle.spec.ts # 速查节覆盖断言`）。
- 不改 `SKILL.md`、不改 `src/**`、不改 `tasks.md`、不提交。
- 验证：`pnpm -C packages/dsh-figma-mcp test` RC=0、`typecheck` RC=0、`oxlint` 该文件 RC=0。
