import { WIDTH, HEIGHT, TAU, clamp, lerp } from './courses.js';

const rounded = (context, x, y, width, height, radius) => {
  const r = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + width, y, x + width, y + height, r);
  context.arcTo(x + width, y + height, x, y + height, r);
  context.arcTo(x, y + height, x, y, r);
  context.arcTo(x, y, x + width, y, r);
  context.closePath();
};

function panel(context, x, y, width, height, alpha = 0.76) {
  context.save();
  context.shadowColor = 'rgba(4, 12, 30, .28)';
  context.shadowBlur = 18;
  rounded(context, x, y, width, height, 13);
  context.fillStyle = `rgba(12, 23, 40, ${alpha})`;
  context.fill();
  context.shadowBlur = 0;
  context.strokeStyle = 'rgba(222, 238, 244, .3)';
  context.lineWidth = 1;
  context.stroke();
  context.restore();
}

function text(context, value, x, y, size, color = '#fff', weight = 600, align = 'left') {
  context.save();
  context.font = `${weight} ${size}px system-ui, sans-serif`;
  context.textAlign = align;
  context.textBaseline = 'middle';
  context.fillStyle = color;
  context.shadowColor = 'rgba(0,0,0,.45)';
  context.shadowBlur = 4;
  context.fillText(value, x, y);
  context.restore();
}

function project(camera, x, y, z) {
  const depth = z - camera.distance;
  if (depth < 130) {
    return null;
  }
  const perspective = 1030 / depth;
  const relativeX = x - camera.x;
  const relativeY = y - camera.altitude;
  const bankShift = camera.bank * 210;
  return {
    x: WIDTH / 2 + relativeX * perspective + camera.heading * depth * 0.12,
    y: 374 - relativeY * perspective + bankShift + camera.pitch * depth * 0.06,
    scale: perspective,
    depth,
  };
}

function drawSky(context, course, layout, time) {
  const palette = course.palette;
  const gradient = context.createLinearGradient(0, 0, 0, 460);
  gradient.addColorStop(0, palette.skyTop);
  gradient.addColorStop(0.56, palette.skyMiddle);
  gradient.addColorStop(1, palette.skyBottom);
  context.fillStyle = gradient;
  context.fillRect(0, 0, WIDTH, 470);
  const halo = context.createRadialGradient(870, 220, 5, 870, 220, 180);
  halo.addColorStop(0, `${palette.sun}99`);
  halo.addColorStop(0.3, `${palette.sun}38`);
  halo.addColorStop(1, `${palette.sun}00`);
  context.fillStyle = halo;
  context.fillRect(650, 0, 440, 440);
  context.beginPath();
  context.arc(870, 220, 39, 0, TAU);
  context.fillStyle = palette.sun;
  context.globalAlpha = palette.night ? 0.65 : 0.85;
  context.fill();
  context.globalAlpha = 1;
  if (palette.night) {
    for (const star of layout.skyStars) {
      const twinkle = 0.45 + Math.sin(time * 1.5 + star.phase) * 0.28;
      context.globalAlpha = twinkle;
      context.fillStyle = '#dce9ff';
      context.fillRect(star.x, star.y, star.size, star.size);
    }
    context.globalAlpha = 1;
  }
  for (const cloud of layout.clouds) {
    const drift = (time * (4 + cloud.depth * 8)) % 1500;
    const x = (cloud.x - drift + 1600) % 1500 - 100;
    const y = cloud.y + Math.sin(time * 0.17 + cloud.depth * 4) * 5;
    const scale = 0.65 + cloud.depth * 0.7;
    drawCloud(context, x, y, cloud.width * scale, cloud.height * scale, palette);
  }
}

function drawCloud(context, x, y, width, height, palette, storm = false) {
  context.save();
  context.translate(x, y);
  const body = context.createLinearGradient(0, -height * 0.75, 0, height * 0.65);
  body.addColorStop(0, storm ? '#c6cada' : palette.cloud);
  body.addColorStop(0.52, storm ? '#858da7' : palette.cloudShade);
  body.addColorStop(1, storm ? '#39445e' : `${palette.cloudShade}bb`);
  context.beginPath();
  context.moveTo(-width * 0.53, height * 0.1);
  context.bezierCurveTo(-width * 0.58, -height * 0.16, -width * 0.43, -height * 0.34, -width * 0.25, -height * 0.3);
  context.bezierCurveTo(-width * 0.19, -height * 0.74, width * 0.16, -height * 0.78, width * 0.23, -height * 0.35);
  context.bezierCurveTo(width * 0.43, -height * 0.5, width * 0.61, -height * 0.19, width * 0.51, height * 0.08);
  context.bezierCurveTo(width * 0.39, height * 0.34, -width * 0.37, height * 0.34, -width * 0.53, height * 0.1);
  context.closePath();
  context.fillStyle = body;
  context.shadowColor = storm ? 'rgba(21,31,57,.45)' : 'rgba(80,95,116,.16)';
  context.shadowBlur = height * 0.55;
  context.fill();
  context.shadowBlur = 0;
  const haze = context.createRadialGradient(-width * 0.06, -height * 0.24, height * 0.05, 0, 0, width * 0.58);
  haze.addColorStop(0, storm ? 'rgba(235,235,255,.27)' : 'rgba(255,255,255,.32)');
  haze.addColorStop(0.52, storm ? 'rgba(208,216,242,.12)' : 'rgba(255,255,255,.13)');
  haze.addColorStop(1, 'rgba(255,255,255,0)');
  context.fillStyle = haze;
  context.fill();
  context.restore();
}

function ridge(context, points, color, line = false) {
  context.beginPath();
  context.moveTo(points[0][0], points[0][1]);
  for (let index = 1; index < points.length; index += 1) {
    context.lineTo(points[index][0], points[index][1]);
  }
  if (line) {
    context.strokeStyle = color;
    context.stroke();
  } else {
    context.lineTo(WIDTH, 470);
    context.lineTo(0, 470);
    context.closePath();
    context.fillStyle = color;
    context.fill();
  }
}

