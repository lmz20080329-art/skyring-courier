import { clamp, lerp, TAU } from './courses.js';

export function createPlane(course) {
  return {
    x: 0,
    y: 740,
    altitude: 740,
    speed: 172,
    heading: 0,
    pitch: 0,
    bank: 0,
    throttle: 0.64,
    verticalSpeed: 0,
    distance: 0,
    fuel: course.fuel,
    roll: 0,
    rollCooldown: 0,
    rollAngle: 0,
    invulnerable: 0,
    bob: 0,
    stall: false,
    shake: 0,
    landed: false,
    crash: false,
    crashReason: '',
    boost: false,
    brake: false,
    exhausted: false,
    warningTimer: 0,
    previousDistance: 0,
    previousX: 0,
    previousAltitude: 740,
    landingProgress: 0,
    propeller: 0,
    turbulence: 0,
  };
}

export function beginRoll(plane) {
  if (plane.rollCooldown > 0 || plane.crash || plane.landed || plane.stall) {
    return false;
  }
  plane.roll = 0.9;
  plane.rollCooldown = 4.5;
  plane.invulnerable = 1.15;
  return true;
}

export function crashPlane(plane, reason) {
  if (plane.crash || plane.landed) {
    return;
  }
  plane.crash = true;
  plane.crashReason = reason;
  plane.shake = 1;
  plane.boost = false;
}

export function hitStorm(plane, strength = 1) {
  if (plane.invulnerable > 0) {
    return false;
  }
  plane.fuel = Math.max(0, plane.fuel - 7 * strength);
  plane.speed = Math.max(65, plane.speed - 24 * strength);
  plane.verticalSpeed -= 9 * strength;
  plane.shake = 0.9;
  plane.turbulence = 2.3;
  plane.invulnerable = 2.1;
  return true;
}

