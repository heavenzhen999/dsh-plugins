# 认证与授权规范

[目的：统一认证模型、令牌/会话生命周期、权限检查与安全]

## 理念
- 明确区分：认证（是谁）与授权（能做什么）
- 默认安全：最小权限、失败即拒绝、短生命周期令牌
- 兼顾体验：高风险处增加摩擦，其余处保持顺畅

## 认证

### 方式（选择 + 理由）
- 选项：JWT、Session、OAuth2、混合
- 选择：[本项目方式]，因为[理由]

### 流程（高层）
```
1) User proves identity (credentials or provider)
2) Server verifies and issues token/session
3) Client sends token per request
4) Server verifies token and proceeds
```

### 令牌/会话生命周期
- 存储：httpOnly cookie 或 Authorization 请求头
- 过期：短期访问令牌，较长刷新（若使用）
- 刷新：轮换令牌；尊重撤销
- 撤销：登出/泄露时列入黑名单或轮换

### 安全模式
- 强制 TLS；能避免时绝不把令牌暴露给 JS
- 将令牌绑定到受众/签发方；仅包含最小声明
- 敏感操作考虑设备绑定与 IP/风险检查

## 授权

### 权限模型
- 选择一种：RBAC / ABAC / 基于归属 / 混合
- 集中定义角色/属性；避免在代码库中硬编码

### 检查（在哪执行）
- 路由/中间件：粗粒度门禁
- 领域/服务：细粒度决策
- UI：条件渲染（不承担安全职责）

示例模式：
```typescript
requirePermission('resource:action'); // route
if (!user.can('resource:action')) throw ForbiddenError(); // domain
```

### 归属
- 模式：所有者或特权角色可操作
- 在变更前于实体边界校验

## 密码与 MFA
- 密码：强策略、哈希存储（bcrypt/argon2）、绝不明文
- 重置：限时令牌、一次性、通知用户
- MFA：高风险操作要求升级认证（按策略驱动）

## API 间认证
- 使用 API key 或 OAuth 客户端凭证
- 最小化密钥范围；轮换并审计使用
- 按身份（用户/密钥）限流

---
_关注模式与决策。不含特定库的代码。_
