import { createCanvas, GlobalFonts, Image, Path2D } from '@napi-rs/canvas'
import jersey from '@fontsource/jersey-10/files/jersey-10-latin-400-normal.woff2'
import nunito from '@fontsource-variable/nunito/files/nunito-latin-wght-normal.woff2'

// The scene only uses the Canvas 2D subset supported by both backends.
// Keep the native bindings and their narrower types at this boundary.
export const canvas = (width: number, height: number) =>
  createCanvas(width, height) as unknown as HTMLCanvasElement
export const image = () => new Image() as unknown as HTMLImageElement
export const path = (data: string) => new Path2D(data) as unknown as globalThis.Path2D

let ready = false
export async function loadFonts() {
  if (ready) return
  for (const [family, url] of [
    ['Jersey 10', jersey],
    ['Nunito Variable', nunito],
  ]) {
    const bytes = Buffer.from(url.split(',')[1], 'base64')
    if (!GlobalFonts.register(bytes, family)) throw new Error('Missing image font')
  }
  ready = true
}
