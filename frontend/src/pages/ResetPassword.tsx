
import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import axios from 'axios'

import api from '../services/api'

function ResetPassword() {
  const location = useLocation()
  const navigate = useNavigate()

  const token = location.state?.token || ''

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    setError('')
    setSuccess(false)

    if (!token.trim()) {
      setError('Password reset session is missing. Please start again.')
      return
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    if (newPassword.length < 8) {
      setError('Password must contain at least 8 characters.')
      return
    }

    setLoading(true)

    try {
      await api.post('/auth/reset-password', {
        token: token.trim(),
        new_password: newPassword,
      })

      setSuccess(true)
      setNewPassword('')
      setConfirmPassword('')
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.detail ||
          'Unable to reset password. Please try again.',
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

          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-indigo-100 text-2xl dark:bg-indigo-950">
            🔑
          </div>

          <h1 className="text-3xl font-bold text-indigo-600">
            Reset Password
          </h1>

          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
            Choose a new password for your TinyQuest account.
          </p>

        </div>

        {success ? (

          <div className="space-y-5">

            <div className="rounded-lg bg-green-50 p-4 text-center text-sm text-green-700 dark:bg-green-950/40 dark:text-green-400">
              Your password has been reset successfully!
            </div>

            <button
              type="button"
              onClick={() => navigate('/login', { replace: true })}
              className="w-full rounded-lg bg-indigo-600 py-3 font-semibold text-white transition hover:bg-indigo-700"
            >
              Continue to Login
            </button>

          </div>

        ) : !token ? (

          <div className="space-y-5">

            <p className="rounded-lg bg-amber-50 p-4 text-center text-sm text-amber-700 dark:bg-amber-950/30 dark:text-amber-400">
              Your password reset session is missing or expired. Please request a new reset token.
            </p>

            <Link
              to="/forgot-password"
              className="block w-full rounded-lg bg-indigo-600 py-3 text-center font-semibold text-white transition hover:bg-indigo-700"
            >
              Request New Reset
            </Link>

          </div>

        ) : (

          <form onSubmit={handleSubmit} className="space-y-5">

            {/* New Password */}
            <div>

              <label className="mb-2 block text-sm font-medium">
                New Password
              </label>

              <input
                type={showPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                required
                className="w-full rounded-lg border border-slate-300 bg-transparent px-4 py-3 outline-none transition focus:border-indigo-500 dark:border-slate-700"
              />

            </div>

            {/* Confirm Password */}
            <div>

              <label className="mb-2 block text-sm font-medium">
                Confirm New Password
              </label>

              <input
                type={showPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
                autoComplete="new-password"
                minLength={8}
                maxLength={128}
                required
                className="w-full rounded-lg border border-slate-300 bg-transparent px-4 py-3 outline-none transition focus:border-indigo-500 dark:border-slate-700"
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="mt-2 text-xs font-semibold text-indigo-600 hover:underline"
              >
                {showPassword ? 'Hide passwords' : 'Show passwords'}
              </button>

            </div>

            {/* Error */}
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
              {loading ? 'Resetting Password...' : 'Reset Password'}
            </button>

          </form>

        )}

        {!success && (
          <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
            <Link
              to="/login"
              className="font-semibold text-indigo-600 hover:underline"
            >
              Back to Login
            </Link>
          </p>
        )}

      </div>

    </div>
  )
}

export default ResetPassword
