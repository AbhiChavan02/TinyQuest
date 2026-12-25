
import { useEffect } from 'react'
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from 'react-router-dom'

import Dashboard from './pages/Dashboard'
import MyChallenges from './pages/MyChallenges'
import Settings from './pages/Settings'
import ChallengeDetails from './pages/ChallengeDetails'
import Login from './pages/Login'
import Register from './pages/Register'
import ForgotPassword from './pages/ForgotPassword'
import ResetPassword from './pages/ResetPassword'

import ProtectedRoute from './components/ProtectedRoute'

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
          {/* Public routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Password recovery routes */}
          <Route
            path="/forgot-password"
            element={<ForgotPassword />}
          />

          <Route
            path="/reset-password"
            element={<ResetPassword />}
          />

          {/* Protected routes */}
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<Dashboard />} />

            <Route path="/challenges" element={<MyChallenges />} />

            <Route
              path="/challenges/:challengeId"
              element={<ChallengeDetails />}
            />

            <Route path="/settings" element={<Settings />} />
          </Route>

          {/* Unknown routes */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>

      </div>
    </BrowserRouter>
  )
}

export default App
