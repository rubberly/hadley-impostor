'use strict';
// Sunline City's look: cloudy sky, moving sun with real shadows, bloom and a filmic colour grade. Steps down by itself on slow laptops.
const renderer=new T.WebGLRenderer({canvas:document.getElementById('gl'),antialias:true,powerPreference:'high-performance'});
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
const camera=new T.PerspectiveCamera(66,1,.08,420),rig=new T.Group(),eye=new T.Vector3();rig.add(camera);scene.add(rig); // rig only moves in a headset; eye is where the view is in the world
const hemi=new T.HemisphereLight(0xffffff,0xc9bda8,1);scene.add(hemi);
const sun=new T.DirectionalLight(0xfff0d8,1.5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-46,right:46,top:46,bottom:-46,near:1,far:260});sun.shadow.bias=-.0006;sun.shadow.normalBias=.03;scene.add(sun,sun.target);
scene.fog=new T.Fog(0xcfd9e2,90,330);
const skyU={uZenith:{value:new T.Color()},uHorizon:{value:new T.Color()},uSunCol:{value:new T.Color()},uSunDir:{value:new T.Vector3(.5,.4,.3)},uTime:{value:0},uTex:{value:photo('clouds')}};
const skyDome=new T.Mesh(new T.SphereGeometry(400,32,16),new T.ShaderMaterial({uniforms:skyU,side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
 fragmentShader:`uniform vec3 uZenith,uHorizon,uSunCol,uSunDir;uniform float uTime;uniform sampler2D uTex;varying vec3 vDir;
 void main(){vec3 d=normalize(vDir);float h=max(d.y,0.);vec3 col=mix(uHorizon,uZenith,pow(h,.5));float sd=max(dot(d,normalize(uSunDir)),0.);col+=uSunCol*(pow(sd,700.)*3.+pow(sd,10.)*.2);
  vec2 cp=d.xz/(h+.14)*1.3+uTime*vec2(.004,.0015);vec4 a=texture2D(uTex,cp*.16),b=texture2D(uTex,cp*.055+.37);float c=clamp(a.r*.62+b.r*.7,0.,1.)+.1,lit=mix(b.g,a.g,.55),cov=smoothstep(.46,.98,c)*smoothstep(0.,.14,d.y);
  vec3 cc=mix(uHorizon,vec3(1.),.72)*(.74+.42*lit)+uSunCol*pow(sd,5.)*.3;gl_FragColor=vec4(mix(col,cc,cov*.88),1.);
  #include <tonemapping_fragment>
  #include <encodings_fragment>
 }`}));skyDome.frustumCulled=false;skyDome.renderOrder=-10;scene.add(skyDome);
// a small painted room for shiny floors and lockers to reflect: pale walls and rows of ceiling lights
{const env=new T.Scene(),c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d'),a=g.createLinearGradient(0,0,0,256);a.addColorStop(0,'#8d8c88');a.addColorStop(.4,'#b5b1a8');a.addColorStop(.5,'#9c988f');a.addColorStop(1,'#57534b');g.fillStyle=a;g.fillRect(0,0,512,256);g.fillStyle='#fff';for(let i=0;i<8;i++)for(const [y,w,h] of [[34,34,12],[66,22,8],[88,14,5]])g.fillRect(i*64+32-w/2,y,w,h);
 const t=new T.CanvasTexture(c);t.mapping=T.EquirectangularReflectionMapping;t.encoding=T.sRGBEncoding;const pm=new T.PMREMGenerator(renderer),rt=pm.fromEquirectangular(t);for(const k of ['vct','tile','wood','gloss','metal','locker','glass']){MAT[k].envMap=rt.texture;MAT[k].envMapIntensity={vct:.75,tile:.6,wood:.7,gloss:.4,metal:1,locker:.5,glass:.8}[k];}carMat.envMap=rt.texture;carMat.envMapIntensity=1;pm.dispose();}

// k = how far through the school day, 0 to 1
let sunK=-1,shadowAt=null,indoor=1;
const mixC=(o,list,k)=>{const i=Math.min(list.length-2,Math.floor(k*(list.length-1))),f=k*(list.length-1)-i;o.copy(lin(list[i])).lerp(lin(list[i+1]),f);};
function setSun(k){sunK=k;const az=-1.75+k*2.5,el=.24+Math.sin(k*2.2)*.72;const d=skyU.uSunDir.value.set(Math.cos(el)*-Math.sin(az),Math.sin(el),Math.cos(el)*Math.cos(az)*.55+.28).normalize();
  mixC(skyU.uZenith.value,[0x5f86bd,0x4f86c4,0x4a8ad0,0x4f8cd0],k);mixC(skyU.uHorizon.value,[0xe6dccb,0xd9dcd8,0xd3e4ee,0xd9e4e8],k);mixC(skyU.uSunCol.value,[0xffb072,0xffe2b4,0xfff2da,0xffedcc],k);sun.color.copy(skyU.uSunCol.value);sun.intensity=1.15+.55*Math.sin(Math.min(1,k*1.6)*1.57);scene.fog.color.copy(skyU.uHorizon.value);shadowAt=null;return d;}
