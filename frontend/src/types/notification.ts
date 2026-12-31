import type { PageQuery } from './api'

export type NotificationCategory = 'system' | 'notice' | 'todo'

export interface NotificationDto {
  id: string
  category: NotificationCategory
  title: string
  content?: string
  read: boolean
  createdAt: string
  link?: string
}

export interface NotificationQuery extends PageQuery {
  status?: 'unread' | 'read'
}
