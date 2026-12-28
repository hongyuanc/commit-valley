import { skylinePlan } from '../world/skyline'
import type { World } from '../world/model'
import type { Theme } from '../world/themes'
import { frames } from '../art/atlas'
import { sheets } from './artwork'
import { pennants } from './pennants'
import { box, line, oval, surface, type Pen } from './pixels'

const ivory = ['#40283e', '#825061', '#b2857e', '#edbd92', '#ffe1ae', '#fff5ce']
const porcelain = ['#311f39', '#8e3041', '#d14b33', '#e97f48', '#ffe5b5', '#fffdeb']
const alloy = ['#161331', '#322456', '#433b7a', '#7366ac', '#9e92d9', '#a9daff']
const lacquer = ['#34203c', '#184052', '#207673', '#33b7a0', '#ffcb5f', '#fff5b4']
const slate = ['#2d1c3a', '#293466', '#325395', '#4e88ce', '#8ed7f4', '#fff4be']
const gilt = ['#592032', '#9c3425', '#db6224', '#ffa522', '#ffdc58', '#fff8ae']
const cobalt = ['#140f32', '#282059', '#2444a6', '#1ca9ff', '#50ffff', '#dcfaff']

// The lower arcade disappears behind the original gatehouse. Upper roof
// lines taper in courses, leaving the lantern and its finial in open sky.
function turret(
  p: Pen,
  x: number,
  foot: number,
  r: number,
  top: number,
  theme: Theme,
  roof: string[],
  dome = false,
) {
  const stone = theme === 'neon' ? alloy : theme === 'sakura' ? porcelain : ivory
  const crown = top + Math.round(r * (dome ? 1.1 : theme === 'neon' ? 1.3 : 1.84))
  for (let u = -r; u <= r; u++) {
    const edge = Math.abs(u) === r
    const dy = Math.floor((r - Math.abs(u)) / 2)
    for (let y = crown; y <= foot; y++) {
      const j = y - crown
      const seam = j % 5 === 0 || (u + Math.floor(j / 5) * 3) % 7 === 0
      const band = j === 2 || j === 4 || j === 18 || j === 20
      const c = u < 0 ? 4 : u < r * 0.65 ? 3 : 2
      box(
        p,
        x + u,
        y + dy,
        1,
        1,
        stone[
          edge || y === foot ? 0 : band ? 1 : j === 3 || j === 19 || u === 1 ? 5 : c - Number(seam)
        ],
      )
    }
  }
  for (const side of [-1, 1]) {
    const cx = x + side * Math.ceil(r * 0.47),
      y = crown + Math.floor(r / 4) + 7
    box(p, cx - 2, y, 5, 10, stone[1])
    box(p, cx - 1, y - 1, 3, 10, stone[0])
    box(p, cx - 1, y + 1, 2, 6, roof[3])
    box(p, cx - 1, y + 1, 1, 4, roof[5])
    box(p, cx - 2, y + 4, 5, 1, stone[1])
    box(p, cx - 3, y + 9, 6, 1, stone[5])
    if (theme === 'neon') box(p, cx - 1, y + 12, 2, Math.max(1, foot - y - 13), '#fb4da7')
  }
  const h = crown - top
  for (let j = 0; j <= h + 2; j++) {
    const f = Math.min(1, j / h)
    const half = Math.round(
      (r + 3) * (dome ? Math.sqrt(f * (2 - f)) : theme === 'neon' ? 0.42 + f * 0.58 : f ** 1.22),
    )
    for (let i = -half; i <= half; i++) {
      const dy = Math.floor((half - Math.abs(i)) * (dome ? 0.19 : 0.48))
      const rim = j > h - 2
      const c = i < -half * 0.68 ? 2 : i < -half * 0.36 ? 4 : i < 0 ? 3 : i < half * 0.7 ? 2 : 1
      const tile = j % 4 === 0 || (i + Math.floor(j / 4) * 3) % 7 === 0
      const shade =
        j === h || j === h + 2 || Math.abs(i) === half
          ? 0
          : rim
            ? j === h + 1
              ? 4
              : 2
            : i === 0
              ? 5
              : Math.max(1, c - Number(tile))
      box(p, x + i, top + j + dy, 1, 2, roof[shade])
    }
  }
  if (theme === 'sakura' && !dome) {
    for (const side of [-1, 1])
      for (let i = 0; i < 6; i++)
        box(p, x + side * (r + i), crown + 2 - Math.floor((i * i) / 7), 1, 3, roof[i === 5 ? 4 : 0])
  }
  box(p, x - 1, top - 5, 3, 7, stone[0])
  box(p, x, top - 5, 1, 6, roof[4])
  oval(p, x, top - 5, 2, 2, roof[0])
  box(p, x - 1, top - 6, 3, 2, theme === 'neon' ? '#ff4ad0' : '#ffcb38')
  box(p, x - 1, top - 6, 2, 1, roof[5])
}

