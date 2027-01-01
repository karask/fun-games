import test from 'node:test';
import {createSound} from '../audio.mjs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {createClock,sweepCircleRect,paddleBounce,pointerPosition} from '../physics.mjs';
import {arenaFor,fitArena} from '../layout.mjs';
import * as endless from '../endless.mjs';
import {createProgress,count} from '../progress.mjs';
import {WORLDS,LEVELS_PER_WORLD,worldOf} from '../worlds.mjs';
import * as bosses from '../bosses.mjs';
import * as levels from '../levels.mjs';
import {shatter} from '../shards.mjs';
import {brickColor} from '../sprites.mjs';
import {menuMoment} from '../menu-scene.mjs';
import {actionFor,createDrag} from '../controls.mjs';
const source=readFileSync(new URL('../game.js',import.meta.url),'utf8').replace(/^import .*;\n/gm,'');
function game(audioEvents,{box={width:0,height:0},store=new Map()}={}){
 const elements=new Map();
 const el=id=>{if(!elements.has(id))elements.set(id,{textContent:'',style:{setProperty(){}},classList:{add(){},remove(){},toggle(){}},setAttribute(){},focus(){},querySelector(){return this},querySelectorAll(){return [this]},getClientRects(){return [{}]},addEventListener(){},replaceChildren(){},append(){},closest:()=>null,getBoundingClientRect:()=>box,getContext:()=>({setTransform(){}})});return elements.get(id)};
 const c=vm.createContext({createSound:()=>({...createSound({}),play:cue=>audioEvents?.push(cue)}),createClock,sweepCircleRect,paddleBounce,pointerPosition,arenaFor,fitArena,createProgress,count,...endless,actionFor,createDrag,...levels,...bosses,WORLDS,LEVELS_PER_WORLD,worldOf,shatter,brickColor,menuMoment,createScene:()=>({draw(){}}),
  getHighScores:()=>[],isHighScore:()=>false,saveHighScore(){},generateLeaderboardHTML:()=>'',localStorage:{getItem:k=>store.get(k)??null},
  performance:{now:()=>0},requestAnimationFrame:()=>1,cancelAnimationFrame(){},
  window:{localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},devicePixelRatio:1,matchMedia:()=>({matches:false}),addEventListener(type,fn){if(type==='resize')c.onResize=fn}},
  document:{getElementById:el,createElement:()=>el('new'+elements.size),querySelectorAll:()=>[],addEventListener(){}}});
 vm.runInContext(source,c);const run=code=>vm.runInContext(code,c);run('startGame()');return run;
}
test('all 20 layouts contain destructible bricks inside the arena',()=>{
 const run=game();assert.equal(run('LEVEL_DATA.length'),25);assert.equal(run('LEVEL_DATA.filter(l=>l.boss).length'),5);
 assert.equal(run('LEVEL_DATA.every((l,i)=>{const b=buildBricks(i);return b.some(isTarget)&&b.every(x=>x.x>=0&&x.x+x.w<=W&&x.y+x.h<paddle.y)})'),true);
});
test('launch and repeated slow pickups preserve the configured speed',()=>{
 const run=game();run('state.level=14;initLevel(13);applyPowerup("SLOW");applyPowerup("SLOW");launchBalls()');
 assert.ok(Math.abs(run('Math.hypot(balls[0].vx,balls[0].vy)-state.ballSpeed*.7'))<1e-8);
});
test('a fast ball bounces off the first brick on its path',()=>{
 const run=game();run('bricks=[{x:100,y:100,w:70,h:22,type:"strong",hits:2,maxHits:2,score:80}];balls=[makeBall(135,200,-Math.PI/2,200)];advanceBall(balls[0],1)');
 assert.equal(run('bricks[0].hits'),1);assert.ok(run('balls[0].vy')>0);
});
test('through balls damage a strong brick once per crossing',()=>{
 const run=game();run('bricks=[{x:100,y:100,w:70,h:22,type:"strong",hits:2,maxHits:2,score:80}];balls=[makeBall(135,135,-Math.PI/2,6)];balls[0].through=true;for(let i=0;i<12;i++)advanceBall(balls[0],.5)');
 assert.equal(run('bricks[0].hits'),1);
});
test('explosion chains score each brick once and protect steel',()=>{
 const run=game();run('bricks=[{x:100,y:100,w:70,h:22,type:"explosive",hits:1,score:60},{x:175,y:100,w:70,h:22,type:"explosive",hits:1,score:60},{x:250,y:100,w:70,h:22,type:"unbreakable",hits:Infinity,score:0}];damageBrick(bricks[0]);resolveExplosions()');
 assert.equal(run('state.score'),120);assert.equal(run('bricks.length'),1);assert.equal(run('pendingExplosions.length'),0);
});
test('pause freezes timers and clears input without starting another animation loop',()=>{
 const run=game();run('keys.right=true;applyPowerup("WIDE");togglePause();update(60)');
 assert.equal(run('activePowerups.WIDE'),600);assert.equal(run('Object.keys(keys).length'),0);assert.equal(run('state.phase'),'paused');
});
test('magnet releases every attached multiball together',()=>{
 const run=game();run('applyPowerup("MULTI");launchBalls()');assert.equal(run('balls.length'),2);assert.equal(run('balls.every(b=>!b.sticky)'),true);
});
test('a new level discards pending explosions and held input',()=>{
 const run=game();run('pendingExplosions.push(bricks[0]);keys.left=true;initLevel(1)');assert.equal(run('pendingExplosions.length'),0);assert.equal(run('Object.keys(keys).length'),0);
});
test('steel walls do not seal destructible bricks away from a normal ball',()=>{
 const run=game();
 for(let level=0;level<25;level++){
  const bricks=JSON.parse(run(`JSON.stringify(buildBricks(${level}))`));
  const steel=bricks.filter(b=>b.type==='unbreakable');
  const step=4,cols=201,rows=141,visited=new Uint8Array(cols*rows),queue=[];
  const free=(x,y)=>x>=7&&x<=793&&y>=7&&y<=553&&!steel.some(b=>{
   const dx=x-Math.max(b.x,Math.min(b.x+b.w,x)),dy=y-Math.max(b.y,Math.min(b.y+b.h,y));return dx*dx+dy*dy<49;
  });
  const start=130*cols+100;visited[start]=1;queue.push(start);
  for(let i=0;i<queue.length;i++){
   const index=queue[i],cx=index%cols,cy=Math.floor(index/cols);
   for(const [nx,ny] of [[cx-1,cy],[cx+1,cy],[cx,cy-1],[cx,cy+1]]){
    if(nx<0||nx>=cols||ny<0||ny>=rows)continue;const next=ny*cols+nx;
    if(!visited[next]&&free(nx*step,ny*step)){visited[next]=1;queue.push(next)}
   }
  }
  for(const b of bricks.filter(b=>levels.isTarget(b)||b.type==='switch')){
   const reachable=queue.some(i=>{const x=i%cols*step,y=Math.floor(i/cols)*step;
    return x>=b.x-7&&x<=b.x+b.w+7&&y>=b.y-7&&y<=b.y+b.h+7});
   assert.ok(reachable,`Level ${level+1} has a sealed brick at ${b.x},${b.y}`);
  }
 }
});

