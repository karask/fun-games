import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { COLORS } from '../art.mjs';
import { SECTORS, sectorOf } from '../scenery.mjs';
import * as foes from '../enemies.mjs';
import * as career from '../progress.mjs';
import { SECTOR_SONGS } from '../sound.mjs';
import * as gear from '../upgrades.mjs';
import * as physics from '../physics.mjs';
const source = readFileSync(new URL('../game.js', import.meta.url),'utf8').replace(/^import .*;\n/gm,'');
function game(qualifies = false, touch = false) {
    const elements = new Map(); const events = new Map();
    const context = vm.createContext({...physics,...foes,...gear,...career,SECTOR_SONGS,makeSound:()=>new Proxy({},{get:()=>()=>{}}),drawHangarShip(){},drawUpgradeIcon(){},drawBuild(){},COLORS,SECTORS,sectorOf,drawArena(){},drawHero(){},
        generateLeaderboardHTML:()=>'',isHighScore:()=>qualifies,saveHighScore(){},
        performance:{now:()=>0},requestAnimationFrame:()=>1,cancelAnimationFrame(){},
        window:{devicePixelRatio:1,matchMedia:query=>({matches:touch&&query.includes('coarse')}),addEventListener:(name,cb)=>events.set(name,cb)},
        document:{getElementById(id){
            if(!elements.has(id))elements.set(id,{style:{setProperty(){}},dataset:{},hidden:false,textContent:'',value:0,
                focus(){},setAttribute(){},setPointerCapture(){},getBoundingClientRect:()=>({left:0,top:0}),
                addEventListener:(name,cb)=>events.set(id+':'+name,cb),getContext:()=>({setTransform(){},fillRect(){}})});
            return elements.get(id);
        },querySelector:()=>({focus(){}}),addEventListener(){}}
    });
    vm.runInContext(source,context);
    const run = code=>vm.runInContext(code,context);
    run('startGame(); enemySpawnTimer=999');
    return {run,events,elements};
}
const enemy = `{x:400,y:300,size:18,speed:0,damage:15,health:60,maxHealth:60,scoreValue:10,color:'#f00',spawnTime:0,hitFlash:0,rotation:0,rotSpeed:0}`;
test('overlapping enemies cause only one hit during recovery',()=>{
    const {run}=game();run(`enemies=[${enemy},${enemy}];update(1/120)`);
    assert.equal(run('player.health'),85); assert.equal(run('enemies.length'),1);
    run('update(1/120)');assert.equal(run('player.health'),85);
});
test('dash avoids contact and cannot be retriggered during cooldown',()=>{
    const {run}=game();run(`enemies=[${enemy}];dash();update(1/120)`);
    assert.equal(run('player.health'),100);assert.ok(run('player.x')>400);
    const remaining=run('player.dashCooldown');run('dash()');assert.equal(run('player.dashCooldown'),remaining);
});
test('fast bullets crossing an enemy register a hit',()=>{
    const {run}=game();run(`enemies=[{...${enemy},x:500}];bullets=[{x:450,y:300,dx:1,dy:0,speed:12000,size:4,damage:25}];update(1/120)`);
    assert.equal(run('enemies[0].health'),35);assert.equal(run('bullets.length'),0);
});
test('pause and window blur freeze time and clear held keys',()=>{
    const {run,events}=game();run('keys.KeyD=true;keys.Space=true');events.get('blur')();
    assert.equal(run('paused'),true);assert.equal(run('keys.Space'),false);
    run('gameLoop(5000)');assert.equal(run('elapsed'),0);assert.equal(run('player.x'),400);
    run('setPaused(false);gameLoop(16)');assert.ok(run('elapsed')<.02);
});
test('fatal hit stops the update before a pickup can revive the player',()=>{
    const {run}=game();run(`player.health=10;enemies=[${enemy}];powerups=[{x:400,y:300,size:10,type:'health',life:10}];update(1/120)`);
    assert.equal(run('gameOver'),true);assert.equal(run('player.health'),0);
});
test('new runs reset dash, protection, movement and held keys',()=>{
    const {run}=game();run('keys.KeyD=true;dash();update(.01);startGame()');
    assert.equal(run('player.vx'),0);assert.equal(run('player.invulnerable'),0);
    assert.equal(run('player.dashCooldown'),0);assert.equal(run('keys.KeyD'),false);
});
test('returning to menu clears game-over state for keyboard start',()=>{
    const {run}=game();run('triggerGameOver();showMenu()');
    assert.equal(run('gameOver'),false);assert.equal(run('gameStarted'),false);
});

test('qualifying scores can be skipped to reveal replay without saving',()=>{
    const {run,elements}=game(true);run('score=100;triggerGameOver()');
    assert.equal(elements.get('retry-btn').hidden,true);
    assert.equal(elements.get('hs-input-section').style.display,'flex');
    run('showPostGameLeaderboard()');
    assert.equal(elements.get('retry-btn').hidden,false);
    assert.equal(elements.get('hs-input-section').style.display,'none');
});

const press = (events,code,extra={})=>{let prevented=false;
    events.get('keydown')({code,key:'',target:{matches:()=>false},preventDefault(){prevented=true},...extra});return prevented};
