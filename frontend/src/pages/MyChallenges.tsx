
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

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

function MyChallenges() {
  const navigate = useNavigate()

  const [challenges, setChallenges] = useState<Challenge[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updatingId, setUpdatingId] = useState<string | null>(null)

  const [showCreateForm, setShowCreateForm] = useState(false)
  const [editingChallenge, setEditingChallenge] =
    useState<Challenge | null>(null)

  const [searchTerm, setSearchTerm] = useState('')
  const [sortOrder, setSortOrder] = useState('title')

  const fetchChallenges = useCallback(async () => {
    try {
      setLoading(true)
      setError('')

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

  // Update challenge progress
  const handleProgressUpdate = async (
    challenge: Challenge,
    progress: number,
  ) => {
    if (updatingId) return

    try {
      setUpdatingId(challenge.id)
      setError('')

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
      console.error('Delete failed:', err)
      setError('Unable to delete challenge.')
    }
  }

  const filteredChallenges = useMemo(() => {
    const filtered = challenges.filter((challenge) =>
      challenge.title
        .toLowerCase()
        .includes(searchTerm.trim().toLowerCase()),
    )

    return [...filtered].sort((a, b) => {
      if (sortOrder === 'shortest') {
        return a.duration - b.duration
      }

      if (sortOrder === 'longest') {
        return b.duration - a.duration
      }

      return a.title.localeCompare(b.title)
    })
  }, [challenges, searchTerm, sortOrder])

  const inputClasses =
    'min-w-0 rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-400 outline-none focus:border-purple-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white dark:placeholder:text-slate-500'

  return (
    <div className="flex min-h-screen">
      <Sidebar />

      <div className="min-w-0 flex-1">
        <Header />

        <main className="p-6 md:p-8">

          {/* Page Heading */}
          <section className="mb-8">
            <h1 className="text-3xl font-bold text-slate-900 dark:text-white">
              My Challenges 🎯
            </h1>

            <p className="mt-2 text-slate-500 dark:text-slate-400">
              Manage all your learning challenges in one place.
            </p>
          </section>

          <section>
            {/* Heading and Create Button */}
            <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-xl font-semibold text-slate-800 dark:text-white">
                All Challenges ({challenges.length})
              </h2>

              <button
                type="button"
                onClick={() => setShowCreateForm(true)}
                className="rounded-xl bg-purple-600 px-5 py-3 font-semibold text-white transition hover:bg-purple-700"
              >
                + New Challenge
              </button>
            </div>

            {/* Search and Sorting */}
            <div className="mb-6 flex flex-col gap-3 sm:flex-row">
              <input
                type="search"
                placeholder="Search challenges by title..."
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                className={`flex-1 ${inputClasses}`}
              />

              <select
                value={sortOrder}
                onChange={(event) => setSortOrder(event.target.value)}
                className={inputClasses}
              >
                <option value="title">Alphabetical</option>
                <option value="shortest">Shortest Duration</option>
                <option value="longest">Longest Duration</option>
              </select>
            </div>

            {/* Loading State */}
            {loading && (
              <p className="text-slate-500 dark:text-slate-400">
                Loading challenges...
              </p>
            )}

            {/* Error State */}
            {error && (
              <p className="mb-4 text-red-600 dark:text-red-400" role="alert">
                {error}
              </p>
            )}

            {/* Empty State */}
            {!loading && !error && challenges.length === 0 && (
              <p className="text-slate-500 dark:text-slate-400">
                No challenges found. Create your first challenge!
              </p>
            )}

            {/* No Search Results */}
            {!loading &&
              !error &&
              challenges.length > 0 &&
              filteredChallenges.length === 0 && (
                <p className="text-slate-500 dark:text-slate-400">
                  No challenges match your search.
                </p>
              )}

            {/* Challenge Cards */}
            {!loading && !error && filteredChallenges.length > 0 && (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {filteredChallenges.map((challenge) => (
                  <ChallengeCard
                    key={challenge.id}
                    challenge={challenge}
                    onEdit={setEditingChallenge}
                    onDelete={handleDelete}
                    onProgressUpdate={handleProgressUpdate}
                    updating={updatingId === challenge.id}
                    onView={() =>
                      navigate(`/challenges/${challenge.id}`)
                    }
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

export default MyChallenges
