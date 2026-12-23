/* Things on the beach that are set by hand, character by character.
   rows: the characters. tone: the same shape, one key per character, looked up in `ink`: [character, paper behind it].
   A dot in tone (or a missing row) leaves the character out and shows what is behind. */
window.Letters = (() => {
  const K = '#1e0e0d', K2 = '#2b1514', W = '#6a3328', W2 = '#8a4a2e', G = '#ffab3f', Y = '#ffd36b', C = '#fff4e6';
  const T = (rows, tone, ink) => ({ rows, tone, ink, w: Math.max(...rows.map((r) => r.length)), h: rows.length });
  return {
    // the tea cart: canopy, kettle, glasses, the man behind the counter and his lantern
    cart: T([
      '  .================.  ',
      ' /##################\\ ',
      ' "|"""""""""""""""|"  ',
      '  |      ()   .^. |   ',
      '  |  _  /##\\  (*) |  ',
      '  |~(_)|\'##\'| u u u u ',
      ' [====================]',
      '  |HHHHHHHHHHHHHHHHHH|',
      '  |HHHHHHHHHHHHHHHHHH|',
      '  \'"/@\\"""||"""""/@\\\'"',
      '    \\_/          \\_/'
    ], [
      '  gggggggggyyyyyyyyy  ',
      ' KwwwwwwwwwwwwwwwwwwK ',
      ' kkkkkkkkkkkkkkkkkgk  ',
      '  k      MM   lll g   ',
      '  k  s  MMMM  lLl g  ',
      '  ksSSSMMMMMM t t t t ',
      ' ggggggggggggyyyyyyyyyy',
      '  bbbbbbbbbbbbbbbbbbbb',
      '  bbbbbbbbbbbbbbbbbbbb',
      '  kkoOokkkkkkkkkkoOokk',
      '    ooo          ooo'
    ], { g: [G, K], y: [Y, K], w: [W, K], K: [K], k: [K], M: [W, K], s: ['#c9b7a6'], S: ['#f3dccb', '#6d5a54'], l: [G], L: [C, '#d98a2a'], t: ['#ffe9b0', '#a85a2a'], b: [W, K2], o: [K], O: [W2, K] }),

    // two people on the bench beside it, each with a glass
    bench: T([
      '  ()       ()  ',
      ' /##\\_u u_/##\\ ',
      ' |##       ##| ',
      ' (###===,,===###)',
      '[===============]',
      ' ||   |  |   || '
    ], [
      '  KK       KK  ',
      ' kKKkkt tkkKKk ',
      ' kKK       KKk ',
      ' kKKKKKKkkKKKKKKk',
      'yyyyyyyyyyyyyyyyy',
      ' kk   k  k   kk '
    ], { k: [K], K: [W, K], t: ['#ffe9b0', '#a85a2a'], y: [G, K] }),

    // a fishing net far away: beam, net and the little deck it stands on. `at` is the column of its foot
    farnet: Object.assign(T([
      '`-._   __,           ',
      ' /|\\`"-<__           ',
      '/_|_\\_.-`\\ `--.__    ',
      '|:+:+:+|  `.    `-._ ',
      '\\+:+:+:/  ==========',
      " `:+:+'    | | | | | ",
      '           | | | | | '
    ], null, {}), { at: 15 }),
    farnetS: Object.assign(T([
      '`-._ _,      ',
      '/|_\\`"-._    ',
      '|:+:|  `"-. ',
      '\\+:+/ ======',
      " `-'  | | | "
    ], null, {}), { at: 9 }),

    // candy floss on its pole
    floss: T([
      '   (@)   ',
      '(%)   (&)',
      '   (@)   ',
      '(&) | (%)',
      '  (%)(@) ',
      '    |    '
    ], [
      '   lpd   ',
      'lpd   lpd',
      '   lpd   ',
      'lpd k lpd',
      '  lpdlpd ',
      '    k    '
    ], { l: ['#ffffff', '#f3a3c8'], p: ['#ffe3ef', '#ee86b6'], d: ['#fbd0e2', '#d9609a'], k: ['#2b1514'] }),
    flossS: T([' (@)  ', '(%)(&)', ' (@)| ', '(&)(%)', '   |  '], [' lpd  ', 'lpdlpd', ' lpdk ', 'lpdlpd', '   k  '], { l: ['#ffffff', '#f3a3c8'], p: ['#ffe3ef', '#ee86b6'], d: ['#fbd0e2', '#d9609a'], k: ['#2b1514'] }),
    puff: T(['(%)'], ['lpd'], { l: ['#fff0f6', '#ee86b6'], p: ['#ffd3e6', '#e874aa'], d: ['#a83a72', '#d95c98'] }),

    // the basket of fish (Projects)
    basket: T([
      '  ,-><>-<><-. ',
      ' (<>< ><> <>< )',
      ' [============]',
      ' |#=#=#=#=#=#=|',
      ' |=#=#=#=#=#=#|',
      "  '=========='"
    ], [
      '  wcccbcccddw ',
      ' wcccwbbbwdddww',
      ' yyyyyyyyyyyyyy',
      ' pqpqpqpqpqpqpq',
      ' pqpqpqpqpqpqpq',
      '  kkkkkkkkkkkk'
    ], { w: ['#d9a066', '#4a241d'], c: ['#f3dccb', '#4a5a86'], b: ['#ffcf8a', '#a85a4a'], d: ['#b8d6ee', '#4a68b0'], y: ['#ffd36b', '#6a3328'], p: ['#ffab3f', '#8a4a2e'], q: ['#e0a468', '#6a3328'], k: ['#8a4a2e', '#3a1c1f'] }),

    // the bottle with a letter in it (Say hi)
    bottle: T([
      ' .--------._    ',
      '/ ~[======] `---.',
      "\\   ~~  ~~  ,---'#",
      " '--------'\"    "
    ], [
      ' aaaaaaaaaaa    ',
      'ahhnnnnnnnnhhhhha',
      'addddddddddddddsac',
      ' sssssssssss    '
    ], { a: ['#8fcbb4'], h: ['#cfe9e0', '#4f7f78'], n: ['#6d5a54', '#f3dcae'], d: ['#8fcbb4', '#355f62'], s: ['#2f5a5c'], c: ['#ffcf8a', '#8a4a2e'] }),

    crab: [T(['V.oo.V', "'(==)'"], ['rrkkrr', 'rRRRRr'], { r: ['#c43a2a'], k: ['#1e0e0d', null], R: ['#ffb76b', '#a83224'] }), T(['V.oo.V', '`(==)`'], ['rrkkrr', 'rRRRRr'], { r: ['#c43a2a'], k: ['#1e0e0d', null], R: ['#ffb76b', '#a83224'] })],
    burrow: T(['.__.', '(@@)'], ['mmmm', 'mkkm'], { m: ['#5e2d26'], k: ['#4a241d', '#1e0e0d'] }),
    ship: T(['    _ _[]', '\\_=======_/'], null, { '.': ['#6e3048'] }),
    canoe: T(['          /', '     ()  /', "    /##\\/ ", '\\____##/___/', ' `~~~~~~~~`'], ['          k', '     kk  k', '    kKKkk ', 'kkkkkKKkkkkk', ' rrrrrrrrrr'], { k: [K], K: [W, K], r: ['#e9a27e'] }),
    kite: T([' ^ ', '<+>', ' v '], [' y ', 'ryr', ' r '], { y: ['#2b1514', '#f2c46b'], r: ['#ffd36b', '#c44a3a'] })
  };
})();
