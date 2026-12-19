/** Course definitions and deterministic course construction for Skyring Courier. */
export const COURSES = [
  {
   id: 'dawn',
   name: 'Dawn Valley',
   subtitle: 'A quiet morning delivery',
   rings: 12,
   hazards: 4,
   time: 210,
   fuel: 100,
   difficulty: 1,
   palette: 'dawn',
   seed: 1701
}
,

  {
   id: 'storm',
   name: 'Storm Coast',
   subtitle: 'The weather has other plans',
   rings: 15,
   hazards: 9,
   time: 235,
   fuel: 92,
   difficulty: 1.28,
   palette: 'storm',
   seed: 8841
}
,

  {
   id: 'night',
   name: 'Night Mail Run',
   subtitle: 'Follow the lights home',
   rings: 18,
   hazards: 12,
   time: 260,
   fuel: 88,
   difficulty: 1.55,
   palette: 'night',
   seed: 3427
}
,

];


export const PALETTES = {
  
  dawn: {
     top: '#09244c',
     middle: '#5187ab',
     horizon: '#ffd18b',
     glow: '#ffb56b',
     fieldA: '#527447',
     fieldB: '#a08948',
     fieldC: '#718653',
     ridge: '#22334b',
     haze: '#eaa976'
  }
  ,
  
  storm: {
     top: '#111b31',
     middle: '#506779',
     horizon: '#dc9b75',
     glow: '#ffb084',
     fieldA: '#3b5d53',
     fieldB: '#7b7855',
     fieldC: '#4c705d',
     ridge: '#263847',
     haze: '#b27e71'
  }
  ,
  
  night: {
     top: '#050b25',
     middle: '#202e5b',
     horizon: '#8b5879',
     glow: '#ffc878',
     fieldA: '#1c3940',
     fieldB: '#30443e',
     fieldC: '#243c39',
     ridge: '#101b36',
     haze: '#795775'
  }
  ,
  
}
;


export function makeRng(seed) {
  
  let state = seed >>> 0 || 1;
  
  return () => {
    
    state += 0x6D2B79F5;
    
    let value = state;
    
    value = Math.imul(value ^ value >>> 15,
     value | 1);
    
    value ^= value + Math.imul(value ^ value >>> 7,
     value | 61);
    
    return ((value ^ value >>> 14) >>> 0) / 4294967296;
    
  }
  ;
  
}
export function buildCourse(course) {
  
  const random = makeRng(course.seed);
  
  const rings = [];
  
  const stars = [];
  
  const hazards = [];
  
  for (let i = 0; i < course.rings; i++) {
    
    const spread = course.difficulty;
    
    rings.push({
      
      x: Math.sin(i * 1.37) * 0.47 + (random() - 0.5) * 0.26,
      
      y: 0.48 + Math.sin(i * 0.82) * 0.14 + (random() - 0.5) * 0.12,
      
      z: 720 + i * 590,
      
      radius: (0.17 - course.difficulty * 0.019 + random() * 0.025) / spread,
      
      phase: random() * Math.PI * 2,
      
      passed: false,
      
    }
    );
    
    if (i % 2 === 1 || random() > 0.68) stars.push({
       x: rings[i].x + (random() - 0.5) * 0.25,
       y: rings[i].y - 0.13,
       z: rings[i].z - 125,
       phase: random() * 7,
       taken: false
    }
    );
    
  }
  for (let i = 0; i < course.hazards; i++) {
    
    const z = 1050 + i * (course.rings * 470 / Math.max(1,
     course.hazards)) + random() * 170;
    
    hazards.push({
       x: (random() - 0.5) * 1.05,
       y: 0.30 + random() * 0.35,
       z,
       radius: 0.115 + random() * 0.05,
       hit: false,
       flicker: random() * 9
    }
    );
    
  }
  const runwayZ = 720 + course.rings * 590 + 800;
  
  return {
     rings,
     stars,
     hazards,
     runwayZ,
     totalDistance: runwayZ + 300
  }
  ;
  
}
