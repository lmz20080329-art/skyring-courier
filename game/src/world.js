import { createLayout, seededRandom, clamp, lerp } from './courses.js';
import { crashPlane, hitStorm } from './plane.js';

export class World {
  constructor(course, audio) {
    this.course = course;
    this.audio = audio;
    this.layout = createLayout(course);
    this.random = seededRandom(course.seed + 71);
    this.nextRing = 0;
    this.ringsPassed = 0;
    this.perfectRings = 0;
    this.starsCollected = 0;
    this.score = 0;
    this.combo = 0;
    this.elapsed = 0;
    this.timeLeft = course.timeLimit;
    this.penaltyTime = 0;
    this.misses = 0;
    this.stormHits = 0;
    this.particles = [];
    this.messages = [];
    this.banner = 'FOLLOW THE GOLDEN RINGS';
    this.bannerTime = 4;
    this.flash = 0;
    this.flashColor = '#ffda8a';
    this.finished = false;
    this.grade = '';
    this.finishBonus = 0;
    this.best = this.readBest();
    this.newBest = false;
    this.warningAt = -10;
    this.crashAnnounced = false;
  }

  readBest() {
    try {
      const stored = Number(localStorage.getItem(`skyring.best.${this.course.id}`));
      return Number.isFinite(stored) ? Math.max(0, stored) : 0;
    } catch {
      return 0;
    }
  }

  saveBest() {
    this.newBest = this.score > this.best;
    this.best = Math.max(this.best, this.score);
    try {
      localStorage.setItem(`skyring.best.${this.course.id}`, String(this.best));
    } catch {
      // The route remains playable when storage is unavailable.
    }
  }

  addScore(points, label, color = '#ffdf9d') {
    this.score += points;
    this.messages.push({
      text: `${label}  +${points.toLocaleString('en-US')}`,
      life: 2.1,
      maxLife: 2.1,
      y: 390,
      color,
    });
  }

