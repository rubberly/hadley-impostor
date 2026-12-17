'use strict';
const $=id=>document.getElementById(id),DEBUG=/[?&]debug/.test(location.search);
/* ---------- tuning ---------- */
const WALK=3.2,SPRINT=7.8,WINDED=4.9,STAM_MAX=11,CLASS_LEN=46,PASS_LEN=46,GRACE=11,CAM_RANGE=15,CAM_HALF=.42,
  PRINCIPAL_SPD=s=>4.8+s*.14,MONITOR_SPD=s=>4.6+s*.14,MOB_SPD=4.7,MOB_SHARE=.4,N_STUDENTS=60;
const ballGeo=new T.SphereGeometry(1,14,10),CC={or:C(0xf58a2a),red:C(0xff2a1a),yel:C(0xffcf4a),grn:C(0x33ff66),off:C(0x333333)},baseY=z=>isUp(z)?FH:0,BUS_DOOR={x:BUSES[1]-3.25,z:40.6};

/* ---------- the fake identity ---------- */
const FIRST=['Alex','Jordan','Sam','Riley','Casey','Max','Quinn','Avery','Charlie','Jamie','Drew','Skyler'],LAST=['Parker','Nguyen','Brooks','Rivera','Cole','Kim','Foster','Patel','Hayes','Lopez','Reed','Grant'];
const ID={};
function newIdentity(){ID.first=pick(FIRST);ID.last=pick(LAST);ID.name=ID.first+' '+ID.last;ID.grade=pick(['6th','7th','8th']);ID.locker=100+(Math.random()*799|0);ID.rooms=shuffle(ROOMS.filter(r=>r.cls)).slice(0,3);ID.look=makeLook('player');
  const el=$('idcard');el.innerHTML=`<header>HADLEY JUNIOR HIGH</header><canvas width="150" height="150"></canvas><dl><dt>Name</dt><dd>${ID.name}</dd><dt>Grade</dt><dd>${ID.grade}</dd><dt>Homeroom</dt><dd>${ID.rooms[0].name}</dd><dt>Locker</dt><dd>${ID.locker}</dd></dl><footer>WILDCAT (DEFINITELY)</footer>`;
  portrait();}
// The card photo is the real character, drawn on its own layer.
const portCam=new T.PerspectiveCamera(22,1,.1,20);portCam.layers.set(1);for(const k in MODEL)MODEL[k].mesh.layers.enable(1);hemi.layers.enable(1);sun.layers.enable(1);
function portrait(){const cv=document.querySelector('#idcard canvas');if(!cv||playing)return;const g=cv.getContext('2d'),me={kind:'x',x:0,z:60,ry:.3,spd:0,pose:'stand',act:null,look:ID.look,clip:'idle',ct:1,old:null,ot:0,fade:0,ts:1},S=ID.look.scale,w=renderer.domElement.width,h=renderer.domElement.height,n=Math.min(w,h);
  beginPeople();drawPerson(me,0);endPeople();portCam.aspect=w/h;portCam.updateProjectionMatrix();portCam.position.set(0,1.6*S+LOW,61.45);portCam.lookAt(0,1.53*S+LOW,60);const enc=renderer.outputEncoding;renderer.outputEncoding=T.sRGBEncoding;renderer.setRenderTarget(null);renderer.setClearColor(0x9cc4dc,1);const f=scene.fog;scene.fog=null;renderer.render(scene,portCam);scene.fog=f;g.drawImage(renderer.domElement,(w-n)/2,(h-n)/2,n,n,0,0,150,150);renderer.outputEncoding=enc;}

/* ---------- day plan ---------- */
let PHASES=[],pi=0,phaseT=0,PH=null;
function planDay(){const [a,b,c]=ID.rooms,P=(r,n,label)=>({type:'pass',len:n||PASS_LEN,room:r,label});
  PHASES=[P(a,60,'Before school'),{type:'class',len:CLASS_LEN,room:a,label:'Period 1'},P(b),{type:'class',len:CLASS_LEN,room:b,label:'Period 2'},P(ROOM.cafe),{type:'lunch',len:CLASS_LEN,room:ROOM.cafe,label:'Lunch'},P(ROOM.gym),{type:'gym',len:CLASS_LEN+8,room:ROOM.gym,label:'Period 3'},P(c),{type:'class',len:CLASS_LEN,room:c,label:'Period 4'},{type:'exit',len:90,room:ROOM.v4,label:'Last bell'}];
  const t=[470,490,545,550,605,610,650,655,710,715,770,790];PHASES.forEach((p,i)=>{p.t0=t[i];p.t1=t[i+1];if(p.type==='pass'&&!p.label)p.label='Passing period';});}

/* ---------- people ---------- */
const P=makePerson('player',-14,37.4,PI);Object.assign(P,{stam:STAM_MAX,yaw:PI,pitch:.16,hidden:null,seated:null,pass:0,tray:false,vx:0,vz:0,grabs:0});
const students=[],staff=[],monitors=[];let principal;
const people=()=>[...students,...staff,...monitors,principal];
function populate(){
  for(let i=0;i<N_STUDENTS;i++){const r=i%5<3?{x0:-27,x1:22,z0:33.5,z1:40}:pick(ROOMS.filter(q=>q.hall)),q=freeCell(rnd(r.x0+1.2,r.x1-1.2),rnd(r.z0+1.2,r.z1-1.2)),s=makePerson('student',cellX(q),cellZ(q),rnd(6));s.name=pick(FIRST);s.state='idle';s.wait=0;s.talkCd=0;s.path=null;s.pk=0;s.mob=i<Math.round(N_STUDENTS*MOB_SHARE);students.push(s);}
  teacherSpots.push({room:OUT,x:6,z:36,ry:0,staff:'yard',turn:1},{room:OUT,x:26,z:-46,ry:PI/2,staff:'yard',turn:1});for(const s of teacherSpots)if(s.turn&&s.staff!=='coach')s.cone=coneMesh();
  for(const t of teacherSpots){const s=makePerson('teacher',t.x,t.z,t.ry);s.home=t;s.room=t.room;s.staff=t.staff;s.turnT=rnd(5);staff.push(s);}
  principal=makePerson('principal',5.5,18.4,-PI/2);const m1=makePerson('monitor',-27.5,-12.5,0),m2=makePerson('monitor',27.5,12.5,PI);m2.z+=OFF;monitors.push(m1,m2);
  for(const c of [principal,m1,m2]){c.path=null;c.pk=0;c.wait=1;c.state='patrol';}
}
const PATROL=[[-27.5,-12.5],[0,-12.5],[27.5,-12.5],[-27.5,12.5],[0,12.5],[27.5,12.5],[0,0],[-27.5,0],[27.5,0],[0,24],[-27.5,-12.5+OFF],[0,-12.5+OFF],[27.5,-12.5+OFF],[-27.5,12.5+OFF],[0,12.5+OFF],[27.5,12.5+OFF],[0,OFF]];
const hopFloor=(c,z)=>{if(isUp(c.z)===isUp(z))return false;c.z+=isUp(z)?OFF:-OFF;return true;}; // the landings overlap, so this does not move anybody
const turnTo=(c,a,k)=>{let d=a-c.ry;d=Math.atan2(Math.sin(d),Math.cos(d));c.ry+=d*Math.min(1,k);};
let pathBudget=0;
function route(c,x,z){if(pathBudget<=0)return false;pathBudget--;c.path=(c.kind==='student'?findPublicPath:findPath)(c.x,c.z,x,z)||[];c.pk=0;c.dest=[x,z];return true;}
// Walk along c.path. Returns true on arrival.
function follow(c,spd,dt){if(!c.path)return false;const w=c.path[c.pk];if(!w){c.spd=0;return true;}if(hopFloor(c,w[1])){c.x=w[0];c.z=w[1];c.pk++;return c.pk>=c.path.length;}
  const dx=w[0]-c.x,dz=w[1]-c.z,d=hyp(dx,dz),st=spd*dt;turnTo(c,Math.atan2(dx,dz),dt*9);c.spd+=(spd-c.spd)*Math.min(1,dt*6);
  if(d<=st+.06){c.x=w[0];c.z=w[1];c.pk++;if(c.pk>=c.path.length){c.spd=0;return true;}}else{c.x+=dx/d*st;c.z+=dz/d*st;}return false;}
