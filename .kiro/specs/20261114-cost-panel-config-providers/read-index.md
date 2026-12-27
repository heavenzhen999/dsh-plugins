# read-index · 20261114-cost-panel-config-providers

## design.md 节标题（行号）
3:## Overview
7:### Goals
14:### Non-Goals
20:## Boundary Commitments
22:### This Spec Owns
31:### Out of Boundary
37:### Allowed Dependencies
44:### Revalidation Triggers
50:## Architecture
52:### Existing Architecture Analysis
59:### Architecture Pattern & Boundary Map
70:### Technology Stack
74:## File Structure Plan
76:### Directory Structure
80:### New Files
94:### Modified Files
114:## System Flows
116:### 新增实例
124:### 损坏态判定
131:### 刷新一致性
135:## Requirements Traceability
147:## Components and Interfaces
149:### 配置数据（shared/config.ts + behaviors/config.ts）
155:### 凭据解析（behaviors/credentials.ts）
159:### 设置卡（client/settings）
165:### 显示面（client/panels）
172:### 接口契约（shared/protocol.ts + routes）
178:## Data Models
180:### Domain Model
184:### Logical Data Model
195:## 界面原型
199:### 原型范围与画板清单
213:### 标准增量（已在 Design 阶段落定）
221:### 效果 A：实例列表
243:### 效果 B：新增弹窗
259:### 效果 C：Sidebar 两列卡
275:### 效果 D：实例详情弹窗
291:### 效果 E：损坏态实例卡
302:### 文案键（i18n）
306:### 落稿顺序（本阶段已执行完毕）
312:## Error Handling
314:### Error Strategy
318:### Error Categories and Responses
328:## Testing Strategy
335:## Security Considerations
341:## Open Questions / Risks

## requirements.md 节标题（行号）
3:## 引言
7:## 边界上下文
13:## 需求
15:### 需求 1：新增 Config Provider 实例
18:#### 验收标准
25:### 需求 2：多实例并存与独立配置
28:#### 验收标准
35:### 需求 3：实例的删除
38:#### 验收标准
43:### 需求 4：源 provider 消失后的损坏态
46:#### 验收标准
53:### 需求 5：Sidebar 常驻卡片
56:#### 验收标准
63:### 需求 6：实例详情弹窗
66:#### 验收标准
72:### 需求 7：显示口径与刷新一致性
75:#### 验收标准