function drawMountains(context, course, time) {
  const palette = course.palette;
  const far = [[0, 387], [90, 337], [170, 370], [285, 294], [390, 355], [520, 310], [650, 369], [770, 286], [910, 352], [1030, 300], [1160, 363], [1280, 304]];
  const near = [[0, 420], [115, 365], [230, 412], [350, 330], [468, 403], [585, 348], [730, 415], [875, 334], [1004, 407], [1128, 349], [1280, 411]];
  const drift = Math.sin(time * 0.025) * 14;
  context.save();
  context.translate(drift, 0);
  ridge(context, far, palette.mountain);
  ridge(context, near, palette.mountainNear);
  context.globalAlpha = 0.74;
  context.fillStyle = palette.snow;
  for (const point of far) {
    if (point[1] < 320) {
      context.beginPath();
      context.moveTo(point[0] - 26, point[1] + 23);
      context.lineTo(point[0], point[1]);
      context.lineTo(point[0] + 28, point[1] + 25);
      context.lineTo(point[0] + 9, point[1] + 18);
      context.lineTo(point[0] - 4, point[1] + 28);
      context.closePath();
      context.fill();
    }
  }
  context.restore();
  const haze = context.createLinearGradient(0, 370, 0, 490);
  haze.addColorStop(0, `${palette.haze}00`);
  haze.addColorStop(0.7, `${palette.haze}aa`);
  haze.addColorStop(1, `${palette.haze}00`);
  context.fillStyle = haze;
  context.fillRect(0, 350, WIDTH, 145);
}

function drawBirds(context, time) {
  context.save();
  context.strokeStyle = 'rgba(34,42,52,.55)';
  context.lineWidth = 2;
  for (let index = 0; index < 7; index += 1) {
    const x = ((index * 211 + time * (13 + index)) % 1480) - 100;
    const y = 264 + Math.sin(time * 0.9 + index) * 21 + index * 10;
    const size = 4 + index * 0.4;
    context.beginPath();
    context.moveTo(x - size, y);
    context.quadraticCurveTo(x - size * 0.3, y - size, x, y);
    context.quadraticCurveTo(x + size * 0.3, y - size, x + size, y);
    context.stroke();
  }
  context.restore();
}

function fieldPoint(x, z, camera) {
  const depth = Math.max(170, z - camera.distance);
  const scale = 950 / depth;
  return {
    x: WIDTH / 2 + (x - camera.x) * scale,
    y: 425 + 44000 / depth + camera.bank * 85,
    scale,
  };
}

function drawGround(context, course, camera, time, layout) {
  const palette = course.palette;
  const horizon = 424 + camera.pitch * 125 + camera.bank * 42;
  const ground = context.createLinearGradient(0, horizon, 0, HEIGHT);
  ground.addColorStop(0, palette.ground);
  ground.addColorStop(1, '#1e332c');
  context.fillStyle = ground;
  context.fillRect(0, horizon, WIDTH, HEIGHT - horizon);
  const zNear = camera.distance + 170;
  const zFar = camera.distance + 9800;
  const patchX = [-12000, -8400, -6100, -4450, -3150, -2100, -1170, -350, 520, 1480, 2600, 4050, 5850, 8200, 11200, 14200];
  const patchZ = [zNear, zNear + 230, zNear + 440, zNear + 710, zNear + 1050, zNear + 1510, zNear + 2140, zNear + 3000, zNear + 4200, zNear + 5700, zNear + 7500, zFar];
  for (let row = 0; row < patchZ.length - 1; row += 1) {
    const z1 = patchZ[row];
    const z2 = patchZ[row + 1];
    for (let column = 0; column < patchX.length - 1; column += 1) {
      const edgeWiggle = Math.sin((column + row * 0.7) * 1.37) * (80 + row * 13);
      const x1 = patchX[column] + edgeWiggle;
      const x2 = patchX[column + 1] + edgeWiggle;
      const p1 = fieldPoint(x1, z1, camera);
      const p2 = fieldPoint(x2, z1, camera);
      const p3 = fieldPoint(x2 + Math.sin(row + column) * 90, z2, camera);
      const p4 = fieldPoint(x1 + Math.cos(row * 0.8 + column) * 90, z2, camera);
      const field = palette.field[(row * 3 + column * 2 + Math.floor(camera.distance / 90)) % palette.field.length];
      context.fillStyle = field;
      context.globalAlpha = clamp(0.82 - row * 0.045, 0.28, 0.82);
      context.beginPath();
      context.moveTo(p1.x, p1.y);
      context.lineTo(p2.x, p2.y);
      context.lineTo(p3.x, p3.y);
      context.lineTo(p4.x, p4.y);
      context.closePath();
      context.fill();
      context.strokeStyle = 'rgba(36,57,39,.43)';
      context.lineWidth = clamp(1.2 + p1.scale * 0.45, 1, 4);
      context.stroke();
    }
  }
  context.globalAlpha = 1;
  drawRiver(context, palette, camera);
  drawHedgerows(context, camera);
  drawRunway(context, course, camera, layout.runway);
  for (const item of layout.scenery) {
    if (item.z < camera.distance + 210 || item.z > camera.distance + 6900) {
      continue;
    }
    const point = fieldPoint(item.x, item.z, camera);
    if (point.x < -100 || point.x > WIDTH + 100 || point.y > HEIGHT + 40) {
      continue;
    }
    const parallax = 0.76 + 0.42 * Math.sin(item.z * 0.003 + item.x * 0.001);
    const size = item.size * point.scale * parallax;
    if (item.type === 'pine') {
      drawPine(context, point.x, point.y, size, course);
    } else {
      drawHouse(context, point.x, point.y, size, course, item.color);
    }
  }
  drawStorms(context, course, camera, layout, time);
}

function drawRiver(context, palette, camera) {
  const edges = [-170, -92, 92, 170];
  const samples = [];
  for (let index = 0; index <= 24; index += 1) {
    const z = camera.distance + 260 + index * 350;
    const center = Math.sin(z * 0.00072) * 500 + Math.sin(z * 0.0019) * 130;
    samples.push({ z, center });
  }
  context.save();
  context.beginPath();
  for (let index = 0; index < samples.length; index += 1) {
    const sample = samples[index];
    const point = fieldPoint(sample.center + edges[0], sample.z, camera);
    if (index === 0) {
      context.moveTo(point.x, point.y);
    } else {
      context.lineTo(point.x, point.y);
    }
  }
  for (let index = samples.length - 1; index >= 0; index -= 1) {
    const sample = samples[index];
    const point = fieldPoint(sample.center + edges[3], sample.z, camera);
    context.lineTo(point.x, point.y);
  }
  context.closePath();
  context.fillStyle = palette.river;
  context.globalAlpha = 0.78;
  context.fill();
  context.globalAlpha = 0.38;
  context.strokeStyle = '#d3e9dc';
  context.lineWidth = 2;
  context.stroke();
  context.restore();
}

