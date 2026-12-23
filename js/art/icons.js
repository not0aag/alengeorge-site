/* The small marks on the pages, set by hand: skills, languages, project icons and buttons.
   Each frame is [characters, colour keys]; see js/sprites.js. */
Sprites.add({
  // skills
  // three parts wired together, and a signal hopping between them
  'sk-arch': {
    cell: [6, 10],
    ink: { G: ['#c9c4dc'], o: ['#ffab3f'], O: ['#fff4e6'], W: ['#fff4e6', '#2f8a84'], T: ['#a8e0c4', '#2f8a84'], t: ['#7a7a96', '#e9e1d4'], u: ['#4a4a66', '#8a8298'], V: ['#fff4e6', '#4a68b0'], b: ['#b8d6ee', '#4a68b0'], Q: ['#fff4e6', '#8c4060'], r: ['#f0b0c0', '#8c4060'], Y: ['#fff4e6', '#f0561c'], y: ['#ffd36b', '#f0561c'], l: ['#d9601c', '#ffe9b0'], m: ['#6a3328', '#d98a2a'] },
    frames: [
      [[
        '     o=====     ',
        '    | ===- |    ',
        '    | --   |    ',
        '    `------\'    ',
        '       ||       ',
        '   ,===##===,   ',
        ' o====    o==== ',
        '| ==- |  | ==- |',
        '| --  |  | --  |',
        '`-----\'  `-----\''
      ], [
        '    yYyyyyyy    ',
        '    llllllll    ',
        '    llllllll    ',
        '    mmmmmmmm    ',
        '       GG       ',
        '   GGGGGGGGGG   ',
        'bVbbbbb  rQrrrrr',
        'ttttttt  ttttttt',
        'ttttttt  ttttttt',
        'uuuuuuu  uuuuuuu'
      ]],
      [[
        '     o=====     ',
        '    | ===- |    ',
        '    | --   |    ',
        '    `------\'    ',
        '       ||       ',
        '   ,===##===,   ',
        ' o====    o==== ',
        '| ==- |  | ==- |',
        '| --  |  | --  |',
        '`-----\'  `-----\''
      ], [
        '    TWTTTTTT    ',
        '    tttttttt    ',
        '    tttttttt    ',
        '    uuuuuuuu    ',
        '       oo       ',
        '   ooooooGGGG   ',
        'yYyyyyy  rQrrrrr',
        'lllllll  ttttttt',
        'lllllll  ttttttt',
        'mmmmmmm  uuuuuuu'
      ]],
      [[
        '     o=====     ',
        '    | ===- |    ',
        '    | --   |    ',
        '    `------\'    ',
        '       ||       ',
        '   ,===##===,   ',
        ' o====    o==== ',
        '| ==- |  | ==- |',
        '| --  |  | --  |',
        '`-----\'  `-----\''
      ], [
        '    TWTTTTTT    ',
        '    tttttttt    ',
        '    tttttttt    ',
        '    uuuuuuuu    ',
        '       oo       ',
        '   GGGGoooooo   ',
        'bVbbbbb  yYyyyyy',
        'ttttttt  lllllll',
        'ttttttt  lllllll',
        'uuuuuuu  mmmmmmm'
      ]],
      [[
        '     o=====     ',
        '    | ===- |    ',
        '    | --   |    ',
        '    `------\'    ',
        '       ||       ',
        '   ,===**===,   ',
        ' o====    o==== ',
        '| ==- |  | ==- |',
        '| --  |  | --  |',
        '`-----\'  `-----\''
      ], [
        '    TWTTTTTT    ',
        '    tttttttt    ',
        '    tttttttt    ',
        '    uuuuuuuu    ',
        '       GG       ',
        '   GGGoOOoGGG   ',
        'bVbbbbb  rQrrrrr',
        'ttttttt  ttttttt',
        'ttttttt  ttttttt',
        'uuuuuuu  uuuuuuu'
      ]]
    ]
  },
  // a magnifier following a bug as it crawls
  'sk-debug': {
    cell: [6, 10],
    ink: { r: ['#e9f3fb', '#4a68b0'], R: ['#7d9ed1'], g: ['#7d9ed1', '#b8d6ee'], w: ['#ffffff', '#b8d6ee'], d: ['#4a68b0', '#7d9ed1'], h: ['#ffcf8a', '#8a4a2e'], H: ['#b8693a'], L: ['#2e2a40', '#b8d6ee'], b: ['#3a1c1f', '#f0561c'], B: ['#8a2a22', '#f0561c'] },
    frames: [
      [[
        '  .-=====-.     ',
        ' /         \\    ',
        '/ /,@,      \\   ',
        '| /:|:\\     |   ',
        '| \\:|:/    .|   ',
        '\\         .:/   ',
        ' \\     .:;:/    ',
        '  `-=====-\\\\    ',
        '           \\\\\\  ',
        '            \\\\\\ '
      ], [
        '  RrrrrrrrR     ',
        ' rrgggggggrr    ',
        'rgwLLLggggggr   ',
        'rgLbBbLgggggr   ',
        'rgLbBbLggggdr   ',
        'rgggggggggddr   ',
        ' rrggggdddrr    ',
        '  Rrrrrrrrhh    ',
        '           hhh  ',
        '            hhH '
      ]],
      [[
        '  .-=====-.     ',
        ' /         \\    ',
        '/ //,@,     \\   ',
        '| /-:|:-    |   ',
        '|  /:|:\\   .|   ',
        '\\         .:/   ',
        ' \\     .:;:/    ',
        '  `-=====-\\\\    ',
        '           \\\\\\  ',
        '            \\\\\\ '
      ], [
        '  RrrrrrrrR     ',
        ' rrgggggggrr    ',
        'rgwwLLLgggggr   ',
        'rgwLbBbLggggr   ',
        'rggLbBbLgggdr   ',
        'rgggggggggddr   ',
        ' rrggggdddrr    ',
        '  Rrrrrrrrhh    ',
        '           hhh  ',
        '            hhH '
      ]],
      [[
        '  .-=====-.     ',
        ' /         \\    ',
        '/ // ,@,    \\   ',
        '| / /:|:\\   |   ',
        '|   \\:|:/  .|   ',
        '\\         .:/   ',
        ' \\     .:;:/    ',
        '  `-=====-\\\\    ',
        '           \\\\\\  ',
        '            \\\\\\ '
      ], [
        '  RrrrrrrrR     ',
        ' rrgggggggrr    ',
        'rgwwgLLLggggr   ',
        'rgwgLbBbLgggr   ',
        'rgggLbBbLggdr   ',
        'rgggggggggddr   ',
        ' rrggggdddrr    ',
        '  Rrrrrrrrhh    ',
        '           hhh  ',
        '            hhH '
      ]],
      [[
        '  .-=====-.     ',
        ' /         \\    ',
        '/ //  ,@,   \\   ',
        '| /  -:|:-  |   ',
        '|    /:|:\\ .|   ',
        '\\         .:/   ',
        ' \\     .:;:/    ',
        '  `-=====-\\\\    ',
        '           \\\\\\  ',
        '            \\\\\\ '
      ], [
        '  RrrrrrrrR     ',
        ' rrgggggggrr    ',
        'rgwwggLLLgggr   ',
        'rgwggLbBbLggr   ',
        'rggggLbBbLgdr   ',
        'rgggggggggddr   ',
        ' rrggggdddrr    ',
        '  Rrrrrrrrhh    ',
        '           hhh  ',
        '            hhH '
      ]]
    ]
  },
  // a server under a little storm: breaking it on purpose
  'sk-sim': {
    cell: [6, 10],
    ink: { c: ['#8a88a8', '#b4b0c8'], d: ['#4a4a66', '#7a7a96'], g: ['#b4b0c8'], G: ['#9a98b4'], w: ['#e8c060', '#fff4e6'], W: ['#b88a34', '#e9e1d4'], v: ['#fff4e6'], V: ['#e9e1d4'], t: ['#fff4e6', '#b4b0c8'], s: ['#b4b0c8', '#7a7a96'], S: ['#7d9ed1', '#2e2a40'], q: ['#8a88a8', '#4a4a66'], o: ['#e0f59a', '#4f8a3a'], x: ['#ffe9b0', '#f0561c'], n: ['#b8d6ee'], y: ['#c44a3a', '#ffd36b'], z: ['#fff4e6'], Z: ['#ff8a2a'] },
    frames: [
      [[
        '     .-~~-.     ',
        '   .(  \' \' )-.  ',
        ' (_.__.___.___) ',
        '    \'  \'  \'     ',
        '    ________    ',
        '   |[====]o |   ',
        '   |[====]o |   ',
        '   |[====]o |   ',
        '   | ::::::     ',
        '   \'--------\'   '
      ], [
        '     gccccg     ',
        '   gccccccccgg  ',
        ' GddddddddddddG ',
        '    n  n  n     ',
        '   tttttttttq   ',
        '   sSSSSSSosq   ',
        '   sSSSSSSosq   ',
        '   sSSSSSSosq   ',
        '   sssssssssq   ',
        '   qqqqqqqqqq   '
      ]],
      [[
        '     .-~~-.     ',
        '   .(  \' \' )-.  ',
        ' (_.__._/#.___) ',
        '       /##/     ',
        '    ____#/__    ',
        '   |[==/\']o |   ',
        '   |[====]o |   ',
        '   |[====]o |   ',
        '   | ::::::     ',
        '   \'--------\'   '
      ], [
        '     vwwwwv     ',
        '   vwwwwwwwwvv  ',
        ' VWWWWWWyyWWWWV ',
        '       yyyy     ',
        '   tttttyyttq   ',
        '   sSSSyySxsq   ',
        '   sSSSSSSxsq   ',
        '   sSSSSSSxsq   ',
        '   sssssssssq   ',
        '   qqqqqqqqqq   '
      ]],
      [[
        '     .-~~-.     ',
        '   .(  \' \' )-.  ',
        ' (_.__.___.___) ',
        '      \\*/ \' +   ',
        '    ________    ',
        '   |[====]o |   ',
        '   |[====]o |   ',
        '   |[====]o |   ',
        '   | ::::::     ',
        '   \'--------\'   '
      ], [
        '     gccccg     ',
        '   gccccccccgg  ',
        ' GddddddddddddG ',
        '      zzz Z Z   ',
        '   tttttttttq   ',
        '   sSSSSSSxsq   ',
        '   sSSSSSSxsq   ',
        '   sSSSSSSxsq   ',
        '   sssssssssq   ',
        '   qqqqqqqqqq   '
      ]],
      [[
        '     .-~~-.     ',
        '   .(  \' \' )-.  ',
        ' (_.__.___.___) ',
        '         (,     ',
        '    ________    ',
        '   |[====]o |   ',
        '   |[====]o |   ',
        '   |[====]o |   ',
        '   | ::::::     ',
        '   \'--------\'   '
      ], [
        '     gccccg     ',
        '   gccccccccgg  ',
        ' GddddddddddddG ',
        '         GG     ',
        '   tttttttttq   ',
        '   sSSSSSSosq   ',
        '   sSSSSSSosq   ',
        '   sSSSSSSosq   ',
        '   sssssssssq   ',
        '   qqqqqqqqqq   '
      ]]
    ]
  },
  // a small net and a thought travelling through it
  'sk-ml': {
    cell: [4.5, 7.5],
    ink: { p: ['#d98aa4'], o: ['#ffab3f'], h: ['#5fb8a0'], H: ['#2f8a84'], g: ['#ffffff', '#5fb8a0'], m: ['#a8e0c4', '#46a192'], G: ['#a8e0c4', '#2f8a84'], z: ['#ffe9b0'], Z: ['#ffab3f'], y: ['#ffffff', '#ffe08a'], n: ['#c4561c', '#ffc457'], Y: ['#c4561c', '#ffab3f'] },
    frames: [
      [[
        '        /"  \\        ',
        '       .(o  ).       ',
        '/"  \\.- \\__,/ -./"  \\',
        '(o  )           (o  )',
        '\\__,/\\         /\\__,/',
        '      \\./"  \\./      ',
        '        (o  )        ',
        '      /\'\\__,/\'\\      ',
        '/"  \\/         \\/"  \\',
        '(o  )           (o  )',
        '\\__,/\'- /"  \\ -\'\\__,/',
        '       \'(o  )\'       ',
        '        \\__,/        '
      ], [
        '        hggmh        ',
        '       pgmmmGp       ',
        'zyynzpp HGGGH pphggmh',
        'ynnnY           gmmmG',
        'ZYYYZp         pHGGGH',
        '      pphggmhpp      ',
        '        gmmmG        ',
        '      ppHGGGHpp      ',
        'zyynzp         phggmh',
        'ynnnY           gmmmG',
        'ZYYYZpp hggmh ppHGGGH',
        '       pgmmmGp       ',
        '        HGGGH        '
      ]],
      [[
        '        /"  \\        ',
        '       .(o  ).       ',
        '/"  \\.- \\__,/ -./"  \\',
        '(o  )           (o  )',
        '\\__,/\\         /\\__,/',
        '      \\./"  \\./      ',
        '        (o  )        ',
        '      /\'\\__,/\'\\      ',
        '/"  \\/         \\/"  \\',
        '(o  )           (o  )',
        '\\__,/\'- /"  \\ -\'\\__,/',
        '       \'(o  )\'       ',
        '        \\__,/        '
      ], [
        '        hggmh        ',
        '       ogmmmGp       ',
        'zyynzoo HGGGH pphggmh',
        'ynnnY           gmmmG',
        'ZYYYZo         pHGGGH',
        '      oohggmhpp      ',
        '        gmmmG        ',
        '      ooHGGGHpp      ',
        'zyynzo         phggmh',
        'ynnnY           gmmmG',
        'ZYYYZoo hggmh ppHGGGH',
        '       ogmmmGp       ',
        '        HGGGH        '
      ]],
      [[
        '        /"  \\        ',
        '       .(o  ).       ',
        '/"  \\.- \\__,/ -./"  \\',
        '(o  )           (o  )',
        '\\__,/\\         /\\__,/',
        '      \\./"  \\./      ',
        '        (o  )        ',
        '      /\'\\__,/\'\\      ',
        '/"  \\/         \\/"  \\',
        '(o  )           (o  )',
        '\\__,/\'- /"  \\ -\'\\__,/',
        '       \'(o  )\'       ',
        '        \\__,/        '
      ], [
        '        zyynz        ',
        '       pynnnYp       ',
        'hggmhpp ZYYYZ pphggmh',
        'gmmmG           gmmmG',
        'HGGGHp         pHGGGH',
        '      ppzyynzpp      ',
        '        ynnnY        ',
        '      ppZYYYZpp      ',
        'hggmhp         phggmh',
        'gmmmG           gmmmG',
        'HGGGHpp zyynz ppHGGGH',
        '       pynnnYp       ',
        '        ZYYYZ        '
      ]],
      [[
        '        /"  \\        ',
        '       .(o  ).       ',
        '/"  \\.- \\__,/ -./"  \\',
        '(o  )           (o  )',
        '\\__,/\\         /\\__,/',
        '      \\./"  \\./      ',
        '        (o  )        ',
        '      /\'\\__,/\'\\      ',
        '/"  \\/         \\/"  \\',
        '(o  )           (o  )',
        '\\__,/\'- /"  \\ -\'\\__,/',
        '       \'(o  )\'       ',
        '        \\__,/        '
      ], [
        '        hggmh        ',
        '       pgmmmGo       ',
        'hggmhpp HGGGH oozyynz',
        'gmmmG           ynnnY',
        'HGGGHp         oZYYYZ',
        '      pphggmhoo      ',
        '        gmmmG        ',
        '      ppHGGGHoo      ',
        'hggmhp         ohggmh',
        'gmmmG           gmmmG',
        'HGGGHpp hggmh ooHGGGH',
        '       pgmmmGo       ',
        '        HGGGH        '
      ]]
    ]
  },
  // languages
  // a cog with an R in it
  'lang-rust': {
    cell: [6, 10],
    ink: { t: ['#ff8a5a', '#c44a3a'], u: ['#e06a50', '#9a3026'], T: ['#c44a3a'], U: ['#9a3026'], k: ['#6e3554', '#3a1c1f'], R: ['#c44a3a', '#fff4e6'] },
    frames: [
      [[
        '   #  #  #   ',
        ' /"=======\\  ',
        '#|.RRRR .|:# ',
        ' |.RR RR.|:  ',
        ' |.RRRR .|:  ',
        '#|.RR RR.|:# ',
        ' \\_=======/  ',
        '   #  #  #   '
      ], [
        '   t  t  t   ',
        ' TtttttttttT ',
        'ttkRRRRkkkttt',
        ' ttkRRkRRkkt ',
        ' uukRRRRkkku ',
        'uukRRkRRkkuuu',
        ' UuuuuuuuuuU ',
        '   u  u  u   '
      ]]
    ]
  },
  // two snakes, head to tail
  'lang-python': {
    cell: [6, 10],
    ink: { b: ['#7d9ed1', '#4a68b0'], w: ['#ffffff', '#4a68b0'], d: ['#1f2c5e', '#4a68b0'], q: ['#5f7fc4'], y: ['#c08a2e', '#ffd36b'], W: ['#6a3328', '#ffd36b'], e: ['#8a5a1e', '#ffd36b'], z: ['#ffd36b'] },
    frames: [
      [[
        '  .------.   ',
        '  | o    |   ',
        ' .\'____  | -.',
        '|       /   |',
        '|   /       |',
        '\'- |  """".\' ',
        '   |    o |  ',
        '   \'------\'  '
      ], [
        '  qbbbbbbq   ',
        '  bbwbbbbb   ',
        ' qbddddbbb yz',
        'bbbbbbbbb yyy',
        'bbb yyyyyyyyy',
        'qb yyyeeeeyz ',
        '   yyyyyWyy  ',
        '   zyyyyyyz  '
      ]]
    ]
  },
  // the blue square, TS in its corner
  'lang-ts': {
    cell: [6, 10],
    ink: { a: ['#6aaaf0', '#3178c6'], d: ['#6aaaf0', '#235a97'], c: ['#3178c6'], T: ['#3178c6', '#fff4e6'] },
    frames: [
      [[
        '.-----------.',
        '|           |',
        '|           |',
        '|  TTTT SSSS|',
        '|   TT  SS  |',
        '|   TT    SS|',
        '|   TT  SSSS|',
        '`-----------\''
      ], [
        'caaaaaaaaaaac',
        'aaaaaaaaaaaad',
        'aaaaaaaaaaaad',
        'aaaTTTTaTTTTd',
        'aaaaTTaaTTaad',
        'aaaaTTaaaaTTd',
        'aaaaTTaaTTTTd',
        'cdddddddddddc'
      ]]
    ]
  },
  // the folded K
  'lang-kotlin': {
    cell: [6, 10],
    ink: { v: ['#b8a0ff', '#7f52ff'], m: ['#e0a0f0', '#b04fc8'], c: ['#ffc0c8', '#e8556b'], V: ['#7f52ff'], M: ['#b04fc8'] },
    frames: [
      [[
        '////////////\'',
        '//////////\'  ',
        '////////\'    ',
        '//////\'      ',
        '//////.      ',
        '////////.    ',
        '//////////.  ',
        '////////////.'
      ], [
        'mmmmmmmvvvvvV',
        'mmmmmmmmmvV  ',
        'mmmmmmmmM    ',
        'mmmmmmM      ',
        'mmmmmmM      ',
        'ccmmmmmmM    ',
        'ccccmmmmmmM  ',
        'ccccccmmmmmmM'
      ]]
    ]
  },
  // GO at a run
  'lang-go': {
    cell: [6, 10],
    ink: { g: ['#1f7f9e', '#5ec8e5'], G: ['#5ec8e5'], s: ['#5ec8e5'], d: ['#a8e6f5', '#2e8fb0'], D: ['#2e8fb0'] },
    frames: [
      [[
        '              ',
        '    ,GGGG ,OO.',
        ' -- GG   OO OO',
        '--- GG GGOO OO',
        ' -- GG  GOO OO',
        '    `GGGG `OO\'',
        '              ',
        '              '
      ], [
        '              ',
        '    GgggG GggG',
        ' ss gg   gg gg',
        'sss gg gggg gg',
        ' ss gg  ggg gg',
        '    DdddD DddD',
        '              ',
        '              '
      ]]
    ]
  },
  // a stack of discs
  'lang-sql': {
    cell: [6, 10],
    ink: { a: ['#4a68b0', '#b8d6ee'], A: ['#7d9ed1'], b: ['#d6e6f7', '#7d9ed1'], c: ['#b8d6ee', '#4a68b0'], d: ['#7d9ed1', '#2f3f86'], w: ['#ffffff', '#2f3f86'], e: ['#4a68b0'] },
    frames: [
      [[
        '  .-------.  ',
        ' (  -----  ) ',
        ' |`-------\'| ',
        ' |         | ',
        ' |`-------\'| ',
        ' |  S Q L  | ',
        ' |         | ',
        '  `-------\'  '
      ], [
        '  AbbbbbbbA  ',
        ' bbaaaaaaabb ',
        ' cbbbbbbbbbd ',
        ' cccccccccdd ',
        ' cdddddddddd ',
        ' cddwwwwwddd ',
        ' cccccccccdd ',
        '  edddddddde '
      ]]
    ]
  },
  // project icons, on a cream tile
  // a feed of pictures, and the one you liked
  taste: {
    cell: [6, 10],
    ink: { c: ['#f0a0a8', '#b85a66'], C: ['#b85a66'], p: ['#8c4060', '#ffffff'], s: ['#d9803a', '#ffb067'], o: ['#ffffff', '#ffd36b'], m: ['#d98aa4', '#8c4060'], h: ['#ffffff', '#e0609a'], H: ['#e0609a'] },
    frames: [
      [[
        ':.-------. ',
        ':| \'  () | ',
        ':| /\\ \'_ | ',
        ':|/  \\/ \\| ',
        ':\'-----(\\/)',
        ' `""""  \\/ '
      ], [
        'cppppppppp ',
        'cpssssoosp ',
        'cpsmmssmmp ',
        'cpmmmmmmmp ',
        'cpppppphhhh',
        'CccccccHhhH'
      ]]
    ]
  },
  // three servers and the one that leads
  raft: {
    cell: [6, 10],
    ink: { t: ['#ffffff', '#9a98b4'], a: ['#c9c4dc', '#4a4a66'], l: ['#d6f08a', '#4a4a66'], r: ['#ffab3f', '#4a4a66'], y: ['#8a4a2e', '#ffd36b'], Y: ['#c44a3a', '#ffab3f'], b: ['#c44a3a', '#ffc83f'] },
    frames: [
      [[
        '    WWW    ',
        '    === /7 ',
        '___ ___ 7\' ',
        '=.| =.| ___',
        '=.| =.| =.|',
        '=.| =.| =.|'
      ], [
        '    yyy    ',
        '    YYY bb ',
        'ttt ttt bb ',
        'aal aal ttt',
        'aal aal aar',
        'aal aal aar'
      ]]
    ]
  },
  // a bench on the grass, and the pin that found it
  bench: {
    cell: [6, 10],
    ink: { r: ['#ffffff', '#f0561c'], R: ['#f0561c'], w: ['#ffcf8a', '#b8693a'], l: ['#4a241d'], G: ['#2f5e28', '#6a9a3a'], g: ['#6a9a3a'], L: ['#4a241d', '#6a9a3a'] },
    frames: [
      [[
        '    (o)    ',
        '     V     ',
        '[=========]',
        ' H       H ',
        '[=========]',
        ',;H;,;,;,H.'
      ], [
        '    rrr    ',
        '     R     ',
        'wwwwwwwwwww',
        ' l       l ',
        'wwwwwwwwwww',
        'gGLGGGGGGLg'
      ]]
    ]
  },
  // the Moon over the Sun
  eclipse: {
    cell: [4.5, 7.5],
    ink: { n: ['#7d9ed1', '#2f3f86'], N: ['#2f3f86'], s: ['#ffffff', '#2f3f86'], o: ['#ff9a3f', '#2f3f86'], c: ['#b4581c', '#ffab3f'], C: ['#c4741c', '#ffe08a'], k: ['#4a4a7a', '#1c1736'] },
    frames: [
      [[
        '  .---------.  ',
        ' /  .""""".  \\ ',
        '/  .(     ).  \\',
        '|  (       )  |',
        '|  (       )  |',
        '\\  `(     )\'  /',
        ' \\  \'_____\'  / ',
        '  `---------\'  '
      ], [
        '  NnnnnnnnnnN  ',
        ' nnnoCCCCConnn ',
        'nnnoCkkkkkconnn',
        'nnnCkkkkkkkcnnn',
        'nnnCkkkkkkkcnnn',
        'nnnoCkkkkkconnn',
        ' nnnoccccconnn ',
        '  NnnnnnnnnnN  '
      ]]
    ]
  },
  // sunlight through a clear block, gathered on the floor
  light: {
    cell: [6, 10],
    ink: { s: ['#b85a1c', '#ffd36b'], r: ['#d9801c'], w: ['#5fb8a0', '#dcefec'], g: ['#2f8a84', '#a8e0c4'], G: ['#d6f3e6', '#5fb8a0'], f: ['#a85a7a', '#4b2a52'], h: ['#c4561c', '#ffd36b'] },
    frames: [
      [[
        '(@)        ',
        ' `\\ `\\ `\\  ',
        '  .-------.',
        '  |_______|',
        '    \\ | /  ',
        '=====\\#/==='
      ], [
        'sss        ',
        ' rr rr rr  ',
        '  wwwwwwwww',
        '  ggggggggG',
        '    r r r  ',
        'fffffhhhfff'
      ]]
    ]
  },
  // two buildings and a sound between them
  echo: {
    cell: [6, 10],
    ink: { b: ['#8c4060', '#b85a66'], w: ['#b8693a', '#ffcf8a'], W: ['#a85a7a', '#6e3554'], a: ['#2f8a84'], o: ['#ffffff', '#2f8a84'], f: ['#a85a7a', '#4b2a52'], t: ['#ffd6c8', '#d96a5e'] },
    frames: [
      [[
        '.__        ',
        '|#|     __.',
        '|#| .-. |#|',
        '|#|/.-.\\|#|',
        '|#|((o))|#|',
        '|_|=====|_|'
      ], [
        'ttt        ',
        'bwb     ttt',
        'bWb aaa bWb',
        'bwbaaaaabwb',
        'bwbaaoaabWb',
        'bbbfffffbbb'
      ]]
    ]
  },
  // the bus, and the clock it is racing
  bus: {
    cell: [6, 10],
    ink: { r: ['#ffcf8a', '#f0561c'], w: ['#4a68b0', '#b8d6ee'], s: ['#c44a3a', '#fff4e6'], b: ['#ffab3f', '#c44a3a'], k: ['#ffffff', '#2e2a40'], c: ['#3a1c1f', '#e9dcc8'], C: ['#8a7068'] },
    frames: [
      [[
        '        .-.',
        '.______.(L)',
        '|[][][][] |',
        '|=======| |',
        '|_________|',
        ' (o)   (o) '
      ], [
        '        CCC',
        'rrrrrrrrccc',
        'rwwwwwwwwwr',
        'rssssssswwr',
        'bbbbbbbbbbb',
        ' kkk   kkk '
      ]]
    ]
  },
  // a folder of files, looked into
  disk: {
    cell: [6, 10],
    ink: { p: ['#a08a78', '#ffffff'], t: ['#6a4a14', '#b88a34'], f: ['#b88a34', '#e8c060'], F: ['#ffe08a', '#b88a34'], l: ['#2f3f86', '#b8d6ee'], h: ['#ffcf8a', '#8a4a2e'] },
    frames: [
      [[
        '  .-----.  ',
        '.-|=== =|. ',
        '|""""""""" ',
        '|    /\'"\\  ',
        '|    \\__/  ',
        '`--------\\\\'
      ], [
        '  ppppppp  ',
        'ttpppppppt ',
        'fffffffffff',
        'fffffllllff',
        'fffffllllff',
        'FFFFFFFFFhh'
      ]]
    ]
  },
  // the same photo twice, found and ticked
  photos: {
    cell: [6, 10],
    ink: { p: ['#8c4060', '#ffffff'], s: ['#d9803a', '#ffb067'], o: ['#ffffff', '#ffd36b'], m: ['#d98aa4', '#8c4060'], g: ['#ffffff', '#2f8a84'] },
    frames: [
      [[
        '.----.  .-.',
        '| \' o|-.(v)',
        '|/\\/\\|o \' |',
        '|    |/\\/\\|',
        '`----|    |',
        '     `----\''
      ], [
        'pppppp  ggg',
        'psssoppsggg',
        'pmmmmposssp',
        'pppppppmmmp',
        'ppppppppppp',
        '     pppppp'
      ]]
    ]
  },
  // the marks inside buttons
  // a tiny terminal
  codeicon: {
    cell: [4.5, 7.5],
    ink: { b: ['#b8d6ee', '#4a68b0'], k: ['#2e2a40', '#1c1736'], g: ['#b8e05a', '#1c1736'], w: ['#ffffff', '#1c1736'] },
    frames: [
      [[
        ' oo    ',
        ' \\     ',
        ' / __  ',
        '       '
      ], [
        'bbbbbbb',
        'kgkkkkk',
        'kgkwwkk',
        'kkkkkkk'
      ]]
    ]
  },
  // code in a circle
  'ic-github': {
    cell: [4.5, 7.5],
    ink: { r: ['#c48ad0', '#3a2048'], R: ['#c48ad0'], w: ['#ffffff', '#3a2048'], y: ['#ffd36b', '#3a2048'] },
    frames: [
      [[
        ' .---. ',
        '(/ / \\)',
        '(\\ / /)',
        ' `---\' '
      ], [
        ' RrrrR ',
        'rwryrwr',
        'rwryrwr',
        ' RrrrR '
      ]]
    ]
  },
  // the word in
  'ic-linkedin': {
    cell: [4.5, 7.5],
    ink: { b: ['#a8c4f0', '#4a68b0'], w: ['#4a68b0', '#ffffff'], o: ['#ffffff', '#4a68b0'] },
    frames: [
      [[
        ' o     ',
        ' i nnn ',
        ' i n n ',
        ' i n n '
      ], [
        'bobbbbb',
        'bwbwwwb',
        'bwbwbwb',
        'bwbwbwb'
      ]]
    ]
  }
});