test('WASD moves the player with a Greek keyboard layout',()=>{
    const {run,events}=game();press(events,'KeyD',{key:'δ'});run('update(1/120)');
    assert.ok(run('player.x')>400);
    events.get('keyup')({code:'KeyD',key:'δ'});assert.equal(run('keys.KeyD'),false);
});
test('auto-aim ignores enemies that are still spawning',()=>{
    const {run}=game();run(`enemies=[{...${enemy},x:420,spawnTime:.5},{...${enemy},x:400,y:100}];shoot()`);
    assert.ok(run('bullets[0].dy')<-.99);
});
test('touch drags steer, fire by themselves and stop on release',()=>{
    const {run,events}=game(false,true);
    const touch=(name,x,y)=>events.get('gameCanvas:'+name)({pointerType:'touch',pointerId:1,clientX:x,clientY:y,preventDefault(){}});
    run('update(1/120)');assert.equal(run('bullets.length'),0);
    run(`enemies=[{...${enemy},x:100}]`);
    touch('pointerdown',200,400);touch('pointermove',260,400);run('update(1/120)');
    assert.ok(run('player.vx')>0);assert.equal(run('bullets.length'),1);
    touch('pointerup',260,400);assert.equal(run('stick'),null);
});
test('the mouse button fires at the cursor, not the closest enemy',()=>{
    const {run,events}=game();run(`enemies=[{...${enemy},x:100}]`);
    events.get('gameCanvas:mousedown')({button:0,clientX:400,clientY:600,preventDefault(){}});run('update(1/120)');
    assert.ok(run('bullets[0].dy')>.99);
    events.get('mouseup')({button:0});assert.equal(run('mouse.firing'),false);
});
test('turning the screen keeps relative positions and pauses',()=>{
    const {run,elements,events}=game();const canvas=elements.get('gameCanvas');
    canvas.clientWidth=412;canvas.clientHeight=839;events.get('resize')();
    assert.equal(run('paused'),true);assert.ok(Math.abs(run('player.x/WORLD_W')-.5)<1e-9);
});
test('a key still held at the end of a run cannot press a results button',()=>{
    const {run,events}=game();run('triggerGameOver()');
    assert.equal(press(events,'Space',{repeat:true}),true);assert.equal(press(events,'Space'),false);
});

test('a wave ends when its last enemy falls, and the next one starts after a break',()=>{
    const {run}=game();run('spawnQueue=[];update(1/120)');
    assert.ok(run('waveBreak')>0);assert.equal(run('level'),1);
    run('for(let i=0;i<400&&!choosing;i++)update(1/120)');assert.equal(run('choosing'),true);
    run('offeredAt=-1000;choose(0)');assert.equal(run('paused'),false);assert.equal(run('Object.keys(owned).length'),1);
    run('for(let i=0;i<200;i++)update(1/120)');assert.equal(run('level'),2);assert.ok(run('spawnQueue.length+enemies.length')>10);
});
test('killing a boss clears its helpers and shots without breaking the update',()=>{
    const {run}=game();run(`level=5;startWave();spawnEnemy();const boss=enemies[0];boss.entering=false;boss.mode='rest';boss.x=600;boss.y=300;boss.health=1;
        player.x=100;for(let i=0;i<4;i++)enemies.unshift({...${enemy},x:700,y:500+i});arena.shot(50,50,0,0,5);
        bullets=[{x:560,y:300,dx:1,dy:0,speed:600,size:4,damage:25}];update(1/120)`);
    assert.equal(run('enemies.length'),0);assert.equal(run('shots.length'),0);assert.equal(run('powerups.length'),2);
    run('update(1/120)');assert.ok(run('waveBreak')>0);
});
test('enemy shots hurt once, and a dash passes through them',()=>{
    const {run}=game();run('arena.shot(400,300,0,0,10);dash();update(1/120)');assert.equal(run('player.health'),100);
    run('player.invulnerable=0;player.dashTime=0;shots[0].x=player.x;update(1/120)');
    assert.equal(run('player.health'),90);assert.equal(run('shots.length'),0);
});
test('a brood splits into three mites',()=>{
    const {run}=game();run("const b=addEnemy('brood',600,300);killEnemy(b)");
    assert.equal(run("enemies.map(e=>e.kind).join()"),'mite,mite,mite');
});

test('the shield takes one hit and has to recharge',()=>{
    const {run}=game();run('owned={shield:1};arsenal.shieldUp=true;hurtPlayer(20)');
    assert.equal(run('player.health'),100);assert.equal(run('arsenal.shieldUp'),false);assert.ok(run('arsenal.shieldWait')>10);
    run('hurtPlayer(20)');assert.equal(run('player.health'),80);
});
test('a piercing bolt hits two enemies once each',()=>{
    const {run}=game();run(`enemies=[{...${enemy},x:500},{...${enemy},x:560}];bullets=[{x:470,y:300,dx:1,dy:0,speed:600,size:4,damage:25,pierce:1}];for(let i=0;i<30;i++)update(1/120)`);
    assert.equal(run("enemies.map(e=>e.health).join()"),'35,35');assert.equal(run('bullets.length'),0);
});
test('choosing ignores early taps, and the pause key cannot close it',()=>{
    const {run,events}=game();run('openOffers();choose(0)');assert.equal(run('choosing'),true);
    press(events,'KeyP');assert.equal(run('paused'),true);assert.equal(run('choosing'),true);
    run('startGame()');assert.equal(run('choosing'),false);assert.equal(run('Object.keys(owned).length'),0);
});
test('the chosen ship sets the hull and the first upgrades of a run',()=>{
    const {run}=game();run("progress.ship='bulwark';startGame()");
    assert.equal(run('player.health'),140);assert.equal(run('owned.shield'),1);
    run('owned.laser=1;startGame()');assert.equal(run('owned.laser'),undefined);
});
test('a locked ship can be looked at but not flown',()=>{
    const {run}=game();run('browseShips(1)');assert.equal(run('progress.ship'),'vanguard');
    run("progress.total={kills:100,queen:1};browseShips(1);browseShips(-1)");assert.equal(run('progress.ship'),'kestrel');
});
