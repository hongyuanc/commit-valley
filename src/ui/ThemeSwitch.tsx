import { useRef, type KeyboardEvent } from 'react'
import { themeName, themes, type Theme } from '../world/themes'
import { Mini } from './icons'
import { useTheme } from './Theme'

const art = { meadow: 'cottage', sakura: 'blossom', neon: 'pine' } as const

export function ThemeSwitch({ pick }: { pick: (value: Theme) => void }) {
  const current = useTheme()
  const group = useRef<HTMLDivElement>(null)
  function navigate(e: KeyboardEvent, i: number) {
    const key = e.key
    if (!['ArrowRight', 'ArrowLeft', 'Home', 'End'].includes(key)) return
    e.preventDefault()
    const step = key === 'ArrowRight' ? 1 : -1
    const index =
      key === 'Home'
        ? 0
        : key === 'End'
          ? themes.length - 1
          : (i + themes.length + step) % themes.length
    group.current?.querySelectorAll('button')[index].focus({ preventScroll: true })
    pick(themes[index])
  }
  return (
    <div className="theme-switch paper" role="group" aria-label="Valley theme" ref={group}>
      {themes.map((theme, i) => (
        <button
          key={theme}
          type="button"
          className="bare"
          data-skin={theme}
          aria-label={themeName[theme]}
          aria-pressed={theme === current}
          title={themeName[theme]}
          onClick={() => pick(theme)}
          onKeyDown={(e) => navigate(e, i)}
        >
          <Mini kind={art[theme]} skin={theme} size={25} />
          <span>{themeName[theme]}</span>
        </button>
      ))}
    </div>
  )
}