function updateLight(px,pz,dt,outside){const z=realZ(pz),y=isUp(pz)?FH:0;if(!shadowAt||hyp(shadowAt.x-px,shadowAt.z-z)>9||shadowAt.y!==y){const f=px=>Math.round(px/3)*3;shadowAt={x:px,z,y};sun.target.position.set(f(px),0,f(z));sun.position.copy(sun.target.position).addScaledVector(skyU.uSunDir.value,130);sun.target.updateMatrixWorld();renderer.shadowMap.needsUpdate=true;}
  indoor+=((outside?0:1)-indoor)*Math.min(1,dt*2);skyU.uTime.value+=dt;skyDome.position.copy(eye);}

/* ---------- bloom and grade ---------- */
const VS='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fsq=new T.Mesh(new T.PlaneGeometry(2,2)),fsScene=new T.Scene(),fsCam=new T.Camera();fsq.frustumCulled=false;fsScene.add(fsq);
const pass=(u,f)=>new T.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:f,depthTest:false,depthWrite:false,toneMapped:false});
const brightM=pass({t:{value:null}},'uniform sampler2D t;varying vec2 vUv;void main(){vec3 c=min(texture2D(t,vUv).rgb,vec3(6.));float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.82,1.5,l),1.);}'),
 blurM=pass({t:{value:null},d:{value:new T.Vector2()}},'uniform sampler2D t;uniform vec2 d;varying vec2 vUv;void main(){vec3 c=texture2D(t,vUv).rgb*.2;for(int i=1;i<6;i++){float f=float(i);float w=exp(-f*f*.09)*.155;c+=(texture2D(t,vUv+d*f*1.6).rgb+texture2D(t,vUv-d*f*1.6).rgb)*w;}gl_FragColor=vec4(c,1.);}'),
 gradeM=pass({t:{value:null},b:{value:null},px:{value:new T.Vector2()},time:{value:0},ex:{value:1},hurt:{value:0},run:{value:0}},`uniform sampler2D t,b;uniform vec2 px;uniform float time,ex,hurt,run;varying vec2 vUv;
 vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}float rn(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
 void main(){vec2 dc=vUv-.5;float r=length(dc);vec3 c;if(run>.01){c=vec3(0.);for(int i=0;i<5;i++)c+=texture2D(t,vUv-dc*run*.03*float(i)*r).rgb;c/=5.;}else c=texture2D(t,vUv).rgb;
  vec3 n=(texture2D(t,vUv+vec2(px.x,0.)).rgb+texture2D(t,vUv-vec2(px.x,0.)).rgb+texture2D(t,vUv+vec2(0.,px.y)).rgb+texture2D(t,vUv-vec2(0.,px.y)).rgb)*.25;c=max(c+(c-n)*.3*(1.-run),0.);
  c+=texture2D(b,vUv).rgb*.55;c=aces(c*ex);c=pow(c,vec3(1./2.2));float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,1.14-hurt*.8);c*=mix(vec3(.97,.97,1.03),vec3(1.05,1.,.965),smoothstep(.1,.8,l));c=(c-.5)*1.07+.5;
  float v=smoothstep(.92,.28,r);c*=mix(.72,1.,v);c=mix(c,vec3(.5,.03,.03),hurt*(1.-v)*.75);c+=(rn(vUv*900.+fract(time*7.)*91.)-.5)*.02;gl_FragColor=vec4(clamp(c,0.,1.),1.);}`);
let rtMain=null,rtA=null,rtB=null,tier=2,post=true;
function setTier(t){tier=t;post=t>0;renderer.setPixelRatio([.72,.9,Math.min(devicePixelRatio,1.25)][t]);renderer.toneMapping=post?T.NoToneMapping:T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.5;renderer.outputEncoding=post?T.LinearEncoding:T.sRGBEncoding;scene.traverse(o=>{if(o.material)o.material.needsUpdate=true;});resize();}
function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();for(const r of [rtMain,rtA,rtB])if(r)r.dispose();rtMain=null;if(!post)return;const s=renderer.getDrawingBufferSize(new T.Vector2()),o={type:T.HalfFloatType,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter};
  rtMain=tier>1&&renderer.capabilities.isWebGL2?new T.WebGLMultisampleRenderTarget(s.x,s.y,o):new T.WebGLRenderTarget(s.x,s.y,o);const q=tier>1?4:6;rtA=new T.WebGLRenderTarget(s.x/q|0,s.y/q|0,o);rtB=rtA.clone();gradeM.uniforms.px.value.set(1/s.x,1/s.y);}
const blit=(m,to)=>{fsq.material=m;renderer.setRenderTarget(to);renderer.render(fsScene,fsCam);};
const fx={hurt:0,run:0};
function drawFrame(dt){if(!post){renderer.setRenderTarget(null);renderer.toneMappingExposure=1.1+indoor*.45;renderer.render(scene,camera);return;}
  renderer.setRenderTarget(rtMain);renderer.render(scene,camera);const d=blurM.uniforms.d.value;brightM.uniforms.t.value=rtMain.texture;blit(brightM,rtA);for(let i=0;i<2;i++){const k=1+i*1.6;blurM.uniforms.t.value=rtA.texture;d.set(k/rtA.width,0);blit(blurM,rtB);blurM.uniforms.t.value=rtB.texture;d.set(0,k/rtA.height);blit(blurM,rtA);}
  const u=gradeM.uniforms;u.t.value=rtMain.texture;u.b.value=rtA.texture;u.time.value=(u.time.value+dt)%60;u.ex.value=.72+indoor*.3;u.hurt.value+=(fx.hurt-u.hurt.value)*Math.min(1,dt*4);u.run.value+=(fx.run-u.run.value)*Math.min(1,dt*4);blit(gradeM,null);}
