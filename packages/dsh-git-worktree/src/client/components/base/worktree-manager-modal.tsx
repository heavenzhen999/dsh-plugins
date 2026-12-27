/**
 * 管理弹窗（受控纯组件，挂载/卸载由 holder 条件渲染决定）；数据独立 `fetchManage`，不写 `worktreeStore`。
 *
 * @module dsh-git-worktree/client/components/base/worktree-manager-modal
 */
import { useEffect, useMemo, useState } from 'react'
import type { ComponentType, ReactNode } from 'react'
import {
  Button,
  IconCloseOutlineRegular,
  IconCopyOutlineRegular,
  IconRefreshOutlineRegular,
  IconTrashOutlineRegular,
  Input,
  Modal,
  Pill,
  RiskConfirmation,
  Tooltip,
} from '@deepseek-ai/dsh-client-ui-primitives'
import type {
  ManageResult,
  WorktreeAdminRemoveKind,
  WorktreeAdminStatus,
  WorktreeManageItem,
} from '../../../shared/protocol.ts'
import { adminPrune, adminRemoveWorktree, buildRemoveRequest, fetchManage } from '../../behaviors/worktree-api.ts'
import { messageOf } from '@heavenzhen999/dsh-plugin-shared'
import { fmt } from '../../i18n/index.ts'
import css from '../panels/worktree-manager-modal.module.css'

/** 跨 bundle 只能结构类型（禁 import 他包实现）；真源 = `OpenInAppMenu` 的四个字段。 */
export interface OpenInAppMenuLikeProps {
  path: string
  onError?: (message: string) => void
}

/** 消费侧组件类型（与 `openInEditorMenu` 服务面的 `OpenInAppMenu` 结构兼容）。 */
export type OpenInAppMenuLike = ComponentType<OpenInAppMenuLikeProps>

/** 管理弹窗的入参：宿主工作区路径、关闭回调与文案函数。 */
export interface WorktreeManagerModalProps {
  /** 宿主工作区行 path（恰为 git 根才会走到这里——但组件仍需处理 hint/error）。 */
  cwd: string
  onClose(): void
  t(key: string): string
  /** 外部强制刷新计数（可选；holder 持有外部数据变化后递增，用于丢弃缓存）。 */
  refreshNonce?: number
  /** 他包「自建打开菜单」组件；`undefined` / `null` = 对端缺席（或宿主裁掉了该服务）。 */
  OpenInAppMenu?: OpenInAppMenuLike | null
}

type ManageHint = Extract<ManageResult, { kind: 'hint' }>

/** status → tag locale key（5 值；`main` 渲染在 name 行，不出 tag）。 */
export const STATUS_LABEL_KEY: Record<WorktreeAdminStatus, string> = {
  main: 'statusMain',
  residual: 'statusResidual',
  stale: 'statusStale',
  orphan: 'statusOrphan',
  'locked-overlay': 'statusLocked',
}

/** status → 悬浮详细说明 key（常态 null 不进映射表）。 */
export const STATUS_DESC_KEY: Record<WorktreeAdminStatus, string> = {
  main: 'statusDescMain',
  residual: 'statusDescResidual',
  stale: 'statusDescStale',
  orphan: 'statusDescOrphan',
  'locked-overlay': 'statusDescLockedOverlay',
}

type RemoveCopySuffix = 'Managed' | 'External' | 'Orphan' | 'Ghost' | 'Residual'

interface RemoveAction {
  kind: WorktreeAdminRemoveKind
  labelKey: string
  suffix: RemoveCopySuffix
}