function separate(list,dt,r=.62){for(let i=0;i<list.length;i++){const a=list[i];if(a.pose==='sit'||a.spd<.2)continue;for(let j=0;j<list.length;j++){const b=list[j];if(i===j||b.pose==='sit')continue;const dx=a.x-b.x,dz=a.z-b.z,d2=dx*dx+dz*dz;if(d2>r*r||d2<1e-6)continue;const d=Math.sqrt(d2),f=(r-d)*Math.min(1,dt*6),nx=a.x+dx/d*f-dz/d*f*.5,nz=a.z+dz/d*f+dx/d*f*.5;if(!grid[cellOf(nx,nz)]){a.x=nx;a.z=nz;}}}}

/* ---------- student life ---------- */
const spotFor=(s,x,z,ry,sit)=>{s.goal={x,z,ry,sit};};
function assignStudents(){ // decide where every student belongs in the coming period
  const next=PH.type==='pass'?PHASES[pi+1]:PH,order=shuffle(students);students.forEach(s=>s.laps=false);
  if(next.type==='lunch'){const all=ROOM.cafe.seats,n=NET.count(),seats=shuffle(n>1?all.slice(n):all);P.seat=n>1?all[NET.rank()]:seats.pop();order.forEach((s,i)=>{const q=seats[i];s.room=ROOM.cafe;spotFor(s,q.x,q.z,q.ry,true);});return;}
  if(next.type==='exit'){order.forEach(s=>{s.room=null;spotFor(s,pick(BUSES)-3.25,40.6,0,false);});return;}
  const first=next.room,others=shuffle(ROOMS.filter(r=>r.cls&&r!==first)).slice(0,4),rooms=[first,...others],kept=new Set();
  if(next.type==='class'){const front=first.seats.filter((_,i)=>i>=3),n=NET.count();P.seat=n>1?front[NET.rank()*2%front.length]:pick(front);for(let i=0;i<n&&n>1;i++)kept.add(front[i*2%front.length]);}else P.seat=null;
  const free=new Map(rooms.map(r=>[r,shuffle(r.seats.filter(q=>q!==P.seat&&!kept.has(q)))]));
  order.forEach((s,i)=>{let r=rooms[i%5];if(r!==ROOM.gym&&!free.get(r).length)r=rooms.find(q=>q!==ROOM.gym&&free.get(q).length);s.room=r;if(r===ROOM.gym){s.laps=true;spotFor(s,rnd(-44,-34),rnd(-24,-8),rnd(6),false);}else{const q=free.get(r).pop();spotFor(s,q.x,q.z,q.ry,true);}});
}
function releaseStudents(){students.forEach(s=>{s.state='leave';s.wait=rnd(.3,PH.type==='exit'?9:6);s.viaLocker=PH.type!=='exit'&&Math.random()<.4;s.act=null;});}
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
    if(s.viaLocker){let b=null,bd=1e9;for(let k=0;k<9;k++){const q=pick(lockerSpots),d=hyp(q.x-s.x,q.z-s.z)+hyp(q.x-s.goal.x,q.z-s.goal.z)*.6;if(d<bd){bd=d;b=q;}}if(route(s,b.x,b.z)){s.state='toLocker';s.lock=b;s.viaLocker=false;}}
    else if(route(s,s.goal.x,s.goal.z))s.state='go';return;}
  const late=PH.type!=='pass'&&PH.type!=='exit';
  if(s.state==='toLocker'){if(late){s.state='leave';s.wait=0;return;}if(follow(s,s.look.scale*3.2,dt)){s.state='locker';s.wait=rnd(2,6);}return;}
  if(s.state==='locker'){s.spd=0;turnTo(s,s.lock.ry,dt*7);s.act=s.wait>1?'reach':null;if((s.wait-=dt)<0||late){s.act=null;s.state='leave';s.wait=0;}return;}
  if(s.state==='go'){if(follow(s,late?4.4:s.look.scale*3.35,dt)){if(PH.type==='exit'){s.gone=true;return;}s.state='spot';s.x=s.goal.x;s.z=s.goal.z;}return;}
  if(s.state==='spot'){
    if(s.laps&&PH.type==='gym'){if(!s.path||follow(s,4.3+s.look.scale*.5,dt)){s.lap=((s.lap??(s.id%4))+1)%4;const [x,z]=CONES[s.lap];route(s,x+(x<-40?1:-1)*rnd(.4,1.6),z+(z<-16?1:-1)*rnd(.4,1.6));}return;}
    s.spd=0;turnTo(s,s.goal.ry,dt*7);s.pose=s.goal.sit?'sit':'stand';
    if(PH.type==='lunch'&&!s.act&&Math.random()<dt*.12){s.act=pick(['talk','laugh','write']);s.actT=rnd(1,2.5);}
    if(PH.type==='class'&&!s.act&&Math.random()<dt*.05){s.act='write';s.actT=rnd(2,4);}return;}
  if(s.state==='idle'){s.spd=0;if((s.wait-=dt)<-rnd(2,9)){s.state='leave';s.wait=0;s.viaLocker=Math.random()<.6;}}
}

/* ---------- cameras ---------- */
const CAMS=[[-29.2,-14.1,PI/2,.5],[1.9,-14.2,0,1.35],[29.2,-14.1,-PI/2,.5],[-29.2,14,PI/2,.5],[-4,14.3,PI,1.35],[29.2,14,-PI/2,.5],[-25.7,9,PI,.45],[25.7,-9,0,.45],[2,-9.4,0,.4]];
const cams=[...CAMS,[1.9,28.2,PI,.4],[2.1,29.6,0,.5,1],...CAMS.map(([x,z,a,w])=>[x,z+OFF,a,w])].map(([x,z,a,sw,out],i)=>({x,z,out,base:a,sw,ph:i*1.7,yaw:a,off:0,sees:false}));
const CONE_N=14,coneMeshes=[];
function coneMesh(){const g=new T.BufferGeometry(),n=CONE_N+2,idx=[];g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));const u=new Float32Array(n*3);g.setAttribute('color',new T.BufferAttribute(u,3));for(let i=0;i<CONE_N;i++)idx.push(0,i+1,i+2);g.setIndex(idx);
  const m=new T.Mesh(g,new T.MeshBasicMaterial({color:C(0xffffff),transparent:true,opacity:.3,depthWrite:false,side:T.DoubleSide}));m.frustumCulled=false;m.renderOrder=2;scene.add(m);coneMeshes.push(m);return m;}
function shapeCone(m,x,z,yaw,half,range,walls=opaque){const a=m.geometry.attributes.position,p=a.array;const y=(!isUp(z)&&z>29?LOW:baseY(z))+.04,rz=realZ(z);p[0]=x;p[1]=y;p[2]=rz;for(let i=0;i<=CONE_N;i++){const q=yaw-half+i/CONE_N*half*2,dx=Math.sin(q),dz=Math.cos(q),l=rayLen(walls,x,z,dx,dz,range);p[i*3+3]=x+dx*l;p[i*3+4]=y;p[i*3+5]=rz+dz*l;}a.needsUpdate=true;}
const camGroup=cams.map(c=>{c.cone=coneMesh();const g=new T.Group(),b=new T.Mesh(new T.BoxGeometry(.2,.2,.46),new T.MeshLambertMaterial({color:C(0xe9ecf1)})),l=new T.Mesh(new T.CylinderGeometry(.075,.085,.12,12),new T.MeshLambertMaterial({color:C(0x1a1d28)})),led=new T.Mesh(new T.SphereGeometry(.035,8,6),new T.MeshBasicMaterial({color:C(0xff3322)})),gum=new T.Mesh(new T.SphereGeometry(.11,10,8),new T.MeshLambertMaterial({color:C(0xff7fb4)})),arm=new T.Mesh(new T.CylinderGeometry(.03,.03,.4,8),new T.MeshLambertMaterial({color:C(0x8d96a6)}));
  l.rotation.x=PI/2;l.position.z=.27;led.position.set(.06,.13,.1);gum.position.z=.35;gum.scale.z=.5;gum.visible=false;b.add(l,led,gum);b.rotation.x=.42;arm.position.y=.24;g.add(b,arm);g.position.set(c.x,2.95+baseY(c.z),realZ(c.z));scene.add(g);c.led=led;c.gum=gum;return g;});
function seesPlayer(x,z,yaw,half,range){if(P.hidden||!playing)return false;const split=isUp(z)!==isUp(P.z);if(split){const r=roomAt(x,z);if(!r.stair||!roomAt(P.x,P.z).stair||r.x0!==roomAt(P.x,P.z).x0)return false;}const dx=P.x-x,dz=realZ(P.z)-realZ(z),d=hyp(dx,dz);if(d>range*(blend?.6:1))return false;let a=Math.atan2(dx,dz)-yaw;a=Math.atan2(Math.sin(a),Math.cos(a));if(Math.abs(a)>half&&d>1.1)return false;return split||canSee(x,z,P.x,P.z);}

