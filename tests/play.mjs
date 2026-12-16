// Rules check: plays the game through its own update loop, faster than real time.
export default async({ev,shot,sleep,ready})=>{
  await ev(`__hold=true;document.getElementById('play').click()`);
  const g=s=>ev(`__g(${JSON.stringify(`(()=>{${s}})()`)})`);let bad=0;const ok=(n,c,x='')=>{console.log((c?'PASS ':'FAIL ')+n,x);if(!c)bad++;};
  const draw=`for(let i=0;i<10;i++)render(1/30);hudT=0;updateHud(.02);drawMini();render(.01);`;
  // static facts
  let r=await g(`const c=freeCell(P.x,P.z),d=flood(new Int16Array(GW*GH),c);return {miss:MISSIONS.filter(m=>d[freeCell(m.x,m.z)]<0||hyp(m.x-m.px,m.z-m.pz)>1.6).map(m=>m.id),hide:hideSpots.filter(h=>d[freeCell(h.x,h.z)]<0).length,nh:hideSpots.length,seat:ROOMS.flatMap(r=>r.seats).filter(s=>d[freeCell(s.x,s.z)]<0||hyp(cellX(freeCell(s.x,s.z))-s.x,cellZ(freeCell(s.x,s.z))-s.z)>1.2).length,ns:ROOMS.map(r=>r.id+':'+r.seats.length).join(' '),rooms:ROOMS.filter(r=>{if(r.void)return false;for(let x=r.x0+.5;x<r.x1;x+=.5)for(let z=r.z0+.5;z<r.z1;z+=.5)if(d[cellOf(x,z)]>=0)return false;return true;}).map(r=>r.id),few:ROOMS.filter(r=>r.cls&&r.seats.length<13).map(r=>r.id),halls:ROOMS.filter(r=>r.hall&&!cams.some(c=>roomAt(c.x,c.z)===r)).map(r=>r.id)}`);
  ok('every room, mission, seat and hiding spot reachable',!r.miss.length&&!r.hide&&!r.seat&&!r.rooms.length&&!r.few.length,JSON.stringify(r));ok('a camera in every hallway',!r.halls.length);
  // plain key presses: up and back down each staircase
  r=await g(`const out=[];for(const s of STAIRS){const step=(x,d)=>{let n=0;const z=()=>s.zd+s.s*d;while(hyp(x-P.x,z()-realZ(P.z))>.2&&n++<400){P.yaw=Math.atan2(x-P.x,z()-realZ(P.z));keys.KeyW=true;if(dialog)answer(0);P.safe=9;heat=0;phaseT=1;update(1/30);}keys.KeyW=false;return n<400;};
     P.seated=null;P.x=s.mid-1.2;P.z=s.zd+s.s*1.5;const a=[step(s.mid-1.2,11),step(s.mid+1.2,11),step(s.mid+1.2,1.5)],up=isUp(P.z),h=floorY(P.x,P.z),b=[step(s.mid+1.2,11),step(s.mid-1.2,11),step(s.mid-1.2,1.5)];out.push({up,h,back:!isUp(P.z),h0:floorY(P.x,P.z),ok:[...a,...b].every(Boolean)});}return out`);
  ok('all three staircases work both ways with W alone',r.every(q=>q.ok&&q.up&&q.back&&Math.abs(q.h-4.2)<.01&&q.h0===0),JSON.stringify(r));
  await ev('location.reload()');await ready();await ev(`__hold=true;document.getElementById('play').click()`);
  // a careful bot plays a full clean day
  r=await g(`globalThis.log=[];let n=0,arr=[];const D=1/30;while(!over&&n++<30000){
     if(dialog){if(dialog.max-dialog.t>1)answer(dialog.opts.findIndex(o=>o.ok));}
     if(ev){const c=ev.code;P.act=ev.act;setCover(8);ev=null;evT=5;}
     hudT=0;updateHud(D);keys.KeyW=false;
     if(objTarget&&!P.seated){let t=objTarget;if(t.room){const s=P.seat;t=s&&s.room===t.room?s:{x:t.x,z:t.z};}
        if(!P._p||P._g!==t.x+','+t.z||(P._r=(P._r||0)-D)<0){P._p=findPublicPath(P.x,P.z,t.x,t.z);P._g=t.x+','+t.z;P._r=1;P._k=0;}
        {let w=P._p&&P._p[P._k];while(w&&(hyp(w[0]-P.x,realZ(w[1])-realZ(P.z))<(roomAt(P.x,P.z).stair?.12:.3)))w=P._p[++P._k];if(w){P.yaw=Math.atan2(w[0]-P.x,realZ(w[1])-realZ(P.z));keys.KeyW=true;}}}
     if(use&&use.go&&!P.seated&&!use.hold&&/Sit|tray/.test(use.t)&&!dialog)pressE();
     const was=pi;update(D);if(PH.type==='class'&&Math.abs(phaseT-GRACE)<D/2)arr.push(students.filter(s=>s.state==='spot').length);
     if(stars()&&!log.length)log.push(PH.label+' '+phaseT.toFixed(1)+' '+$('toast').textContent+' @'+P.x.toFixed(1)+','+P.z.toFixed(1));}
     return {over,title:$('end').textContent.slice(0,40),log,arr,onTime,rooms:ID.rooms.map(r=>r.id),maxStars,avg:coverSum/coverN|0,sec:n/30|0,n:PHASES.length,pi}`);
  ok('a careful day can be won with no stars',/got away/.test(r.title)&&r.maxStars===0,JSON.stringify(r));ok('students reach class on time',r.arr.every(a=>a>=52),r.arr);
  await sleep(600);await shot('20-win');if(bad)process.exitCode=1;
};
