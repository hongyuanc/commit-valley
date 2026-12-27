import { box, line, oval, type Pen } from './pixels'

const timber = ['#402837', '#6e3430', '#aa5027', '#e88134', '#ffbb51', '#ffe490']

/** Two foreshortened rims share an axle. Paddles bridge the gap and dip into the mill race. */
export function waterwheel(p: Pen, x: number, y: number, t: number) {
  oval(p, x - 1, y + 9, 12, 3, '#13385199')
  box(p, x - 11, y + 9, 18, 1, '#54cfdf')
  box(p, x - 10, y + 11, 21, 1, '#a8fffc')
  const phase = (t * Math.PI) / 3
  function rim(u: number, v: number, front: boolean) {
    const tone = front ? 3 : 1
    for (let i = 0; i < 8; i++) {
      const a = phase + (i * Math.PI) / 4
      const dx = Math.round(8 * Math.cos(a)),
        dy = Math.round(10 * Math.sin(a))
      for (const [du, dv] of [
        [-1, 0],
        [0, 1],
        [1, 0],
        [0, -1],
      ]) {
        line(p, [u + du, v + dv], [u + dx + du, v + dy + dv], timber[0])
      }
      line(p, [u, v], [u + dx, v + dy], timber[tone])
    }
    for (let j = -11; j <= 11; j++)
      for (let i = -9; i <= 9; i++) {
        const r = Math.hypot(i / 8, j / 10)
        if (r > 1.13 || r < 0.75) continue
        const dark = r > 1.02 || r < 0.86
        box(p, u + i, v + j, 1, 1, timber[dark ? 0 : i + j > 2 ? tone : tone + 1])
      }
  }
  rim(x - 4, y - 2, false)
  for (let i = 0; i < 8; i++) {
    const a = phase + (i * Math.PI) / 4
    const dx = Math.round(9 * Math.cos(a)),
      dy = Math.round(11 * Math.sin(a))
    const u = x + dx,
      v = y + dy
    for (let j = -1; j <= 2; j++) {
      line(p, [u - 5, v - 2 + j], [u + 1, v + j], timber[j === -1 || j === 2 ? 0 : j === 0 ? 4 : 2])
    }
  }
  rim(x, y, true)
  oval(p, x, y, 3, 3, timber[0])
  oval(p, x, y, 2, 2, timber[3])
  box(p, x - 1, y - 1, 3, 3, timber[1])
  box(p, x - 1, y - 1, 2, 2, timber[5])
  for (let i = 0; i < 10; i++) {
    const u = (t * 2 + i * 0.157) % 1
    box(
      p,
      x + 3 - (9 + 2 * (i % 3)) * u,
      y + 11 - (2 + (i % 4)) * Math.sin(Math.PI * u),
      1 + (i % 2),
      1,
      i % 3 ? '#f9ffff' : '#9af4ff',
    )
  }
}