test('timed boosts expire identically at different display refresh rates',()=>{
 for(const hz of [30,60,144]){
  const run=game();run('applyPowerup("SLOW");applyPowerup("SMALL")');
  run(`for(let i=0;i<${hz*9};i++)clock.advance(1/${hz},update)`);
  assert.equal(run('activePowerups.SLOW'),0);assert.equal(run('activePowerups.SMALL'),0);
  assert.equal(run('balls[0].r'),7);
  assert.ok(Math.abs(run('Math.hypot(balls[0].vx,balls[0].vy)-state.ballSpeed'))<1e-8);
 }
});
test('losing the last ball costs one life and resets boosts for a clean serve',()=>{
 const run=game();run('applyPowerup("THROUGH");applyPowerup("WIDE");balls[0].sticky=false;balls[0].y=600;balls[0].vy=6;update(.5)');
 assert.equal(run('state.lives'),2);assert.equal(run('balls[0].sticky'),true);
 assert.equal(run('activePowerups.THROUGH'),0);assert.equal(run('paddle.w'),110);
});
test('the final brick completes a level before a simultaneous lost ball',()=>{
 const run=game();run('bricks=[];balls[0].sticky=false;balls[0].y=600;update(.5)');
 assert.equal(run('state.phase'),'levelclear');assert.equal(run('state.lives'),3);
});