/** 动作一律由四维谓词推导（状态枚举不含常态值）；stale 行只走整仓 prune，无行级删除。 */
function removeActionOf(row: WorktreeManageItem): RemoveAction | null {
  if (row.isMain || row.locked) return null // 主 checkout / 锁定：无动作
  if (!row.dirExists && row.inGitLs) return null // stale：只走整仓 prune
  if (!row.dirExists && row.inManifest) return { kind: 'ghost', labelKey: 'rowClearRecord', suffix: 'Ghost' }
  if (!row.dirExists) return null // 无 git、无目录、无记录 → 无动作
  if (!row.inGitLs && row.inManifest) return { kind: 'ghost', labelKey: 'rowClearResidual', suffix: 'Residual' }
  if (!row.inGitLs) return { kind: 'orphan', labelKey: 'rowRemoveOrphan', suffix: 'Orphan' }
  if (row.inManifest) return { kind: 'managed', labelKey: 'rowRemove', suffix: 'Managed' }
  return { kind: 'external', labelKey: 'rowRemoveExternal', suffix: 'External' }
}

/** 行级 state key = canonical path（禁用渲染下标）；DOM 定位 id 仍用过滤后下标，两者不可混用。 */
function rowKeyOf(row: WorktreeManageItem): string {
  return row.path
}

/** 路径显示：repoRoot 内剥前缀相对显示，否则绝对；纯字符串处理，不 import `node:path`（client bundle 无 node 内建）。 */
function displayPathOf(rowPath: string, repoRoot: string | null): string {
  if (repoRoot === null || repoRoot === '') return rowPath
  const base = repoRoot.endsWith('/') ? repoRoot : `${repoRoot}/`
  return rowPath.startsWith(base) ? rowPath.slice(base.length) : rowPath
}

/** 复制绝对路径；clipboard 不可用 / 权限拒绝 → 静默。 */
async function copyPath(path: string): Promise<void> {
  const clip = typeof navigator === 'undefined' ? undefined : navigator.clipboard
  if (clip?.writeText === undefined) return
  try {
    await clip.writeText(path)
  } catch {
    /* 权限拒绝等：静默 */
  }
}

/** 图例 9 条：左列 5 + 右列 4，按列填充由 CSS 决定。 */
function legendEntries(t: (key: string) => string): Array<{ key: string; tag: string; hint: string }> {
  return [
    { key: 'status-main', tag: t('statusMain'), hint: t('statusDescMain') },
    { key: 'status-residual', tag: t('statusResidual'), hint: t('statusDescResidual') },
    { key: 'status-stale', tag: t('statusStale'), hint: t('statusDescStale') },
    { key: 'status-orphan', tag: t('statusOrphan'), hint: t('statusDescOrphan') },
    { key: 'status-locked', tag: t('statusLocked'), hint: t('statusDescLockedOverlay') },
    { key: 'session', tag: fmt(t('sessionBadge'), { n: 'n' }), hint: t('legendSessionHint') },
    { key: 'dsh-dir', tag: t('indicatorDirOn'), hint: t('indicatorDirHint') },
    { key: 'manifest', tag: t('manifestTag'), hint: t('legendManifestHint') },
    { key: 'dirty', tag: t('statusDirty'), hint: t('legendDirtyHint') },
  ]
}

interface RowAction {
  key: string
  label: string
  icon: ReactNode
  disabled?: boolean
  tooltip?: string
  onClick(): void
}

