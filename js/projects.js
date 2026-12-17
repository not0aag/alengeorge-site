/* The projects in the net. To add one, copy an entry and change it:
   name   the GitHub repo name (the code link is github.com/not0aag/<name>)
   title  optional display name, if it differs from the repo name
   icon   a sprite name from js/sprites.js (draw a new one there, 56x56)
   line   what it does, in one short line (60 characters at most): read out with the tile by screen readers
   tags   1 to 3 tags: the language first (shown under the tile's name), then at most two more (shown in the note)
   intro  one or two plain sentences on what it does (shown in the note)
   num    the one number worth knowing
   code   false while the repo is private (the project shows as finished, with no code button)
   demo   the little live sketch that plays in the note: raft, eclipse and light live in js/site.js,
          the rest in js/demos2.js (window.MORE_DEMOS). A name with no sketch just shows the note.
   cap    one short, honest caption under the sketch
   demoUrl optional link to a live version

   Order is the order of the tiles on the shelf, left to right, row by row. */
window.PROJECTS = [
  { name: 'VisualTaste', icon: 'taste', demo: 'taste', demoUrl: 'https://not0aag.github.io/VisualTaste/',
    line: 'A local picture feed that learns what you like',
    tags: ['Python', 'PyTorch', 'FastAPI'],
    intro: 'A picture feed that learns what you like to look at, running entirely on your own computer.',
    num: 'Like rate up from 0.47 to 0.71 for simulated users',
    cap: 'A made-up feed. Swipe right to like, left to skip.' },
  { name: 'everything-is-fine', icon: 'raft', demo: 'raft', demoUrl: 'https://not0aag.github.io/try/everything-is-fine',
    line: 'A tiny database cluster I break on purpose',
    tags: ['Rust', 'Raft'],
    intro: 'A small database cluster on a fake clock that I break on purpose: crashed servers, cut cables, lost messages. Any failure can be replayed from one number.',
    num: '10,000 chaos runs in 3.9 s',
    cap: 'Tap a server to cut it off.' },
  { name: 'benchfinder', title: 'BenchFinder', icon: 'bench', demo: 'bench',
    line: 'A map of public benches, with shade, backrest and view',
    tags: ['TypeScript', 'Expo', 'PostGIS'],
    intro: 'A map of public benches: where they are, what shape they are in, and whether they have a backrest, shade or a view.',
    num: 'Map tiles served straight from the database',
    cap: 'A made-up park. Tap a bench.' },
  { name: 'umbra', icon: 'eclipse', demo: 'eclipse', demoUrl: 'https://not0aag.github.io/try/umbra',
    line: 'Solar eclipses worked out from NASA\'s raw data',
    tags: ['Rust'],
    intro: 'Works out solar eclipses from NASA\'s raw planet data, down to where the Moon\'s shadow lands on Earth.',
    num: 'Eclipse times within 2.7 s of the U.S. Naval Observatory',
    cap: 'Drag the Moon.' },
  { name: 'GOSpot', icon: 'parking', demo: 'parking',
    line: 'See how full your GO station lot is before you leave',
    tags: ['Kotlin', 'Android', 'Firebase'],
    intro: 'An Android app for GO train commuters. People check in when they park, so everyone sees how full each lot is before leaving home.',
    num: 'Team of three · checks you in within 300\u00a0m',
    cap: 'One simulated day. Tap to park your car.' },
  { name: 'caustics', icon: 'light', demo: 'light', demoUrl: 'https://not0aag.github.io/try/caustics',
    line: 'An acrylic block that bends sunlight into a picture',
    tags: ['Rust'],
    intro: 'Designs a clear acrylic block that bends sunlight into a picture on the wall. Simulated so far.',
    num: 'Matches its design at SSIM 0.988',
    cap: 'Tap for another picture.' },
  { name: 'echo-lab', icon: 'echo', demo: 'echo',
    line: 'Hear how a street echoes, traced ray by ray',
    tags: ['Go'],
    intro: 'Works out how sound moves down a real street: echoes off walls and pavement, bending round corners, softened by the air. Then it plays what you would hear there.',
    num: 'All 63 echoes in a test room matched an independent check',
    cap: 'Tap the street to clap there.' },
  { name: 'missed-it', icon: 'bus', demo: 'bus', demoUrl: 'https://not0aag.github.io/try/missed-it',
    line: 'How often you really make that bus transfer',
    tags: ['Rust'],
    intro: 'Trip planners assume the bus is on time. This one rides your plan 2,000 times with simulated delays and tells you how often you make the transfer.',
    num: 'A tight transfer made it in only 60% of simulated runs',
    cap: 'Simulated delays. Tap to try the safer plan.' },
  { name: 'where-did-my-disk-go', icon: 'disk', demo: 'disk',
    line: 'Shows what changed in a folder, not just its size',
    tags: ['Rust'],
    intro: 'Snapshots a folder and shows what was kept, moved, freed or new since last time, not just how big things are.',
    num: '99.96% still matched after changing one byte',
    cap: 'A made-up folder. Tap one to look inside.' },
  { name: 'deja-view', icon: 'photos', demo: 'photos', demoUrl: 'https://not0aag.github.io/try/deja-view',
    line: 'Finds copies of a photo, even cropped or mirrored',
    tags: ['Rust'],
    intro: 'Finds copies of a photo even after they were cropped, mirrored, rotated or saved again, and outlines the part they share.',
    num: '85% of copies found · 0\u00a0false matches',
    cap: 'Sample photos. Tap one to find its copies.' }
];
