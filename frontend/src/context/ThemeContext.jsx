import { createContext, useContext, useEffect, useState } from 'react'
const Ctx = createContext(null)
export const useTheme = () => useContext(Ctx)

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => localStorage.getItem('mg-theme') || 'dawn')
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem('mg-theme', theme)
  }, [theme])
  return <Ctx.Provider value={{ theme, setTheme }}>{children}</Ctx.Provider>
}