/* ---------- trouble ---------- */
let playing=false,over=false,heat=0,alert=0,cover=80,blend=false,unseen=0,spotted=0,lastKnown={x:0,z:0},offence=null,absentT=0,maxStars=0,coverSum=0,coverN=0,catches=0,outfitCd=0,gumLeft=3,onTime=0,attended=0,warned=false,muteToast=0,resisting=0;
const stars=()=>Math.min(5,Math.floor(heat+.001));
function addStar(why){const b=stars();heat=Math.min(5,b+1);alert=0;unseen=0;lastKnown={x:P.x,z:P.z};maxStars=Math.max(maxStars,stars());Snd.star();
  toast(stars()===5?'FIVE STARS. The students are after you too!':why,2.8);
  if(b===0){say(pick(['Stop right there!','You! Come here!','Hold it!']));Snd.whistle();}else if(stars()===3)say('Hall monitors! After that kid!');else if(stars()===5)say('Attention students. That is not a student. Catch them!');}
function setCover(d,why){const was=cover;cover=clamp(cover+d,0,100);if(why&&Math.abs(d)>=5)toast(why,2);if(cover<=0){cover=45;addStar('Your cover is blown!');}else if(was>=30&&cover<30){const n=nearest(students,8);if(n)bubble(n,pick(SUS),3);}}
function findOffence(){ // what is the player doing right now that a student should not be?
  const r=roomAt(P.x,P.z);
  if(P.busy&&P.busy.prank)return{t:'Caught red-handed',rate:1.5,bad:1};
  if(P.h>.3&&!P.air&&!r.out)return{t:'Standing on the furniture',rate:.6};
  if(r.off)return{t:'Staff only',rate:.8,bad:1};
  if((r.hall||r.stair)&&P.spd>5)return{t:r.stair?'Running on the stairs':'Running in the halls',rate:.75};
  if(PH.type!=='pass'&&PH.type!=='exit'&&phaseT>GRACE&&P.pass<=0){if(r.out)return{t:'Outside during class',rate:.55};if(r.hall||r.open||r.stair)return{t:'Out of class, no pass',rate:.5};if(r.cls&&r!==PH.room)return{t:'Wrong classroom',rate:.6};}
  return null;}
let senseT=0;
function sense(dt){
  offence=findOffence();let seen=false,by=null;const st=stars(),here=roomAt(P.x,P.z);
  for(const c of cams){c.sees=c.off<=0&&(c.out?here.out:here.hall)&&seesPlayer(c.x,c.z,c.yaw,CAM_HALF+.04,CAM_RANGE);if(c.sees){seen=true;by='camera';}}
  for(const s of staff){s.sees=seesPlayer(s.x,s.z,s.ry,s.home.turn?.7:1.15,s.room.out?16:s.home.turn?10:18)&&(roomAt(P.x,P.z)===s.room||!s.room.cls);if(s.sees){seen=true;by='staff';}}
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
  const all=[principal,...monitors,...students.filter(s=>s.state==='chase')].filter(c=>NET.mine(c)&&(c.hunting||c.state==='chase'));
  if(unseen>1.2&&all.some(c=>hyp(c.x-lastKnown.x,c.z-lastKnown.z)<1.6)){for(let k=0;k<20;k++){const x=lastKnown.x+rnd(-14,14),z=lastKnown.z+rnd(-14,14),c=cellOf(x,z);if(!grid[c]&&chaseDist[c]>=0){lastKnown={x,z};break;}}}
  const c=freeCell(lastKnown.x,lastKnown.z);if(c!==chaseCell){chaseCell=c;flood(chaseDist,c);}}
function chaseStep(c,spd,dt){
  if(isUp(c.z)!==isUp(P.z)&&hyp(c.x-P.x,realZ(c.z)-realZ(P.z))<3&&onLanding(c.x,c.z)&&onLanding(P.x,P.z))hopFloor(c,P.z); // no dodging by stepping across a landing
  if(c.slip>0){c.slip-=dt;c.spd*=.9;return;}
  let tx=lastKnown.x,tz=lastKnown.z;
  if(!walkable(c.x,c.z,tx,tz)){let k=freeCell(c.x,c.z),best=k;for(let i=0;i<9;i++){const n=downhill(chaseDist,k);if(n===k)break;k=n;if(walkable(c.x,c.z,cellX(k),cellZ(k)))best=k;}if(best===freeCell(c.x,c.z))best=downhill(chaseDist,best);tx=cellX(best);tz=cellZ(best);}
  if(hopFloor(c,tz))return;
  const dx=tx-c.x,dz=tz-c.z,d=hyp(dx,dz);c.act=hyp(P.x-c.x,P.z-c.z)<5?'grab':null;
  if(d<.12){c.spd*=.8;return;}turnTo(c,Math.atan2(dx,dz),dt*10);c.spd+=(spd-c.spd)*Math.min(1,dt*3.5);const st=Math.min(d,c.spd*dt);c.x+=dx/d*st;c.z+=dz/d*st;}
function updateHunter(c,dt){const st=stars(),need=c.kind==='principal'?1:3,hunt=st>=need;
  if(hunt){if(!c.hunting){c.hunting=true;c.path=null;c.slip=c.kind==='principal'?.5:.3;c.angry=true;}
    chaseStep(c,c.kind==='principal'?PRINCIPAL_SPD(st):MONITOR_SPD(st),dt);
    const d=hyp(P.x-c.x,P.z-c.z);if(P.hidden){if(d<2&&c.seenAt>P.hideT-.9){P.hidden=null;busted(c);}}else if(d<(P.h>.3&&!P.air?1.8:.95)&&walkableLoose(c))busted(c);return;}
  if(c.hunting){c.hunting=false;c.angry=false;c.act=null;c.path=null;c.wait=1;}
  if(!c.path){c.spd*=.8;if((c.wait-=dt)>0){c.ry+=Math.sin(c.t*.9)*dt*.8;return;}const t=c.kind==='principal'&&Math.random()<.2?[11.4,23.6]:pick(PATROL);route(c,t[0]+rnd(-1,1),t[1]+rnd(-1,1));}
  else if(follow(c,2.1,dt)){c.path=null;c.wait=rnd(1.5,4);}}
const walkableLoose=c=>P.h>.3||rayLen(solids,c.x,c.z,(P.x-c.x)||1e-6,(P.z-c.z)||1e-6,1)>=1;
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
const TRIVIA={English:['Which word is a verb?','Run',['Purple','Table']],Math:['3x + 7 = 22. What is x?','5',['7','15']],Science:['What is H₂O?','Water',['Salt','A robot']],Spanish:['How do you say "school"?','Escuela',['Escalera','Schoolo']],History:['When was the Declaration signed?','1776',['1976','Last Tuesday']],Geography:['How many continents are there?','7',['5','50']],Health:['How much sleep do you need?','About 9 hours',['None','31 hours']],Band:['How many lines are on a staff?','5',['4','88']],Art:['Blue and yellow make...','Green',['Orange','Paint']],Drama:['What does "break a leg" mean?','Good luck',['Call a doctor','Break a leg']],'Tech Ed':['What goes on before the saw does?','Safety glasses',['Nothing','A hat']],Writing:['What ends a sentence?','A period',['A nap','Lunch']],Algebra:['In y = mx + b, what is m?','The slope',['The mountain','Monday']],Biology:['What is the powerhouse of the cell?','Mitochondria',['The battery','The charger']],French:['How do you say "hello"?','Bonjour',['Baguette','Goodbye']],Civics:['How many branches of government?','3',['1','A whole tree']],Reading:['Who tells the story?','The narrator',['The stapler','The cover']],Geometry:['How many sides does a hexagon have?','6',['5','Hex']],Journalism:['What comes first in a news story?','The lead',['The crossword','The ads']],'Earth Science':['Which rock comes from lava?','Igneous',['Sedimentary','Dwayne']],Debate:['What backs up a claim?','Evidence',['Yelling','Vibes']],Robotics:['What tells a robot what to do?','Its program',['Its feelings','Its mom']],Choir:['What do you warm up before singing?','Your voice',['The piano','Soup']],'Study Hall':['What do we do in the library?','Read quietly',['Yell','Parkour']],Coding:['What does a loop do?','Repeats code',['Ties shoes','Deletes the internet']]};
let dialog=null;
function openDialog(o){bigOn=false;$('big').style.display='none';const opts=shuffle([{t:o.good,ok:true},...o.bad.map(t=>({t,ok:false}))]);dialog={...o,opts,t:o.time||9,max:o.time||9};
  $('dlg').innerHTML=`<div class="who">${o.who}</div><div class="q">${o.q}</div>${opts.map((p,i)=>`<div class="o"><kbd>${i+1}</kbd>${p.t}</div>`).join('')}<div class="bar"><i></i></div>`;$('dlg').style.display='block';}
