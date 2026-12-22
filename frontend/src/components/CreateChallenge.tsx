
import { useState } from 'react'
import type { FormEvent } from 'react'

import { createChallenge } from '../services/api'
import type { ChallengeCreate } from '../types/challenge'

interface CreateChallengeProps {
  onCreated: () => void
  onClose: () => void
}

function CreateChallenge({ onCreated, onClose }: CreateChallengeProps) {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [duration, setDuration] = useState('')
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setError('')

    if (title.trim().length < 3) {
      setError('Title must contain at least 3 characters.')
      return
    }

    if (title.trim().length > 100) {
      setError('Title cannot exceed 100 characters.')
      return
    }

    const days = Number(duration)

    if (
      !duration ||
      !Number.isInteger(days) ||
      days < 1 ||
      days > 365
    ) {
      setError('Duration must be a whole number between 1 and 365.')
      return
    }

    const challengeData: ChallengeCreate = {
      title: title.trim(),
      description: description.trim() || null,
      duration: days,
      progress,
    }

    try {
      setSaving(true)
      await createChallenge(challengeData)
      onCreated()
      onClose()
    } catch (err) {
      console.error('Failed to create challenge:', err)
      setError('Unable to create challenge. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const inputClasses =
    'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 placeholder:text-slate-400 outline-none focus:border-purple-500 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:placeholder:text-slate-500'

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/40 p-4">
      <div className="my-auto w-full max-w-md rounded-2xl bg-white p-6 shadow-xl dark:bg-slate-900">

        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            Create Challenge
          </h2>

          <button
            type="button"
            onClick={onClose}
            className="text-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
          >
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Challenge Title
            </label>

            <input
              type="text"
              required
              minLength={3}
              maxLength={100}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Example: Learn React"
              className={inputClasses}
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Description
            </label>

            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What do you want to achieve?"
              rows={3}
              className={inputClasses}
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Duration (days)
            </label>

            <input
              type="number"
              min="1"
              max="365"
              step="1"
              required
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              placeholder="Example: 30"
              className={inputClasses}
            />
          </div>

          {/* Progress Field */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <label
                htmlFor="create-progress"
                className="text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Progress
              </label>

              <span className="font-semibold text-purple-600 dark:text-purple-400">
                {progress}%
              </span>
            </div>

            <input
              id="create-progress"
              type="range"
              min="0"
              max="100"
              step="5"
              value={progress}
              onChange={(e) => setProgress(Number(e.target.value))}
              className="w-full cursor-pointer accent-purple-600"
            />

            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              How much of this challenge have you completed?
            </p>
          </div>

          {error && (
            <p className="text-sm text-red-600 dark:text-red-400" role="alert">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-lg border border-slate-300 px-4 py-2 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-purple-600 px-4 py-2 font-semibold text-white hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? 'Creating...' : 'Create Challenge'}
            </button>
          </div>

        </form>
      </div>
    </div>
  )
}

export default CreateChallenge
