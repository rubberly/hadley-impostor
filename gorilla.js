'use strict';
// Moving with your arms, like Gorilla Tag.
// Headset: your hands are solid. Push off floors, desks and walls to throw yourself along; there is nothing else to learn.
// Camera arms: a webcam watches your arms. Pump them to walk or run, turn your shoulders to turn, throw both hands up to jump.
const GORILLA=(()=>{
  const EYE=1.12,REACH=1.28,MAXV=8.6,V=()=>new T.Vector3(),G={vr:false,cam:false,held:false,spd:0,pump:0,frame:null};
  const head={p:new T.Vector3(0,1.6,0),q:new T.Quaternion(),last:null},a=V(),b=V(),d=V(),q=new T.Quaternion(),Y=new T.Vector3(0,1,0);
  let lift=0,recal=true,rigYaw=PI,lastYaw=null,snapped=false,vel=[],ended=null;
  const ctr=[0,1].map(i=>({i,grip:renderer.xr.getControllerGrip(i),ray:renderer.xr.getController(i),side:i,src:null,pos:V(),last:V(),n:V(),touch:false,has:false,was:{}}));

  /* ---------- the hands and sleeves you see ---------- */
  const skinM=new T.MeshStandardMaterial({roughness:.7}),sleeveM=new T.MeshStandardMaterial({roughness:.85}),ball=new T.SphereGeometry(1,16,12),tube=new T.CylinderGeometry(.052,.068,1,14),arms=[0,1].map(k=>{const h=new T.Group(),sg=k?1:-1,part=(x,y,z,sx,sy,sz)=>{const m=new T.Mesh(ball,skinM);m.position.set(x,y,z);m.scale.set(sx,sy,sz);h.add(m);};
    part(0,0,0,.048,.03,.058);for(let i=0;i<4;i++){const x=(i-1.5)*.023;part(x,.002,-.068,.0125,.0135,.03);part(x,-.012,-.098,.0115,.0125,.022);}part(-sg*.05,-.004,-.018,.015,.015,.034);const s=new T.Mesh(tube,sleeveM);h.visible=s.visible=false;scene.add(h,s);return{h,s};});
  function showArm(k,shoulder,hand,quat){const r=arms[k];r.h.visible=r.s.visible=true;r.h.position.copy(hand);r.h.quaternion.copy(quat);d.copy(hand).sub(shoulder);const l=Math.max(.05,d.length()-.04);d.normalize();r.s.position.copy(shoulder).addScaledVector(d,l/2);r.s.scale.set(1,l,1);r.s.quaternion.setFromUnitVectors(Y,d);}
  const hideArms=()=>arms.forEach(r=>r.h.visible=r.s.visible=false);

  /* ---------- headset: what the hands are doing ---------- */
  const toWorld=(v,o)=>o.copy(v).sub(a.set(head.p.x,0,head.p.z)).applyAxisAngle(Y,rigYaw).add(a.set(P.x,P.y+lift,P.z)); // plan coordinates, so z still carries the floor
  const blocked=(x,y,z,walls)=>{const h=y-floorY(x,z);if(h<0)return true;for(const s of solids)if(x>s.x0&&x<s.x1&&z>s.z0&&z<s.z1&&h<(s.h===Infinity?3.3:s.h)&&(walls||s.h!==Infinity))return true;return false;};
  const pad=c=>c.src&&c.src.gamepad,btn=(c,i)=>{const p=pad(c);return !!(p&&p.buttons[i]&&p.buttons[i].pressed);},edge=(c,i)=>{const n=btn(c,i),w=c.was[i];c.was[i]=n;return n&&!w;},stick=c=>{const p=pad(c),x=p&&p.axes?p.axes:[];return x.length>3?[x[2],x[3]]:[x[0]||0,x[1]||0];};
  function readPose(){const f=G.frame;let ok=false;if(f)try{const v=f.getViewerPose(renderer.xr.getReferenceSpace());if(v){head.p.copy(v.transform.position);head.q.copy(v.transform.orientation);ok=true;}}catch(e){}
    if(ok&&recal){recal=false;lift=EYE-head.p.y;head.last=null;for(const c of ctr)c.has=c.touch=false;}
    if(lastYaw!==null&&P.yaw!==lastYaw)rigYaw+=P.yaw-lastYaw;a.set(0,0,-1).applyQuaternion(head.q);if(hyp(a.x,a.z)>.15)G.hy=Math.atan2(a.x,a.z);P.yaw=lastYaw=rigYaw+(G.hy??PI);P.pitch=0;}
  function handPos(c,o){c.grip.getWorldPosition(b);c.grip.parent.worldToLocal(b);b.sub(head.p);b.y+=.2;b.multiplyScalar(REACH);b.y-=.2;b.add(head.p);return toWorld(b,o);}
  // Runs in place of WASD. Leaves P.x, P.y, P.z and the velocity updated; walls and gravity are dealt with by the caller.
  G.move=(dt,frozen)=>{const x0=P.x,z0=P.z,L=ctr.find(c=>c.side===0),R=ctr.find(c=>c.side===1);
    if(head.last){a.set(head.p.x-head.last.x,0,head.p.z-head.last.z);if(a.length()<.5){a.applyAxisAngle(Y,rigYaw);P.x+=a.x;P.z+=a.z;}}(head.last=head.last||V()).copy(head.p); // really stepping around the room
    const [rx]=R?stick(R):[0];if(Math.abs(rx)>.7){if(!snapped){snapped=true;rigYaw-=Math.sign(rx)*PI/6;P.yaw=lastYaw=lastYaw-Math.sign(rx)*PI/6;for(const c of ctr)c.has=false;}}else if(Math.abs(rx)<.4)snapped=false;
    const [lx,ly]=L?stick(L):[0,0],mag=Math.min(1,hyp(lx,ly)),walk=mag>.2&&!frozen,slow=[1,.86,.72,.5][Math.min(3,P.grabs)];
    let n=0;const sum=V();for(const c of ctr){if(!c.src||!c.grip.visible){c.has=c.touch=false;continue;}const cur=handPos(c,c.pos);if(isUp(cur.z)!==isUp(P.z))continue;
      if(!c.has||Math.abs(c.last.z-cur.z)>50){c.last.copy(cur);c.has=true;c.touch=false;continue;}
      const hit=c.touch?blocked(cur.x+c.n.x,cur.y+c.n.y,cur.z+c.n.z,!walk):blocked(cur.x,cur.y,cur.z,!walk);
      if(hit&&!frozen&&!blocked(c.last.x,c.last.y,c.last.z,!walk)&&cur.distanceTo(c.last)<1){if(!c.touch){c.touch=true;const low=cur.y-floorY(cur.x,cur.z)<0||blocked(c.last.x,cur.y,c.last.z,false);low?c.n.set(0,-.03,0):c.n.copy(cur).sub(c.last).setY(0).setLength(.03);const p=pad(c);try{p.hapticActuators[0].pulse(.35,18);}catch(e){}Snd.foot(false);}
        sum.add(a.copy(c.last).sub(cur));n++;}else{c.touch=false;c.last.copy(cur);}}
    const was=G.held;G.held=n>0;
    if(n){sum.multiplyScalar(slow/n);const m=MAXV*dt*1.6;if(sum.length()>m)sum.setLength(m);P.x+=sum.x;P.y+=sum.y;P.z+=sum.z;vel.push([sum.x/dt,sum.y/dt,sum.z/dt]);if(vel.length>6)vel.shift();P.vx=P.vz=0;}
    else{if(was&&vel.length){const v=[0,1,2].map(i=>vel.reduce((s,q)=>s+q[i],0)/vel.length*1.15);const h=hyp(v[0],v[2]),k=h>MAXV?MAXV/h:1;if(hyp(h,v[1])>.5){P.vx=v[0]*k;P.vz=v[2]*k;P.vy=clamp(v[1],-2,5.4);if(P.vy>.4)P.air=true;}}vel.length=0;
      if(walk){const y=P.yaw,s=Math.sin(y),c=Math.cos(y),v=WALK*slow;P.vx=(-ly*s-lx*c)*v;P.vz=(-ly*c+lx*s)*v;}else if(!P.air){const k=Math.exp(-dt*6);P.vx*=k;P.vz*=k;}
      if(frozen)P.vx=P.vz=0;P.x+=P.vx*dt;P.z+=P.vz*dt;}
    G.spd+=(hyp(P.x-x0,P.z-z0)/Math.max(dt,.004)-G.spd)*Math.min(1,dt*7);};
  // Called at the start of every update, seated or not.
  G.sense=dt=>{if(G.vr){readPose();buttons();if(P.seated||P.hidden||dialog){for(const c of ctr)c.has=c.touch=false;if(P.seated||P.hidden){G.held=false;head.last=null;P.ry=P.yaw;}const L=ctr.find(c=>c.side===0);if(P.seated&&L&&hyp(...stick(L))>.7&&!ev&&!dialog)standUp();}}else if(G.cam)readBody(dt);};
  function buttons(){const R=ctr.find(c=>c.side===1),L=ctr.find(c=>c.side===0);for(const c of ctr){if(!c.src)continue;const t=edge(c,0);if(t){if(dialog){if(c===R&&hover>=0)answer(hover);}else if(ev)classAct(ev.code);else if(!keys.KeyE){keys.KeyE=true;c.use=true;pressE();}}if(c.use&&!btn(c,0)){c.use=false;keys.KeyE=false;}}
    if(R){if(edge(R,4))P.jumpT=.16;if(edge(R,5))NET.ping();}if(L){if(edge(L,4))NET.nextTrack();if(edge(L,5))NET.toggleMic();if(edge(L,3))recal=true;}}
  G.placeRig=()=>{rig.rotation.set(0,rigYaw,0);a.set(head.p.x,0,head.p.z).applyAxisAngle(Y,rigYaw);const sit=P.seated||P.hidden?.12:0;rig.position.set(P.x-a.x,(P.y??0)+lift+sit,realZ(P.z)-a.z);};

  /* ---------- the panel floating in front of you, and the map on your wrist ---------- */
  const board=(w,h,pw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.minFilter=T.LinearFilter;t.generateMipmaps=false;const m=new T.Mesh(new T.PlaneGeometry(pw,pw*h/w),new T.MeshBasicMaterial({map:t,transparent:true,depthTest:false,depthWrite:false,fog:false,side:T.DoubleSide}));m.renderOrder=60;m.visible=false;scene.add(m);return{c,t,m,g:c.getContext('2d'),key:''};};
  const front=board(900,520,1.15),wrist=board(460,640,.2),ray=new T.Mesh(new T.CylinderGeometry(.003,.003,1,6).translate(0,-.5,0).rotateX(PI/2),new T.MeshBasicMaterial({color:C(0x2de2c6),depthTest:false,fog:false}));ray.renderOrder=61;ray.visible=false;scene.add(ray);let hover=-1;const caster=new T.Raycaster();
  function wrap(g,t,x,y,w,lh){let l='';for(const p of t.split(' ')){if(l&&g.measureText(l+p).width>w){g.fillText(l,x,y);y+=lh;l='';}l+=p+' ';}g.fillText(l,x,y);return y+lh;}
  function drawFront(){const g=front.g,U="'Chakra Petch',Bahnschrift,sans-serif",D='Anton,Impact,sans-serif',st=$('toast').style.opacity==='1'?$('toast').textContent:'',pr=ev?`Trigger: ${ev.label}!`:use?(use.go?(use.hold?'Hold trigger: ':'Trigger: '):'')+use.t:'',key=ended?ended.join('|'):dialog?dialog.who+dialog.q+hover+Math.ceil(dialog.t*2):st+'|'+pr+'|'+(P.busy?Math.round(P.busyT*8):0)+'|'+(offence&&spotted>0?offence.t+Math.round(alert*10):'');
    front.m.visible=!!(ended||dialog||st||pr||offence&&spotted>0);if(key===front.key)return;front.key=key;g.clearRect(0,0,900,520);g.textAlign='left';g.textBaseline='top';
    if(ended||dialog){g.fillStyle='#140c22f0';g.fillRect(0,0,900,520);g.fillStyle='#2de2c6';g.font=`600 28px ${U}`;g.fillText(ended?ended[0]:dialog.who,36,26);g.fillStyle='#fff7ee';g.font=`600 38px ${U}`;wrap(g,ended?ended[1]:dialog.q,36,66,830,46);if(dialog&&!ended){dialog.opts.forEach((o,i)=>{const y=220+i*88;g.fillStyle=hover===i?'#ffd166':'#fff7ee22';g.fillRect(36,y,828,76);g.fillStyle=hover===i?'#140c22':'#fff7ee';g.font=`600 34px ${U}`;g.fillText(o.t,60,y+20);});g.fillStyle='#ff7a59';g.fillRect(36,496,828*dialog.t/dialog.max,12);}}
    else{g.textAlign='center';g.lineJoin='round';const line=(t,y,f,c)=>{g.font=f;g.lineWidth=14;g.strokeStyle='#140c22';g.strokeText(t,450,y,880);g.fillStyle=c;g.fillText(t,450,y,880);};if(offence&&spotted>0){line(offence.t,20,`52px ${D}`,'#ff8d7a');g.fillStyle='#140c22';g.fillRect(250,92,400,16);g.fillStyle='#ff4d4d';g.fillRect(250,92,400*Math.min(1,alert),16);}if(st)line(st,160,`46px ${D}`,'#fff7ee');if(pr){line(pr,330,`600 42px ${U}`,'#2de2c6');if(P.busy&&use){g.fillStyle='#140c22';g.fillRect(250,396,400,16);g.fillStyle='#2de2c6';g.fillRect(250,396,400*P.busyT/use.hold,16);}}}
    front.t.needsUpdate=true;}
  function drawWrist(){const g=wrist.g;g.fillStyle='#140c22';g.fillRect(0,0,460,640);g.textAlign='left';g.textBaseline='top';g.fillStyle='#fff7ee';g.font='40px Anton,Impact,sans-serif';g.fillText($('objT').textContent,20,14,420);g.font="600 24px 'Chakra Petch',sans-serif";g.fillStyle='#ffd166';g.fillText($('objP').textContent,20,68,420);g.fillText('★'.repeat(stars())||'No stars',20,104);g.fillStyle='#2de2c6';g.textAlign='right';g.fillText($('clock').textContent,440,104);g.textAlign='left';g.fillText($('area').textContent+(NET.on?' · room '+NET.code:''),20,140,420);g.drawImage($('mini'),30,200,400,400);wrist.t.needsUpdate=true;}
  let boardT=0;const ahead=V(),euler=new T.Euler();
  function drawVR(dt){if(!playing&&!ended){hideArms();front.m.visible=wrist.m.visible=ray.visible=false;return;}
    a.set(0,0,-1).applyQuaternion(q.setFromAxisAngle(Y,P.yaw+PI));ahead.copy(eye).addScaledVector(a,1.35);ahead.y-=.22;const far=front.m.position.distanceTo(ahead)>2;front.m.position.lerp(ahead,far?1:Math.min(1,dt*5));front.m.quaternion.slerp(q,far?1:Math.min(1,dt*5));front.m.updateMatrixWorld();
    hover=-1;ray.visible=false;const R=ctr.find(c=>c.side===1&&c.src);if(dialog&&R){R.ray.getWorldPosition(a);R.ray.getWorldQuaternion(q);b.set(0,0,-1).applyQuaternion(q);caster.set(a,b);const h=caster.intersectObject(front.m)[0];ray.visible=true;ray.position.copy(a);ray.quaternion.copy(q);ray.scale.z=h?h.distance:2;if(h){const y=(1-h.uv.y)*520;for(let i=0;i<dialog.opts.length;i++)if(y>220+i*88&&y<296+i*88)hover=i;}}
    if((boardT-=dt)<0){boardT=.12;drawFront();drawWrist();}wrist.m.visible=false;
    for(const c of ctr){const r=arms[c.side];if(!c.src||!c.grip.visible){r.h.visible=r.s.visible=false;continue;}const w=c.touch&&G.held?b.copy(c.last):handPos(c,b);const p=V().set(w.x,w.y,realZ(w.z));c.grip.getWorldQuaternion(q);const s=V().set(eye.x,eye.y-.24,eye.z).addScaledVector(a.set(-Math.cos(P.yaw),0,Math.sin(P.yaw)),c.side?.19:-.19);q.multiply(new T.Quaternion().setFromEuler(euler.set(-.6,0,0)));showArm(c.side,s,p,q);
      if(c.side===0){wrist.m.visible=true;wrist.m.quaternion.copy(q).multiply(new T.Quaternion().setFromEuler(euler.set(-PI/2+.35,0,0)));wrist.m.position.copy(p).add(a.set(0,.14,.06).applyQuaternion(q));}}}
  G.ended=(won,why)=>{if(G.vr){ended=[won?'You got away with it':'Busted',(won?'You rode the bus home and nobody suspects a thing.':why)+' Take off the headset or leave VR to see your report card.'];front.key='';}};

  /* ---------- starting and leaving the headset ---------- */
  const msg=t=>{$('armMsg').textContent=t;};
  G.enter=async()=>{if(G.vr||playing)return;const no="This needs a VR headset: open the game in the headset's own browser, or connect the headset to this computer first.";
    if(!navigator.xr||!await navigator.xr.isSessionSupported('immersive-vr').catch(()=>false)){msg(no);return;}
    let s;try{s=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor','bounded-floor']});}catch(e){msg('The headset did not start. Check that it is on, then try again.');return;}
    if(G.cam)stopCam();const tierWas=tier;setTier(0);renderer.xr.enabled=true;renderer.xr.setReferenceSpaceType('local-floor');renderer.xr.setFramebufferScaleFactor(.9);G.vr=true;recal=true;rigYaw=0;lastYaw=null;head.last=null;
    s.addEventListener('end',()=>{G.vr=G.held=false;renderer.xr.enabled=false;hideArms();front.m.visible=wrist.m.visible=ray.visible=false;rig.position.set(0,0,0);rig.rotation.set(0,0,0);camera.scale.set(1,1,1);camera.fov=66;keys.KeyE=false;setTier(tierWas);P.vx=P.vz=0;if(playing)setPause(true);});
    try{await renderer.xr.setSession(s);}catch(e){s.end();msg('The headset did not start. Try again.');return;}
    begin();toast('Push off the floor with your hands to move',5);};
  for(const c of ctr){rig.add(c.grip,c.ray);c.ray.addEventListener('connected',e=>{c.src=e.data;c.side=e.data.handedness==='left'?0:e.data.handedness==='right'?1:c.i;c.has=c.touch=false;});c.ray.addEventListener('disconnected',()=>{c.src=null;c.has=c.touch=false;keys.KeyE=false;});}

  /* ---------- camera arms ---------- */
  const cam={lm:null,stream:null,busy:false,vt:-1,at:0,seen:0,dy:null,e:0,n0:null,cal:[],turn:0,up:[0,0],raise:0,kind:0,jumpCd:0,clap:false,w:[V().set(-.24,-.5,-.35),V().set(.24,-.5,-.35)],t:[V().set(-.24,-.5,-.35),V().set(.24,-.5,-.35)]};
  const SH=[new T.Vector3(-.2,-.26,-.02),new T.Vector3(.2,-.26,-.02)],cs=t=>{if($('camS').textContent!==t)$('camS').textContent=t;};
  G.toggleCam=async()=>{if(cam.busy)return;if(G.cam){stopCam();return;}if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){msg('This browser cannot use the camera.');return;}cam.busy=true;msg('Starting the camera...');
    try{cam.stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:640},height:{ideal:480},frameRate:{ideal:30}},audio:false});const v=$('camV');v.srcObject=cam.stream;await v.play();$('camBox').hidden=false;document.body.classList.add('arms');cs('Loading body tracking...');
      const B='https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@1.2.2',M=await import(B+'/vision_bundle.mjs'),fs=await M.FilesetResolver.forVisionTasks(B+'/wasm'),o=g=>({baseOptions:{modelAssetPath:'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',delegate:g},runningMode:'VIDEO',numPoses:1});
      try{cam.lm=await M.PoseLandmarker.createFromOptions(fs,o('GPU'));}catch(e){cam.lm=await M.PoseLandmarker.createFromOptions(fs,o('CPU'));}
      G.cam=true;cam.n0=null;cam.cal=[];msg('Camera arms are on. Pump your arms to walk, faster to run. Turn your shoulders to turn, throw both hands up to jump, press your hands together to use things. The picture never leaves your computer.');
    }catch(e){stopCam();msg(e&&e.name==='NotAllowedError'?'The camera is blocked. Allow it in the address bar, then try again.':'Camera arms could not start. Check the camera and the internet, then try again.');}cam.busy=false;label();};
  function stopCam(){G.cam=false;G.pump=0;if(cam.clap)keys.KeyE=false;cam.clap=false;try{cam.stream&&cam.stream.getTracks().forEach(t=>t.stop());cam.lm&&cam.lm.close();}catch(e){}cam.stream=cam.lm=null;$('camBox').hidden=true;document.body.classList.remove('arms');hideArms();msg('');label();camD=3;}
  const label=()=>{$('camGo').textContent=$('camGo2').textContent=G.cam?'Camera arms: on':'Camera arms';};
  // pose: MediaPipe world landmarks, metres, x to the picture's right, y down, z towards the back of the person
  G.pose=(L,dt)=>{const S=[L[11],L[12]],W=[L[15],L[16]],clear=p=>(p.visibility??1)>.4;if(!clear(S[0])||!clear(S[1])){cam.seen+=dt;return;}cam.seen=0;
    const up=[0,1].map(i=>-(W[i].y-S[i].y)),ok=[clear(W[0]),clear(W[1])];for(let i=0;i<2;i++)cam.t[i].set(clamp(-(W[i].x-S[i].x)*1.1,-.8,.8),clamp(up[i]*1.05,-.62,.8),clamp((W[i].z-S[i].z)*1.1,-.85,-.12)).add(SH[i]);
    // pumping: how fast one hand goes up while the other goes down
    const dy=up[0]-up[1];if(ok[0]&&ok[1]&&cam.dy!==null)cam.e+=(Math.min(6,Math.abs(dy-cam.dy)/dt)-cam.e)*Math.min(1,dt*5);else cam.e*=.8;cam.dy=ok[0]&&ok[1]?dy:null;
    const tw=Math.atan2(S[1].z-S[0].z,S[0].x-S[1].x);if(cam.n0===null){cam.cal.push(tw);if(cam.cal.length>14)cam.n0=cam.cal.reduce((s,v)=>s+v,0)/cam.cal.length;cs('Face the screen and hold still...');}
    else{let t=tw-cam.n0;cam.turn+=((Math.abs(t)<.2?0:(t-Math.sign(t)*.2)*3.4)-cam.turn)*.4;}
    const v=[0,1].map(i=>(up[i]-cam.up[i])/dt),both=up[0]>.12&&up[1]>.12;cam.up=up;cam.jumpCd-=dt;if(both&&v[0]+v[1]>3&&cam.jumpCd<0){cam.jumpCd=.9;P.jumpT=.2;}
    const k=both?2:up[0]>.3?1:up[1]>.3?3:0;if(k===cam.kind&&k)cam.raise+=dt;else{cam.kind=k;cam.raise=0;}
    const near=Math.hypot(W[0].x-W[1].x,W[0].y-W[1].y)<.16&&up[0]>-.45&&ok[0]&&ok[1];
    if(cam.n0!==null&&playing){if(dialog){cs('Answer: left hand up for 1, both up for 2, right hand up for 3');if(cam.raise>.6){cam.raise=-9;answer(k-1);}}else if(ev&&P.seated){cs('Copy them: one hand up to raise it, both up to laugh, hands together to write');const c=near?'KeyF':cam.raise>.25?(k===2?'KeyL':'KeyR'):null;if(c&&c===ev.code)classAct(c);}
      else{cs('Pump arms to go, turn shoulders to turn, hands together to use');if(near&&!cam.clap){keys.KeyE=true;pressE();}}if(!near&&cam.clap)keys.KeyE=false;cam.clap=near;}};
  function readBody(dt){const v=$('camV'),t=performance.now();if(cam.lm&&v.currentTime!==cam.vt&&t-cam.at>38){const gap=Math.min(.2,(t-cam.at)/1000);cam.vt=v.currentTime;cam.at=t;try{const r=cam.lm.detectForVideo(v,t);if(r.worldLandmarks&&r.worldLandmarks[0])G.pose(r.worldLandmarks[0],gap);else cam.seen+=gap;}catch(e){}}
    G.apply(dt);}
  G.apply=dt=>{if(cam.seen>.5){cam.e=cam.turn=0;cs('Step back so your shoulders and hands are in the picture');}const want=cam.e<.7||P.seated?0:clamp((cam.e-.3)*2.5,1.2,SPRINT);G.pump+=(want-G.pump)*Math.min(1,dt*6);if(G.pump<.5)G.pump=0;if(!dialog)P.yaw-=clamp(cam.turn,-2.4,2.4)*dt;for(let i=0;i<2;i++)cam.w[i].lerp(cam.t[i],Math.min(1,dt*16));};
  const handQ=new T.Quaternion();
  function drawCam(){if(!playing||P.hidden){hideArms();return;}camera.updateMatrixWorld();for(let i=0;i<2;i++){const s=camera.localToWorld(V().copy(SH[i])),w=camera.localToWorld(V().copy(cam.w[i]));d.copy(w).sub(s).normalize();handQ.setFromUnitVectors(a.set(0,0,-1),d);showArm(i,s,w,handQ);}}

  /* ---------- used by the drawing code and by friends' screens ---------- */
  G.first=()=>G.vr||G.cam;G.draw=dt=>{if(G.vr)drawVR(dt);else if(G.cam)drawCam();};
  G.eyePos=o=>{if(G.vr)o.set(P.x,(P.y??0)+lift+head.p.y,realZ(P.z));else camera.getWorldPosition(o);};
  const wide=new T.PerspectiveCamera(125,1.15,.05,420);G.frustum=m=>{if(!G.vr){camera.updateMatrixWorld();m.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);return;}wide.position.copy(eye);wide.quaternion.setFromAxisAngle(Y,rigYaw).multiply(head.q);wide.updateMatrixWorld();m.multiplyMatrices(wide.projectionMatrix,wide.matrixWorldInverse);};
  G.gloves=()=>{if(!playing||P.hidden||!G.first())return null;const o=[],s=Math.sin(P.ry),c=Math.cos(P.ry);for(let k=0;k<2;k++){if(!arms[k].h.visible)return null;const p=arms[k].h.position,x=p.x-P.x,z=p.z-realZ(P.z);o.push(+(-c*x+s*z).toFixed(2),+(p.y-(P.y??0)).toFixed(2),+(s*x+c*z).toFixed(2));}return o;};
  G.setup=()=>{label();const paint=()=>{skinM.color.copy(ID.look.skin);sleeveM.color.copy(ID.look.shirt);};setInterval(()=>ID.look&&paint(),1000);};
  return G;})();