function drawHedgerows(context, camera) {
  context.save();
  context.lineCap = 'round';
  for (let side = -1; side <= 1; side += 2) {
    for (let index = 0; index < 12; index += 1) {
      const base = 780 + index * 530;
      const a = fieldPoint(side * base * 0.28, camera.distance + 245, camera);
      const b = fieldPoint(side * (base + 1600 + index * 280), camera.distance + 9700, camera);
      context.strokeStyle = index % 3 === 0 ? 'rgba(42,61,37,.72)' : 'rgba(50,69,42,.46)';
      context.lineWidth = clamp(1 + a.scale * (index % 3 === 0 ? 1.5 : 0.8), 1, 6);
      context.beginPath();
      context.moveTo(a.x, a.y);
      context.quadraticCurveTo((a.x + b.x) / 2 + side * 13, (a.y + b.y) / 2, b.x, b.y);
      context.stroke();
      if (index % 3 === 0) {
        context.strokeStyle = 'rgba(191,178,111,.28)';
        context.lineWidth = Math.max(1, context.lineWidth * 0.32);
        context.beginPath();
        context.moveTo(a.x + side * 2, a.y);
        context.lineTo(b.x + side * 2, b.y);
        context.stroke();
      }
    }
  }
  context.restore();
}

function drawPine(context, x, y, size, course) {
  if (size < 1) {
    return;
  }
  const trunk = Math.max(1, size * 0.12);
  context.fillStyle = '#493b32';
  context.fillRect(x - trunk / 2, y - size * 0.34, trunk, size * 0.48);
  const green = course.palette.night ? '#243b42' : '#28483b';
  for (let tier = 0; tier < 3; tier += 1) {
    const top = y - size * (0.48 - tier * 0.22);
    const half = size * (0.2 + tier * 0.08);
    context.beginPath();
    context.moveTo(x, top - size * 0.36);
    context.lineTo(x - half, top + size * 0.25);
    context.lineTo(x + half, top + size * 0.25);
    context.closePath();
    context.fillStyle = green;
    context.fill();
    context.strokeStyle = 'rgba(188,211,183,.16)';
    context.lineWidth = Math.max(0.5, size * 0.018);
    context.stroke();
  }
}

function drawHouse(context, x, y, size, course, variation) {
  if (size < 2) {
    return;
  }
  const width = size * 0.72;
  const height = size * 0.42;
  context.fillStyle = course.palette.night ? '#6d6971' : '#ad9c81';
  context.fillRect(x - width / 2, y - height, width, height);
  context.beginPath();
  context.moveTo(x - width * 0.65, y - height);
  context.lineTo(x, y - height * 1.65);
  context.lineTo(x + width * 0.65, y - height);
  context.closePath();
  context.fillStyle = ['#6f5148', '#554f57', '#7d6450'][variation % 3];
  context.fill();
  context.fillStyle = course.palette.night ? '#ffdca0' : '#5a4a3a';
  context.fillRect(x - width * 0.22, y - height * 0.7, width * 0.16, height * 0.27);
  context.fillRect(x + width * 0.08, y - height * 0.7, width * 0.16, height * 0.27);
  if (course.palette.night) {
    context.globalAlpha = 0.28;
    context.fillStyle = '#ffd787';
    context.beginPath();
    context.arc(x, y - height * 0.52, size * 0.5, 0, TAU);
    context.fill();
    context.globalAlpha = 1;
  }
}

function drawRunway(context, course, camera, runway) {
  const start = project(camera, runway.x, 0, runway.z);
  const end = project(camera, runway.x, 0, runway.z + runway.length);
  if (!start && !end) {
    return;
  }
  const near = start || end;
  const far = end || { x: WIDTH / 2, y: 430, scale: 0.04 };
  const nearWidth = clamp(near.scale * runway.width * 5, 12, 630);
  const farWidth = clamp(far.scale * runway.width * 5, 2, nearWidth);
  const groundY = (point) => 425 + 390 * point.scale + camera.bank * 180;
  const nearY = groundY(near);
  const farY = groundY(far);
  context.fillStyle = '#343b44';
  context.beginPath();
  context.moveTo(far.x - farWidth / 2, farY);
  context.lineTo(far.x + farWidth / 2, farY);
  context.lineTo(near.x + nearWidth / 2, nearY);
  context.lineTo(near.x - nearWidth / 2, nearY);
  context.closePath();
  context.fill();
  context.strokeStyle = '#d2d5ce';
  context.lineWidth = clamp(near.scale * 12, 1, 5);
  context.beginPath();
  context.moveTo(far.x - farWidth * 0.4, farY);
  context.lineTo(near.x - nearWidth * 0.4, nearY);
  context.moveTo(far.x + farWidth * 0.4, farY);
  context.lineTo(near.x + nearWidth * 0.4, nearY);
  context.stroke();
  context.fillStyle = '#f0ead2';
  for (let index = 1; index < 7; index += 1) {
    const fraction = index / 7;
    const y = lerp(farY, nearY, fraction);
    const x = lerp(far.x, near.x, fraction);
    const width = lerp(farWidth, nearWidth, fraction) * 0.05;
    const height = Math.max(1, lerp(far.scale, near.scale, fraction) * 21);
    context.fillRect(x - width / 2, y - height / 2, width, height);
  }
  const lights = 8;
  for (let index = 0; index < lights; index += 1) {
    const fraction = index / (lights - 1);
    const y = lerp(farY, nearY, fraction);
    const x = lerp(far.x, near.x, fraction);
    const width = lerp(farWidth, nearWidth, fraction) * 0.52;
    const alpha = course.palette.night ? 0.9 : 0.7;
    context.globalAlpha = alpha;
    context.fillStyle = course.palette.night ? '#98c6ff' : '#ffedb0';
    for (const side of [-1, 1]) {
      context.beginPath();
      context.arc(x + side * width / 2, y, clamp(near.scale * 3, 1, 4), 0, TAU);
      context.fill();
    }
  }
  context.globalAlpha = 1;
}

function drawStorms(context, course, camera, layout, time) {
  if (course.id !== 'storm') {
    return;
  }
  for (let index = 0; index < layout.hazards.length; index += 1) {
    const hazard = layout.hazards[index];
    const point = project(camera, hazard.x * 0.12, hazard.y + 360, hazard.z + 850);
    if (!point || point.depth > 5000) {
      continue;
    }
    const size = clamp(point.scale * 630, 45, 320);
    const x = clamp(point.x, size * 0.55, WIDTH - size * 0.55);
    const y = clamp(point.y, 120, 343);
    drawCloud(context, x, y, size, size * 0.48, course.palette, true);
    context.save();
    context.globalAlpha = 0.28;
    context.fillStyle = '#d7d8ff';
    context.beginPath();
    context.moveTo(x + size * 0.18, y + size * 0.1);
    context.lineTo(x + size * 0.08, y + size * 0.44);
    context.lineTo(x + size * 0.2, y + size * 0.35);
    context.lineTo(x + size * 0.15, y + size * 0.64);
    context.lineTo(x + size * 0.34, y + size * 0.24);
    context.lineTo(x + size * 0.24, y + size * 0.32);
    context.closePath();
    if (Math.sin(time * 1.7 + index * 4) > 0.96) {
      context.globalAlpha = 0.92;
    }
    context.fill();
    context.restore();
  }
}