function answer(i){if(!dialog)return;const d=dialog;if(i>=d.opts.length)return;dialog=null;$('dlg').style.display='none';const ok=i>=0&&d.opts[i].ok;ok?Snd.good():Snd.bad();d.done(ok,i<0);}
function startChat(s,came){s.state='talk';NET.hold=s;s.own=NET.id;s.path=null;s.talkCd=45;s.act='talk';s.actT=3;const id=Math.random()<.45,q=id?pick(idQuestions()):(a=>({q:a[0],a:a[1],b:a[2]}))(pick(SMALL));
  openDialog({who:s.name,q:(id?pick(['Hey, quick question. ','Wait. ','I forgot, ']):'')+q.q,good:q.a,bad:q.b,time:9,done:(ok,late)=>{s.state='leave';s.wait=1;s.viaLocker=false;if(ok){setCover(14,'Smooth. They believe you.');s.act='laugh';s.actT=1.5;bubble(s,pick(['haha true','ok cool','see ya','same honestly']),2);}else{setCover(-22,late?'You just stood there staring.':'That was weird. They noticed.');bubble(s,pick(['uh... okay?','what?','you\'re weird','do you even go here?']),2.5);}}});}

/* ---------- secret missions and things to use ---------- */
const MISSIONS=[{id:'duck',t:'Put a rubber duck in the trophy case',x:-1.3,z:-5,y:1.2,hold:2.6,act:'Plant the duck'},{id:'mug',t:'Swap the principal\'s mug',x:12.3,z:24.4,y:1.1,hold:2.2,act:'Swap the mug'},{id:'key',t:'Copy the answer key in the lounge',x:23.2,z:26,y:1.3,hold:3.2,act:'Copy the answer key'},{id:'bell',t:'Hack the bell in the Computer Lab',x:46.8,z:9.15+OFF,y:1.1,hold:3,act:'Hack the bell'},{id:'frog',t:'Free the frog in the Science Lab',x:12.7,z:-25.9,y:1,hold:2.4,act:'Free the frog'}];
const marks=MISSIONS.map(m=>{const c=freeCell(m.x,m.z);m.px=cellX(c);m.pz=cellZ(c);const o=new T.Mesh(new T.OctahedronGeometry(.16),new T.MeshBasicMaterial({color:C(0xf59331)}));o.position.set(m.x,m.y+.45+baseY(m.z),realZ(m.z));scene.add(o);m.mesh=o;return o;});
{const duck=new T.Group(),y=new T.MeshLambertMaterial({color:C(0xf9c23c)}),b=new T.Mesh(ballGeo,y),h=new T.Mesh(ballGeo,y),k=new T.Mesh(ballGeo,new T.MeshLambertMaterial({color:C(0xf5732f)}));b.scale.set(.13,.1,.16);h.scale.setScalar(.085);h.position.set(0,.13,.08);k.scale.set(.04,.02,.05);k.position.set(0,.12,.17);duck.add(b,h,k);duck.position.set(-2.1,.89,-4.85);duck.rotation.y=PI/2;duck.visible=false;scene.add(duck);MISSIONS[0].prop=duck;
 const f=new T.Group(),gm=new T.MeshLambertMaterial({color:C(0x58b04a)}),fb=new T.Mesh(ballGeo,gm);fb.scale.set(.12,.08,.14);f.add(fb);for(const s of [-1,1]){const e=new T.Mesh(ballGeo,gm);e.scale.setScalar(.04);e.position.set(s*.06,.08,.08);const l=new T.Mesh(ballGeo,gm);l.scale.set(.05,.04,.1);l.position.set(s*.12,-.02,-.05);f.add(e,l);}f.position.set(13.15,.86,-26.9);scene.add(f);MISSIONS[4].frog=f;
 const tank=new T.Mesh(new T.BoxGeometry(.46,.36,.36),new T.MeshBasicMaterial({color:C(0xbfe8ef),transparent:true,opacity:.3,depthWrite:false}));tank.position.set(13.15,.97,-26.9);scene.add(tank);}
const ring=new T.Mesh(new T.RingGeometry(.42,.56,28),new T.MeshBasicMaterial({color:C(0xf59331),transparent:true,opacity:.9,depthWrite:false}));ring.rotation.x=-PI/2;scene.add(ring);
const arrow=new T.Mesh(new T.ConeGeometry(.2,.42,4),new T.MeshBasicMaterial({color:C(0xf59331)}));arrow.rotation.x=PI;scene.add(arrow);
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
  if(near(-7,26.8,1.9))return outfitCd>0?{t:`Outfits ready in ${Math.ceil(outfitCd)}s`}:{t:'Change your outfit',hold:1.4,go:()=>{const l=P.look;l.shirt=C(pick(SHIRT));l.pants=C(pick(PANTS));l.hasPack=!l.hasPack;outfitCd=60;if(unseen>.8||!stars()){heat=Math.max(0,stars()-2);toast('New look. They are searching for the old you.',2.6);}else toast('They watched you change. That did nothing.',2.6);Snd.good();}};
  if(PH.type==='class'||PH.type==='gym'){const t=staff.find(s=>s.room===PH.room&&near(s.x,s.z,2.2));if(t&&roomAt(P.x,P.z)===PH.room)return P.passUsed?{t:'You already had a hall pass'}:{t:'Ask for a hall pass',go:()=>{P.pass=24;P.passUsed=true;t.act='talk';t.actT=2;toast('Hall pass: 24 seconds',2);Snd.good();}};}
  if(gumLeft>0)for(const c of cams)if(c.off<=0&&near(c.x,c.z,3.4))return{t:`Gum the camera (${gumLeft} left)`,hold:.9,prank:true,go:()=>{c.off=30;NET.gum(cams.indexOf(c));gumLeft--;toast('Camera blocked for 30 seconds',2);Snd.hiss(.12,.2,1200);}};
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
  if(PH.type==='exit')return['Catch your bus','Out the front doors, then the middle bus',BUS_DOOR];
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
  const o=objective();$('objT').textContent=o[0];$('objP').textContent=o[2]&&isUp(o[2].cz??o[2].z)!==isUp(P.z)?(isUp(P.z)?'Downstairs. Take any stairs down.':'Upstairs. Take any stairs up.'):o[1];objTarget=o[2]?(o[2].cx!==undefined?{x:o[2].cx,z:o[2].cz,room:o[2]}:o[2]):null;
  $('spot').style.opacity=alert>.02&&(spotted>0||alert>.2)?1:0;if(offence&&spotted>0)$('spotT').textContent=offence.t;$('spotB').style.width=Math.min(100,alert*100)+'%';
  $('coverT').textContent=cover>65?'One of us':cover>35?'A bit odd':'Suspicious';$('coverB').style.width=cover+'%';$('coverB').style.background=cover>65?'#63c174':cover>35?'#f2c14e':'#e2442f';$('stamB').style.width=P.stam/STAM_MAX*100+'%';{const a=roomAt(P.x,P.z);$('area').textContent=a.name;$('areaSub').textContent=(a.out?'Outside':isUp(P.z)?'Second floor':'First floor')+(a.sub?' · '+a.sub:'')+(a.off?' · Staff only':'');}
  const near=st?clamp(1.1-hyp(principal.x-P.x,principal.z-P.z)/16,0,.8):0;$('edge').style.opacity=post?0:near;fx.hurt=near;}
// plan drawing used by both the corner map and the full map
const MS=7,MX=-80,MZ=-62,F_="'Chakra Petch',Bahnschrift,sans-serif",plans=[0,1].map(()=>{const c=document.createElement('canvas');c.width=160*MS;c.height=142*MS;return c;});
function drawPlan(){plans.forEach((cv,f)=>{const g=cv.getContext('2d'),X=x=>(x-MX)*MS,Z=z=>(z-MZ)*MS,q=(c,x0,z0,x1,z1)=>{g.fillStyle=c;g.fillRect(X(x0),Z(z0),(x1-x0)*MS,(z1-z0)*MS);};g.fillStyle=f?'#140c22':'#2c4234';g.fillRect(0,0,cv.width,cv.height);
  if(!f){q('#3b3f4a',-80,69,80,79);q('#454954',-62,38.4,62,47);q('#454954',-56,47,56,62);q('#454954',8,-52,48,-34);q('#3d6145',-60,-57,-2,-35);q('#8d8a86',-52,36.5,52,38.2);q('#8d8a86',-9,29,9,37);for(const x of BUSES)q('#db9a1c',x-5.3,41.3,x+5.3,43.9);}
  for(const r of ROOMS)if(r.f===f)q(r.void?'#1c2a24':r.hall?'#6d5a8f':r.stair?'#2f8f80':r.open?'#4c7a4a':r.off?'#7a2c40':'#33234f',r.x0,realZ(r.z0),r.x1,realZ(r.z1));
  const inside=w=>Math.abs(w.x0)<51&&realZ(w.z0)>-30&&realZ(w.z1)<30;for(const w of opaque[f])if(inside(w))q('#fff7ee',w.x0,realZ(w.z0),w.x1,realZ(w.z1));for(const w of tall[f])if(!opaque[f].includes(w)&&inside(w))q('#8fd8e8',w.x0,realZ(w.z0),w.x1,realZ(w.z1));});}
