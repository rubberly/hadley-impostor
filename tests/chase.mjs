// Stars, the chase and getting away.
export default async({ev,shot,sleep,ready})=>{
  await ev(`__hold=true;document.getElementById('play').click()`);
  const g=s=>ev(`__g(${JSON.stringify(`(()=>{${s}})()`)})`);const ok=(n,c,x='')=>console.log((c?'PASS ':'FAIL ')+n,x);
  const draw=`camD=3.3;for(let i=0;i<12;i++)render(1/30);hudT=0;updateHud(.02);drawMini();render(.01);`;const pic=async n=>{await g(draw);await sleep(250);await shot(n);};
  await pic('30-a');
  let r=await g(`principal.x=0;principal.z=0;principal.path=null;monitors.forEach(m=>m.z=12.5);P.x=-24;P.z=-12.5;P.yaw=Math.PI/2;keys.KeyW=keys.ShiftLeft=true;let n=0;while(!stars()&&n++<600){update(1/30);if(dialog)answer(0);}keys.KeyW=keys.ShiftLeft=false;return {s:n/30,st:stars(),t:$('toast').textContent,x:P.x}`);
  ok('running past a camera earns a star',r.st===1,JSON.stringify(r));
  r=await g(`const d=[];for(let i=0;i<400&&!dialog&&!over;i++){if(i%30===0)d.push(+hyp(principal.x-P.x,principal.z-P.z).toFixed(1));update(1/30);if(i===45){}}return {d,dlg:dialog&&dialog.who,over}`);
  ok('the principal chases and catches a student who stands still',!!r.dlg||r.over,JSON.stringify(r));await pic('31-caught');
  r=await g(`for(let k=0;k<3&&dialog;k++)answer(dialog.opts.findIndex(o=>o.ok));return {st:stars(),over}`);ok('right answers talk you out of it',r.st===0&&!r.over,JSON.stringify(r));
  // five stars, run laps of the hallways on the longest clear loop
  r=await g(`catches=0;P.safe=0;heat=5;maxStars=5;unseen=0;P.x=-20;P.z=12.5;P.stam=8;lastKnown={x:P.x,z:P.z};principal.x=27;principal.z=-12.5;for(const s of students)s.x<-5&&s.z>5&&(s.x=20);for(let i=0;i<40;i++)update(1/30);return {mob:students.filter(s=>s.state==='chase').length,tot:students.length,over}`);
  ok('40% of students join at five stars',r.mob===24&&r.tot===60,JSON.stringify(r));
  await g(`P.yaw=-Math.PI/2;`);await pic('32-mob');
  await ev('location.reload()');await ready();await ev(`__hold=true;document.getElementById('play').click()`);
  r=await g(`heat=3;unseen=0;P.x=-7.7;P.z=-6.7;P.safe=0;lastKnown={x:10,z:12};principal.x=25;principal.z=12;P.hidden=hideSpots.find(h=>h.kind==='stall');P.hideT=0;let n=0;while(stars()&&!over&&n++<3000){update(1/30);}return {sec:n/30,over,st:stars()}`);
  ok('hiding loses the stars',r.st===0&&!r.over,JSON.stringify(r));
  r=await g(`for(const m of MISSIONS){heat=0;P.safe=99;P.hidden=null;P.x=m.px;P.z=m.pz;keys.KeyE=false;update(1/30);if(dialog)answer(0);use=findUse();if(!use||use.t!==m.act)return m.id+' shows '+(use&&use.t);keys.KeyE=true;pressE();for(let i=0;i<130&&!m.done;i++)update(1/30);}keys.KeyE=false;return MISSIONS.filter(m=>m.done).length`);
  ok('all five missions can be done',r===5,r);
  await g(`P.safe=99;startPhase(1);P.x=P.seat.x;P.z=P.seat.z;for(let i=0;i<400;i++){if(dialog)answer(0);update(1/30);}P.seated=P.seat;evT=.01;P.yaw=P.seat.ry+.5;for(let i=0;i<40;i++)update(1/30);`);await pic('33-class');
  await g(`drawBig();$('big').style.display='block'`);await sleep(200);await shot('34-map');await g(`$('big').style.display='none';standUp();P.x=0;P.z=-2;P.yaw=0;const s=students[3];s.x=.4;s.z=0;s.ry=Math.PI;s.gone=false;s.pose='stand';s.sit=0;startChat(s);principal.x=-1;principal.z=1.2;principal.ry=Math.PI;principal.angry=true;`);await pic('35-talk');
};
