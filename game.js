'use strict';
const $=id=>document.getElementById(id),DEBUG=/[?&]debug/.test(location.search);
/* ---------- tuning ---------- */
const WALK=3.1,SPRINT=7.8,WINDED=4.9,STAM_MAX=11,CLASS_LEN=46,PASS_LEN=36,GRACE=11,CAM_RANGE=15,CAM_HALF=.42,
  PRINCIPAL_SPD=s=>4.8+s*.14,MONITOR_SPD=s=>4.6+s*.14,MOB_SPD=4.7,MOB_SHARE=.4,N_STUDENTS=40;

/* ---------- the fake identity ---------- */
const FIRST=['Alex','Jordan','Sam','Riley','Casey','Max','Quinn','Avery','Charlie','Jamie','Drew','Skyler'],LAST=['Parker','Nguyen','Brooks','Rivera','Cole','Kim','Foster','Patel','Hayes','Lopez','Reed','Grant'];
const ID={};
function newIdentity(){ID.first=pick(FIRST);ID.last=pick(LAST);ID.name=ID.first+' '+ID.last;ID.grade=pick(['6th','7th','8th']);ID.locker=100+(Math.random()*799|0);ID.rooms=shuffle(ROOMS.filter(r=>r.cls)).slice(0,3);ID.look=makeLook('player');
  const el=$('idcard');el.innerHTML=`<header>HADLEY JR HIGH</header><canvas width="150" height="150"></canvas><dl><dt>Name</dt><dd>${ID.name}</dd><dt>Grade</dt><dd>${ID.grade}</dd><dt>Homeroom</dt><dd>${ID.rooms[0].name}</dd><dt>Locker</dt><dd>${ID.locker}</dd></dl><footer>STUDENT (DEFINITELY)</footer>`;
  const g=el.querySelector('canvas').getContext('2d'),l=ID.look,h=c=>'#'+c.getHexString(),o=(x,y,a,b,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,0,0,7);g.fill();};
  g.fillStyle='#b9d6e8';g.fillRect(0,0,150,150);if(l.style==='long')o(75,78,44,56,h(l.hair));o(75,168,58,46,h(l.shirt));g.fillStyle=h(l.skin);g.fillRect(64,102,22,26);o(75,74,35,42,h(l.skin));
  g.fillStyle=h(l.hair);g.beginPath();g.ellipse(75,58,38,32,0,PI,0);g.quadraticCurveTo(90,46,75,52);g.quadraticCurveTo(55,44,37,58);g.fill();if(l.style==='bun')o(75,22,14,13,h(l.hair));
  for(const s of [-1,1]){o(75+s*14,76,6,7,'#fff');o(75+s*14,77,3,4,'#1a1d28');}g.strokeStyle='#7c2f2c';g.lineWidth=3;g.beginPath();g.moveTo(62,97);g.lineTo(88,97);g.stroke();}

/* ---------- day plan ---------- */
let PHASES=[],pi=0,phaseT=0,PH=null;
function planDay(){const [a,b,c]=ID.rooms,P=(r,n,label)=>({type:'pass',len:n||PASS_LEN,room:r,label});
  PHASES=[P(a,40,'Before school'),{type:'class',len:CLASS_LEN,room:a,label:'Period 1'},P(b),{type:'class',len:CLASS_LEN,room:b,label:'Period 2'},P(ROOM.cafe),{type:'lunch',len:CLASS_LEN,room:ROOM.cafe,label:'Lunch'},P(ROOM.gym),{type:'gym',len:CLASS_LEN+8,room:ROOM.gym,label:'Period 3'},P(c),{type:'class',len:CLASS_LEN,room:c,label:'Period 4'},{type:'exit',len:70,room:ROOM.v4,label:'Last bell'}];
  const t=[470,490,545,550,605,610,650,655,710,715,770,790];PHASES.forEach((p,i)=>{p.t0=t[i];p.t1=t[i+1];if(p.type==='pass'&&!p.label)p.label='Passing period';});}

/* ---------- people ---------- */
const P=makePerson('player',0,27,PI);Object.assign(P,{stam:STAM_MAX,yaw:PI,pitch:.16,hidden:null,seated:null,pass:0,tray:false,vx:0,vz:0,grabs:0});
const students=[],staff=[],monitors=[];let principal;
const people=()=>[...students,...staff,...monitors,principal];
function populate(){
  for(let i=0;i<N_STUDENTS;i++){const r=ROOMS.filter(q=>q.hall)[i%5],s=makePerson('student',rnd(r.x0+1.2,r.x1-1.2),rnd(r.z0+1.2,r.z1-1.2),rnd(6));s.name=pick(FIRST);s.state='idle';s.wait=0;s.talkCd=0;s.path=null;s.pk=0;s.mob=i<Math.round(N_STUDENTS*MOB_SHARE);students.push(s);}
  for(const t of teacherSpots){const s=makePerson('teacher',t.x,t.z,t.ry);s.home=t;s.room=t.room;s.staff=t.staff;s.turnT=rnd(5);staff.push(s);}
  principal=makePerson('principal',5.5,18.4,-PI/2);const m1=makePerson('monitor',-27.5,-12.5,0),m2=makePerson('monitor',27.5,12.5,PI);monitors.push(m1,m2);
  for(const c of [principal,m1,m2]){c.path=null;c.pk=0;c.wait=1;c.state='patrol';}
}
const PATROL=[[-27.5,-12.5],[0,-12.5],[27.5,-12.5],[-27.5,12.5],[0,12.5],[27.5,12.5],[0,0],[-27.5,0],[27.5,0],[0,24]];
const turnTo=(c,a,k)=>{let d=a-c.ry;d=Math.atan2(Math.sin(d),Math.cos(d));c.ry+=d*Math.min(1,k);};
let pathBudget=0;
function route(c,x,z){if(pathBudget<=0)return false;pathBudget--;c.path=(c.kind==='student'?findPublicPath:findPath)(c.x,c.z,x,z)||[];c.pk=0;c.dest=[x,z];return true;}
// Walk along c.path. Returns true on arrival.
function follow(c,spd,dt){if(!c.path)return false;const w=c.path[c.pk];if(!w){c.spd=0;return true;}
  const dx=w[0]-c.x,dz=w[1]-c.z,d=hyp(dx,dz),st=spd*dt;turnTo(c,Math.atan2(dx,dz),dt*9);c.spd+=(spd-c.spd)*Math.min(1,dt*6);
  if(d<=st+.06){c.x=w[0];c.z=w[1];c.pk++;if(c.pk>=c.path.length){c.spd=0;return true;}}else{c.x+=dx/d*st;c.z+=dz/d*st;}return false;}
function separate(list,dt,r=.62){for(let i=0;i<list.length;i++){const a=list[i];if(a.pose==='sit'||a.spd<.2)continue;for(let j=0;j<list.length;j++){const b=list[j];if(i===j||b.pose==='sit')continue;const dx=a.x-b.x,dz=a.z-b.z,d2=dx*dx+dz*dz;if(d2>r*r||d2<1e-6)continue;const d=Math.sqrt(d2),f=(r-d)*Math.min(1,dt*6),nx=a.x+dx/d*f-dz/d*f*.5,nz=a.z+dz/d*f+dx/d*f*.5;if(!grid[cellOf(nx,nz)]){a.x=nx;a.z=nz;}}}}

