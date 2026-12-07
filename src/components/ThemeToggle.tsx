import { useTheme } from '../lib/theme'

export function ThemeToggle() {
  const { theme, toggle } = useTheme()
  const dark = theme === 'dark'

  return (
    <button
      type="button"
      onClick={toggle}
      title={dark ? 'Passer en thème clair' : 'Passer en thème sombre'}
      aria-label={dark ? 'Passer en thème clair' : 'Passer en thème sombre'}
      className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-lg hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 cursor-pointer"
    >
      {dark ? '☀️' : '🌙'}
    </button>
  )
}
