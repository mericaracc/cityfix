import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { expect, test, vi } from 'vitest'
import { getNotifications, markNotificationsRead } from '../api'
import { LanguageProvider } from '../i18n/LanguageProvider'
import NotificationBell from './NotificationBell'

vi.mock('../api', () => ({ getNotifications: vi.fn(), markNotificationsRead: vi.fn() }))

test('opening a resident inbox leaves messages unread until explicitly marked', async () => {
  const item = {
    id: 'a1', title: 'Alert', status: 'alert' as const, note: 'Tram update',
    at: new Date().toISOString(), code: '', read: false,
  }
  vi.mocked(getNotifications).mockResolvedValue({ notifications: [item], unread: 1 })
  vi.mocked(markNotificationsRead).mockResolvedValue({ unread: 0 })
  render(<MemoryRouter><LanguageProvider><NotificationBell /></LanguageProvider></MemoryRouter>)
  fireEvent.click(await screen.findByRole('button', { name: 'Notifications, 1 unread' }))
  await screen.findByText('Tram update')
  expect(markNotificationsRead).not.toHaveBeenCalled()
  vi.mocked(getNotifications).mockResolvedValue({ notifications: [{ ...item, read: true }], unread: 0 })
  fireEvent.click(screen.getByRole('button', { name: 'Mark all as read' }))
  await screen.findByRole('button', { name: 'Notifications, 0 unread' })
  expect(markNotificationsRead).toHaveBeenCalledTimes(1)
  expect(screen.queryByText('Mark all as read')).toBeNull()
})