/* ---------- student life ---------- */
const spotFor=(s,x,z,ry,sit)=>{s.goal={x,z,ry,sit};};
function assignStudents(){ // decide where every student belongs in the coming period
  const next=PH.type==='pass'?PHASES[pi+1]:PH,order=shuffle(students);students.forEach(s=>s.laps=false);
  if(next.type==='lunch'){const seats=shuffle(ROOM.cafe.seats);P.seat=seats.pop();order.forEach((s,i)=>{const q=seats[i];s.room=ROOM.cafe;spotFor(s,q.x,q.z,q.ry,true);});return;}
  if(next.type==='exit'){order.forEach(s=>{s.room=null;spotFor(s,rnd(-1.8,1.8),28.2,0,false);});return;}
  const first=next.room,others=shuffle(ROOMS.filter(r=>r.cls&&r!==first)).slice(0,3),rooms=[first,...others];
  if(next.type==='class'){const front=first.seats.filter((_,i)=>i>=3);P.seat=pick(front);}else P.seat=null;
  const free=new Map(rooms.map(r=>[r,shuffle(r.seats.filter(q=>q!==P.seat))]));
  order.forEach((s,i)=>{const r=rooms[i%4];s.room=r;if(r===ROOM.gym){s.laps=true;spotFor(s,rnd(-44,-34),rnd(-24,-8),rnd(6),false);}else{const q=free.get(r).pop();spotFor(s,q.x,q.z,q.ry,true);}});
}
function releaseStudents(){students.forEach(s=>{s.state='leave';s.wait=rnd(.3,PH.type==='exit'?9:7);s.viaLocker=PH.type!=='exit'&&Math.random()<.5;s.act=null;});}
const CHAT=['did you do the homework?','I\'m so tired','nuggets today!!','is that a camera?','who even is that','my locker is stuck','quiz today?? no way','bro where\'s my pencil','five more periods...','I forgot my gym shoes','that bell is so loud','race you to lunch'];
const SUS=['wait, do they go here?','never seen that kid','kinda sus','who IS that?','that\'s not a real student'];
const FEAR=['THEY DON\'T GO HERE!','GET THEM!','IMPOSTOR!!','it\'s the fake kid!'];
function updateStudent(s,dt){
  s.talkCd-=dt;if(s.actT>0&&(s.actT-=dt)<=0)s.act=null;
  if(s.gone)return;
  const mob=stars()>=5&&s.mob;
  if(mob&&s.state!=='chase'){s.state='chase';s.pose='stand';s.path=null;s.angry=true;s.wait=rnd(0,1.2);if(Math.random()<.4)bubble(s,pick(FEAR),2.5);}
  if(s.state==='chase'){if(!mob){s.state='leave';s.wait=rnd(1,3);s.viaLocker=false;s.angry=false;s.act=null;s.spd=0;return;}if((s.wait-=dt)>0)return;chaseStep(s,MOB_SPD*s.look.scale,dt);
    if(P.spd>4&&hyp(P.x-s.x,P.z-s.z)<1){if((s.held=(s.held||0)+dt)>.3){s.held=0;s.slip=rnd(1.4,2.4);}}else s.held=0;return;} // sprinting shakes a grabber off
  if(s.state==='talk'){s.spd=0;turnTo(s,Math.atan2(P.x-s.x,P.z-s.z),dt*8);return;}
  if(s.state==='approach'){const d=hyp(P.x-s.x,P.z-s.z);s.wait-=dt;if(s.wait<0||stars()>0||P.hidden||P.seated||dialog){s.state='leave';s.wait=.5;s.path=null;return;}
    if(d<1.5){startChat(s,true);return;}if(!s.path||(s.re-=dt)<0){if(route(s,P.x,P.z))s.re=.7;}follow(s,3.7,dt);return;}
  if(s.state==='leave'){s.wait-=dt;s.spd*=.8;if(s.wait>0)return;s.pose='stand';
    if(s.viaLocker){let b=null,bd=1e9;for(let k=0;k<9;k++){const q=pick(lockerSpots),d=hyp(q.x-s.x,q.z-s.z);if(d<bd){bd=d;b=q;}}if(route(s,b.x,b.z)){s.state='toLocker';s.lock=b;s.viaLocker=false;}}
    else if(route(s,s.goal.x,s.goal.z))s.state='go';return;}
  const late=PH.type!=='pass'&&PH.type!=='exit';
  if(s.state==='toLocker'){if(late){s.state='leave';s.wait=0;return;}if(follow(s,s.look.scale*2.7,dt)){s.state='locker';s.wait=rnd(2,6);}return;}
  if(s.state==='locker'){s.spd=0;turnTo(s,s.lock.ry,dt*7);s.act=s.wait>1?'reach':null;if((s.wait-=dt)<0||late){s.act=null;s.state='leave';s.wait=0;}return;}
  if(s.state==='go'){if(follow(s,late?4.4:s.look.scale*2.85,dt)){if(PH.type==='exit'){s.gone=true;return;}s.state='spot';s.x=s.goal.x;s.z=s.goal.z;}return;}
  if(s.state==='spot'){
    if(s.laps&&PH.type==='gym'){if(!s.path||follow(s,4.3+s.look.scale*.5,dt)){s.lap=((s.lap??(s.id%4))+1)%4;const [x,z]=CONES[s.lap];route(s,x+(x<-40?1:-1)*rnd(.4,1.6),z+(z<-16?1:-1)*rnd(.4,1.6));}return;}
    s.spd=0;turnTo(s,s.goal.ry,dt*7);s.pose=s.goal.sit?'sit':'stand';
    if(PH.type==='lunch'&&!s.act&&Math.random()<dt*.12){s.act=pick(['talk','laugh','write']);s.actT=rnd(1,2.5);}
    if(PH.type==='class'&&!s.act&&Math.random()<dt*.05){s.act='write';s.actT=rnd(2,4);}return;}
  if(s.state==='idle'){s.spd=0;if((s.wait-=dt)<-rnd(2,9)){s.state='leave';s.wait=0;s.viaLocker=Math.random()<.6;}}
}

/* ---------- cameras ---------- */
const cams=[[-29.2,-14.1,PI/2,.5],[1.5,-14.2,0,1.35],[29.2,-14.1,-PI/2,.5],[-29.2,14,PI/2,.5],[-4,14.3,PI,1.35],[29.2,14,-PI/2,.5],[-25.7,9,PI,.45],[25.7,-9,0,.45],[2,-9.4,0,.4],[1.9,28.2,PI,.4]]
  .map(([x,z,a,sw],i)=>({x,z,base:a,sw,ph:i*1.7,yaw:a,off:0,sees:false}));
const CONE_N=14,coneMeshes=[];
function coneMesh(){const g=new T.BufferGeometry(),n=CONE_N+2,idx=[];g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));const u=new Float32Array(n*3);g.setAttribute('color',new T.BufferAttribute(u,3));for(let i=0;i<CONE_N;i++)idx.push(0,i+1,i+2);g.setIndex(idx);
  const m=new T.Mesh(g,new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.3,depthWrite:false,side:T.DoubleSide}));m.material.vertexColors=false;m.frustumCulled=false;m.renderOrder=1;scene.add(m);coneMeshes.push(m);return m;}
function shapeCone(m,x,z,yaw,half,range,walls=opaque){const a=m.geometry.attributes.position,p=a.array;p[0]=x;p[1]=.035;p[2]=z;for(let i=0;i<=CONE_N;i++){const q=yaw-half+i/CONE_N*half*2,dx=Math.sin(q),dz=Math.cos(q),l=rayLen(walls,x,z,dx,dz,range);p[i*3+3]=x+dx*l;p[i*3+4]=.035;p[i*3+5]=z+dz*l;}a.needsUpdate=true;}
const camGroup=cams.map(c=>{c.cone=coneMesh();const g=new T.Group(),b=new T.Mesh(new T.BoxGeometry(.2,.2,.46),new T.MeshLambertMaterial({color:0xe9ecf1})),l=new T.Mesh(new T.CylinderGeometry(.075,.085,.12,12),new T.MeshLambertMaterial({color:0x1a1d28})),led=new T.Mesh(new T.SphereGeometry(.035,8,6),new T.MeshBasicMaterial({color:0xff3322})),gum=new T.Mesh(new T.SphereGeometry(.11,10,8),new T.MeshLambertMaterial({color:0xff7fb4})),arm=new T.Mesh(new T.CylinderGeometry(.03,.03,.4,8),new T.MeshLambertMaterial({color:0x8d96a6}));
  l.rotation.x=PI/2;l.position.z=.27;led.position.set(.06,.13,.1);gum.position.z=.35;gum.scale.z=.5;gum.visible=false;b.add(l,led,gum);b.rotation.x=.42;arm.position.y=.24;g.add(b,arm);g.position.set(c.x,2.95,c.z);scene.add(g);c.led=led;c.gum=gum;return g;});
for(const s of teacherSpots)if(s.turn&&s.staff!=='coach')s.cone=coneMesh();
function seesPlayer(x,z,yaw,half,range){if(P.hidden||!playing)return false;const dx=P.x-x,dz=P.z-z,d=hyp(dx,dz);if(d>range*(blend?.6:1))return false;let a=Math.atan2(dx,dz)-yaw;a=Math.atan2(Math.sin(a),Math.cos(a));if(Math.abs(a)>half&&d>1.1)return false;return canSee(x,z,P.x,P.z);}

/* ---------- trouble ---------- */
let playing=false,over=false,heat=0,alert=0,cover=80,blend=false,unseen=0,spotted=0,lastKnown={x:0,z:0},offence=null,absentT=0,maxStars=0,coverSum=0,coverN=0,catches=0,outfitCd=0,gumLeft=3,onTime=0,attended=0,warned=false,muteToast=0,resisting=0;
const stars=()=>Math.min(5,Math.floor(heat+.001));
function addStar(why){const b=stars();heat=Math.min(5,b+1);alert=0;unseen=0;lastKnown={x:P.x,z:P.z};maxStars=Math.max(maxStars,stars());Snd.star();
  toast(stars()===5?'FIVE STARS. The students are after you too!':why,2.8);
  if(b===0){say(pick(['Stop right there!','You! Come here!','Hold it!']));Snd.whistle();}else if(stars()===3)say('Hall monitors! After that kid!');else if(stars()===5)say('Attention students. That is not a student. Catch them!');}
