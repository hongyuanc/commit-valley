// The drawing coordinates describe the elder at 68 × 74. Snap the vertices
// before rasterizing, so a contour is one village pixel at every distance.
export class DragonGrid {
  readonly width: number
  readonly height: number
  readonly pixels: Uint8Array

  constructor(readonly scale: number) {
    this.width = Math.round(scale * 34)
    this.height = Math.round(scale * 37)
    this.pixels = new Uint8Array(this.width * this.height)
  }

  private snap(x: number) {
    return Math.round(((x + 0.5) * this.scale) / 2 - 0.5)
  }

  private paint(x: number, y: number, color: number) {
    if (x >= 0 && x < this.width && y >= 0 && y < this.height)
      this.pixels[x + this.width * y] = color
  }

  dot(color: number, x: number, y: number) {
    this.paint(this.snap(x), this.snap(y), color)
  }

  private edge(color: number, x: number, y: number, u: number, v: number) {
    const n = Math.max(1, Math.abs(u - x), Math.abs(v - y))
    for (let k = 0; k <= n; k++)
      this.paint(Math.round(x + ((u - x) * k) / n), Math.round(y + ((v - y) * k) / n), color)
  }

  line(color: number, ...points: number[]) {
    for (let i = 2; i < points.length; i += 2)
      this.edge(
        color,
        this.snap(points[i - 2]),
        this.snap(points[i - 1]),
        this.snap(points[i]),
        this.snap(points[i + 1]),
      )
  }

  // Fill spans between pairs of intersections, including scalloped wing edges.
  private polygon(color: number, rim: number, points: number[]) {
    const p = points.map((v) => this.snap(v))
    const ys = p.filter((_, i) => i % 2)
    const end = Math.max(...ys)
    for (let y = Math.min(...ys); y < end; y++) {
      const xs: number[] = []
      for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
        const a = p[j + 1],
          b = p[i + 1]
        if (a <= y !== b <= y) xs.push(p[j] + ((p[i] - p[j]) * (y - a)) / (b - a))
      }
      xs.sort((a, b) => a - b)
      for (let i = 0; i < xs.length; i += 2) {
        for (let x = Math.ceil(xs[i]); x <= xs[i + 1]; x++) this.paint(x, y, color)
      }
    }
    for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2)
      this.edge(rim, p[j], p[j + 1], p[i], p[i + 1])
  }

  fill(color: number, ...points: number[]) {
    this.polygon(color, color, points)
  }
  shape(color: number, ...points: number[]) {
    this.polygon(color, 1, points)
  }
}
