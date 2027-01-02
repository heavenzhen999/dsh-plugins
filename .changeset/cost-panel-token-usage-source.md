---
'@heavenzhen999/dsh-cost-panel': minor
---

重做 `session_usage` 的读数来源：优先读取宿主 `tokenUsage` 投影与缓存，在缺少投影缓存或读数存在缺口时回退事件流；接入 `deriveTurnTokenUsage()` 补齐 reasoning 与 routes，并改为有界累积，避免内存随会话轮次持续增长。同步调整 `coverage`、`complete`、`seqFrom` 等输出语义，更新工具说明、内部契约与限制文档。
