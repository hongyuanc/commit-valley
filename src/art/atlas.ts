// Shared native slots for meadow.png and the two themed village sheets.
export const village = {
  library: [0, 0, 42, 42],
  chapel: [63, 0, 43, 59],
  keep: [107, 0, 54, 58],
  mill: [162, 0, 34, 58],
  tower: [197, 0, 28, 58],
  hall: [0, 67, 49, 57],
  peak: [50, 67, 69, 56],
  treehouse: [120, 67, 55, 53],
  ruins: [176, 67, 39, 52],
  observatory: [216, 67, 39, 43],
  inn: [0, 125, 47, 42],
  bakery: [48, 125, 42, 42],
  barn: [91, 125, 39, 38],
  crag: [131, 125, 53, 38],
  spruce: [185, 125, 24, 37],
  gables: [210, 125, 36, 36],
  homestead: [0, 168, 33, 35],
  smithy: [34, 168, 35, 35],
  cottage: [70, 168, 31, 34],
  cabin: [102, 168, 31, 31],
  thatch: [134, 168, 29, 31],
  poplar: [164, 168, 12, 26],
  blossom: [177, 168, 27, 25],
  ancient: [205, 168, 32, 25],
  fountain: [0, 204, 22, 24],
  fir: [23, 204, 18, 24],
  tent: [42, 204, 24, 22],
  wagon: [67, 204, 23, 22],
  oak: [91, 204, 23, 22],
  market: [115, 204, 22, 21],
  apple: [138, 204, 20, 19],
  well: [159, 204, 15, 18],
  pine: [175, 204, 12, 17],
  sapling: [188, 204, 15, 16],
  boulder: [204, 204, 18, 13],
  shrub: [223, 204, 14, 9],
  rock: [238, 204, 11, 8],
  bush: [0, 229, 10, 7],
} as const

// Two additional cherry canopies fit the same decorative planting slots
// in Sakura. The named map trees keep their own species.
export const cherry = { oak: [0, 44, 23, 22], fir: [43, 0, 18, 24] } as const

// Native sprite rectangles in landmarks.png.
export const capitals = {
  lighthouse: [0, 0, 29, 57],
  clockHall: [30, 0, 35, 54],
  watermill: [66, 0, 40, 42],
} as const

// Native sprite rectangles in rewards.png.
export const rewards = {
  worldTree: [0, 0, 63, 64],
  scaffold: [64, 0, 44, 56],
  airship: [109, 0, 54, 47],
  camp: [164, 0, 46, 44],
  forge: [0, 65, 44, 42],
  harbor: [45, 65, 42, 36],
  dragon: [88, 65, 35, 26],
} as const

export const frames = { ...village, ...capitals, ...rewards } as const
export type Sprite = keyof typeof frames