/** worktree 管理弹窗本体：列举、创建与移除的界面。 */
export function WorktreeManagerModal(props: WorktreeManagerModalProps): ReactNode {
  const { cwd, onClose, t, OpenInAppMenu } = props

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [hint, setHint] = useState<ManageHint | null>(null)
  const [rows, setRows] = useState<WorktreeManageItem[]>([])
  const [repoRoot, setRepoRoot] = useState<string | null>(null)
  const [nonce, setNonce] = useState(0)
  const [filter, setFilter] = useState('')

  const [pending, setPending] = useState<{
    row: WorktreeManageItem
    kind: WorktreeAdminRemoveKind
    suffix: RemoveCopySuffix
  } | null>(null)
  const [ack, setAck] = useState(false)
  const [opBusy, setOpBusy] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [opError, setOpError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [rowNotices, setRowNotices] = useState<Record<string, string>>({})

  const busy = loading || opBusy

  const filteredRows = useMemo(() => {
    const needle = filter.trim().toLowerCase()
    return needle === '' ? rows : rows.filter((row) => row.name.toLowerCase().includes(needle))
  }, [rows, filter])

  useEffect(() => {
    let alive = true
    setLoading(true)
    setRowNotices({})
    void fetchManage(cwd, t)
      .then((result) => {
        if (!alive) return
        if (result.kind === 'list') {
          setHint(null)
          setRepoRoot(result.repoRoot)
          setRows(result.rows)
        } else {
          setHint(result)
          setRepoRoot(null)
          setRows([])
        }
        setLoading(false)
      })
      .catch((e: unknown) => {
        if (!alive) return
        setError(messageOf(e))
        setHint(null)
        setRows([])
        setRepoRoot(null)
        setLoading(false)
      })
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cwd, nonce, props.refreshNonce])

  const reload = (): void => {
    setNonce((n) => n + 1)
  }

  const hintText = (h: ManageHint): string => {
    const path = h.cwd
    switch (h.reason) {
      case 'subdir':
        return fmt(t('managerReasonSubdir'), { path })
      case 'bare':
        return fmt(t('managerReasonBare'), { path })
      case 'git-dir':
        return fmt(t('managerReasonGitDir'), { path })
      case 'not-git':
        return fmt(t('managerReasonNotGit'), { path })
    }
  }

  // 删除确认层：pending 打开时外层 `onClose` no-op——一次 Escape 只关内层。
  const handleOuterClose = (): void => {
    if (pending !== null) return
    onClose()
  }

  const openConfirm = (row: WorktreeManageItem, action: RemoveAction): void => {
    setPending({ row, kind: action.kind, suffix: action.suffix })
    setAck(false)
    setDeleteError(null)
  }

  const cancelConfirm = (): void => {
    setPending(null)
    setAck(false)
    setDeleteError(null)
  }

  /** 确认层描述：行名/path/归档数/dirty/owner 警告 + 失败文案（保留确认层可重试）。 */
  const deleteDescription = (p: { row: WorktreeManageItem; suffix: RemoveCopySuffix }): string => {
    const { row } = p
    const lines: string[] = [fmt(t(`deleteDesc${p.suffix}`), { name: row.name, path: row.path })]
    // `sessionCount > 0` 才追加归档说明（旧 host 缺字段按 0 宽容）；不承诺视觉换行。
    if ((row.sessionCount ?? 0) > 0) lines.push(fmt(t('deleteArchiveSessions'), { n: row.sessionCount }))
    if (row.createdBy !== null && row.createdBy !== '') lines.push(fmt(t('deleteOwner'), { owner: row.createdBy }))
    if (row.dirty) lines.push(t('deleteDirtyWarn'))
    if (deleteError !== null) lines.push(deleteError)
    return lines.join('\n')
  }

  const runDelete = async (): Promise<void> => {
    if (pending === null || opBusy) return
    setOpBusy(true)
    try {
      // 行级删除是 path 级清光：只带 `name`，不带 createdBy，host 侧清空该 path 全部绑定记录。
      await adminRemoveWorktree(buildRemoveRequest(cwd, pending.kind, pending.row), t)
      setPending(null)
      setAck(false)
      setDeleteError(null)
      reload()
    } catch (e) {
      setDeleteError(messageOf(e))
    } finally {
      setOpBusy(false)
    }
  }

  /** 整仓失效清理（stale 行 / footer 统一通道）；幂等，不做 RiskConfirmation。 */
  const runPrune = async (): Promise<void> => {
    if (opBusy) return
    setOpBusy(true)
    setOpError(null)
    try {
      const pruned = await adminPrune(cwd, t)
      setNotice(fmt(t('managerPruneDone'), { n: pruned.length }))
      reload()
    } catch (e) {
      setOpError(messageOf(e))
    } finally {
      setOpBusy(false)
    }
  }

  /** stale → 整仓 prune，其余行由 `removeActionOf` 谓词推导；打开方式下拉是 `td.actions` 的第一个子节点，删除按钮最右。 */
  const rowActions = (row: WorktreeManageItem): RowAction[] => {
    const acts: RowAction[] = []
    if (row.status === 'stale') {
      acts.push({
        key: 'prune',
        label: t('rowPrune'),
        icon: <IconRefreshOutlineRegular size={14} />,
        onClick: () => {
          void runPrune()
        },
      })
      return acts
    }
    const action = removeActionOf(row)
    if (action !== null) {
      acts.push({
        key: `remove-${action.kind}`,
        label: t(action.labelKey),
        icon: <IconTrashOutlineRegular size={14} />,
        onClick: () => openConfirm(row, action),
      })
    }
    return acts
  }

  const renderAction = (a: RowAction): ReactNode => {
    // 删除类动作（key = `remove-${kind}`）为红色 icon-only，可访问名必须由 aria-label + title 兜底。
    const isRemove = a.key.startsWith('remove-')
    const button = (
      <Button
        key={a.key}
        type="button"
        variant="ghost"
        size="sm"
        icon={a.icon}
        className={isRemove ? css.dangerIconBtn : undefined}
        disabled={busy || a.disabled === true}
        data-testid={`row-action-${a.key}`}
        aria-label={a.label}
        title={a.tooltip ?? a.label}
        onClick={a.onClick}
      />
    )
    if (a.tooltip !== undefined) {
      return (
        <Tooltip key={`tip-${a.key}`} label={a.tooltip}>
          {button}
        </Tooltip>
      )
    }
    return button
  }

  return (
    <Modal open title={t('managerTitle')} onClose={handleOuterClose} headless className={css.managerModal}>
      <div className={css.manager} role="document" data-testid="manager-dialog" data-dsh-plugin="git-worktree">
        <header className={css.managerHead}>
          <div className={css.managerHeadTop}>
            <h2 className={css.managerTitle} data-testid="manager-title">
              {t('managerTitle')}
            </h2>
            <div className={css.managerFilter}>
              <Input
                data-testid="manager-filter"
                value={filter}
                placeholder={t('managerFilter')}
                aria-label={t('managerFilter')}
                onChange={(e) => {
                  setFilter(e.currentTarget.value)
                }}
              />
            </div>
            <div className={css.managerHeadRight}>
              <button
                type="button"
                className={css.iconBtn}
                data-testid="manager-refresh"
                aria-label={t('managerRefresh')}
                title={t('managerRefresh')}
                onClick={reload}
                disabled={busy}
              >
                <IconRefreshOutlineRegular size={14} />
              </button>
              <button
                type="button"
                className={css.iconBtn}
                data-testid="manager-close"
                aria-label={t('managerClose')}
                title={t('managerClose')}
                onClick={handleOuterClose}
              >
                <IconCloseOutlineRegular size={14} />
              </button>
            </div>
          </div>
          {repoRoot !== null && (
            <div className={css.managerRepoLine}>
              <p className={css.managerRepo} data-testid="manager-repo">
                {repoRoot}
              </p>
              <button
                type="button"
                className={css.copyBtn}
                data-testid="manager-copy-path"
                aria-label={t('managerCopyPath')}
                title={t('managerCopyPath')}
                onClick={() => {
                  void copyPath(repoRoot)
                }}
              >
                <IconCopyOutlineRegular size={12} />
              </button>
            </div>
          )}
        </header>
        <div className={css.managerBody}>
          {notice !== null && (
            <div role="status" data-testid="manager-notice" className={css.notice}>
              {notice}
            </div>
          )}
          {opError !== null && (
            <div role="alert" data-testid="manager-op-error" className={css.opError}>
              {opError}
            </div>
          )}
          {/* 固定高度锚点把「表格 + 全部状态分支」收进同一层（480px）；notice/opError 留在锚点之外。 */}
          <div className={css.managerTableView}>
            {loading && rows.length === 0 && error === null && hint === null && (
              <div data-testid="manager-loading" className={css.managerState}>
                {t('managerLoading')}
              </div>
            )}
            {/* 错误态同样落在锚点层内：外圈占满 480px 居中，内层保留 .opError 告警盒样式。 */}
            {error !== null && (
              <div role="alert" data-testid="manager-error" className={css.managerState}>
                <div className={css.opError}>{error}</div>
              </div>
            )}
            {hint !== null && (
              <div data-testid="manager-non-git" className={css.hintCard} role="note">
                <p className={css.hintTitle}>{t('managerNonGitTitle')}</p>
                <p>{hintText(hint)}</p>
                <Button variant="ghost" size="sm" onClick={handleOuterClose}>
                  {t('managerClose')}
                </Button>
              </div>
            )}
            {rows.length === 0 && !loading && error === null && hint === null && (
              <div data-testid="manager-empty" className={css.managerState}>
                {t('managerEmpty')}
              </div>
            )}
            {rows.length > 0 && filteredRows.length === 0 && (
              <div data-testid="manager-filter-empty" className={css.managerState}>
                {t('managerFilterEmpty')}
              </div>
            )}
            {filteredRows.length > 0 && (
              <div className={css.managerTableScroll}>
                <table className={css.table} aria-label={t('managerTitle')}>
                  <thead>
                    <tr>
                      <th scope="col">{t('colWorktree')}</th>
                      <th scope="col">{t('colStatus')}</th>
                      <th scope="col" className={css.colActions}>
                        {t('colActions')}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRows.map((row, index) => {
                      const acts = rowActions(row)
                      const locked = row.status === 'locked-overlay'
                      const status = row.status
                      // 状态列只出**异常态** tag；main 走 name 行，常态（null）不出。
                      const statusPill =
                        status === null || status === 'main' ? null : (
                          <Pill
                            active
                            className={css.tag}
                            data-testid={`row-status-${index}`}
                            title={t(STATUS_DESC_KEY[status])}
                          >
                            {t(STATUS_LABEL_KEY[status])}
                          </Pill>
                        )
                      const message = rowNotices[rowKeyOf(row)]
                      return (
                        <tr key={rowKeyOf(row)} role="row" data-testid={`row-${index}`}>
                          <td className={css.cellName}>
                            <div className={css.nameLine}>
                              <span className={css.rowName}>{row.name}</span>
                              {/* [主工作区] 在 name 行；Session: n 包成 tag；[已带回] 由状态列 [Manifest] 存在性 tag 承载。 */}
                              {row.isMain && (
                                <Pill
                                  active
                                  className={css.tag}
                                  title={t('statusDescMain')}
                                  data-testid={`row-main-${index}`}
                                >
                                  {t('statusMain')}
                                </Pill>
                              )}
                              {row.sessionCount > 0 && (
                                <Pill
                                  active
                                  className={`${css.tag} ${css.sessionBadge}`}
                                  data-testid={`row-session-${index}`}
                                >
                                  {fmt(t('sessionBadge'), { n: row.sessionCount })}
                                </Pill>
                              )}
                            </div>
                            <div className={css.pathLine}>
                              <span className={css.cellPath} data-testid={`row-path-${index}`}>
                                {displayPathOf(row.path, repoRoot)}
                              </span>
                              <button
                                type="button"
                                className={css.copyBtn}
                                data-testid={`row-copy-${index}`}
                                aria-label={t('managerCopyPath')}
                                title={t('managerCopyPath')}
                                onClick={() => {
                                  void copyPath(row.path)
                                }}
                              >
                                <IconCopyOutlineRegular size={12} />
                              </button>
                            </div>
                            {message !== undefined && (
                              <div role="alert" className={css.rowError} data-testid={`row-error-${index}`}>
                                {message}
                              </div>
                            )}
                          </td>
                          <td>
                            {/* 状态列一律 DSH chip 款 tag，
     顺序 = 状态 tag → [Dsh] → [Manifest]（纯存在性，不上屏 state）→ 橙 [有改动]；
     每枚 tag 保留 title（无鼠标环境可读），锁定态另挂 Tooltip 提示先 unlock。 */}
                            <span className={css.indicators}>
                              {statusPill === null ? null : locked ? (
                                <Tooltip label={t('statusLockedHint')}>{statusPill}</Tooltip>
                              ) : (
                                statusPill
                              )}
                              {row.dirExists && (
                                <Pill
                                  active
                                  className={css.tag}
                                  title={t('indicatorDirHint')}
                                  data-testid={`row-dsh-${index}`}
                                >
                                  {t('indicatorDirOn')}
                                </Pill>
                              )}
                              {row.inManifest && (
                                <Pill
                                  active
                                  className={css.tag}
                                  title={t('indicatorRecordHint')}
                                  data-testid={`row-manifest-${index}`}
                                >
                                  {t('manifestTag')}
                                </Pill>
                              )}
                              {row.dirty && (
                                <Pill
                                  active
                                  className={`${css.tag} ${css.tagDirty}`}
                                  title={t('legendDirtyHint')}
                                  data-testid={`row-dirty-${index}`}
                                >
                                  {t('statusDirty')}
                                </Pill>
                              )}
                            </span>
                          </td>
                          <td className={css.actions}>
                            <div className={css.openSlot} data-testid={`row-open-${index}`}>
                              {row.dirExists ? (
                                OpenInAppMenu === undefined || OpenInAppMenu === null ? null : (
                                  <OpenInAppMenu
                                    path={row.path}
                                    // 不传 `showCopyPath`：契约缺省即渲染复制行。
                                    onError={(errorText) => {
                                      // 行级事件 → 行内 role=alert（与旧桥失败同一落点；不弹硬错、不产生 unhandled rejection）。
                                      setRowNotices((prev) => ({
                                        ...prev,
                                        [rowKeyOf(row)]: fmt(t('managerOpenInAppFailed'), { reason: errorText }),
                                      }))
                                    }}
                                  />
                                )
                              ) : (
                                // 容器层承担禁用 UX：路径不可用 → 本地禁用按钮，不给跨插件组件加 props。
                                <button
                                  type="button"
                                  className={css.openTrigger}
                                  disabled
                                  title={t('managerOpenInAppMissing')}
                                >
                                  {t('managerOpenInApp')}
                                </button>
                              )}
                            </div>
                            {acts.map(renderAction)}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
          {/* 图例贴 .managerBody 末尾、表格之下；9 条按列填充（左 5 状态 + 右 4 指示/Session）。 */}
          {filteredRows.length > 0 && (
            <div className={css.legend} role="note" data-testid="manager-legend">
              {legendEntries(t).map((entry) => (
                <span key={entry.key} className={css.legendItem} data-testid="manager-legend-item">
                  {`[${entry.tag}]`}：{entry.hint}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* 删除确认（内层 Modal；外层 onClose 在 pending 时 no-op —— 嵌套 Escape 守卫） */}
      {pending !== null && (
        <RiskConfirmation
          open
          title={t('deleteTitle')}
          description={deleteDescription(pending)}
          acknowledgeLabel={t(`deleteAck${pending.suffix}`)}
          cancelLabel={t('cancel')}
          closeLabel={t('close')}
          confirmLabel={t('deleteConfirm')}
          acknowledged={ack}
          disabled={opBusy}
          onAcknowledgedChange={setAck}
          onCancel={cancelConfirm}
          onConfirm={() => {
            void runDelete()
          }}
        />
      )}
    </Modal>
  )
}
