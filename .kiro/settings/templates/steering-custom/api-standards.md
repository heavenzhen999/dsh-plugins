# API 规范

[目的：在命名、结构、认证、版本与错误方面保持一致的 API 模式]

## 理念
- 优先采用可预测、面向资源的设计
- 契约明确；尽量减少破坏性变更
- 默认安全（认证先行、最小权限）

## 端点模式
```
/{version}/{resource}[/{id}][/{sub-resource}]
```
示例：
- `/api/v1/users`
- `/api/v1/users/:id`
- `/api/v1/users/:id/posts`

HTTP 动词：
- GET（读取、安全、幂等）
- POST（创建）
- PUT/PATCH（更新）
- DELETE（删除、幂等）

## 请求/响应

请求（典型）：
```json
{ "data": { ... }, "metadata": { "requestId": "..." } }
```

成功：
```json
{ "data": { ... }, "meta": { "timestamp": "...", "version": "..." } }
```

错误：
```json
{ "error": { "code": "ERROR_CODE", "message": "...", "field": "optional" } }
```
（规则见 error-handling。）

## 状态码（模式）
- 2xx：成功（200 读取、201 创建、204 删除）
- 4xx：客户端问题（400 校验、401/403 认证、404 缺失）
- 5xx：服务端问题（500 通用、503 不可用）
选择最能反映结果的状态码。

## 认证
- 凭证放在标准位置
```
Authorization: Bearer {token}
```
- 在业务逻辑之前拒绝未认证请求

## 版本管理
- 通过 URL/请求头/媒体类型做版本
- 破坏性变更 → 新版本
- 非破坏性 → 同版本
- 提供弃用窗口与通知

## 分页/过滤（如适用）
- 分页：`page`、`pageSize` 或基于游标
- 过滤：显式查询参数
- 排序：`sort=field:asc|desc`
在 `meta` 中返回分页元数据。

---
_关注模式与决策，而非端点清单。_