function setCover(d,why){const was=cover;cover=clamp(cover+d,0,100);if(why&&Math.abs(d)>=5)toast(why,2);if(cover<=0){cover=45;addStar('Your cover is blown!');}else if(was>=30&&cover<30){const n=nearest(students,8);if(n)bubble(n,pick(SUS),3);}}
function findOffence(){ // what is the player doing right now that a student should not be?
  const r=roomAt(P.x,P.z)||ROOM.v4;
  if(P.busy&&P.busy.prank)return{t:'Caught red-handed',rate:1.5,bad:1};
  if(r.off)return{t:'Staff only',rate:.8,bad:1};
  if(r.hall&&P.spd>5)return{t:'Running in the halls',rate:.75};
  if(PH.type!=='pass'&&PH.type!=='exit'&&phaseT>GRACE&&P.pass<=0){if(r.hall||r.open)return{t:'Out of class, no pass',rate:.5};if(r.cls&&r!==PH.room)return{t:'Wrong classroom',rate:.6};}
  return null;}
let senseT=0;
function sense(dt){
  offence=findOffence();let seen=false,by=null;const st=stars(),inHall=!!(roomAt(P.x,P.z)||ROOM.v4).hall;
  for(const c of cams){c.sees=c.off<=0&&inHall&&seesPlayer(c.x,c.z,c.yaw,CAM_HALF+.04,CAM_RANGE);if(c.sees){seen=true;by='camera';}}
  for(const s of staff){s.sees=seesPlayer(s.x,s.z,s.ry,s.home.turn?.7:1.15,s.home.turn?10:18)&&(roomAt(P.x,P.z)===s.room||!s.room.cls);if(s.sees){seen=true;by='staff';}}
  for(const c of [principal,...monitors]){c.sees=seesPlayer(c.x,c.z,c.ry,st?1.2:1.05,st?19:15);if(c.sees){seen=true;by=c.kind;c.seenAt=now;}}
  let kids=0;for(const s of students)if(!s.gone&&hyp(s.x-P.x,s.z-P.z)<11&&seesPlayer(s.x,s.z,s.ry,1.2,11)){kids++;if(s.state==='chase'&&hyp(s.x-P.x,s.z-P.z)<8)seen=true;}
  if(offence&&seen){const gain=offence.rate*(st?.45:1)*dt;alert+=gain;spotted=.5;warned=true;if(alert>=1)addStar(offence.t+(by==='camera'?', and the camera got it':''));}
  else{spotted-=dt;alert=Math.max(0,alert-dt*.35);}
  if(offence&&kids&&(offence.bad||offence.t.startsWith('Running')))setCover(-dt*(offence.bad?7:2.2)*Math.min(2,kids*.6));
  if(st){if(seen){unseen=0;lastKnown.x=P.x;lastKnown.z=P.z;}else unseen+=dt*(P.hidden||blend||P.seated?1.7:1);
    if(unseen>7){unseen=4;heat=stars()-1;if(heat<=0){heat=0;toast('You lost them. Act normal.',2.5);Snd.good();}}}
}
/* ---------- chasing ---------- */
const chaseDist=new Int16Array(GW*GH).fill(-1);let chaseT=0,chaseCell=-1;
function refreshChase(dt){if(!stars())return;chaseT-=dt;if(chaseT>0)return;chaseT=.22;
  const all=[principal,...monitors,...students.filter(s=>s.state==='chase')].filter(c=>c.hunting||c.state==='chase');
  if(unseen>1.2&&all.some(c=>hyp(c.x-lastKnown.x,c.z-lastKnown.z)<1.6)){for(let k=0;k<20;k++){const x=lastKnown.x+rnd(-14,14),z=lastKnown.z+rnd(-14,14),c=cellOf(x,z);if(!grid[c]&&chaseDist[c]>=0){lastKnown={x,z};break;}}}
  const c=freeCell(lastKnown.x,lastKnown.z);if(c!==chaseCell){chaseCell=c;flood(chaseDist,c);}}
function chaseStep(c,spd,dt){
  if(c.slip>0){c.slip-=dt;c.spd*=.9;return;}
  let tx=lastKnown.x,tz=lastKnown.z;
  if(!walkable(c.x,c.z,tx,tz)){let k=freeCell(c.x,c.z),best=k;for(let i=0;i<9;i++){const n=downhill(chaseDist,k);if(n===k)break;k=n;if(walkable(c.x,c.z,cellX(k),cellZ(k)))best=k;}if(best===freeCell(c.x,c.z))best=downhill(chaseDist,best);tx=cellX(best);tz=cellZ(best);}
  const dx=tx-c.x,dz=tz-c.z,d=hyp(dx,dz);c.act=hyp(P.x-c.x,P.z-c.z)<5?'grab':null;
  if(d<.12){c.spd*=.8;return;}turnTo(c,Math.atan2(dx,dz),dt*10);c.spd+=(spd-c.spd)*Math.min(1,dt*3.5);const st=Math.min(d,c.spd*dt);c.x+=dx/d*st;c.z+=dz/d*st;}
function updateHunter(c,dt){const st=stars(),need=c.kind==='principal'?1:3,hunt=st>=need;
  if(hunt){if(!c.hunting){c.hunting=true;c.path=null;c.slip=c.kind==='principal'?.5:.3;c.angry=true;}
    chaseStep(c,c.kind==='principal'?PRINCIPAL_SPD(st):MONITOR_SPD(st),dt);
    const d=hyp(P.x-c.x,P.z-c.z);if(P.hidden){if(d<2&&c.seenAt>P.hideT-.9){P.hidden=null;busted(c);}}else if(d<.95&&walkableLoose(c))busted(c);return;}
  if(c.hunting){c.hunting=false;c.angry=false;c.act=null;c.path=null;c.wait=1;}
  if(!c.path){c.spd*=.8;if((c.wait-=dt)>0){c.ry+=Math.sin(c.t*.9)*dt*.8;return;}const t=c.kind==='principal'&&Math.random()<.2?[11.4,23.6]:pick(PATROL);route(c,t[0]+rnd(-1,1),t[1]+rnd(-1,1));}
  else if(follow(c,2.1,dt)){c.path=null;c.wait=rnd(1.5,4);}}
const walkableLoose=c=>rayLen(solids,c.x,c.z,(P.x-c.x)||1e-6,(P.z-c.z)||1e-6,1)>=1;
function updateStaff(s,dt){if(s.actT>0&&(s.actT-=dt)<=0)s.act=null;const h=s.home;
  if(h.turn){s.turnT+=dt;const k=Math.floor(s.turnT/5)%2;turnTo(s,h.ry+(k?PI*.95:0)+Math.sin(s.turnT*.8)*.25,dt*2.5);}
  else if(s.sees&&offence)turnTo(s,Math.atan2(P.x-s.x,P.z-s.z),dt*4);
  else if(s.room.cls&&PH.type==='class'){const a=h.ry+Math.sin(s.t*.35)*.5;turnTo(s,a,dt*3);if(!s.act&&Math.random()<dt*.3){s.act='talk';s.actT=3;}}else turnTo(s,h.ry,dt*3);}

function busted(c){if(over||!playing)return;catches++;
  if(stars()<=2&&catches<=2){interrogate(c);return;}finish(false,c.kind==='student'?'The students piled on and walked you to the office.':c.kind==='monitor'?'A hall monitor got you.':'Principal Grimsby got you.');}
function interrogate(c){P.seated=null;c.spd=0;c.act='talk';P.yaw=Math.atan2(c.x-P.x,c.z-P.z)+.35;P.ry=P.yaw-.35;c.ry=P.ry+PI;P.pitch=.08;{const b=1.5-hyp(c.x-P.x,c.z-P.z),o={x:P.x-Math.sin(P.ry)*b,z:P.z-Math.cos(P.ry)*b};if(b>0){collide(o,.3);P.x=o.x;P.z=o.z;}}P.act=null;P.busy=null;say('And who exactly are you?');const qs=shuffle(idQuestions()).slice(0,2);let n=0;
  const ask=()=>{const q=qs[n];openDialog({who:c.kind==='principal'?'Principal Grimsby':'Hall monitor',q:(n?'Hmm. ':'Not so fast. ')+q.q,good:q.a,bad:q.b,time:9,freeze:true,done:ok=>{if(!ok)return finish(false,'You got your own fake ID wrong.');if(++n<2)return ask();
    heat=0;alert=0;unseen=0;c.slip=3;c.hunting=false;c.angry=false;c.act=null;c.path=null;c.wait=4;P.safe=5;toast('"...Fine. Walk, don\'t run." You talked your way out.',3);Snd.good();setCover(10);}});};ask();}