export function updatePlane(plane, controls, world, dt) {
  if (plane.crash || plane.landed) {
    plane.shake = Math.max(0, plane.shake - dt);
    return;
  }
  plane.previousDistance = plane.distance;
  plane.previousX = plane.x;
  plane.previousAltitude = plane.altitude;
  plane.bob += dt;
  plane.propeller += dt * (24 + plane.throttle * 70);
  plane.rollCooldown = Math.max(0, plane.rollCooldown - dt);
  plane.invulnerable = Math.max(0, plane.invulnerable - dt);
  plane.shake = Math.max(0, plane.shake - dt * 1.5);
  plane.turbulence = Math.max(0, plane.turbulence - dt);
  plane.boost = controls.boost && plane.fuel > 0 && !controls.brake;
  plane.brake = controls.brake;
  const desiredThrottle = plane.fuel <= 0
    ? 0
    : plane.boost ? 1 : plane.brake ? 0.14 : 0.66;
  plane.throttle = lerp(plane.throttle, desiredThrottle, 1 - Math.exp(-dt * 3));
  const targetBank = controls.turn * 0.68;
  plane.bank = lerp(plane.bank, targetBank, 1 - Math.exp(-dt * 4));
  const targetPitch = controls.climb * 0.31;
  plane.pitch = lerp(plane.pitch, targetPitch, 1 - Math.exp(-dt * 2.8));
  plane.heading += Math.sin(plane.bank) * dt * 0.37;
  plane.heading *= Math.exp(-dt * (controls.turn ? 0.1 : 0.7));
  plane.heading = clamp(plane.heading, -0.8, 0.8);
  if (plane.turbulence > 0) {
    plane.bank += Math.sin(plane.bob * 19) * dt * 0.65;
    plane.pitch += Math.cos(plane.bob * 13) * dt * 0.18;
  }
  const targetSpeed = 60 + plane.throttle * 187;
  const pitchDrag = Math.sin(plane.pitch) * 17;
  const turnDrag = Math.abs(plane.bank) * 6;
  plane.speed += ((targetSpeed - plane.speed) * 0.42 - pitchDrag - turnDrag) * dt;
  plane.speed = clamp(plane.speed, 45, 255);
  plane.stall = plane.speed < 82;
  let desiredClimb = Math.sin(plane.pitch) * plane.speed * 0.5144;
  if (plane.stall) {
    const severity = clamp((82 - plane.speed) / 25, 0, 1);
    plane.pitch = lerp(plane.pitch, -0.3, dt * 1.7);
    desiredClimb -= 12 + severity * 25;
  }
  if (plane.fuel <= 0) {
    desiredClimb -= 8;
    plane.exhausted = true;
  }
  plane.verticalSpeed = lerp(
    plane.verticalSpeed,
    desiredClimb,
    1 - Math.exp(-dt * 2.2),
  );
  const metersPerSecond = plane.speed * 0.5144;
  plane.distance += Math.cos(plane.heading) * metersPerSecond * dt;
  plane.x += Math.sin(plane.heading) * metersPerSecond * dt;
  plane.altitude += plane.verticalSpeed * dt;
  plane.altitude = Math.min(1800, plane.altitude);
  plane.y = plane.altitude;
  const fuelBurn = plane.boost ? 0.72 : plane.brake ? 0.12 : 0.29;
  plane.fuel = Math.max(0, plane.fuel - fuelBurn * dt);
  if (plane.roll > 0) {
    plane.roll = Math.max(0, plane.roll - dt);
    const fraction = 1 - plane.roll / 0.9;
    plane.rollAngle = fraction * TAU;
    if (plane.roll === 0) {
      plane.rollAngle = 0;
    }
  }
  const runway = world.layout.runway;
  const overRunway = plane.distance >= runway.z
    && plane.distance <= runway.z + runway.length
    && Math.abs(plane.x - runway.x) < runway.width * 0.48;
  const routeComplete = world.nextRing >= world.layout.rings.length;
  if (routeComplete) {
    plane.landingProgress = clamp(
      (plane.distance - world.layout.rings.at(-1).z) / 2300,
      0,
      1,
    );
  }
  if (plane.altitude <= 5) {
    const gentle = plane.verticalSpeed > -8 && plane.speed < 137;
    const aligned = Math.abs(plane.heading) < 0.2 && Math.abs(plane.bank) < 0.25;
    if (routeComplete && overRunway && gentle && aligned) {
      plane.landed = true;
      plane.altitude = 4;
      plane.verticalSpeed = 0;
      plane.speed = 0;
    } else {
      crashPlane(plane, overRunway ? 'Hard landing' : 'Terrain collision');
    }
  }
  if (routeComplete && plane.distance > runway.z + runway.length) {
    crashPlane(plane, 'Runway overshot');
  }
}

export function poseScreenshot(plane, world, mode) {
  const night = mode === 'night';
  plane.distance = 2140;
  plane.previousDistance = plane.distance;
  plane.x = 0;
  plane.altitude = 865.6;
  plane.y = plane.altitude;
  plane.speed = 184;
  plane.heading = 0.035;
  plane.pitch = 0.025;
  plane.bank = mode === 'ring' ? -0.13 : 0.105;
  plane.throttle = 0.74;
  plane.verticalSpeed = 2.1336;
  plane.fuel = 78;
  plane.bob = 1.8;
  world.nextRing = 3;
  world.ringsPassed = 3;
  world.score = 12400;
  world.starsCollected = 3;
  world.timeLeft = night ? 166 : 112;
  world.elapsed = 38;
  for (let index = 0; index < world.layout.rings.length; index += 1) {
    const ring = world.layout.rings[index];
    ring.passed = index < 3;
    if (index >= 3) {
      const ahead = index - 3;
      ring.z = plane.distance + (mode === 'ring' ? 760 : 1010) + ahead * 920;
      ring.x = 40 + Math.sin(ahead * 0.9) * 180;
      ring.y = plane.altitude + 90 + ahead * 25;
      ring.radius = mode === 'ring' ? 174 : 153;
    }
  }
  world.layout.hazards.forEach((hazard, index) => {
    hazard.x = (index % 2 ? 1 : -1) * (590 + index * 100);
    hazard.y = plane.altitude + 75;
    hazard.z = plane.distance + 1800 + index * 650;
  });
  world.layout.stars.forEach((star, index) => {
    star.collected = index < 3;
    star.x = index % 2 ? 110 : -140;
    star.y = plane.altitude - 30;
    star.z = plane.distance + 1600 + index * 240;
  });
}
