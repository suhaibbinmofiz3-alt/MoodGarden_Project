import { THEMES } from '../lib/moods'
import { useTheme } from '../context/ThemeContext'

export default function ThemeSwitcher({ onChange }) {
  const { theme, setTheme } = useTheme()
  return (
    <div className="themes" role="radiogroup" aria-label="Garden theme">
      {THEMES.map(t => (
        <button key={t.id} role="radio" aria-checked={theme === t.id} data-t={t.id}
          className={theme === t.id ? 'on' : ''}
          onClick={() => { setTheme(t.id); onChange?.(t.id) }}>{t.label}</button>
      ))}
    </div>
  )
}