function drawHazardMarkers(context, course, camera, layout, time) {
  for (const hazard of layout.hazards) {
    if (hazard.hit || hazard.z < camera.distance + 130) {
      continue;
    }
    const point = project(camera, hazard.x, hazard.y, hazard.z);
    if (!point || point.depth > 4700) {
      continue;
    }
    const radius = clamp(hazard.radius * point.scale, 2, 78);
    if (radius < 4) {
      continue;
    }
    context.save();
    context.globalAlpha = clamp(1 - point.depth / 6000, 0.12, 0.72);
    const glow = context.createRadialGradient(point.x, point.y, radius * 0.15, point.x, point.y, radius);
    glow.addColorStop(0, 'rgba(111,124,164,.12)');
    glow.addColorStop(0.75, 'rgba(89,105,143,.2)');
    glow.addColorStop(1, 'rgba(163,188,224,.68)');
    context.fillStyle = glow;
    context.beginPath();
    context.ellipse(point.x, point.y, radius * 1.35, radius * 0.72, 0, 0, TAU);
    context.fill();
    context.restore();
  }
}

function drawStar(context, x, y, radius, rotation = -Math.PI / 2) {
  context.save();
  context.translate(x, y);
  context.rotate(rotation);
  context.beginPath();
  for (let index = 0; index < 10; index += 1) {
    const angle = -Math.PI / 2 + index * Math.PI / 5;
    const distance = index % 2 ? radius * 0.43 : radius;
    const px = Math.cos(angle) * distance;
    const py = Math.sin(angle) * distance;
    if (index === 0) {
      context.moveTo(px, py);
    } else {
      context.lineTo(px, py);
    }
  }
  context.closePath();
  context.fillStyle = '#fff4b9';
  context.strokeStyle = '#fffbe2';
  context.lineWidth = Math.max(1, radius * 0.12);
  context.shadowColor = '#ffe47a';
  context.shadowBlur = radius * 2.1;
  context.fill();
  context.stroke();
  context.shadowBlur = radius * 0.65;
  context.strokeStyle = 'rgba(255,255,230,.72)';
  context.lineWidth = Math.max(0.7, radius * 0.045);
  context.stroke();
  context.restore();
}

function drawCollectibles(context, camera, layout, time) {
  for (const star of layout.stars) {
    if (star.collected) {
      continue;
    }
    const point = project(camera, star.x, star.y, star.z);
    if (!point || point.depth > 4200) {
      continue;
    }
    const radius = clamp(star.radius * point.scale, 2, 29);
    drawStar(context, point.x, point.y, radius, time + star.phase);
  }
}

function drawRings(context, camera, world, time) {
  const visible = world.layout.rings.slice(world.nextRing, world.nextRing + 3);
  for (let offset = visible.length - 1; offset >= 0; offset -= 1) {
    const ring = visible[offset];
    const point = project(camera, ring.x, ring.y, ring.z);
    if (!point || point.depth > 6000) {
      continue;
    }
    const radius = clamp(ring.radius * point.scale, 7, 240);
    const fade = clamp(1.12 - point.depth / 4700, 0.12, 1);
    const angle = time * 0.55 + ring.index * 0.24;
    const hero = offset === 0;
    context.save();
    context.globalAlpha = fade;
    context.shadowColor = hero ? '#fff0a4' : '#ffcc73';
    context.shadowBlur = hero ? 27 : 12;
    context.strokeStyle = hero ? '#ffe9a2' : '#f6c77d';
    context.lineWidth = hero ? clamp(radius * 0.085, 3, 13) : clamp(radius * 0.09, 2, 8);
    context.beginPath();
    context.ellipse(point.x, point.y, radius, radius * 1.03, angle, 0, TAU);
    context.stroke();
    context.shadowBlur = 0;
    context.strokeStyle = hero ? 'rgba(255,255,235,.94)' : 'rgba(255,247,219,.7)';
    context.lineWidth = Math.max(1, context.lineWidth * 0.25);
    context.beginPath();
    context.ellipse(point.x, point.y, radius * 0.82, radius * 0.85, angle, 0, TAU);
    context.stroke();
    context.strokeStyle = 'rgba(255,250,218,.94)';
    context.lineWidth = hero ? 2 : 1;
    for (let tick = 0; tick < 16; tick += 1) {
      const a = tick * TAU / 16 + angle;
      const innerX = Math.cos(a) * radius * 0.8;
      const innerY = Math.sin(a) * radius * 0.82;
      const outerX = Math.cos(a) * radius * (tick % 2 ? 0.98 : 1.1);
      const outerY = Math.sin(a) * radius * (tick % 2 ? 0.99 : 1.11);
      context.beginPath();
      context.moveTo(point.x + innerX, point.y + innerY);
      context.lineTo(point.x + outerX, point.y + outerY);
      context.stroke();
    }
    if (hero && Math.hypot(point.x - WIDTH / 2, point.y - 374) > radius * 0.52) {
      const dx = point.x - WIDTH / 2;
      const dy = point.y - 374;
      const direction = Math.atan2(dy, dx);
      const bx = WIDTH / 2 + Math.cos(direction) * 112;
      const by = 390 + Math.sin(direction) * 46;
      context.save();
      context.translate(bx, by);
      context.rotate(direction);
      context.fillStyle = '#fff0a8';
      context.shadowColor = '#ffe38c';
      context.shadowBlur = 12;
      context.beginPath();
      context.moveTo(13, 0);
      context.lineTo(-7, -8);
      context.lineTo(-2, 0);
      context.lineTo(-7, 8);
      context.closePath();
      context.fill();
      context.restore();
    }
    context.restore();
  }
}

function drawShadow(context, plane) {
  const drift = Math.sin(plane.bob * 0.7) * 15;
  context.save();
  context.translate(WIDTH / 2 + drift, 558 + plane.pitch * 12);
  context.rotate(plane.bank * 0.38);
  const scale = clamp(1.4 - plane.altitude / 2100, 0.36, 1.1);
  context.globalAlpha = clamp(0.25 - plane.altitude / 5200, 0.04, 0.22);
  context.fillStyle = '#101c25';
  context.beginPath();
  context.ellipse(0, 0, 92 * scale, 16 * scale, 0, 0, TAU);
  context.fill();
  context.restore();
}

