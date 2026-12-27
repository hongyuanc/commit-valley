import { emblems, type Identity } from '../world/identity'

// The threads in the pennant also appear on the Chronicle and README card.
const shield = [
  '       kkk       ',
  '    kkkwwwkkk    ',
  ' kkkwwyyyyywwkkk ',
  'kwwyyyyaaaayyywwk',
  'kyyaaaaaaaaaaayak',
  'kyalllllldddddayk',
  'kyalllllldddddayk',
  'kyalllllldddddayk',
  'kyalllllldddddayk',
  'kyalllllldddddayk',
  'kyalllllldddddayk',
  'kyalllllldddddayk',
  ' kyalllllddddayk ',
  ' kyalllllddddayk ',
  '  kyalllldddayk  ',
  '   kyalllddayk   ',
  '    kyadddayk    ',
  '     kyyaayk     ',
  '       kyk       ',
  '        k        ',
]

export function crest(
  { emblem, dyes: [d, l] }: Identity,
  paint: (x: number, y: number, color: string) => void,
) {
  const palette: Record<string, string> = {
    k: '#243746',
    w: '#fff8bf',
    y: '#ffce62',
    a: '#b96023',
    d,
    l,
  }
  shield.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c !== ' ') paint(x, y, palette[c])
    }),
  )
  emblems[emblem].forEach((bits, y) => {
    for (let i = 0; i < 5; i++)
      if (bits & (16 >> i)) {
        paint(i + 6, y + 8, '#56263b')
        paint(i + 6, y + 7, '#fffbd0')
      }
  })
}
