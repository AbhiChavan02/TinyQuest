
function Header() {
  const name = localStorage.getItem('tinyquest-name') || 'Abhi'

  const initials = name.trim()
    ? name.trim().charAt(0).toUpperCase()
    : '?'

  return (
    <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4 dark:border-slate-800 dark:bg-slate-900">
      <div>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Welcome back, {name}!
        </p>

        <h2 className="text-xl font-semibold text-slate-800 dark:text-white">
          Your Dashboard
        </h2>
      </div>

      <div
        title={name}
        className="flex size-10 items-center justify-center rounded-full bg-purple-100 font-bold text-purple-700 dark:bg-purple-900/40 dark:text-purple-300"
      >
        {initials}
      </div>
    </header>
  )
}

export default Header