/* ---------- conversations ---------- */
const otherNames=()=>shuffle(FIRST.filter(f=>f!==ID.first)).slice(0,2);
function idQuestions(){const rs=shuffle(ROOMS.filter(r=>r.cls&&r!==ID.rooms[0])),g=['6th','7th','8th'].filter(x=>x!==ID.grade),ln=shuffle(LAST.filter(l=>l!==ID.last));
  return[{q:'What\'s your name?',a:ID.name,b:[ID.first+' '+ln[0],otherNames()[0]+' '+ID.last]},{q:'What grade are you in?',a:ID.grade+' grade',b:g.map(x=>x+' grade')},{q:'Where\'s your homeroom?',a:ID.rooms[0].name,b:[rs[0].name,rs[1].name]},{q:'What\'s your locker number?',a:String(ID.locker),b:[String(ID.locker+(Math.random()<.5?10:-10)),String(1000-ID.locker+3)]}];}
const SMALL=[['Did you see the game last night?','Only the end, it was close',['I do not watch. I observe.','What is a game']],['What\'d you get on the math quiz?','Don\'t even ask, haha',['I received the correct number','I am not enrolled in math']],['Wanna sit with us at lunch?','Yeah, save me a seat!',['I do not require lunch','Are you allowed to do that?']],
 ['Ugh, the cafeteria nuggets...','Honestly? Kinda good though',['I have never seen a nugget','Where is the cafeteria?']],['Why are you walking weird?','New shoes, they hurt',['This is how students walk','I am not walking weird. You are.']],['Is there a sub in science today?','I hope so, free period',['What is science?','I replaced the sub']],
 ['What are you doing this weekend?','Sleeping in, for sure',['Leaving this building forever','Same as every human child']],['Do you have a pencil I can borrow?','Yeah, keep it',['State your purpose','I have forty pencils. I counted.']],['Are you new here?','Nope, you just never notice me',['Yes. No. What did they tell you?','I have been here for zero days']],['Who do you have for P.E.?','Same coach as everyone',['I do not have a body','P.E. stands for what?']]];
const TRIVIA={English:['Which word is a verb?','Run',['Purple','Table']],Math:['3x + 7 = 22. What is x?','5',['7','15']],Science:['What is H₂O?','Water',['Salt','A robot']],Spanish:['How do you say "school"?','Escuela',['Escalera','Schoolo']],History:['When was the Declaration signed?','1776',['1976','Last Tuesday']],Geography:['How many continents are there?','7',['5','50']],Health:['How much sleep do you need?','About 9 hours',['None','31 hours']],Music:['How many lines are on a staff?','5',['4','88']],Art:['Blue and yellow make...','Green',['Orange','Paint']],'Study Hall':['What do we do in the library?','Read quietly',['Yell','Parkour']],Coding:['What does a loop do?','Repeats code',['Ties shoes','Deletes the internet']]};
let dialog=null;
function openDialog(o){bigOn=false;$('big').style.display='none';const opts=shuffle([{t:o.good,ok:true},...o.bad.map(t=>({t,ok:false}))]);dialog={...o,opts,t:o.time||9,max:o.time||9};
  $('dlg').innerHTML=`<div class="who">${o.who}</div><div class="q">${o.q}</div>${opts.map((p,i)=>`<div class="o"><kbd>${i+1}</kbd>${p.t}</div>`).join('')}<div class="bar"><i></i></div>`;$('dlg').style.display='block';}
function answer(i){if(!dialog)return;const d=dialog;if(i>=d.opts.length)return;dialog=null;$('dlg').style.display='none';const ok=i>=0&&d.opts[i].ok;ok?Snd.good():Snd.bad();d.done(ok,i<0);}
function startChat(s,came){s.state='talk';s.path=null;s.talkCd=45;s.act='talk';s.actT=3;const id=Math.random()<.45,q=id?pick(idQuestions()):(a=>({q:a[0],a:a[1],b:a[2]}))(pick(SMALL));
  openDialog({who:s.name,q:(id?pick(['Hey, quick question. ','Wait. ','I forgot, ']):'')+q.q,good:q.a,bad:q.b,time:9,done:(ok,late)=>{s.state='leave';s.wait=1;s.viaLocker=false;if(ok){setCover(14,'Smooth. They believe you.');s.act='laugh';s.actT=1.5;bubble(s,pick(['haha true','ok cool','see ya','same honestly']),2);}else{setCover(-22,late?'You just stood there staring.':'That was weird. They noticed.');bubble(s,pick(['uh... okay?','what?','you\'re weird','do you even go here?']),2.5);}}});}

/* ---------- secret missions and things to use ---------- */
const MISSIONS=[{id:'duck',t:'Put a rubber duck in the trophy case',x:-1.35,z:-5,y:1.3,hold:2.6,act:'Plant the duck'},{id:'mug',t:'Swap the principal\'s mug',x:12.3,z:24.4,y:1.1,hold:2.2,act:'Swap the mug'},{id:'key',t:'Copy the answer key in the lounge',x:27.8,z:26,y:1.4,hold:3.2,act:'Copy the answer key'},{id:'bell',t:'Hack the bell in the Computer Lab',x:46.6,z:24.9,y:1.2,hold:3,act:'Hack the bell'},{id:'frog',t:'Free the frog in the Science Lab',x:13,z:-24.9,y:1.1,hold:2.4,act:'Free the frog'}];
const marks=MISSIONS.map(m=>{const c=freeCell(m.x,m.z);m.px=cellX(c);m.pz=cellZ(c);const o=new T.Mesh(new T.OctahedronGeometry(.16),new T.MeshBasicMaterial({color:0xf59331}));o.position.set(m.x,m.y+.45,m.z);scene.add(o);m.mesh=o;return o;});
{const duck=new T.Group(),y=new T.MeshLambertMaterial({color:0xf9d23c}),b=new T.Mesh(ballGeo,y),h=new T.Mesh(ballGeo,y),k=new T.Mesh(ballGeo,new T.MeshLambertMaterial({color:0xf5732f}));b.scale.set(.13,.1,.16);h.scale.setScalar(.085);h.position.set(0,.13,.08);k.scale.set(.04,.02,.05);k.position.set(0,.12,.17);duck.add(b,h,k);duck.position.set(-2.1,.95,-4.75);duck.rotation.y=PI/2;duck.visible=false;scene.add(duck);MISSIONS[0].prop=duck;
 const f=new T.Group(),gm=new T.MeshLambertMaterial({color:0x58b04a}),fb=new T.Mesh(ballGeo,gm);fb.scale.set(.12,.08,.14);f.add(fb);for(const s of [-1,1]){const e=new T.Mesh(ballGeo,gm);e.scale.setScalar(.04);e.position.set(s*.06,.08,.08);const l=new T.Mesh(ballGeo,gm);l.scale.set(.05,.04,.1);l.position.set(s*.12,-.02,-.05);f.add(e,l);}f.position.set(13.4,.9,-26.7);scene.add(f);MISSIONS[4].frog=f;
 const tank=new T.Mesh(new T.BoxGeometry(.6,.4,.4),new T.MeshBasicMaterial({color:0xbfe8ef,transparent:true,opacity:.3,depthWrite:false}));tank.position.set(13.4,.98,-26.7);scene.add(tank);}
