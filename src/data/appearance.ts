import { isTheme, type Theme } from '../world/themes'

const preference = 'commit-valley/theme'

/** A shared URL selects a theme for this view. Only an explicit choice
 * changes the default for future visits in this browser. */
export function preferredTheme(requested: string | null): Theme {
  if (isTheme(requested)) return requested
  try {
    const saved = localStorage.getItem(preference)
    if (isTheme(saved)) return saved
  } catch {
    /* Private browsing still supports theme links. */
  }
  return 'meadow'
}

export function rememberTheme(theme: Theme) {
  try {
    localStorage.setItem(preference, theme)
  } catch {
    /* The URL and this tab keep the selection. */
  }
}
