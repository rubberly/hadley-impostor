'use strict';
// Everyone in the building is drawn from a handful of instanced body parts, posed each frame.
const CAP_PEOPLE=64;
function limbGeo(r0,r1,len,seg=8){const p=[[0.001,r0*.95],[r0*.7,r0*.7],[r0,0],[r1,-len],[r1*.7,-len-r1*.7],[0.001,-len-r1*.95]].map(a=>new T.Vector2(a[0],a[1])).reverse();return new T.LatheGeometry(p,seg);}
const lathe=(pts,seg,sx=1,sz=1)=>{const g=new T.LatheGeometry(pts.map(a=>new T.Vector2(a[0],a[1])),seg);g.scale(sx,1,sz);g.computeVertexNormals();return g;};
const ballGeo=new T.SphereGeometry(1,12,9);
const hairShort=new T.SphereGeometry(.183,14,8,0,PI*2,0,PI*.5);hairShort.rotateX(-.42);hairShort.translate(0,.025,-.012);
const hairLong=(()=>{const g=new T.SphereGeometry(.2,14,12,PI*.02,PI*.96,0,PI*.88);g.rotateY(PI);g.scale(1,1.45,.95);g.translate(0,-.055,.02);return g;})();
const shoeGeo=new T.BoxGeometry(.115,.085,.25);shoeGeo.translate(0,-.03,.05);
const packGeo=new T.BoxGeometry(.3,.38,.15);packGeo.translate(0,.23,-.22);
const eyeGeo=new T.SphereGeometry(1,8,6),plateGeo=new T.BoxGeometry(1,1,1);
const PARTS={};
function part(name,geo,cap){const m=new T.InstancedMesh(geo,new T.MeshLambertMaterial({side:name==='hairLong'?T.DoubleSide:T.FrontSide}),cap);m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(cap*3),3);m.instanceColor.setUsage(T.DynamicDrawUsage);m.n=0;scene.add(m);PARTS[name]=m;}
part('torso',lathe([[.001,-.02],[.15,-.01],[.17,.06],[.165,.2],[.185,.36],[.16,.45],[.07,.5],[.001,.51]],14,1,.68),CAP_PEOPLE);
part('hips',lathe([[.001,-.1],[.12,-.09],[.165,0],[.16,.06],[.001,.07]],12,1,.72),CAP_PEOPLE);
part('head',lathe([[.001,-.17],[.07,-.165],[.13,-.11],[.165,-.01],[.17,.06],[.14,.13],[.08,.17],[.001,.18]],16,1,1),CAP_PEOPLE);
part('neck',limbGeo(.055,.06,.09),CAP_PEOPLE);
part('hairShort',hairShort,CAP_PEOPLE);part('hairLong',hairLong,CAP_PEOPLE);
part('uarm',limbGeo(.062,.05,.22),CAP_PEOPLE*2);part('farm',limbGeo(.047,.036,.2),CAP_PEOPLE*2);
part('thigh',limbGeo(.088,.066,.35),CAP_PEOPLE*2);part('shin',limbGeo(.066,.05,.34),CAP_PEOPLE*2);
part('shoe',shoeGeo,CAP_PEOPLE*2);part('pack',packGeo,CAP_PEOPLE);part('ball',ballGeo,CAP_PEOPLE*8);part('eye',eyeGeo,CAP_PEOPLE*4);part('plate',plateGeo,CAP_PEOPLE*3);
const blobs=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:tex(64,64,(g)=>{const a=g.createRadialGradient(32,32,3,32,32,31);a.addColorStop(0,'rgba(15,15,35,.5)');a.addColorStop(1,'rgba(15,15,35,0)');g.fillStyle=a;g.fillRect(0,0,64,64);})}),CAP_PEOPLE);blobs.frustumCulled=false;blobs.n=0;scene.add(blobs);

const _e=new T.Euler(),_t=new T.Matrix4(),_s=new T.Matrix4(),_q=new T.Matrix4(),mats=Array.from({length:8},()=>new T.Matrix4());
const joint=(out,par,x,y,z,rx=0,ry=0,rz=0)=>{_e.set(rx,ry,rz);_t.makeRotationFromEuler(_e);_t.setPosition(x,y,z);return out.multiplyMatrices(par,_t);};
const put=(name,m,col,x=0,y=0,z=0,sx=0,sy=sx,sz=sx)=>{const p=PARTS[name];if(p.n>=p.instanceMatrix.count)return;let k=m;
  if(sx){_s.makeScale(sx,sy,sz);_s.setPosition(x,y,z);k=_q.multiplyMatrices(m,_s);}
  k.toArray(p.instanceMatrix.array,p.n*16);const a=p.instanceColor.array,i=p.n*3;a[i]=col.r;a[i+1]=col.g;a[i+2]=col.b;p.n++;};
