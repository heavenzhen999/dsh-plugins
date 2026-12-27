# read-index（供派发时给子代理按行取用，避免各自整读）

生成：2026-11-23，润色面移除后的文档同步会话。

## design.md

| 节 | 行区间 |
| --- | --- |
| Overview / Goals / Non-Goals | 9–30 |
| Boundary Commitments（Owns / Out of Boundary / Allowed Dependencies / Revalidation Triggers） | 31–65 |
| Architecture（Existing / Pattern / 关键技术结论 / 客户端装配修复 / Technology Stack） | 66–130 |
| File Structure Plan（Directory / Modified Files） | 131–219 |
| System Flows | 220–262 |
| Requirements Traceability | 263–277 |
| Components and Interfaces（总表与文件对应） | 278–292 |
| Host / Data（PromptStore 295–337、PromptService 338–363） | 293–363 |
| Host / Interface：Routes | 364–381 |
| Client：PanelAnchor 384–414、PromptHubPanel 415–430、PromptButton 431–436、ClipAction 437–462、SettingsCard 463–468 | 382–468 |
| Data Models（Domain / Logical / Physical / Contracts） | 469–504 |
| Error Handling（Strategy / Monitoring） | 505–530 |
| Testing Strategy | 531–549 |
| Security / Performance / Open Questions | 550–567 |

## requirements.md

| 需求 | 行区间 |
| --- | --- |
| 引言 / 边界上下文 | 3–14 |
| 需求 1：浮层与输入框同宽、贴近展开 | 17–28 |
| 需求 2：标签过滤与关键词搜索 | 29–39 |
| 需求 3：条目插入与覆盖 | 40–50 |
| 需求 4：条目维护 | 51–62 |
| 需求 5：选中文本剪藏 | 63–73 |
| 需求 6：AI 润色（已移除墓碑） | 74–88 |
| 需求 7：按钮开关配置 | 89–99 |
| 需求 8：数据持久化与降级 | 100–112 |
| 需求 9：与上游并存、不干扰输入、双语 | 113–122 |
| 变更记录（2026-11-23） | 123–128 |

## tasks.md

| 票 | 行区间 |
| --- | --- |
| 1.x | 15–40 |
| 2.x | 41–66 |
| 3.x | 67–91（3.3 已取消） |
| 4.x | 92–133（整组已取消） |
| 5.x | 134–166 |
| 6.x | 167–231 |
| 7.x | 232–266（7.1 233、7.2 241 已取消、7.3 250 已取消、7.4 259） |
| 8.x | 267–285（8.1 268、8.2 275） |
| 9.x | 288–308（9.1 289、9.2 297、9.3 303） |
| 10.x | 311–330（10.1 312、10.2 320、10.3 326） |
| 评审记录（历史） | 331–346 |
| Implementation Notes（历史） | 347–386 |
| 验证证据 | 387–394 |