function drawPlane(context, plane, time) {
  drawShadow(context, plane);
  const centerX = WIDTH / 2;
  const centerY = 487 + Math.sin(plane.bob * 2.2) * 3;
  context.save();
  context.translate(centerX, centerY);
  context.rotate(plane.bank * 0.2);
  context.scale(1.25, 1.25 * (1 - plane.pitch * 0.09));
  const vibration = plane.shake > 0
    ? Math.sin(time * 75) * plane.shake * 5
    : 0;
  context.translate(vibration, Math.cos(time * 4) * plane.shake * 2);
  if (plane.roll > 0) {
    context.rotate(plane.rollAngle);
  }
  const speedVapor = clamp((plane.speed - 178) / 65, 0, 1);
  if (speedVapor > 0) {
    context.save();
    context.globalAlpha = speedVapor * 0.57;
    context.strokeStyle = '#e3f4ff';
    context.lineWidth = 2.5;
    context.shadowColor = '#cceaff';
    context.shadowBlur = 8;
    context.beginPath();
    context.moveTo(-116, -7);
    context.bezierCurveTo(-157, -16, -182, -11, -226 - Math.sin(time * 18) * 15, -23);
    context.moveTo(116, -7);
    context.bezierCurveTo(157, -16, 182, -11, 226 + Math.cos(time * 17) * 15, -23);
    context.stroke();
    context.restore();
  }
  drawWing(context);
  drawFuselage(context);
  drawTail(context);
  drawPropeller(context, time, plane);
  drawNavLights(context, time);
  if (plane.invulnerable > 0 && Math.sin(time * 24) > 0) {
    context.globalAlpha = 0.24;
    context.strokeStyle = '#9ce8ff';
    context.lineWidth = 4;
    context.beginPath();
    context.ellipse(0, 0, 124, 43, 0, 0, TAU);
    context.stroke();
  }
  context.restore();
}

function drawWing(context) {
  context.save();
  context.shadowColor = 'rgba(13,24,36,.4)';
  context.shadowBlur = 7;
  context.beginPath();
  context.moveTo(-147, -10);
  context.lineTo(-94, -24);
  context.lineTo(0, -17);
  context.lineTo(94, -24);
  context.lineTo(147, -10);
  context.lineTo(112, -1);
  context.lineTo(36, -5);
  context.lineTo(0, 5);
  context.lineTo(-36, -5);
  context.lineTo(-112, -1);
  context.closePath();
  const wing = context.createLinearGradient(0, -24, 0, 8);
  wing.addColorStop(0, '#f2eee0');
  wing.addColorStop(0.5, '#d4d5d1');
  wing.addColorStop(1, '#8a9aa3');
  context.fillStyle = wing;
  context.fill();
  context.shadowBlur = 0;
  context.strokeStyle = '#586a75';
  context.lineWidth = 1.5;
  context.stroke();
  context.fillStyle = '#d54c4a';
  context.fillRect(-130, -12, 24, 5);
  context.fillStyle = '#327b73';
  context.fillRect(106, -12, 24, 5);
  drawRoundel(context, -71, -11, 10);
  drawRoundel(context, 71, -11, 10);
  context.strokeStyle = 'rgba(63,76,82,.65)';
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(-101, -2);
  context.lineTo(-78, -5);
  context.moveTo(101, -2);
  context.lineTo(78, -5);
  context.stroke();
  context.restore();
}

function drawRoundel(context, x, y, radius) {
  context.beginPath();
  context.arc(x, y, radius, 0, TAU);
  context.fillStyle = '#f3f0e8';
  context.fill();
  context.beginPath();
  context.arc(x, y, radius * 0.72, 0, TAU);
  context.fillStyle = '#427a87';
  context.fill();
  context.beginPath();
  context.arc(x, y, radius * 0.34, 0, TAU);
  context.fillStyle = '#d4514a';
  context.fill();
}

function drawFuselage(context) {
  context.save();
  context.shadowColor = 'rgba(15,28,38,.48)';
  context.shadowBlur = 9;
  context.beginPath();
  context.moveTo(0, -63);
  context.bezierCurveTo(10, -45, 14, -21, 13, 10);
  context.lineTo(8, 36);
  context.lineTo(3, 45);
  context.lineTo(-3, 45);
  context.lineTo(-8, 36);
  context.lineTo(-13, 10);
  context.bezierCurveTo(-14, -21, -10, -45, 0, -63);
  context.closePath();
  const body = context.createLinearGradient(-13, 0, 14, 0);
  body.addColorStop(0, '#6e7f8b');
  body.addColorStop(0.25, '#e5e7dc');
  body.addColorStop(0.55, '#faf7e7');
  body.addColorStop(0.78, '#b3c0c3');
  body.addColorStop(1, '#677985');
  context.fillStyle = body;
  context.fill();
  context.shadowBlur = 0;
  context.strokeStyle = '#53636e';
  context.lineWidth = 1.4;
  context.stroke();
  context.beginPath();
  context.moveTo(-10, 21);
  context.lineTo(-8, 34);
  context.lineTo(8, 34);
  context.lineTo(10, 21);
  context.closePath();
  context.fillStyle = '#c94c46';
  context.fill();
  const stripe = context.createLinearGradient(-7, 0, 7, 0);
  stripe.addColorStop(0, '#b83739');
  stripe.addColorStop(0.5, '#e55b4b');
  stripe.addColorStop(1, '#a62e38');
  context.fillStyle = stripe;
  context.beginPath();
  context.moveTo(-7, -45);
  context.lineTo(7, -45);
  context.lineTo(6, 17);
  context.lineTo(0, 23);
  context.lineTo(-6, 17);
  context.closePath();
  context.fill();
  context.beginPath();
  context.ellipse(0, -26, 7.5, 13, 0, 0, TAU);
  const glass = context.createLinearGradient(-6, -38, 7, -13);
  glass.addColorStop(0, '#bce8ed');
  glass.addColorStop(0.28, '#5392a4');
  glass.addColorStop(0.76, '#244b67');
  glass.addColorStop(1, '#172e46');
  context.fillStyle = glass;
  context.fill();
  context.strokeStyle = '#e3e9e1';
  context.lineWidth = 1;
  context.stroke();
  context.globalAlpha = 0.8;
  context.strokeStyle = '#f5ffff';
  context.beginPath();
  context.moveTo(-4, -35);
  context.quadraticCurveTo(-1, -29, -3, -22);
  context.stroke();
  context.globalAlpha = 1;
  context.restore();
}

function drawTail(context) {
  context.save();
  context.translate(0, 0);
  context.fillStyle = '#d7d9d3';
  context.strokeStyle = '#596a74';
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(-35, 30);
  context.lineTo(-22, 23);
  context.lineTo(0, 28);
  context.lineTo(22, 23);
  context.lineTo(35, 30);
  context.lineTo(23, 35);
  context.lineTo(0, 33);
  context.lineTo(-23, 35);
  context.closePath();
  context.fill();
  context.stroke();
  context.fillStyle = '#bb403f';
  context.beginPath();
  context.moveTo(-8, 34);
  context.lineTo(-5, 15);
  context.lineTo(0, 9);
  context.lineTo(5, 15);
  context.lineTo(8, 34);
  context.closePath();
  context.fill();
  context.stroke();
  context.fillStyle = '#d8e0dc';
  context.fillRect(-29, 33, 5, 14);
  context.fillRect(24, 33, 5, 14);
  context.strokeStyle = '#293842';
  context.lineWidth = 3;
  context.beginPath();
  context.moveTo(-26, 45);
  context.lineTo(-32, 51);
  context.moveTo(26, 45);
  context.lineTo(32, 51);
  context.stroke();
  context.restore();
}

