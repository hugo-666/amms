// Self-contained types for workbench cards, avoiding a reverse dependency on the parent page.

export type WidgetSize = 'small' | 'medium' | 'large'
export type WidgetCategory = 'business' | 'personal'

export interface WidgetItem {
  key: string
  name: string
  icon: string
  size: WidgetSize
  category: WidgetCategory
}