const C=h=>new T.Color(h),WHITE=C(0xffffff),DARK=C(0x1a1d28);
const SKIN=[0xf7d3b5,0xeabf98,0xd9a173,0xb97a4d,0x8c5633,0x643b23],HAIR=[0x1d1712,0x3a2618,0x5e3b20,0x8f5f2e,0xd2a558,0xa64a26,0x111118],
 SHIRT=[0xd8412f,0x3f7fc4,0x63a86b,0xf2c14e,0x8a6bc9,0xf08a5d,0x2f9e9e,0xe98bab,0x55607a,0xf1efe8,0x2c4a7c,0xc2d45f],PANTS=[0x2f405f,0x49597a,0x23262f,0x8a7a5c,0x5f6570],SHOE=[0xffffff,0x22252e,0xd8412f,0x3f7fc4];
function makeLook(kind){const adult=kind!=='student'&&kind!=='player',l={skin:C(pick(SKIN)),hair:C(pick(HAIR)),shirt:C(pick(SHIRT)),pants:C(pick(PANTS)),shoes:C(pick(SHOE)),pack:C(pick(SHIRT)),style:pick(['short','short','long','long','bun','curly','pony']),scale:rnd(.93,1.06),short:Math.random()<.35,hasPack:Math.random()<.8,glasses:Math.random()<.2,wide:1};
  if(adult){l.scale=rnd(1.16,1.24);l.hasPack=false;l.short=false;l.shirt=C(pick([0x7d9bb8,0xa7886a,0x8fa37c,0xb06b6b,0x6f6a8f,0xdcd3c0]));l.shoes=C(0x2a2320);l.wide=1.08;}
  if(kind==='principal')Object.assign(l,{skin:C(0xeab998),hair:C(0x6b6660),shirt:C(0x343b4c),pants:C(0x262b38),style:'bald',scale:1.32,wide:1.22,tie:C(0xe2442f),stache:1,glasses:false});
  if(kind==='monitor')Object.assign(l,{shirt:C(0xd8e84a),pants:C(0x23262f),scale:1.24,cap:C(0x14233f),style:'short',wide:1.12,glasses:false});
  if(kind==='player')Object.assign(l,{scale:1,hasPack:true,glasses:false});return l;}