const ring=new T.Mesh(new T.RingGeometry(.42,.56,28),new T.MeshBasicMaterial({color:0xf59331,transparent:true,opacity:.9,depthWrite:false}));ring.rotation.x=-PI/2;scene.add(ring);
const arrow=new T.Mesh(new T.ConeGeometry(.2,.42,4),new T.MeshBasicMaterial({color:0xf59331}));arrow.rotation.x=PI;scene.add(arrow);
let coneAt=0,use=null;
function finishMission(m){m.done=true;m.mesh.visible=false;if(m.prop)m.prop.visible=true;toast('Secret mission done: '+m.t,2.6);Snd.good();if(m.id==='bell'){Snd.bell();}drawMissions();}
function nearest(list,r,f){let b=null,bd=r;for(const s of list){if(s.gone||f&&!f(s))continue;const d=hyp(s.x-P.x,s.z-P.z);if(d<bd){bd=d;b=s;}}return b;}
function findUse(){ // the single thing E does right now
  if(P.hidden)return{t:'Step out',go:()=>{P.x=P.hidden.x;P.z=P.hidden.z;P.hidden=null;}};
  if(P.seated)return{t:'Stand up',go:standUp};
  const near=(x,z,r)=>hyp(P.x-x,P.z-z)<r;
  for(const m of MISSIONS)if(!m.done&&near(m.px,m.pz,1.5))return{t:m.act,hold:m.hold,prank:true,go:()=>finishMission(m)};
  if(P.seat&&near(P.seat.x,P.seat.z,1.35)&&roomAt(P.x,P.z)===P.seat.room&&(PH.type===(P.seat.room===ROOM.cafe?'lunch':'class')||PH.type==='pass')){if(P.seat.room===ROOM.cafe&&!P.tray)return{t:'Get lunch first'};return{t:'Sit down',go:()=>{P.seated=P.seat;P.spd=0;P.vx=P.vz=0;evT=4;}};}
  if(near(40.5,-25.2,3.2)&&roomAt(P.x,P.z)===ROOM.cafe&&!P.tray&&(PH.type==='lunch'||PH.type==='pass'))return{t:'Take a tray',go:()=>{P.tray=true;P.act='tray';Snd.good();}};
  if(stars()<5){const s=nearest(students,1.7,s=>s.talkCd<=0&&!['chase','talk','approach'].includes(s.state)&&!(PH.type==='class'&&s.pose==='sit'));if(s&&stars()===0)return{t:'Talk to '+s.name,go:()=>startChat(s)};}
  for(const h of hideSpots)if(near(h.x,h.z,1.05))return{t:h.kind==='locker'?'Hide in the empty locker':'Hide in the stall',go:()=>{P.hidden=h;P.hideT=now;P.spd=0;Snd.hiss(.15,.2,900);}};
  if(near(-9.2,26.4,1.9))return outfitCd>0?{t:`Outfits ready in ${Math.ceil(outfitCd)}s`}:{t:'Change your outfit',hold:1.4,go:()=>{const l=P.look;l.shirt=C(pick(SHIRT));l.pants=C(pick(PANTS));l.hasPack=!l.hasPack;outfitCd=60;if(unseen>.8||!stars()){heat=Math.max(0,stars()-2);toast('New look. They are searching for the old you.',2.6);}else toast('They watched you change. That did nothing.',2.6);Snd.good();}};
  if(PH.type==='class'||PH.type==='gym'){const t=staff.find(s=>s.room===PH.room&&near(s.x,s.z,2.2));if(t&&roomAt(P.x,P.z)===PH.room)return P.passUsed?{t:'You already had a hall pass'}:{t:'Ask for a hall pass',go:()=>{P.pass=24;P.passUsed=true;t.act='talk';t.actT=2;toast('Hall pass: 24 seconds',2);Snd.good();}};}
  if(gumLeft>0)for(const c of cams)if(c.off<=0&&near(c.x,c.z,3.4))return{t:`Gum the camera (${gumLeft} left)`,hold:.9,prank:true,go:()=>{c.off=30;gumLeft--;toast('Camera blocked for 30 seconds',2);Snd.hiss(.12,.2,1200);}};
  return null;}
function standUp(){if(!P.seated)return;const c=freeCell(P.seated.x,P.seated.z);P.x=cellX(c);P.z=cellZ(c);P.seated=null;P.act=P.tray?'tray':null;}

/* ---------- sitting in class: copy the others ---------- */
let evT=5,ev=null;const DO=[['KeyF','F','write','Take notes'],['KeyR','R','hand','Raise your hand'],['KeyL','L','laugh','Laugh at the teacher\'s joke']];
function classEvents(dt){if(!P.seated||PH.type!=='class'){ev=null;return;}
  if(ev){ev.t-=dt;if(ev.t<=0){ev=null;evT=rnd(4,7);setCover(-13,'Everyone did it except you.');Snd.bad();}return;}
  if(dialog)return;evT-=dt;if(evT>0)return;evT=rnd(5,8);
  if(Math.random()<.3){const q=TRIVIA[PH.room.sub];openDialog({who:PH.room.sub+' teacher',q:`${ID.first}! `+q[0],good:q[1],bad:q[2],time:8,done:ok=>setCover(ok?12:-16,ok?'Correct. Very student of you.':'The whole class turned around.')});return;}
  const d=pick(DO);ev={code:d[0],key:d[1],act:d[2],t:3.4,max:3.4,label:d[3]};for(const s of students)if(s.room===PH.room&&s.pose==='sit'&&Math.random()<.85){s.act=d[2];s.actT=rnd(2.4,3.6);}}

/* ---------- HUD ---------- */
let toastT=0;function toast(t,s=2.2){$('toast').textContent=t;$('toast').style.opacity=1;toastT=s;}
const bubbles=Array.from({length:7},()=>{const d=document.createElement('div');$('bubbles').appendChild(d);return{d,c:null,t:0};});
function bubble(c,txt,t=2.5){const b=bubbles.find(b=>b.c===c)||bubbles.find(b=>!b.c);if(!b)return;b.c=c;b.t=t;b.d.textContent=txt;}
function drawMissions(){$('missions').innerHTML=MISSIONS.map(m=>`<li class="${m.done?'done':''}">${m.t}</li>`).join('');}
$('stars').innerHTML='<span>★</span>'.repeat(5);const starEls=[...$('stars').children];
function objective(){const r=PH.type==='pass'?PHASES[pi+1].room:PH.room,nm=r.name+(r.cls?' ('+r.sub+')':'');
  if(stars())return unseen>1.5?['Stay out of sight','Break their view, then hide or blend in',null]:['Run!','Get out of sight of everyone',null];
  if(PH.type==='pass')return['Go to '+nm,PHASES[pi+1].type==='lunch'?'Lunch is next':'Walk. Cameras hate running.',r];
  if(PH.type==='exit')return['Leave by the front doors','Walk out like you own a backpack',{x:0,z:28}];
  if(PH.type==='lunch')return P.seated?['Eat like a human','Stay put, or go cause some trouble',null]:P.tray?['Sit at your spot','It\'s marked in orange',P.seat]:['Get lunch','Take a tray at the counter',{x:40.5,z:-25}];
  if(PH.type==='gym')return coneAt<4?['Run laps with the class',`Touch the cones: ${coneAt} of 4`,{x:CONES[coneAt][0],z:CONES[coneAt][1]}]:['Laps done','You have earned a wander. Ask coach for a pass.',null];
  if(P.pass>0)return['You have a hall pass','Be back before it runs out',P.seat];
  return P.seated?['Act like a student','Copy what the class does',null]:['Sit at your desk in '+nm,'It\'s marked in orange',P.seat];}
let objTarget=null,objPath=null,objT=0,hudT=0;
const fmt=m=>{m=Math.floor(m);const h=Math.floor(m/60);return `${(h+11)%12+1}:${String(m%60).padStart(2,'0')} ${h<12?'AM':'PM'}`;};
function updateHud(dt){
  if(toastT>0&&(toastT-=dt)<=0)$('toast').style.opacity=0;
  const pr=$('prompt');if(ev){pr.style.display='block';$('promptT').innerHTML=`<kbd>${ev.key}</kbd>${ev.label}!`;$('promptBar').style.display='block';$('promptB').style.width=ev.t/ev.max*100+'%';}
  else if(use&&!dialog){pr.style.display='block';$('promptT').innerHTML=(use.go?`<kbd>${use.hold?'Hold E':'E'}</kbd>`:'')+use.t;$('promptBar').style.display=P.busy?'block':'none';if(P.busy)$('promptB').style.width=P.busyT/use.hold*100+'%';}else pr.style.display='none';
  if(dialog)$('dlg').querySelector('.bar i').style.width=dialog.t/dialog.max*100+'%';
  hudT-=dt;if(hudT>0)return;hudT=.1;const st=stars();starEls.forEach((e,i)=>e.className=i<st?'on':'');$('stars').className='hud'+(st&&unseen>1.5?' evade':'');
  const f=clamp(phaseT/PH.len,0,1);$('clock').textContent=fmt(PH.t0+(PH.t1-PH.t0)*f);$('period').textContent=PH.label+(PH.type==='pass'?` · bell in ${Math.ceil(PH.len-phaseT)}s`:'');
  $('extra').textContent=P.pass>0?`Hall pass ${Math.ceil(P.pass)}s`:P.hidden?'Hidden':blend?'Blending in':'';
  const o=objective();$('objT').textContent=o[0];$('objP').textContent=o[1];objTarget=o[2]?(o[2].cx!==undefined?{x:o[2].cx,z:o[2].cz,room:o[2]}:o[2]):null;
  $('spot').style.opacity=alert>.02&&(spotted>0||alert>.2)?1:0;if(offence&&spotted>0)$('spotT').textContent=offence.t;$('spotB').style.width=Math.min(100,alert*100)+'%';
  $('coverT').textContent=cover>65?'One of us':cover>35?'A bit odd':'Suspicious';$('coverB').style.width=cover+'%';$('coverB').style.background=cover>65?'#63c174':cover>35?'#f2c14e':'#e2442f';$('stamB').style.width=P.stam/STAM_MAX*100+'%';
  $('edge').style.opacity=st?clamp(1-hyp(principal.x-P.x,principal.z-P.z)/16,0,.75):0;}
