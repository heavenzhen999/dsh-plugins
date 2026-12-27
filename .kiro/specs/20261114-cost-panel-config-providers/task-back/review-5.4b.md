---
VERDICT: APPROVED
TASK: 5.4
RC: 0
EVIDENCE: task-back/review-5.4.md（上一轮驳回）+ 本文件
---

## 结论摘要

- F1（`commitRename` 缺 `locked` 守卫）已修：守卫在 `config-provider-card.tsx` 的 `commitRename` 首行，注释写明「损坏态不落库不能只靠进不去编辑态，还要拦住已进去的那条时序」。实现者新用例 C24 覆盖「编辑中输入 → 转损坏 → blur 零写」，并反向自证不损坏仍提交；删守卫（M10）→ C24 单红。
- F2（首行与注释/设计稿不符）已按**设计稿为准**修实现：`design/cost-panel-sidebar/settings.html:178-184` 的 `.is-broken` 卡 `.inst-head` 只有 `.badge-broken` + `.inst-name` + 删除，**无 `.dot` / `.tag` / `.pencil`**；`:76-78` 名字转 muted。控制器已亲自核对这两段 HTML，行号属实。
- 控制器实测六条门禁：TC / TEST（1248）/ BUILD / LINT / FMT / REPO 全 RC=0。
- 上一轮已判成立的五项重点（判定唯一依据、恰一个可用操作、内部控件全禁用、余额位不伪造、不落库常规路径）本轮未回退。

## 证据明细

- 守卫代码位置与形态：`commitRename` 首行 `if (locked) { setEditing(false); return }`，随后才是同值短路与 `onRename`。
- 设计稿核对：`settings.html:178-184`（损坏卡结构）、`:76-78`（muted 规则）——控制器逐行读过，与实现者陈述一致。
- 未处理项：FYI（`api.ts:310` 把候选缺席折成 `[]` 使「未知态」不可达）不属本票范围。
