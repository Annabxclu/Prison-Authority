'use strict';
/* ================= Catalogue ================= */
const T = 32;
const FLOORS = [null,
  { n: 'Concrete', c: 40, col: '#b5b9bd', alt: '#adb2b7', indoor: true },
  { n: 'Tiles', c: 60, col: '#dfe6ea', alt: '#d3dbe0', indoor: true, grid: true },
  { n: 'Wood', c: 55, col: '#a9805a', alt: '#9f7752', indoor: true, plank: true },
  { n: 'Purple carpet', c: 50, col: '#7a5f86', alt: '#735a7f', indoor: true, carpet: true },
  { n: 'Paving', c: 25, col: '#948f86', alt: '#8b867d', indoor: false, grid: true },
  { n: 'Dirt path', c: 10, col: '#8a6d4a', alt: '#83663f', indoor: false }
].concat([
  // carpets matching the security uniform colours, then extra colours and finishes
  ['Blue carpet (MIN)', '#4374ad', { carpet: true }], ['Orange carpet (MED)', '#c9702c', { carpet: true }], ['Red carpet (MAX)', '#a33a3a', { carpet: true }],
  ['Yellow carpet (PC)', '#c9a82e', { carpet: true }], ['White carpet (DR)', '#d8dcdf', { carpet: true }], ['Green carpet (CI)', '#4f9150', { carpet: true }],
  ['Grey carpet', '#6f757c', { carpet: true }], ['Navy carpet', '#2d3c5e', { carpet: true }], ['Teal carpet', '#2f8c8c', { carpet: true }], ['Pink carpet', '#c07a95', { carpet: true }],
  ['Checker tiles', '#e4e7ea', { checker: '#3a3f45' }], ['Blue tiles', '#a8c4de', { grid: true }], ['Green tiles', '#a9cfae', { grid: true }],
  ['Dark wood', '#6e4c31', { plank: true }], ['Polished concrete', '#8f979f', {}], ['Black carpet (SMX)', '#34373d', { carpet: true }]
].map(([n, col, o]) => Object.assign({ n, c: o.checker ? 70 : 55, col, alt: shade(col, -.06), indoor: true }, o)));
function shade(hex, f) { const n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255, m = v => Math.max(0, Math.min(255, Math.round(v + v * f))); return '#' + [m(r), m(g), m(b)].map(v => v.toString(16).padStart(2, '0')).join(''); }
const WALLS = [null, { n: 'Brick wall', c: 100 }, { n: 'Fence', c: 40 }];
const DOORS = [null,
  { n: 'Door', c: 200, inmates: true, d: 'Anyone can use it' },
  { n: 'Jail door', c: 350, inmates: true, d: 'Barred door — cells stay open until lock-up, then lock once the inmate is inside' },
  { n: 'Staff door', c: 250, inmates: false, d: 'Inmates can\'t pass' },
  { n: 'Gate', c: 150, inmates: true, d: 'For fences' },
  { n: 'Staff gate', c: 250, inmates: false, d: 'Fence gate inmates can\'t pass' }
];
const OBJ = [null,
  { k: 'bed', n: 'Bed', c: 150, walk: true },
  { k: 'toilet', n: 'Toilet', c: 120, walk: true },
  { k: 'shower', n: 'Shower', c: 200, walk: true },
  { k: 'table', n: 'Table', c: 180 },
  { k: 'cooker', n: 'Cooker', c: 300 },
  { k: 'bench', n: 'Bench', c: 90, walk: true, out: true },
  { k: 'fridge', n: 'Fridge', c: 250 },
  { k: 'sink', n: 'Sink', c: 120 },
  { k: 'washer', n: 'Washing machine', c: 400 },
  { k: 'workbench', n: 'Workbench', c: 350 },
  { k: 'desk', n: 'Desk', c: 200 },
  { k: 'chair', n: 'Chair', c: 60, walk: true },
  { k: 'medbed', n: 'Medical bed', c: 500, walk: true },
  { k: 'filing', n: 'Filing cabinet', c: 120 },
  { k: 'tv', n: 'TV', c: 300 },
  { k: 'weights', n: 'Weights', c: 250, out: true },
  { k: 'phone', n: 'Phone booth', c: 200, out: true },
  { k: 'plant', n: 'Plant', c: 40, out: true },
  { k: 'tree', n: 'Tree', c: 80, out: true },
  { k: 'serving', n: 'Serving table', c: 200 },
  { k: 'couch', n: 'Couch', c: 250, walk: true },
  { k: 'gurney', n: 'Execution table', c: 1500, walk: true },
  { k: 'slab', n: 'Morgue fridge', c: 400, walk: true },
  { k: 'detector', n: 'Metal detector', c: 800, walk: true, d: 'Inmates walking through are scanned for metal contraband' },
  { k: 'camera', n: 'CCTV camera', c: 500, walk: true, d: 'Watches 5 tiles around it when a guard is at the CCTV monitors' },
  { k: 'monitor', n: 'CCTV monitors', c: 900, d: 'Goes in a Security room; a guard watches the cameras here' }
];
const OK = {}; OBJ.forEach((o, i) => { if (o) OK[o.k] = i; });
const ROOMS = [null,
  { n: 'Cell', col: '#f0a43a', need: [['bed', 1], ['toilet', 1]], max: 12 },
  { n: 'Holding cell', col: '#e0784a', need: [['bench', 1]] },
  { n: 'Canteen', col: '#5aa9e6', need: [['table', 1], ['serving', 1]] },
  { n: 'Kitchen', col: '#e06c6c', need: [['cooker', 1], ['fridge', 1], ['sink', 1]] },
  { n: 'Showers', col: '#45c4c4', need: [['shower', 1]], open: true },
  { n: 'Yard', col: '#7bd07f', outdoor: true, min: 16 },
  { n: 'Laundry', col: '#9fb8ff', need: [['washer', 1]] },
  { n: 'Workshop', col: '#c9a46a', need: [['workbench', 1]] },
  { n: 'Classroom', col: '#a7d08c', need: [['desk', 1], ['chair', 2]] },
  { n: 'Infirmary', col: '#e8f0f2', need: [['medbed', 1]] },
  { n: 'Visitation', col: '#d08cd0', need: [['table', 1], ['chair', 2]] },
  { n: 'Solitary', col: '#ef5b5b', need: [], max: 4 },
  { n: 'Staff room', col: '#8fa8c0', need: [['chair', 1]] },
  { n: 'Office', col: '#b0b8c4', need: [['desk', 1], ['filing', 1]] },
  { n: 'Common room', col: '#f0d070', need: [['tv', 1], ['chair', 1]] },
  { n: 'Deliveries', col: '#c8c8c8', outdoor: true, min: 4 },
  { n: 'Reception', col: '#ff9f6b', need: [['desk', 1], ['chair', 1], ['bench', 1]] },
  { n: 'Execution room', col: '#8d96a3', need: [['gurney', 1], ['chair', 2]] },
  { n: 'Morgue', col: '#6f8fa8', need: [['slab', 1]] },
  { n: 'Security room', col: '#4a7fb0', need: [['monitor', 1]] }
];
const R = { CELL: 1, CANTEEN: 3, KITCHEN: 4, SHOWERS: 5, YARD: 6, WORKSHOP: 8, CLASSROOM: 9, INFIRMARY: 10, VISITATION: 11, SOLITARY: 12, STAFFROOM: 13, OFFICE: 14, COMMON: 15, DELIVERIES: 16, RECEPTION: 17, EXECUTION: 18, MORGUE: 19, SECURITY: 20 };
const SEARCH_TIME = 6; // seconds at 1x for a guard to search a new arrival
const CONTRABAND = ['a homemade knife', 'a phone', 'drugs hidden in a shoe', 'a lighter', 'cash sewn into a jacket', 'a lock pick'];
const WORK_TIME = { floor: .45, wall: .8, door: 1.2, obj: .8 };
const FUNDING = 75, WAGE = { worker: 40, guard: 60, cook: 50, doctor: 90, teacher: 55, psychologist: 75, psychiatrist: 110 }, HIRE = { worker: 500, guard: 800, cook: 600, doctor: 1200, teacher: 700, psychologist: 1000, psychiatrist: 1500 };
const SKIN = ['#f1c7a1', '#d9a47a', '#b97a52', '#8d5a3b', '#5e3b26'], HAIR = ['#2a1d14', '#5a3a1e', '#a46a2c', '#d8b26a', '#1a1a1a', '#7b7b7b'];
const FN = ['Marcus', 'Tyrone', 'Luis', 'Omar', 'Derek', 'Kevin', 'Andre', 'Carlos', 'Shane', 'Victor', 'Malik', 'Travis', 'Ruben', 'Leon', 'Calvin', 'Sean', 'Rashad', 'Wesley', 'Hector', 'Jamal', 'Ivan', 'Dale', 'Frank', 'Hank', 'Pete', 'Rosa', 'Tina', 'Gwen', 'Nadia', 'Joyce'];
const FN_F = ['Maria', 'Tanya', 'Keisha', 'Jessica', 'Rosa', 'Denise', 'Angela', 'Brittany', 'Carmen', 'Latoya', 'Nicole', 'Ashley', 'Monique', 'Gloria', 'Sandra', 'Crystal', 'Yolanda', 'Heather', 'Destiny', 'Paula', 'Renee', 'Valerie', 'Imani', 'Lucia', 'Tamika', 'Erin', 'Shanice', 'Kim', 'Dana', 'Megan'];
const LN = ['Hayes', 'Stewart', 'Jimenez', 'Lee', 'Price', 'Ward', 'Brooks', 'Reyes', 'Foster', 'Bennett', 'Coleman', 'Ortiz', 'Palmer', 'Hunt', 'Gray', 'Mendoza', 'Russell', 'Butler', 'Webb', 'Kowalski', 'Nash', 'Dunn', 'Pike'];
const pick = l => l[Math.floor(Math.random() * l.length)];
const fmt = n => (n < 0 ? '-$' : '$') + Math.abs(Math.round(n)).toLocaleString();
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