// plan drawing used by both the corner map and the full map
const MS=8,plan=document.createElement('canvas');plan.width=104*MS;plan.height=64*MS;
function drawPlan(){const g=plan.getContext('2d'),X=x=>(x+52)*MS,Z=z=>(z+32)*MS;g.fillStyle='#0c1526';g.fillRect(0,0,plan.width,plan.height);for(const r of ROOMS){g.fillStyle=r.hall?'#5a6c8f':r.open?'#4c7a4a':r.off?'#6b3434':'#2b3b5c';g.fillRect(X(r.x0),Z(r.z0),(r.x1-r.x0)*MS,(r.z1-r.z0)*MS);}
  g.fillStyle='#e9eef8';for(const s of opaque)g.fillRect(X(s.x0)-.5,Z(s.z0)-.5,(s.x1-s.x0)*MS+1,(s.z1-s.z0)*MS+1);g.fillStyle='#8fc3e8';for(const s of tall)if(!opaque.includes(s))g.fillRect(X(s.x0),Z(s.z0),(s.x1-s.x0)*MS,(s.z1-s.z0)*MS);}
function mapOverlay(g,sc,icon,X,Z){
  for(const c of cams){g.fillStyle=c.off>0?'#8892a655':c.sees&&offence?'#ff4433aa':'#ffd23f55';const a=c.cone.geometry.attributes.position.array;g.beginPath();g.moveTo(X(c.x),Z(c.z));for(let i=3;i<a.length;i+=3)g.lineTo(X(a[i]),Z(a[i+2]));g.fill();}
  if(objPath&&objPath.length){g.strokeStyle='#f59331';g.lineWidth=icon*.7;g.setLineDash([icon*1.4,icon]);g.beginPath();g.moveTo(X(P.x),Z(P.z));objPath.forEach(p=>g.lineTo(X(p[0]),Z(p[1])));g.stroke();g.setLineDash([]);}
  const dot=(x,z,c,r)=>{g.fillStyle=c;g.beginPath();g.arc(X(x),Z(z),r,0,7);g.fill();};
  for(const s of students)if(!s.gone)dot(s.x,s.z,s.state==='chase'?'#ff6a5a':'#c9d6ee',icon*(s.state==='chase'?.9:.5));
  for(const m of MISSIONS)if(!m.done){g.fillStyle='#f59331';g.save();g.translate(X(m.x),Z(m.z));g.rotate(PI/4);g.fillRect(-icon*.7,-icon*.7,icon*1.4,icon*1.4);g.restore();}
  for(const m of monitors)dot(m.x,m.z,m.hunting?'#ff4433':'#d8e84a',icon);dot(principal.x,principal.z,'#fff',icon*1.45);dot(principal.x,principal.z,'#e2442f',icon*1.15);
  if(objTarget){g.strokeStyle='#f59331';g.lineWidth=icon*.5;g.beginPath();g.arc(X(objTarget.x),Z(objTarget.z),icon*1.7,0,7);g.stroke();}}
function drawMini(){const cv=$('mini'),g=cv.getContext('2d'),sc=11;g.fillStyle='#0c1526';g.fillRect(0,0,440,340);g.save();g.translate(220,205);g.rotate(-PI/2-Math.atan2(Math.cos(P.yaw),Math.sin(P.yaw)));g.scale(sc/MS,sc/MS);g.drawImage(plan,-(P.x+52)*MS,-(P.z+32)*MS);g.scale(MS/sc,MS/sc);mapOverlay(g,sc,8,x=>(x-P.x)*sc,z=>(z-P.z)*sc);g.restore();
  g.save();g.translate(220,205);g.fillStyle='#fff';g.strokeStyle='#0c1526';g.lineWidth=3;g.beginPath();g.moveTo(0,-15);g.lineTo(11,12);g.lineTo(0,6);g.lineTo(-11,12);g.closePath();g.fill();g.stroke();g.restore();}
function drawBig(){const g=$('big').getContext('2d'),sc=11.4,X=x=>(x+52)*sc+10,Z=z=>(z+32)*sc+75;g.fillStyle='#0c1526';g.fillRect(0,0,1500,900);g.fillStyle='#fff';g.textAlign='left';g.textBaseline='alphabetic';g.font='700 40px Bahnschrift,sans-serif';g.fillText('Hadley Jr High',24,54);g.drawImage(plan,X(-52),Z(-32),104*sc,64*sc);mapOverlay(g,sc,8,X,Z);
  g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';for(const r of ROOMS){g.font=`600 ${r.hall?14:19}px Bahnschrift,sans-serif`;const w=r.name.split(' '),ls=(r.x1-r.x0)*sc<g.measureText(r.name).width+12&&w.length>1?w:[r.name];ls.forEach((l,i)=>{const y=Z(r.cz)+(i-(ls.length-1)/2)*20;g.strokeStyle='#0c1526';g.lineWidth=5;g.strokeText(l,X(r.cx),y);g.fillStyle='#fff';g.fillText(l,X(r.cx),y);});}
  g.fillStyle='#fff';g.beginPath();g.arc(X(P.x),Z(P.z),9,0,7);g.fill();g.strokeStyle='#f59331';g.lineWidth=4;g.stroke();
  const x0=1222;g.textAlign='left';g.fillStyle='#f6efdd';g.fillRect(x0-12,60,276,212);g.fillStyle='#14233f';g.font='700 25px Bahnschrift,sans-serif';g.fillText('YOUR FAKE ID',x0+6,88);g.font='600 20px Bahnschrift,sans-serif';[ID.name,ID.grade+' grade','Homeroom: '+ID.rooms[0].name,'Locker '+ID.locker].forEach((t,i)=>g.fillText(t,x0+6,128+i*34));
  g.fillStyle='#fff';g.font='700 25px Bahnschrift,sans-serif';g.fillText('TODAY',x0,318);PHASES.filter(p=>p.type!=='pass').forEach((p,i)=>{const y=354+27*i;g.fillStyle=p===PH?'#f59331':'#dfe6f3';g.font='600 18px Bahnschrift,sans-serif';g.fillText(fmt(p.t0),x0,y);g.fillText(p.type==='exit'?'Get out':p.room.name,x0+92,y);});
  [['#e2442f','Principal'],['#d8e84a','Hall monitor'],['#ffd23f','Camera view'],['#f59331','Secret mission']].forEach(([c,t],i)=>{g.fillStyle=c;g.fillRect(x0,545+i*30,16,16);g.fillStyle='#fff';g.fillText(t,x0+28,554+i*30);});}

/* ---------- phases ---------- */
function startPhase(i){pi=i;PH=PHASES[i];phaseT=0;P.passUsed=false;P.pass=0;absentT=0;ev=null;coneAt=0;
  if(PH.type==='pass'||PH.type==='exit'){standUp();P.tray=false;P.act=null;assignStudents();releaseStudents();if(PH.type==='exit'){const k=solids.indexOf(frontDoor);if(k>=0)solids.splice(k,1);}}
  else if(i===0)assignStudents();
  if(i>0){Snd.bell();if(PH.type!=='pass')toast(PH.type==='exit'?'Last bell! Get out the front doors.':PH.type==='lunch'?'Lunch. Grab a tray.':`${PH.label}: ${PH.room.sub}`,2.4);}}
function updatePhase(dt){phaseT+=dt;
  const need=(PH.type==='class'&&P.seated)||(PH.type==='lunch'&&P.tray)||(PH.type==='gym'&&roomAt(P.x,P.z)===ROOM.gym);
  if(need&&!PH.here){PH.here=true;attended++;if(phaseT<GRACE){onTime++;setCover(6);}}
  if(!PH.here&&!PH.absent&&phaseT>GRACE+5&&(PH.type==='class'||PH.type==='gym')){PH.absent=true;addStar('Marked absent. They\'re looking for you.');}
  if(PH.type==='class'&&!P.seated&&roomAt(P.x,P.z)===PH.room&&phaseT>GRACE&&P.pass<=0&&!stars()){setCover(-dt*1.6);if(!PH.sat&&phaseT>GRACE+1){PH.sat=true;const t=staff.find(s=>s.room===PH.room);if(t)bubble(t,'Take your seat, please.',3);}}
  if(PH.type==='gym'&&coneAt<4&&hyp(P.x-CONES[coneAt][0],P.z-CONES[coneAt][1])<1.5){coneAt++;Snd.good();if(coneAt===4)setCover(15,'Great hustle. Very convincing.');}
  if(PH.type==='exit'){if(P.z>28.9)return finish(true);if(phaseT>PH.len&&!PH.absent){PH.absent=true;heat=2;addStar('Everyone else went home. You stand out.');}return;}
  if(phaseT>=PH.len)startPhase(pi+1);}