let nChars=0;
function makePerson(kind,x,z,ry=0){return {id:nChars++,kind,x,z,ry,y:0,spd:0,ph:rnd(6),pose:'stand',act:null,actT:0,look:makeLook(kind),sit:0,t:rnd(10)};}
// Pose one person and append their parts to the instance buffers.
function drawPerson(c,dt,near){
  const l=c.look,S=l.scale,sitting=c.pose==='sit';c.sit+=((sitting?1:0)-c.sit)*Math.min(1,dt*9);c.t+=dt;c.ph+=dt*(c.spd<3.6?2.3+c.spd*1.75:4+c.spd*1.45);
  const run=clamp((c.spd-3.4)/2,0,1),mv=clamp(c.spd/1.2,0,1),sw=Math.sin(c.ph),co=Math.cos(c.ph),amp=mv*(.5+.5*run),k=c.sit;
  const bob=mv*Math.abs(co)*(.02+.05*run),lean=run*.24*mv,[R,B,H,A,F,G,J]=mats;
  _e.set(0,c.ry,0);R.makeRotationFromEuler(_e);R.scale(_v.set(S*l.wide,S,S*l.wide));R.setPosition(c.x,c.y+(c.hop||0),c.z);
  const hip=(.81*(1-k)+.53*k)+bob;
  joint(B,R,0,hip,0,lean,mv*sw*.1*(1-k),0);put('hips',B,l.pants);
  joint(G,B,0,.04,0,k*.06+(c.act==='laugh'?Math.sin(c.t*16)*.05:0)+(c.act==='write'?.16:0),-mv*sw*.18,0);put('torso',G,l.shirt);
  if(l.tie&&near){put('plate',G,WHITE,0,.34,.112,.11,.2,.04);put('plate',G,l.tie,0,.29,.127,.045,.26,.03);}
  if(c.kind==='monitor'&&near)put('plate',G,C_STRIPE,0,.2,0,.35,.05,.25);
  if(l.hasPack&&!sitting)put('pack',G,l.pack);
  // head
  put('neck',joint(H,G,0,.56,0),l.skin);
  const look=c.lookAt||0;joint(H,G,0,.7,.01,-lean*.7+(c.act==='write'?.3:0)+Math.sin(c.t*1.1)*.025,look+Math.sin(c.t*.5+c.id)*.12*(1-mv),0);put('head',H,l.skin);
  if(l.style==='long')put('hairLong',H,l.hair);
  if(l.style!=='bald'){put('hairShort',H,l.hair);}else{put('ball',H,l.hair,.15,.0,-.04,.045,.07,.09);put('ball',H,l.hair,-.15,0,-.04,.045,.07,.09);}
  if(l.style==='bun')put('ball',H,l.hair,0,.2,-.07,.08);if(l.style==='curly'){put('ball',H,l.hair,0,.13,-.03,.19,.12,.18);}if(l.style==='pony')put('ball',H,l.hair,0,-.02,-.24,.06,.17,.07);
  if(l.cap){put('ball',H,l.cap,0,.09,-.01,.19,.12,.19);put('plate',H,l.cap,0,.1,.2,.24,.02,.18);}
  if(near){const bl=(c.t+c.id)%3.7<.12?.15:1,cr=c.angry;
    for(const s of [-1,1]){put('eye',H,WHITE,s*.063,.015,.146,.036,.043*bl,.02);put('eye',H,DARK,s*.06,.012,.161,.019,.026*bl,.012);joint(J,H,s*.065,.083,.155,0,0,cr?s*.42:-s*.1);put('plate',J,l.style==='bald'?DARK:l.hair,0,cr?-.012:0,0,.07,.016,.02);
      if(l.glasses)put('plate',H,DARK,s*.065,-.035,.168,.085,.012,.01);}
    put('ball',H,l.skin,0,-.03,.172,.022,.026,.024);
    if(l.stache)put('ball',H,l.hair,0,-.068,.158,.075,.022,.025);put('plate',H,C_MOUTH,0,-.095,.134,cr||c.act==='laugh'?.06:.055,cr||c.act==='laugh'?.035:.012,.03);}
  // arms
  for(const s of [-1,1]){const g=-sw*s;let ux=g*amp*1.05,uz=s*.1,fx=-.18-run*1.15*mv;
    if(k>.5){ux=-.75;fx=-.75;uz=s*.05;}
    if(c.act==='hand'&&s>0){ux=-3.0;fx=-.1;uz=.12;}else if(c.act==='write'&&s>0){ux=-.95+Math.sin(c.t*13)*.04;fx=-.8;}
    else if(c.act==='laugh'){ux=-.5;fx=-1.5;}else if(c.act==='reach'){ux=-1.35+Math.sin(c.t*9+s)*.13;fx=-.35;}
    else if(c.act==='grab'){ux=-1.45+sw*s*.28;fx=-.2;}else if(c.act==='talk'&&s>0){ux=-.55+Math.sin(c.t*5)*.2;fx=-1.3;}else if(c.act==='tray'){ux=-.65;fx=-1;}
    joint(A,G,s*.205,.4,0,ux,0,uz);put('uarm',A,l.shirt);joint(F,A,0,-.24,0,fx,0,0);put('farm',F,l.short?l.skin:l.shirt);if(near)put('ball',F,l.skin,0,-.235,0,.045);}
  if(c.act==='tray')put('plate',G,C_TRAY,0,.2,.4,.42,.03,.3);
  // legs
  for(const s of [-1,1]){const g=-sw*s;let tx=-g*amp*.85,sx=Math.max(0,-Math.cos(c.ph)*s)*amp*1.45+.04*mv;
    tx=tx*(1-k)-1.5*k;sx=sx*(1-k)+1.5*k;
    joint(A,B,s*.09,-.04,0,tx-lean*.5,0,0);put('thigh',A,l.pants);joint(F,A,0,-.36,0,sx,0,0);put('shin',F,l.short&&l.style!=='bald'?l.skin:l.pants);
    joint(J,F,0,-.36,0,-(tx+sx)*.45*(1-k),0,0);put('shoe',J,l.shoes);}
  _s.makeRotationX(-PI/2);_s.scale(_v.set(.95*S,.95*S,1));_s.setPosition(c.x,.02,c.z);_s.toArray(blobs.instanceMatrix.array,blobs.n++*16);
}
const _v=new T.Vector3(),C_STRIPE=C(0xc9d2dd),C_MOUTH=C(0x7c2f2c),C_TRAY=C(0xd8412f);
function beginPeople(){for(const k in PARTS)PARTS[k].n=0;blobs.n=0;}
function endPeople(){for(const k in PARTS){const p=PARTS[k];p.count=p.n;p.visible=p.n>0;p.instanceMatrix.needsUpdate=true;p.instanceColor.needsUpdate=true;}blobs.count=blobs.n;blobs.instanceMatrix.needsUpdate=true;}

