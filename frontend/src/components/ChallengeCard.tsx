
import type { Challenge } from '../types/challenge'

interface ChallengeCardProps {
  challenge: Challenge
  onEdit: (challenge: Challenge) => void
  onDelete: (id: string) => void | Promise<void>
  onView?: () => void
  onProgressUpdate: (challenge: Challenge, progress: number) => void
  updating?: boolean
}

function ChallengeCard({
  challenge,
  onEdit,
  onDelete,
  onView,
  onProgressUpdate,
  updating = false,
}: ChallengeCardProps) {
  const progress = Math.min(100, Math.max(0, challenge.progress ?? 0))

  const status =
    progress === 100
      ? 'Completed'
      : progress === 0
        ? 'Not Started'
        : 'In Progress'

  const statusColor =
    progress === 100
      ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
      : progress === 0
        ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
        : 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400'

  const progressColor =
    progress === 100
      ? 'bg-green-500'
      : progress >= 50
        ? 'bg-purple-500'
        : 'bg-blue-500'

  const changeProgress = (amount: number) => {
    const nextProgress = Math.min(100, Math.max(0, progress + amount))
    if (nextProgress !== progress) {
      onProgressUpdate(challenge, nextProgress)
    }
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md dark:border-slate-800 dark:bg-slate-900">

      {/* Title and Status */}
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            {challenge.title}
          </h3>

          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {challenge.duration} days
          </p>
        </div>

        <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${statusColor}`}>
          {status}
        </span>
      </div>

      {/* Description */}
      <p className="mb-5 min-h-10 text-sm text-slate-600 dark:text-slate-400">
        {challenge.description || 'No description provided.'}
      </p>

      {/* Progress */}
      <div className="mb-4">
        <div className="mb-2 flex justify-between text-sm">
          <span className="font-medium text-slate-700 dark:text-slate-300">
            Progress
          </span>

          <span className="font-semibold text-slate-900 dark:text-white">
            {progress}%
          </span>
        </div>

        <div
          className="h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${challenge.title} progress`}
        >
          <div
            className={`h-full rounded-full transition-all duration-300 ${progressColor}`}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Quick Progress Controls */}
      <div className="mb-5 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          Update Progress
        </p>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={updating || progress === 0}
            onClick={() => changeProgress(-10)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            −10%
          </button>

          <button
            type="button"
            disabled={updating || progress === 100}
            onClick={() => changeProgress(10)}
            className="rounded-lg bg-purple-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-purple-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            +10%
          </button>

          <button
            type="button"
            disabled={updating || progress === 100}
            onClick={() => changeProgress(100 - progress)}
            className="rounded-lg bg-green-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {updating ? 'Saving...' : 'Complete'}
          </button>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
        {onView && (
          <button
            type="button"
            onClick={onView}
            className="rounded-lg bg-purple-600 px-3 py-2 text-sm font-medium text-white transition hover:bg-purple-700"
          >
            View Details
          </button>
        )}

        <button
          type="button"
          onClick={() => onEdit(challenge)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          Edit
        </button>

        <button
          type="button"
          disabled={updating}
          onClick={() => void onDelete(challenge.id)}
          className="rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:opacity-40 dark:border-red-900/50 dark:text-red-400 dark:hover:bg-red-900/20"
        >
          Delete
        </button>
      </div>
    </div>
  )
}

export default ChallengeCard
