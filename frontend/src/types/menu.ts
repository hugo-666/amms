/** Menu tree DTO returned by `GET /menus`. */

export interface MenuItemDto {
  key: string
  title: string
  /** i18n key under the `menu` namespace; falls back to `title` */
  i18nKey?: string
  icon?: string
  path: string
  /** View component path, resolved through the frontend component map */
  component?: string
  module?: string
  hidden?: boolean
  children?: MenuItemDto[]
}
