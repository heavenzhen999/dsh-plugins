import { describe, expect, it } from 'vitest'
import { en, zh } from '../../../src/client/i18n/index.ts'

describe('locales', () => {
  it('zh and en have identical key sets', () => {
    const zhKeys = Object.keys(zh).sort()
    const enKeys = Object.keys(en).sort()
    expect(zhKeys).toEqual(enKeys)
  })

  it('no empty string values in zh', () => {
    for (const [key, value] of Object.entries(zh)) {
      expect(value, `zh.${key} should not be empty`).not.toBe('')
    }
  })

  it('no empty string values in en', () => {
    for (const [key, value] of Object.entries(en)) {
      expect(value, `en.${key} should not be empty`).not.toBe('')
    }
  })

  const NEW_KEYS = [
    'worktreeModeLabel',
    'localModeLabel',
    'reuse',
    'createNew',
    'createAuto',
    'createPlaceholder',
    'reusePlaceholder',
    'noReusable',
    'baseBranchLabel',
    'basePlaceholder',
    'basePlaceholderWithName',
    'noBranches',
    'branchCheckedOut',
    'menuWorktreeManage',
    'menuForkNew',
    'menuForkCurrent',
    'errorForkFailed',
    'errorForkNoWorkspace',
    'errorActivateFailed',
    'reuseSearchPlaceholder',
    'baseSearchPlaceholder',
    'errorAdminInUse',
    'errorAdminNotOwner',
    'errorAdminNeedsForce',
    'errorAdminInvalidName',
    'errorAdminInvalidInput',
    'managerTitle',
    'managerLoading',
    'managerRefresh',
    'managerClose',
    'managerEmpty',
    'managerNonGitTitle',
    'managerReasonSubdir',
    'managerReasonBare',
    'managerReasonGitDir',
    'managerReasonNotGit',
    'managerPruneDone',
    'rowRemove',
    'rowRemoveExternal',
    'rowRemoveOrphan',
    'rowClearRecord',
    'rowClearResidual',
    'rowPrune',
    'statusMain',
    'statusResidual',
    'statusStale',
    'statusOrphan',
    'statusLocked',
    'statusDirty',
    'statusLockedHint',
    'deleteTitle',
    'deleteAckManaged',
    'deleteAckExternal',
    'deleteAckOrphan',
    'deleteAckGhost',
    'deleteAckResidual',
    'deleteDescManaged',
    'deleteDescExternal',
    'deleteDescOrphan',
    'deleteDescGhost',
    'deleteDescResidual',
    'deleteDirtyWarn',
    'deleteOwner',
    'cancel',
    'close',
    'deleteConfirm',
    'statusDescMain',
    'statusDescResidual',
    'statusDescStale',
    'statusDescOrphan',
    'statusDescLockedOverlay',
    'indicatorDirOn',
    'indicatorRecordOn',
    'indicatorDirHint',
    'indicatorRecordHint',
    'sessionBadge',
    'manifestTag',
    'legendManifestHint',
    'legendDirtyHint',
    'legendSessionHint',
    'deleteArchiveSessions',
    'colWorktree',
    'colStatus',
    'colActions',
    'managerFilter',
    'managerFilterEmpty',
    'managerCopyPath',
    'managerOpenInApp',
    'managerOpenInAppMissing',
    'managerOpenInAppFailed',
    'settings.title',
    'settings.description',
    'settings.showSessionBadge.label',
    'settings.showSessionBadge.description',
    'settings.showForkEntries.label',
    'settings.showForkEntries.description',
    'settings.forkInherit.label',
    'settings.forkInherit.description',
    'settings.showArmingPanel.label',
    'settings.showArmingPanel.description',
    'settings.showWorkspaceMenuRow.label',
    'settings.showWorkspaceMenuRow.description',
    // 壳 chrome 键由 shared 通用层 SHELL_TEXT 自持，本包字典不得再持有保存/放弃类历史键。
    'badgeCopyName',
    'badgeCopyDone',
    'badgeCopyFailed',
    // open-in-editor run 失败 9 码 → 本地化文案键（逐字镜像上游，只读比对）
    'error.loopback-denied',
    'error.body-invalid',
    'error.missing-fields',
    'error.dir-missing',
    'error.custom-empty',
    'error.entry-not-found',
    'error.command-not-found',
    'error.spawn-failed',
    'error.launch-failed',
  ] as const

  /** 9 个 `error.<code>` 键的字面量真源副本（上游 `dsh-open-in-editor` locales；只读镜像）。 */
  const OIE_ERROR_MIRROR: Record<string, [string, string]> = {
    'error.loopback-denied': ['仅允许本机请求', 'Local requests only'],
    'error.body-invalid': ['请求体无效', 'Invalid request body'],
    'error.missing-fields': ['缺少必要字段', 'Missing required fields'],
    'error.dir-missing': ['工作区目录不存在', 'Workspace directory not found'],
    'error.custom-empty': ['该条目的命令为空', 'The entry command is empty'],
    'error.entry-not-found': ['未找到该自定义命令条目', 'Custom command entry not found'],
    'error.command-not-found': ['未找到可执行文件', 'Executable not found'],
    'error.spawn-failed': ['启动进程失败', 'Failed to start the process'],
    'error.launch-failed': ['启动失败', 'Launch failed'],
  }

  it('返修轮 2 tag 文案：indicatorDirOn 收成 Dsh、manifestTag 收成纯存在性 Manifest（zh/en 同）', () => {
    expect(zh.indicatorDirOn).toBe('Dsh')
    expect(en.indicatorDirOn).toBe('Dsh')
    expect(zh.manifestTag).toBe('Manifest')
    expect(en.manifestTag).toBe('Manifest')
    expect(zh.legendManifestHint).not.toBe('')
    expect(en.legendManifestHint).not.toBe('')
  })

  it('has all new v2 keys in both locales', () => {
    for (const key of NEW_KEYS) {
      expect(zh, `zh.${key} should exist`).toHaveProperty(key)
      expect(en, `en.${key} should exist`).toHaveProperty(key)
    }
  })

  it('reusePlaceholder wording signals blank = create new in both locales', () => {
    expect(zh.reusePlaceholder).toContain('留空')
    expect(zh.reusePlaceholder).toContain('新建')
    expect(en.reusePlaceholder.toLowerCase()).toContain('blank')
    expect(en.reusePlaceholder.toLowerCase()).toContain('create new')
  })

  it('v0.9.0（05 模块）：9 个 error.<code> 键逐字镜像上游 open-in-editor 文案（zh/en；error.unknown 不复用）', () => {
    expect(Object.keys(OIE_ERROR_MIRROR)).toHaveLength(9)
    for (const [key, [zhText, enText]] of Object.entries(OIE_ERROR_MIRROR)) {
      expect(zh[key as keyof typeof zh], `zh.${key}`).toBe(zhText)
      expect(en[key as keyof typeof en], `en.${key}`).toBe(enText)
    }
    expect(zh['error.unknown']).toBe('未知错误')
    expect(en['error.unknown']).toBe('Unknown error')
  })

  const FORK_ENTRY_MIRROR: Record<string, [string, string]> = {
    menuForkNew: ['分叉新会话', 'Fork to new session'],
    menuForkCurrent: ['分叉会话', 'Fork session'],
    errorForkFailed: [
      '分叉未能完成，请到会话列表确认是否已创建子会话。',
      'Fork did not complete. Check the session list to see whether a child session was created.',
    ],
    errorForkNoWorkspace: [
      '找不到当前会话所属的工作区，无法创建新会话。',
      'Cannot find the workspace of the current session, so no new session can be created.',
    ],
    errorActivateFailed: [
      '新会话已创建，但 worktree 绑定失败；可在该会话中执行 /worktree mode-on reuse <name> <path> 手动绑定。',
      'The new session was created, but binding the worktree failed. Run /worktree mode-on reuse <name> <path> in that session to bind it manually.',
    ],
  }

  it('v0.11.0（06 模块）：分叉入口 5 键 zh/en 逐字落盘（两行菜单 + 三种失败文案）', () => {
    expect(Object.keys(FORK_ENTRY_MIRROR)).toHaveLength(5)
    for (const [key, [zhText, enText]] of Object.entries(FORK_ENTRY_MIRROR)) {
      expect(zh[key as keyof typeof zh], `zh.${key}`).toBe(zhText)
      expect(en[key as keyof typeof en], `en.${key}`).toBe(enText)
    }
  })

  const FORK_NOTICE_MIRROR: Record<string, [string, string]> = {
    forkNewSessionNotice: [
      '已在该 worktree「{name}」上以复用模式开启新会话。',
      'Opened a new session on the worktree "{name}" in reuse mode.',
    ],
  }

  it('v0.11.0（分叉新会话确认）：forkNewSessionNotice 逐字落盘且带 {name} 占位符', () => {
    expect(Object.keys(FORK_NOTICE_MIRROR)).toHaveLength(1)
    for (const [key, [zhText, enText]] of Object.entries(FORK_NOTICE_MIRROR)) {
      expect(zh[key as keyof typeof zh], `zh.${key}`).toBe(zhText)
      expect(en[key as keyof typeof en], `en.${key}`).toBe(enText)
    }
    expect(FORK_NOTICE_MIRROR['forkNewSessionNotice']![0]).toContain('{name}')
    expect(FORK_NOTICE_MIRROR['forkNewSessionNotice']![1]).toContain('{name}')
  })

  const BADGE_COPY_MIRROR: Record<string, [string, string]> = {
    badgeCopyName: ['复制 worktree 名称', 'Copy worktree name'],
    badgeCopyDone: ['已复制', 'Copied'],
    badgeCopyFailed: ['复制失败', 'Copy failed'],
  }

  it('v0.12.0：徽章复制 3 键 zh/en 逐字落盘且均不带 {name}', () => {
    expect(Object.keys(BADGE_COPY_MIRROR)).toHaveLength(3)
    for (const [key, [zhText, enText]] of Object.entries(BADGE_COPY_MIRROR)) {
      expect(zh[key as keyof typeof zh], `zh.${key}`).toBe(zhText)
      expect(en[key as keyof typeof en], `en.${key}`).toBe(enText)
      expect(zhText, `${key} 不带 {name}`).not.toContain('{name}')
      expect(enText, `${key} 不带 {name}`).not.toContain('{name}')
    }
  })
})
