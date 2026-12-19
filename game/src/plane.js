/** Flight model in a compact arcade scale: altitude is feet, speed is knots, route is metres. */
const clamp = (v,
 a,
 b) => Math.max(a,
 Math.min(b,
 v));

const damp = (a,
 b,
 k,
 dt) => a + (b - a) * (1 - Math.exp(-k * dt));

export function createPlane() {
  
  return {
     x: 0,
     y: 0.54,
     altitude: 2600,
     speed: 132,
     heading: 8,
     pitch: 0,
     bank: 0,
     throttle: .66,
     verticalSpeed: 0,
     distance: 0,
     fuel: 100,
     roll: 0,
     rollCooldown: 0,
     invulnerable: 0,
     bob: 0,
     stall: false,
     shake: 0,
     landed: false,
     crash: false
  }
  ;
  
}
export function updatePlane(p,
 input,
 dt,
 course,
 events) {
  
  if (p.crash || p.landed) return;
  
  const turn = input.steerX;
  
  const pitchInput = -input.steerY;
  
  p.bank = damp(p.bank,
   turn * 34,
   3.6,
   dt);
  
  p.pitch = damp(p.pitch,
   pitchInput * .34,
   2.5,
   dt);
  
  p.throttle = clamp(p.throttle + (input.boosting ? .55 : 0) * dt - (input.braking ? .9 : .11) * dt,
   .25,
   input.boosting ? 1.16 : 1);
  
  p.speed = damp(p.speed,
   74 + p.throttle * 142,
   input.braking ? 2.2 : 0.8,
   dt);
  
  p.stall = p.speed < 93;
  
  const turnRate = (p.speed / 150) * Math.sin(p.bank * Math.PI / 180) * 31;
  
  p.heading = (p.heading + turnRate * dt + 360) % 360;
  
  const forward = Math.max(.5,
   p.speed / 120);
  
  p.verticalSpeed = (p.pitch * 2300 + (p.speed - 125) * .65) * (p.stall ? .56 : 1);
  
  p.altitude += p.verticalSpeed * dt;
  
  p.altitude = clamp(p.altitude,
   190,
   9200);
  
  p.y = clamp(.63 - (p.altitude - 800) / 11200,
   .03,
   .8);
  
  p.distance += forward * 77 * dt;
  
  p.x = clamp(p.x + Math.sin(p.heading * Math.PI / 180) * forward * .12 * dt,
   -1.12,
   1.12);
  
  p.fuel = Math.max(0,
   p.fuel - (.017 + (input.boosting ? .035 : 0)) * dt);
  
  p.bob += dt * (2 + p.speed / 100);
  
  p.rollCooldown = Math.max(0,
   p.rollCooldown - dt);
  
  p.invulnerable = Math.max(0,
   p.invulnerable - dt);
  
  p.roll = damp(p.roll,
   input.rolling && p.rollCooldown <= 0 ? 1 : 0,
   4,
   dt);
  
  if (input.consume('roll') && p.rollCooldown <= 0) {
    
    p.rollCooldown = 4.2;
     p.invulnerable = 1.1;
     p.roll = 1;
     events.roll = true;
    
  }
  p.shake = damp(p.shake,
   0,
   5,
   dt);
  
  if (p.altitude <= 195) events.crash = true;
  
  if (p.altitude >= 9190 && p.verticalSpeed > 0) p.verticalSpeed *= -.16;
  
  if (p.fuel <= 0) events.outOfFuel = true;
  
  return {
     forward
  }
  ;
  
}
export function hitPlane(p,
 penalty = 1) {
  
  if (p.invulnerable > 0) return false;
  
  p.shake = 12;
   p.speed = Math.max(70,
   p.speed - 28);
   p.fuel = Math.max(0,
   p.fuel - 5 * penalty);
   p.altitude = Math.max(210,
   p.altitude - 80);
  
  p.invulnerable = .65;
  
  return true;
  
}
