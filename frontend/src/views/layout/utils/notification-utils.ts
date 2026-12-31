export type NotificationCategory = 'system' | 'notice' | 'todo'

export interface NotificationItem {
  id: number
  category: NotificationCategory
  title: string
  time: string
  unread: boolean
}

// Seeded from the workbench widgets: announcements (system / notice) and the todo task.
export const initialNotifications = (): NotificationItem[] => [
  { id: 1, category: 'system', title: 'notice.items.maintenance', time: '2026-12-31 09:00', unread: true },
  { id: 2, category: 'notice', title: 'notice.items.release', time: '2026-12-30 10:00', unread: true },
  { id: 3, category: 'todo', title: 'notice.items.todoAssessment', time: '2026-12-22 12:53', unread: true },
  { id: 4, category: 'system', title: 'notice.items.maintenanceDone', time: '2026-12-15 10:00', unread: false },
]

export const unreadCount = (items: NotificationItem[]): number =>
  items.filter((item) => item.unread).length

export const markRead = (items: NotificationItem[], id: number): NotificationItem[] =>
  items.map((item) => (item.id === id ? { ...item, unread: false } : item))

export const markAllRead = (items: NotificationItem[]): NotificationItem[] =>
  items.map((item) => (item.unread ? { ...item, unread: false } : item))