  burst(x, y, count, color) {
    for (let index = 0; index < count; index += 1) {
      const angle = this.random() * Math.PI * 2;
      const speed = 35 + this.random() * 150;
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.5 + this.random() * 0.7,
        size: 1 + this.random() * 3,
        color,
      });
    }
  }

  animate(dt) {
    this.bannerTime = Math.max(0, this.bannerTime - dt);
    this.flash = Math.max(0, this.flash - dt * 1.8);
    for (const particle of this.particles) {
      particle.x += particle.vx * dt;
      particle.y += particle.vy * dt;
      particle.vy += 32 * dt;
      particle.life -= dt;
    }
    this.particles = this.particles.filter((particle) => particle.life > 0);
    for (const message of this.messages) {
      message.life -= dt;
      message.y -= dt * 25;
    }
    this.messages = this.messages.filter((message) => message.life > 0);
  }

  update(plane, dt) {
    this.animate(dt);
    if (this.finished) {
      return;
    }
    if (plane.crash) {
      this.announceCrash(plane);
      return;
    }
    this.elapsed += dt;
    this.timeLeft = Math.max(0, this.course.timeLimit - this.elapsed - this.penaltyTime);
    if (plane.landed) {
      this.finish(plane);
      return;
    }
    if (this.timeLeft <= 0) {
      crashPlane(plane, 'Delivery window expired');
      this.announceCrash(plane);
      return;
    }
    this.checkRing(plane);
    this.checkStars(plane);
    this.checkHazards(plane);
    const unsafe = plane.stall || plane.altitude < 100 || plane.fuel < 15;
    if (unsafe && this.elapsed - this.warningAt > 1.7) {
      this.audio.play('warning');
      this.warningAt = this.elapsed;
    }
  }

  checkRing(plane) {
    const ring = this.layout.rings[this.nextRing];
    if (!ring || plane.distance < ring.z || plane.previousDistance > ring.z) {
      return;
    }
    const fraction = clamp(
      (ring.z - plane.previousDistance) / Math.max(0.001, plane.distance - plane.previousDistance),
      0,
      1,
    );
    const x = lerp(plane.previousX, plane.x, fraction);
    const altitude = lerp(plane.previousAltitude, plane.altitude, fraction);
    const error = Math.hypot(x - ring.x, altitude - ring.y);
    if (error < ring.radius) {
      ring.passed = true;
      this.nextRing += 1;
      this.ringsPassed += 1;
      this.combo += 1;
      const perfect = error < ring.radius * 0.4;
      this.perfectRings += Number(perfect);
      const points = (perfect ? 1800 : 1100) + Math.min(8, this.combo) * 150;
      this.addScore(points, perfect ? 'DEAD CENTER' : 'AIRMAIL EXPRESS');
      this.audio.play('ring', this.combo);
      this.burst(640, 310, 35, '#ffdf96');
      this.flash = 0.13;
      if (this.nextRing === this.layout.rings.length) {
        this.banner = 'DELIVERY APPROACH · DESCEND TO THE RUNWAY';
        this.bannerTime = 8;
      }
    } else {
      this.misses += 1;
      this.combo = 0;
      this.penaltyTime += 5;
      plane.fuel = Math.max(0, plane.fuel - 3);
      plane.distance = ring.z - 460;
      plane.previousDistance = plane.distance;
      plane.heading *= 0.3;
      plane.invulnerable = 1.5;
      this.banner = 'MISSED RING · REJOIN APPROACH · −5 SEC';
      this.bannerTime = 3;
      this.audio.play('warning');
    }
  }

  checkStars(plane) {
    for (const star of this.layout.stars) {
      if (star.collected || Math.abs(star.z - plane.distance) > 70) {
        continue;
      }
      const distance = Math.hypot(star.x - plane.x, star.y - plane.altitude);
      if (distance < star.radius + 24) {
        star.collected = true;
        this.starsCollected += 1;
        plane.fuel = Math.min(100, plane.fuel + 5);
        this.addScore(500, 'POSTAL STAR', '#9ff7e0');
        this.audio.play('star');
        this.burst(640, 410, 18, '#9ff7e0');
      }
    }
  }

  checkHazards(plane) {
    for (const hazard of this.layout.hazards) {
      const distance = Math.hypot(
        hazard.x - plane.x,
        hazard.y - plane.altitude,
        hazard.z - plane.distance,
      );
      if (!hazard.hit && distance < hazard.radius && hitStorm(plane)) {
        hazard.hit = true;
        this.stormHits += 1;
        this.penaltyTime += 4;
        this.combo = 0;
        this.banner = 'TURBULENCE · −7 FUEL / −4 SEC';
        this.bannerTime = 2.7;
        this.flash = 0.22;
        this.flashColor = '#bcb3ff';
        this.audio.play('hazard');
        this.burst(640, 470, 20, '#a7c6e9');
      }
      const passed = plane.distance > hazard.z + 90;
      const lateral = Math.hypot(hazard.x - plane.x, hazard.y - plane.altitude);
      if (passed && !hazard.hit && !hazard.nearMiss) {
        hazard.nearMiss = true;
        if (lateral > hazard.radius && lateral < hazard.radius + 95) {
          this.addScore(350, 'CLOUD SKIM', '#bcd9ff');
        }
      }
    }
  }

  rollBonus() {
    this.addScore(200, 'BARREL POST', '#b9ddff');
    this.audio.play('roll');
  }

  announceCrash(plane) {
    if (this.crashAnnounced) {
      return;
    }
    this.crashAnnounced = true;
    this.banner = plane.crashReason.toUpperCase();
    this.audio.play('crash');
    this.burst(640, 490, 65, '#ffad72');
    this.saveBest();
  }

  finish(plane) {
    this.finished = true;
    this.finishBonus = 5000 + Math.round(this.timeLeft * 40 + plane.fuel * 20);
    this.score += this.finishBonus;
    const quality = this.perfectRings / this.course.rings;
    const penalty = this.misses * 0.1 + this.stormHits * 0.06;
    const rating = quality + (this.timeLeft / this.course.timeLimit) * 0.3 - penalty;
    this.grade = rating > 0.82 ? 'S' : rating > 0.55 ? 'A' : rating > 0.25 ? 'B' : 'C';
    this.banner = 'MAIL DELIVERED';
    this.saveBest();
    this.audio.play('landing');
    this.burst(640, 330, 80, '#ffe0a0');
  }
}