/* ---------- player ---------- */
const keys={};let drag=false;
function updatePlayer(dt){
  P.pass=Math.max(0,P.pass-dt);outfitCd=Math.max(0,outfitCd-dt);P.safe=Math.max(0,(P.safe||0)-dt);if(P.actT>0&&(P.actT-=dt)<=0)P.act=P.tray&&!P.seated?'tray':null;
  P.yaw+=((keys.ArrowLeft?1:0)-(keys.ArrowRight?1:0))*dt*2.2;
  let f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0),r=(keys.KeyD?1:0)-(keys.KeyA?1:0);const frozen=dialog&&dialog.freeze,moving=(f||r)&&!frozen;
  if(P.seated){const s=P.seated;P.x=s.x;P.z=s.z;P.ry=s.ry;P.pose='sit';P.spd=0;if(moving&&!ev&&!dialog){P.upT=(P.upT||0)+dt;if(P.upT>.35){P.upT=0;standUp();}}else P.upT=0;}
  else if(P.hidden){P.pose='stand';P.spd=0;P.x=P.hidden.ix;P.z=P.hidden.iz;P.ry=P.hidden.ry;}
  else{P.pose='stand';
    const wantRun=(keys.ShiftLeft||keys.ShiftRight)&&moving&&!P.busy;if(P.stam<=0)P.tired=true;if(P.stam>1.6)P.tired=false;
    P.grabs=stars()>=5?students.filter(s=>s.state==='chase'&&!(s.slip>0)&&hyp(s.x-P.x,s.z-P.z)<.9).length:0;
    let v=!moving||P.busy?0:wantRun?(P.tired?WINDED:SPRINT):WALK;v*=[1,.86,.72,.5][Math.min(3,P.grabs)];if(dialog)v=Math.min(v,WALK*.7);
    P.stam=clamp(P.stam+dt*(wantRun&&!P.tired?-1:wantRun?.5:moving?1.3:2),0,STAM_MAX);
    const s=Math.sin(P.yaw),c=Math.cos(P.yaw),l=hyp(f,r)||1;f/=l;r/=l;const tx=(s*f-c*r)*v,tz=(c*f+s*r)*v,k=Math.min(1,dt*(v?11:14));P.vx+=(tx-P.vx)*k;P.vz+=(tz-P.vz)*k;
    P.x+=P.vx*dt;P.z+=P.vz*dt;collide(P,.3);P.spd=hyp(P.vx,P.vz);if(P.spd<.05)P.spd=0;if(moving)turnTo(P,Math.atan2(tx,tz),dt*13);
    if(P.grabs>=3){P.hold=(P.hold||0)+dt;if(P.hold>.7)busted({kind:'student'});}else P.hold=0;
    P.foot=(P.foot||0)+P.spd*dt;if(P.foot>(P.spd>5?1.9:1.2)){P.foot=0;Snd.foot(P.spd>5);}}
  let n=0;for(const s of students)if(!s.gone&&s.state!=='chase'&&hyp(s.x-P.x,s.z-P.z)<3.6)n++;blend=n>=3&&P.spd<4&&!P.busy&&(PH.type==='pass'||PH.type==='lunch'||PH.type==='exit'||!!P.seated);
  use=findUse();if(P.busy){if(!keys.KeyE||!use||!use.hold||use.t!==P.busy.t){P.busy=null;P.busyT=0;P.act=null;}else{P.act='reach';P.busyT+=dt;if(P.busyT>=use.hold){const u=use;P.busy=null;P.busyT=0;P.act=null;keys.KeyE=false;u.go();use=null;}}}}
function pressE(){if(dialog||!use||!use.go)return;if(use.hold){P.busy=use;P.busyT=0;}else{const u=use;use=null;u.go();}}

/* ---------- main update ---------- */
let now=0,chatT=2,curiousT=18;
function update(dt){now+=dt;pathBudget=3;
  if(dialog){dialog.t-=dt;if(dialog.t<=0)answer(-1);if(over)return;if(dialog&&dialog.freeze){people().forEach(c=>c.spd*=.8);P.spd=0;return;}}
  updatePhase(dt);if(over)return;updatePlayer(dt);if(over)return;classEvents(dt);
  for(const c of cams){c.off-=dt;if(c.off<=0){if(c.sees&&offence){const a=Math.atan2(P.x-c.x,P.z-c.z)-c.yaw;c.yaw+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*2);c.hold=1;}else if(c.hold>0)c.hold-=dt;else{const t=c.base+Math.sin(now*.55+c.ph)*c.sw,d=Math.atan2(Math.sin(t-c.yaw),Math.cos(t-c.yaw));c.yaw+=clamp(d,-dt*1.4,dt*1.4);}}}
  senseT+=dt;if(senseT>.09){P.safe>0?(alert=0,offence=null):sense(senseT);senseT=0;}
  refreshChase(dt);students.forEach(s=>updateStudent(s,dt));staff.forEach(s=>updateStaff(s,dt));for(const c of [principal,...monitors]){updateHunter(c,dt);if(over)return;}
  separate([...students.filter(s=>!s.gone),...monitors,principal],dt);
  coverSum+=cover*dt;coverN+=dt;
  if((chatT-=dt)<0){chatT=rnd(1.6,4);const s=nearest(shuffle(students),9,s=>PH.type!=='class'&&s.state!=='chase'&&Math.random()<.3);if(s)bubble(s,stars()?pick(['what is happening','are they in trouble?','ooooh']):cover<35?pick(SUS):pick(CHAT));}
  if(PH.type==='pass'||PH.type==='lunch'){if((curiousT-=dt)<0&&!stars()&&!dialog&&!P.seated&&!P.hidden){const s=nearest(students,12,s=>s.talkCd<=0&&['go','spot','locker'].includes(s.state));if(s){s.state='approach';s.pose='stand';s.path=null;s.act=null;s.wait=9;bubble(s,'hey, wait up!',2.5);curiousT=rnd(22,34);}else curiousT=3;}}
  if((objT-=dt)<0){objT=.6;const t=objTarget;objPath=t&&!(t.room&&roomAt(P.x,P.z)===t.room)?findPublicPath(P.x,P.z,t.x,t.z):null;}
  Snd.level=stars();}

/* ---------- drawing ---------- */
const renderer=new T.WebGLRenderer({canvas:$('gl'),antialias:true,powerPreference:'high-performance'});let quality=Math.min(devicePixelRatio,1.5);renderer.setPixelRatio(quality);
const camera=new T.PerspectiveCamera(66,1,.08,220);
const resize=()=>{renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();};addEventListener('resize',resize);resize();
const camPos=new T.Vector3(),frus=new T.Frustum(),pm=new T.Matrix4(),sph=new T.Sphere(new T.Vector3(),1.2),proj=new T.Vector3();let camD=3.2,tour=0,frame=0;
function placeCamera(dt){
  if(!playing&&!over){tour+=dt;const a=tour*.05;camera.position.set(-22+Math.sin(a)*17,1.9,-12.3);camera.lookAt(camera.position.x+8,1.5,-12.6+Math.sin(tour*.2)*.8);return;}
  const s=Math.sin(P.yaw),c=Math.cos(P.yaw),cp=Math.cos(P.pitch),sit=P.seated?1:0,ty=1.5-sit*.25,sx=P.x-c*.32,sz=P.z+s*.32; // slightly over the right shoulder
  let want=P.hidden?.5:3.3;const hit=rayLen(tall,P.x,P.z,-s,-c,want*cp+.35);want=Math.min(want,Math.max(.35,(hit-.3)/cp));
  camD+=(want-camD)*Math.min(1,dt*(want<camD?30:5));const y=clamp(ty+Math.sin(P.pitch)*camD+.12,.35,WALL_H-.22);
  const o={x:sx-s*cp*camD,z:sz-c*cp*camD};for(const q of tall){const px=clamp(o.x,q.x0,q.x1),pz=clamp(o.z,q.z0,q.z1),dx=o.x-px,dz=o.z-pz,d=hyp(dx,dz);if(d<.18&&d>1e-5){o.x=px+dx/d*.18;o.z=pz+dz/d*.18;}}
  camPos.set(o.x,y,o.z);camera.position.copy(camPos);camera.lookAt(sx+s*4*cp,ty-Math.sin(P.pitch)*4,sz+c*4*cp);
  const fv=66+(P.spd>6?7:0);if(Math.abs(camera.fov-fv)>.1){camera.fov+=(fv-camera.fov)*Math.min(1,dt*5);camera.updateProjectionMatrix();}}
