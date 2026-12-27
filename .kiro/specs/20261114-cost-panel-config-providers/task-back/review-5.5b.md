---
VERDICT: APPROVED
TASK: 5.5
RC: 0
EVIDENCE: task-back/review-5.5.md（上一轮 APPROVED + 3 条非阻塞）+ 本文件
---

## 结论摘要

- 上一轮三条非阻塞已按控制器要求全部处理：
  - S1 弹层宽度 360 → **480**（设计稿 `add-instance.html:13`；360 是凭据弹层的宽度，属抄错源）。控制器已 grep 确认 `add-provider-dialog.module.css:25` 为 `width: 480px`。
  - S2 props 向 design 终态收敛：`{ providers?, kinds?, t, onConfirm?, onCancel }`，`onClose` → `onCancel` 同步。控制器已确认 `AddProviderDialogProps` 声明与注释写明「本票不消费、6.1 接线」。
  - S3 新增行接上 `disabled`，新增 A4 用例，M5/M6 变异均转红（实现者证据）。
- 控制器实测六条门禁：TC / TEST（1252）/ BUILD / LINT / FMT / REPO 全 RC=0。
- 上一轮已判成立的四条判别力（新增行末位、空态、受控开关、占位弹窗非空壳）与本轮改动无冲突。

## 证据明细

- 宽度：`add-provider-dialog.module.css:25` `width: 480px`，注释同步为设计稿行号 13。
- props：`add-provider-dialog.tsx:35` 起的 `AddProviderDialogProps`，字段名与 design.md 契约一致，未消费字段均标注归属 6.1。
- 边界：改动限于 `src/client/components/settings/**` + 对应测试。
