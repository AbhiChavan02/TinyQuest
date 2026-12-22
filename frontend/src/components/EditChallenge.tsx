
import { useState } from 'react'
import type { FormEvent } from 'react'

import { updateChallenge } from '../services/api'
import type { Challenge, ChallengeCreate } from '../types/challenge'

interface EditChallengeProps {
  challenge: Challenge
  onUpdated: () => void
  onClose: () => void
}

function EditChallenge({
  challenge,
  onUpdated,
  onClose,
}: EditChallengeProps) {
  const [title, setTitle] = useState(challenge.title)
  const [description, setDescription] = useState(
    challenge.description ?? '',
  )
  const [duration, setDuration] = useState(String(challenge.duration))
  const [progress, setProgress] = useState(challenge.progress ?? 0)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setError('')

    const trimmedTitle = title.trim()
    const days = Number(duration)

    if (trimmedTitle.length < 3) {
      setError('Title must contain at least 3 characters.')
      return
    }

    if (trimmedTitle.length > 100) {
      setError('Title cannot exceed 100 characters.')
      return
    }

    if (
      !duration.trim() ||
      !Number.isInteger(days) ||
      days < 1 ||
      days > 365
    ) {
      setError('Duration must be a whole number between 1 and 365.')
      return
    }

    const updatedData: ChallengeCreate = {
      title: trimmedTitle,
      description: description.trim() || null,
      duration: days,
      progress,
    }

    try {
      setLoading(true)

      await updateChallenge(challenge.id, updatedData)

      onUpdated()
      onClose()
    } catch (err) {
      console.error('Update failed:', err)
      setError('Unable to update challenge. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const inputClasses =
    'w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-slate-900 placeholder:text-slate-400 outline-none focus:border-purple-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">

      <form
        onSubmit={handleSubmit}
        className="my-auto w-full max-w-lg space-y-5 rounded-2xl bg-white p-7 shadow-xl dark:bg-slate-900"
      >

        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            Edit Challenge
          </h2>

          <button
            type="button"
            onClick={onClose}
            className="text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            ✕
          </button>
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Title
          </label>

          <input
            required
            minLength={3}
            maxLength={100}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className={inputClasses}
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Description
          </label>

          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={3}
            className={inputClasses}
          />
        </div>

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Duration (days)
          </label>

          <input
            type="number"
            required
            min={1}
            max={365}
            step={1}
            value={duration}
            onChange={(event) => setDuration(event.target.value)}
            className={inputClasses}
          />
        </div>

        {/* Progress Field */}
        <div>
          <div className="mb-2 flex items-center justify-between">
            <label
              htmlFor="edit-progress"
              className="text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Challenge Progress
            </label>

            <span className="font-semibold text-purple-600 dark:text-purple-400">
              {progress}%
            </span>
          </div>

          <input
            id="edit-progress"
            type="range"
            min="0"
            max="100"
            step="5"
            value={progress}
            onChange={(event) => setProgress(Number(event.target.value))}
            className="w-full cursor-pointer accent-purple-600"
          />

          <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Not started</span>
            <span>Completed</span>
          </div>
        </div>

        {error && (
          <p className="text-sm text-red-600 dark:text-red-400" role="alert">
            {error}
          </p>
        )}

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={loading}
            className="rounded-xl border border-slate-300 px-5 py-3 text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-purple-600 px-5 py-3 font-semibold text-white hover:bg-purple-700 disabled:opacity-50"
          >
            {loading ? 'Updating...' : 'Save Changes'}
          </button>
        </div>

      </form>
    </div>
  )
}

export default EditChallenge
