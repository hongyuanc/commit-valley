import type { Film } from './film'
import { surface } from '../render/pixels'

export function png(movie: Film, scale: number, frame = 0) {
  const tile = surface(movie.width, movie.height)
  movie.draw(tile, frame)
  const image = surface(movie.width * scale, movie.height * scale)
  image.drawImage(tile.canvas, 0, 0, image.canvas.width, image.canvas.height)
  return new Promise<Blob>((resolve, reject) =>
    image.canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Image creation failed'))),
      'image/png',
    ),
  )
}

export function save(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30_000)
}
