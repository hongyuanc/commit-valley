import type { Theme } from '../world/themes'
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

const medallion = [
  '       aaa       ',
  '     aaywyaa     ',
  '    kyyyyyyyk    ',
  '  kkyywwwwwyykk  ',
  ' kyykaaaaaaakyyk ',
  ' kyalllllllddayk ',
  'kyalllllllddddayk',
  'kyalllllldddddayk',
  'kyalllllldddddayk',
  'kyalllllddddddayk',
  'kyalllllddddddayk',
  'kyalllldddddddayk',
  'kyalllldddddddayk',
  ' kyalllddddddayk ',
  ' kyykaaaaaaakyyk ',
  '  kkyyyyyyyyykk  ',
  '    kkkkkkkkk    ',
  '      kaayk      ',
  '      kaayk      ',
  '      kkkkk      ',
]
const circuit = [
  '     yy   yy     ',
  '   kkkkkkkkkkk   ',
  '  kywwwwwwwwyyk  ',
  '  kwkkkkkkkkkyk  ',
  ' kyykaaaaaaakyyk ',
  ' kyalllllddddayk ',
  'ykyalllllddddayky',
  'ykyalllldddddayky',
  ' kyalllldddddayk ',
  ' kyalllldddddayk ',
  'ykyalllddddddayky',
  'ykyalllddddddayky',
  ' kyalllddddddayk ',
  ' kyalllddddddayk ',
  'ykyykaaaaaaakyyky',
  ' kkyyyaaaaayyykk ',
  '   kkyyyyyyykk   ',
  '     kkyyykk     ',
  '       kyk       ',
  '        k        ',
]
export function crest(
  { emblem, dyes: [d, l] }: Identity,
  paint: (x: number, y: number, color: string) => void,
  theme: Theme = 'meadow',
) {
  const palette: Record<string, string> = {
    k: '#243746',
    w: '#fff8bf',
    y: '#ffce62',
    a: '#b96023',
    d,
    l,
  }
  if (theme === 'sakura')
    Object.assign(palette, { k: '#512138', a: '#9d3935', y: '#ffcc76', w: '#fff8c1' })
  if (theme === 'neon')
    Object.assign(palette, { k: '#0e0c29', a: '#503184', y: '#52ecff', w: '#e5ffff' })
  const backing = { meadow: shield, sakura: medallion, neon: circuit }[theme]
  backing.forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c !== ' ') paint(x, y, palette[c])
    }),
  )
  emblems[emblem].forEach((bits, y) => {
    for (let i = 0; i < 5; i++)
      if (bits & (16 >> i)) {
        paint(i + 6, y + 8, theme === 'neon' ? '#261653' : '#56263b')
        paint(i + 6, y + 7, theme === 'neon' ? '#e6ffff' : '#fffbd0')
      }
  })
}
