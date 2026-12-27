import { createContext, useContext } from 'react'
import type { Theme } from '../world/themes'

export const Appearance = createContext<Theme>('meadow')
export function useTheme() {
  return useContext(Appearance)
}
