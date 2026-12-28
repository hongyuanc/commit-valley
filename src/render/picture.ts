import { image as createImage } from '#canvas'

// One source per piece of art for the lifetime of the page. SVG image
// references and CSS backgrounds can otherwise request the source again
// when the player switches themes, even after a successful image.decode().
export function picture(url: string) {
  const image = createImage()
  let pending: Promise<HTMLImageElement> | undefined
  let retry = false
  async function read() {
    if (url.startsWith('data:')) image.src = url
    else {
      const response = await fetch(url, { cache: retry ? 'reload' : 'default' })
      if (!response.ok) throw new Error('Missing artwork')
      image.src = URL.createObjectURL(await response.blob())
    }
    try {
      await image.decode()
      return image
    } catch (error) {
      if (image.src.startsWith('blob:')) URL.revokeObjectURL(image.src)
      throw error
    }
  }
  function load() {
    pending ??= read().catch((error) => {
      retry = true
      pending = undefined
      throw error
    })
    return pending
  }
  return { image, load }
}
