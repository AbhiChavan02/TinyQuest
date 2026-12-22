
import { NavLink } from 'react-router-dom'

function Sidebar() {
  const linkClasses = ({ isActive }: { isActive: boolean }) =>
  `block rounded-xl px-4 py-3 font-semibold transition ${
    isActive
      ? 'bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300'
      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
  }`

  return (
    <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900 md:block">
      <h1 className="text-2xl font-bold text-purple-700">
        TinyQuest
      </h1>

      <nav className="mt-10 space-y-2">
        <NavLink to="/" end className={linkClasses}>
          Dashboard
        </NavLink>

        <NavLink to="/challenges" className={linkClasses}>
          My Challenges
        </NavLink>

        <NavLink to="/settings" className={linkClasses}>
          Settings
        </NavLink>
      </nav>
    </aside>
  )
}

export default Sidebar
