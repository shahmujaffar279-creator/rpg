// Hand-crafted procedural pixel art sprite atlas & cached canvas renderer
// All sprites use crisp character grids mapped to rich multi-shade fantasy palettes.

const canvasCache = new Map<string, HTMLCanvasElement>();
const dataUrlCache = new Map<string, string>();

function bakeGrid(
  key: string,
  grid: string[],
  palette: Record<string, string>,
  scale = 1
): HTMLCanvasElement {
  const cacheKey = `${key}@${scale}`;
  const cached = canvasCache.get(cacheKey);
  if (cached) return cached;

  const h = grid.length;
  const w = grid[0].length;
  const c = document.createElement('canvas');
  c.width = w * scale;
  c.height = h * scale;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  for (let y = 0; y < h; y++) {
    const row = grid[y];
    for (let x = 0; x < row.length; x++) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') continue;
      const col = palette[ch];
      if (!col) continue;
      ctx.fillStyle = col;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }

  canvasCache.set(cacheKey, c);
  return c;
}

interface SpriteDef {
  grid: string[];
  palette: Record<string, string>;
}

const HERO_BASE_PAL: Record<string, string> = {
  o: '#14131c', // outline
  h: '#d8a65a', // helm gold highlight
  g: '#9a6e34', // helm mid
  d: '#654520', // helm shadow
  f: '#f0cfa5', // skin
  e: '#251a1c', // eyes
  s: '#cfd8e4', // steel bright
  m: '#8595ab', // steel mid
  n: '#4f5d75', // steel dark
  c: '#3f76c9', // royal blue cloak
  b: '#284f96', // cloak shadow
  k: '#6ba3f0', // cloak highlight
  w: '#f0f5ff', // sword sheen
  r: '#5a3921', // leather / boots
  t: '#c89b3c', // hilt gold
};

// 16x16 Hero Knight facing right/front with blue cloak & greatsword (matches title art!)
const HERO_IDLE: SpriteDef = {
  palette: HERO_BASE_PAL,
  grid: [
    '.....ooooog.....',
    '....ohhhhho.....',
    '...ohhhhhhgo....',
    '...oofffffeo....',
    '...oofffffeo..ow',
    '..ooossssooo..ow',
    '.okcossmsso..osw',
    '.okccsmmmso..osw',
    '.obbcsmnnso.osmo',
    '.obbcsttttoosmo.',
    '..obbossmmoomo..',
    '...oosmmnmoo....',
    '...orrmoomrr....',
    '...orr...orr....',
    '...ooo...ooo....',
    '................',
  ],
};

const HERO_WALK: SpriteDef = {
  palette: HERO_BASE_PAL,
  grid: [
    '................',
    '.....ooooog.....',
    '....ohhhhho.....',
    '...ohhhhhhgo..ow',
    '...oofffffeo..ow',
    '...oofffffeo.osw',
    '..ooossssooo.osw',
    '.okcossmsso.osmo',
    '.okccsmmmsoosmo.',
    '.obbcsttttoomo..',
    '..obbossmmooo...',
    '...oosmmnmoo....',
    '..orrm...mrr....',
    '..orr.....orr...',
    '..ooo.....ooo...',
    '................',
  ],
};

