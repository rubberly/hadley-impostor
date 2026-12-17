'use strict';
// Friends. Private rooms over WebRTC, no public lobby. Two ways of finding each other run side by side and whichever lands first is used:
// PeerJS (about a second: every player takes one of 8 numbered places in the room and calls the others) and Trystero (slower, but has no single server to fail).
// One player's game runs the school day and the crowd. Whoever is being chased, or is talking to a student, runs those characters themselves,
// so a chase never lags for the person running away.
const NET=(()=>{
  const N={on:false,code:'',id:Array.from(crypto.getRandomValues(new Uint8Array(9)),v=>v.toString(36)).join(''),friends:new Map(),hold:null,track:null,mic:false},ACTS=[null,'talk','reach','laugh','write','hand','arms','grab','tray'],STATES=['idle','go','leave','toLocker','locker','spot','approach','talk','chase'];
  const ABC='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',cleanCode=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8),cleanName=s=>String(s||'').replace(/[^\p{L}\p{N} _.'-]/gu,'').trim().slice(0,12);
  const num=(v,a,b,d=0)=>Number.isFinite(v)?clamp(v,a,b):d,mem={get(k){try{return sessionStorage[k]||localStorage[k]||'';}catch(e){return'';}},set(k,v,s){try{(s?sessionStorage:localStorage)[k]=v;}catch(e){}}};
  let room=null,send={},peer=null,slot=0,dialT=0,dials=0,voice=null,bornAt=0,tMe=0,tNpc=0,tDay=0,tOwn=0,tHello=0,joinNo=0,day=null,led=false,trackT=0,listT=0;const sounds=new Map(),links=new Map(),SLOTS=8; // links: connection key -> {id: that player's own random id, send(k,d), voice()}
  N.links=links;const uid={get:k=>links.get(k)&&links.get(k).id},best=id=>{for(const [k,l] of links)if(l.id===id&&l.fast)return k;for(const [k,l] of links)if(l.id===id)return k;return null;};
  const secs=()=>performance.now()/1000,npcs=()=>[...students,principal,...monitors],fresh=f=>secs()-f.t<3.5,active=f=>f.p&&!f.away&&fresh(f);
  N.me=()=>cleanName($('nick').value)||ID.first;
  const packLook=l=>[l.model,+l.scale.toFixed(3),l.hasPack?1:0,...['shirt','pants','hair','skin','shoes','pack'].map(k=>pack24(l[k]))];
  const unpackLook=a=>{if(!Array.isArray(a)||!MODEL[a[0]])return null;const l={model:a[0],scale:num(a[1],.7,1.2,.9),hasPack:!!a[2]};['shirt','pants','hair','skin','shoes','pack'].forEach((k,i)=>{const v=num(a[3+i],0,0xffffff)|0;l[k]=new T.Color((v>>16)/255,(v>>8&255)/255,(v&255)/255);});return l;};
  // to: one player's id. Everybody gets a message once, over their best connection; connections we have not heard from yet get 'me' so both sides learn who is there.
  const post=(k,d,to)=>{for(const [key,l] of links)if(l.id?(to===undefined||l.id===to)&&best(l.id)===key:k==='me')try{const p=l.send(k,d);p&&p.catch&&p.catch(()=>{});}catch(e){}};

  /* ---------- joining ---------- */
  N.join=async raw=>{const code=cleanCode(raw);if(code.length<4){N.say('A room code has 4 to 8 letters and numbers.');return;}N.leave();const no=++joinNo;N.code=code;N.paint();N.say('Connecting...');
    N.on=true;mem.set('room',code,true);const tries=await Promise.allSettled([viaPeer(code,no),viaTrystero(code,no)]);if(no!==joinNo)return;
    if(tries.every(t=>t.status==='rejected')){N.leave();N.say('Could not reach the friend network. Check the internet, or try another network. Some school networks block it.');}};
  const waiting=()=>{if(!N.friends.size)N.say('Room is open. Waiting for friends to type the same code.');};
  function hear(key,k,d){const l=links.get(key);if(!l||!d||typeof d!=='object')return;if(k==='me'){const i=String(d.i||'').slice(0,24);if(!i||i===N.id)return;const isNew=l.id!==i;l.id=i;if(isNew){l.send('me',hello(true));l.voice();}onMe(d,i);return;}const id=l.id;if(!id)return;
    if(k==='npc')onNpc(d,id);else if(k==='day'){if(id===leader())day={...d,at:secs()};}else if(k==='crowd'){if(id===leader()||!playing)onCrowd(d);}else if(k==='ev')onEv(d,id);}
  function unlink(key){const l=links.get(key);if(!l)return;links.delete(key);hush(key);if(l.id&&!best(l.id))drop(l.id);}
  function play(key,st){let a=sounds.get(key);if(!a){a=document.createElement('audio');a.autoplay=true;document.body.appendChild(a);sounds.set(key,a);}a.srcObject=st;a.play().catch(()=>{});}
  async function viaPeer(code,no){const {Peer}=await import('https://cdn.jsdelivr.net/npm/peerjs@1.5.5/+esm'),h=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode('impostor-school-'+code))),base='imp-'+[...h].slice(0,12).map(v=>v.toString(16).padStart(2,'0')).join('')+'-';
    if(no!==joinNo)return;
    const take=n=>new Promise((yes,nope)=>{const p=new Peer(base+n,{debug:0});let open=false;const late=setTimeout(()=>{if(!open){p.destroy();nope(new Error('slow'));}},15000);p.on('open',()=>{if(!open){open=true;clearTimeout(late);yes(p);}});p.on('error',e=>{if(!open&&e.type!=='peer-unavailable'){clearTimeout(late);p.destroy();nope(e);}});});
    let p=null,n=1;for(;n<=SLOTS&&!p;n++)try{p=await take(n);}catch(e){if(no!==joinNo)return;if(e.type!=='unavailable-id')throw e;}if(no!==joinNo){p&&p.destroy();return;}if(!p){N.say('That room is full. It holds 8 players.');return;}
    n--;peer=p;slot=n;
    const wire=(c,k)=>{const key='p'+k;const up=()=>{if(peer!==p||links.get(key)&&links.get(key).c===c)return;links.set(key,{c,fast:true,id:null,send:(a,d)=>{if(c.open)c.send([a,d]);},voice:()=>{if(voice)p.call(base+k,voice);}});c.send(['me',hello(true)]);};
      if(c.open)up();c.on('open',up);c.on('data',d=>{if(peer===p&&Array.isArray(d)&&links.get(key)&&links.get(key).c===c)hear(key,String(d[0]),d[1]);});const gone=()=>{if(peer===p&&links.get(key)&&links.get(key).c===c)unlink(key);};c.on('close',gone);c.on('error',gone);},num1=id=>id.startsWith(base)?+id.slice(base.length):0;
    p.on('connection',c=>{const k=num1(c.peer);if(k>=1&&k<=SLOTS)wire(c,k);});p.on('call',m=>{m.answer();m.on('stream',st=>{if(peer===p)play('p'+num1(m.peer),st);});});p.on('disconnected',()=>{if(peer===p&&!p.destroyed)setTimeout(()=>{try{p.reconnect();}catch(e){}},1500);});
    N.dial=()=>{for(let k=1;k<=SLOTS;k++)if(k!==n&&!links.has('p'+k)){const c=p.connect(base+k,{reliable:true,serialization:'json'});if(c)wire(c,k);}};dials=0;dialT=3;N.dial();waiting();}
  async function viaTrystero(code,no){const tr=await import('https://cdn.jsdelivr.net/npm/trystero@0.27.0/+esm');if(no!==joinNo)return;const r=room=tr.joinRoom({appId:'impostor-school-game-v1',password:'hall-pass-'+code,identity:'none',relayConfig:{redundancy:8}},'room-'+code);
      for(const k of ['me','npc','day','crowd','ev']){send[k]=r.makeAction(k);send[k].onMessage((d,{peerId})=>{if(room===r)hear('t'+peerId,k,d);});}
      r.onPeerJoin(({peerId})=>{if(room!==r)return;links.set('t'+peerId,{fast:false,id:null,send:(k,d)=>send[k].send(d,{target:peerId}),voice:()=>{const i=uid.get('t'+peerId);if(voice&&best(i)==='t'+peerId)try{r.addStream(voice,{target:peerId});}catch(e){}}});post('me',hello(true));});r.onPeerLeave(({peerId})=>{if(room===r)unlink('t'+peerId);});
      r.onPeerStream((st,{peerId})=>{if(room===r)play('t'+peerId,st);});waiting();}
  N.leave=()=>{joinNo++;if(room)try{room.leave();}catch(e){}{const p=peer;peer=null;try{p&&p.destroy();}catch(e){}}room=null;send={};N.dial=null;for(const p of [...sounds.keys()])hush(p);links.clear();for(const id of [...N.friends.keys()])drop(id,true);N.on=false;N.code='';N.track=null;day=null;try{delete sessionStorage.room;}catch(e){}N.paint();};
  const drop=(id,quiet)=>{const f=N.friends.get(id);if(f){scene.remove(f.tag,f.beam,...f.gloves);f.tag.material.map.dispose();f.tag.material.dispose();N.friends.delete(id);if(N.track===id)N.track=null;if(!quiet&&playing)toast(f.name+' left',1.8);}N.paint();};
  const hush=p=>{const a=sounds.get(p);if(a){a.srcObject=null;a.remove();sounds.delete(p);}};

  /* ---------- messages ---------- */
  const gloveGeo=new T.SphereGeometry(.1,14,10),beamGeo=new T.CylinderGeometry(.12,.12,30,10,1,true);
  function makeFriend(id){const c=document.createElement('canvas');c.width=512;c.height=128;const map=new T.CanvasTexture(c);map.encoding=T.sRGBEncoding;const col=['#2de2c6','#ffd166','#ff8fb8','#8fc7ff','#b9f27c','#ffa25e','#c9a7ff'][N.friends.size%7];
    const tag=new T.Sprite(new T.SpriteMaterial({map,depthTest:false,depthWrite:false,transparent:true,fog:false}));tag.renderOrder=40;tag.frustumCulled=false;const beam=new T.Mesh(beamGeo,new T.MeshBasicMaterial({color:C(new T.Color(col).getHex()),transparent:true,opacity:.45,depthTest:false,depthWrite:false,fog:false}));beam.visible=false;beam.renderOrder=39;
    const gloves=[0,1].map(()=>{const m=new T.Mesh(gloveGeo,new T.MeshStandardMaterial({color:C(new T.Color(col).getHex()),roughness:.6}));m.visible=false;return m;});scene.add(tag,beam,...gloves);
    const f={id,name:'Friend',c:makePerson('player',-14,37.4,PI),col,tag,beam,gloves,cv:c,t:secs(),p:0,st:0,ping:0,txt:'',x:-14,z:37.4,h:0,ry:0,first:true};N.friends.set(id,f);return f;}
  function onMe(d,id){const now=secs();let f=N.friends.get(id);const isNew=!f;if(!f){if(N.friends.size>=15)return;f=makeFriend(id);}const was=f.p;f.t=now;f.name=cleanName(d.n)||'Friend';f.p=d.p?1:0;f.away=!!d.w;f.b0=now-num(d.b,0,1e6);f.st=num(d.s,0,5)|0;f.hid=!!d.hi;f.hold=Number.isInteger(d.u)?d.u:-1;
    f.x=num(d.x,-80,80,f.x);f.z=num(d.z,-62,OFF+66,f.z);f.h=num(d.h,0,6);f.ry=num(d.r,-1e4,1e4);f.spd=num(d.v,0,12);f.c.pose=d.o?'sit':'stand';f.c.act=ACTS[d.a]||null;f.g=Array.isArray(d.g)&&d.g.length===6&&d.g.every(Number.isFinite)?d.g.map(v=>clamp(v,-2.5,3)):null;
    const l=d.l&&unpackLook(d.l);if(l)f.c.look=l;if(f.first){f.first=false;f.c.x=f.x;f.c.z=f.z;}
    if(isNew){tHello=0;N.paint();N.say('Connected to '+f.name+'.');if(playing)toast(f.name+' joined your room',2.2);}if(f.p&&!was){if(isLeader())sendCrowd(id);if(playing&&!isNew)toast(f.name+' is at school. Follow the name tag.',2.6);N.paint();}}
  function onNpc(d,id){if(!playing||!Array.isArray(d))return;const list=npcs();for(const a of d){if(!Array.isArray(a)||a.length<7||!a.every(Number.isFinite))continue;const c=list[a[0]];if(!c||c.own!==id)continue;
      c.nx=clamp(a[1]/50,-80,80);c.nz=clamp(a[2]/50,-62,OFF+66);c.nr=a[3]/50;c.nv=clamp(a[4]/20,0,12);const g=a[5];c.gone=!!(g&1);c.pose=g&2?'sit':'stand';c.angry=!!(g&4);if(c.kind==='student')c.state=STATES[g>>4]||'go';else c.hunting=!!(g&8);c.act=ACTS[a[6]]||null;}}
  const packNpc=(c,i)=>[i,Math.round(c.x*50),Math.round(c.z*50),Math.round(Math.atan2(Math.sin(c.ry),Math.cos(c.ry))*50),Math.round(c.spd*20),(c.gone?1:0)|(c.pose==='sit'?2:0)|(c.angry?4:0)|(c.hunting?8:0)|Math.max(0,STATES.indexOf(c.state))<<4,Math.max(0,ACTS.indexOf(c.act||null))];
  const sendCrowd=to=>post('crowd',{c:npcs().map(c=>[c.name||'',packLook(c.look)])},to);
  function onCrowd(d){if(!Array.isArray(d.c))return;const list=npcs();d.c.slice(0,list.length).forEach((a,i)=>{if(!Array.isArray(a))return;const l=unpackLook(a[1]);if(l)list[i].look=l;if(list[i].kind==='student')list[i].name=cleanName(a[0])||list[i].name;});}
  function onEv(d,id){const f=N.friends.get(id);if(!f)return;if(d.k==='ping'){f.ping=8;f.px=num(d.x,-80,80);f.pz=num(d.z,-62,OFF+66);if(playing){toast(f.name+': over here!',2.4);Snd.good();N.track=id;trackT=0;}}else if(d.k==='gum'&&cams[d.i])cams[d.i].off=30;}
  N.ping=()=>{if(!N.on||!playing)return;post('ev',{k:'ping',x:+P.x.toFixed(1),z:+P.z.toFixed(1)});toast(N.friends.size?'You called your friends over':'No friends here yet',1.6);};
  N.gum=i=>post('ev',{k:'gum',i});

  /* ---------- who runs what ---------- */
  function leader(){let best=playing&&!document.hidden?N.id:null,b0=bornAt;for(const [id,f] of N.friends)if(active(f)&&(best===null||f.b0<b0-1||Math.abs(f.b0-b0)<=1&&id<best)){best=id;b0=f.b0;}return best;}
  const isLeader=()=>!N.on||leader()===N.id,mine=c=>!N.on||c.own===undefined||c.own===N.id;N.mine=mine;N.leads=isLeader;
  N.rank=()=>[N.id,...[...N.friends].filter(([,f])=>active(f)).map(([id])=>id)].sort().indexOf(N.id);N.count=()=>1+[...N.friends.values()].filter(active).length;
  function owners(){const lead=leader(),list=npcs(),me={id:N.id,st:stars(),x:P.x,z:P.z,hold:N.hold?list.indexOf(N.hold):-1},all=[me];for(const [id,f] of N.friends)if(active(f))all.push({id,st:f.st,x:f.x,z:f.z,hold:f.hold});all.sort((a,b)=>a.id<b.id?-1:1);
    list.forEach((c,i)=>{const need=c.kind==='principal'?1:c.kind==='monitor'?3:c.mob?5:9;let o=null,bs=-1e9;for(const p of all)if(p.st>=need){const s=p.st*25-hyp(p.x-c.x,realZ(p.z)-realZ(c.z))-(isUp(p.z)!==isUp(c.z)?20:0)+(c.own===p.id?10:0);if(s>bs){bs=s;o=p.id;}}
      if(!o){const h=all.find(p=>p.hold===i);o=h?h.id:lead;}
      if(o!==c.own){const was=c.own;c.own=o;if(o===N.id&&was!==undefined&&c!==N.hold){c.path=null;c.slip=0;if(c.kind==='student'){if(!c.gone&&c.state!=='spot'){c.state='leave';c.wait=.4;c.viaLocker=false;c.angry=false;c.act=null;}}else{c.hunting=false;c.angry=false;c.act=null;c.wait=1.5;}}}});}
  N.drive=(c,dt)=>{if(c.nx===undefined||c.gone)return;if(isUp(c.nz)!==isUp(c.z))c.z+=isUp(c.nz)?OFF:-OFF;const k=hyp(c.nx-c.x,c.nz-c.z)>5?1:Math.min(1,dt*7);c.x+=(c.nx-c.x)*k;c.z+=(c.nz-c.z)*k;c.spd+=(c.nv-c.spd)*Math.min(1,dt*8);turnTo(c,c.nr,dt*9);};

  /* ---------- every frame ---------- */
  N.began=()=>{bornAt=secs();if(day){adopt(true);}};
  N.dayRooms=()=>{if(!day||secs()-day.at>6||!Array.isArray(day.r))return null;const rs=day.r.map(id=>ROOMS.find(r=>r.id===id&&r.cls));return rs.length===3&&rs.every(Boolean)?rs:null;};
  function adopt(late){const rs=N.dayRooms();if(!rs)return;if(rs.some((r,i)=>r!==ID.rooms[i])){ID.rooms=rs;planDay();PH=PHASES[pi];}const i=num(day.i,0,PHASES.length-1)|0;if(i!==pi){startPhase(i);if(late&&i>0){PH.absent=true;P.pass=45;toast('The day already started. You have a late slip.',3);}}
    const t=num(day.t,0,200)+secs()-day.at;if(Math.abs(t-phaseT)>.5)phaseT=t;if(Math.abs(num(day.n,0,1e6)-now)>1)now=num(day.n,0,1e6);}
  N.tick=dt=>{if(!N.on)return;const s=secs();
    if(N.hold&&!['talk','approach'].includes(N.hold.state))N.hold=null;
    if(playing){if((tOwn-=dt)<0){tOwn=.2;owners();}const lead=isLeader();if(lead&&!led&&N.friends.size)sendCrowd();led=lead;if(!lead&&day&&s-day.at<3&&day.seen!==day.at){day.seen=day.at;adopt(false);}
      if((tNpc-=dt)<0){tNpc=.16;const out=[];npcs().forEach((c,i)=>{if(mine(c))out.push(packNpc(c,i));});if(out.length&&N.friends.size)post('npc',out);}
      if(lead&&(tDay-=dt)<0){tDay=.8;post('day',{r:ID.rooms.map(r=>r.id),i:pi,t:+phaseT.toFixed(2),n:+now.toFixed(2)});}}
    if((tMe-=dt)<0){tMe=playing?.09:.6;post('me',hello());}
    if(N.dial&&(dialT-=dt)<0){dialT=++dials<4?4:20;N.dial();}
    for(const [id,f] of N.friends){if(s-f.t>14){drop(id);continue;}const c=f.c;if(isUp(f.z)!==isUp(c.z))c.z+=isUp(f.z)?OFF:-OFF;const k=hyp(f.x-c.x,f.z-c.z)>5?1:Math.min(1,dt*10);c.x+=(f.x-c.x)*k;c.z+=(f.z-c.z)*k;c.h=(c.h||0)+(f.h-(c.h||0))*Math.min(1,dt*12);c.spd+=((f.spd||0)-c.spd)*Math.min(1,dt*9);turnTo(c,f.ry,dt*11);f.ping=Math.max(0,f.ping-dt);
      const a=sounds.get(best(id));if(a){const d=hyp(c.x-P.x,realZ(c.z)-realZ(P.z));a.volume=playing&&f.p?clamp(1.15-d/28,.08,1):1;}}
    const f=N.friends.get(N.track);if(N.track&&!(f&&active(f)))N.track=null;else if(f&&hyp(f.c.x-P.x,f.c.z-P.z)<2.2&&!f.ping){toast('You found '+f.name,1.8);N.track=null;objPath=null;}
    if((listT-=dt)<0){listT=.2;drawList();}};
  const hello=whole=>{const full=whole||(tHello-=1)<0;if(full&&!whole)tHello=25;const m={i:N.id,n:N.me(),p:playing&&!over?1:0,w:document.hidden?1:0,b:+(secs()-bornAt).toFixed(1),s:stars(),x:+P.x.toFixed(2),z:+P.z.toFixed(2),h:+(P.h||0).toFixed(2),r:+P.ry.toFixed(2),v:+P.spd.toFixed(1),o:P.pose==='sit'?1:0,a:Math.max(0,ACTS.indexOf(P.act||null)),hi:P.hidden?1:0,u:N.hold?npcs().indexOf(N.hold):-1};if(full)m.l=packLook(ID.look);const g=GORILLA.gloves();if(g)m.g=g;return m;};
  N.trackTarget=()=>{const f=N.friends.get(N.track);return f?f.ping>0?{x:f.px,z:f.pz}:{x:f.c.x,z:f.c.z}:null;};
  N.nextTrack=()=>{const ids=[...N.friends].filter(([,f])=>active(f)).map(([id])=>id);if(!ids.length){toast(N.on?'No friends at school yet':'Start a room on the title screen to play with friends',2.2);return;}const i=ids.indexOf(N.track)+1;N.track=ids[i]||null;objPath=null;objT=0;toast(N.track?'Showing the way to '+N.friends.get(N.track).name:'Back to your own day',1.8);};
  N.people=()=>[...N.friends.values()].filter(f=>f.p&&!f.hid&&fresh(f)).map(f=>f.c);

  /* ---------- finding each other: tags through walls, a list, map dots ---------- */
  N.draw=()=>{for(const f of N.friends.values()){const c=f.c,on=playing&&f.p&&fresh(f),y=floorY(c.x,c.z)+(c.h||0),d=Math.hypot(c.x-eye.x,y+1.2-eye.y,realZ(c.z)-eye.z);f.tag.visible=on;f.beam.visible=on&&f.ping>0;if(f.beam.visible)f.beam.position.set(f.px,floorY(f.px,f.pz)+15,realZ(f.pz));
      if(on){const k=clamp(d*.15,.8,12);f.tag.scale.set(k*2,k*.5,1);f.tag.position.set(c.x,y+(c.pose==='sit'?1.55:1.85)+k*.3,realZ(c.z));const up=isUp(c.z)===isUp(P.z)?'':isUp(c.z)?' upstairs':' downstairs',t=f.name+(d>6?`  ${Math.round(d)} m${up}`:'')+(f.away?'  (away)':'');
        if(t+f.st!==f.txt){f.txt=t+f.st;const g=f.cv.getContext('2d');g.clearRect(0,0,512,128);g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';let fs=58;do g.font=`700 ${fs}px 'Chakra Petch',Bahnschrift,sans-serif`;while(g.measureText(t).width>490&&(fs-=4)>24);g.lineWidth=12;g.strokeStyle='#140c22';g.strokeText(t,256,92);g.fillStyle=f.col;g.fillText(t,256,92);if(f.st){g.font='44px sans-serif';const s='★'.repeat(f.st);g.strokeText(s,256,32);g.fillStyle='#ffd166';g.fillText(s,256,32);}f.tag.material.map.needsUpdate=true;}}
      const g=on&&!f.hid&&f.g&&d<40&&isUp(c.z)===isUp(P.z);f.gloves.forEach((m,i)=>{m.visible=!!g;if(g){const s=Math.sin(c.ry),q=Math.cos(c.ry),[a,b,e]=f.g.slice(i*3,i*3+3);m.position.set(c.x-q*a+s*e,y+b,realZ(c.z)+s*a+q*e);}});}};
  function drawList(){const el=$('friends'),a=[...N.friends.values()].filter(f=>f.p);el.hidden=!playing||!N.on;if(el.hidden)return;while(el.children.length<a.length+1){const r=document.createElement('div');r.innerHTML='<i></i><b></b><span></span>';el.appendChild(r);}
    [...el.children].forEach((r,i)=>{const f=a[i],[ar,nm,tx]=r.children;if(i===a.length){r.hidden=false;ar.textContent='';nm.textContent=a.length?'':'Room '+N.code;tx.textContent=a.length?'T guide · G call · V mic '+(N.mic?'on':'off'):'waiting for friends';nm.style.color='';return;}r.hidden=!f;if(!f)return;const c=f.c,dx=c.x-P.x,dz=realZ(c.z)-realZ(P.z),q=Math.atan2(dx,dz)-P.yaw;ar.textContent='▲';ar.style.transform=`rotate(${-q}rad)`;ar.style.color=nm.style.color=f.col;nm.textContent=f.name;tx.textContent=(f.away?'away':roomAt(c.x,c.z).name)+' · '+Math.round(hyp(dx,dz))+' m'+(f.st?' · '+'★'.repeat(f.st):'')+(N.track===f.id?' · guiding':'');});}
  N.dots=(g,icon,X,Y,on)=>{for(const f of N.friends.values()){if(!f.p||!fresh(f)||!on(f.c.z))continue;const x=X(f.c.x),y=Y(f.c.z);g.fillStyle='#140c22';g.beginPath();g.arc(x,y,icon*1.35,0,7);g.fill();g.fillStyle=f.col;g.beginPath();g.arc(x,y,icon*1.05,0,7);g.fill();}};
  N.names=(g,X,Y,up)=>{g.textAlign='center';g.textBaseline='middle';g.font="700 20px 'Chakra Petch',Bahnschrift,sans-serif";for(const f of N.friends.values())if(f.p&&fresh(f)&&isUp(f.c.z)===up){g.lineWidth=6;g.strokeStyle='#140c22';g.strokeText(f.name,X(f.c.x),Y(f.c.z)-20);g.fillStyle=f.col;g.fillText(f.name,X(f.c.x),Y(f.c.z)-20);}};

  /* ---------- voice, off until you turn it on ---------- */
  N.toggleMic=async()=>{if(!N.on){toast('Voice works once you are in a room',1.8);return;}if(voice){N.mic=!N.mic;voice.getAudioTracks().forEach(t=>t.enabled=N.mic);}else try{voice=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});N.mic=true;for(const [k,l] of links)if(l.id&&best(l.id)===k)l.voice();}catch(e){toast('The microphone is blocked',2);return;}toast(N.mic?'Mic on. Your friends can hear you.':'Mic off',1.8);};

  /* ---------- title screen panel ---------- */
  N.say=t=>{$('netMsg').textContent=t;};
  N.paint=()=>{const inRoom=!!N.code;$('netOut').hidden=inRoom;$('netIn').hidden=!inRoom;$('nick').hidden=inRoom;$('netCode').textContent=N.code;$('netWho').textContent=!inRoom?'':[N.me()+' (you)',...[...N.friends.values()].map(f=>f.name+(f.p?' (at school)':''))].join(', ');$('netLink').hidden=location.protocol==='file:';};
  const copy=(t,b)=>{const was=b.textContent;(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>{b.textContent='Copied';},()=>{b.textContent=N.code;}).then(()=>setTimeout(()=>b.textContent=was,1600));};
  N.setup=()=>{$('nick').value=cleanName(mem.get('nick'));$('nick').oninput=()=>{mem.set('nick',cleanName($('nick').value));N.paint();};$('netHost').onclick=()=>{const r=crypto.getRandomValues(new Uint8Array(6));N.join([...r].map(v=>ABC[v%32]).join(''));};$('netJoin').onclick=()=>N.join($('netTyped').value);$('netTyped').onkeydown=e=>{if(e.key==='Enter')N.join($('netTyped').value);};$('netLeave').onclick=()=>{N.leave();N.say('');};
    $('netCopy').onclick=e=>copy(N.code,e.target);$('netLink').onclick=e=>{const u=new URL(location.href);u.search='?room='+N.code;u.hash='';copy(u.href,e.target);};N.paint();let r='';try{r=sessionStorage.room||'';}catch(e){}r=cleanCode(new URLSearchParams(location.search).get('room')||r);if(r)N.join(r);
    addEventListener('pagehide',()=>{try{room&&room.leave();}catch(e){}try{peer&&peer.destroy();}catch(e){}});
    setInterval(()=>{if(N.on&&document.hidden)post('me',hello(true));},1000); /* frames stop in a hidden tab, so keep answering friends from here */document.addEventListener('visibilitychange',()=>{if(!N.on)return;if(!document.hidden)bornAt=secs();post('me',hello());});};
  return N;})();
