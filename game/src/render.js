/** Canvas renderer: layered sky, terrain, route props, aircraft and luminous glass HUD. */
import {
   PALETTES
}
from './courses.js';

import {
   projectObject
}
from './world.js';

const W=1280,
H=720;

const clamp=(v,
a,
b)=>Math.max(a,
Math.min(b,
v));

const hex=(c,
a)=>c;

function path(ctx,
pts,
fill,
stroke=null,
width=1){
  ctx.beginPath();
  pts.forEach((p,
  i)=>i?ctx.lineTo(p[0],
  p[1]):ctx.moveTo(p[0],
  p[1]));
  ctx.closePath();
  if(fill){
    ctx.fillStyle=fill;
    ctx.fill()
  }
  if(stroke){
    ctx.strokeStyle=stroke;
    ctx.lineWidth=width;
    ctx.stroke()
  }
  
}
function rounded(ctx,
x,
y,
w,
h,
r,
fill,
stroke){
  ctx.beginPath();
  ctx.roundRect(x,
  y,
  w,
  h,
  r);
  if(fill){
    ctx.fillStyle=fill;
    ctx.fill()
  }
  if(stroke){
    ctx.strokeStyle=stroke;
    ctx.lineWidth=1;
    ctx.stroke()
  }
  
}
function text(ctx,
str,
x,
y,
size=14,
color='#eef7ff',
align='left',
weight=500){
  ctx.fillStyle=color;
  ctx.font=`${weight} ${size}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.textAlign=align;
  ctx.fillText(str,
  x,
  y)
}
function gradient(ctx,
y0,
y1,
stops){
  const g=ctx.createLinearGradient(0,
  y0,
  0,
  y1);
  for(const [at,
  col] of stops)g.addColorStop(at,
  col);
  return g
}
function randomHash(n){
  const x=Math.sin(n*127.1+311.7)*43758.5453;
  return x-Math.floor(x)
}
export function renderScene(ctx,
game,
now=0){
  gameCloudTime=now;
  const course=game.world.course,
  p=game.plane,
  palette=PALETTES[course.palette];
  ctx.save();
  ctx.clearRect(0,
  0,
  W,
  H);
  ctx.translate((Math.random()-.5)*p.shake,
  (Math.random()-.5)*p.shake);
  drawSky(ctx,
  palette,
  course,
  now,
  p);
  drawMountains(ctx,
  palette,
  now,
  p.bank);
  drawGround(ctx,
  palette,
  p,
  course,
  game.world);
  drawWorldObjects(ctx,
  game,
  now);
  drawPlane(ctx,
  p,
  now,
  course.palette);
  drawEffects(ctx,
  game.world);
  drawHud(ctx,
  game,
  now);
  drawVignette(ctx);
  ctx.restore();
  if(game.screen!=='play')drawOverlay(ctx,
  game,
  now)
}
function drawSky(ctx,
pal,
course,
t,
p){
  ctx.fillStyle=gradient(ctx,
  0,
  H*.58,
  [[0,
  pal.top],
  [.58,
  pal.middle],
  [1,
  pal.horizon]]);
  ctx.fillRect(0,
  0,
  W,
  H*.62);
  
  const sunX=course.palette==='night'?940:1000,
  sunY=course.palette==='night'?192:205;
  
  const halo=ctx.createRadialGradient(sunX,
  sunY,
  8,
  sunX,
  sunY,
  190);
  halo.addColorStop(0,
  course.palette==='night'?'#ffe7bbaa':'#ffe3aadd');
  halo.addColorStop(.18,
  pal.glow+'77');
  halo.addColorStop(1,
  pal.glow+'00');
  ctx.fillStyle=halo;
  ctx.fillRect(sunX-200,
  sunY-200,
  400,
  400);
  
  ctx.beginPath();
  ctx.arc(sunX,
  sunY,
  course.palette==='night'?17:25,
  0,
  Math.PI*2);
  ctx.fillStyle=course.palette==='night'?'#fff3d9':'#fff1c5';
  ctx.fill();
  
  for(let layer=0;layer<3;layer++)for(let i=0;i<7;i++){
    const drift=(t*(layer+1)*5+i*203)%(W+350)-175;
    const x=drift+(i%2)*120,
    y=82+layer*55+(i%3)*28;
    drawCloud(ctx,
    x,
    y,
    1+layer*.3,
    layer)
  }
  for(let i=0;i<9;i++){
    const x=(i*187+t*(8+i%3))%(W+60),
    y=145+(i*53)%125;
    ctx.save();
    ctx.translate(x,
    y);
    ctx.rotate(Math.sin(t+i)*.1);
    ctx.strokeStyle='#172d42aa';
    ctx.lineWidth=2;
    ctx.beginPath();
    ctx.moveTo(-8,
    0);
    ctx.quadraticCurveTo(-3,
    -6,
    0,
    0);
    ctx.quadraticCurveTo(5,
    -6,
    10,
    0);
    ctx.stroke();
    ctx.restore()
  }
  if(course.palette==='storm'){
    ctx.fillStyle='#14233844';
    ctx.fillRect(0,
    0,
    W,
    H*.58);
    for(let i=0;i<2;i++)drawStormCloud(ctx, 285+i*690, 205+(i%2)*12, 1.1)
  }
  
}
function drawCloud(ctx,
x,
y,
s,
layer){
  ctx.save();
  ctx.translate(x,
  y);
  ctx.scale(s,
  s*.55);
  const a=layer===2?.17:layer===1?.26:.34;
  ctx.fillStyle=`rgba(240,246,250,${a})`;
  ctx.beginPath();
  ctx.ellipse(0,
  0,
  55,
  17,
  0,
  0,
  Math.PI*2);
  ctx.ellipse(-27,
  -5,
  24,
  17,
  0,
  0,
  Math.PI*2);
  ctx.ellipse(6,
  -13,
  31,
  25,
  0,
  0,
  Math.PI*2);
  ctx.ellipse(35,
  -5,
  27,
  16,
  0,
  0,
  Math.PI*2);
  ctx.fill();
  ctx.fillStyle=`rgba(30,56,76,${a*.2})`;
  ctx.beginPath();
  ctx.ellipse(5,
  7,
  49,
  10,
  0,
  0,
  Math.PI);
  ctx.fill();
  ctx.restore()
}
function drawStormCloud(ctx,x,y,s){
  ctx.save();ctx.translate(x,y);ctx.scale(s,s);
  const glow=ctx.createRadialGradient(0,-12,8,0,0,145);
  glow.addColorStop(0,'#bddeec35');glow.addColorStop(1,'#bddeec00');
  ctx.fillStyle=glow;ctx.fillRect(-160,-150,320,180);
  // One merged silhouette with a rising tower and a broad, dark anvil base.
  ctx.beginPath();ctx.moveTo(-142,0);ctx.bezierCurveTo(-155,-24,-119,-44,-88,-40);
  ctx.bezierCurveTo(-83,-81,-40,-86,-22,-64);ctx.bezierCurveTo(-20,-119,33,-132,55,-86);
  ctx.bezierCurveTo(88,-102,116,-77,105,-48);ctx.bezierCurveTo(150,-48,163,-19,139,0);
  ctx.bezierCurveTo(100,18,-98,18,-142,0);ctx.closePath();
  const body=ctx.createLinearGradient(0,-125,0,20);body.addColorStop(0,'#526477');body.addColorStop(.35,'#344457');body.addColorStop(.72,'#202c3d');body.addColorStop(1,'#121c2c');
  ctx.fillStyle=body;ctx.shadowColor='#101b2c';ctx.shadowBlur=18;ctx.fill();ctx.shadowBlur=0;
  ctx.strokeStyle='#d0e4ed42';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-105,-39);ctx.quadraticCurveTo(-78,-61,-48,-53);ctx.quadraticCurveTo(-17,-101,12,-76);ctx.quadraticCurveTo(58,-102,76,-61);ctx.quadraticCurveTo(111,-70,126,-41);ctx.stroke();
  if(Math.sin(gameCloudTime*7+x)>.94){ctx.strokeStyle='#d8f3ff';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(38,0);ctx.lineTo(27,30);ctx.lineTo(42,26);ctx.lineTo(19,67);ctx.stroke()}
  ctx.restore()
}
let gameCloudTime=0;
function ridge(ctx,
y,
amp,
seed,
fill){
  ctx.beginPath();
  ctx.moveTo(0,
  H);
  ctx.lineTo(0,
  y);
  for(let x=0;x<=W+20;x+=20){
    const n=randomHash(seed+x*.07);
    ctx.lineTo(x,
    y+(n-.5)*amp+Math.sin(x*.012+seed)*amp*.23)
  }
  ctx.lineTo(W,
  H);
  ctx.closePath();
  ctx.fillStyle=fill;
  ctx.fill()
}
function drawMountains(ctx,
pal,
t,
bank){
  ctx.save();
  ctx.translate(-bank*1.3,
  0);
  ridge(ctx,
  300,
  66,
  8,
  '#c7a18a44');
  ridge(ctx,
  326,
  93,
  42,
  pal.ridge+'77');
  ridge(ctx,
  352,
  71,
  99,
  '#1b3048');
  
  for(let i=0;i<13;i++){
    const x=i*111+randomHash(i+2)*40,
    base=345+randomHash(i+22)*26,
    peak=base-(45+randomHash(i+53)*80);
    path(ctx,
    [[x-38,
    base],
    [x,
    peak],
    [x+37,
    base]],
    '#263a50');
    path(ctx,
    [[x-14,
    peak+25],
    [x,
    peak],
    [x+16,
    peak+29],
    [x+6,
    peak+21],
    [x,
    peak+27]],
    '#e4e2d8aa')
  }
  const haze=ctx.createLinearGradient(0,
  300,
  0,
  420);
  haze.addColorStop(0,
  '#f9d2a311');
  haze.addColorStop(.7,
  pal.haze+'30');
  haze.addColorStop(1,
  '#fff0d000');
  ctx.fillStyle=haze;
  ctx.fillRect(0,
  290,
  W,
  140);
  ctx.restore()
}
function drawGround(ctx,
pal,
p,
course,
w){
  const horizon=365+Math.sin(p.bank*Math.PI/180)*42;
  ctx.fillStyle=gradient(ctx,
  horizon,
  H,
  [[0,
  pal.haze+'99'],
  [.22,
  pal.fieldA],
  [1,
  '#172a2c']]);
  ctx.fillRect(0,
  horizon,
  W,
  H-horizon);
  
  // Patchwork fields converge toward the vanishing point and stream subtly with route progress.
    const shift=(p.distance*.23)%120;
  for(let row=0;row<7;row++){
    const y0=horizon+Math.pow((row+1)/7,
    1.8)*(H-horizon),
    y1=horizon+Math.pow((row+2)/7,
    1.8)*(H-horizon);
    if(y1>H+40)continue;
    let x=-220-(row*33)%100;
    let col=0;
    while(x<W+150){
      const width=110+row*35+randomHash(row*27+col)*120;
      const color=[pal.fieldA,
      pal.fieldB,
      pal.fieldC][Math.floor(randomHash(row*4+col+Math.floor(p.distance/230))*3)];
      path(ctx,
      [[x-shift*(row+1)*.18,
      y0],
      [x+width-shift*(row+1)*.18,
      y0],
      [x+width+75,
      y1],
      [x+75,
      y1]],
      color);
      ctx.strokeStyle='#d4c68a16';
      ctx.lineWidth=1;
      ctx.stroke();
      x+=width;
      col++
    }
    
  }
  // Hedgerows and field tracks converge toward the valley's vanishing point.
  ctx.save();ctx.strokeStyle=course.palette==='night'?'#9fc8b522':'#f0df9c35';ctx.lineWidth=1;
  for(let i=-5;i<=5;i++){ctx.beginPath();ctx.moveTo(640+i*8,horizon+8);ctx.lineTo(640+i*145,H+20);ctx.stroke()}
  ctx.restore();
  // River ribbon snakes between foothills and catches the low sun.
    ctx.beginPath();
  for(let i=0;i<=24;i++){
    const z=i/24,
    y=horizon+z*z*(H-horizon+30),
    wave=Math.sin(z*8+p.distance*.00025)*(.06+z*.13);
    const x=W*(.48+wave);
    i?ctx.lineTo(x,
    y):ctx.moveTo(x,
    y)
  }
  for(let i=24;i>=0;i--){
    const z=i/24,
    y=horizon+z*z*(H-horizon+30),
    wave=Math.sin(z*8+p.distance*.00025)*(.06+z*.13);
    ctx.lineTo(W*(.48+wave)+8+z*23,
    y)
  }
  ctx.closePath();
  ctx.fillStyle='#82bbbd77';
  ctx.fill();
  ctx.strokeStyle='#fff0c855';
  ctx.lineWidth=2;
  ctx.stroke();
  
  // Small groves and farms scale into the distance.
    for(let i=0;i<58;i++){
    let seed=i+Math.floor(p.distance/180)*73;
    let z=(randomHash(seed)*.96+.04),
    x=randomHash(seed+700);
    const y=horizon+z*z*(H-horizon),
    sz=1+z*11;
    if(y>H+5)continue;
    const px=x*W;
    // Tiny distant groves resolve into individual pines with trunks nearby.
    if(sz>2){
      const treeW=sz*.72,treeH=sz*1.65;
      ctx.fillStyle='#382f26';ctx.fillRect(px-treeW*.12,y-treeH*.16,treeW*.24,treeH*.34);
      path(ctx,[[px-treeW*.62,y-treeH*.12],[px,y-treeH],[px+treeW*.62,y-treeH*.12]],course.palette==='night'?'#102c32':'#18352c');
      path(ctx,[[px-treeW*.48,y-treeH*.46],[px,y-treeH*1.3],[px+treeW*.48,y-treeH*.46]],course.palette==='night'?'#153b40':'#24483a');
    }else{ctx.fillStyle='#1a3027';ctx.beginPath();ctx.arc(px,y,sz,0,Math.PI*2);ctx.fill()}
    if(sz>5){
      const hx=px+sz*.8,hy=y-sz*.52,hw=sz*1.55,hh=sz*.85;
      ctx.fillStyle=course.palette==='night'?'#302c39':'#b8a47c';ctx.fillRect(hx,hy,hw,hh);
      path(ctx,[[hx-1,hy+1],[hx+hw*.5,hy-sz*.55],[hx+hw+1,hy+1]],course.palette==='night'?'#a0474b':'#633f36');
      ctx.fillStyle=course.palette==='night'?'#ffd782':'#e4d59a';
      const win=sz*.2;ctx.fillRect(hx+sz*.22,hy+sz*.24,win,win*.8);ctx.fillRect(hx+sz*.9,hy+sz*.24,win,win*.8);
    }
    
  }
  drawRunway(ctx,
  p,
  w,
  horizon,
  course);
  
}
function drawRunway(ctx,
p,
w,
horizon,
course){
  const dz=w.runwayZ-p.distance;
  if(dz>2600||w.ringsHit<w.rings.length)return;
  const k=clamp(1-dz/2600,
  .08,
  1),
  cy=horizon+25+(1-k)*90,
  cx=640-p.x*110;
  const rw=28+k*330,
  rh=8+k*260;
  path(ctx,
  [[cx-rw/2,
  cy-rh/2],
  [cx+rw/2,
  cy-rh/2],
  [cx+rw*.78,
  cy+rh],
  [cx-rw*.78,
  cy+rh]],
  '#4a5050',
  '#d1d0b1',
  2+k);
  ctx.save();
  ctx.strokeStyle='#f7edc9';
  ctx.lineWidth=1+k*5;
  ctx.setLineDash([4+k*13,
  5+k*11]);
  ctx.beginPath();
  ctx.moveTo(cx,
  cy-rh/2);
  ctx.lineTo(cx,
  cy+rh);
  ctx.stroke();
  ctx.setLineDash([]);
  for(let i=0;i<6;i++){
    const yy=cy-rh/2+(i+1)*rh/8;
    const ww=rw*(.24+i*.12);
    ctx.fillStyle='#f2e9d1';
    ctx.fillRect(cx-ww/2,
    yy,
    ww*.12,
    Math.max(2,
    k*8))
  }
  for(let side of [-1,
  1])for(let i=0;i<9;i++){
    const yy=cy-rh/2+i*rh/8;
    ctx.fillStyle=i%2?'#ff5050':'#fff3bc';
    ctx.beginPath();
    ctx.arc(cx+side*(rw*.42+i*rw*.04),
    yy,
    1+k*2,
    0,
    Math.PI*2);
    ctx.fill()
  }
  ctx.restore();
  text(ctx,
  'RUNWAY 09',
  cx,
  cy-rh/2-12-k*4,
  12+k*4,
  '#fff4d2',
  'center',
  700)
}
function drawWorldObjects(ctx,
game,
t){
  const {
    world:w,
    plane:p
  }
  =game;
  let shown=0;
  for(const ring of w.rings){
    if(ring.passed||shown>=3)continue;
    const q=projectObject(ring,
    p);
    if(q.dz<80||q.dz>6200||q.x<-400||q.x>1680)continue;
    drawRing(ctx,
    q,
    ring,
    t,
    shown);shown++
  }
  for(const s of w.stars){
    if(s.taken)continue;
    const q=projectObject(s,
    p);
    if(q.dz<20||q.dz>3800)continue;
    const r=clamp(q.scale*42,
    3,
    23);
    ctx.save();
    ctx.translate(q.x,
    q.y+Math.sin(t*3+s.phase)*r*.12);
    ctx.rotate(t*1.2+s.phase);
    starPath(ctx,
    r);
    ctx.fillStyle='#a4f8ff';
    ctx.shadowColor='#56eaff';
    ctx.shadowBlur=r*1.5;
    ctx.fill();
    ctx.restore()
  }
  for(const h of w.hazards){
    if(h.hit)continue;
    const q=projectObject(h,
    p);
    if(q.dz<60||q.dz>4600)continue;
    drawStorm(ctx,
    q,
    h,
    t)
  }
  const ring=w.rings.find(r=>!r.passed);
  if(ring){
    const q=projectObject(ring,
    p);
    if(q.x<100||q.x>1180||q.y<55||q.y>620){
      ctx.save();
      ctx.translate(clamp(q.x,
      60,
      1220),
      clamp(q.y,
      60,
      640));
      ctx.rotate(Math.atan2(q.y-360,
      q.x-640));
      path(ctx,
      [[16,
      0],
      [-9,
      -9],
      [-4,
      0],
      [-9,
      9]],
      '#ffe08b');
      ctx.restore()
    }
    
  }
  
}
function drawRing(ctx,
q,
r,
t,index=0){
  const raw=clamp(q.radius,
  4,
  340),
  fade=index===0?clamp(1-(q.dz-850)/4900,.25,1):clamp(1-(q.dz-500)/2200,.035,.42),
  rad=raw*(index===0?1:.68),
  pulse=1+Math.sin(t*3+r.phase)*.035;
  if(rad<5)return;
  ctx.save();
  ctx.globalAlpha=fade;
  ctx.translate(q.x,
  q.y);
  ctx.scale(pulse,
  1);
  ctx.shadowColor='#ffc955';
  ctx.shadowBlur=clamp(rad*.23,
  5,
  40);
  ctx.lineWidth=clamp(rad*.105,
  2,
  19);
  ctx.strokeStyle='#ffcb58';
  ctx.beginPath();
  ctx.ellipse(0,
  0,
  rad,
  rad*.94,
  0,
  0,
  Math.PI*2);
  ctx.stroke();
  ctx.shadowBlur=0;
  ctx.lineWidth=Math.max(1,
  rad*.018);
  ctx.strokeStyle='#fff4b2';
  ctx.beginPath();
  ctx.ellipse(0,
  0,
  rad*.88,
  rad*.83,
  0,
  Math.PI*1.05,
  Math.PI*1.88);
  ctx.stroke();
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6+t*.25,
    rx=Math.cos(a)*rad,
    ry=Math.sin(a)*rad*.94;
    ctx.strokeStyle='#fff0a9';
    ctx.lineWidth=clamp(rad*.025,
    1,
    4);
    ctx.beginPath();
    ctx.moveTo(rx,
    ry);
    ctx.lineTo(rx-Math.cos(a)*rad*.09,
    ry-Math.sin(a)*rad*.07);
    ctx.stroke()
  }
  ctx.restore()
}
function starPath(ctx,
r){
  ctx.beginPath();
  for(let i=0;i<10;i++){
    const a=-Math.PI/2+i*Math.PI/5,
    rr=i%2?r*.42:r;
    ctx.lineTo(Math.cos(a)*rr,
    Math.sin(a)*rr)
  }
  ctx.closePath()
}
function drawStorm(ctx,q,h,t){
  const r=clamp(q.radius,16,112),cx=q.x,cy=clamp(q.y,220,430);
  ctx.save();ctx.translate(cx,cy);ctx.scale(1,.78);
  // Compact vertical thunderhead: merged tower puffs over a shaded rain base.
  const halo=ctx.createRadialGradient(0,-r*.22,2,0,0,r*1.25);
  halo.addColorStop(0,'#bed6f31c');halo.addColorStop(1,'#bed6f300');ctx.fillStyle=halo;ctx.fillRect(-r*1.4,-r*1.35,r*2.8,r*2.7);
  ctx.beginPath();ctx.moveTo(-r*.92,r*.08);ctx.bezierCurveTo(-r*1.06,-r*.16,-r*.74,-r*.37,-r*.43,-r*.31);
  ctx.bezierCurveTo(-r*.47,-r*.77,-r*.08,-r*.96,r*.12,-r*.63);
  ctx.bezierCurveTo(r*.31,-r*.95,r*.72,-r*.71,r*.64,-r*.34);
  ctx.bezierCurveTo(r*1.02,-r*.35,r*1.06,-r*.05,r*.82,r*.12);
  ctx.quadraticCurveTo(0,r*.29,-r*.92,r*.08);ctx.closePath();
  const cloud=ctx.createLinearGradient(0,-r,0,r*.3);cloud.addColorStop(0,'#8ca2bd');cloud.addColorStop(.38,'#536681');cloud.addColorStop(.74,'#303d56');cloud.addColorStop(1,'#172338');
  ctx.fillStyle=cloud;ctx.shadowColor='#263450';ctx.shadowBlur=r*.22;ctx.fill();ctx.shadowBlur=0;
  ctx.fillStyle='#111b2ddd';ctx.beginPath();ctx.ellipse(0,r*.06,r*.78,r*.22,0,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#d1e7f057';ctx.lineWidth=Math.max(1,r*.025);ctx.beginPath();ctx.moveTo(-r*.62,-r*.27);ctx.quadraticCurveTo(-r*.4,-r*.53,-r*.16,-r*.42);ctx.quadraticCurveTo(r*.13,-r*.76,r*.31,-r*.43);ctx.quadraticCurveTo(r*.58,-r*.55,r*.72,-r*.25);ctx.stroke();
  if(Math.sin(t*9+h.flicker)>.72){ctx.strokeStyle='#d5f1ff';ctx.lineWidth=Math.max(1,r*.035);ctx.beginPath();ctx.moveTo(r*.13,r*.12);ctx.lineTo(r*.04,r*.42);ctx.lineTo(r*.2,r*.36);ctx.lineTo(-r*.04,r*.88);ctx.stroke()}
  ctx.restore()
}
function drawPlane(ctx,
p,
t,
palette){
  const bob=Math.sin(p.bob)*2.1;
  ctx.save();
  ctx.translate(640,
  485+bob);
  ctx.scale(1.16,1.16);
  ctx.rotate(p.bank*Math.PI/180*.45);
  ctx.scale(1,
  p.roll>.05?Math.max(.25,
  Math.abs(Math.cos(t*9))):1);
  
  // Wingtip vapor follows speed and banks behind the aircraft.
    if(p.speed>165){
    ctx.strokeStyle='#e3f8ff24';
    ctx.lineWidth=5;
    ctx.beginPath();
    ctx.moveTo(-127,
    -5);
    ctx.quadraticCurveTo(-165,
    34,
    -203,
    53);
    ctx.moveTo(127,
    -5);
    ctx.quadraticCurveTo(165,
    34,
    203,
    53);
    ctx.stroke()
  }
  // Shadow and landing gear.
    ctx.fillStyle='#07132142';
  ctx.beginPath();
  ctx.ellipse(8,
  52,
  109,
  18,
  0,
  0,
  Math.PI*2);
  ctx.fill();
  ctx.strokeStyle='#20272b';
  ctx.lineWidth=6;
  ctx.beginPath();
  ctx.moveTo(-24,
  20);
  ctx.lineTo(-37,
  53);
  ctx.moveTo(25,
  20);
  ctx.lineTo(39,
  53);
  ctx.stroke();
  
  // Tailplane and broad wing with lit leading edge.
    path(ctx,
  [[-37,
  14],
  [-82,
  27],
  [-68,
  9],
  [-48,
  2],
  [0,
  1],
  [48,
  2],
  [68,
  9],
  [82,
  27],
  [37,
  14]],
  '#b8c8cb',
  '#f1e5c9',
  2);
  
  const wing=ctx.createLinearGradient(0,
  -20,
  0,
  28);
  wing.addColorStop(0,
  '#e2e4d9');
  wing.addColorStop(.48,
  '#aebdc1');
  wing.addColorStop(1,
  '#677c88');
  path(ctx,
  [[-22,
  -16],
  [-156,
  0],
  [-173,
  12],
  [-142,
  24],
  [-37,
  11],
  [0,
  7],
  [37,
  11],
  [142,
  24],
  [173,
  12],
  [156,
  0],
  [22,
  -16]],
  wing,
  '#e7e5d7',
  2);
  
  path(ctx,
  [[-137,
  7],
  [-94,
  3],
  [-88,
  11],
  [-140,
  18]],
  '#bf4549');
  path(ctx,
  [[137,
  7],
  [94,
  3],
  [88,
  11],
  [140,
  18]],
  '#37866c');
  
  // Roundels.
    for(const x of [-112,
  112]){
    ctx.beginPath();
    ctx.arc(x,
    8,
    8,
    0,
    Math.PI*2);
    ctx.fillStyle='#e7f4e8';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x,
    8,
    4.2,
    0,
    Math.PI*2);
    ctx.fillStyle='#bd5352';
    ctx.fill()
  }
  // Fuselage shading, nose to tail.
    const fus=ctx.createLinearGradient(-25,
  0,
  25,
  0);
  fus.addColorStop(0,
  '#607784');
  fus.addColorStop(.35,
  '#e2e6dc');
  fus.addColorStop(.72,
  '#a9b9bc');
  fus.addColorStop(1,
  '#4d6574');
  path(ctx,
  [[-13,
  31],
  [-19,
  7],
  [-13,
  -18],
  [-8,
  -38],
  [0,
  -48],
  [8,
  -38],
  [13,
  -18],
  [19,
  7],
  [13,
  31],
  [0,
  39]],
  fus,
  '#f1eedc',
  2);
  
  path(ctx,
  [[-13,
  16],
  [-10,
  5],
  [10,
  5],
  [13,
  16],
  [8,
  21],
  [-8,
  21]],
  '#c04e51');
  
  // Canopy with curved blue glass highlight.
    ctx.beginPath();
  ctx.ellipse(0,
  -19,
  10,
  15,
  0,
  0,
  Math.PI*2);
  const glass=ctx.createLinearGradient(-8,
  -32,
  9,
  -7);
  glass.addColorStop(0,
  '#aee8ee');
  glass.addColorStop(.45,
  '#477a91');
  glass.addColorStop(1,
  '#172f45');
  ctx.fillStyle=glass;
  ctx.fill();
  ctx.strokeStyle='#f3f0dc';
  ctx.lineWidth=1.5;
  ctx.stroke();
  ctx.strokeStyle='#e8ffff99';
  ctx.lineWidth=2;
  ctx.beginPath();
  ctx.moveTo(-5,
  -28);
  ctx.quadraticCurveTo(-9,
  -20,
  -5,
  -14);
  ctx.stroke();
  
  // Fin and stripe.
    path(ctx,
  [[-8,
  23],
  [-5,
  1],
  [0,
  -10],
  [5,
  1],
  [8,
  23],
  [0,
  31]],
  '#9eafb2',
  '#eee7d8',
  1.5);
  path(ctx,
  [[-5,
  9],
  [-2,
  4],
  [2,
  4],
  [5,
  9],
  [5,
  13],
  [-5,
  13]],
  '#ba4449');
  
  // Spinning translucent prop disk and twin blades.
    ctx.beginPath();
  ctx.arc(0,
  -48,
  18,
  0,
  Math.PI*2);
  ctx.fillStyle='#ddf5ff18';
  ctx.fill();
  ctx.save();
  ctx.translate(0,
  -48);
  ctx.rotate(t*45);
  ctx.fillStyle='#d8e8e899';
  ctx.beginPath();
  ctx.ellipse(0,
  -11,
  2.4,
  9,
  0,
  0,
  Math.PI*2);
  ctx.ellipse(0,
  11,
  2.4,
  9,
  0,
  0,
  Math.PI*2);
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.arc(0,
  -48,
  3,
  0,
  Math.PI*2);
  ctx.fillStyle='#f6e2a3';
  ctx.fill();
  
  // Navigation lamps and white strobe.
    for(const [x,
  color] of [[-165,
  '#ff554b'],
  [165,
  '#55f3b1']]){
    ctx.shadowColor=color;
    ctx.shadowBlur=13;
    ctx.fillStyle=color;
    ctx.beginPath();
    ctx.arc(x,
    12,
    4,
    0,
    Math.PI*2);
    ctx.fill()
  }
  ctx.shadowBlur=0;
  if(Math.sin(t*10)>0.88){
    ctx.fillStyle='#fff';
    ctx.fillRect(148,
    3,
    5,
    3)
  }
  ctx.restore()
}
function panel(ctx,
x,
y,
w,
h,
title){
  rounded(ctx,
  x,
  y,
  w,
  h,
  12,
  '#061323bd',
  '#a9d8ea3d');
  if(title)text(ctx,
  title,
  x+14,
  y+19,
  10,
  '#9bb9caaa',
  'left',
  700)
}
function drawHud(ctx,
g,
t){
  const p=g.plane,
  w=g.world;
  panel(ctx,
  25,
  22,
  280,
  91,
  'FLIGHT SYSTEMS');
  text(ctx,
  `ALT ${Math.round(p.altitude).toLocaleString()} FT`,
  42,
  70,
  23,
  '#f4fbff',
  'left',
  700);
  text(ctx,
  `VS ${p.verticalSpeed>=0?'+':''}${Math.round(p.verticalSpeed)} FT/M`,
  42,
  96,
  12,
  p.verticalSpeed< -350?'#ffb36c':'#a8d4e5');
  panel(ctx,
  975,
  22,
  280,
  91,
  'NAVIGATION');
  text(ctx,
  `HDG ${String(Math.round(p.heading)).padStart(3,'0')}°`,
  993,
  70,
  23,
  '#f4fbff',
  'left',
  700);
  text(ctx,
  `SPD ${Math.round(p.speed)} KT`,
  993,
  96,
  14,
  '#a8e9d5',
  'left',
  700);
  
  // Compass tape.
    panel(ctx,
  450,
  20,
  380,
  49,
  '');
  rounded(ctx,
  450,
  20,
  380,
  49,
  12,
  '#061323a8',
  '#a9d8ea33');
  for(let i=-5;i<=5;i++){
    const deg=(Math.round(p.heading/10)*10)+i*10,
    x=640+i*34;
    ctx.strokeStyle=i===0?'#ffe39b':'#a6c5d080';
    ctx.lineWidth=i===0?2:1;
    ctx.beginPath();
    ctx.moveTo(x,
    30);
    ctx.lineTo(x,
    38+(i%2?0:5));
    ctx.stroke();
    text(ctx,
    String((deg+360)%360).padStart(3,
    '0'),
    x,
    58,
    9,
    i===0?'#ffe39b':'#c6d8e1',
    'center',
    600)
  }
  text(ctx,
  '▲',
  640,
  18,
  10,
  '#ffd98b',
  'center',
  700);
  
  panel(ctx,
  27,
  594,
  283,
  102,
  'POWER / FUEL');
  text(ctx,
  'THROTTLE',
  43,
  627,
  10,
  '#a9c7d6');
  rounded(ctx,
  130,
  613,
  154,
  13,
  6,
  '#13283a',
  '#496376');
  rounded(ctx,
  132,
  615,
  150*p.throttle,
  9,
  4,
  p.throttle>1?'#ffd16a':'#62d8cf');
  text(ctx,
  `${Math.round(p.throttle*100)}%`,
  286,
  627,
  10,
  '#eaf4f1',
  'right');
  text(ctx,
  'FUEL',
  43,
  660,
  10,
  '#a9c7d6');
  rounded(ctx,
  130,
  646,
  154,
  13,
  6,
  '#13283a',
  '#496376');
  rounded(ctx,
  132,
  648,
  150*p.fuel/100,
  9,
  4,
  p.fuel<25?'#ff6c69':'#9fe6a7');
  text(ctx,
  `${Math.round(p.fuel)}%`,
  286,
  660,
  10,
  '#eaf4f1',
  'right');
  text(ctx,
  'BRAKE  C / CTRL',
  43,
  684,
  9,
  '#829bab');
  
  drawAttitude(ctx,
  p);
  drawRoute(ctx,
  g);
  
  panel(ctx,
  970,
  594,
  285,
  102,
  'COURIER RUN');
  text(ctx,
  `RING ${String(w.ringsHit).padStart(2,'0')} / ${w.rings.length}`,
  988,
  628,
  17,
  '#ffe08b',
  'left',
  700);
  text(ctx,
  `SCORE  ${String(w.score).padStart(6,'0')}`,
  988,
  653,
  13,
  '#eaf5ff',
  'left',
  700);
  text(ctx,
  `TIME  ${formatTime(Math.max(0,g.timeLimit-w.elapsed))}   STARS ${w.starsCollected||0}`,
  988,
  677,
  11,
  '#9dd6e4');
  
  if(p.stall){
    rounded(ctx,
    522,
    99,
    236,
    29,
    8,
    '#5a251de8',
    '#ffb27a');
    text(ctx,
    'STALL · LOWER NOSE / ADD POWER',
    640,
    119,
    11,
    '#ffe1ad',
    'center',
    700)
  }
  if(p.altitude<900){
    text(ctx,
    'TERRAIN · CLIMB',
    640,
    154,
    13,
    '#ff8c78',
    'center',
    700)
  }
  if(g.course.palette==='night'){
    ctx.fillStyle='#72e1c013';
    ctx.fillRect(0,
    0,
    W,
    H);
    
  }
  
}
function drawAttitude(ctx,
p){
  panel(ctx,
  551,
  82,
  178,
  70,
  'ATTITUDE');
  ctx.save();
  ctx.beginPath();
  ctx.arc(640,
  119,
  23,
  0,
  Math.PI*2);
  ctx.clip();
  ctx.translate(640,
  119);
  ctx.rotate(-p.bank*Math.PI/180*.65);
  ctx.fillStyle='#233b52';
  ctx.fillRect(-44,
  -44,
  88,
  44);
  ctx.fillStyle='#9c755c';
  ctx.fillRect(-44,
  0,
  88,
  44);
  ctx.translate(0,
  p.pitch*40);
  ctx.strokeStyle='#e9f2e5';
  ctx.lineWidth=2;
  ctx.beginPath();
  ctx.moveTo(-36,
  0);
  ctx.lineTo(36,
  0);
  ctx.moveTo(-20,
  -9);
  ctx.lineTo(-10,
  -9);
  ctx.moveTo(10,
  -9);
  ctx.lineTo(20,
  -9);
  ctx.moveTo(-20,
  9);
  ctx.lineTo(-10,
  9);
  ctx.moveTo(10,
  9);
  ctx.lineTo(20,
  9);
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle='#c1d7df';
  ctx.lineWidth=2;
  ctx.beginPath();
  ctx.arc(640,
  119,
  23,
  0,
  Math.PI*2);
  ctx.stroke();
  text(ctx,
  '+',
  640,
  123,
  17,
  '#ffe8a8',
  'center',
  700)
}
function drawRoute(ctx,g){
  const x=490,y=642,wid=300,hei=62;
  panel(ctx,x,y,wid,hei,'');
  rounded(ctx,x+8,y+7,wid-16,hei-14,8,'#081923','#31505c');
  ctx.strokeStyle='#4b7076';ctx.setLineDash([3,5]);ctx.beginPath();ctx.moveTo(x+22,y+45);ctx.quadraticCurveTo(x+96,y+19,x+154,y+38);ctx.lineTo(x+266,y+23);ctx.stroke();ctx.setLineDash([]);
  const remaining=g.world.rings.filter(r=>!r.passed);
  remaining.slice(0,7).forEach((r,i)=>{const px=x+34+i*34,py=y+39-Math.sin(i*.7)*10;ctx.beginPath();ctx.arc(px,py,i===0?4:3,0,Math.PI*2);ctx.fillStyle=i===0?'#ffd66f':'#718d91';ctx.fill()});
  ctx.save();ctx.translate(x+21,y+43);ctx.rotate(g.plane.heading*Math.PI/180);path(ctx,[[0,-7],[4,5],[0,3],[-4,5]],'#8ce3ff');ctx.restore();
  text(ctx,`${Math.max(0,Math.round((g.world.runwayZ-g.plane.distance)/100))} HM`,x+wid-13,y+hei-5,9,'#91b5c1','right')
}
function formatTime(s){
  const n=Math.ceil(s);
  return `${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`
}
function drawEffects(ctx,
w){
  for(const p of w.particles){
    ctx.globalAlpha=clamp(p.life/p.max,
    0,
    1);
    ctx.fillStyle=p.color;
    ctx.shadowColor=p.color;
    ctx.shadowBlur=12;
    ctx.beginPath();
    ctx.arc(p.x,
    p.y,
    p.size,
    0,
    Math.PI*2);
    ctx.fill()
  }
  ctx.globalAlpha=1;
  ctx.shadowBlur=0;
  for(const f of w.floaters){
    ctx.globalAlpha=clamp(f.life,
    0,
    1);
    text(ctx,
    f.text,
    f.x,
    f.y,
    17,
    f.color,
    'center',
    700)
  }
  ctx.globalAlpha=1
}
function drawVignette(ctx){
  const g=ctx.createRadialGradient(640,
  360,
  280,
  640,
  360,
  790);
  g.addColorStop(0,
  '#00000000');
  g.addColorStop(1,
  '#03091688');
  ctx.fillStyle=g;
  ctx.fillRect(0,
  0,
  W,
  H);
  
}
function drawOverlay(ctx,
g,
t){
  ctx.fillStyle=g.screen==='title'?'#030a17ee':'#030a17a8';
  ctx.fillRect(0,
  0,
  W,
  H);
  if(g.screen==='title'){
    rounded(ctx,
    75,
    84,
    520,
    566,
    24,
    '#071525db',
    '#c3dfeb36');
    text(ctx,
    'SKYRING',
    109,
    161,
    19,
    '#82d8db',
    'left',
    700);
    text(ctx,
    'COURIER',
    105,
    226,
    61,
    '#f8f2df',
    'left',
    800);
    text(ctx,
    'A FLIGHT THROUGH THE LIGHT',
    110,
    256,
    12,
    '#b7d0da',
    'left',
    600);
    text(ctx,
    'THREE ROUTES · ONE LAST DELIVERY',
    110,
    296,
    11,
    '#f5c977',
    'left',
    700);
    text(ctx,
    'COURSE SELECT',
    110,
    345,
    10,
    '#9bb8c8',
    'left',
    700);
    g.courses.forEach((c,
    i)=>{
      const yy=360+i*44;rounded(ctx,
      106,
      yy,
      408,
      36,
      i===g.courseIndex?9:8,
      i===g.courseIndex?'#1b4654':'#132435',
      i===g.courseIndex?'#86e6d3':'#8ca8b529');text(ctx,
      `${i+1}  ${c.name}`,
      120,
      yy+24,
      14,
      i===g.courseIndex?'#ecffe9':'#c1d2da',
      'left',
      700);text(ctx,
      `${c.rings} RINGS`,
      496,
      yy+23,
      9,
      '#9bb0bd',
      'right',
      600)
    }
    );
    text(ctx,
    'ARROWS / WASD steer · mouse or touch drag',
    110,
    520,
    10,
    '#d2e1e3');
    text(ctx,
    'SHIFT boost · C / CTRL brake · SPACE barrel roll',
    110,
    539,
    10,
    '#d2e1e3');
    text(ctx,
    'P pause · M mute · R restart · ENTER / CLICK launch',
    110,
    558,
    10,
    '#d2e1e3');
    text(ctx,
    'CLICK COURSE OR USE 1–3  ·  DELIVER EVERY RING, THEN LAND',
    110,
    595,
    9,
    '#ffe0a0',
    'left',
    700);
    text(ctx,
    'BEST '+(g.bestScore||0).toLocaleString(),
    110,
    638,
    11,
    '#9fe7d8',
    'left',
    700);
    
  }
  if(g.screen==='paused'){
    panel(ctx,
    410,
    260,
    460,
    190,
    '');
    text(ctx,
    'FLIGHT PAUSED',
    640,
    324,
    28,
    '#f7f1dd',
    'center',
    800);
    text(ctx,
    'P / ESC TO RESUME',
    640,
    367,
    13,
    '#9ed8dc',
    'center',
    700);
    text(ctx,
    'R RESTART · M MUTE',
    640,
    403,
    11,
    '#d8e5e7',
    'center')
  }
  if(g.screen==='crash'||g.screen==='finish'){
    panel(ctx,
    375,
    190,
    530,
    350,
    '');
    const done=g.screen==='finish';
    text(ctx,
    done?'DELIVERY COMPLETE':'FLIGHT ENDED',
    640,
    253,
    12,
    done?'#9ce6d5':'#ff9d8b',
    'center',
    700);
    text(ctx,
    done?g.grade:'SIGNAL LOST',
    640,
    310,
    45,
    '#fff3df',
    'center',
    800);
    text(ctx,
    done?'Runway landing confirmed':'The valley is still waiting for its courier.',
    640,
    348,
    13,
    '#b5cbd3',
    'center');
    text(ctx,
    `SCORE  ${g.world.score.toLocaleString()}`,
    640,
    401,
    18,
    '#ffe09a',
    'center',
    700);
    text(ctx,
    `RINGS ${g.world.ringsHit}/${g.world.rings.length}   ·   TIME ${formatTime(g.world.elapsed)}   ·   NEAR MISSES ${g.world.nearMisses}`,
    640,
    434,
    11,
    '#bed5dc',
    'center');
    text(ctx,
    `MAIL STARS ${g.world.starsCollected||0}   ·   BEST ${g.bestScore.toLocaleString()}`,
    640,
    461,
    11,
    '#9fe7d8',
    'center');
    text(ctx,
    'ENTER / CLICK TO FLY AGAIN   ·   R TO RESTART',
    640,
    505,
    11,
    '#f4d590',
    'center',
    700)
  }
  
}
