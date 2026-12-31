import { describe, it, expect } from 'vitest'
import {
  initialNotifications,
  unreadCount,
  markRead,
  markAllRead,
} from '../notification-utils'

describe('notification-utils', () => {
  it('initial set has three unread items', () => {
    const items = initialNotifications()
    expect(items).toHaveLength(4)
    expect(unreadCount(items)).toBe(3)
  })

  it('markRead clears only the target unread flag', () => {
    const items = initialNotifications()
    const next = markRead(items, 2)
    expect(next.find((i) => i.id === 2)?.unread).toBe(false)
    expect(next.find((i) => i.id === 3)?.unread).toBe(true)
    expect(items.find((i) => i.id === 2)?.unread).toBe(true)
  })

  it('markAllRead clears every unread flag', () => {
    expect(unreadCount(markAllRead(initialNotifications()))).toBe(0)
  })
})
