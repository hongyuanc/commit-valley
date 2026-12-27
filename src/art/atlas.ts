// Source rectangles in meadow.png, measured in native pixels.
export const frames = {
  keep: [0, 0, 84, 91],
  chapel: [85, 0, 43, 59],
  mill: [129, 0, 34, 58],
  tower: [164, 0, 28, 58],
  hall: [193, 0, 49, 57],
  peak: [0, 92, 69, 56],
  inn: [70, 92, 47, 42],
  bakery: [118, 92, 42, 42],
  barn: [161, 92, 39, 38],
  homestead: [201, 92, 33, 35],
  smithy: [0, 149, 35, 35],
  cottage: [36, 149, 31, 34],
  poplar: [68, 149, 12, 26],
  blossom: [81, 149, 27, 25],
  ancient: [109, 149, 32, 25],
  fir: [142, 149, 18, 24],
  oak: [161, 149, 23, 22],
  market: [185, 149, 22, 21],
  apple: [208, 149, 20, 19],
  well: [229, 149, 15, 18],
  rock: [245, 149, 11, 8],
  bush: [0, 185, 10, 7],
} as const

export type Sprite = keyof typeof frames