function mapOverlay(g,sc,icon,X,Z,up){const on=z=>isUp(z)===up,Y=z=>Z(realZ(z));
  for(const c of cams)if(on(c.z)){g.fillStyle=c.off>0?'#8892a655':c.sees&&offence?'#ff4d4daa':'#ffd16655';const a=c.cone.geometry.attributes.position.array;g.beginPath();g.moveTo(X(c.x),Y(c.z));for(let i=3;i<a.length;i+=3)g.lineTo(X(a[i]),Z(a[i+2]));g.fill();}
  if(objPath&&objPath.length){g.strokeStyle=NET.track?'#2de2c6':'#ff3d8b';g.lineWidth=icon*.75;g.lineJoin='round';g.beginPath();let pen=false;for(const [x,z] of [[P.x,P.z],...objPath]){if(!on(z)){pen=false;continue;}pen?g.lineTo(X(x),Y(z)):g.moveTo(X(x),Y(z));pen=true;}g.stroke();}
  const dot=(x,z,c,r)=>{g.fillStyle=c;g.beginPath();g.arc(X(x),Y(z),r,0,7);g.fill();};
  for(const s of students)if(!s.gone&&on(s.z))dot(s.x,s.z,s.state==='chase'?'#ff4d4d':'#ffe2c9',icon*(s.state==='chase'?.9:.5));
  for(const m of MISSIONS)if(!m.done&&on(m.z)){g.fillStyle='#2de2c6';g.save();g.translate(X(m.x),Y(m.z));g.rotate(PI/4);g.fillRect(-icon*.7,-icon*.7,icon*1.4,icon*1.4);g.restore();}
  for(const m of monitors)if(on(m.z))dot(m.x,m.z,m.hunting?'#ff4d4d':'#d8e84a',icon);g.globalAlpha=on(principal.z)?1:.35;dot(principal.x,principal.z,'#fff',icon*1.45);dot(principal.x,principal.z,'#e2442f',icon*1.15);g.globalAlpha=1;
  NET.dots(g,icon,X,Y,on);
  if(objTarget&&on(objTarget.z)){g.strokeStyle='#ff3d8b';g.lineWidth=icon*.5;g.beginPath();g.arc(X(objTarget.x),Y(objTarget.z),icon*1.7,0,7);g.stroke();}}
function drawMini(){const cv=$('mini'),g=cv.getContext('2d'),sc=10,up=isUp(P.z),pz=realZ(P.z);g.fillStyle='#140c22';g.fillRect(0,0,400,400);g.save();g.translate(200,215);g.rotate(-PI/2-Math.atan2(Math.cos(P.yaw),Math.sin(P.yaw)));g.scale(sc/MS,sc/MS);g.drawImage(plans[+up],-(P.x-MX)*MS,-(pz-MZ)*MS);g.scale(MS/sc,MS/sc);mapOverlay(g,sc,8,x=>(x-P.x)*sc,z=>(z-pz)*sc,up);g.restore();
  g.save();g.translate(200,215);g.fillStyle='#fff';g.strokeStyle='#140c22';g.lineWidth=3;g.beginPath();g.moveTo(0,-16);g.lineTo(12,12);g.lineTo(0,6);g.lineTo(-12,12);g.closePath();g.fill();g.stroke();g.restore();}
let bigUp=false;
function drawBig(){const g=$('big').getContext('2d'),sc=10.9,X=x=>(x+52)*sc+22,Z=z=>(z+31)*sc+78,up=bigUp;g.fillStyle='#140c22';g.fillRect(0,0,1500,900);g.textAlign='left';g.textBaseline='alphabetic';g.fillStyle='#fff7ee';g.font='44px Anton,Impact,sans-serif';g.fillText(up?'SECOND FLOOR':'FIRST FLOOR',24,56);g.fillStyle='#2de2c6';g.font='600 20px '+F_;g.fillText(up===isUp(P.z)?'You are on this floor. Tab shows the other one.':'Tab closes the map.',330,54);
  g.save();g.beginPath();g.rect(22,78,104*sc,74*sc);g.clip();g.drawImage(plans[+up],X(MX),Z(MZ),160*sc,142*sc);mapOverlay(g,sc,8,X,Z,up);g.restore();
  g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';for(const r of ROOMS){if(!!r.f!==up||r.void)continue;g.font=`600 ${r.hall?14:18}px ${F_}`;const w=(r.stair?'Stairs':r.name).split(' '),ls=(r.x1-r.x0)*sc<g.measureText(w.join(' ')).width+10&&w.length>1?w:[w.join(' ')];ls.forEach((l,i)=>{const y=Z(realZ(r.cz))+(i-(ls.length-1)/2)*19;g.strokeStyle='#140c22';g.lineWidth=5;g.strokeText(l,X(r.cx),y);g.fillStyle='#fff7ee';g.fillText(l,X(r.cx),y);});}
  NET.names(g,X,z=>Z(realZ(z)),up);
  if(isUp(P.z)===up){g.fillStyle='#fff';g.beginPath();g.arc(X(P.x),Z(realZ(P.z)),9,0,7);g.fill();g.strokeStyle='#ff3d8b';g.lineWidth=4;g.stroke();}
  const x0=1190;g.textAlign='left';g.fillStyle='#fff7ee';g.fillRect(x0-12,78,290,206);g.fillStyle='#140c22';g.font='30px Anton,Impact,sans-serif';g.fillText('YOUR FAKE ID',x0+6,108);g.font='600 20px '+F_;[ID.name,ID.grade+' grade','Homeroom: '+ID.rooms[0].name,'Locker '+ID.locker].forEach((t,i)=>g.fillText(t,x0+6,146+i*34));
  g.fillStyle='#ffd166';g.font='30px Anton,Impact,sans-serif';g.fillText('TODAY',x0,330);PHASES.filter(p=>p.type!=='pass').forEach((p,i)=>{const y=370+28*i;g.fillStyle=p===PH?'#ff7a59':'#ffe2c9';g.font='600 19px '+F_;g.fillText(fmt(p.t0),x0,y);g.fillText(p.type==='exit'?'Bus home':p.room.name,x0+108,y);});
  [['#e2442f','Principal'],['#d8e84a','Hall monitor'],['#ffd166','Camera view'],['#2de2c6','Secret mission'],['#2f8f80','Stairs']].forEach(([c,t],i)=>{g.fillStyle=c;g.fillRect(x0,575+i*31,16,16);g.fillStyle='#fff7ee';g.fillText(t,x0+28,584+i*31);});}

/* ---------- phases ---------- */
function startPhase(i){pi=i;PH=PHASES[i];phaseT=0;P.passUsed=false;P.pass=0;absentT=0;ev=null;coneAt=0;
  if(PH.type==='pass'||PH.type==='exit'){standUp();P.tray=false;P.act=null;assignStudents();releaseStudents();}
  else if(i===0)assignStudents();
  if(i>0){Snd.bell();if(PH.type!=='pass')toast(PH.type==='exit'?'Last bell! Get to your bus.':PH.type==='lunch'?'Lunch. Grab a tray.':`${PH.label}: ${PH.room.sub}`,2.4);}}
