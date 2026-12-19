import { WIDTH, HEIGHT, COURSES, clamp } from './courses.js';
import { Input } from './input.js';
import { createPlane, beginRoll, updatePlane, poseScreenshot } from './plane.js';
import { World } from './world.js';
import { AudioEngine } from './audio.js';
import { Renderer, createRenderContext } from './render.js';

const canvas = document.getElementById('flight');
if (!canvas) {
  throw new Error('Skyring Courier requires a canvas with id "flight".');
}
canvas.width = WIDTH;
canvas.height = HEIGHT;
const context = createRenderContext(canvas);
const renderer = new Renderer(canvas, context);
const audio = new AudioEngine();
let selectedCourse = 0;
let course = COURSES[selectedCourse];
let plane = createPlane(course);
let world = new World(course, audio);
let screen = 'title';
let muted = false;
let pausedFrom = 'playing';
let elapsedClock = 0;
let previousFrame = performance.now();
let shotMode = new URLSearchParams(window.location.search).get('shot');
let shotPrepared = false;
let shotFrames = 0;
let titleWorlds = new Map();

function bestMap() {
  const result = {};
  for (const item of COURSES) {
    try {
      result[item.id] = Math.max(0, Number(localStorage.getItem(`skyring.best.${item.id}`)) || 0);
    } catch {
      result[item.id] = 0;
    }
  }
  return result;
}

function makeTitleWorld(item) {
  let title = titleWorlds.get(item.id);
  if (!title) {
    title = new World(item, audio);
    title.score = 7350;
    title.ringsPassed = 2;
    title.nextRing = 2;
    title.starsCollected = 1;
    titleWorlds.set(item.id, title);
  }
  return title;
}

function rebuild(itemIndex, returnToTitle = false) {
  selectedCourse = clamp(itemIndex, 0, COURSES.length - 1);
  course = COURSES[selectedCourse];
  plane = createPlane(course);
  world = new World(course, audio);
  screen = returnToTitle ? 'title' : 'playing';
  pausedFrom = 'playing';
  if (!returnToTitle) {
    titleWorlds.clear();
  }
}

const input = new Input(canvas, () => audio.start());

function startRoute() {
  audio.start();
  if (screen === 'title' || screen === 'crashed' || screen === 'finished') {
    rebuild(selectedCourse);
  }
}

function togglePause() {
  if (screen === 'playing') {
    pausedFrom = 'playing';
    screen = 'paused';
  } else if (screen === 'paused') {
    screen = pausedFrom;
  }
}

function handleClick(action) {
  const { x, y } = action;
  if (screen === 'title') {
    if (y >= 220 && y <= 324) {
      const index = Math.floor((x - 326) / 205);
      if (index >= 0 && index < COURSES.length) {
        selectedCourse = index;
        course = COURSES[index];
        return;
      }
    }
    startRoute();
  } else if (screen === 'paused') {
    screen = pausedFrom;
  } else if (screen === 'crashed' || screen === 'finished') {
    startRoute();
  }
}

function processActions(actions) {
  for (const action of actions) {
    if (typeof action === 'object' && action.type === 'click') {
      handleClick(action);
      continue;
    }
    if (action === 'blur' && screen === 'playing') {
      pausedFrom = 'playing';
      screen = 'paused';
      continue;
    }
    if (action === 'roll') {
      if (screen === 'playing' && beginRoll(plane)) {
        audio.play('roll');
      }
      continue;
    }
    if (action === 'mute') {
      muted = audio.toggleMute();
      continue;
    }
    if (action === 'pause') {
      togglePause();
      continue;
    }
    if (action === 'restart') {
      if (screen !== 'title') {
        rebuild(selectedCourse);
      }
      continue;
    }
    if (action === 'start') {
      if (screen === 'title' || screen === 'crashed' || screen === 'finished') {
        startRoute();
      } else if (screen === 'paused') {
        screen = pausedFrom;
      }
      continue;
    }
    if (action.startsWith('course') && screen === 'title') {
      selectedCourse = Number(action.slice(6));
      course = COURSES[selectedCourse];
    }
  }
}

function prepareShot() {
  const index = shotMode === 'night' ? 2 : 0;
  if (!['title', 'play', 'ring', 'night'].includes(shotMode)) {
    shotMode = null;
    return;
  }
  selectedCourse = index;
  course = COURSES[index];
  plane = createPlane(course);
  world = new World(course, audio);
  if (shotMode === 'title') {
    screen = 'title';
    plane.distance = 1180;
    plane.altitude = 735;
    plane.y = plane.altitude;
    plane.speed = 165;
    plane.bank = 0.08;
    world.nextRing = 0;
    return;
  }
  screen = 'playing';
  poseScreenshot(plane, world, shotMode);
  if (shotMode === 'ring') {
    plane.x = world.layout.rings[3].x - 65;
    plane.distance = world.layout.rings[3].z - 150;
    plane.previousDistance = plane.distance;
    plane.bank = -0.12;
  }
}

prepareShot();

function currentTitleScene() {
  const titleWorld = makeTitleWorld(course);
  titleWorld.bestByCourse = bestMap();
  const sceneryPlane = createPlane(course);
  sceneryPlane.distance = 360 + elapsedClock * 18;
  sceneryPlane.altitude = 720 + Math.sin(elapsedClock * 0.7) * 35;
  sceneryPlane.speed = 161;
  sceneryPlane.heading = Math.sin(elapsedClock * 0.23) * 0.12;
  sceneryPlane.bank = Math.sin(elapsedClock * 0.5) * 0.11;
  sceneryPlane.bob = elapsedClock;
  return { titleWorld, sceneryPlane };
}

function update(dt) {
  elapsedClock += dt;
  processActions(input.consume());
  const controls = input.sample();
  if (screen === 'playing') {
    const wasRolling = plane.roll > 0;
    updatePlane(plane, controls, world, dt);
    if (plane.roll > 0) {
      plane.scoreStyle = true;
    } else if (wasRolling && plane.scoreStyle) {
      world.rollBonus();
      plane.scoreStyle = false;
    }
    world.update(plane, dt);
    audio.update(plane);
    if (plane.crash) {
      screen = 'crashed';
    } else if (world.finished) {
      screen = 'finished';
    }
  } else if (screen === 'title') {
    const scene = currentTitleScene();
    scene.titleWorld.animate(dt);
    scene.titlePlane = scene.sceneryPlane;
  } else {
    world.animate(dt);
  }
  return controls;
}

function render() {
  let renderCourse = course;
  let renderWorld = world;
  let renderPlane = plane;
  if (screen === 'title') {
    const scene = currentTitleScene();
    renderWorld = scene.titleWorld;
    renderPlane = scene.sceneryPlane;
  }
  renderer.render({
    course: renderCourse,
    world: renderWorld,
    plane: renderPlane,
    screen,
    time: elapsedClock,
    selectedCourse,
    courseList: COURSES,
    muted,
    hideBanner: Boolean(shotMode),
  });
  if (shotMode && !shotPrepared) {
    shotFrames += 1;
    if (shotFrames >= 5) {
      shotPrepared = true;
      window.__shotReady = true;
    }
  }
}

function frame(now) {
  const dt = Math.min(0.04, Math.max(0, (now - previousFrame) / 1000));
  previousFrame = now;
  update(dt);
  render();
  requestAnimationFrame(frame);
}

window.__skyring = {
  get screen() {
    return screen;
  },
  get course() {
    return course.id;
  },
  get score() {
    return world.score;
  },
  get screenshotReady() {
    return window.__shotReady === true;
  },
};

requestAnimationFrame(frame);
