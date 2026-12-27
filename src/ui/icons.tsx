import { frames, type Sprite } from '../art/atlas'
import { sheetFor } from '../render/artwork'

export function Mini({ kind, size = 40 }: { kind: Sprite; size?: number }) {
  const [x, y, width, height] = frames[kind]
  const image = sheetFor(kind)
  const side = Math.max(width, height)
  return (
    <svg
      className="mini"
      width={size}
      height={size}
      viewBox={'0 0 ' + side + ' ' + side}
      aria-hidden="true"
    >
      <svg
        x={(side - width) / 2}
        y={(side - height) / 2}
        width={width}
        height={height}
        viewBox={[x, y, width, height].join(' ')}
        overflow="hidden"
      >
        <image href={image.src} width={image.naturalWidth} height={image.naturalHeight} />
      </svg>
    </svg>
  )
}

const art = {
  sprout: [
    '          dddddd',
    '         dllllgd',
    '  ddddd dlyggsgd',
    ' dlllllddlggssd ',
    ' dlgylggdggssd  ',
    ' dsggsggdssdd   ',
    '  dssggddgd     ',
    '   ddddgdd      ',
    '       dgd      ',
    '       dgd      ',
    '     ddwwddd    ',
    '   ddawwwooadd  ',
    '  dooaaoooaaod  ',
    '  dddddddddddd  ',
  ],
  sun: [
    '       aa       ',
    '  aa   aa   aa  ',
    '  aa        aa  ',
    '      aaaa      ',
    '    aayyyyaa    ',
    '    aywwyyya    ',
    '   aywyyyyyya   ',
    'aa ayyyyyyyya aa',
    'aa ayyyyyyoaa aa',
    '   ayyyyooooa   ',
    '    ayoooooa    ',
    '    aaooooaa    ',
    '      aaaa      ',
    '  aa        aa  ',
    '  aa   aa   aa  ',
    '       aa       ',
  ],
  flame: [
    '       r        ',
    '       rr       ',
    '       ror      ',
    '      roor      ',
    '     roooor  r  ',
    '   r rooyor  r  ',
    '   rrooyyoorrh  ',
    '   rooyyyoooor  ',
    '  rooyyyyyooor  ',
    '  rooyywwyyyoor ',
    '  royywwwyyyoor ',
    '  royywwwwyyor  ',
    '   royywwwyyor  ',
    '   hroyyyyoorh  ',
    '    hhroorrhh   ',
    '      hhhhh     ',
  ],
  spark: [
    '           ww   ',
    '           ww   ',
    '    ww   wwwwww ',
    '    ww     ww   ',
    '   wwww    ww   ',
    '   wwww         ',
    '  wwwwww        ',
    'wwwwwwwwww      ',
    'wwwwwwwwww  ww  ',
    '  wwwwww    ww  ',
    '   wwww   wwwwww',
    '   wwww     ww  ',
    '    ww      ww  ',
    '    ww          ',
  ],
  leaf: [
    '          dddd  ',
    '        ddyyld  ',
    '       dylllgd  ',
    ' dddd  dllggd   ',
    ' dyyld dlgssd   ',
    ' dlglldggddd    ',
    '  dgssggd       ',
    '   dddgd        ',
    '     dgd        ',
    '     ddd        ',
  ],
}
const palette: Record<string, string> = {
  w: '#fff9db',
  d: '#204a43',
  l: '#a9d950',
  g: '#62b84f',
  s: '#338352',
  y: '#ffdf52',
  o: '#ff9931',
  a: '#b96622',
  r: '#e65525',
  h: '#ae3528',
}
export function Pixel({ name, size = 24 }: { name: keyof typeof art; size?: number }) {
  const rows = art[name]
  const paths: Record<string, string> = {}
  rows.forEach((row, y) =>
    Array.from(row).forEach((c, x) => {
      if (c !== ' ') paths[c] = (paths[c] ?? '') + 'M' + x + ' ' + y + 'h1v1h-1Z'
    }),
  )
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox={'0 0 16 ' + rows.length}
      shapeRendering="crispEdges"
    >
      {Object.entries(paths).map(([c, d]) => (
        <path key={c} fill={palette[c]} d={d} />
      ))}
    </svg>
  )
}
