import type { Sprite } from '../art/atlas'
import { populate } from './woodland'
import { makeLand } from './land'
import type { Prop, World } from './model'

export function study(): World {
  const seed = 78063
  const land = makeLand(seed)
  const [b] = land.bridge
  const props: Prop[] = []
  function place(kind: Sprite, x: number, y: number, flip?: boolean) {
    props.push({ at: [x, y], kind, flip })
  }
  place('keep', 278, 102)
  place('crag', 170, 105, true)
  place('peak', 210, 96)
  place('mill', 107, 142)
  place('inn', 223, 148)
  place('homestead', 311, 151)
  place('bakery', 355, 134)
  place('tower', 386, 106)
  place('barn', 449, 144)
  place('fountain', 271, 165)
  place('market', 320, 185)
  place('wagon', 347, 179)
  place('cottage', 250, 205)
  place('smithy', 297, 219)
  place('gables', 481, 171, true)
  place('ancient', 71, 153)
  place('oak', 53, 154)
  place('blossom', 194, 159)
  place('ancient', 372, 189)
  place('poplar', 135, 135)
  place('blossom', 461, 192)
  place('ancient', 324, 92)
  place('blossom', 235, 108)
  place('apple', 275, 230)
  place('oak', 287, 236)
  place('fir', 126, 127)
  place('fir', 151, 115)
  place('oak', 165, 109)
  place('fir', 155, 120)
  place('poplar', 196, 130)
  place('spruce', 404, 106)
  place('fir', 416, 112)
  place('fir', 422, 123)
  place('oak', 399, 130)
  place('oak', 327, 103)
  place('apple', 277, 194)
  place('oak', 238, 227)
  place('fir', 170, 214)
  place('fir', 162, 205)
  place('poplar', 175, 200)
  place('fir', 497, 152)
  place('fir', 513, 152)
  place('fir', 508, 161)
  return populate({
    seed,
    land,
    props,
    fields: [
      { at: [89, 171], size: 15, crop: 'wheat' },
      { at: [127, 183], size: 12, crop: 'greens' },
      { at: [446, 161], size: 9, crop: 'wheat' },
      { at: [351, 200], size: 11, crop: 'pumpkins' },
    ],
    paths: [
      {
        points: [
          [67, 154],
          [96, 145],
          [121, 144],
          [b, 151],
          [188, 161],
          [222, 151],
          [261, 164],
          [281, 157],
          [317, 163],
          [347, 138],
          [396, 145],
          [430, 142],
          [465, 155],
          [491, 173],
        ],
        width: 6,
      },
      {
        points: [
          [267, 99],
          [263, 115],
          [258, 123],
          [262, 141],
          [260, 163],
          [286, 174],
          [318, 189],
          [350, 183],
          [377, 169],
        ],
        width: 6,
      },
      {
        points: [
          [124, 145],
          [110, 164],
          [119, 171],
          [148, 189],
          [155, 206],
        ],
        width: 4,
      },
      {
        points: [
          [257, 158],
          [234, 172],
          [224, 181],
          [227, 196],
          [268, 213],
          [306, 224],
          [326, 213],
          [323, 189],
        ],
        width: 5,
      },
    ],
  })
}
