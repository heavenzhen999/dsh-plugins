# 错误处理规范

[目的：统一错误的分类、形态、传播、记录与监控方式]

## 理念
- 尽可能快速失败；在系统边界优雅降级
- 全栈一致的错误形态（人机皆可读）
- 已知错误就近处理；未知错误上报到全局处理器

## 分类（按来源决定处理方式）
- 客户端：输入/校验/用户操作问题 → 4xx
- 服务端：系统故障/意外异常 → 5xx
- 业务：规则/状态违约 → 4xx（例如 409）
- 外部：第三方/网络故障 → 结合上下文映射为 5xx 或 4xx

## 错误形态（单一规范格式）
```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable message",
    "requestId": "trace-id",
    "timestamp": "ISO-8601"
  }
}
```
原则：稳定的 code 枚举、不含机密、包含追踪信息。

## 传播（在哪转换）
- API 层：把领域错误 → HTTP 状态码 + 规范响应体
- 服务层：抛出带类型的业务错误，避免字符串式错误
- 数据/外部层：包装提供方错误，给出安全且可操作的 code
- 未知错误：冒泡到全局处理器 → 500 + 通用消息

示例模式：
```typescript
try { return await useCase(); }
catch (e) {
  if (e instanceof BusinessError) return respondMapped(e);
  logError(e); return respondInternal();
}
```

## 日志（上下文优于噪声）
记录：操作、userId（若有）、code、message、stack、requestId、最小上下文。
不记录：密码、令牌、机密、完整 PII、含敏感数据的完整请求体。
级别：ERROR（失败）、WARN（可恢复/边界）、INFO（关键事件）、DEBUG（诊断）。

## 重试（仅在安全时）
重试条件：网络/超时/瞬时 5xx，且操作幂等。
不重试：4xx、业务错误、非幂等流程。
策略：指数退避 + 抖动，限制尝试次数；要求幂等键。

## 监控与健康
跟踪：按 code/类别统计错误率、延迟、饱和度；对突增/SLI 违约告警。
暴露健康检查：`/health`（存活）、`/health/ready`（就绪）。将错误与追踪关联。

---
_关注模式与决策。不含实现细节或穷举清单。_