function updatePhase(dt){phaseT+=dt;
  const need=(PH.type==='class'&&P.seated)||(PH.type==='lunch'&&P.tray)||(PH.type==='gym'&&roomAt(P.x,P.z)===ROOM.gym);
  if(need&&!PH.here){PH.here=true;attended++;if(phaseT<GRACE){onTime++;setCover(6);}}
  if(!PH.here&&!PH.absent&&phaseT>GRACE+5&&(PH.type==='class'||PH.type==='gym')){PH.absent=true;addStar('Marked absent. They\'re looking for you.');}
  if(PH.type==='class'&&!P.seated&&roomAt(P.x,P.z)===PH.room&&phaseT>GRACE&&P.pass<=0&&!stars()){setCover(-dt*1.6);if(!PH.sat&&phaseT>GRACE+1){PH.sat=true;const t=staff.find(s=>s.room===PH.room);if(t)bubble(t,'Take your seat, please.',3);}}
  if(PH.type==='gym'&&coneAt<4&&hyp(P.x-CONES[coneAt][0],P.z-CONES[coneAt][1])<1.5){coneAt++;Snd.good();if(coneAt===4)setCover(15,'Great hustle. Very convincing.');}
  if(PH.type==='exit'){if(hyp(P.x-BUS_DOOR.x,P.z-BUS_DOOR.z)<1.3)return finish(true);if(phaseT>PH.len&&!PH.absent){PH.absent=true;heat=2;addStar('Everyone else went home. You stand out.');}return;}
  if(phaseT>=PH.len&&NET.leads())startPhase(pi+1);}

/* ---------- player ---------- */
const keys={};let drag=false;
function updatePlayer(dt){
  P.pass=Math.max(0,P.pass-dt);outfitCd=Math.max(0,outfitCd-dt);P.safe=Math.max(0,(P.safe||0)-dt);if(P.actT>0&&(P.actT-=dt)<=0)P.act=P.tray&&!P.seated?'tray':null;
  P.yaw+=((keys.ArrowLeft?1:0)-(keys.ArrowRight?1:0))*dt*2.2;GORILLA.sense(dt);
  let f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0),r=(keys.KeyD?1:0)-(keys.KeyA?1:0);const arm=GORILLA.pump;if(arm>0)f=1;const frozen=dialog&&dialog.freeze,moving=(f||r)&&!frozen;
  if(P.seated){const s=P.seated;P.x=s.x;P.z=s.z;P.ry=s.ry;P.pose='sit';P.spd=0;if(moving&&!ev&&!dialog){P.upT=(P.upT||0)+dt;if(P.upT>.35){P.upT=0;standUp();}}else P.upT=0;}
  else if(P.hidden){P.pose='stand';P.spd=0;P.x=P.hidden.ix;P.z=P.hidden.iz;P.ry=P.hidden.ry;}
  else{P.pose='stand';
    const wantRun=(keys.ShiftLeft||keys.ShiftRight||arm>4.4)&&moving&&!P.busy;if(P.stam<=0)P.tired=true;if(P.stam>1.6)P.tired=false;
    P.grabs=stars()>=5?students.filter(s=>s.state==='chase'&&!(s.slip>0)&&hyp(s.x-P.x,s.z-P.z)<(P.h>.3&&!P.air?1.7:.9)).length:0;
    let v=!moving||P.busy?0:wantRun?(P.tired?WINDED:arm>0?Math.min(arm,SPRINT):SPRINT):arm>0?Math.min(arm,WALK+.6):WALK;v*=[1,.86,.72,.5][Math.min(3,P.grabs)];if(dialog)v=Math.min(v,WALK*.7);
    P.stam=clamp(P.stam+dt*(wantRun&&!P.tired?-1:wantRun?.5:moving?1.3:2),0,STAM_MAX);
    const s=Math.sin(P.yaw),c=Math.cos(P.yaw),l=hyp(f,r)||1;f/=l;r/=l;const tx=(s*f-c*r)*v,tz=(c*f+s*r)*v,k=Math.min(1,dt*(v?11:14));if(GORILLA.vr)GORILLA.move(dt,frozen);else{P.vx+=(tx-P.vx)*k;P.vz+=(tz-P.vz)*k;P.x+=P.vx*dt;P.z+=P.vz*dt;}collide(P,.3,P.h);P.x=clamp(P.x,-75.6,75.6);if(!isUp(P.z))P.z=clamp(P.z,-59.6,63.7);stand(dt);{const s=onLanding(P.x,P.z),u=isUp(P.z);if(s&&!u&&P.x>s.mid+.12)P.z+=OFF;else if(s&&u&&P.x<s.mid-.12)P.z-=OFF;}P.spd=hyp(P.vx,P.vz);if(GORILLA.vr){P.spd=GORILLA.spd;P.ry=P.yaw;}if(P.spd<.05)P.spd=0;if(moving&&!GORILLA.vr)turnTo(P,Math.atan2(tx,tz),dt*13);
    if(P.grabs>=3){P.hold=(P.hold||0)+dt;if(P.hold>.7)busted({kind:'student'});}else P.hold=0;
    P.foot=(P.foot||0)+(P.air?0:P.spd*dt);if(P.foot>(P.spd>5?1.9:1.2)){P.foot=0;Snd.foot(P.spd>5);}}
  if(P.seated||P.hidden){P.y=floorY(P.x,P.z);P.h=P.vy=0;P.air=false;}
  let n=0;for(const s of students)if(!s.gone&&s.state!=='chase'&&hyp(s.x-P.x,s.z-P.z)<3.6)n++;blend=n>=3&&P.spd<4&&!P.busy&&(PH.type==='pass'||PH.type==='lunch'||PH.type==='exit'||!!P.seated);
  use=findUse();if(P.busy){if(!keys.KeyE||!use||!use.hold||use.t!==P.busy.t){P.busy=null;P.busyT=0;P.act=null;}else{P.act='reach';P.busyT+=dt;if(P.busyT>=use.hold){const u=use;P.busy=null;P.busyT=0;P.act=null;keys.KeyE=false;u.go();use=null;}}}}
// Gravity, jumping, and standing on desks. P.y is where the feet are, P.h how far that is above the floor.
const GRAV=12,JUMP=4.8;
function stand(dt){const f=floorY(P.x,P.z);if(P.y===undefined||Math.abs(P.y-f)>3)P.y=f;const g=f+topAt(P.x,P.z,P.y-f);P.jumpT=Math.max(0,(P.jumpT||0)-dt);
  if(P.jumpT>0&&!P.air&&!GORILLA.held&&!dialog&&!P.busy&&P.grabs<2){P.vy=JUMP;P.air=true;P.jumpT=0;Snd.foot(true);}
  if(GORILLA.held){P.vy=0;P.air=P.y>g+.05;P.y=Math.max(P.y,g);}
  else if(P.air||P.y-g>.3){P.air=true;P.vy=(P.vy||0)-GRAV*dt;P.y+=P.vy*dt;if(P.y<=g&&P.vy<=0){P.y=g;P.air=false;if(P.vy<-3)Snd.foot(true);P.vy=0;}}else{P.y=g;P.vy=0;}
  const r=roomAt(P.x,P.z),top=r.open?1e9:r.stair?2*FH:(isUp(P.z)?FH:0)+(r.h||WALL_H);if(P.y+1.62>top){P.y=Math.max(g,top-1.62);P.vy=Math.min(0,P.vy);}P.h=P.y-f<.02?0:P.y-f;}
function pressE(){if(dialog||!use||!use.go)return;if(use.hold){P.busy=use;P.busyT=0;}else{const u=use;use=null;u.go();}}

/* ---------- main update ---------- */
let now=0,chatT=2,curiousT=18;
function update(dt){now+=dt;pathBudget=2;
  if(dialog){dialog.t-=dt;if(dialog.t<=0)answer(-1);if(over)return;if(dialog&&dialog.freeze){people().forEach(c=>c.spd*=.8);P.spd=0;return;}}
  updatePhase(dt);if(over)return;updatePlayer(dt);if(over)return;classEvents(dt);
  for(const c of cams){c.off-=dt;if(c.off<=0){if(c.sees&&offence){const a=Math.atan2(P.x-c.x,P.z-c.z)-c.yaw;c.yaw+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*2);c.hold=1;}else if(c.hold>0)c.hold-=dt;else{const t=c.base+Math.sin(now*.55+c.ph)*c.sw,d=Math.atan2(Math.sin(t-c.yaw),Math.cos(t-c.yaw));c.yaw+=clamp(d,-dt*1.4,dt*1.4);}}}
  senseT+=dt;if(senseT>.09){P.safe>0?(alert=0,offence=null):sense(senseT);senseT=0;}
  refreshChase(dt);students.forEach(s=>NET.mine(s)?updateStudent(s,dt):NET.drive(s,dt));staff.forEach(s=>updateStaff(s,dt));for(const c of [principal,...monitors]){NET.mine(c)?updateHunter(c,dt):NET.drive(c,dt);if(over)return;}
  separate([...students.filter(s=>!s.gone),...monitors,principal].filter(NET.mine),dt);
  coverSum+=cover*dt;coverN+=dt;
  if((chatT-=dt)<0){chatT=rnd(1.6,4);const s=nearest(shuffle(students),9,s=>PH.type!=='class'&&s.state!=='chase'&&Math.random()<.3);if(s)bubble(s,stars()?pick(['what is happening','are they in trouble?','ooooh']):cover<35?pick(SUS):pick(CHAT));}
  if(PH.type==='pass'||PH.type==='lunch'){if((curiousT-=dt)<0&&!stars()&&!dialog&&!P.seated&&!P.hidden){const s=nearest(students,12,s=>s.talkCd<=0&&['go','spot','locker'].includes(s.state));if(s){s.state='approach';NET.hold=s;s.own=NET.id;s.pose='stand';s.path=null;s.act=null;s.wait=9;bubble(s,'hey, wait up!',2.5);curiousT=rnd(22,34);}else curiousT=3;}}
  if((objT-=dt)<0){objT=.6;const t=NET.trackTarget()||objTarget;objPath=t&&!(t.room&&roomAt(P.x,P.z)===t.room)?findPublicPath(P.x,P.z,t.x,t.z):null;}
  Snd.level=stars();}

