
import type { } from 'react'

interface ReminderPreferences {
  enabled: boolean
  dailyReminder: boolean
  reminderTime: string
}

const STORAGE_KEY = 'tinyquest-notifications'
const LAST_REMINDER_KEY = 'tinyquest-last-reminder'

export const requestNotificationPermission = async (): Promise<boolean> => {
  if (!('Notification' in window)) return false

  if (Notification.permission === 'granted') return true
  if (Notification.permission === 'denied') return false

  const permission = await Notification.requestPermission()
  return permission === 'granted'
}

export const showTestNotification = async (): Promise<boolean> => {
  const allowed = await requestNotificationPermission()

  if (!allowed) return false

  new Notification('TinyQuest 🔔', {
    body: 'Your learning journey is waiting! Time for a new challenge.',
  })

  return true
}

const getTodayKey = () => {
  const now = new Date()

  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

export const checkDailyReminder = () => {
  if (!('Notification' in window)) return

  const saved = localStorage.getItem(STORAGE_KEY)

  if (!saved) return

  const preferences: ReminderPreferences = JSON.parse(saved)

  if (
    !preferences.enabled ||
    !preferences.dailyReminder ||
    Notification.permission !== 'granted'
  ) {
    return
  }

  const now = new Date()

  const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes(),
  ).padStart(2, '0')}`

  if (currentTime !== preferences.reminderTime) return

  const today = getTodayKey()

  if (localStorage.getItem(LAST_REMINDER_KEY) === today) return

  new Notification('TinyQuest Daily Reminder 🎯', {
    body: "It's time to work on your learning challenges!",
  })

  localStorage.setItem(LAST_REMINDER_KEY, today)
}
