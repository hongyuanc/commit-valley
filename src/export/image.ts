import type { Film } from './film'
import type { Scene } from '../render/scene'
import { surface } from '../render/pixels'

export function png(scene: Scene, movie?: Film) {
  const card = movie?.style === 'card'
  const tile = card ? surface(movie.width, movie.height) : surface()
  if (card) movie.draw(tile, 0)
  else scene.draw(tile, 0)
  const scale = card ? 2 : 3
  const image = surface(tile.canvas.width * scale, tile.canvas.height * scale)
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
