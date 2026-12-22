
import { useCallback, useEffect, useMemo, useState } from 'react'

import Sidebar from '../components/Sidebar'
import Header from '../components/Header'
import ChallengeCard from '../components/ChallengeCard'
import CreateChallenge from '../components/CreateChallenge'
import EditChallenge from '../components/EditChallenge'

import {
  getChallenges,
  deleteChallenge,
} from '../services/api'

import type { Challenge } from '../types/challenge'

function Dashboard() {
  const [challenges, setChallenges] = useState<Challenge[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [showCreateForm, setShowCreateForm] = useState(false)
  const [editingChallenge, setEditingChallenge] =
    useState<Challenge | null>(null)

  const fetchChallenges = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)

      const data = await getChallenges()
      setChallenges(data)
    } catch (err) {
      console.error('Failed to fetch challenges:', err)
      setError('Unable to load challenges.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchChallenges()
  }, [fetchChallenges])

  const handleDelete = async (id: string) => {
    const confirmed = window.confirm(
      'Are you sure you want to delete this challenge?',
    )

    if (!confirmed) return

    try {
      await deleteChallenge(id)
      await fetchChallenges()
    } catch (err) {
      console.error('Failed to delete challenge:', err)
      setError('Unable to delete challenge.')
    }
  }

  // Calculate dashboard statistics
  const stats = useMemo(() => {
    const totalChallenges = challenges.length

    const totalLearningDays = challenges.reduce(
      (total, challenge) => total + challenge.duration,
      0,
    )

    const averageDuration =
      totalChallenges > 0
        ? Math.round(totalLearningDays / totalChallenges)
        : 0

    const completedChallenges = challenges.filter(
      (challenge) => (challenge.progress ?? 0) === 100,
    ).length

    const overallCompletionRate =
      totalChallenges > 0
        ? Math.round(
            challenges.reduce(
              (total, challenge) =>
                total + (challenge.progress ?? 0),
              0,
            ) / totalChallenges,
          )
        : 0

    return {
      totalChallenges,
      totalLearningDays,
      averageDuration,
      completedChallenges,
      overallCompletionRate,
    }
  }, [challenges])

  // Get the 3 most recent challenges
  const recentChallenges = useMemo(() => {
    return [...challenges].slice(-3).reverse()
  }, [challenges])

  return (
    <div className="flex min-h-screen">
      <Sidebar />

      <div className="min-w-0 flex-1">
        <Header />

        <main className="p-6 md:p-8">

          {/* Welcome Section */}
          <section className="mb-8">
            <h2 className="text-3xl font-bold text-slate-900 dark:text-white">
              Your learning journey 🚀
            </h2>

            <p className="mt-2 text-slate-500 dark:text-slate-400">
              Keep learning, keep growing, one challenge at a time.
            </p>
          </section>

          {/* Statistics Section */}
          <section className="mb-10">
            <h3 className="mb-5 text-xl font-semibold text-slate-800 dark:text-white">
              Your Overview
            </h3>

            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">

              {/* Total Challenges */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between">
                  <p className="font-medium text-slate-500 dark:text-slate-400">
                    Total Challenges
                  </p>
                  <span className="text-2xl">🎯</span>
                </div>

                <p className="mt-4 text-3xl font-bold text-slate-900 dark:text-white">
                  {loading ? '—' : stats.totalChallenges}
                </p>

                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                  Challenges created
                </p>
              </div>

              {/* Total Learning Days */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between">
                  <p className="font-medium text-slate-500 dark:text-slate-400">
                    Total Learning Days
                  </p>
                  <span className="text-2xl">📚</span>
                </div>

                <p className="mt-4 text-3xl font-bold text-slate-900 dark:text-white">
                  {loading ? '—' : stats.totalLearningDays}
                </p>

                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                  Combined challenge duration
                </p>
              </div>

              {/* Average Duration */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between">
                  <p className="font-medium text-slate-500 dark:text-slate-400">
                    Average Duration
                  </p>
                  <span className="text-2xl">⏳</span>
                </div>

                <p className="mt-4 text-3xl font-bold text-slate-900 dark:text-white">
                  {loading ? '—' : stats.averageDuration}
                </p>

                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                  Days per challenge
                </p>
              </div>

              {/* Completed Challenges */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between">
                  <p className="font-medium text-slate-500 dark:text-slate-400">
                    Completed Challenges
                  </p>
                  <span className="text-2xl">🏆</span>
                </div>

                <p className="mt-4 text-3xl font-bold text-slate-900 dark:text-white">
                  {loading ? '—' : stats.completedChallenges}
                </p>

                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                  Challenges completed
                </p>
              </div>

              {/* Overall Completion Rate */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between">
                  <p className="font-medium text-slate-500 dark:text-slate-400">
                    Overall Completion
                  </p>
                  <span className="text-2xl">📈</span>
                </div>

                <p className="mt-4 text-3xl font-bold text-slate-900 dark:text-white">
                  {loading ? '—' : `${stats.overallCompletionRate}%`}
                </p>

                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <div
                    className="h-full rounded-full bg-green-500 transition-all duration-500"
                    style={{
                      width: `${stats.overallCompletionRate}%`,
                    }}
                  />
                </div>

                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                  Average challenge progress
                </p>
              </div>

            </div>
          </section>

          {/* Recent Challenges Section */}
          <section className="mb-10">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-xl font-semibold text-slate-800 dark:text-white">
                Recent Challenges
              </h3>

              <a
                href="/challenges"
                className="text-sm font-semibold text-purple-600 hover:text-purple-700 dark:text-purple-400"
              >
                View All →
              </a>
            </div>

            {loading && (
              <p className="text-slate-500 dark:text-slate-400">
                Loading recent challenges...
              </p>
            )}

            {!loading && !error && recentChallenges.length === 0 && (
              <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-slate-500 dark:border-slate-700 dark:text-slate-400">
                No recent challenges yet. Create your first challenge!
              </p>
            )}

            {!loading && !error && recentChallenges.length > 0 && (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {recentChallenges.map((challenge) => (
                  <ChallengeCard
                    key={challenge.id}
                    challenge={challenge}
                    onEdit={setEditingChallenge}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
            )}
          </section>

          {/* All Challenges Section */}
          <section>
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-xl font-semibold text-slate-800 dark:text-white">
                Your Challenges
              </h3>

              <button
                type="button"
                onClick={() => setShowCreateForm(true)}
                className="rounded-xl bg-purple-600 px-5 py-3 font-semibold text-white transition hover:bg-purple-700"
              >
                + New Challenge
              </button>
            </div>

            {loading && (
              <p className="text-slate-500 dark:text-slate-400">
                Loading challenges...
              </p>
            )}

            {error && (
              <p className="text-red-600 dark:text-red-400" role="alert">
                {error}
              </p>
            )}

            {!loading && !error && challenges.length === 0 && (
              <p className="text-slate-500 dark:text-slate-400">
                No challenges found. Create your first challenge!
              </p>
            )}

            {!loading && !error && challenges.length > 0 && (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {challenges.map((challenge) => (
                  <ChallengeCard
                    key={challenge.id}
                    challenge={challenge}
                    onEdit={setEditingChallenge}
                    onDelete={handleDelete}
                  />
                ))}
              </div>
            )}
          </section>
        </main>
      </div>

      {/* Create Challenge Modal */}
      {showCreateForm && (
        <CreateChallenge
          onCreated={() => void fetchChallenges()}
          onClose={() => setShowCreateForm(false)}
        />
      )}

      {/* Edit Challenge Modal */}
      {editingChallenge && (
        <EditChallenge
          challenge={editingChallenge}
          onUpdated={() => void fetchChallenges()}
          onClose={() => setEditingChallenge(null)}
        />
      )}
    </div>
  )
}

export default Dashboard
