
import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import Sidebar from '../components/Sidebar'
import Header from '../components/Header'
import EditChallenge from '../components/EditChallenge'

import { getChallenge, deleteChallenge } from '../services/api'

import type { Challenge } from '../types/challenge'

function ChallengeDetails() {
  const { challengeId } = useParams<{ challengeId: string }>()
  const navigate = useNavigate()

  const [challenge, setChallenge] = useState<Challenge | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [showEditForm, setShowEditForm] = useState(false)
  const [deleting, setDeleting] = useState(false)

  // Fetch selected challenge
  const fetchChallenge = useCallback(async () => {
    if (!challengeId) {
      setError('Invalid challenge ID.')
      setLoading(false)
      return
    }

    try {
      setLoading(true)
      setError('')

      const data = await getChallenge(challengeId)
      setChallenge(data)
    } catch (err) {
      console.error('Failed to fetch challenge:', err)
      setError('Unable to load challenge. It may not exist.')
    } finally {
      setLoading(false)
    }
  }, [challengeId])

  useEffect(() => {
    void fetchChallenge()
  }, [fetchChallenge])

  // Delete challenge
  const handleDelete = async () => {
    if (!challenge) return

    const confirmed = window.confirm(
      'Are you sure you want to delete this challenge?',
    )

    if (!confirmed) return

    try {
      setDeleting(true)
      await deleteChallenge(challenge.id)
      navigate('/challenges', { replace: true })
    } catch (err) {
      console.error('Failed to delete challenge:', err)
      setError('Unable to delete challenge.')
      setDeleting(false)
    }
  }

  const progress = challenge?.progress ?? 0

  const status =
    progress === 100
      ? 'Completed'
      : progress === 0
        ? 'Not Started'
        : 'In Progress'

  const statusColor =
    progress === 100
      ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300'
      : progress === 0
        ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
        : 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300'

  if (loading) {
    return (
      <div className="flex min-h-screen">
        <Sidebar />

        <div className="min-w-0 flex-1">
          <Header />
          <main className="p-8">
            <p className="text-slate-500 dark:text-slate-400">
              Loading challenge details...
            </p>
          </main>
        </div>
      </div>
    )
  }

  if (error || !challenge) {
    return (
      <div className="flex min-h-screen">
        <Sidebar />

        <div className="min-w-0 flex-1">
          <Header />

          <main className="p-8">
            <p className="mb-4 text-red-600 dark:text-red-400" role="alert">
              {error || 'Challenge not found.'}
            </p>

            <button
              type="button"
              onClick={() => navigate('/challenges')}
              className="rounded-xl bg-purple-600 px-5 py-3 font-semibold text-white hover:bg-purple-700"
            >
              Back to Challenges
            </button>
          </main>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />

      <div className="min-w-0 flex-1">
        <Header />

        <main className="p-6 md:p-8">

          {/* Breadcrumb */}
          <div className="mb-6">
            <Link
              to="/challenges"
              className="text-sm font-medium text-purple-600 hover:text-purple-700 dark:text-purple-400"
            >
              ← Back to My Challenges
            </Link>
          </div>

          {/* Page Heading */}
          <section className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
                Challenge Details
              </h1>

              <p className="mt-2 text-slate-500 dark:text-slate-400">
                Track your learning journey and progress.
              </p>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setShowEditForm(true)}
                className="rounded-xl bg-purple-600 px-5 py-3 font-semibold text-white hover:bg-purple-700"
              >
                Edit Challenge
              </button>

              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="rounded-xl bg-red-50 px-5 py-3 font-semibold text-red-600 hover:bg-red-100 disabled:opacity-50 dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-900/50"
              >
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </section>

          {/* Challenge Information */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 md:p-8">

            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div className="flex size-14 items-center justify-center rounded-2xl bg-purple-100 text-3xl dark:bg-purple-900/40">
                ✨
              </div>

              <span className={`rounded-full px-4 py-2 text-sm font-semibold ${statusColor}`}>
                {status}
              </span>
            </div>

            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
              {challenge.title}
            </h2>

            <p className="mt-3 leading-relaxed text-slate-500 dark:text-slate-400">
              {challenge.description || 'No description available.'}
            </p>

            {/* Duration */}
            <div className="mt-8 grid gap-4 sm:grid-cols-2">

              <div className="rounded-xl bg-slate-50 p-5 dark:bg-slate-800">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Challenge Duration
                </p>

                <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                  {challenge.duration} Days
                </p>
              </div>

              <div className="rounded-xl bg-slate-50 p-5 dark:bg-slate-800">
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Current Progress
                </p>

                <p className="mt-2 text-2xl font-bold text-purple-600 dark:text-purple-400">
                  {progress}%
                </p>
              </div>

            </div>

            {/* Progress Tracker */}
            <div className="mt-8">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-semibold text-slate-800 dark:text-white">
                  Learning Progress
                </h3>

                <span className="font-bold text-purple-600 dark:text-purple-400">
                  {progress}%
                </span>
              </div>

              <div
                className="h-4 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"
                role="progressbar"
                aria-label={`${challenge.title} progress`}
                aria-valuenow={progress}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    progress === 100
                      ? 'bg-green-500'
                      : 'bg-purple-600'
                  }`}
                  style={{ width: `${progress}%` }}
                />
              </div>

              <div className="mt-3 flex justify-between text-xs text-slate-500 dark:text-slate-400">
                <span>0% — Not Started</span>
                <span>100% — Completed</span>
              </div>
            </div>

          </section>

          {/* Progress Message */}
          <section className="mt-6 rounded-2xl border border-purple-100 bg-purple-50 p-6 dark:border-purple-900/40 dark:bg-purple-900/20">
            <h3 className="font-semibold text-purple-800 dark:text-purple-300">
              {progress === 100
                ? 'Congratulations! 🎉'
                : progress === 0
                  ? 'Your journey starts here! 🚀'
                  : 'Keep going! 💪'}
            </h3>

            <p className="mt-2 text-sm text-purple-700 dark:text-purple-300">
              {progress === 100
                ? 'You have successfully completed this challenge.'
                : progress === 0
                  ? 'Start working on your challenge and update your progress as you learn.'
                  : `You've completed ${progress}% of this challenge. Keep up the great work!`}
            </p>
          </section>

        </main>
      </div>

      {/* Edit Challenge Modal */}
      {showEditForm && (
        <EditChallenge
          challenge={challenge}
          onUpdated={() => {
            setShowEditForm(false)
            void fetchChallenge()
          }}
          onClose={() => setShowEditForm(false)}
        />
      )}
    </div>
  )
}

export default ChallengeDetails
