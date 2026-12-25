
import { useState, type FormEvent } from 'react'
import {
  Link,
  useNavigate,
  useLocation,
} from 'react-router-dom'
import axios from 'axios'

import { useAuth } from '../context/AuthContext'

function Login() {
  const navigate = useNavigate()
  const location = useLocation()

  const { login } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const registered = location.state?.registered === true

  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      await login({
        email: email.trim().toLowerCase(),
        password,
      })

      navigate('/', { replace: true })
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.detail ||
          'Login failed. Please check your credentials.'
        )
      } else {
        setError('Something went wrong. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100 px-4 dark:bg-slate-950">

      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-xl dark:border-slate-800 dark:bg-slate-900">

        {/* Header */}
        <div className="mb-8 text-center">

          <h1 className="text-3xl font-bold text-indigo-600">
            TinyQuest
          </h1>

          <p className="mt-2 text-slate-500 dark:text-slate-400">
            Welcome back! Continue your learning journey.
          </p>

        </div>

        {/* Registration success message */}
        {registered && (
          <p className="mb-5 rounded-lg bg-green-50 p-3 text-sm text-green-700 dark:bg-green-950/40 dark:text-green-400">
            Account created successfully! Please sign in.
          </p>
        )}

        {/* Login Form */}
        <form onSubmit={handleLogin} className="space-y-5">

          {/* Email */}
          <div>

            <label className="mb-2 block text-sm font-medium">
              Email address
            </label>

            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              autoComplete="email"
              required
              className="w-full rounded-lg border border-slate-300 bg-transparent px-4 py-3 outline-none transition focus:border-indigo-500 dark:border-slate-700"
            />

          </div>

          {/* Password */}
          <div>

            <div className="mb-2 flex items-center justify-between">

              <label className="block text-sm font-medium">
                Password
              </label>

              <Link
                to="/forgot-password"
                className="text-sm font-semibold text-indigo-600 hover:underline"
              >
                Forgot Password?
              </Link>

            </div>

            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
              className="w-full rounded-lg border border-slate-300 bg-transparent px-4 py-3 outline-none transition focus:border-indigo-500 dark:border-slate-700"
            />

          </div>

          {/* Error message */}
          {error && (
            <p
              role="alert"
              className="rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-950/40 dark:text-red-400"
            >
              {error}
            </p>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-indigo-600 py-3 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>

        </form>

        {/* Register link */}
        <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">

          Don't have an account?{' '}

          <Link
            to="/register"
            className="font-semibold text-indigo-600 hover:underline"
          >
            Create account
          </Link>

        </p>

      </div>

    </div>
  )
}

export default Login
