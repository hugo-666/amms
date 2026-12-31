import type { NotificationCategory } from './notification'

export interface WorkbenchTodoItem {
  id: string
  title: string
  dueAt?: string
  done?: boolean
}

export interface WorkbenchFlowItem {
  id: string
  title: string
  status: string
  updatedAt?: string
}

export interface WorkbenchWarningItem {
  id: string
  title: string
  level: 'low' | 'medium' | 'high'
  createdAt?: string
}

export interface WorkbenchNoticeItem {
  id: string
  title: string
  category?: NotificationCategory
  publishedAt?: string
}

/** Aggregated first-screen payload returned by `GET /workbench/summary`. */
export interface WorkbenchSummary {
  todo: WorkbenchTodoItem[]
  flows: WorkbenchFlowItem[]
  warnings: WorkbenchWarningItem[]
  notices: WorkbenchNoticeItem[]
}
