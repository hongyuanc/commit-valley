import type { Film } from './film'
import { surface } from '../render/pixels'

export function png(movie: Film, scale: number, frame = 0) {
  const tile = surface(movie.width, movie.height)
  movie.draw(tile, frame)
  const image = surface(movie.width * scale, movie.height * scale)
  image.drawImage(tile.canvas, 0, 0, image.canvas.width, image.canvas.height)
  // PNG downloads stay under 1.6 megapixels. Encode on the download
  // click so a background or busy tab doesn't wait for an idle toBlob task.
  const prefix = 'data:image/png;base64,'
  const encoded = image.canvas.toDataURL('image/png')
  if (!encoded.startsWith(prefix)) throw new Error('Image creation failed')
  const binary = atob(encoded.slice(prefix.length))
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < bytes.length; i++) bytes[i] = binary.charCodeAt(i)
  return new Blob([bytes], { type: 'image/png' })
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
