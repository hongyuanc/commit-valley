// The live image build supplies the same drawing primitives in Node.
export function canvas(width: number, height: number) {
  const element = document.createElement('canvas')
  element.width = width
  element.height = height
  return element
}

export const image = () => new Image()
export const path = (data: string) => new Path2D(data)

export async function loadFonts() {
  await Promise.all([
    document.fonts.load('34px "Jersey 10"'),
    document.fonts.load('850 14px "Nunito Variable"'),
  ])
}
