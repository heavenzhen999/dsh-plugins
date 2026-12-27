/**
 * 共享组件 `SettingRow` 的**哈希类名**映射；视觉真源在 shared 自身的 `components/setting-row.module.css`（`SettingRow`）。
 *
 * @module dsh-plugin-shared/client/components/base/classes
 */
import rowCss from './setting-row.module.css'

/** SettingRow：左文案 + 右控件的一行。 */
export const row: string = rowCss.row
/** SettingRow：文案槽（label + desc）。 */
export const rowText: string = rowCss.rowText
/** SettingRow：`onClick` 存在时附加（整行文案可点）。 */
export const rowTextClickable: string = rowCss.rowTextClickable
/** SettingRow：label。 */
export const title: string = rowCss.title
/** SettingRow：desc。 */
export const desc: string = rowCss.desc
/** SettingRow：行内写入反馈文字（`saved` / `error` 共用基类）。 */
export const status: string = rowCss.status
/** SettingRow：写入成功「已更新」。 */
export const statusSaved: string = rowCss.statusSaved
/** SettingRow：写入失败「更新失败」。 */
export const statusError: string = rowCss.statusError