function drawPropeller(context, time, plane) {
  context.save();
  context.rotate(Math.sin(time * 120) * 0.03);
  context.strokeStyle = 'rgba(43,58,69,.45)';
  context.lineWidth = 3;
  context.beginPath();
  context.ellipse(0, -63, 24, 5, 0, 0, TAU);
  context.stroke();
  context.globalAlpha = 0.56;
  context.fillStyle = '#b9c5c8';
  const blur = Math.sin(time * 52) * 0.2;
  context.beginPath();
  context.ellipse(0, -63, 19, 4, blur, 0, TAU);
  context.fill();
  context.globalAlpha = 1;
  context.fillStyle = '#495c65';
  context.beginPath();
  context.arc(0, -63, 3, 0, TAU);
  context.fill();
  context.restore();
}

function drawNavLights(context, time) {
  context.save();
  context.shadowBlur = 12;
  context.shadowColor = '#ff4c4c';
  context.fillStyle = '#ff4545';
  context.beginPath();
  context.arc(-142, -11, 3, 0, TAU);
  context.fill();
  context.shadowColor = '#4cffb3';
  context.fillStyle = '#5fffc0';
  context.beginPath();
  context.arc(142, -11, 3, 0, TAU);
  context.fill();
  if (Math.sin(time * 8) > 0.87) {
    context.shadowColor = '#fff';
    context.fillStyle = '#fff';
    context.beginPath();
    context.arc(0, -16, 3, 0, TAU);
    context.fill();
  }
  context.restore();
}

function drawTape(context, plane) {
  panel(context, 459, 24, 362, 55, 0.72);
  text(context, 'HDG', 477, 42, 10, '#a9bfcc', 700);
  text(context, `${String(Math.round((plane.heading * 180 / Math.PI + 360) % 360)).padStart(3, '0')}°`, 478, 62, 18, '#f4f1df', 700);
  context.save();
  context.beginPath();
  context.rect(550, 34, 250, 36);
  context.clip();
  const heading = (plane.heading * 180 / Math.PI + 360) % 360;
  for (let offset = -5; offset <= 5; offset += 1) {
    const value = (Math.round(heading / 10) * 10 + offset * 10 + 360) % 360;
    const x = 675 + (value - heading) * 3.6;
    context.strokeStyle = 'rgba(239,244,237,.58)';
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(x, 52);
    context.lineTo(x, 60 + (value % 30 === 0 ? 5 : 0));
    context.stroke();
    if (value % 30 === 0) {
      text(context, value === 0 ? 'N' : value === 90 ? 'E' : value === 180 ? 'S' : value === 270 ? 'W' : String(value), x, 40, 9, '#dce6e7', 600, 'center');
    }
  }
  context.restore();
  context.fillStyle = '#ffd783';
  context.beginPath();
  context.moveTo(675, 67);
  context.lineTo(670, 59);
  context.lineTo(680, 59);
  context.closePath();
  context.fill();
  const cx = 640;
  const cy = 117;
  context.strokeStyle = 'rgba(239,247,244,.78)';
  context.lineWidth = 1.2;
  context.beginPath();
  context.arc(cx, cy, 20, Math.PI, 0);
  context.stroke();
  context.beginPath();
  context.moveTo(cx - 23, cy);
  context.lineTo(cx + 23, cy);
  context.moveTo(cx, cy - 18);
  context.lineTo(cx, cy + 18);
  context.stroke();
  context.save();
  context.translate(cx, cy);
  context.rotate(plane.bank);
  context.strokeStyle = '#ffdf93';
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(-14, -2);
  context.lineTo(-5, -2);
  context.lineTo(-2, 3);
  context.lineTo(2, 3);
  context.lineTo(5, -2);
  context.lineTo(14, -2);
  context.stroke();
  context.restore();
}

function drawReadouts(context, plane, world, course) {
  panel(context, 24, 24, 180, 75);
  text(context, 'ALTITUDE', 43, 43, 10, '#a9bfcc', 700);
  text(context, `${Math.round(plane.altitude * 3.28084).toLocaleString('en-US')} FT`, 43, 68, 23, '#f7f2e3', 700);
  text(context, `${plane.verticalSpeed >= 0 ? '+' : '−'}${Math.abs(Math.round(plane.verticalSpeed * 196.85))} VS`, 187, 68, 11, plane.verticalSpeed < -20 ? '#ff9b7e' : '#9ed7cd', 700, 'right');
  panel(context, 1072, 24, 184, 75);
  text(context, 'AIRSPEED', 1091, 43, 10, '#a9bfcc', 700);
  text(context, `${Math.round(plane.speed)} KT`, 1091, 68, 23, '#f7f2e3', 700);
  const barY = 117;
  panel(context, 1072, barY, 184, 68, 0.7);
  text(context, 'THROTTLE', 1090, 135, 9, '#a9bfcc', 700);
  context.fillStyle = 'rgba(255,255,255,.15)';
  rounded(context, 1090, 147, 143, 7, 4);
  context.fill();
  context.fillStyle = '#7ce0c5';
  rounded(context, 1090, 147, 143 * plane.throttle, 7, 4);
  context.fill();
  text(context, 'FUEL', 1090, 168, 9, '#a9bfcc', 700);
  context.fillStyle = 'rgba(255,255,255,.15)';
  rounded(context, 1125, 165, 108, 7, 4);
  context.fill();
  context.fillStyle = plane.fuel < 24 ? '#ff8075' : '#f4cc78';
  rounded(context, 1125, 165, 108 * plane.fuel / 100, 7, 4);
  context.fill();
  panel(context, 24, 116, 180, 79, 0.7);
  text(context, `RING  ${String(Math.min(world.ringsPassed + 1, course.rings)).padStart(2, '0')}/${course.rings}`, 43, 140, 17, '#ffe1a0', 700);
  text(context, `SCORE  ${world.score.toLocaleString('en-US')}`, 43, 172, 13, '#f5f1e6', 650);
  panel(context, 1072, 199, 184, 53, 0.72);
  text(context, 'TIME', 1090, 216, 9, '#a9bfcc', 700);
  const minutes = Math.floor(world.timeLeft / 60);
  const seconds = Math.floor(world.timeLeft % 60).toString().padStart(2, '0');
  text(context, `${minutes}:${seconds}`, 1238, 224, 20, world.timeLeft < 25 ? '#ff9785' : '#f4f1df', 700, 'right');
  text(context, `✦ ${world.starsCollected}`, 1090, 241, 12, '#aef3dd', 700);
  if (plane.stall) {
    warningBadge(context, 'STALL · LOWER NOSE', 477, 166, '#ff947a');
  } else if (plane.altitude < 100) {
    warningBadge(context, 'PULL UP · TERRAIN', 477, 166, '#ff947a');
  } else if (plane.fuel < 18) {
    warningBadge(context, 'LOW FUEL · COLLECT STARS', 477, 166, '#ffd67f');
  }
  if (plane.brake) {
    text(context, 'BRAKE', 1180, 276, 10, '#f4d292', 700, 'center');
  }
  if (plane.boost) {
    text(context, 'BOOST', 1180, 276, 10, '#8fe6dc', 700, 'center');
  }
  if (course.palette.night) {
    context.globalAlpha = 0.25;
    panel(context, 24, 24, 180, 75, 0.5);
    context.globalAlpha = 1;
  }
}