function halo(p: Pen, x: number, y: number, r: number, theme: Theme) {
  const glow = theme === 'neon' ? '#43f8ff' : '#ffe479'
  for (let i = 0; i < 16; i++) {
    const angle = (Math.PI * i) / 8,
      dx = Math.sin(angle),
      dy = Math.cos(angle)
    line(
      p,
      [x + r * dx, y + r * dy],
      [x + (r + (i % 2 ? 3 : 6)) * dx, y + (r + (i % 2 ? 3 : 6)) * dy],
      glow,
    )
  }
  oval(p, x, y, r, r, '#8b402b')
  oval(p, x, y, r - 1, r - 1, glow)
  oval(p, x, y, r - 3, r - 3, theme === 'neon' ? '#b033b3' : '#ec6233')
  for (let i = -2; i <= 2; i++)
    box(p, x + i, y - 5 + Math.abs(i) * 2, 1, 11 - Math.abs(i) * 4, '#fffcd8')
  box(p, x - 4, y, 9, 1, '#fffcd8')
}

export function hilltop(world: World) {
  const plan = skylinePlan(world)
  if (!plan) return
  const { land, theme, personal } = world
  const [x, y] = land.seat
  const { choice, top, height, cathedral, mature } = plan
  const roof =
    theme === 'neon'
      ? cobalt
      : theme === 'sakura'
        ? lacquer
        : land.kind === 'town' || cathedral
          ? gilt
          : slate
  const p = surface(110, 110)
  p.translate(55, 104 - y)
  p.imageSmoothingEnabled = false
  if (choice === 'canopy') {
    const [sx, sy, w, h] = frames[personal?.focal ? 'worldTree' : 'treehouse']
    const sheet = personal?.focal ? sheets[theme].rewards : sheets[theme].village
    p.drawImage(sheet, sx, sy, w, h, -43, top, 86, height - 9)
  } else {
    const dome = choice === 'orrery'
    const twin = choice === 'cathedral'
    if (mature || twin || choice === 'belfry') {
      turret(p, -21, y - 19, 7, top + (twin ? 6 : 22), theme, roof)
      turret(p, 20, y - 20, 7, top + (twin ? 6 : 15), theme, roof)
    }
    turret(p, -3, y - 23, dome ? 15 : 11, top + (twin ? 15 : 0), theme, roof, dome)
    if (twin || choice === 'belfry') {
      const cy = top + (twin ? 22 : 15)
      if (twin) halo(p, -3, cy, 10, theme)
      else {
        oval(p, -3, cy + 7, 8, 8, roof[0])
        oval(p, -3, cy + 7, 7, 7, roof[4])
        oval(p, -3, cy + 7, 6, 6, '#fff6cf')
        line(p, [-3, cy + 2], [-3, cy + 7], roof[0])
        line(p, [-3, cy + 7], [1, cy + 9], roof[0])
      }
    } else if (dome) {
      for (let i = 0; i < 122; i++) {
        const u = (i * Math.PI) / 61
        box(p, -3 + Math.cos(u) * 23, top + 10 + Math.sin(u) * 6 - Math.cos(u) * 9, 2, 1, roof[4])
      }
    } else {
      box(p, -4, top - 13, 2, 11, roof[0])
      box(p, -4, top - 13, 1, 11, gilt[4])
      if (cathedral) halo(p, -3, top + 24, 7, theme)
    }
  }
  return (dest: Pen, t: number | null, mask: boolean) => {
    if (mask) dest.globalCompositeOperation = 'destination-out'
    dest.drawImage(p.canvas, x - 55, y - 104)
    if (mask) dest.globalCompositeOperation = 'source-over'
    if (t === null) return
    if (choice === 'spires') pennants(dest, [[0, 0, 22, 8, 0]], x - 2, top - 13, world.identity, t)
    if (choice === 'orrery') {
      const a = (Math.PI * t) / 6
      const u = x - 3 + Math.cos(a) * 23,
        v = top + 10 + Math.sin(a) * 6 - Math.cos(a) * 9
      oval(dest, u, v, 3, 3, roof[1])
      oval(dest, u, v, 2, 2, roof[4])
      box(dest, u - 1, v - 1, 2, 2, roof[5])
    }
  }
}
