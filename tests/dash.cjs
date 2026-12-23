const {chromium}=require('playwright'),assert=require('assert').strict;
const fs=require('fs');
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--enable-unsafe-swiftshader']});
try{
const page=await browser.newPage({hasTouch:true,viewport:{width:960,height:540}});
const errors=[];page.on('pageerror',err=>{errors.push(err);console.error(err)});
page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
const test=`
 window.resetFight=(gap=1.86,e=0)=>{
   clear();clearCalls();resetProps();hands.forEach(place);resetBot();nextDrop=100;shake=0;hitStop=0;timer=-1;remaining=43;setMessage('');phase='play';popup.length=0;$('#pop').replaceChildren();$('#guide').hidden=true;
   for(const p of hands){p.energy=e;p.x=-p.side*gap*.5;plantFeet(p);p.pose()}
   hud()
 };
 window.handsDebug=()=>hands.map(p=>({dash:p.dash?.dir||0,tap:p.tap,stun:p.stun,link:p.dash?.link?.path}));
 window.details=()=>hands.map(p=>({hp:p.hp,e:p.energy,move:p.move?.path||p.move?.kind,keys:p.move?.keys,x:Math.round(100*p.x)/100,h:Math.round(p.h*100)/100,hit:p.move?.total,guard:p.block}));
 window.state=()=>[phase,remaining,...hands.map(p=>[p.hp,p.wins,Math.round(p.x*10)/10,p.h,p.move?.kind])];
 window.tick=(ms,draw=true)=>{
 if(!panel.open)while(ms>0){let d=Math.min(ms,10);update(d/1000);ms-=d}
 if(draw){hud();paint();}
 };
 window.titleFrame=()=>{paint()};
 window.titleFrame();`;
const lib=require('../build.cjs').source().replace(/requestAnimationFrame\(frame\);\s*$/,test);
const js=require('esbuild').buildSync({stdin:{contents:lib,resolveDir:process.cwd()},bundle:true,write:false,minify:true}).outputFiles[0].text;
await page.route('**/duel.html',route=>route.fulfill({contentType:'text/html',body:fs.readFileSync('src/shell.html','utf8').replace('/*game*/',()=>js)}));
await page.goto('http://127.0.0.1:3000/duel.html');
const tick=(ms,d=false)=>page.evaluate(([n,d])=>tick(n,d),[ms,d]);
const state=()=>page.evaluate(()=>state());
const key=s=>page.keyboard.press(s),down=s=>page.keyboard.down(s),up=s=>page.keyboard.up(s);
const hp=async(a,b)=>{let r=await state();assert.deepEqual([r[2][0],r[3][0]],[a,b])};

await key('Space');await tick(2440);
const reset=(gap,e=0)=>page.evaluate(([g,e])=>resetFight(g,e),[gap,e]);
const see=()=>page.evaluate(()=>details());
const detail=()=>page.evaluate(()=>handsDebug());
fs.mkdirSync('test-results',{recursive:true});
const spit=async name=>{await tick(0,true);await page.screenshot({path:'test-results/dash-'+name+'.jpg',quality:95})};
const seq=async(s,ms=74,side=0)=>{
 for(const x of s){
  await key(side?{d:'ArrowLeft',a:'ArrowRight',f:'l',g:'k',w:'ArrowUp',s:'ArrowDown'}[x]:x);
  await tick(ms)
 }
};
for(const i of [0,1]){
 for(const [code,gap,dmg] of [['ddffg',4.2,29],['aagg',1.7,22],['ddgfg',4.2,32],['fddg',1.86,16],['gaafg',1.84,32],['gddfg',1.91,32],['ddgg',4.2,22],['ddfgg',4.2,27],['ddff',4.2,14]]){
  await reset(gap);await seq(code,72,i);await tick(1300);
  const r=await see();console.log(i,code,r[1-i].hp);assert.equal(r[1-i].hp,100-dmg,JSON.stringify(r));
 }
}
await reset(4.2);await key('d');await tick(90);await down('d');await tick(89);await spit('forward');
await seq('ffg',65);await tick(780);await hp(100,71);await up('d');await spit('finish');
await reset(2.1);await seq('aa');await spit('back');await tick(400);assert((await see())[0].x<-1.99);
await reset(5.6);await down('d');await tick(390);assert.equal((await detail())[0].dash,0);await up('d');
await reset(4.2);await seq('dd',350);assert.equal((await detail())[0].dash,0);
await reset(4.2);await seq('dad',73);assert.equal((await detail())[0].dash,0);
await reset(4.2);await seq('dd',40);await down('s');await tick(100);assert.equal((await detail())[0].dash,0);assert((await see())[0].guard);await up('s');
await reset(4.2);await seq('dd',60);await down('ArrowLeft');await tick(540);await up('ArrowLeft');assert((await see())[0].x<(await see())[1].x);
await reset(1.68);await down('ArrowDown');await tick(260);await seq('fddg',45);await tick(800);await hp(100,100);assert.equal((await detail())[0].dash,0);await up('ArrowDown');
await reset(4.2);await seq('fddg',45);await tick(820);await hp(100,100);
await reset(4.2);await key('d');await key('p');await page.locator('#back').click();await key('d');assert.equal((await detail())[0].dash,0);
await reset(4.2);for(const k of ['rt','rt','kick','jab','kick']){await page.locator('.pad.left .'+k).tap();await tick(94)}await tick(930);await hp(100,68);
console.log('match controls passed');
await key('p');await page.click('#exit');await page.click('#practice');await page.click('#start');
const choose=async id=>{await page.selectOption('#drill',id);await key('r')};
const outcome=()=>page.evaluate(()=>['#verdict','#advice','#pressed','#practiceWins'].map(q=>document.querySelector(q).textContent));
for(const [id,code] of [['rush','ddffg'],['evade','aagg'],['pursue','fddg']]){
 await choose(id);await seq(code,103);await tick(580);
 console.log(id,await outcome());await spit(id);assert.match((await outcome())[0],/成功/);
}
await choose('rush');await seq('dd',321);await seq('ffg');await tick(280);assert.match((await outcome())[0],/中斷/);
await choose('rush');
for(const k of ['rt','rt','jab','jab','kick']){await page.locator('.pad.left .'+k).tap();await tick(85)}await tick(700);assert.match((await outcome())[0],/成功/);
for(const [width,height] of [[390,844],[844,390],[1280,720],[320,568],[740,680]]){
 await page.setViewportSize({width,height});await spit(width);
 const fits=await page.evaluate(()=>['#wanted','#pressed'].every(s=>document.querySelector(s).getBoundingClientRect().right<=document.querySelector('.notation').getBoundingClientRect().right+1));
 assert(fits,'layout '+width)
}
assert.deepEqual(errors,[]);console.log('all OK')
}finally{await browser.close()}})()