/* ---------- sound: everything is synthesised ---------- */
const Snd={on:true,ctx:null,
 start(){if(this.ctx)return this.ctx.resume();try{const A=this.ctx=new (window.AudioContext||window.webkitAudioContext)();this.out=A.createGain();this.out.gain.value=this.on?.55:0;this.out.connect(A.destination);
   const b=this.noise=A.createBuffer(1,A.sampleRate,A.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
   const h=A.createBufferSource(),f=A.createBiquadFilter(),g=A.createGain();h.buffer=b;h.loop=true;f.type='bandpass';f.frequency.value=420;f.Q.value=.6;g.gain.value=.018;h.connect(f).connect(g).connect(this.out);h.start();
   this.next=A.currentTime+.1;this.step=0;setInterval(()=>this.music(),90);}catch(e){this.ctx=null;}},
 toggle(){this.on=!this.on;if(this.out)this.out.gain.value=this.on?.55:0;},
 tone(f,len,vol,type='sine',at=0,to){const A=this.ctx;if(!A)return;const t=Math.max(A.currentTime,at||A.currentTime),o=A.createOscillator(),g=A.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+len);g.gain.setValueAtTime(0.0001,t);g.gain.linearRampToValueAtTime(vol,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(g).connect(this.out);o.start(t);o.stop(t+len+.02);},
 hiss(len,vol,freq,at=0){const A=this.ctx;if(!A)return;const t=Math.max(A.currentTime,at||0),s=A.createBufferSource(),f=A.createBiquadFilter(),g=A.createGain();s.buffer=this.noise;f.type='bandpass';f.frequency.value=freq;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+len);s.connect(f).connect(g).connect(this.out);s.start(t,Math.random()*.8);s.stop(t+len);},
 bell(){if(!this.ctx)return;for(let i=0;i<22;i++){const t=this.ctx.currentTime+i*.07;this.tone(1480,.09,.07,'square',t);this.tone(2130,.09,.05,'triangle',t);}},
 good(){this.tone(660,.12,.14,'triangle');if(this.ctx)this.tone(990,.2,.14,'triangle',this.ctx.currentTime+.09);},
 bad(){this.tone(230,.28,.16,'sawtooth',0,120);},star(){if(!this.ctx)return;const t=this.ctx.currentTime;for(let i=0;i<3;i++)this.tone(880-i*150,.14,.13,'square',t+i*.1);},
 foot(run){this.hiss(.07,run?.13:.06,run?700:480);},whistle(){if(!this.ctx)return;for(let i=0;i<9;i++)this.tone(i%2?2500:2750,.06,.07,'sine',this.ctx.currentTime+i*.05);},
 level:0,
 music(){const A=this.ctx;if(!A||A.state!=='running')return;if(this.next<A.currentTime-.3)this.next=A.currentTime+.05;const L=this.level;
   while(this.next<A.currentTime+.2){const s=this.step++,t=this.next,bar=(s>>4)%4;
     if(L>0){const root=[55,55,65.4,49][bar],n=s%16;if([0,3,6,8,11,14].includes(n))this.tone(root*(n===14?1.5:1),.16,.16,'sawtooth',t);if(n%4===0)this.tone(130,.14,.24,'sine',t,42);if(n%8===4)this.hiss(.12,.13,1800,t);if(n%2===0||L>3)this.hiss(.035,.05,7000,t);
       if(L>2&&[0,2,5,7,10].includes(n))this.tone(root*8*[1,1.189,1.5,1.335,1.189][[0,2,5,7,10].indexOf(n)],.11,.045,'square',t);this.next+=.135-L*.007;}
     else{const ch=[[262,330,392],[220,262,330],[175,220,262],[196,247,294]][bar],n=s%16;if([0,3,6,10,12].includes(n))this.tone(ch[(n+bar)%3]*(n===6?2:1),.5,.028,'triangle',t);if(n===0)this.tone(ch[0]/4,.7,.05,'sine',t);if(n%4===2)this.hiss(.03,.012,6000,t);this.next+=.17;}}}};
function say(txt){if(!Snd.on||!window.speechSynthesis)return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(txt);u.pitch=.55;u.rate=1.08;u.volume=.8;speechSynthesis.speak(u);}catch(e){}}