/* ---------- drawing ---------- */
addEventListener('resize',resize);
const camPos=new T.Vector3(),frus=new T.Frustum(),pm=new T.Matrix4(),sph=new T.Sphere(new T.Vector3(),1.2),proj=new T.Vector3();let camD=3.2,tour=0,tick=0,camL={x:0,z:0},camFeet=0;
const SHOTS=[t=>[[-11+t*1.1,1.1+t*.12,50-t*.4],[-5+t*.2,3.6,31],56],t=>[[-24+t*.75,1.75,-12.4],[-8+t*.75,1.5,-12.7],62],t=>[[4.4+t*.5,FH+2,-9+t*.12],[17,1.2,3],62],t=>[[-24+t*.5,FH+1.75,12.4],[-8+t*.5,FH+1.5,12.6],62]];
function placeCamera(dt){if(GORILLA.vr&&(playing||over)){GORILLA.placeRig();camL={x:P.x,z:P.z};return;}
  if(!playing&&!over){tour+=dt;const i=Math.floor(tour/9)%SHOTS.length,[a,b,f]=SHOTS[i](tour%9);camera.position.set(...a);camera.lookAt(...b);camL={x:a[0],z:a[2]+(i===3?OFF:0)};if(camera.fov!==f){camera.fov=f;camera.updateProjectionMatrix();}return;}
  const s=Math.sin(P.yaw),c=Math.cos(P.yaw),cp=Math.cos(P.pitch),sit=P.seated?1:0,fy=P.y===undefined?floorY(P.x,P.z):P.y;camFeet+=(fy-camFeet)*Math.min(1,dt*(Math.abs(fy-camFeet)>1?60:14));const up=isUp(P.z),ty=1.5-sit*.25,sx=P.x-c*.32,sz=P.z+s*.32,R=roomAt(P.x,P.z); // slightly over the right shoulder
  if(GORILLA.cam&&!P.hidden){camL={x:P.x,z:P.z};camera.position.set(P.x+s*.1,camFeet+1.5-sit*.35,realZ(P.z)+c*.1);camera.rotation.set(-P.pitch*.8,P.yaw+PI,0,'YXZ');if(camera.fov!==74){camera.fov=74;camera.updateProjectionMatrix();}return;}
  let want=P.hidden?.5:R.open?4.2:3.3;const hit=rayLen(tall,P.x,P.z,-s,-c,want*cp+.35);want=Math.min(want,Math.max(.35,(hit-.3)/cp));
  camD+=(want-camD)*Math.min(1,dt*(want<camD?30:5));
  const o={x:sx-s*cp*camD,z:sz-c*cp*camD};for(const q of tall[+up]){const px=clamp(o.x,q.x0,q.x1),pz=clamp(o.z,q.z0,q.z1),dx=o.x-px,dz=o.z-pz,d=hyp(dx,dz);if(d<.18&&d>1e-5){o.x=px+dx/d*.18;o.z=pz+dz/d*.18;}}
  const cr=roomAt(o.x,o.z),top=R.out&&P.z<33&&P.z>29?2.9:cr.open?30:cr.stair&&!up?2*FH:baseY(P.z)+(R.stair&&up?WALL_H:cr.h||WALL_H)-.22,y=clamp(camFeet+ty+Math.sin(P.pitch)*camD+.12,Math.max(baseY(P.z)===0?(R.out?LOW:0)+.35:MIDY+.35,floorY(o.x,o.z)+.35),top);
  camL=o;camPos.set(o.x,y,realZ(o.z));camera.position.copy(camPos);camera.lookAt(sx+s*4*cp,camFeet+ty-Math.sin(P.pitch)*4,realZ(sz)+c*4*cp);
  const fv=66+(P.spd>6?8:0);if(Math.abs(camera.fov-fv)>.1){camera.fov+=(fv-camera.fov)*Math.min(1,dt*5);camera.updateProjectionMatrix();}}
// Furniture is only drawn for rooms near enough to matter.
function cullRooms(){const z=realZ(camL.z),up=isUp(camL.z),here=roomAt(camL.x,camL.z);for(const m of staticMeshes){const r=ROOM[m.zone];if(!r)continue;const dx=Math.max(r.x0-camL.x,0,camL.x-r.x1),dz=Math.max(realZ(r.z0)-z,0,z-realZ(r.z1)),d=hyp(dx,dz);m.visible=here===r||d<(here.open?26:(!!r.f===up)?22:0);}}
function canDraw(c,cp){const d=hyp(c.x-cp.x,realZ(c.z)-cp.z);if(d>75)return false;const y=floorY(c.x,c.z);sph.center.set(c.x,y+1,realZ(c.z));if(!frus.intersectsSphere(sph))return false;if(isUp(c.z)!==isUp(camL.z)){const a=roomAt(c.x,c.z),b=roomAt(camL.x,camL.z);return a.open&&!b.stair||b.open&&!a.stair&&d<40||a.stair&&b.stair&&d<15;}
  return d<6||canSee(camL.x,camL.z,c.x,c.z)||canSee(camL.x,camL.z,c.x+.5,c.z+.5)||canSee(camL.x,camL.z,c.x-.5,c.z-.5);}
let sunT=0;
function render(dt){tick++;placeCamera(dt);rig.updateMatrixWorld();GORILLA.eyePos(eye);moveTraffic(dt);cullRooms();{const k=playing||over?clamp((PH.t0+(PH.t1-PH.t0)*clamp(phaseT/PH.len,0,1)-470)/320,0,1):.16;if(Math.abs(k-sunK)>.025)setSun(k);updateLight(eye.x,camL.z,dt,!!roomAt(camL.x,camL.z).open);}GORILLA.frustum(pm);frus.setFromProjectionMatrix(pm);
  beginPeople();const cp=eye;NET.draw();for(const c of [...people(),...NET.people()]){if(c.gone)continue;if(hyp(c.x-camL.x,c.z-camL.z)<.9&&playing||!canDraw(c,cp)){c.t+=dt;c.ct+=dt*c.ts;continue;}drawPerson(c,dt);}
  if((playing||over)&&!P.hidden&&!GORILLA.first()&&camD>.75)drawPerson(P,dt);endPeople();
  cams.forEach((c,i)=>{const g=camGroup[i];g.rotation.y=c.yaw;c.gum.visible=c.off>0;const hot=c.sees&&offence&&playing;c.led.material.color.copy(c.off>0?CC.off:hot?CC.red:CC.grn);g.visible=c.cone.visible=isUp(c.z)===isUp(camL.z)||!playing;c.cone.visible=c.cone.visible&&c.off<=0&&playing;if(playing&&(tick+i)%(c.cone.visible?2:30)===0)shapeCone(c.cone,c.x,c.z,c.yaw,CAM_HALF,CAM_RANGE,tall);c.cone.material.color.copy(hot?CC.red:CC.yel);c.cone.material.opacity=hot?.5:c.out?.06:.2;});
  for(const s of staff)if(s.home.cone){const m=s.home.cone;m.visible=playing&&roomAt(P.x,P.z)===s.room;if(m.visible)shapeCone(m,s.x,s.z,s.ry,.7,9);m.material.color.copy(s.sees?CC.red:CC.yel);}
  for(const m of MISSIONS)if(!m.done){m.mesh.rotation.y+=dt*2;m.mesh.position.y=baseY(m.z)+m.y+.45+Math.sin(now*2.5)*.05;}
  const fr=MISSIONS[4].frog;if(MISSIONS[4].done){fr.userData.t=(fr.userData.t||0)+dt;const t=fr.userData.t;fr.position.set(Math.max(1,13.15-t*1.3),.1+Math.abs(Math.sin(t*5))*.45,Math.min(-16,-26.9+t*1.2));fr.rotation.y=-.8;}
  const t=playing&&objTarget&&!objTarget.room?objTarget:playing&&objTarget&&objTarget.room?objTarget:null;ring.visible=arrow.visible=!!t&&!P.seated;if(t){const y=floorY(t.x,t.z);ring.position.set(t.x,y+.05,realZ(t.z));arrow.position.set(t.x,y+2.1+Math.sin(now*4)*.1,realZ(t.z));arrow.rotation.y=now*2;}
  for(const b of bubbles){if(b.c){b.t-=dt;proj.set(b.c.x,floorY(b.c.x,b.c.z)+1.95*b.c.look.scale,realZ(b.c.z));const far=proj.distanceTo(cp);proj.project(camera);if(b.t<=0||b.c.gone||over){b.c=null;b.d.style.left='-999px';continue;}const ok=proj.z<1&&far<16&&canSee(camL.x,camL.z,b.c.x,b.c.z);b.d.style.left=ok?(proj.x*.5+.5)*innerWidth+'px':'-999px';b.d.style.top=(-proj.y*.5+.5)*innerHeight+'px';}}
  GORILLA.draw(dt);fx.run=playing&&P.spd>6?1:0;if(over)fx.hurt=0;drawFrame(dt);}

