# read-index · 20261113-cost-panel-usage-channels

## design.md 节标题（行号）
1:# 设计文档
3:## Overview
11:### Goals
18:### Non-Goals
26:## Boundary Commitments
28:### This Spec Owns
36:### Out of Boundary
44:### Allowed Dependencies
51:### Revalidation Triggers
59:## Architecture
61:### Existing Architecture Analysis
73:### Architecture Pattern & Boundary Map
101:### Technology Stack
111:## File Structure Plan
113:### Directory Structure
146:### New Files
153:### Modified Files
164:## System Flows
166:### Open Design 两跳取数
197:### 窗口判定与降级
215:## Requirements Traceability
257:## Components and Interfaces
268:### behaviors
270:#### AMR 配置读取
320:#### Command Code 适配器
358:#### Open Design 适配器
401:#### 凭据解析链第三级
435:#### 通道类别常量
457:#### 设置卡类别判定
469:## Data Models
471:### Domain Model
478:### Logical Data Model
493:### Data Contracts & Integration
515:## Error Handling
517:### Error Strategy
521:### Error Categories and Responses
538:### Monitoring
542:## Testing Strategy
544:### 单元测试
552:### 集成测试
558:### UI 测试
563:### 回归与门禁
569:## Security Considerations
576:## Open Questions / Risks

## requirements.md 节标题（行号）
1:# 需求文档
3:## 引言
9:## 边界上下文
15:## 需求
17:### 需求 1：面板出现两条新额度通道
21:#### 验收标准
28:### 需求 2：Command Code 窗口额度的取数与展示
32:#### 验收标准
43:### 需求 3：Open Design 本地凭据来源
47:#### 验收标准
56:### 需求 4：Open Design 窗口额度的取数与展示
60:#### 验收标准
71:### 需求 5：降级与凭据保密
75:#### 验收标准
82:### 需求 6：设置面与展示口径一致
86:#### 验收标准
92:### 需求 7：口径登记与工程约束
96:#### 验收标准
