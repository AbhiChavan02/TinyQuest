
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import axios from 'axios'

import api from '../services/api'

interface ForgotPasswordResponse {
  message: string
  dev_reset_token?: string
}

function ForgotPassword() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [resetToken, setResetToken] = useState('')

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    setError('')
    setMessage('')
    setResetToken('')
    setLoading(true)

    try {
      const response = await api.post<ForgotPasswordResponse>(
        '/auth/forgot-password',
        {
          email: email.trim().toLowerCase(),
        },
      )

      setMessage(response.data.message)

      if (response.data.dev_reset_token) {
        setResetToken(response.data.dev_reset_token)
      }
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.detail ||
          'Unable to process your request. Please try again.',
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
            🔐
          </div>

          <h1 className="text-3xl font-bold text-indigo-600">
            Forgot Password?
          </h1>

          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
            Enter your registered email address to recover your account.
          </p>

        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5">

          <div>

            <label className="mb-2 block text-sm font-medium">
              Email address
            </label>

            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your registered email"
              autoComplete="email"
              required
              className="w-full rounded-lg border border-slate-300 bg-transparent px-4 py-3 outline-none transition focus:border-indigo-500 dark:border-slate-700"
            />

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

          {/* Success */}
          {message && (
            <div className="rounded-lg bg-green-50 p-3 text-sm text-green-700 dark:bg-green-950/40 dark:text-green-400">
              {message}
            </div>
          )}

          {/* Continue without displaying token */}
          {resetToken && (
            <div className="space-y-3 rounded-lg border border-green-300 bg-green-50 p-4 dark:border-green-800 dark:bg-green-950/30">

              <p className="text-sm font-medium text-green-700 dark:text-green-400">
                Your password reset request is ready.
              </p>

              <Link
                to="/reset-password"
                state={{ token: resetToken }}
                className="block rounded-lg bg-indigo-600 px-4 py-3 text-center font-semibold text-white transition hover:bg-indigo-700"
              >
                Continue to Reset Password
              </Link>

            </div>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-indigo-600 py-3 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? 'Generating reset request...' : 'Continue'}
          </button>

        </form>

        {/* Back to login */}
        <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">

          Remember your password?{' '}

          <Link
            to="/login"
            className="font-semibold text-indigo-600 hover:underline"
          >
            Back to Login
          </Link>

        </p>

      </div>

    </div>
  )
}

export default ForgotPassword