test('launches, brick destruction and lost lives trigger the corresponding sounds',()=>{
 const events=[],run=game(events);
 run('launchBalls();damageBrick(bricks[bricks.length-1]);balls[0].y=600;balls[0].vy=6;update(.5)');
 assert.ok(events.includes('launch'));assert.ok(events.includes('brick'));assert.ok(events.includes('lost'));
});

const phone={box:{width:396,height:640}};
test('an upright screen gets a tall arena with every level clear of the paddle',()=>{
 const run=game(null,phone);assert.ok(run('H')>1200);assert.ok(run('BRICK_H')>35);
 assert.ok(run('LEVEL_DATA.every((_,i)=>buildBricks(i).every(b=>b.y+b.h<H*.5))'));
 assert.ok(run('state.ballSpeed')>LEVEL_ONE_SPEED*1.4);
});
const LEVEL_ONE_SPEED=6;
test('turning the phone keeps the run, rescales it and pauses',()=>{
 const spec={box:{width:396,height:640}};const run=game(null,spec);
 run('launchBalls();applyPowerup("WIDE");applyPowerup("SMALL");bricks.splice(0,5)');
 spec.box.width=560;spec.box.height=340;run('onResize()');
 assert.equal(run('H'),560);assert.equal(run('state.phase'),'paused');assert.equal(run('bricks.length'),25);
 assert.equal(run('bricks.every(b=>b.y===60+b.row*27&&b.h===22)'),true);
 assert.equal(run('paddle.w'),160);assert.ok(run('Math.abs(balls[0].r-4)')<1e-9);
 assert.ok(Math.abs(run('Math.hypot(balls[0].vx,balls[0].vy)')-6)<1e-9);
 assert.ok(run('balls[0].y+balls[0].r<paddle.y'));
});
test('a game started after turning the phone on the menu is not paused',()=>{
 const spec={box:{width:396,height:640}};const run=game(null,spec);
 run('showStartScreen()');spec.box.width=560;spec.box.height=340;run('startGame()');
 assert.equal(run('H'),560);assert.equal(run('state.phase'),'playing');
});
test('a blast reaches the same bricks in both arena shapes',()=>{
 const left=opts=>{const run=game(null,opts);run('Math.random=()=>.99;state.level=4;initLevel(3);damageBrick(bricks.find(b=>b.type==="explosive"));resolveExplosions()');return run('bricks.map(b=>b.row+":"+Math.round(b.x)+":"+b.hits).join()')};
 assert.equal(left(),left(phone));
});
test('the last bricks attract a ball that can see them, but not through steel',()=>{
 const setup='startingBricks=30;bricks=[{x:500,y:100,w:70,h:22,type:"basic",hits:1,maxHits:1,colIdx:0,score:10,row:0}];balls=[makeBall(400,450,-Math.PI/2,6)];';
 const run=game();run(setup+'for(let i=0;i<20;i++)update(.5)');
 assert.ok(run('balls[0].vx')>.3);assert.ok(Math.abs(run('Math.hypot(balls[0].vx,balls[0].vy)')-6)<1e-9);
 run(setup+'bricks.push({x:0,y:200,w:800,h:22,type:"unbreakable",hits:Infinity,row:3,col:0});balls[0]=makeBall(400,450,-Math.PI/2,6);for(let i=0;i<20;i++)update(.5)');
 assert.ok(Math.abs(run('balls[0].vx'))<1e-9);
});
test('lightning ends a stall, and never counts time before a launch',()=>{
 const run=game();run('initLevel(0);for(let i=0;i<5000;i++)update(.5)');
 assert.equal(run('countBreakable()'),30);
 run('balls=[makeBall(400,400,0,.0001)];stallTime=STRIKE_AFTER-1;update(.5)');assert.equal(run('countBreakable()'),30);
 run('update(.5)');assert.equal(run('countBreakable()'),29);assert.equal(run('strikes.length'),1);
});
test('a run is saved per level and can be continued after a reload',()=>{
 const store=new Map();let run=game(null,{store});
 run('state.score=420;state.lives=2;bricks=[];update(.5)');assert.equal(run('state.phase'),'levelclear');
 run=game(null,{store});   // The harness starts a new game, which replaces the run but not the open levels.
 assert.equal(run('progress.unlocked'),2);assert.equal(run('progress.run.level'),1);
 run('state.score=50;state.lives=2;bricks=[];update(.5);window.continueGame()');
 assert.equal(run('state.level'),2);assert.equal(run('state.score'),50);assert.equal(run('state.lives'),2);
 run('state.lives=1;balls[0].sticky=false;balls[0].y=H+99;update(.5)');
 assert.equal(run('state.phase'),'gameover');assert.equal(run('progress.run'),null);assert.equal(run('progress.unlocked'),2);
});
test('damaged or missing saves start fresh',()=>{
 for(const value of [null,'{','[]','{"unlocked":99,"run":{"level":"x"}}']){
  const p=createProgress({getItem:()=>value},20,3);assert.equal(p.unlocked,1);assert.equal(p.run,null);
 }
 const blocked=createProgress({getItem(){throw Error()},setItem(){throw Error()}},20,3);blocked.startLevel(3,10,2);assert.equal(blocked.unlocked,3);
});
test('keys work by position on a Greek keyboard',()=>{
 assert.equal(actionFor({key:'δ',code:'KeyD'}),'right');assert.equal(actionFor({key:'α',code:'KeyA'}),'left');
 assert.equal(actionFor({key:'π',code:'KeyP'}),'pause');assert.equal(actionFor({key:'d',code:''}),'right');
 assert.equal(actionFor({key:'d',code:'KeyD',ctrlKey:true}),null);
});
test('a finger drags by distance, and a short touch or a second finger is a tap',()=>{
 const d=createDrag();assert.equal(d.down(1,300,700,0),null);assert.equal(d.move(1,320,700,2),50);
 assert.equal(d.down(2,10,10,5),'tap');assert.equal(d.move(2,90,10,2),0);assert.equal(d.up(1,100),null);assert.equal(d.held,false);
 d.down(3,0,0,0);assert.equal(d.up(3,100),'tap');d.down(4,0,0,0);assert.equal(d.up(4,900),null);
});
test('the arena fits inside the space it is given',()=>{
 for(const [w,h] of [[396,640],[560,340],[1890,830],[768,850],[300,300]]){
  const a=arenaFor(w,h),f=fitArena(w,h,a.height);assert.ok(f.width<=w&&f.height<=h);assert.ok(f.width>=w*.98||f.height>=h*.98);
 }
});