function drawMinimap(context, world, course) {
  const x = 490;
  const y = 632;
  const width = 300;
  const height = 62;
  panel(context, x, y, width, height, 0.74);
  text(context, 'DELIVERY ROUTE', x + 16, y + 15, 8, '#a9bfcc', 700);
  const left = x + 18;
  const right = x + width - 17;
  const routeY = y + 40;
  context.strokeStyle = 'rgba(228,238,237,.34)';
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(left, routeY);
  context.lineTo(right, routeY);
  context.stroke();
  const ringCount = world.layout.rings.length;
  for (let index = 0; index < ringCount; index += 1) {
    const px = left + (right - left) * (index + 1) / (ringCount + 1);
    context.beginPath();
    context.arc(px, routeY, 2.5, 0, TAU);
    context.fillStyle = index < world.nextRing ? '#86dfc8' : '#f1d18e';
    context.fill();
  }
  const progress = clamp(world.nextRing / ringCount, 0, 1);
  const planeX = lerp(left, right - 5, progress);
  context.fillStyle = '#fff';
  context.beginPath();
  context.moveTo(planeX + 5, routeY);
  context.lineTo(planeX - 4, routeY - 4);
  context.lineTo(planeX - 4, routeY + 4);
  context.closePath();
  context.fill();
  context.fillStyle = course.palette.night ? '#9cc7ff' : '#fff0c0';
  context.fillRect(right - 2, routeY - 5, 2, 10);
  text(context, 'HOME', right - 3, y + 16, 7, '#c7d3da', 650, 'right');
}

function drawFloating(context, world, hideBanner = false) {
  for (const message of world.messages) {
    const alpha = clamp(message.life / 0.55, 0, 1);
    context.globalAlpha = alpha;
    text(context, message.text, 640, message.y, 18, message.color, 750, 'center');
    context.globalAlpha = 1;
  }
  for (const particle of world.particles) {
    context.globalAlpha = clamp(particle.life / 0.3, 0, 1);
    context.fillStyle = particle.color;
    context.beginPath();
    context.arc(particle.x, particle.y, particle.size, 0, TAU);
    context.fill();
  }
  context.globalAlpha = 1;
  if (!hideBanner && world.bannerTime > 0 && world.banner) {
    const alpha = clamp(world.bannerTime, 0, 1);
    context.globalAlpha = alpha;
    panel(context, 405, 211, 470, 43, 0.55);
    text(context, world.banner, 640, 233, 13, '#fff0c4', 750, 'center');
    context.globalAlpha = 1;
  }
}

