# read-index — 20261113-ui-plus-session-info

控制器一次性整读落盘（2026-11-18；2026-11-20 需求修订后更新）。派子代理时给本路径，勿各自整读。

## requirements.md（73 行）

- 引言 3–5
- 边界上下文 7–11
- 需求 1 模型徽章的展示内容 15–25（1.1–1.7）
- 需求 2 模型信息缺失与异常时的降级 27–33（2.1–2.3）
- 需求 3 显示方式与主会话范围 35–44（3.1–3.6）
- 需求 4 复制模型信息 46–57（4.1–4.8）
- 需求 5 设置面的呈现与文案 59–66（5.1–5.4）
- 需求 6 不再提供 session id 徽章 68–73（6.1–6.2）

## design.md（412 行）

- Overview / Goals / Non-Goals 3–25
- Boundary Commitments 27–61
- Architecture 63–110（边界图 72–102；Technology Stack 103–110）
- File Structure Plan 112–155（Directory 114；Modified 137；Deleted 152）
- System Flows 157–191（徽章渲染 159；复制 177）
- Requirements Traceability 193–224
- Components and Interfaces 226–348（ModelBadge 239；SettingsCard 268；CatalogLookup 277；ProviderDisplay 345）
- Data Models 350–370
- Error Handling 371–383
- Testing Strategy 385–412

## tasks.md

- 1 Foundation 执行期前置与文案面 3–27（1.1 文案三键 / 1.2 测试替身 / 1.3 配置三值化与设置卡模型行）
- 2 Core 取值与拼装 29–48（2.1 目录查表与兜底接线 / 2.2 三段行与两行复制文本）
- 3 Core 徽章渲染 50–68（3.1 样式 / 3.2 组件）
- 4 Integration 接入会话头并下线 session id 70–88（4.1 入口门控 / 4.2 下线）
- 5 Integration 版本与文档口径 90–100
- 6 Validation 包级门禁与仓门禁 102–110
- 7 收尾三票 112 起（7.1 覆盖矩阵 / 7.2 完成断言 / 7.3 证据落盘）
