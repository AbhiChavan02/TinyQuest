
import { useCallback, useEffect, useMemo, useState } from 'react'

import Sidebar from '../components/Sidebar'
import Header from '../components/Header'
import ChallengeCard from '../components/ChallengeCard'
import CreateChallenge from '../components/CreateChallenge'
import EditChallenge from '../components/EditChallenge'

import {
  getChallenges,
  deleteChallenge,
  updateChallenge,
} from '../services/api'

import type { Challenge } from '../types/challenge'

function Dashboard() {
  const [challenges, setChallenges] = useState<Challenge[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [updatingId, setUpdatingId] = useState<string | null>(null)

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

  const handleProgressUpdate = async (
    challenge: Challenge,
    progress: number,
  ) => {
    if (updatingId) return

    try {
      setUpdatingId(challenge.id)
      setError(null)

      const updatedChallenge = await updateChallenge(challenge.id, {
        title: challenge.title,
        description: challenge.description,
        duration: challenge.duration,
        progress,
      })

      setChallenges((current) =>
        current.map((item) =>
          item.id === challenge.id ? updatedChallenge : item,
        ),
      )
    } catch (err) {
      console.error('Failed to update progress:', err)
      setError('Unable to update challenge progress. Please try again.')
    } finally {
      setUpdatingId(null)
    }
  }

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

  // Dashboard statistics
  const stats = useMemo(() => {
    const totalChallenges = challenges.length

    const totalLearningDays = challenges.reduce(
      (total, challenge) => total + challenge.duration,
      0,
    )

    const averageDuration = totalChallenges
      ? Math.round(totalLearningDays / totalChallenges)
      : 0

    const completedChallenges = challenges.filter(
      (challenge) => (challenge.progress ?? 0) >= 100,
    ).length

    const inProgressChallenges = challenges.filter((challenge) => {
      const progress = challenge.progress ?? 0
      return progress > 0 && progress < 100
    }).length

    const notStartedChallenges = challenges.filter(
      (challenge) => (challenge.progress ?? 0) <= 0,
    ).length

    const overallCompletionRate = totalChallenges
      ? Math.round(
          challenges.reduce(
            (total, challenge) =>
              total + Math.min(100, Math.max(0, challenge.progress ?? 0)),
            0,
          ) / totalChallenges,
        )
      : 0

    const percentage = (count: number) =>
      totalChallenges ? (count / totalChallenges) * 100 : 0

    return {
      totalChallenges,
      totalLearningDays,
      averageDuration,
      completedChallenges,
      inProgressChallenges,
      notStartedChallenges,
      overallCompletionRate,
      completedPercentage: percentage(completedChallenges),
      inProgressPercentage: percentage(inProgressChallenges),
      notStartedPercentage: percentage(notStartedChallenges),
    }
  }, [challenges])

  // Challenge progress analytics
  const progressAnalytics = useMemo(() => {
    const sorted = [...challenges].sort(
      (a, b) => (b.progress ?? 0) - (a.progress ?? 0),
    )

    const bestChallenge = sorted.find(
      (challenge) => (challenge.progress ?? 0) > 0,
    )

    const attentionChallenges = challenges
      .filter((challenge) => (challenge.progress ?? 0) < 30)
      .sort(
        (a, b) => (a.progress ?? 0) - (b.progress ?? 0),
      )

    return {
      sortedChallenges: sorted,
      bestChallenge,
      attentionChallenges,
    }
  }, [challenges])

  const recentChallenges = useMemo(
    () => [...challenges].slice(-3).reverse(),
    [challenges],
  )

  const getProgressColor = (progress: number) => {
    if (progress >= 100) return 'bg-green-500'
    if (progress >= 60) return 'bg-blue-500'
    if (progress >= 30) return 'bg-purple-500'
    return 'bg-orange-500'
  }

  const getProgressLabel = (progress: number) => {
    if (progress >= 100) return 'Completed'
    if (progress >= 60) return 'Going strong'
    if (progress >= 30) return 'Making progress'
    if (progress > 0) return 'Just started'
    return 'Not started'
  }

  return (
    <div className="flex min-h-screen bg-slate-50 dark:bg-slate-950">
      <Sidebar />

      <div className="min-w-0 flex-1">
        <Header />

        <main className="p-6 md:p-8">

          {/* Welcome */}
          <section className="mb-8">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-3xl font-bold text-slate-900 dark:text-white">
                  Your learning journey 🚀
                </h2>
                <p className="mt-2 text-slate-500 dark:text-slate-400">
                  Keep learning, keep growing, one challenge at a time.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowCreateForm(true)}
                className="rounded-xl bg-purple-600 px-5 py-3 font-semibold text-white transition hover:bg-purple-700"
              >
                + New Challenge
              </button>
            </div>
          </section>

          {error && (
            <div
              className="mb-6 rounded-xl border border-red-200 bg-red-50 p-4 text-red-600 dark:border-red-900 dark:bg-red-950/30 dark:text-red-400"
              role="alert"
            >
              {error}
            </div>
          )}

          {/* Statistics */}
          <section className="mb-10">
            <h3 className="mb-5 text-xl font-semibold text-slate-800 dark:text-white">
              Your Overview
            </h3>

            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">

              {[
                {
                  label: 'Total Challenges',
                  value: stats.totalChallenges,
                  icon: '🎯',
                  description: 'Challenges created',
                  color: 'text-slate-900 dark:text-white',
                },
                {
                  label: 'Total Learning Days',
                  value: stats.totalLearningDays,
                  icon: '📚',
                  description: 'Combined challenge duration',
                  color: 'text-slate-900 dark:text-white',
                },
                {
                  label: 'Average Duration',
                  value: stats.averageDuration,
                  icon: '⏳',
                  description: 'Days per challenge',
                  color: 'text-slate-900 dark:text-white',
                },
                {
                  label: 'Completed Challenges',
                  value: stats.completedChallenges,
                  icon: '🏆',
                  description: 'Challenges completed',
                  color: 'text-green-600 dark:text-green-400',
                },
                {
                  label: 'In Progress',
                  value: stats.inProgressChallenges,
                  icon: '⚡',
                  description: 'Challenges being worked on',
                  color: 'text-purple-600 dark:text-purple-400',
                },
                {
                  label: 'Not Started',
                  value: stats.notStartedChallenges,
                  icon: '🌱',
                  description: 'Challenges waiting to begin',
                  color: 'text-slate-600 dark:text-slate-300',
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
                >
                  <div className="flex items-center justify-between">
                    <p className="font-medium text-slate-500 dark:text-slate-400">
                      {item.label}
                    </p>
                    <span className="text-2xl">{item.icon}</span>
                  </div>

                  <p className={`mt-4 text-3xl font-bold ${item.color}`}>
                    {loading ? '—' : item.value}
                  </p>

                  <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                    {item.description}
                  </p>
                </div>
              ))}

              {/* Overall Completion */}
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 xl:col-span-3">
                <div className="flex items-center justify-between">
                  <p className="font-medium text-slate-500 dark:text-slate-400">
                    Overall Completion
                  </p>
                  <span className="text-2xl">📈</span>
                </div>

                <p className="mt-4 text-3xl font-bold text-slate-900 dark:text-white">
                  {loading ? '—' : `${stats.overallCompletionRate}%`}
                </p>

                <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <div
                    className="h-full rounded-full bg-green-500 transition-all duration-500"
                    style={{
                      width: `${stats.overallCompletionRate}%`,
                    }}
                  />
                </div>

                <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                  Average progress across all challenges
                </p>
              </div>
            </div>
          </section>

          {/* Progress Distribution */}
          <section className="mb-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-6">
              <h3 className="text-xl font-semibold text-slate-800 dark:text-white">
                Challenge Distribution
              </h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Understand where you stand in your learning journey.
              </p>
            </div>

            {loading ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Loading analytics...
              </p>
            ) : stats.totalChallenges === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-slate-500 dark:border-slate-700 dark:text-slate-400">
                Create your first challenge to see your analytics.
              </p>
            ) : (
              <>
                <div className="flex h-5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  {stats.completedPercentage > 0 && (
                    <div
                      className="bg-green-500 transition-all duration-500"
                      style={{ width: `${stats.completedPercentage}%` }}
                      title={`Completed: ${stats.completedChallenges}`}
                    />
                  )}

                  {stats.inProgressPercentage > 0 && (
                    <div
                      className="bg-purple-500 transition-all duration-500"
                      style={{ width: `${stats.inProgressPercentage}%` }}
                      title={`In Progress: ${stats.inProgressChallenges}`}
                    />
                  )}

                  {stats.notStartedPercentage > 0 && (
                    <div
                      className="bg-slate-400 transition-all duration-500"
                      style={{ width: `${stats.notStartedPercentage}%` }}
                      title={`Not Started: ${stats.notStartedChallenges}`}
                    />
                  )}
                </div>

                <div className="mt-6 grid gap-4 sm:grid-cols-3">
                  {[
                    {
                      label: 'Completed',
                      count: stats.completedChallenges,
                      percentage: stats.completedPercentage,
                      color: 'bg-green-500',
                    },
                    {
                      label: 'In Progress',
                      count: stats.inProgressChallenges,
                      percentage: stats.inProgressPercentage,
                      color: 'bg-purple-500',
                    },
                    {
                      label: 'Not Started',
                      count: stats.notStartedChallenges,
                      percentage: stats.notStartedPercentage,
                      color: 'bg-slate-400',
                    },
                  ].map((item) => (
                    <div key={item.label} className="flex items-center gap-3">
                      <span className={`size-3 shrink-0 rounded-full ${item.color}`} />
                      <div>
                        <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                          {item.label}
                        </p>
                        <p className="text-lg font-bold text-slate-900 dark:text-white">
                          {item.count}
                          <span className="ml-2 text-xs font-normal text-slate-500">
                            ({Math.round(item.percentage)}%)
                          </span>
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>

          {/* Individual Challenge Progress */}
          <section className="mb-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-6">
              <h3 className="text-xl font-semibold text-slate-800 dark:text-white">
                Progress by Challenge 📊
              </h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Track your progress across individual learning goals.
              </p>
            </div>

            {loading ? (
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Loading challenge progress...
              </p>
            ) : progressAnalytics.sortedChallenges.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-slate-500 dark:border-slate-700 dark:text-slate-400">
                Your challenge progress will appear here after creating a challenge.
              </p>
            ) : (
              <div className="space-y-6">
                {progressAnalytics.sortedChallenges.map((challenge) => {
                  const progress = Math.min(
                    100,
                    Math.max(0, challenge.progress ?? 0),
                  )

                  return (
                    <div key={challenge.id}>
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold text-slate-800 dark:text-white">
                            {challenge.title}
                          </p>
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            {getProgressLabel(progress)}
                          </p>
                        </div>

                        <span className="text-sm font-bold text-slate-700 dark:text-slate-300">
                          {progress}%
                        </span>
                      </div>

                      <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div
                          className={`h-full rounded-full transition-all duration-700 ${getProgressColor(progress)}`}
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>

          {/* Learning Insights */}
          <section className="mb-10">
            <h3 className="mb-5 text-xl font-semibold text-slate-800 dark:text-white">
              Learning Insights 💡
            </h3>

            <div className="grid gap-5 lg:grid-cols-2">

              {/* Best Performing Challenge */}
              <div className="rounded-2xl border border-green-200 bg-green-50 p-6 dark:border-green-900 dark:bg-green-950/20">
                <div className="flex items-center gap-3">
                  <span className="text-3xl">🏆</span>
                  <div>
                    <h4 className="font-semibold text-green-800 dark:text-green-300">
                      Best Performing Challenge
                    </h4>
                    <p className="text-sm text-green-700 dark:text-green-400">
                      Your highest progress so far
                    </p>
                  </div>
                </div>

                {!loading && progressAnalytics.bestChallenge ? (
                  <>
                    <p className="mt-5 text-xl font-bold text-slate-900 dark:text-white">
                      {progressAnalytics.bestChallenge.title}
                    </p>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                      {progressAnalytics.bestChallenge.progress ?? 0}% completed
                    </p>
                  </>
                ) : (
                  <p className="mt-5 text-sm text-slate-600 dark:text-slate-300">
                    Start working on a challenge to see your best performance.
                  </p>
                )}
              </div>

              {/* Attention Needed */}
              <div className="rounded-2xl border border-orange-200 bg-orange-50 p-6 dark:border-orange-900 dark:bg-orange-950/20">
                <div className="flex items-center gap-3">
                  <span className="text-3xl">🎯</span>
                  <div>
                    <h4 className="font-semibold text-orange-800 dark:text-orange-300">
                      Needs Attention
                    </h4>
                    <p className="text-sm text-orange-700 dark:text-orange-400">
                      Challenges below 30% progress
                    </p>
                  </div>
                </div>

                {loading ? (
                  <p className="mt-5 text-sm text-slate-600 dark:text-slate-300">
                    Calculating insights...
                  </p>
                ) : progressAnalytics.attentionChallenges.length > 0 ? (
                  <div className="mt-4 space-y-3">
                    {progressAnalytics.attentionChallenges
                      .slice(0, 3)
                      .map((challenge) => (
                        <div
                          key={challenge.id}
                          className="flex items-center justify-between gap-3"
                        >
                          <p className="truncate text-sm font-medium text-slate-800 dark:text-white">
                            {challenge.title}
                          </p>
                          <span className="shrink-0 text-sm font-semibold text-orange-700 dark:text-orange-400">
                            {challenge.progress ?? 0}%
                          </span>
                        </div>
                      ))}
                  </div>
                ) : (
                  <p className="mt-5 text-sm text-slate-600 dark:text-slate-300">
                    Great work! All your challenges are above 30% progress.
                  </p>
                )}
              </div>
            </div>

            {/* Smart Learning Message */}
            {!loading && (
              <div className="mt-5 rounded-2xl border border-purple-200 bg-purple-50 p-6 dark:border-purple-900 dark:bg-purple-950/20">
                <div className="flex items-start gap-3">
                  <span className="text-2xl">✨</span>
                  <div>
                    <h4 className="font-semibold text-purple-900 dark:text-purple-300">
                      Your Learning Summary
                    </h4>

                    <p className="mt-2 text-sm leading-6 text-purple-800 dark:text-purple-200">
                      {stats.totalChallenges === 0
                        ? 'Your learning journey starts with one small step. Create your first challenge and begin!'
                        : stats.completedChallenges === stats.totalChallenges
                          ? 'Amazing achievement! You have completed all your challenges. Set a new goal and keep growing!'
                          : stats.overallCompletionRate >= 70
                            ? 'Excellent progress! You are getting close to completing your learning goals. Keep the momentum going!'
                            : stats.overallCompletionRate >= 30
                              ? 'You are making good progress. Stay consistent and keep working towards your remaining goals!'
                              : 'Every expert starts somewhere. Focus on one challenge at a time and build a consistent learning habit.'}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* Recent Challenges */}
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
                    onProgressUpdate={handleProgressUpdate}
                    updating={updatingId === challenge.id}
                  />
                ))}
              </div>
            )}
          </section>

          {/* All Challenges */}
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
                    onProgressUpdate={handleProgressUpdate}
                    updating={updatingId === challenge.id}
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
