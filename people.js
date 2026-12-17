'use strict';
// Motion-captured people. Each model is one mesh whose skeleton poses were baked into a texture (tools/bake-people.html),
// so everybody sharing a model is drawn in a single instanced call, each with their own clothes, hair, skin and pose.
const CAP_PEOPLE=64,C=h=>new T.Color(h).convertSRGBToLinear(),pack24=c=>((clamp(c.r,0,1)*255+.5|0)<<16)+((clamp(c.g,0,1)*255+.5|0)<<8)+(clamp(c.b,0,1)*255+.5|0);
const bytes=b=>{const s=atob(b),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u.buffer;};
const MODEL={},CLIP={};
const SKIN_VERT=`
attribute vec4 aJ;attribute vec4 aW;attribute vec4 aA;attribute vec4 aB;attribute vec4 aC1;attribute vec4 aC2;
uniform highp sampler2D uBones;uniform vec3 uAvg[7];varying vec3 vTint;varying float vMode;
vec3 un24(float f){return vec3(floor(f/65536.),mod(floor(f/256.),256.),mod(f,256.))/255.;}
mat4 boneRow(float row,int j){int y=int(row);j*=3;vec4 a=texelFetch(uBones,ivec2(j,y),0),b=texelFetch(uBones,ivec2(j+1,y),0),c=texelFetch(uBones,ivec2(j+2,y),0);return mat4(a.x,b.x,c.x,0.,a.y,b.y,c.y,0.,a.z,b.z,c.z,0.,a.w,b.w,c.w,1.);}
mat4 skinRow(float row){mat4 m=boneRow(row,int(aJ.x))*aW.x;if(aW.y>0.)m+=boneRow(row,int(aJ.y))*aW.y;if(aW.z>0.)m+=boneRow(row,int(aJ.z))*aW.z;return m;}
mat4 gSkin;
void poseSkin(){mat4 m=skinRow(aA.x)*(1.-aA.z)+skinRow(aA.y)*aA.z;if(aA.w>.01)m=m*(1.-aA.w)+(skinRow(aB.x)*(1.-aB.z)+skinRow(aB.y)*aB.z)*aA.w;gSkin=m;
 float p=aJ.w;vec3 avg=uAvg[int(p+.5)];vMode=0.;vTint=vec3(1.);
 if(p<.5)vTint=clamp(un24(aC1.w)/avg,.35,1.75);else if(p<1.5){vTint=un24(aC1.x);vMode=1./dot(avg,vec3(.3,.59,.11));}else if(p<2.5){vTint=un24(aC1.y);vMode=1./dot(avg,vec3(.3,.59,.11));}
 else if(p<3.5){vTint=un24(aC2.y);vMode=1./dot(avg,vec3(.3,.59,.11));}else if(p<4.5){vTint=un24(aC1.z);vMode=1./dot(avg,vec3(.3,.59,.11));}else if(p<5.5){vTint=un24(aC2.x);vMode=-1.;if(aC2.z<.5)gSkin=mat4(0.);}}
`;
function loadPeople(){for(const n in window.PEOPLE){const d=PEOPLE[n],buf=bytes(d.bin),g=new T.BufferGeometry(),o=d.off,v=d.verts;
  g.setAttribute('position',new T.BufferAttribute(new Float32Array(buf,o[0],v*3),3));g.setAttribute('normal',new T.BufferAttribute(new Int8Array(buf,o[1],v*4),4,true));g.setAttribute('uv',new T.BufferAttribute(new Uint16Array(buf,o[2],v*2),2,true));
  g.setAttribute('aJ',new T.BufferAttribute(new Uint8Array(buf,o[3],v*4),4));g.setAttribute('aW',new T.BufferAttribute(new Uint8Array(buf,o[4],v*4),4,true));g.setIndex(new T.BufferAttribute(new Uint16Array(buf,o[5],d.idx),1));
  const bt=new T.DataTexture(new Uint16Array(buf,o[6],d.bones*3*d.rows*4),d.bones*3,d.rows,T.RGBAFormat,T.HalfFloatType);bt.minFilter=bt.magFilter=T.NearestFilter;bt.needsUpdate=true;
  const map=new T.Texture();map.flipY=false;map.encoding=T.sRGBEncoding;map.anisotropy=4;const im=new Image();im.onload=()=>{map.image=im;map.needsUpdate=true;};im.src=d.tex;map.image=im;
  const ia={};for(const k of ['aA','aB','aC1','aC2']){ia[k]=new T.InstancedBufferAttribute(new Float32Array(CAP_PEOPLE*4),4);ia[k].setUsage(T.DynamicDrawUsage);g.setAttribute(k,ia[k]);}
  const m=new T.MeshStandardMaterial({map,roughness:.78,metalness:0,side:T.DoubleSide});m.onBeforeCompile=s=>{s.uniforms.uBones={value:bt};s.uniforms.uAvg={value:d.avg.map(a=>new T.Vector3(...a))};
    s.vertexShader=SKIN_VERT+s.vertexShader.replace('#include <beginnormal_vertex>','poseSkin();vec3 objectNormal=normalize(mat3(gSkin)*normal.xyz+1e-6);').replace('#include <begin_vertex>','vec3 transformed=(gSkin*vec4(position,1.)).xyz;');
    s.fragmentShader='varying vec3 vTint;varying float vMode;\n'+s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\nif(vMode<0.)diffuseColor.rgb=vTint;else if(vMode>0.)diffuseColor.rgb=vTint*clamp(dot(diffuseColor.rgb,vec3(.3,.59,.11))*vMode,.3,1.6);else diffuseColor.rgb=min(diffuseColor.rgb*vTint,vec3(.95));');};
  m.customProgramCacheKey=()=>'crowd';const mesh=new T.InstancedMesh(g,m,CAP_PEOPLE);mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.n=0;mesh.ia=ia;mesh.receiveShadow=true;scene.add(mesh);MODEL[n]={mesh,d};d.clips.forEach(c=>CLIP[c.n]=c);d.bin=d.tex=null;}}
loadPeople();
const SKIN=[0xd9a98a,0xcf9c79,0xbd855f,0x9f6a47,0x7d4f33,0x5d3a26],HAIR=[0x1b1512,0x2d1f17,0x4a3020,0x6e4a2c,0xb08a52,0x7a3a1e,0x141318],
 SHIRT=[0xb23a34,0x3c6ea5,0x4f8a5b,0xd9a93a,0x6f5aa0,0xd0714a,0x2c7f83,0xc97a94,0x525a6b,0xdedbd2,0x22375c,0x8d9a4a,0x1f2126,0x9aa4b0],PANTS=[0x2a3a57,0x3d4c69,0x1e2027,0x75684f,0x50555f,0x232c3e],SHOE=[0xe9e9e6,0x1f2126,0x9b2f2a,0x35597f,0x6b6f76];
function makeLook(kind){const adult=kind!=='student'&&kind!=='player',l={model:pick(adult?['josh','leonard','kate','sophie']:['remy','kate','leonard','sophie','remy','kate','sophie']),shirt:C(pick(SHIRT)),pants:C(pick(PANTS)),hair:C(pick(HAIR)),skin:C(pick(SKIN)),shoes:C(pick(SHOE)),pack:C(pick(SHIRT)),hasPack:!adult&&Math.random()<.85,scale:adult?rnd(.96,1.03):rnd(.83,.94)};
  if(adult){l.shirt=C(pick([0x5b7590,0x7b6550,0x5f7352,0x7d4848,0x4c4a68,0xb5ab98,0x2f3a4a]));l.shoes=C(0x1d1815);}
  if(kind==='principal')Object.assign(l,{model:'josh',skin:C(0xcf9c79),hair:C(0x77736d),shirt:C(0x23262e),pants:C(0x23262e),shoes:C(0x0d0c0c),scale:1.07});
  if(kind==='monitor')Object.assign(l,{model:pick(['leonard','kate']),shirt:C(0xc9dc2e),pants:C(0x1e2027),scale:1.02});
  if(kind==='player')Object.assign(l,{hasPack:true,scale:.9});return l;}

let nChars=0;
function makePerson(kind,x,z,ry=0){return {id:nChars++,kind,x,z,ry,spd:0,ph:rnd(6),pose:'stand',act:null,actT:0,look:makeLook(kind),clip:null,ct:rnd(5),old:null,ot:0,fade:0,ts:1};}
const SITACT={write:'sitWrite',hand:'sitHand',laugh:'sitLaugh',talk:'sitTalk',reach:'sitWrite'},STANDACT={talk:'talk',reach:'reach',laugh:'laugh',write:'reach',hand:'talk',arms:'arms'};
function wantClip(c){if(c.pose==='sit')return SITACT[c.act]||'sit';const v=c.spd,k=c.look.scale;
  if(v>3.5*k){c.ts=clamp(v/(4.6*k),.75,1.5);return c.act==='grab'?'grab':'run';}if(v>.2){c.ts=clamp(v/(1.5*k),.6,1.95);return c.act==='tray'?'trayWalk':'walk';}
  c.ts=1;if(c.act==='tray')return'tray';return STANDACT[c.act]||(c.angry?'arms':c.rest||'idle');}
function animate(c,dt){const w=wantClip(c);if(c.pose==='sit')c.ts=1;if(w!==c.clip){if(c.clip){c.old=c.clip;c.ot=c.ct;c.fade=1;}const a=CLIP[c.clip],b=CLIP[w];c.ct=a&&/walk|run|grab/i.test(c.clip)&&/walk|run|grab/i.test(w)?(c.ct*a.fps/a.f%1)*b.f/b.fps:c.clip?0:rnd(5);c.clip=w;}
  c.ct+=dt*c.ts;c.ot+=dt;c.fade=Math.max(0,c.fade-dt*5);}
const rowOf=(a,i,clip,t)=>{const k=CLIP[clip],f=(t*k.fps)%k.f,f0=Math.floor(f);a[i]=k.row+f0+.1;a[i+1]=k.row+(f0+1)%k.f+.1;a[i+2]=f-f0;};
const _e=new T.Euler(),_m=new T.Matrix4(),_q=new T.Quaternion(),_p=new T.Vector3(),_s=new T.Vector3();
const blobTex=tex(64,64,g=>{const a=g.createRadialGradient(32,32,2,32,32,31);a.addColorStop(0,'rgba(0,0,0,.62)');a.addColorStop(.5,'rgba(0,0,0,.3)');a.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=a;g.fillRect(0,0,64,64);});
const blobs=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-PI/2),new T.MeshBasicMaterial({transparent:true,depthWrite:false,map:blobTex}),CAP_PEOPLE);blobs.frustumCulled=false;blobs.n=0;scene.add(blobs);
const trayMesh=new T.InstancedMesh(new T.BoxGeometry(.4,.025,.28),new T.MeshStandardMaterial({color:C(0x9b3a30),roughness:.5}),8);trayMesh.frustumCulled=false;scene.add(trayMesh);
function drawPerson(c,dt){animate(c,dt);const M=MODEL[c.look.model],m=M.mesh,l=c.look;if(m.n>=CAP_PEOPLE)return;const i=m.n++,S=l.scale,y=floorY(c.x,c.z)+(c.h||0),z=realZ(c.z);
  _e.set(0,c.ry,0);_q.setFromEuler(_e);_m.compose(_p.set(c.x,y,z),_q,_s.set(S,S,S));_m.toArray(m.instanceMatrix.array,i*16);
  const a=m.ia.aA.array,b=m.ia.aB.array,u=m.ia.aC1.array,w=m.ia.aC2.array,k=i*4;rowOf(a,k,c.clip,c.ct);a[k+3]=c.fade*c.fade*(3-2*c.fade);if(c.old)rowOf(b,k,c.old,c.ot);else b[k]=b[k+1]=.1;
  u[k]=pack24(l.shirt);u[k+1]=pack24(l.pants);u[k+2]=pack24(l.hair);u[k+3]=pack24(l.skin);w[k]=pack24(l.pack);w[k+1]=pack24(l.shoes);w[k+2]=l.hasPack&&c.pose!=='sit'?1:0;
  if(blobs.n<CAP_PEOPLE){_m.makeScale(.85*S,1,.85*S);_m.setPosition(c.x,y+.02,z);_m.toArray(blobs.instanceMatrix.array,blobs.n++*16);}
  if(c.act==='tray'&&c.pose!=='sit'&&trayMesh.n<8){_m.compose(_p.set(c.x+Math.sin(c.ry)*.4*S,y+1.08*S,z+Math.cos(c.ry)*.4*S),_q,_s.set(S,S,S));_m.toArray(trayMesh.instanceMatrix.array,trayMesh.n++*16);}}
function beginPeople(){for(const k in MODEL)MODEL[k].mesh.n=0;blobs.n=trayMesh.n=0;}
function endPeople(){for(const k in MODEL){const m=MODEL[k].mesh;m.count=m.n;m.visible=m.n>0;if(m.n){m.instanceMatrix.needsUpdate=true;for(const q in m.ia)m.ia[q].needsUpdate=true;}}for(const m of [blobs,trayMesh]){m.count=m.n;m.visible=m.n>0;m.instanceMatrix.needsUpdate=true;}}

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
