
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

function Header() {
  const navigate = useNavigate()
  const { user, logout } = useAuth()
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  const name = user?.name || 'User'

  const initials = name.trim()
    ? name.trim().charAt(0).toUpperCase()
    : '?'

  const handleLogout = async () => {
    if (isLoggingOut) return

    setIsLoggingOut(true)

    try {
      await logout()
    } finally {
      navigate('/login', { replace: true })
      setIsLoggingOut(false)
    }
  }

  return (
    <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-900">

      <div>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Welcome back, {name}!
        </p>

        <h2 className="text-xl font-semibold text-slate-800 dark:text-white">
          Your Dashboard
        </h2>
      </div>

      <div className="flex items-center gap-4">

        <div
          title={name}
          className="flex size-10 items-center justify-center rounded-full bg-purple-100 font-bold text-purple-700 dark:bg-purple-900/40 dark:text-purple-300"
        >
          {initials}
        </div>

        <button
          type="button"
          onClick={handleLogout}
          disabled={isLoggingOut}
          className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          {isLoggingOut ? 'Logging out...' : 'Logout'}
        </button>

      </div>
    </header>
  )
}

export default Header
