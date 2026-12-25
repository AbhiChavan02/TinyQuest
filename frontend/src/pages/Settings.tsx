
import { useEffect, useState, type FormEvent } from 'react'

import Sidebar from '../components/Sidebar'
import Header from '../components/Header'
import { showTestNotification } from '../services/notifications'
import { changePassword } from '../services/auth'
import { useAuth } from '../context/AuthContext'

type Theme = 'system' | 'light' | 'dark'

interface NotificationSettings {
  enabled: boolean
  dailyReminder: boolean
  weeklySummary: boolean
  reminderTime: string
}

const defaultNotifications: NotificationSettings = {
  enabled: true,
  dailyReminder: true,
  weeklySummary: false,
  reminderTime: '20:00',
}

function Settings() {
  const { user, updateProfile } = useAuth()

  const [theme, setTheme] = useState<Theme>(() => {
    const savedTheme = localStorage.getItem('tinyquest-theme')

    return savedTheme === 'light' ||
      savedTheme === 'dark' ||
      savedTheme === 'system'
      ? savedTheme
      : 'dark'
  })

  // Profile information
  const [name, setName] = useState(user?.name ?? '')
  const [email, setEmail] = useState(user?.email ?? '')
  const [savedName, setSavedName] = useState(user?.name ?? '')
  const [savedEmail, setSavedEmail] = useState(user?.email ?? '')

  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)

  // Password settings
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const [showCurrentPassword, setShowCurrentPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

  const [passwordMessage, setPasswordMessage] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [changingPassword, setChangingPassword] = useState(false)

  // Notification preferences
  const [notifications, setNotifications] =
    useState<NotificationSettings>(() => {
      try {
        const saved = localStorage.getItem('tinyquest-notifications')

        if (saved) {
          const parsed = JSON.parse(saved)

          return {
            enabled:
              typeof parsed.enabled === 'boolean'
                ? parsed.enabled
                : defaultNotifications.enabled,

            dailyReminder:
              typeof parsed.dailyReminder === 'boolean'
                ? parsed.dailyReminder
                : defaultNotifications.dailyReminder,

            weeklySummary:
              typeof parsed.weeklySummary === 'boolean'
                ? parsed.weeklySummary
                : defaultNotifications.weeklySummary,

            reminderTime:
              typeof parsed.reminderTime === 'string' &&
              /^([01]\d|2[0-3]):[0-5]\d$/.test(parsed.reminderTime)
                ? parsed.reminderTime
                : defaultNotifications.reminderTime,
          }
        }
      } catch {
        console.error('Unable to load notification preferences.')
      }

      return defaultNotifications
    })

  const [notificationMessage, setNotificationMessage] = useState('')
  const [testingNotification, setTestingNotification] = useState(false)

  // Keep profile form synchronized with authenticated user
  useEffect(() => {
    if (user) {
      setName(user.name)
      setEmail(user.email)
      setSavedName(user.name)
      setSavedEmail(user.email)
    }
  }, [user])

  // Apply theme
  useEffect(() => {
    const root = document.documentElement
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')

    const applyTheme = () => {
      const isDark =
        theme === 'dark' ||
        (theme === 'system' && mediaQuery.matches)

      root.classList.toggle('dark', isDark)
    }

    applyTheme()
    localStorage.setItem('tinyquest-theme', theme)

    mediaQuery.addEventListener('change', applyTheme)

    return () => {
      mediaQuery.removeEventListener('change', applyTheme)
    }
  }, [theme])

  // Save profile to backend
  const handleSaveProfile = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault()

    const trimmedName = name.trim()
    const trimmedEmail = email.trim().toLowerCase()

    if (trimmedName.length < 2) {
      setError('Name must contain at least 2 characters.')
      setMessage('')
      return
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.')
      setMessage('')
      return
    }

    try {
      setSavingProfile(true)
      setError('')
      setMessage('')

      const updatedUser = await updateProfile({
        name: trimmedName,
        email: trimmedEmail,
      })

      setName(updatedUser.name)
      setEmail(updatedUser.email)
      setSavedName(updatedUser.name)
      setSavedEmail(updatedUser.email)

      setMessage('Profile updated successfully!')
    } catch (err) {
      console.error('Profile update failed:', err)

      const response = (
        err as {
          response?: {
            data?: {
              detail?: string
            }
          }
        }
      ).response

      setError(
        response?.data?.detail ||
        'Unable to update profile. Please try again.',
      )
    } finally {
      setSavingProfile(false)
    }
  }

  // Cancel profile editing
  const handleCancel = () => {
    setName(savedName)
    setEmail(savedEmail)
    setError('')
    setMessage('')
  }

  // Change password
  const handleChangePassword = async (
    event: FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault()

    setPasswordError('')
    setPasswordMessage('')

    if (!currentPassword || !newPassword || !confirmPassword) {
      setPasswordError('Please fill in all password fields.')
      return
    }

    if (newPassword.length < 8) {
      setPasswordError('New password must contain at least 8 characters.')
      return
    }

    if (newPassword.length > 128) {
      setPasswordError('New password cannot exceed 128 characters.')
      return
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirmation do not match.')
      return
    }

    if (currentPassword === newPassword) {
      setPasswordError('New password must be different from current password.')
      return
    }

    try {
      setChangingPassword(true)

      await changePassword({
        current_password: currentPassword,
        new_password: newPassword,
      })

      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')

      setShowCurrentPassword(false)
      setShowNewPassword(false)
      setShowConfirmPassword(false)

      setPasswordMessage('Password changed successfully!')
    } catch (err) {
      console.error('Password change failed:', err)

      const response = (
        err as {
          response?: {
            data?: {
              detail?: string
            }
          }
        }
      ).response

      setPasswordError(
        response?.data?.detail ||
        'Unable to change password. Please try again.',
      )
    } finally {
      setChangingPassword(false)
    }
  }

  // Update notification preferences
  const handleNotificationChange = (
    key: keyof NotificationSettings,
    value: boolean | string,
  ) => {
    const updated = {
      ...notifications,
      [key]: value,
    }

    setNotifications(updated)

    try {
      localStorage.setItem(
        'tinyquest-notifications',
        JSON.stringify(updated),
      )

      setNotificationMessage('Notification preferences saved!')
    } catch {
      setNotificationMessage('Unable to save preferences.')
    }
  }

  // Send test notification
  const handleTestNotification = async () => {
    setTestingNotification(true)
    setNotificationMessage('')

    try {
      if (!notifications.enabled) {
        setNotificationMessage('Please enable notifications first.')
        return
      }

      const success = await showTestNotification()

      setNotificationMessage(
        success
          ? 'Test notification sent successfully!'
          : 'Permission not granted. Check your browser settings.',
      )
    } catch (err) {
      console.error('Notification test failed:', err)
      setNotificationMessage('Unable to send test notification.')
    } finally {
      setTestingNotification(false)
    }
  }

  const initials = name.trim()
    ? name.trim().charAt(0).toUpperCase()
    : '?'

  const inputClasses =
    'w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-400 outline-none focus:border-purple-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500'

  const toggleClasses = (checked: boolean) =>
    `relative h-6 w-11 shrink-0 rounded-full transition ${
      checked ? 'bg-purple-600' : 'bg-slate-300 dark:bg-slate-700'
    }`

  const toggleDotClasses = (checked: boolean) =>
    `absolute top-1 size-4 rounded-full bg-white transition ${
      checked ? 'left-6' : 'left-1'
    }`

  return (
    <div className="flex min-h-screen">
      <Sidebar />

      <div className="min-w-0 flex-1">
        <Header />

        <main className="mx-auto max-w-5xl p-6 md:p-10">

          {/* Page Heading */}
          <section className="mb-8">
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
              Settings ⚙️
            </h1>

            <p className="mt-2 text-slate-500 dark:text-slate-400">
              Manage your profile and customize your TinyQuest experience.
            </p>
          </section>

          {/* Profile Settings */}
          <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-6">
              <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
                Profile Settings
              </h2>

              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Manage your personal information.
              </p>
            </div>

            <div className="mb-7 flex items-center gap-4">
              <div className="flex size-16 items-center justify-center rounded-full bg-purple-100 text-2xl font-bold text-purple-700 dark:bg-purple-900/40 dark:text-purple-300">
                {initials}
              </div>

              <div>
                <h3 className="font-semibold text-slate-900 dark:text-white">
                  {name}
                </h3>

                <p className="text-sm text-slate-500 dark:text-slate-400">
                  TinyQuest Member
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-5">
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Display Name
                </label>

                <input
                  type="text"
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value)
                    setMessage('')
                  }}
                  maxLength={100}
                  required
                  placeholder="Enter your name"
                  className={inputClasses}
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Email Address
                </label>

                <input
                  type="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    setMessage('')
                  }}
                  required
                  placeholder="Enter your email"
                  className={inputClasses}
                />
              </div>

              {error && (
                <p className="text-sm text-red-500" role="alert">
                  {error}
                </p>
              )}

              {message && (
                <p
                  className="text-sm text-green-600 dark:text-green-400"
                  role="status"
                >
                  {message}
                </p>
              )}

              <div className="flex flex-wrap justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleCancel}
                  disabled={savingProfile}
                  className="rounded-xl border border-slate-300 px-5 py-3 text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={savingProfile}
                  className="rounded-xl bg-purple-600 px-5 py-3 font-semibold text-white hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {savingProfile ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>

            {/* Account Details */}
            {user && (
              <div className="mt-7 border-t border-slate-200 pt-5 dark:border-slate-800">
                <h3 className="mb-3 font-semibold text-slate-900 dark:text-white">
                  Account Details
                </h3>

                <div className="space-y-2 text-sm text-slate-500 dark:text-slate-400">
                  <p>
                    Account ID: <span className="break-all">{user.id}</span>
                  </p>

                  <p>
                    Member since:{' '}
                    {new Date(user.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* Change Password */}
          <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-6">
              <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
                Change Password 🔐
              </h2>

              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Update your password to keep your account secure.
              </p>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-5">

              {/* Current Password */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Current Password
                </label>

                <div className="relative">
                  <input
                    type={showCurrentPassword ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(event) => {
                      setCurrentPassword(event.target.value)
                      setPasswordError('')
                      setPasswordMessage('')
                    }}
                    autoComplete="current-password"
                    maxLength={128}
                    required
                    placeholder="Enter current password"
                    className={`${inputClasses} pr-20`}
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowCurrentPassword(!showCurrentPassword)
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-medium text-purple-600 hover:text-purple-700"
                  >
                    {showCurrentPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              {/* New Password */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  New Password
                </label>

                <div className="relative">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(event) => {
                      setNewPassword(event.target.value)
                      setPasswordError('')
                      setPasswordMessage('')
                    }}
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={128}
                    required
                    placeholder="Enter new password"
                    className={`${inputClasses} pr-20`}
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowNewPassword(!showNewPassword)
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-medium text-purple-600 hover:text-purple-700"
                  >
                    {showNewPassword ? 'Hide' : 'Show'}
                  </button>
                </div>

                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  Password must contain at least 8 characters.
                </p>
              </div>

              {/* Confirm Password */}
              <div>
                <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Confirm New Password
                </label>

                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(event) => {
                      setConfirmPassword(event.target.value)
                      setPasswordError('')
                      setPasswordMessage('')
                    }}
                    autoComplete="new-password"
                    maxLength={128}
                    required
                    placeholder="Confirm new password"
                    className={`${inputClasses} pr-20`}
                  />

                  <button
                    type="button"
                    onClick={() =>
                      setShowConfirmPassword(!showConfirmPassword)
                    }
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-medium text-purple-600 hover:text-purple-700"
                  >
                    {showConfirmPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </div>

              {passwordError && (
                <p className="text-sm text-red-500" role="alert">
                  {passwordError}
                </p>
              )}

              {passwordMessage && (
                <p
                  className="text-sm text-green-600 dark:text-green-400"
                  role="status"
                >
                  {passwordMessage}
                </p>
              )}

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={changingPassword}
                  className="rounded-xl bg-purple-600 px-5 py-3 font-semibold text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {changingPassword
                    ? 'Updating Password...'
                    : 'Update Password'}
                </button>
              </div>
            </form>
          </section>

          {/* Appearance Settings */}
          <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-6">
              <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
                Appearance
              </h2>

              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Choose how TinyQuest looks on your device.
              </p>
            </div>

            <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Theme Preference
            </label>

            <select
              value={theme}
              onChange={(event) =>
                setTheme(event.target.value as Theme)
              }
              className={inputClasses + ' max-w-sm'}
            >
              <option value="system">System Default</option>
              <option value="light">Light Mode</option>
              <option value="dark">Dark Mode</option>
            </select>

            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
              System Default automatically follows your device's appearance settings.
            </p>
          </section>

          {/* Notification Settings */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-6">
              <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
                Notifications 🔔
              </h2>

              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Customize your challenge reminders and updates.
              </p>
            </div>

            <div className="divide-y divide-slate-200 dark:divide-slate-800">

              {/* Enable Notifications */}
              <div className="flex items-center justify-between gap-4 py-5">
                <div>
                  <h3 className="font-medium text-slate-900 dark:text-white">
                    Enable Notifications
                  </h3>

                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Turn all notification preferences on or off.
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={notifications.enabled}
                  aria-label="Enable notifications"
                  onClick={() =>
                    handleNotificationChange(
                      'enabled',
                      !notifications.enabled,
                    )
                  }
                  className={toggleClasses(notifications.enabled)}
                >
                  <span className={toggleDotClasses(notifications.enabled)} />
                </button>
              </div>

              {/* Daily Reminder */}
              <div className="py-5">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h3 className="font-medium text-slate-900 dark:text-white">
                      Daily Challenge Reminder
                    </h3>

                    <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                      Get reminded to work on your daily challenges.
                    </p>
                  </div>

                  <button
                    type="button"
                    role="switch"
                    disabled={!notifications.enabled}
                    aria-checked={notifications.dailyReminder}
                    aria-label="Daily challenge reminder"
                    onClick={() =>
                      handleNotificationChange(
                        'dailyReminder',
                        !notifications.dailyReminder,
                      )
                    }
                    className={`${toggleClasses(notifications.dailyReminder)} disabled:cursor-not-allowed disabled:opacity-40`}
                  >
                    <span className={toggleDotClasses(notifications.dailyReminder)} />
                  </button>
                </div>

                {/* Reminder Time */}
                <div className="mt-4 max-w-xs">
                  <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
                    Reminder Time
                  </label>

                  <input
                    type="time"
                    value={notifications.reminderTime}
                    disabled={
                      !notifications.enabled ||
                      !notifications.dailyReminder
                    }
                    onChange={(event) =>
                      handleNotificationChange(
                        'reminderTime',
                        event.target.value,
                      )
                    }
                    className={`${inputClasses} disabled:cursor-not-allowed disabled:opacity-50`}
                  />

                  <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    Select when you want your daily reminder.
                  </p>
                </div>
              </div>

              {/* Weekly Summary */}
              <div className="flex items-center justify-between gap-4 py-5">
                <div>
                  <h3 className="font-medium text-slate-900 dark:text-white">
                    Weekly Progress Summary
                  </h3>

                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                    Receive a summary of your weekly progress.
                  </p>
                </div>

                <button
                  type="button"
                  role="switch"
                  disabled={!notifications.enabled}
                  aria-checked={notifications.weeklySummary}
                  aria-label="Weekly progress summary"
                  onClick={() =>
                    handleNotificationChange(
                      'weeklySummary',
                      !notifications.weeklySummary,
                    )
                  }
                  className={`${toggleClasses(notifications.weeklySummary)} disabled:cursor-not-allowed disabled:opacity-40`}
                >
                  <span className={toggleDotClasses(notifications.weeklySummary)} />
                </button>
              </div>
            </div>

            {/* Test Notification */}
            <div className="mt-5">
              <button
                type="button"
                onClick={handleTestNotification}
                disabled={testingNotification || !notifications.enabled}
                className="rounded-xl bg-purple-600 px-5 py-3 font-semibold text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {testingNotification
                  ? 'Sending...'
                  : 'Send Test Notification 🔔'}
              </button>
            </div>

            {notificationMessage && (
              <p
                className="mt-4 text-sm text-green-600 dark:text-green-400"
                role="status"
              >
                {notificationMessage}
              </p>
            )}

            <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
              Your preferences are saved locally. Automatic scheduled reminders are the next step.
            </p>
          </section>

        </main>
      </div>
    </div>
  )
}

export default Settings