/* ---------- start, pause, finish ---------- */
let paused=false,bigOn=false;
function begin(){Snd.start();{const r=NET.dayRooms();if(r)ID.rooms=r;}planDay();P.look=ID.look;drawMissions();$('title').hidden=true;$('hud').hidden=false;playing=true;PH=PHASES[0];startPhase(0);toast(`You are ${ID.name}, ${ID.grade} grade. Remember that.`,4.5);NET.began();if(!GORILLA.vr)lock();}
function lock(){const c=$('gl');try{const p=c.requestPointerLock&&c.requestPointerLock();if(p&&p.catch)p.catch(()=>{});}catch(e){}}
function setPause(p){if(!playing||over)return;paused=p;$('pause').hidden=!p;for(const k in keys)keys[k]=false;$('pauseNote').textContent=NET.on?'The school day keeps going while your friends play.':'';if(p)Snd.level=0;else lock();}
const G=p=>p>=.93?'A+':p>=.85?'A':p>=.75?'B':p>=.6?'C':p>=.45?'D':'F';
function finish(won,why){if(over)return;over=true;playing=false;dialog=null;$('dlg').style.display='none';Snd.level=0;GORILLA.ended(won,why);won?Snd.good():Snd.bad();if(document.exitPointerLock)document.exitPointerLock();
  const done=MISSIONS.filter(m=>m.done).length,avg=coverN?coverSum/coverN:0,s=[onTime/5,avg/100,done/5,1-maxStars/5],total=won?.4+.15*s[0]+.15*s[1]+.22*s[2]+.08*s[3]:Math.min(.44,pi/24);let best='';try{const b=+localStorage.hadleyBest||0;if(total>b)localStorage.hadleyBest=total;best=b?`Best so far: ${G(Math.max(b,total))}`:'';}catch(e){}
  $('end').innerHTML=`<div class="copy"><h1>${won?'You got away with it':'Busted'}</h1><p>${won?(done===5?'A full day, every secret mission, and nobody knows your real name.':'You rode the bus home with everyone else. Nobody suspects a thing.'):why}</p><p>${best}</p><div class="row"><button id="again">Play again</button></div></div>
   <div class="report"><h2>Report card: ${ID.name}</h2><table><tr><td>On time to class</td><td>${onTime} of 5</td></tr><tr><td>Blending in</td><td>${Math.round(avg)}%</td></tr><tr><td>Secret missions</td><td>${done} of 5</td></tr><tr><td>Most stars</td><td>${maxStars}</td></tr></table><div class="g">${G(total)}</div></div>`;
  setTimeout(()=>{$('end').hidden=false;$('hud').hidden=true;$('again').onclick=()=>location.reload();$('again').focus();},won?300:900);}
addEventListener('keydown',e=>{if(!playing)return;if(e.code==='Tab'||e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();if(paused)return;const first=!keys[e.code];keys[e.code]=true;if(!first||e.repeat)return;
  if(e.code==='KeyE')pressE();else if(e.code==='Tab'&&!(dialog)){if(!bigOn){bigOn=true;bigUp=isUp(P.z);}else if(bigUp===isUp(P.z))bigUp=!bigUp;else bigOn=false;if(bigOn)drawBig();$('big').style.display=bigOn?'block':'none';}else if(e.code==='KeyN'){Snd.toggle();toast(Snd.on?'Sound on':'Sound off',1.2);}
  else if(/^(Digit|Numpad)[1-3]$/.test(e.code)&&dialog)answer(+e.code.slice(-1)-1);
  else if(e.code==='Space')P.jumpT=.16;else if(e.code==='KeyT')NET.nextTrack();else if(e.code==='KeyG')NET.ping();else if(e.code==='KeyV')NET.toggleMic();
  else classAct(e.code);});
function classAct(code){const a=DO.find(d=>d[0]===code);if(!a||!P.seated)return;P.act=a[2];P.actT=2;if(!ev)return;if(ev.code===code){setCover(8);Snd.good();toast('Nice. Totally normal.',1.3);}else{setCover(-8,'Wrong move. People are looking.');Snd.bad();}ev=null;evT=rnd(4,7);}
addEventListener('keyup',e=>{keys[e.code]=false;});addEventListener('blur',()=>{for(const k in keys)keys[k]=false;});
addEventListener('mousemove',e=>{if(!playing||paused||!(document.pointerLockElement||drag))return;P.yaw-=clamp(e.movementX,-200,200)*.0026;P.pitch=clamp(P.pitch+clamp(e.movementY,-200,200)*.0021,-.5,.85);});
$('gl').addEventListener('mousedown',()=>{if(playing&&!paused){drag=true;if(!document.pointerLockElement)lock();}});addEventListener('mouseup',()=>drag=false);
let hadLock=false;document.addEventListener('pointerlockchange',()=>{if(document.pointerLockElement)hadLock=true;else if(hadLock){hadLock=false;setPause(true);}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing&&!GORILLA.vr)setPause(true);});
$('play').onclick=begin;$('vrGo').onclick=()=>GORILLA.enter();$('camGo').onclick=$('camGo2').onclick=()=>GORILLA.toggleCam();$('reroll').onclick=newIdentity;$('resume').onclick=()=>setPause(false);$('quit').onclick=()=>location.reload();

const TIER=['Low','Medium','High'];let autoTier=true;
function showTier(){$('gfx').textContent=`Graphics: ${TIER[tier]}${autoTier?' (auto)':''}`;}
$('gfx').onclick=()=>{autoTier=false;setTier((tier+1)%3);showTier();render(0);};
{const x=renderer.getContext(),e=x.getExtension('WEBGL_debug_renderer_info'),n=e?x.getParameter(e.UNMASKED_RENDERER_WEBGL):'',q=/[?&]tier=([012])/.exec(location.search);setTier(q?+q[1]:/Intel|Basic|Swift|Mali|Adreno|Radeon(T|\(TM\))? (Graphics|\d{3}M)/i.test(n)?1:2);if(q)autoTier=false;showTier();}
NET.setup();GORILLA.setup();setSun(.16);newIdentity();NET.paint();planDay();PH=PHASES[0];populate();drawPlan();assignStudents();for(const t of [400,1200,2500])setTimeout(portrait,t);
let last=performance.now(),slow=16,since=0;$('load').hidden=true;
function loop(t){const dt=clamp((t-last)/1000,0,.05);slow=slow*.97+Math.min(120,t-last)*.03;last=t;if(!DEBUG||!window.__hold){NET.tick(dt);if(playing&&(!paused||NET.on)){update(dt);if(playing||over)updateHud(dt);if(tick%2===0&&playing)drawMini();if(bigOn&&tick%6===0)drawBig();}
    else if(!playing&&!over){now+=dt;pathBudget=2;students.forEach(s=>updateStudent(s,dt));separate(students,dt);}if(!paused)render(dt);
    if(autoTier&&!paused&&!GORILLA.vr&&++since>90&&slow>36&&tier>0){since=0;slow=16;setTier(tier-1);showTier();}}}
renderer.setAnimationLoop((t,frame)=>{GORILLA.frame=frame||null;loop(t);});
if(DEBUG)window.__g=s=>eval(s);