function render(dt){frame++;placeCamera(dt);camera.updateMatrixWorld();pm.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frus.setFromProjectionMatrix(pm);
  beginPeople();const cp=camera.position;for(const c of people()){if(c.gone)continue;const d=hyp(c.x-cp.x,c.z-cp.z);if(d<1.2&&playing){c.t+=dt;continue;}sph.center.set(c.x,1,c.z);if(d>70||!frus.intersectsSphere(sph)||(d>6&&!canSee(cp.x,cp.z,c.x,c.z)&&!canSee(cp.x,cp.z,c.x+.5,c.z+.5)&&!canSee(cp.x,cp.z,c.x-.5,c.z-.5))){c.t+=dt;continue;}drawPerson(c,dt,d<17);}
  if((playing||over)&&!P.hidden&&camD>.75)drawPerson(P,dt,true);endPeople();
  cams.forEach((c,i)=>{const g=camGroup[i];g.rotation.y=c.yaw;c.gum.visible=c.off>0;const hot=c.sees&&offence&&playing;c.led.material.color.set(c.off>0?0x333333:hot?0xff2211:0x33ff66);c.cone.visible=c.off<=0&&playing;if(c.cone.visible&&(frame+i)%2===0)shapeCone(c.cone,c.x,c.z,c.yaw,CAM_HALF,CAM_RANGE,tall);c.cone.material.color.set(hot?0xff2a1a:0xffd75a);c.cone.material.opacity=hot?.5:.26;});
  for(const s of staff)if(s.home.cone){const m=s.home.cone;m.visible=playing&&roomAt(P.x,P.z)===s.room;if(m.visible)shapeCone(m,s.x,s.z,s.ry,.7,9);m.material.color.set(s.sees?0xff2a1a:0xffd75a);}
  for(const m of MISSIONS)if(!m.done){m.mesh.rotation.y+=dt*2;m.mesh.position.y=m.y+.45+Math.sin(now*2.5)*.05;}
  const fr=MISSIONS[4].frog;if(MISSIONS[4].done){fr.userData.t=(fr.userData.t||0)+dt;const t=fr.userData.t;fr.position.set(Math.max(1,13.4-t*1.3),.1+Math.abs(Math.sin(t*5))*.45,Math.min(-16,-26.7+t*1.2));fr.rotation.y=-.8;}
  const t=playing&&objTarget&&!objTarget.room?objTarget:playing&&objTarget&&objTarget.room?objTarget:null;ring.visible=arrow.visible=!!t&&!P.seated;if(t){ring.position.set(t.x,.04,t.z);arrow.position.set(t.x,2.1+Math.sin(now*4)*.1,t.z);arrow.rotation.y=now*2;}
  for(const b of bubbles){if(b.c){b.t-=dt;proj.set(b.c.x,1.95*b.c.look.scale/1.05,b.c.z);const far=proj.distanceTo(cp);proj.project(camera);if(b.t<=0||b.c.gone||over){b.c=null;b.d.style.left='-999px';continue;}const ok=proj.z<1&&far<16&&canSee(cp.x,cp.z,b.c.x,b.c.z);b.d.style.left=ok?(proj.x*.5+.5)*innerWidth+'px':'-999px';b.d.style.top=(-proj.y*.5+.5)*innerHeight+'px';}}
  renderer.render(scene,camera);}

/* ---------- start, pause, finish ---------- */
let paused=false,bigOn=false;
function begin(){Snd.start();planDay();P.look=ID.look;drawMissions();$('title').hidden=true;$('hud').hidden=false;playing=true;PH=PHASES[0];startPhase(0);toast(`You are ${ID.name}, ${ID.grade} grade. Remember that.`,4.5);lock();}
function lock(){const c=$('gl');try{const p=c.requestPointerLock&&c.requestPointerLock();if(p&&p.catch)p.catch(()=>{});}catch(e){}}
function setPause(p){if(!playing||over)return;paused=p;$('pause').hidden=!p;for(const k in keys)keys[k]=false;if(p)Snd.level=0;else lock();}
const G=p=>p>=.93?'A+':p>=.85?'A':p>=.75?'B':p>=.6?'C':p>=.45?'D':'F';
function finish(won,why){if(over)return;over=true;playing=false;dialog=null;$('dlg').style.display='none';Snd.level=0;won?Snd.good():Snd.bad();if(document.exitPointerLock)document.exitPointerLock();
  const done=MISSIONS.filter(m=>m.done).length,avg=coverN?coverSum/coverN:0,s=[onTime/5,avg/100,done/5,1-maxStars/5],total=won?.4+.15*s[0]+.15*s[1]+.22*s[2]+.08*s[3]:Math.min(.44,pi/24);let best='';try{const b=+localStorage.hadleyBest||0;if(total>b)localStorage.hadleyBest=total;best=b?`Best so far: ${G(Math.max(b,total))}`:'';}catch(e){}
  $('end').innerHTML=`<div class="copy"><h1>${won?'You got away with it':'Busted'}</h1><p>${won?(done===5?'A full day, every secret mission, and nobody knows your real name.':'You walked out the front doors with everyone else. Nobody suspects a thing.'):why}</p><p>${best}</p><div class="row"><button id="again">Play again</button></div></div>
   <div class="report"><h2>Report card: ${ID.name}</h2><table><tr><td>On time to class</td><td>${onTime} of 5</td></tr><tr><td>Blending in</td><td>${Math.round(avg)}%</td></tr><tr><td>Secret missions</td><td>${done} of 5</td></tr><tr><td>Most stars</td><td>${maxStars}</td></tr></table><div class="g">${G(total)}</div></div>`;
  setTimeout(()=>{$('end').hidden=false;$('hud').hidden=true;$('again').onclick=()=>location.reload();$('again').focus();},won?300:900);}
addEventListener('keydown',e=>{if(!playing)return;if(e.code==='Tab'||e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();if(paused)return;const first=!keys[e.code];keys[e.code]=true;if(!first||e.repeat)return;
  if(e.code==='KeyE')pressE();else if(e.code==='Tab'&&!(dialog)){bigOn=!bigOn;$('big').style.display=bigOn?'block':'none';}else if(e.code==='KeyN'){Snd.toggle();toast(Snd.on?'Sound on':'Sound off',1.2);}
  else if(/^(Digit|Numpad)[1-3]$/.test(e.code)&&dialog)answer(+e.code.slice(-1)-1);
  else if(DO.some(d=>d[0]===e.code)&&P.seated){P.act=DO.find(d=>d[0]===e.code)[2];P.actT=2;if(ev){if(ev.code===e.code){setCover(8);Snd.good();toast('Nice. Totally normal.',1.3);}else{setCover(-8,'Wrong move. People are looking.');Snd.bad();}ev=null;evT=rnd(4,7);}}});
addEventListener('keyup',e=>{keys[e.code]=false;});addEventListener('blur',()=>{for(const k in keys)keys[k]=false;});
addEventListener('mousemove',e=>{if(!playing||paused||!(document.pointerLockElement||drag))return;P.yaw-=clamp(e.movementX,-200,200)*.0026;P.pitch=clamp(P.pitch+clamp(e.movementY,-200,200)*.0021,-.5,.85);});
$('gl').addEventListener('mousedown',()=>{if(playing&&!paused){drag=true;if(!document.pointerLockElement)lock();}});addEventListener('mouseup',()=>drag=false);
let hadLock=false;document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement)hadLock=true;else if(hadLock){hadLock=false;setPause(true);}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)setPause(true);});
$('play').onclick=begin;$('reroll').onclick=newIdentity;$('resume').onclick=()=>setPause(false);$('quit').onclick=()=>location.reload();

newIdentity();planDay();PH=PHASES[0];populate();drawPlan();assignStudents();
let last=performance.now(),slow=0;
function loop(t){const dt=Math.min(.05,(t-last)/1000);slow=slow*.97+(t-last)*.03;last=t;if(!DEBUG||!window.__hold){if(playing&&!paused){update(dt);if(playing||over)updateHud(dt);if(frame%2===0&&playing)drawMini();if(bigOn&&frame%6===0)drawBig();}
    else if(!playing&&!over){now+=dt;pathBudget=3;students.forEach(s=>updateStudent(s,dt));separate(students,dt);}if(!paused)render(dt);
    if(frame%150===149&&slow>29&&quality>.7){quality=Math.max(.7,quality-.2);renderer.setPixelRatio(quality);resize();}}requestAnimationFrame(loop);}
requestAnimationFrame(loop);
if(DEBUG)window.__g=s=>eval(s);