const SPRITES: Record<string, SpriteDef> = {
  hero_idle: HERO_IDLE,
  hero_walk: HERO_WALK,

  moss_slime: {
    palette: {
      o: '#13211a',
      a: '#78d96e',
      b: '#43a84f',
      c: '#266b38',
      h: '#c8ff9e',
      e: '#102414',
      w: '#e8ffe0',
    },
    grid: [
      '................',
      '................',
      '................',
      '......oooo......',
      '....oohaaaoo....',
      '...ohhaaaaabo...',
      '..ohaaaaaabbbc..',
      '..oaaaeaaeabbo..',
      '.oaaawaaaaabbbo.',
      '.oaaabbbbabbcco.',
      '.obbbbbbbbcccco.',
      '..obccccccccc...',
      '...oooooooooo...',
      '................',
      '................',
      '................',
    ],
  },

  cave_bat: {
    palette: {
      o: '#120d1b',
      p: '#6e4c85',
      d: '#462c5c',
      l: '#9b74b8',
      e: '#ff5268',
      w: '#f7edf5',
    },
    grid: [
      '................',
      '................',
      '.oo..........oo.',
      'olpo..oooo..oplo',
      'olppo.opdo.opplo',
      'olpppopddpoppplo',
      'odppppeddepppdo.',
      '.odpppwppwppdo..',
      '..ooddppppddoo..',
      '....oo.oo.oo....',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },

  goblin_raider: {
    palette: {
      o: '#141a11',
      g: '#6ea83d',
      d: '#446e24',
      l: '#95cf5b',
      e: '#f7d147',
      r: '#854c30',
      s: '#b8c4d4',
      m: '#6d7787',
    },
    grid: [
      '................',
      '.....oooooo.....',
      'oo..olgggglo..oo',
      '.ooolggeeeglooo.',
      '..oodggggggdoo..',
      '...oodlggldoo...',
      '...orrrrrrrro.os',
      '..orgdrrrrdgroso',
      '..oggrrrrrrggso.',
      '...oorrrrrroo...',
      '...oorr..rroo...',
      '...oddo..oddo...',
      '...oooo..oooo...',
      '................',
      '................',
      '................',
    ],
  },

  bone_guard: {
    palette: {
      o: '#14131c',
      w: '#ede9da',
      c: '#c2b9a3',
      d: '#8a826f',
      s: '#7b8fa8',
      m: '#4a576b',
      r: '#b53a3a',
    },
    grid: [
      '.....oooooo.....',
      '....owwwwwwo....',
      '....owocowwo...o',
      '....owooowwo..os',
      '.....occcco..osm',
      '...ooowwwwo..oso',
      '..ossowcwwo.osmo',
      '.osmsowwwwo.omo.',
      '.osmsoccccoooo..',
      '..osmoowwo......',
      '...oo.w..w......',
      '......c..c......',
      '.....ow..wo.....',
      '.....oo..oo.....',
      '................',
      '................',
    ],
  },

  shadow_hound: {
    palette: {
      o: '#0c0b12',
      d: '#2c273b',
      m: '#473e5c',
      l: '#6f618c',
      e: '#ff7043',
      w: '#d9d3e8',
    },
    grid: [
      '................',
      '................',
      '..........oo.oo.',
      '.........omlolo.',
      '..oo....ommmmeo.',
      '.omo...ommmmwwo.',
      '.omdooodmmmmmoo.',
      '..oommmmmmmmdo..',
      '..odmmmmmmmdoo..',
      '..omddoommddo...',
      '..omdo..omddo...',
      '..oddo...oddo...',
      '..oooo...oooo...',
      '................',
      '................',
      '................',
    ],
  },

  crypt_spider: {
    palette: {
      o: '#120d17',
      d: '#2f243d',
      m: '#54406b',
      l: '#7d629c',
      p: '#64de75',
      e: '#ff3b5c',
    },
    grid: [
      '................',
      '..o..o....o..o..',
      '.omo..o..o..omo.',
      '.o.moooddooom.o.',
      '..o.omllllmo.o..',
      '.omomlmmmmmlmomo',
      'o.o.mmpmmpmm.o.o',
      '.o..omemeemo..o.',
      '..o.oooddooo.o..',
      '.omo..o..o..omo.',
      '.o.o........o.o.',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },

  ember_imp: {
    palette: {
      o: '#1d0d0d',
      r: '#e04628',
      d: '#9c2219',
      y: '#ffca47',
      h: '#fff0a6',
      w: '#591616',
    },
    grid: [
      '....oo....oo....',
      '...oyoo..ooyo...',
      '..oowrrrorrwoo..',
      '..orrrrrrrrrro..',
      '.orrryyrrryyrro.',
      '.orrrrrrrrrrrro.',
      '..odrrhyyhrrdo..',
      '..ooddrrrrddoo..',
      '.oyoorrrrrrooyo.',
      'ohyodddrrddoohyo',
      '..o..od..do..o..',
      '.....oo..oo.....',
      '................',
      '................',
      '................',
      '................',
    ],
  },

  skeleton_archer: {
    palette: {
      o: '#14131c',
      w: '#efeadd',
      c: '#bfb59c',
      g: '#386e4c',
      b: '#8c572b',
      s: '#dbe4f0',
    },
    grid: [
      '.....oooooo.....',
      '....oggwwwgo....',
      '....owocowwo.ob.',
      '....owooowwo..ob',
      '.....occcco..osb',
      '...ooggggwgoos.b',
      '..osoggggwwos..b',
      '..o.oggggwo...ob',
      '....ogccggo..ob.',
      '....ow..w.......',
      '....oc..c.......',
      '...oww..ww......',
      '...ooo..oo......',
      '................',
      '................',
      '................',
    ],
  },

  stone_golem: {
    palette: {
      o: '#15151a',
      l: '#9c988e',
      m: '#6e6a61',
      d: '#45413b',
      g: '#6ef2d6',
      c: '#398f82',
    },
    grid: [
      '...oooooooooo...',
      '..ollllllllllo..',
      '.olmmmmmmmmmmlo.',
      '.olmmgmmmmgmmlo.',
      'oolmmmmmmmmmmloo',
      'olmmdmccccmdmmlo',
      'olmmmdgmmgdmmmlo',
      'ommmmdmmmmmmmmmo',
      'ommmd.mmmm.dmmmo',
      '.oddo.mmmm.oddo.',
      '.ooo..mddm..ooo.',
      '......m..m......',
      '.....od..do.....',
      '.....oo..oo.....',
      '................',
      '................',
    ],
  },

  ghoul_stalker: {
    palette: {
      o: '#101417',
      s: '#627d7a',
      l: '#8faea8',
      d: '#364a47',
      e: '#ff526e',
      r: '#7d1e2b',
    },
    grid: [
      '................',
      '.....oooooo.....',
      '....ollssllo....',
      '...olseeesllo...',
      '...osslrrlss....',
      '..oossddddsso...',
      '.olssslsslsso...',
      '.ol.ossddss.lo..',
      'oo..odssssdo.oo.',
      '....oss..sso....',
      '....odd..ddo....',
      '...oddo..oddo...',
      '...oooo..oooo...',
      '................',
      '................',
      '................',
    ],
  },

  frost_wisp: {
    palette: {
      o: '#0c1d30',
      w: '#e8fbff',
      c: '#7ce2ff',
      b: '#2e8bc7',
      d: '#194f85',
      e: '#0d2642',
    },
    grid: [
      '.......oo.......',
      '......owwo......',
      '.....owccwo.....',
      '....owcwwcwo....',
      '..o.owcwwcwo.o..',
      '.ocoowewwewocco.',
      '.obcowcwwcwcobo.',
      '..obbcwwwwcbbo..',
      '...obccccccbo...',
      '....odbbbbdo....',
      '.....oddddo.....',
      '....oc..o..co...',
      '....o...o...o...',
      '................',
      '................',
      '................',
    ],
  },

  ice_drake: {
    palette: {
      o: '#0d192b',
      w: '#e1f7ff',
      c: '#6bd8f7',
      b: '#2b77b5',
      d: '#19426e',
      e: '#ffdd66',
    },
    grid: [
      '..oo.......oo...',
      '.owco..oooocwo..',
      '.obcwoocwwcbbo..',
      '..obcwwcwwcbo...',
      '...obcceccbo..o.',
      '..oocwwwwwcooco.',
      '.ocbwwwwwwwcbco.',
      'ocbbwwcccwwbbco.',
      '.obbccbbbccbbo..',
      '..oodd...ddoo...',
      '..ocwo...owco...',
      '..ooo.....ooo...',
      '................',
      '................',
      '................',
      '................',
    ],
  },

  spectral_knight: {
    palette: {
      o: '#0b1424',
      c: '#7ee6ff',
      b: '#3b82b8',
      d: '#1c3e66',
      w: '#e3fcff',
      e: '#fff49e',
    },
    grid: [
      '.....oooooo.....',
      '....owccccwo..ow',
      '....ocbbbbco..ow',
      '....obewwebo.ocw',
      '....odbbbbdo.ocw',
      '..ooowccccwoocbo',
      '.owcbobccbocbbo.',
      '.occbobbbbocbo..',
      '.obcboddddooo...',
      '..oobobbbbo.....',
      '....obd..dbo....',
      '....od...do.....',
      '....o.....o.....',
      '................',
      '................',
      '................',
    ],
  },

  shadow_cultist: {
    palette: {
      o: '#0f0a17',
      p: '#5f3185',
      d: '#371b52',
      l: '#945cc2',
      e: '#ff66e0',
      g: '#f5be4f',
    },
    grid: [
      '......oooo......',
      '.....olpplo.....',
      '....oppppppo..oe',
      '...opdoeeodpo.og',
      '...oppppppppo.og',
      '..ooopgppgpoo.og',
      '..olppplpppplog.',
      '..oppppllppppog.',
      '..odppgppgppdog.',
      '..oddddddddddo..',
      '..oppppppppppo..',
      '...ooddddddoo...',
      '....oooooooo....',
      '................',
      '................',
      '................',
    ],
  },

  treasure_mimic: {
    palette: {
      o: '#1a1109',
      b: '#9c5a25',
      d: '#5e3211',
      g: '#f2bd49',
      r: '#d93848',
      w: '#fff5e0',
    },
    grid: [
      '................',
      '................',
      '..oooooooooooo..',
      '.ogbbbbbbbbbbgo.',
      '.ogddddddddddgo.',
      '.owowowowowowoo.',
      '.oorrrrrrrrrroo.',
      '.oorrrrrrrrrroo.',
      '.owowowowowowoo.',
      '.ogbbbbggbbbbgo.',
      '.ogbbbbggbbbbgo.',
      '.ogddddddddddgo.',
      '..oooooooooooo..',
      '................',
      '................',
      '................',
    ],
  },

  // Towering 24x24 Final Boss: Malakor, the Ashen Sovereign
  malakor_boss: {
    palette: {
      o: '#0b0810',
      d: '#281d2b',
      m: '#4a3347',
      l: '#754e6b',
      f: '#ff6a26',
      y: '#ffd14d',
      w: '#fff5b8',
      r: '#b8252a',
      c: '#d9483b',
      g: '#e6b85c',
    },
    grid: [
      '....oo............oo....',
      '...ofoo..oo..oo..oofo...',
      '..ofwo..oggoogg..oowfo..',
      '.odfwo.ogggyyggg.owfdo..',
      '.odmmo.odddmmddo.ommdo..',
      '.odmmo.odfyyffdo.ommdo..',
      'oodmmooodmmyymmoooommdoo',
      'odlmmmloodmddmmdolmmmloo',
      'odlmmfmooomggmooomfmmloo',
      'odmlffmlogryyrgolmfflmmo',
      '.odmffmoldfwwfdlomffmdo.',
      '.odmcfmolmcyycmolmfcmdo.',
      '..odmmoommfrrfmmoommdo..',
      '..odddoommfrrfmmoooddo..',
      '...o..ommmrrrrrmmmo..o..',
      '......odmmggggmmmdo.....',
      '.....odmmmddddmmmmdo....',
      '.....odmmmo..ommmmdo....',
      '....odmmdo....odmmmdo...',
      '....odmddo....odddmdo...',
      '...odfmmdo....odmmfdo...',
      '...ooffoo......ooffoo...',
      '....oooo........oooo....',
      '........................',
    ],
  },

  // Props & Pickups
  chest_closed: {
    palette: {
      o: '#1a120a',
      b: '#9c5b25',
      d: '#633510',
      l: '#c77c3c',
      g: '#f0be4a',
      k: '#ffea99',
    },
    grid: [
      '................',
      '................',
      '................',
      '..oooooooooooo..',
      '.ogllllllllllgo.',
      '.ogbbbbbbbbbbgo.',
      '.ogbbbbggbbbbgo.',
      '.ogggggkkgggggo.',
      '.ogbbbbggbbbbgo.',
      '.ogddddddddddgo.',
      '.ogddddddddddgo.',
      '..oooooooooooo..',
      '................',
      '................',
      '................',
      '................',
    ],
  },

  chest_locked: {
    palette: {
      o: '#14101a',
      b: '#4c3f59',
      d: '#2f253b',
      l: '#736187',
      g: '#e6b84c',
      c: '#6ee7ff',
    },
    grid: [
      '................',
      '................',
      '................',
      '..oooooooooooo..',
      '.ogllllllllllgo.',
      '.ogbbbbbbbbbbgo.',
      '.ogbbbbccbbbbgo.',
      '.ogggggccgggggo.',
      '.ogbbbbggbbbbgo.',
      '.ogddddddddddgo.',
      '.ogddddddddddgo.',
      '..oooooooooooo..',
      '................',
      '................',
      '................',
      '................',
    ],
  },

  chest_open: {
    palette: {
      o: '#1a120a',
      b: '#7a451c',
      d: '#38210f',
      g: '#d9a43d',
      s: '#21150c',
    },
    grid: [
      '................',
      '..oooooooooooo..',
      '.ogssssssssssgo.',
      '.ogddddddddddgo.',
      '..oooooooooooo..',
      '.ogbbbbbbbbbbgo.',
      '.ogddddddddddgo.',
      '.ogbbbbggbbbbgo.',
      '.ogddddddddddgo.',
      '.ogddddddddddgo.',
      '..oooooooooooo..',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },

  crate: {
    palette: {
      o: '#1a120a',
      l: '#b88248',
      m: '#8f5e2c',
      d: '#5e3b18',
    },
    grid: [
      '................',
      '................',
      '..oooooooooooo..',
      '..ollllllllllo..',
      '..olmmmmmmmmlo..',
      '..olmdmmmmmlmo..',
      '..olmmmdmmlmmo..',
      '..olmmmmdmmmmo..',
      '..olmmmmmdmmmo..',
      '..olmdmmmmmdmo..',
      '..oddddddddddo..',
      '..oooooooooooo..',
      '................',
      '................',
      '................',
      '................',
    ],
  },

  urn: {
    palette: {
      o: '#17141f',
      l: '#c48f6e',
      m: '#946247',
      d: '#633c2a',
    },
    grid: [
      '................',
      '.....oooooo.....',
      '....ollllllo....',
      '.....oddddo.....',
      '....olmmmmlo....',
      '...ollmmmmmlo...',
      '...olmmmmmmmo...',
      '...olmmmmmddo...',
      '...odmmmmdddo...',
      '....odmddddo....',
      '.....oddddo.....',
      '......oooo......',
      '................',
      '................',
      '................',
      '................',
    ],
  },

  tome: {
    palette: {
      o: '#140f1f',
      p: '#7c48c4',
      l: '#b885ff',
      g: '#ffd15c',
      w: '#fff4cf',
    },
    grid: [
      '................',
      '.......gg.......',
      '....oooooooo....',
      '...olppppppgo...',
      '...olppwwppgo...',
      '...olpwwwwpgo...',
      '...olppwwppgo...',
      '...olppppppgo...',
      '...oggggggggo...',
      '...owwwwwwwwo...',
      '....oooooooo....',
      '......g..g......',
      '................',
      '................',
      '................',
      '................',
    ],
  },

  key_pickup: {
    palette: {
      o: '#1f1606',
      g: '#ffd452',
      d: '#b8841c',
      w: '#fff6bd',
    },
    grid: [
      '................',
      '................',
      '.....oooo.......',
      '....owgggo......',
      '...owg..ggo.....',
      '...ogg..ggo.....',
      '....oggggo......',
      '.....ogdo.......',
      '.....ogdo.......',
      '.....oggggo.....',
      '.....ogdo.......',
      '.....oggggo.....',
      '......ooo.......',
      '................',
      '................',
      '................',
    ],
  },

  gold_pile: {
    palette: {
      o: '#1f1606',
      g: '#f5be3b',
      w: '#fff2a6',
      d: '#ab7415',
    },
    grid: [
      '................',
      '................',
      '................',
      '................',
      '.......ooo......',
      '......owggo.....',
      '....ooogggooo...',
      '...owggodowggo..',
      '..oggggodoggggo.',
      '..odggododggddo.',
      '...ooooooooooo..',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },

  potion_hp: {
    palette: {
      o: '#1b1116',
      r: '#eb3d56',
      l: '#ff8da0',
      d: '#961a2c',
      g: '#dfe9f2',
      c: '#a87843',
    },
    grid: [
      '................',
      '......occo......',
      '......oggo......',
      '......o..o......',
      '.....og..go.....',
      '....oglrllgo....',
      '...oglrrrrrgo...',
      '...ogrrrrrrgo...',
      '...ogrrrrddgo...',
      '...odrrrrdddo...',
      '....oddddddo....',
      '.....oooooo.....',
      '................',
      '................',
      '................',
      '................',
    ],
  },

  potion_mp: {
    palette: {
      o: '#101424',
      b: '#3b9eff',
      l: '#9ed9ff',
      d: '#1b53a6',
      g: '#dfe9f2',
      c: '#a87843',
    },
    grid: [
      '................',
      '......occo......',
      '......oggo......',
      '......o..o......',
      '.....og..go.....',
      '....oglbllgo....',
      '...oglbbbbbgo...',
      '...ogbbbbbbgo...',
      '...ogbbbbddgo...',
      '...odbbbbdddo...',
      '....oddddddo....',
      '.....oooooo.....',
      '................',
      '................',
      '................',
      '................',
    ],
  },

  elixir: {
    palette: {
      o: '#18140d',
      y: '#ffd54a',
      l: '#fff5b8',
      d: '#b87d14',
      g: '#dfe9f2',
      c: '#8f5d2a',
    },
    grid: [
      '................',
      '......occo......',
      '......oggo......',
      '.....og..go.....',
      '....ogllllgo....',
      '...oglyyyyygo...',
      '...ogyyyyyygo...',
      '...ogyyyyddgo...',
      '...odyyyydddo...',
      '....oddddddo....',
      '.....oooooo.....',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },

  bomb: {
    palette: {
      o: '#121017',
      m: '#4a4a5e',
      l: '#8383a1',
      f: '#ff6e2b',
      y: '#ffe366',
    },
    grid: [
      '................',
      '.........yf.....',
      '........ffo.....',
      '.......o..o.....',
      '.....oooooo.....',
      '....olmmmmmo....',
      '...olmmmmmmmo...',
      '...ommmmmmmmo...',
      '...ommmmmmmmo...',
      '...oommmmmmoo...',
      '....oooooooo....',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },

  antidote: {
    palette: {
      o: '#0e1a12',
      g: '#4ed978',
      l: '#b3ffd0',
      d: '#1e7d40',
      w: '#dfe9f2',
      c: '#a87843',
    },
    grid: [
      '................',
      '......occo......',
      '......owwo......',
      '.....ow..wo.....',
      '....owlgglwo....',
      '...owggggggwo...',
      '...owggggggwo...',
      '...owggddggwo...',
      '....oddddddo....',
      '.....oooooo.....',
      '................',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },

  // Equipment pixel icons
  icon_sword: {
    palette: { o: '#14131c', s: '#dbe6f2', m: '#899bb3', g: '#f0bd4d', r: '#7d4924' },
    grid: [
      '................',
      '............oo..',
      '...........oso..',
      '..........osmo..',
      '.........osmo...',
      '........osmo....',
      '.......osmo.....',
      '....ooosmo......',
      '...ogggmo.......',
      '....oggo........',
      '...orro.........',
      '..orro..........',
      '..oo............',
      '................',
      '................',
      '................',
    ],
  },

  icon_armor: {
    palette: { o: '#14131c', s: '#ced9e8', m: '#7e90a8', d: '#485569', g: '#e8b64a' },
    grid: [
      '................',
      '...ooo....ooo...',
      '..osssoooossso..',
      '.ossmmggmmmsso..',
      '.osmmmmmmmmmsso.',
      '..oommggggmmoo..',
      '...ommmmmmmmo...',
      '...ommmddmmmo...',
      '...omddddddmo...',
      '...oddd..dddo...',
      '...oooo..oooo...',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },

  icon_helm: {
    palette: { o: '#14131c', s: '#d7e0eb', m: '#8695a8', d: '#4a5666', g: '#f2bd49' },
    grid: [
      '................',
      '......oooo......',
      '.....oggggo.....',
      '....osssssso....',
      '...osssssssso...',
      '...osmmmmmmso...',
      '...osmooommso...',
      '...osmmggmmso...',
      '...odddoodddo...',
      '...oddd..dddo...',
      '....ooo..ooo....',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },

  icon_relic: {
    palette: { o: '#16111c', g: '#f2c14e', d: '#a6731f', c: '#66e0ff', w: '#e6fbff' },
    grid: [
      '................',
      '......oooo......',
      '.....oggggo.....',
      '....ogd..dgo....',
      '.....oggggo.....',
      '......oooo......',
      '.....owccwo.....',
      '....ogcwwcgo....',
      '....ogccccgo....',
      '.....oggggo.....',
      '......oooo......',
      '................',
      '................',
      '................',
      '................',
      '................',
    ],
  },

  shrine: {
    palette: {
      o: '#14141f',
      s: '#9ca3b5',
      d: '#575d70',
      c: '#6be7ff',
      w: '#ebfcff',
      g: '#f0c458',
    },
    grid: [
      '.......ww.......',
      '......wccw......',
      '.....wccccw.....',
      '......occo......',
      '....oowccwoo....',
      '...osssggssso...',
      '...osssssssso...',
      '..odddossodddo..',
      '..odssccccssdo..',
      '..oddddddddddo..',
      '.osssssssssssso.',
      '.oddddddddddddo.',
      '..oooooooooooo..',
      '................',
      '................',
      '................',
    ],
  },

  brazier_a: {
    palette: { o: '#141012', m: '#575361', d: '#36323d', r: '#e04f26', y: '#ffd24d', w: '#fff5b8' },
    grid: [
      '................',
      '.......y........',
      '......ywy.......',
      '.....rywyr......',
      '.....rryyr......',
      '....oooryooo....',
      '...ommmmmmmmo...',
      '....oddddddo....',
      '.....odmmmo.....',
      '......oddo......',
      '.....ommmmo.....',
      '....oooooooo....',
      '................',
      '................',
      '................',
      '................',
    ],
  },

  brazier_b: {
    palette: { o: '#141012', m: '#575361', d: '#36323d', r: '#e04f26', y: '#ffd24d', w: '#fff5b8' },
    grid: [
      '................',
      '......y.........',
      '.....rwyy.......',
      '.....rywwr......',
      '....rryyyrr.....',
      '....oooryooo....',
      '...ommmmmmmmo...',
      '....oddddddo....',
      '.....odmmmo.....',
      '......oddo......',
      '.....ommmmo.....',
      '....oooooooo....',
      '................',
      '................',
      '................',
      '................',
    ],
  },
};

export function getSpriteCanvas(key: string, scale = 2): HTMLCanvasElement {
  const def = SPRITES[key] || SPRITES.moss_slime;
  return bakeGrid(key, def.grid, def.palette, scale);
}

export function getSpriteDataUrl(key: string, scale = 4): string {
  const id = `${key}@${scale}`;
  const cached = dataUrlCache.get(id);
  if (cached) return cached;
  const c = getSpriteCanvas(key, scale);
  const url = c.toDataURL();
  dataUrlCache.set(id, url);
  return url;
}

export interface BiomeTheme {
  name: string;
  bg: string;
  floorA: string;
  floorB: string;
  floorAccent: string;
  wallTop: string;
  wallFace: string;
  wallTrim: string;
  pillar: string;
  decor: string;
  rug: string;
  torchColor: string;
  particleColor: string;
  fog: string;
  battleBgTop: string;
  battleBgBottom: string;
  battleFloor: string;
}

export const BIOME_THEMES: Record<string, BiomeTheme> = {
  crypt: {
    name: 'Sunken Moss Crypts',
    bg: '#0e1118',
    floorA: '#262d36',
    floorB: '#2b333d',
    floorAccent: '#36414d',
    wallTop: '#161b24',
    wallFace: '#3e4856',
    wallTrim: '#57685b',
    pillar: '#4d5866',
    decor: '#3b6644',
    rug: '#593338',
    torchColor: 'rgba(255, 178, 72, 0.24)',
    particleColor: '#90d878',
    fog: 'rgba(10, 12, 18, 0.72)',
    battleBgTop: '#141c24',
    battleBgBottom: '#23302c',
    battleFloor: '#2a3338',
  },
  catacomb: {
    name: 'Amber Torch Catacombs',
    bg: '#130e10',
    floorA: '#332824',
    floorB: '#3b2e29',
    floorAccent: '#4a3931',
    wallTop: '#1c1514',
    wallFace: '#5c4438',
    wallTrim: '#876348',
    pillar: '#6b5040',
    decor: '#70472c',
    rug: '#6e2e29',
    torchColor: 'rgba(255, 152, 56, 0.28)',
    particleColor: '#ffbf5e',
    fog: 'rgba(14, 9, 10, 0.74)',
    battleBgTop: '#211512',
    battleBgBottom: '#38261e',
    battleFloor: '#3d2e26',
  },
  reliquary: {
    name: 'Frostveil Reliquary',
    bg: '#0b121e',
    floorA: '#212f42',
    floorB: '#27384f',
    floorAccent: '#334c6b',
    wallTop: '#101829',
    wallFace: '#3e5778',
    wallTrim: '#7ec9e8',
    pillar: '#4c6d91',
    decor: '#62b6de',
    rug: '#374870',
    torchColor: 'rgba(110, 214, 255, 0.26)',
    particleColor: '#b8f0ff',
    fog: 'rgba(8, 13, 24, 0.74)',
    battleBgTop: '#0f1c30',
    battleBgBottom: '#1c334f',
    battleFloor: '#253c54',
  },
  sanctum: {
    name: 'Obsidian Throne',
    bg: '#120a0d',
    floorA: '#261e26',
    floorB: '#2e232d',
    floorAccent: '#3f2e3b',
    wallTop: '#150d14',
    wallFace: '#4d3545',
    wallTrim: '#a84736',
    pillar: '#593d4d',
    decor: '#d94d26',
    rug: '#6b1e29',
    torchColor: 'rgba(255, 104, 48, 0.3)',
    particleColor: '#ff7d47',
    fog: 'rgba(12, 6, 10, 0.74)',
    battleBgTop: '#1a0c12',
    battleBgBottom: '#3b181b',
    battleFloor: '#2b1e24',
  },
};

export function drawTile(
  ctx: CanvasRenderingContext2D,
  tile: string,
  tx: number,
  ty: number,
  x: number,
  y: number,
  size: number,
  biomeKey: string,
  timeSec: number
): void {
  const th = BIOME_THEMES[biomeKey] || BIOME_THEMES.crypt;
  const hash = ((tx * 73856093) ^ (ty * 19349663)) >>> 0;
  const u = size / 16;

  if (tile === 'void') {
    ctx.fillStyle = th.bg;
    ctx.fillRect(x, y, size, size);
    return;
  }

  if (tile === 'wall') {
    ctx.fillStyle = th.wallTop;
    ctx.fillRect(x, y, size, size);
    // Front wall masonry face
    ctx.fillStyle = th.wallFace;
    ctx.fillRect(x, y + size * 0.42, size, size * 0.58);
    // Brick seams
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.fillRect(x, y + size * 0.7, size, Math.max(1, u));
    ctx.fillRect(x + size * 0.48, y + size * 0.42, Math.max(1, u), size * 0.28);
    ctx.fillRect(x + size * 0.2, y + size * 0.7, Math.max(1, u), size * 0.3);
    // Top rim highlight
    ctx.fillStyle = th.wallTrim;
    ctx.fillRect(x, y + size * 0.36, size, Math.max(2, u * 1.3));
    if ((hash % 5) === 0) {
      ctx.fillStyle = th.decor;
      ctx.fillRect(x + u * 2, y + u * 6, u * 3, u * 2);
      ctx.fillRect(x + u * 11, y + u * 10, u * 2, u * 3);
    }
    return;
  }

  // Base floor
  ctx.fillStyle = tile === 'floor_alt' || ((tx + ty) % 2 === 0 && (hash % 3 === 0)) ? th.floorB : th.floorA;
  ctx.fillRect(x, y, size, size);

  // Subtle flagstone bevel
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  ctx.fillRect(x + u, y + u, size - u * 2, u);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(x, y + size - u, size, u);
  ctx.fillRect(x + size - u, y, u, size);

  if ((hash % 7) === 0) {
    ctx.fillStyle = th.floorAccent;
    ctx.fillRect(x + u * 3, y + u * 4, u * 4, u * 2);
  }
  if ((hash % 11) === 0) {
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(x + u * 9, y + u * 9, u * 3, u);
    ctx.fillRect(x + u * 10, y + u * 10, u, u * 2);
  }

  if (tile === 'hazard_decor') {
    ctx.fillStyle = th.decor;
    ctx.fillRect(x + u * 2, y + u * 3, u * 12, u * 10);
    if (biomeKey === 'sanctum') {
      const pulse = 0.6 + Math.sin(timeSec * 3.5 + tx + ty) * 0.25;
      ctx.fillStyle = `rgba(255, 195, 75, ${pulse})`;
      ctx.fillRect(x + u * 4, y + u * 5, u * 8, u * 3);
      ctx.fillRect(x + u * 5, y + u * 9, u * 5, u * 2);
    } else if (biomeKey === 'reliquary') {
      ctx.fillStyle = 'rgba(220, 248, 255, 0.38)';
      ctx.fillRect(x + u * 3, y + u * 4, u * 6, u * 2);
      ctx.fillRect(x + u * 7, y + u * 9, u * 5, u * 2);
    }
    return;
  }

  if (tile === 'rug') {
    ctx.fillStyle = th.rug;
    ctx.fillRect(x + u, y, size - u * 2, size);
    ctx.fillStyle = 'rgba(235, 192, 102, 0.5)';
    ctx.fillRect(x + u * 2, y, u, size);
    ctx.fillRect(x + size - u * 3, y, u, size);
    return;
  }

  if (tile === 'rune_floor') {
    const pulse = 0.45 + Math.sin(timeSec * 2.8 + tx * 0.5 + ty * 0.5) * 0.25;
    ctx.fillStyle = `rgba(245, 104, 52, ${pulse * 0.5})`;
    ctx.fillRect(x + u * 2, y + u * 2, size - u * 4, size - u * 4);
    ctx.strokeStyle = `rgba(255, 185, 92, ${pulse})`;
    ctx.lineWidth = Math.max(1, u);
    ctx.strokeRect(x + u * 3, y + u * 3, size - u * 6, size - u * 6);
    return;
  }

  if (tile === 'pillar') {
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.fillRect(x + u * 2, y + u * 11, u * 12, u * 4);
    ctx.fillStyle = th.pillar;
    ctx.fillRect(x + u * 3, y + u, u * 10, u * 12);
    ctx.fillStyle = th.wallTrim;
    ctx.fillRect(x + u * 2, y, u * 12, u * 3);
    ctx.fillRect(x + u * 2, y + u * 11, u * 12, u * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(x + u * 4, y + u * 3, u * 2, u * 8);
    return;
  }

  if (tile === 'door' || tile === 'vault_door') {
    ctx.fillStyle = '#332418';
    ctx.fillRect(x + u, y, size - u * 2, size);
    ctx.fillStyle = tile === 'vault_door' ? '#584b6b' : '#7a4d28';
    ctx.fillRect(x + u * 2, y + u, size - u * 4, size - u * 2);
    ctx.fillStyle = tile === 'vault_door' ? '#f2c14e' : '#b88d4f';
    ctx.fillRect(x + u * 10, y + u * 7, u * 2, u * 3);
    if (tile === 'vault_door') {
      ctx.fillStyle = '#70e0ff';
      ctx.fillRect(x + u * 6, y + u * 6, u * 3, u * 4);
    }
    return;
  }

  if (tile === 'stairs_down') {
    ctx.fillStyle = '#090a10';
    ctx.fillRect(x + u, y + u, size - u * 2, size - u * 2);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#505766' : '#3a3f4a';
      ctx.fillRect(x + u * (2 + i), y + u * (2 + i * 3), size - u * (4 + i * 2), u * 2.5);
    }
    // subtle amber arrow glow
    const glow = 0.55 + Math.sin(timeSec * 3.2) * 0.25;
    ctx.fillStyle = `rgba(245, 190, 82, ${glow})`;
    ctx.fillRect(x + u * 6.5, y + u * 11, u * 3, u * 2);
    return;
  }

  if (tile === 'stairs_up') {
    ctx.fillStyle = '#1b202b';
    ctx.fillRect(x + u, y + u, size - u * 2, size - u * 2);
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = i === 0 ? '#8792a6' : i % 2 === 0 ? '#677080' : '#4f5766';
      ctx.fillRect(x + u * 2, y + u * (2 + i * 3), size - u * 4, u * 2.4);
    }
    return;
  }

  if (tile === 'shrine') {
    // Glowing sanctuary circle + shrine sprite
    const glow = 0.2 + Math.sin(timeSec * 2.5) * 0.1;
    ctx.fillStyle = `rgba(92, 224, 255, ${glow})`;
    ctx.beginPath();
    ctx.arc(x + size / 2, y + size / 2, size * 0.48, 0, Math.PI * 2);
    ctx.fill();
    const spr = getSpriteCanvas('shrine', 2);
    ctx.drawImage(spr, x, y - u * 2, size, size);
  }
}
