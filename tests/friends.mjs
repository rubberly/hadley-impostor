// Two games in one room, over the real network. Run twice at once: ROLE=a ROOM=XXXXXX node tests/drive.mjs <out> tests/friends.mjs, and ROLE=b.
export default async({ev,shot,sleep})=>{const R=process.env.ROLE,g=s=>ev(`__g(${JSON.stringify(`(()=>{${s}})()`)})`),ok=(n,c,x='')=>console.log(R,(c?'PASS ':'FAIL ')+n,JSON.stringify(x)),A=R==='a',until=async(s,n=80)=>{for(let i=0;i<n;i++){if(await g('return !!('+s+')'))return true;await sleep(250);}return false;};
  await g(`autoTier=false;setTier(0);$('nick').value='${A?'Ace':'Bee'}';NET.join('${process.env.ROOM}')`);
  const t0=Date.now(),got=await until('NET.friends.size===1',160);ok('finds the other player',got,Date.now()-t0+' ms');ok('room panel',true,await g(`return [NET.code,$('netMsg').textContent,$('netWho').textContent]`));
  if(A)await shot('60-title');
  const F='[...NET.friends.values()][0]';
  if(A){await ev(`document.getElementById('play').click()`);await g('P.safe=999');}else{await until(F+'.p');await sleep(6000);await ev(`document.getElementById('play').click()`);await g('P.safe=999');}
  ok('both at school',await until(F+'.p'));await sleep(4000);
  ok(A?'the first player runs the day':'the second player follows along',await g('return NET.leads()')===A);
  const snap=()=>g(`return {t:+phaseT.toFixed(1),i:pi,rooms:ID.rooms.map(r=>r.id).join(),looks:students.slice(0,9).map(s=>s.look.model+pack24(s.look.shirt)+pack24(s.look.hair)).join(),names:students.slice(0,5).map(s=>s.name).join(),pos:students.map(s=>[s.x,s.z]),clock:Date.now(),fr:${F}&&[${F}.name,${F}.c.x,${F}.c.z],me:[P.x,P.z]}`);
  // line both up on the same wall-clock second and compare through files
  const {writeFileSync,readFileSync,existsSync}=await import('node:fs'),dir=process.argv[2],swap=async(k,v)=>{writeFileSync(`${dir}/${k}-${R}.json`,JSON.stringify(v));const o=`${dir}/${k}-${A?'b':'a'}.json`;for(let i=0;i<300&&!existsSync(o);i++)await sleep(200);await sleep(80);return JSON.parse(readFileSync(o,'utf8'));};
  await swap(process.env.ROOM+'0',1);let m=await snap(),o=await swap(process.env.ROOM+'1',m);const off=m.pos.map((p,i)=>Math.hypot(p[0]-o.pos[i][0],p[1]-o.pos[i][1])).sort((a,b)=>a-b);
  ok('same day and classes',m.rooms===o.rooms&&m.i===o.i&&Math.abs(m.t-o.t-(m.clock-o.clock)/1000)<1.5,[m.t,o.t,m.clock-o.clock,m.rooms]);ok('same students',m.looks===o.looks&&m.names===o.names,m.names);ok('students are in the same places',off[30]<1&&off[54]<2.5,[off[30],off[54],off[59]].map(v=>+v.toFixed(2)));ok('friend shows where they really are',m.fr&&Math.hypot(m.fr[1]-o.me[0],m.fr[2]-o.me[1])<.6,[m.fr,o.me]);
  // finding: a goes upstairs to the library, b asks for the way
  if(A)await g(`P.x=-40;P.z=5+OFF;P.y=undefined`);else await g(`P.x=-12;P.z=12.5;P.y=undefined;P.yaw=-1.2`);await swap(process.env.ROOM+'2',1);await sleep(1500);
  if(!A){await g('NET.nextTrack()');await sleep(1500);const r=await g(`return {tag:${F}.txt,vis:${F}.tag.visible,path:objPath&&objPath.length,end:objPath&&objPath[objPath.length-1],list:$('friends').innerText}`);ok('a guide line leads to the friend upstairs',r.path>2&&Math.hypot(r.end[0]+40,r.end[1]-205)<2,r);await shot('61-find');}
  await swap(process.env.ROOM+'3',1);if(A)await g(`P.x=-12;P.z=12.5;P.y=undefined;P.yaw=-1.2;P.ry=1;NET.ping()`);await sleep(1800);
  if(!A){await g(`P.x=-9;P.z=13.2;P.yaw=-1.57`);await sleep(700);ok('call reaches the friend',await g(`return ${F}.ping>0||$('toast').textContent.includes('found')`),await g(`return $('toast').textContent`));await shot('62-meet');}
  // the second player gets in trouble: they must take over the principal, and the first must see the chase
  await swap(process.env.ROOM+'4',1);if(!A)await g(`P.safe=0;P.x=-20;P.z=-12.5;heat=2;unseen=0;lastKnown={x:P.x,z:P.z};principal.x=0;principal.z=-12.5;window.__keep=setInterval(()=>{unseen=0;heat=Math.max(heat,2)},100)`);
  await sleep(1400);let r=await g(`return {mine:NET.mine(principal),x:principal.x,z:principal.z,h:!!principal.hunting,st:${F}&&${F}.st,dlg:!!dialog,me:stars()}`);ok(A?'sees the friend being chased':'the principal chases the second player',A?!r.mine&&r.st>=1&&(r.h):r.mine&&(r.h||r.dlg),r);
  const r2=await swap(process.env.ROOM+'5',r);ok('principal is in the same place for both',Math.hypot(r.x-r2.x,r.z-r2.z)<2.5,[r.x,r2.x]);
  // the leader leaves: the other keeps the school running
  if(!A)await g(`clearInterval(__keep);heat=0;dialog=null;$('dlg').style.display='none';P.safe=999;`);await sleep(1500);await swap(process.env.ROOM+'6',1);if(A){await g('NET.leave()');await sleep(5000);}else{ok('takes over when the first player leaves',await until('NET.leads()&&NET.friends.size===0',80));const p=await g('return [phaseT,pi]');await sleep(2500);const q=await g(`return [phaseT,pi,students.filter(s=>s.own!==NET.id).length]`);ok('the day carries on',q[1]>p[1]||q[0]>p[0]+1,[p,q]);}
};
