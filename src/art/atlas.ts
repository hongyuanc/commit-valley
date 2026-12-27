// Source rectangles in meadow.png, measured in native pixels.
export const village = {
  keep: [0, 0, 84, 91],
  observatory: [85, 0, 52, 70],
  chapel: [138, 0, 43, 59],
  mill: [182, 0, 34, 58],
  tower: [217, 0, 28, 58],
  hall: [0, 92, 49, 57],
  peak: [50, 92, 69, 56],
  treehouse: [120, 92, 55, 53],
  ruins: [176, 92, 39, 52],
  inn: [0, 150, 47, 42],
  bakery: [48, 150, 42, 42],
  barn: [91, 150, 39, 38],
  crag: [131, 150, 53, 38],
  spruce: [185, 150, 24, 37],
  gables: [210, 150, 36, 36],
  homestead: [0, 193, 33, 35],
  smithy: [34, 193, 35, 35],
  cottage: [70, 193, 31, 34],
  cabin: [102, 193, 31, 31],
  thatch: [134, 193, 29, 31],
  poplar: [164, 193, 12, 26],
  blossom: [177, 193, 27, 25],
  ancient: [205, 193, 32, 25],
  fountain: [0, 229, 22, 24],
  fir: [23, 229, 18, 24],
  tent: [42, 229, 24, 22],
  wagon: [67, 229, 23, 22],
  oak: [91, 229, 23, 22],
  market: [115, 229, 22, 21],
  apple: [138, 229, 20, 19],
  well: [159, 229, 15, 18],
  pine: [175, 229, 12, 17],
  sapling: [188, 229, 15, 16],
  boulder: [204, 229, 18, 13],
  shrub: [223, 229, 14, 9],
  rock: [238, 229, 11, 8],
  bush: [0, 254, 10, 7],
} as const

// Companion sheet, landmarks.png.
export const capitals = {
  palaceOak: [0, 0, 84, 94],
  clockHall: [85, 0, 76, 91],
  lighthouse: [162, 0, 56, 88],
  skyPalace: [219, 0, 70, 92],
  watermill: [290, 0, 40, 42],
} as const

// Achievement sheet, rewards.png.
export const rewards = {
  citadel: [0, 0, 73, 94],
  forge: [74, 0, 44, 50],
  worldTree: [119, 0, 63, 64],
  airship: [183, 0, 54, 47],
  scaffold: [0, 95, 44, 56],
  harbor: [45, 95, 51, 56],
  camp: [97, 95, 46, 44],
  dragon: [144, 95, 35, 26],
} as const
export const frames = { ...village, ...capitals, ...rewards } as const
export type Sprite = keyof typeof frames
