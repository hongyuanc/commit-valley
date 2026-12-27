export const themes = ['meadow', 'sakura', 'neon'] as const
export type Theme = (typeof themes)[number]
export const themeName: Record<Theme, string> = { meadow: 'Meadow', sakura: 'Sakura', neon: 'Neon' }

export function isTheme(value: unknown): value is Theme {
  return themes.some((theme) => theme === value)
}
