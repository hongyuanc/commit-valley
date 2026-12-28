declare module 'gifenc' {
  export type Palette = number[][]
  export function quantize(pixels: Uint8ClampedArray, colors: number): Palette
  export function applyPalette(pixels: Uint8ClampedArray, palette: Palette): Uint8Array
  export function GIFEncoder(): {
    writeFrame(
      data: Uint8Array,
      width: number,
      height: number,
      options: {
        palette?: Palette
        transparent: boolean
        transparentIndex: number
        dispose: number
        delay: number
        repeat: number
      },
    ): void
    finish(): void
    bytesView(): Uint8Array
    bytes(): Uint8Array<ArrayBuffer>
  }
}
