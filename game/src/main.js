import {
   COURSES,
   buildCourse,
   makeRng
}
from './courses.js';

import {
   Input
}
from './input.js';

import {
   createPlane,
   updatePlane
}
from './plane.js';

import {
   createWorld,
   updateWorld
}
from './world.js';

import {
   renderScene
}
from './render.js';

import {
   FlightAudio
}
from './audio.js';

const canvas=document.querySelector('#flight'),
ctx=canvas.getContext('2d',
{
  alpha:false
}
);

const params=new URLSearchParams(location.search),
shot=params.get('shot');

const audio=new FlightAudio();

const game={
  courses:COURSES,
  courseIndex:shot==='night'?2:0,
  course:COURSES[shot==='night'?2:0],
  plane:createPlane(),
  world:null,
  screen:'title',
  timeLimit:210,
  bestScore:0,
  grade:'A',
  muted:false,
  shotMode:!!shot,
  shotFrames:0,
  last:0,
  now:0
}
;

game.world=createWorld(game.course);

try{
  game.bestScore=Number(localStorage.getItem('skyring-best')||0)
}
catch{
  
}
const input=new Input(canvas,
()=>audio.start());

function startCourse(){
  game.course=COURSES[game.courseIndex];
  game.plane=createPlane();
  game.world=createWorld(game.course);
  game.timeLimit=game.course.time;
  game.screen='play';
  audio.start()
}
function finish(success){
  if(game.screen!=='play')return;
  game.screen=success?'finish':'crash';
  if(success){
    const ratio=game.world.ringsHit/game.world.rings.length;
    const score=game.world.score+(game.plane.landed?1800:0)+Math.max(0,
    Math.round((game.timeLimit-game.world.elapsed)*5));
    game.world.score=score;
    game.grade=ratio>.9&&score>13000?'S':ratio>.72?'A':ratio>.48?'B':'C';
    if(score>game.bestScore){
      game.bestScore=score;
      try{
        localStorage.setItem('skyring-best',
        String(score))
      }
      catch{
        
      }
      
    }
    audio.event('land')
  }
  else audio.event('crash')
}
function processMenu(){
  if(input.consume('mute')){
    game.muted=!game.muted;
    audio.setMuted(game.muted)
  }
  if(input.consume('pause')){
    if(game.screen==='play')game.screen='paused';
    else if(game.screen==='paused')game.screen='play'
  }
  if(input.consume('restart')){
    if(game.screen==='title')startCourse();
    else startCourse()
  }
  if(game.screen==='title'){
    
  if(input.keys.has('Digit1'))game.courseIndex=0;
    if(input.keys.has('Digit2'))game.courseIndex=1;
    if(input.keys.has('Digit3'))game.courseIndex=2;
    
  if(input.consume('start')){
      if(input.pointer.active){
        const y=input.pointer.y;
        if(y>=360&&y<492)game.courseIndex=Math.floor((y-360)/44)
      }
      startCourse()
    }
    
  }
  else if((game.screen==='finish'||game.screen==='crash')&&input.consume('start'))startCourse();
  
}
function step(dt){
  game.now+=dt;
  processMenu();
  if(game.screen!=='play')return;
  const events={
    
  }
  ;
  updatePlane(game.plane,
  input,
  dt,
  game.course,
  events);
  if(events.roll)audio.event('roll');
  updateWorld(game.world,
  game.plane,
  dt,
  events);
  if(events.ring)audio.event('ring');
  if(events.star)audio.event('star');
  if(events.hazard)audio.event('hazard');
  if(game.plane.stall&&Math.floor(game.now*2)%2===0)audio.event('warning');
  audio.update(game.plane);
  
  const runway=game.world.runwayZ-game.plane.distance;
  
  if(game.world.routeFinished&&runway<240){
    if(game.plane.altitude<1450&&game.plane.speed<158&&Math.abs(game.plane.x)<.28){
      game.plane.landed=true;
      finish(true)
    }
    else if(runway<35)finish(false)
  }
  if(game.world.elapsed>=game.timeLimit||game.plane.fuel<=0)finish(false);
  
  if(events.crash)finish(false);
  
}
function shotSetup(){
  const c=shot==='night'?COURSES[2]:COURSES[0];
  game.courseIndex=COURSES.indexOf(c);
  game.course=c;
  game.world=createWorld(c);
  game.plane=createPlane();
  game.plane.distance=shot==='ring'?1900:1750;
  game.plane.altitude=2840;
  game.plane.speed=184;
  game.plane.heading=18;
  game.plane.bank=shot==='play'?7:3;
  game.plane.x=0;
  game.plane.fuel=82;
  game.plane.verticalSpeed=420;
  game.world.rings.slice(0,4).forEach(r=>r.passed=true);
  game.world.ringsHit=4;
  game.world.score=12400;
  game.world.starsCollected=3;
  const hero=game.world.rings[4];
  hero.passed=false;hero.x=0;hero.y=game.plane.y;hero.z=game.plane.distance+(shot==='ring'?470:1050);hero.radius=shot==='ring'?.27:.55;
  game.timeLimit=c.time;
  game.screen=shot==='title'?'title':'play';
  
  if(shot==='ring')game.plane.bank=3;
  if(shot==='night')game.plane.bank=-8;
  // A deterministic random stream keeps any transient particles reproducible.
    let rng=makeRng(c.seed+777);
  Math.random=()=>rng();
  for(let i=0;i<26;i++){
    const a=rng()*Math.PI*2;
    const speed=25+rng()*70;
    game.world.particles.push({
      x:640+(rng()-.5)*190,
      y:360+(rng()-.5)*110,
      vx:Math.cos(a)*speed,
      vy:Math.sin(a)*speed,
      life:.55+rng()*.6,
      max:1.15,
      color:i%3===0?'#fff0aa':'#9feaff',
      size:2+rng()*3
    });
  }
  
}
if(game.shotMode)shotSetup();

function frame(ts){
  const dt=game.shotMode?0:Math.min(.04,
  (ts-game.last)/1000||0);
  game.last=ts;
  if(!game.shotMode)step(dt);
  renderScene(ctx,
  game,
  game.now);
  
  if(game.shotMode&&!window.__shotReady){
    game.shotFrames++;
    if(game.shotFrames>8)window.__shotReady=true
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame);

window.__skyring={
  game,
  startCourse
}
;