test('five worlds cover 20 levels and five bosses, with a full set of colors',()=>{
 assert.equal(WORLDS.length*LEVELS_PER_WORLD,25);
 assert.deepEqual([1,5,6,10,11,16,21,25].map(l=>WORLDS.indexOf(worldOf(l))),[0,0,1,1,2,3,4,4]);
 for(const w of WORLDS){assert.equal(new Set(w.colors).size,7);for(const c of [...w.colors,w.accent,w.second,w.deep])assert.match(c,/^#[0-9a-f]{6}$/);}
});
test('broken glass stays within its limit and fades away',()=>{
 const run=game();run('initLevel(3);for(const b of bricks)damageBrick(b);resolveExplosions()');
 const count=run('shards.length');assert.ok(count>100&&count<=170,String(count));
 run('bricks=buildBricks(0);balls[0].sticky=true;for(let i=0;i<300;i++)update(.5)');assert.equal(run('shards.length'),0);assert.equal(run('shake'),0);
 assert.equal(shatter({x:0,y:0,w:70,h:22},'#ffffff',null,11,-5).length,0);
});

test('a slow device lowers the sharpness step by step, a fast one keeps it',()=>{
 const run=game();run('for(let i=0;i<600;i++)watchSpeed(1/60)');assert.equal(run('sharpness'),2);
 run('for(let i=0;i<120;i++)watchSpeed(1/25)');assert.equal(run('sharpness'),1.5);
 run('for(let i=0;i<900;i++)watchSpeed(1/25)');assert.equal(run('sharpness'),1);
});

test('layouts are well formed, sliding rows have room and portals come in pairs',()=>{
 for(const [i,l] of levels.LEVEL_DATA.entries()){
  const at=`level ${i+1}`;assert.ok(l.name,at);assert.ok(l.rows.length<=levels.MAX_ROWS,at);
  for(const row of l.rows)assert.match(row,/^[.1-7suxrgwAB]{10}$/,at);
  for(const [row,[span]] of Object.entries(l.slides)){const used=[...l.rows[row]].map((m,c)=>m==='.'?-1:c).filter(c=>c>=0);assert.ok(used[0]>=span&&used.at(-1)+span<=9,`${at} row ${row}`);assert.ok(!/[AB]/.test(l.rows[row]),at);}
  const all=l.rows.join('');for(const mark of 'AB')assert.ok([0,2].includes(all.split(mark).length-1),at);
  if(all.includes('g'))assert.ok(all.includes('w'),at);
 }
 const d=levels.LEVEL_DATA;assert.ok(d.every((l,i)=>!i||l.boss||l.ballSpeed>d[i-1].ballSpeed&&l.paddleW<d[i-1].paddleW));
});
const B=(x,y,type,extra='')=>`{x:${x},baseX:${x},y:${y},w:70,h:22,row:0,col:0,type:"${type}",hits:${['gate','switch','unbreakable'].includes(type)?'Infinity':1},maxHits:1,colIdx:0,score:10,${extra}}`;
test('a switch opens the gates for a while, and a gate closing on a ball lets it out',()=>{
 const run=game();run(`bricks=[${B(100,100,'gate')},${B(400,100,'switch')},${B(700,300,'basic')}];balls=[makeBall(435,200,-Math.PI/2,200)];advanceBall(balls[0],1)`);
 assert.equal(run('bricks[0].open'),true);assert.ok(run('balls[0].vy')>0);
 run('balls=[makeBall(135,200,-Math.PI/2,150)];advanceBall(balls[0],1)');assert.equal(run('balls[0].y'),50);
 run('balls=[makeBall(135,111,-Math.PI/2,.001)];gateTime=.5;moveLevel(.5)');
 assert.equal(run('bricks[0].open'),false);assert.equal(run('balls[0].contacts.has(bricks[0])'),true);
 run('balls[0].vy=-60;advanceBall(balls[0],1)');assert.equal(run('balls[0].y'),51);
});
test('living bricks grow back, pay once and do not hold up the level',()=>{
 const run=game();run(`bricks=[${B(100,100,'living')},${B(400,100,'basic')}];damageBrick(bricks[0]);resolveExplosions()`);
 assert.equal(run('state.score'),10);assert.equal(run('bricks.length'),2);assert.equal(run('bricks[0].hits'),0);
 run('balls=[];moveLevel(REGROW_TIME)');assert.equal(run('bricks[0].hits'),1);run('damageBrick(bricks[0])');assert.equal(run('state.score'),10);
 run('balls=[makeBall(400,400,0,1)];damageBrick(bricks[1]);update(.5)');assert.equal(run('state.phase'),'levelclear');
});
test('a moving brick that runs into a ball is hit and pushes the ball clear',()=>{
 const run=game();run(`bricks=[${B(300,100,'strong','slide:[1,6,0]')},${B(700,300,'basic')}];bricks[0].hits=bricks[0].maxHits=2;balls=[makeBall(380,111,-Math.PI/2,.01)];for(let i=0;i<120;i++)moveLevel(.5)`);
 assert.equal(run('bricks[0].hits'),1);assert.ok(run('balls[0].x-bricks[0].x')>=77||run('balls[0].contacts.size')===1);
});
test('a portal carries the ball to its twin once, keeping its course',()=>{
 const run=game();run('state.level=16;initLevel(15);const [p,q]=portals;balls=[makeBall(q.x,q.y+q.r-1,-Math.PI/2,6)];usePortals(balls[0])');
 assert.equal(run('balls[0].x===portals[0].x&&balls[0].y===portals[0].y'),true);assert.equal(run('balls[0].vy'),-6);
 run('usePortals(balls[0])');assert.equal(run('balls[0].y===portals[0].y'),true);
});

test('portals let a ball go after a few trips, until the paddle returns it',()=>{
 const run=game();run('state.level=16;initLevel(15);balls=[makeBall(0,0,-Math.PI/2,6)];var b=balls[0];for(let i=0;i<9;i++){b.portal=null;b.x=portals[1].x;b.y=portals[1].y;usePortals(b)}');
 assert.equal(run('b.trips'),4);assert.equal(run('b.y===portals[1].y'),true);assert.ok(Math.abs(run('Math.hypot(b.vx,b.vy)')-6)<1e-9);
 run('b.x=paddle.x;b.y=paddle.y-40;b.vx=0;b.vy=6;for(let i=0;i<20&&b.vy>0;i++)advanceBall(b,1)');assert.equal(run('b.trips'),0);
});

const boss=(stage,opts)=>{const run=game(null,opts);run(`state.level=${stage};initLevel(${stage-1});Math.random=()=>.5`);return run;};
test('every world ends with its own boss, clear of the walls and the paddle in both shapes',()=>{
 assert.deepEqual([5,10,15,20,25].map(l=>levels.LEVEL_DATA[l-1].boss),Object.keys(bosses.BOSSES));
 for(const opts of [undefined,phone])for(const l of [5,10,15,20,25]){
  const run=boss(l,opts);run('balls[0].sticky=true;bricks=[]');
  for(let i=0;i<200;i++){run('for(let k=0;k<20;k++)moveBoss(.5)');for(const p of bosses.bossParts(JSON.parse(run('JSON.stringify(boss,(k,v)=>v===Infinity?9e9:v)'))))assert.ok(p.x-p.r>0&&p.x+p.r<800&&p.y-p.r>-20&&p.y+p.r<run('paddle.y')-120,`${l} ${JSON.stringify(p)}`);}
  assert.equal(run('shots.length'),0,'no attack before the launch');
 }
});
test('a ball hurts the boss once per touch, and beating it clears the level',()=>{
 const run=boss(5);run('bricks=[];balls=[makeBall(boss.x,boss.y+80,-Math.PI/2,6)];for(let i=0;i<30;i++){balls[0].y-=3;bounceOffBoss(balls[0],.5);if(balls[0].vy>0)break}');
 assert.equal(run('boss.hp'),11);assert.ok(run('balls[0].vy')>0);assert.equal(run('state.score'),50);
 run('hitBoss(99,null,0,0);balls=[makeBall(400,400,-1,1)]');assert.equal(run('state.score'),1100);assert.equal(run('state.phase'),'playing');
 run('for(let i=0;i<400&&state.phase==="playing";i++)update(.5)');assert.equal(run('state.phase'),'levelclear');assert.equal(run('progress.run.level'),6);
});
test('guards and a closed eye protect the boss, and ice shards freeze back',()=>{
 let b=bosses.createBoss('cryo');const part={guard:b.guards[0]};assert.equal(bosses.hurtBoss(b,1,part),false);bosses.hurtBoss(b,1,part);assert.equal(b.guards[0].hits,0);assert.equal(b.hp,b.maxHp);
 bosses.updateBoss(b,700,{arena:{ui:1,height:560,speed:1},live:false,paddleX:0});assert.equal(b.guards[0].hits,2);
 b=bosses.createBoss('kraken');b.open=0;assert.equal(bosses.hurtBoss(b,1,null),false);b.open=1;assert.equal(bosses.hurtBoss(b,1,null),true);
});
test('a shot shrinks the paddle for a while, and a ball can destroy it',()=>{
 const run=boss(5);run('shots=[{kind:"drone",x:paddle.x,y:paddle.y-12,vx:0,vy:2,r:9}];balls[0].sticky=true;balls[0].y=100;moveShots(.5)');
 assert.ok(run('paddle.w')<run('basePaddleWidth()')*.7);assert.equal(run('state.lives'),3);assert.equal(run('shots.length'),0);
 run('moveShots(JAM_TIME)');assert.equal(run('paddle.w'),run('basePaddleWidth()'));
 run('balls=[makeBall(200,300,0,1)];shots=[{kind:"drone",x:205,y:300,vx:0,vy:0,r:9}];moveShots(.5)');assert.equal(run('shots.length'),0);assert.equal(run('jam'),0);
});
test('shield saves balls, fire spreads, rockets find a brick',()=>{
 const run=game();run('applyPowerup("SHIELD");balls=[makeBall(100,H-20,Math.PI/2,6)];for(let i=0;i<10;i++)update(.5)');
 assert.equal(run('state.lives'),3);assert.ok(run('balls[0].vy')<0);
 run('initLevel(0);Math.random=()=>.99;applyPowerup("FIRE");damageBrick(bricks.find(b=>b.row===2&&b.col===4),balls[0]);resolveExplosions()');assert.ok(run('bricks.length')<=26,String(run('bricks.length')));
 run('initLevel(0);applyPowerup("ROCKET");for(let i=0;i<400;i++){moveRockets(.5);resolveExplosions()}');assert.ok(run('bricks.length')<30);
});
test('saves from before the bosses keep their place',()=>{
 const old={neon_breakout_progress:'{"unlocked":9,"run":{"level":6,"score":70,"lives":2}}'};
 const p=createProgress({getItem:k=>old[k]??null,setItem(){}},25,3);assert.equal(p.unlocked,11);assert.deepEqual(p.run,{level:7,score:70,lives:2});
});

test('combos raise the points and end when a ball returns without a hit',()=>{
 const run=game();run('for(let i=0;i<8;i++)earn(10,100,100)');assert.equal(run('state.score'),90);assert.equal(run('multiplier()'),2);
 const back=scored=>run(`balls=[makeBall(paddle.x,paddle.y-20,Math.PI/2,6)];balls[0].scored=${scored};for(let i=0;i<8;i++)advanceBall(balls[0],.5)`);
 back(true);assert.equal(run('state.combo'),8);assert.equal(run('balls[0].scored'),false);
 back(false);assert.equal(run('state.combo'),0);
 run('for(let i=0;i<99;i++)earn(0,0,0)');assert.equal(run('multiplier()'),5);
});
test('stars are kept one by one, and an earlier level leaves the saved run alone',()=>{
 const store=new Map(),run=game(null,{store});
 run('startGame(3,500,2);state.score+=goalOf(3);state.lostLife=true;showLevelClear()');assert.equal(run('progress.starsOf(3)'),5);assert.equal(run('progress.run.level'),4);
 run('startGame(2,0,3,{replay:true});state.lives=1;saveLives();showLevelClear()');assert.equal(run('progress.starsOf(2)'),3);assert.equal(run('progress.run.level'),4);assert.equal(run('progress.run.lives'),2);
 run('startGame(3,0,3,{replay:true});showLevelClear()');assert.equal(run('progress.starsOf(3)'),7);assert.equal(run('progress.stars'),5);
 const score=run('progress.run.score');run('nextLevel()');assert.equal(run('state.level'),4);assert.equal(run('state.score'),score);assert.equal(run('state.replay'),false);
 const again=createProgress({getItem:k=>store.get(k),setItem(){}},25,3);assert.equal(again.stars,5);
});
test('every endless wave is the same for the same seed, fits the arena and can be cleared',()=>{
 for(let seed=1;seed<=60;seed++)for(let w=1;w<=50;w++){
  const d=endless.waveData(w,seed),rows=d.rows;assert.ok(rows.length<=levels.MAX_ROWS&&rows.every(r=>r.length===10),`${seed} ${w}`);
  assert.equal(!!d.boss,w%5===0);if(!d.boss)assert.ok(rows.join('').match(/[1-7sx]/g).length>=18);
  const u=rows.flatMap((r,y)=>[...r].flatMap((m,x)=>m==='u'?[[x,y]]:[]));
  assert.ok(u.every(([x,y],i)=>u.every(([a,b],j)=>i===j||Math.max(Math.abs(a-x),Math.abs(b-y))>1)),'steel apart');
  for(const [y,[span]] of Object.entries(d.slides))assert.ok(rows[y].search(/[^.]/)>=span);
 }
 const first=JSON.stringify(endless.waveData(7,42));for(let i=1;i<20;i++)endless.waveData(i,9);assert.equal(JSON.stringify(endless.waveData(7,42)),first);
});
test('an endless run goes on by itself, is saved, and ends with its best wave kept',()=>{
 const store=new Map(),run=game(null,{store});run('startGame(8,70,2)');
 run('startEndless();bricks=[];balls[0].sticky=false;state.combo=9;update(.5)');assert.equal(run('state.level'),2);assert.equal(run('state.phase'),'playing');assert.equal(run('state.combo'),9);assert.equal(run('progress.endless.run.wave'),2);
 run('state.level=5;initLevel(4);state.lives=1;boss.hp=1;hitBoss(1,null,0,0);for(let i=0;i<400&&state.level===5;i++)update(.5)');assert.equal(run('state.level'),6);assert.equal(run('state.lives'),2);
 const seed=run('state.endless');run('showStartScreen();startEndless()');assert.equal(run('state.level'),6);assert.equal(run('state.endless'),seed);
 run('showGameOver()');assert.equal(run('progress.endless.run'),null);assert.equal(run('progress.endless.best'),6);
 assert.equal(run('progress.run.level'),8,'the normal run is untouched');assert.equal(run('progress.unlocked'),8);
});
