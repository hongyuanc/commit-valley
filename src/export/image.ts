import type { Scene } from '../render/scene'
import { surface } from '../render/pixels'
import { WIDTH, HEIGHT } from '../world/model'

export function png(scene: Scene) {
  const tile = surface()
  scene.draw(tile, 0)
  const image = surface(WIDTH * 3, HEIGHT * 3)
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
