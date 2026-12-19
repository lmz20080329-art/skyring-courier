/** Route objects are projected in a camera-relative normalized world. */
import {
   buildCourse
}
from './courses.js';

import {
   hitPlane
}
from './plane.js';

export function createWorld(course) {
   return {
     ...buildCourse(course),
     course,
     particles: [],
     floaters: [],
     clouds: [],
     trees: [],
     score: 0,
     ringsHit: 0,
     nearMisses: 0,
     starsCollected: 0,
     elapsed: 0,
     routeFinished: false,
     landing: 0,
     routeObjects: []
  }
  ;
  
}
export function resetWorld(w) {
   Object.assign(w,
   createWorld(w.course));
  
}
export function projectObject(o,
 plane,
 width = 1280,
 height = 720) {
  
  const dz = o.z - plane.distance;
  
  const scale = 720 / Math.max(170,
   dz);
  
  const x = width * (.5 + (o.x - plane.x) * scale * 1.48);
  
  const y = height * (.36 + (o.y - plane.y) * scale * 1.14) + (plane.altitude - 2000) * scale * .005;
  
  return {
     x,
     y,
     scale,
     dz,
     radius: o.radius * scale * 520
  }
  ;
  
}
function burst(w,
 x,
 y,
 color,
 count = 18) {
  
  for (let i = 0; i < count; i++) {
     const a = Math.random() * Math.PI * 2,
     speed = 35 + Math.random() * 190;
     w.particles.push({
       x,
       y,
       vx: Math.cos(a) * speed,
       vy: Math.sin(a) * speed,
       life: .45 + Math.random() * .7,
       max: 1.1,
       color,
       size: 2 + Math.random() * 4
    }
    );
    
  }
  
}
export function updateWorld(w,
 p,
 dt,
 events) {
  
  w.elapsed += dt;
  
  const ring = w.rings.find(r => !r.passed);
  
  if (ring) {
    
    const dz = ring.z - p.distance;
    
    if (dz < 0) {
      
      ring.passed = true;
      
      const miss = Math.hypot((p.x - ring.x) * 1.5,
       (p.y - ring.y) * 1.1);
      
      const clean = miss < ring.radius * .68;
      
      w.ringsHit++;
      
      const points = clean ? 1200 : miss < ring.radius * 1.45 ? 520 : 150;
      
      w.score += points;
       w.floaters.push({
         text: clean ? `PERFECT +${points}` : `RING +${points}`,
         x: 640,
         y: 280,
         life: 1.4,
         color: clean ? '#fff2b1' : '#ffd16f'
      }
      );
      
      burst(w,
       640,
       315,
       '#ffd46d',
       clean ? 34 : 18);
       events.ring = true;
      
      if (!clean) w.nearMisses++;
      
    }
    else if (dz < 115 && dz > 0) {
      
      const miss = Math.hypot((p.x - ring.x) * 1.5,
       (p.y - ring.y) * 1.1);
      
      if (miss < ring.radius * 1.65 && !ring.near) {
         ring.near = true;
         if (miss > ring.radius * .72) {
           w.nearMisses++;
           w.score += 180;
           w.floaters.push({
             text: 'WINGTIP CLOSE +180',
             x: 640,
             y: 350,
             life: 1,
             color: '#b8f4ff'
          }
          );
          
        }
        
      }
      
    }
    
  }
  for (const star of w.stars) {
    
    if (star.taken) continue;
    
    const dz = star.z - p.distance;
    
    const close = Math.hypot(p.x - star.x,
     p.y - star.y) < .11 + Math.max(0,
     dz) * .0002;
    
    if (dz < 50 && dz > -20 && close) {
       star.taken = true;
       w.starsCollected++;
       w.score += 350;
       p.fuel = Math.min(100,
       p.fuel + 8);
       burst(w,
       640,
       320,
       '#9bf5ff',
       22);
       w.floaters.push({
         text: 'MAIL STAR +350 · FUEL +8',
         x: 640,
         y: 340,
         life: 1.4,
         color: '#a8f5ff'
      }
      );
       events.star = true;
      
    }
    
  }
  for (const h of w.hazards) {
    
    if (h.hit) continue;
    
    const dz = h.z - p.distance;
    
    if (dz < 75 && dz > -35 && Math.hypot(p.x - h.x,
     p.y - h.y) < h.radius + .075) {
      
      h.hit = true;
      
      if (hitPlane(p,
       1)) {
         w.elapsed += 2;
         w.score = Math.max(0,
         w.score - 180);
         events.hazard = true;
         w.floaters.push({
           text: 'STORM SHEAR · FUEL -5',
           x: 640,
           y: 300,
           life: 1.3,
           color: '#ff9c9c'
        }
        );
        
      }
      
    }
    
  }
  for (const item of w.particles) {
     item.x += item.vx * dt;
     item.y += item.vy * dt;
     item.vy += 35 * dt;
     item.life -= dt;
    
  }
  w.particles = w.particles.filter(x => x.life > 0);
  
  for (const item of w.floaters) {
     item.y -= 32 * dt;
     item.life -= dt;
    
  }
  w.floaters = w.floaters.filter(x => x.life > 0);
  
  if (w.ringsHit >= w.rings.length && p.distance >= w.runwayZ - 900) w.routeFinished = true;
  
}