function drawVignette(context) {
  const gradient = context.createRadialGradient(640, 360, 240, 640, 360, 790);
  gradient.addColorStop(0, 'rgba(4,10,20,0)');
  gradient.addColorStop(1, 'rgba(4,10,20,.38)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, WIDTH, HEIGHT);
}

function drawCourseWorld(context, course, world, plane, time, hideBanner = false) {
  const camera = {
    x: plane.x,
    altitude: plane.altitude,
    distance: plane.distance,
    heading: plane.heading,
    pitch: plane.pitch,
    bank: plane.bank,
  };
  drawSky(context, course, world.layout, time);
  drawBirds(context, time);
  drawMountains(context, course, time);
  drawGround(context, course, camera, time, world.layout);
  drawHazardMarkers(context, course, camera, world.layout, time);
  drawCollectibles(context, camera, world.layout, time);
  drawRings(context, camera, world, time);
  drawPlane(context, plane, time);
  drawFloating(context, world, hideBanner);
  drawVignette(context);
  if (world.flash > 0) {
    context.fillStyle = world.flashColor;
    context.globalAlpha = world.flash * 0.38;
    context.fillRect(0, 0, WIDTH, HEIGHT);
    context.globalAlpha = 1;
  }
}

function drawControlsCard(context, x, y, width, title, rows) {
  text(context, title, x, y, 10, '#a5bac8', 750);
  rows.forEach((row, index) => {
    text(context, row[0], x, y + 23 + index * 21, 11, '#f0f0e8', 600);
    text(context, row[1], x + width, y + 23 + index * 21, 10, '#bed0d7', 500, 'right');
  });
}

function drawTitle(context, course, world, selected, time) {
  context.save();
  context.fillStyle = 'rgba(5,12,27,.43)';
  context.fillRect(0, 0, WIDTH, HEIGHT);
  panel(context, 314, 33, 652, 575, 0.83);
  text(context, 'SKYRING', 640, 93, 48, '#f7f4e8', 900, 'center');
  text(context, 'COURIER', 640, 141, 20, '#ffd991', 800, 'center');
  text(context, 'THE SKY IS YOUR POST ROAD', 640, 170, 9, '#b7c6cd', 700, 'center');
  text(context, 'SELECT A ROUTE', 640, 208, 10, '#a8bac6', 750, 'center');
  const courses = world.courseList;
  courses.forEach((item, index) => {
    const cardX = 337 + index * 205;
    const active = selected === index;
    panel(context, cardX, 226, 193, 92, active ? 0.94 : 0.48);
    context.strokeStyle = active ? '#f4cd83' : 'rgba(226,237,238,.16)';
    context.lineWidth = active ? 2 : 1;
    rounded(context, cardX, 226, 193, 92, 9);
    context.stroke();
    text(context, `0${index + 1}`, cardX + 15, 246, 9, '#b4c5ca', 750);
    text(context, item.name, cardX + 15, 269, 14, active ? '#ffe2a4' : '#eef0e7', 750);
    text(context, `${item.rings} RINGS  ·  ${item.hazards} STORMS`, cardX + 15, 294, 8, '#b6c4cb', 600);
  });
  text(context, course.subtitle, 640, 346, 11, '#d7e0de', 500, 'center');
  panel(context, 362, 373, 556, 65, 0.78);
  text(context, 'FLIGHT DECK', 382, 390, 9, '#ffd991', 750);
  const best = world.bestForCourse(course.id);
  text(context, `BEST SCORE  ${best.toLocaleString('en-US')}`, 899, 391, 10, '#f2eddf', 650, 'right');
  text(context, '▲ ALT   1,250 FT     SPD   164 KT     HDG   041°', 640, 417, 11, '#c8d4d9', 600, 'center');
  drawControlsCard(context, 383, 474, 236, 'FLIGHT CONTROLS', [
    ['ARROWS / WASD', 'STEER'],
    ['SHIFT', 'BOOST'],
    ['C / CTRL', 'BRAKE'],
    ['SPACE', 'BARREL ROLL'],
  ]);
  drawControlsCard(context, 661, 474, 236, 'FIELD NOTES', [
    ['P / ESC', 'PAUSE'],
    ['M', 'SOUND'],
    ['R', 'RESTART'],
    ['1 / 2 / 3', 'SELECT ROUTE'],
  ]);
  panel(context, 502, 564, 276, 37, 0.52);
  const pulse = 0.72 + Math.sin(time * 3) * 0.18;
  context.globalAlpha = pulse;
  text(context, 'ENTER  /  CLICK TO LAUNCH', 640, 583, 11, '#fff0c2', 800, 'center');
  context.globalAlpha = 1;
  context.restore();
}

function warningBadge(context, label, x, y, color) {
  panel(context, x, y, 326, 29, 0.84);
  context.fillStyle = color;
  context.beginPath();
  context.arc(x + 15, y + 14, 4, 0, TAU);
  context.fill();
  text(context, label, x + 28, y + 15, 10, color, 800);
}

function drawPause(context, world) {
  context.fillStyle = 'rgba(7,14,29,.57)';
  context.fillRect(0, 0, WIDTH, HEIGHT);
  panel(context, 447, 264, 386, 195, 0.9);
  text(context, 'FLIGHT PAUSED', 640, 309, 26, '#f4f0e3', 850, 'center');
  text(context, world.course.name, 640, 349, 12, '#ffd991', 700, 'center');
  text(context, 'P / ESC  ·  RESUME', 640, 396, 12, '#d3e0e3', 650, 'center');
  text(context, 'R  ·  RESTART ROUTE', 640, 426, 10, '#aebfc6', 550, 'center');
}

function drawCrash(context, world, time) {
  context.fillStyle = 'rgba(34,14,19,.37)';
  context.fillRect(0, 0, WIDTH, HEIGHT);
  panel(context, 399, 248, 482, 232, 0.92);
  text(context, 'DELIVERY LOST', 640, 297, 28, '#ffd6c5', 900, 'center');
  text(context, world.banner || 'AIRCRAFT DOWN', 640, 338, 12, '#f7e1ce', 650, 'center');
  text(context, `SCORE  ${world.score.toLocaleString('en-US')}`, 640, 380, 17, '#fff0d7', 750, 'center');
  text(context, `${world.ringsPassed}/${world.course.rings} RINGS     ✦ ${world.starsCollected} STARS`, 640, 411, 11, '#c4d2d4', 600, 'center');
  const pulse = 0.7 + Math.sin(time * 4) * 0.2;
  context.globalAlpha = pulse;
  text(context, 'ENTER / CLICK  ·  FLY AGAIN', 640, 451, 11, '#ffd991', 750, 'center');
  context.globalAlpha = 1;
}

function drawResults(context, world, time) {
  context.fillStyle = 'rgba(6,15,31,.55)';
  context.fillRect(0, 0, WIDTH, HEIGHT);
  panel(context, 397, 194, 486, 336, 0.92);
  text(context, 'MAIL DELIVERED', 640, 235, 14, '#b5e7d8', 800, 'center');
  text(context, world.grade, 640, 305, 76, '#ffe0a0', 900, 'center');
  text(context, 'FLIGHT GRADE', 640, 354, 9, '#aebfc6', 700, 'center');
  text(context, `${world.score.toLocaleString('en-US')} PTS`, 640, 392, 23, '#f5f0e1', 800, 'center');
  text(context, `RINGS  ${world.ringsPassed}/${world.course.rings}     STARS  ✦ ${world.starsCollected}`, 640, 427, 12, '#cfdbda', 600, 'center');
  const elapsed = Math.floor(world.elapsed);
  text(context, `TIME  ${Math.floor(elapsed / 60)}:${String(elapsed % 60).padStart(2, '0')}     BONUS  +${world.finishBonus.toLocaleString('en-US')}`, 640, 455, 11, '#c1d0d3', 600, 'center');
  if (world.newBest) {
    text(context, 'NEW ROUTE RECORD', 640, 486, 10, '#ffe3a2', 800, 'center');
  }
  const pulse = 0.75 + Math.sin(time * 4) * 0.17;
  context.globalAlpha = pulse;
  text(context, 'ENTER / CLICK  ·  NEXT FLIGHT', 640, 511, 10, '#d5e0dc', 650, 'center');
  context.globalAlpha = 1;
}

export class Renderer {
  constructor(canvas, context) {
    this.canvas = canvas;
    this.context = context;
    this.frames = 0;
  }

  render(state) {
    const { context } = this;
    const { course, world, plane, screen, time, selectedCourse, courseList, muted, hideBanner } = state;
    context.clearRect(0, 0, WIDTH, HEIGHT);
    context.save();
    context.translate(plane.shake > 0 ? Math.sin(time * 50) * plane.shake * 7 : 0, 0);
    drawCourseWorld(context, course, world, plane, time, hideBanner);
    if (screen !== 'title') {
      drawReadouts(context, plane, world, course);
      drawTape(context, plane);
      drawMinimap(context, world, course);
      if (muted) {
        text(context, 'SOUND OFF  ·  M TOGGLE', 1238, 280, 8, '#c8d0d1', 600, 'right');
      }
    }
    if (screen === 'title') {
      world.courseList = courseList;
      world.bestForCourse = (id) => world.bestByCourse[id] || 0;
      drawTitle(context, course, world, selectedCourse, time);
    } else if (screen === 'paused') {
      drawPause(context, world);
    } else if (screen === 'crashed') {
      drawCrash(context, world, time);
    } else if (screen === 'finished') {
      drawResults(context, world, time);
    }
    context.restore();
    this.frames += 1;
  }
}

export function createRenderContext(canvas) {
  const context = canvas.getContext('2d', { alpha: false });
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  return context;
}
