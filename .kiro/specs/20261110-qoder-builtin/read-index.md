# read-index · 20261110-qoder-builtin

## brief.md
1:# Brief: 20261110-qoder-builtin
3:## Problem
7:## Current State
15:## Desired Outcome
22:## Approach
32:## Scope
37:## Boundary Candidates
44:## Out of Boundary
51:## Upstream / Downstream
56:## Existing Spec Touchpoints
61:## Constraints

## requirements.md
1:# 需求文档
3:## 引言
7:## 边界上下文
13:## 需求
15:### 需求 1：Qoder 的识别与位置替代
26:### 需求 2：两个菜单的呈现
37:### 需求 3：打开与失败反馈
49:### 需求 4：复制工作区绝对路径
60:### 需求 5：默认选择与记忆
70:### 需求 6：跨插件一致

## design.md
1:# 设计文档
3:## 概览
11:### Goals
18:### Non-Goals
25:## 边界承诺
27:### This Spec Owns
35:### Out of Boundary
43:### Allowed Dependencies
52:### Revalidation Triggers
60:## 架构
62:### Existing Architecture Analysis
66:### Architecture Pattern & Boundary Map
89:### Technology Stack
99:## 文件结构计划
101:### Directory Structure
123:### Modified Files
133:## 系统流程
162:## 需求可追溯性
188:## 组件与接口
190:### host 域
257:### client 域
281:### 使用点（摘要级）
289:## 数据模型
311:## 错误处理
323:## 测试策略

## research.md
1:# 调研与设计决策
3:## 概要
12:## 调研日志
14:### 官方 open-in-app 的扩展面
21:### 本包探测与启动的既有能力
28:### HTTP 路由形态
35:### 两个菜单的结构与共用面
42:### 测试布局
48:## 架构模式评估
56:## 设计决策
58:### 决策：探测判据为 PATH 上的 `qoder`
67:### 决策：启动走独立路由而非复用 /run
74:### 决策：合并层是 client 侧纯函数
80:### 决策：不新增错误码
86:### 决策：vscode 行的隐藏只在可见层
92:### 决策：工作区行复制行是新增行类型
97:## 风险与缓解
105:## 参考资料

## tasks.md
1:# 实现计划
3:## 任务清单

