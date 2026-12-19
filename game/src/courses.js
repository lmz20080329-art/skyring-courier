// Every route is generated locally from its own repeatable seed.
export const WIDTH = 1280;
export const HEIGHT = 720;
export const TAU = Math.PI * 2;

export const COURSES = [
  {
    id: 'dawn',
    name: 'Dawn Valley',
    subtitle: 'A golden-hour delivery through the high country',
    rings: 12,
    hazards: 4,
    timeLimit: 155,
    fuel: 100,
    difficulty: 1,
    seed: 7319,
    palette: {
      skyTop: '#426c92',
      skyMiddle: '#b8c7cc',
      skyBottom: '#ffe4bd',
      sun: '#fff1b5',
      mountain: '#637d91',
      mountainNear: '#415e73',
      snow: '#e4eced',
      haze: '#d6d3c0',
      ground: '#6d8460',
      field: ['#b3ad77', '#8d9c6b', '#687e58', '#c3b889', '#96a17b', '#9f8d59', '#748857', '#d0bd80', '#667c54'],
      river: '#80b7c6',
      cloud: '#fff4df',
      cloudShade: '#a8b6bd',
      accent: '#ffd18a',
      night: false,
    },
  },
  {
    id: 'storm',
    name: 'Storm Coast',
    subtitle: 'Thread the weather. Bring the parcel home.',
    rings: 15,
    hazards: 9,
    timeLimit: 180,
    fuel: 100,
    difficulty: 1.35,
    seed: 49281,
    palette: {
      skyTop: '#27344e',
      skyMiddle: '#777e97',
      skyBottom: '#e8ad9b',
      sun: '#ffd1a3',
      mountain: '#687486',
      mountainNear: '#374e63',
      snow: '#c3cbd7',
      haze: '#ada5ac',
      ground: '#4f6964',
      field: ['#657a70', '#8a8972', '#4f6a60', '#9a927a', '#71847b', '#a49b79', '#58735f', '#818664', '#6b8174'],
      river: '#7dabbc',
      cloud: '#c7c6d1',
      cloudShade: '#777c95',
      accent: '#ffbc93',
      night: false,
    },
  },
  {
    id: 'night',
    name: 'Night Mail Run',
    subtitle: 'Follow the beacons beneath a sky full of stars',
    rings: 18,
    hazards: 12,
    timeLimit: 210,
    fuel: 100,
    difficulty: 1.6,
    seed: 88017,
    palette: {
      skyTop: '#080f29',
      skyMiddle: '#202746',
      skyBottom: '#67627d',
      sun: '#dce8ff',
      mountain: '#333e60',
      mountainNear: '#1c2d48',
      snow: '#8898b3',
      haze: '#5a5d7a',
      ground: '#263d42',
      field: ['#30464b', '#3b4e50', '#283b43', '#485451', '#34454e', '#3e5148', '#293a4a', '#4d554a', '#364b55'],
      river: '#577b9c',
      cloud: '#67718d',
      cloudShade: '#343e59',
      accent: '#b9caff',
      night: true,
    },
  },
];

export function clamp(value, low, high) {
  return Math.max(low, Math.min(high, value));
}

export function lerp(a, b, amount) {
  return a + (b - a) * amount;
}

export function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = Math.imul(state ^ (state >>> 15), state | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function createLayout(course) {
  const random = seededRandom(course.seed);
  const rings = [];
  const stars = [];
  const hazards = [];
  const scenery = [];
  for (let index = 0; index < course.rings; index += 1) {
    const progress = index / Math.max(1, course.rings - 1);
    const x = Math.sin(index * 0.76) * 220 * course.difficulty;
    const y = 740 + Math.sin(index * 0.63) * 125;
    const z = 950 + index * 680;
    rings.push({
      x,
      y,
      z,
      radius: 150 - course.difficulty * 9,
      index,
      passed: false,
      missed: false,
      pulse: random() * TAU,
    });
    stars.push({
      x: x + Math.cos(index * 1.9) * 75,
      y: y + Math.sin(index * 1.3) * 65,
      z: z - 280,
      radius: 42,
      phase: random() * TAU,
      collected: false,
    });
    if (progress > 0.4 && index % 3 === 0) {
      stars.push({
        x: x - 130,
        y: y + 45,
        z: z + 200,
        radius: 42,
        phase: random() * TAU,
        collected: false,
      });
    }
  }
  for (let index = 0; index < course.hazards; index += 1) {
    const ring = rings[2 + (index * 3) % (rings.length - 2)];
    hazards.push({
      x: ring.x + (index % 2 ? 1 : -1) * (260 + random() * 170),
      y: ring.y + random() * 130 - 65,
      z: ring.z - 160 + random() * 330,
      radius: 100 + random() * 65,
      phase: random() * TAU,
      hit: false,
      nearMiss: false,
    });
  }
  for (let index = 0; index < 520; index += 1) {
    scenery.push({
      x: (random() - 0.5) * 9200,
      z: random() * (rings.at(-1).z + 29000),
      size: 34 + random() * 105,
      type: random() < 0.76 ? 'pine' : 'house',
      color: Math.floor(random() * 5),
    });
  }
  const skyStars = Array.from({ length: 140 }, () => ({
    x: random() * WIDTH,
    y: random() * 330,
    size: 0.4 + random() * 1.5,
    phase: random() * TAU,
  }));
  const clouds = Array.from({ length: 13 }, (_, index) => ({
    x: random() * 1500 - 100,
    y: 80 + random() * 150,
    width: 90 + random() * 160,
    height: 22 + random() * 30,
    depth: index / 13,
  }));
  return {
    rings,
    stars,
    hazards,
    scenery,
    skyStars,
    clouds,
    runway: {
      x: rings.at(-1).x,
      z: rings.at(-1).z + 2300,
      length: 2200,
      width: 150,
    },
  };
}
