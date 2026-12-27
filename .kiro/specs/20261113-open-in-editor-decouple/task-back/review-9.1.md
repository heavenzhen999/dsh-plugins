---
VERDICT: APPROVED
TASK: 9.1
RC: 0（service-face 全绿；本票文件 typecheck 0 错）
---

# 评审记录（控制器主上下文执行）

评审者：控制器，按 `kiro-review` 协议执行。

## 机械检查

- Tests: PASS（`service-face.spec` 全绿；包级 RC=1 仅 10.1 承接的两文件）
- TBD/TODO grep: CLEAN
- Secrets grep: CLEAN
- Static checks: PASS（lint / fmt:check / check:repo 均 RC=0）
- Boundary: WITHIN（新建 `menu/visible-editors.ts` 落在 `menu/` 面内；`service.ts` 形状未动）
- RED phase: VERIFIED（`impl-9.1.log`）

## 逐点核实

1. **「共用同一份计算」是可机械核验的**：新建 `src/client/components/menu/visible-editors.ts`，导出 `visibleEditorIds` / `defaultEditorId` / `resolveVisibleEditors` / `REMEMBERED_APP_KEY` / `readRememberedApp` / `writeRememberedApp`。三处调用点实测：
   - `open-in-app-menu.tsx:370` → `resolveVisibleEditors(installed ?? [], readRememberedApp())`
   - `workspace-menu/rows.tsx:186` → `resolveVisibleEditors(editors, remembered)`
   - 跨插件服务面渲染的就是 `openInAppMenuSlotMeta` 注册的同一个 `OpenInAppMenu` 组件（服务面形状冻结，未动）
   行集合与默认项由同一函数产出，属构造性相等，不是「两边写得一样」。
2. **顺序正确性**：`visibleEditorIds` 先按名册过滤再交给 `mergeBuiltinEditors`，且**返回值取合并输出**（注释明确指出：若先过滤名册再合并，Qoder 会退回名册末位）。这修正了 7.3/8 里两处各自实现时的顺序隐患。
3. **终端族剔除**：`!TERMINAL_FAMILY.includes(id)`，集合正确。
4. **记忆键统一**：`REMEMBERED_APP_KEY` 只此一处定义，两处菜单改从本模块取；`rows.tsx` 的 `readRememberedEditor` 改为 `readRememberedApp` 的再导出，不再各处重写字面量。
5. **服务面同形**：`service-face.spec` 断言「行集合 = 名册 ∩ 已装（终端族剔除）＋复制行，无任何非名册条目」；「Qoder 行在、vscode 行不在、复制行在末尾」分别覆盖四 props 与 git-worktree 真实调用两种姿势；图标面比对 `headerIcons.slice(0, EXPECTED.length)`。
6. **开关关闭时服务面同形**：`showWorkspaceEditorRows: false` → 只剩复制行（需求 7.2）；并配同挂载姿势的开启对照用例，避免「恒空也过」的空断言。
7. **失败语义未回退**：打开失败保持菜单打开、行内本地化、不写记忆；在飞忽略重复点击。
8. **越界**：`client/index.ts` 的改动是把 `editorRows` 开关透传进菜单组件，属本票「服务面同样受开关约束」的必要接线；`service.ts` 未动。

## FINDINGS

1. （Important，已由实现者标注待裁决，控制器裁定）**开关关闭时服务面只留复制行**。理由：需求 7.2 的原文是「当工作区菜单编辑器行的开关关闭时，`dsh-git-worktree` 弹窗内的打开菜单应当同样不出现编辑器行」——它约束的是**编辑器行**，不是整段菜单。复制行是「复制目录」入口（需求 6.x），与编辑器行开关无关；7.2 的注入门同样只挡编辑器行。故「只留复制行」符合需求原文，判为正确形态，并在 tasks.md 的 9.1 补一句明文，避免后续读者把它当缺口。
2. （Suggestion）`rows.tsx` 保留 `readRememberedEditor` 作为 `readRememberedApp` 的再导出别名，属过渡期便利；若后续无外部消费者可一并去掉。

## SUMMARY

三处菜单的行集合与默认项收敛到同一函数，跨插件服务面与两处菜单构造性同形；开关关闭时服务面按需求 7.2 只挡编辑器行。
