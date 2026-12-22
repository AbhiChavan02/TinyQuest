
import { useEffect } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'

import Dashboard from './pages/Dashboard'
import MyChallenges from './pages/MyChallenges'
import Settings from './pages/Settings'
import ChallengeDetails from './pages/ChallengeDetails'

import { checkDailyReminder } from './services/notifications'

function App() {
  // Apply saved theme
  useEffect(() => {
    const savedTheme = localStorage.getItem('tinyquest-theme') || 'dark'

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')

    const applyTheme = () => {
      const isDark =
        savedTheme === 'dark' ||
        (savedTheme === 'system' && mediaQuery.matches)

      document.documentElement.classList.toggle('dark', isDark)
    }

    applyTheme()

    mediaQuery.addEventListener('change', applyTheme)

    return () => {
      mediaQuery.removeEventListener('change', applyTheme)
    }
  }, [])

  // Daily notification scheduler
  useEffect(() => {
    checkDailyReminder()

    const interval = window.setInterval(() => {
      checkDailyReminder()
    }, 15000)

    return () => {
      window.clearInterval(interval)
    }
  }, [])

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-white">
        <Routes>
          <Route path="/" element={<Dashboard />} />

          <Route path="/challenges" element={<MyChallenges />} />

          <Route
            path="/challenges/:challengeId"
            element={<ChallengeDetails />}
          />

          <Route path="/settings" element={<Settings />} />
        </Routes>
      </div>
    </BrowserRouter>
  )
}

export default App
