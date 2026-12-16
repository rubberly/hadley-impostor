'use strict';
// The building: an invented floor plan, its collision, sight lines and walking grid.
const T=THREE, rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a), pick=a=>a[Math.random()*a.length|0],
  clamp=(v,a,b)=>v<a?a:v>b?b:v, hyp=Math.hypot, PI=Math.PI, WALL_H=3.4, DOOR_H=2.35;
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}return a;};

const ROOMS=[
 {id:'101',name:'Room 101',sub:'English',x0:-30,x1:-15,z0:-29,z1:-15,dir:'N',tint:0xf3e4c4,cls:1},
 {id:'102',name:'Room 102',sub:'Math',x0:-15,x1:0,z0:-29,z1:-15,dir:'N',tint:0xcfe0ee,cls:1},
 {id:'lab',name:'Science Lab',sub:'Science',x0:0,x1:15,z0:-29,z1:-15,dir:'N',tint:0xcfeadb,cls:1},
 {id:'104',name:'Room 104',sub:'Spanish',x0:15,x1:30,z0:-29,z1:-15,dir:'N',tint:0xf6d3b8,cls:1},
 {id:'105',name:'Room 105',sub:'History',x0:-25,x1:-10,z0:-10,z1:0,dir:'W',tint:0xe9dcc3,cls:1},
 {id:'106',name:'Room 106',sub:'Geography',x0:-25,x1:-10,z0:0,z1:10,dir:'W',tint:0xd8dff0,cls:1},
 {id:'107',name:'Room 107',sub:'Health',x0:-30,x1:-16,z0:15,z1:29,dir:'S',tint:0xe6efc9,cls:1},
 {id:'music',name:'Music Room',sub:'Music',x0:-50,x1:-30,z0:-3,z1:12,dir:'W',tint:0xe4d2ea,cls:1},
 {id:'art',name:'Art Room',sub:'Art',x0:-50,x1:-30,z0:12,z1:29,dir:'W',tint:0xfbe3a6,cls:1},
 {id:'lib',name:'Library',sub:'Study Hall',x0:30,x1:50,z0:-3,z1:12,dir:'E',tint:0xe2d4bb,cls:1},
 {id:'comp',name:'Computer Lab',sub:'Coding',x0:30,x1:50,z0:12,z1:29,dir:'E',tint:0xc8d8e6,cls:1},
 {id:'gym',name:'Gym',sub:'P.E.',x0:-50,x1:-30,z0:-29,z1:-3,tint:0xf1e6d2},
 {id:'cafe',name:'Cafeteria',sub:'Lunch',x0:30,x1:50,z0:-29,z1:-3,tint:0xf6dfc0},
 {id:'wc',name:'Restroom',x0:-10,x1:-2.5,z0:-10,z1:0,tint:0xc9e6e6},
 {id:'jan',name:'Janitor',x0:-10,x1:-2.5,z0:0,z1:10,tint:0xcfcabc,off:1},
 {id:'nurse',name:'Lost & Found',x0:-16,x1:-2.5,z0:15,z1:29,tint:0xdff0f2},
 {id:'office',name:'Main Office',x0:2.5,x1:15,z0:15,z1:29,tint:0xe8d7c3,off:1},
 {id:'lounge',name:"Teachers' Lounge",x0:15,x1:30,z0:15,z1:29,tint:0xe7cfc0,off:1},
 {id:'yard',name:'Courtyard',x0:2.5,x1:25,z0:-10,z1:10,open:1,tint:0xffffff},
 {id:'h1',name:'North Hall',x0:-30,x1:30,z0:-15,z1:-10,hall:1,tint:0xffffff},
 {id:'h2',name:'South Hall',x0:-30,x1:30,z0:10,z1:15,hall:1,tint:0xffffff},
 {id:'v1',name:'West Hall',x0:-30,x1:-25,z0:-10,z1:10,hall:1,tint:0xffffff},
 {id:'v2',name:'Main Hall',x0:-2.5,x1:2.5,z0:-10,z1:10,hall:1,tint:0xffffff},
 {id:'v3',name:'East Hall',x0:25,x1:30,z0:-10,z1:10,hall:1,tint:0xffffff},
 {id:'v4',name:'Front Entrance',x0:-2.5,x1:2.5,z0:15,z1:29,hall:1,tint:0xffffff}];
const ROOM={};ROOMS.forEach(r=>{ROOM[r.id]=r;r.seats=[];r.cx=(r.x0+r.x1)/2;r.cz=(r.z0+r.z1)/2;});
const roomAt=(x,z)=>{for(const r of ROOMS)if(x>=r.x0&&x<r.x1&&z>=r.z0&&z<r.z1)return r;return null;};

// axis, position, from, to, door centres, glass
const WALLS=[
 ['x',-29,-50,50,[]],['x',29,-50,-2.5,[]],['x',29,2.5,50,[]],['z',-50,-29,29,[]],['z',50,-29,29,[]],
 ['x',-15,-30,30,[-18,-3,3,18]],['x',-10,-25,-2.5,[-12,-6]],['x',-10,2.5,25,[13.75],1],
 ['x',0,-25,-2.5,[-12,-4]],['x',10,-25,-2.5,[-12,-6]],['x',10,2.5,25,[13.75],1],
 ['x',15,-30,-2.5,[-20,-9]],['x',15,2.5,30,[9,22]],
 ['x',-3,-50,-30,[-32.5]],['x',-3,30,50,[32.5]],['x',12,-50,-30,[-32.5]],['x',12,30,50,[32.5]],
 ['z',-30,-29,29,[-12.5,-6,4,13.5]],['z',30,-29,29,[-12.5,-6,4,13.5]],
 ['z',-25,-10,10,[]],['z',25,-10,10,[0],1],['z',-10,-10,10,[]],['z',-2.5,-10,10,[5]],['z',2.5,-10,10,[0],1],
 ['z',-15,-29,-15,[-17]],['z',0,-29,-15,[]],['z',15,-29,-15,[-17]],
 ['z',-16,15,29,[17]],['z',-2.5,15,29,[]],['z',2.5,15,29,[19]],['z',15,15,29,[26]]];

const solids=[],opaque=[],tall=[];   // collision, blocks sight, blocks the follow camera
const solid=(x0,z0,x1,z1,see)=>{const s={x0,z0,x1,z1};solids.push(s);if(see){opaque.push(s);tall.push(s);}return s;};

const scene=new T.Scene();scene.background=new T.Color(0xa9d4f0);
const tex=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;};
const speck=(g,w,h,n,cols,s=2)=>{for(let i=0;i<n;i++){g.fillStyle=pick(cols);g.fillRect(rnd(w),rnd(h),rnd(1,s),rnd(1,s));}};
const bricks=(g,w,h,line)=>{g.strokeStyle=line;g.lineWidth=2;for(let r=0;r<17;r++){const y=r*h/17;g.beginPath();g.moveTo(0,y);g.lineTo(w,y);
  for(let x=(r%2?w/16:0);x<=w;x+=w/8){g.moveTo(x,y);g.lineTo(x,y+h/17);}g.stroke();}};
const shade=(g,w,h)=>{const a=g.createLinearGradient(0,0,0,h);a.addColorStop(0,'rgba(20,25,50,.24)');a.addColorStop(.14,'rgba(20,25,50,0)');a.addColorStop(.8,'rgba(20,25,50,0)');a.addColorStop(1,'rgba(20,25,50,.42)');g.fillStyle=a;g.fillRect(0,0,w,h);};
const TX={
 hallWall:tex(512,512,(g,w,h)=>{g.fillStyle='#f4ecd9';g.fillRect(0,0,w,h);g.fillStyle='#2c4a7c';g.fillRect(0,h*.66,w,h);g.fillStyle='#f59331';g.fillRect(0,h*.63,w,h*.035);bricks(g,w,h,'rgba(30,30,60,.09)');shade(g,w,h);}),
 roomWall:tex(512,512,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);bricks(g,w,h,'rgba(30,30,60,.07)');g.fillStyle='#4a4f5e';g.fillRect(0,h*.965,w,h);shade(g,w,h);}),
 hallFloor:tex(512,512,(g,w,h)=>{g.fillStyle='#dcd6c8';g.fillRect(0,0,w,h);speck(g,w,h,5200,['#b9b09d','#f3efe5','#9a9184','#c98d54','#7f8796'],4);g.strokeStyle='#a89f8d';g.lineWidth=2;g.strokeRect(0,0,w,h);}),
 tile:tex(256,256,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#e6e6ea';g.fillRect(0,0,w/2,h/2);g.fillRect(w/2,h/2,w/2,h/2);speck(g,w,h,900,['#d8d8de','#f8f8fa'],3);}),
 wood:tex(512,512,(g,w,h)=>{g.fillStyle='#d9a566';g.fillRect(0,0,w,h);for(let i=0;i<16;i++)for(let j=0;j<4;j++){g.fillStyle=`rgba(${110+rnd(60)|0},${60+rnd(30)|0},20,${rnd(.05,.22)})`;g.fillRect(i*32,(j*128+(i%3)*43)%512,31,127);}}),
 carpet:tex(256,256,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);speck(g,w,h,9000,['#d2d2d8','#eee','#bfc0c8'],3);}),
 ceil:tex(256,256,(g,w,h)=>{g.fillStyle='#eeede8';g.fillRect(0,0,w,h);speck(g,w,h,900,['#d5d4ce','#fff'],2);g.strokeStyle='#bdbcb6';g.lineWidth=4;g.strokeRect(0,0,w,h);}),
 locker:tex(512,512,(g,w,h)=>{for(let i=0;i<4;i++){const x=i*128,a=g.createLinearGradient(x,0,x+128,0);a.addColorStop(0,'#fff');a.addColorStop(.85,'#dfe3ea');a.addColorStop(1,'#8f97a6');g.fillStyle=a;g.fillRect(x,0,128,h);
   g.strokeStyle='#3b4456';g.lineWidth=4;g.strokeRect(x+3,5,122,h-10);g.fillStyle='#3b4456';for(let k=0;k<5;k++){g.fillRect(x+32,44+k*13,64,5);g.fillRect(x+32,410+k*13,64,5);}
   g.fillStyle='#cfd5df';g.fillRect(x+98,235,12,48);g.fillStyle='#2b3344';g.beginPath();g.arc(x+104,296,8,0,7);g.fill();g.fillStyle='#f7f2e2';g.fillRect(x+44,124,40,20);}shade(g,w,h);}),
 grass:tex(256,256,(g,w,h)=>{g.fillStyle='#6fa64e';g.fillRect(0,0,w,h);speck(g,w,h,5000,['#5d9340','#86bb60','#7db257','#527f3b'],4);}),
 win:tex(256,256,(g,w,h)=>{const a=g.createLinearGradient(0,0,0,h);a.addColorStop(0,'#d7efff');a.addColorStop(.6,'#f3fbff');a.addColorStop(.62,'#9cc07b');a.addColorStop(1,'#7faa5e');g.fillStyle=a;g.fillRect(0,0,w,h);g.strokeStyle='#e9ecf1';g.lineWidth=12;g.strokeRect(0,0,w,h);g.fillStyle='#e9ecf1';g.fillRect(w/2-4,0,8,h);g.fillStyle='rgba(255,255,255,.75)';for(let y=8;y<90;y+=12)g.fillRect(8,y,w-16,8);}),
 books:tex(512,256,(g,w,h)=>{g.fillStyle='#4b3524';g.fillRect(0,0,w,h);for(let r=0;r<4;r++){let x=6;while(x<w-12){const bw=rnd(8,20),bh=rnd(38,54);g.fillStyle=pick(['#a13b32','#2f5d8c','#3f7d54','#d0a03c','#7a4d8c','#e7dfc8','#3a3f4d','#c96f36']);g.fillRect(x,r*64+60-bh,bw,bh);x+=bw+1;}g.fillStyle='#805b3b';g.fillRect(0,r*64+58,w,6);}})};
const lam=o=>new T.MeshLambertMaterial(Object.assign({vertexColors:true},o));
const MAT={plain:lam({}),hallWall:lam({map:TX.hallWall}),roomWall:lam({map:TX.roomWall}),hallFloor:lam({map:TX.hallFloor}),tile:lam({map:TX.tile}),wood:lam({map:TX.wood}),
 carpet:lam({map:TX.carpet}),ceil:lam({map:TX.ceil,emissive:0x55544e}),locker:lam({map:TX.locker}),grass:lam({map:TX.grass}),books:lam({map:TX.books}),
 win:new T.MeshBasicMaterial({map:TX.win,vertexColors:true}),lamp:new T.MeshBasicMaterial({vertexColors:true}),
 glass:new T.MeshBasicMaterial({color:0xcfe9f5,transparent:true,opacity:.17,depthWrite:false,vertexColors:true})};
const SCALE={hallWall:[3.4,3.4],roomWall:[3.4,3.4],hallFloor:[2.5,2.5],tile:[1.6,1.6],wood:[4,4],carpet:[2,2],ceil:[1.25,1.25],locker:[1.8,1.95],grass:[3,3],books:[2,2.1],win:[2.4,1.7]};
const buckets={},_c=new T.Color();
// Everything static is merged into one mesh per material, so the whole school is about a dozen draw calls.
function box(mat,x0,y0,z0,x1,y1,z1,col=0xffffff,only){
  const b=buckets[mat]||(buckets[mat]={p:[],n:[],u:[],c:[],i:[]}),[su,sv]=SCALE[mat]||[1,1];_c.set(col);
  const face=(k,v,n,uv)=>{if(only&&!only.includes(k))return;const o=b.p.length/3;v.forEach((p,j)=>{b.p.push(...p);b.n.push(...n);b.u.push(uv[j][0],uv[j][1]);b.c.push(_c.r,_c.g,_c.b);});b.i.push(o,o+1,o+2,o,o+2,o+3);};
  const w=(x1-x0)/su,d=(z1-z0)/su,h=(y1-y0)/sv,v0=mat.endsWith('Wall')?y0/sv:0,v1=v0+h,r=a=>[[0,v0],[a,v0],[a,v1],[0,v1]];
  const fu=[[x0/su,z1/su],[x1/su,z1/su],[x1/su,z0/su],[x0/su,z0/su]];
  face('S',[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],[0,0,1],r(w));
  face('N',[[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]],[0,0,-1],r(w));
  face('E',[[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]],[1,0,0],r(d));
  face('W',[[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]],[-1,0,0],r(d));
  face('U',[[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]],[0,1,0],fu);
  face('D',[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],[0,-1,0],[fu[3],fu[2],fu[1],fu[0]]);
}
const cbox=(mat,x,y,z,w,h,d,col,only)=>box(mat,x-w/2,y,z-d/2,x+w/2,y+h,z+d/2,col,only);
// Canvas sign standing on its own (faces direction ry)
function sign(x,y,z,w,h,ry,draw,px=128,both){const t=tex(Math.round(w*px),Math.round(h*px),draw),g=new T.PlaneGeometry(w,h),m=new T.MeshBasicMaterial({map:t});
  for(const k of both?[0,1]:[0]){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.rotation.y=ry+k*PI;o.translateZ(.02);o.matrixAutoUpdate=false;o.updateMatrix();scene.add(o);}}
const label=(txt,bg,fg,sz=.5)=>(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';
  const ls=txt.split('\n');let s=h*sz/ls.length*1.15;const f=()=>{g.font=`700 ${s}px "Bahnschrift","Arial Narrow",sans-serif`;};f();while(Math.max(...ls.map(l=>g.measureText(l).width))>w*.9){s*=.94;f();}
  ls.forEach((l,i)=>g.fillText(l,w/2,h/2+(i-(ls.length-1)/2)*s*1.12));};

/* ---------- shell ---------- */
const CUTX=[-30,-25,-16,-15,-10,-2.5,0,2.5,15,25,30],CUTZ=[-15,-10,-3,0,10,12,15],doors=[],TH=.15;
function wallPiece(ax,p,a,b,y0,y1,glass){
  if(b-a<.01)return;
  const cuts=[a,...(ax==='x'?CUTX:CUTZ).filter(c=>c>a+.01&&c<b-.01),b];
  for(let i=0;i<cuts.length-1;i++){const s=cuts[i],e=cuts[i+1],m=(s+e)/2;
    for(const sd of [-1,1]){const r=ax==='x'?roomAt(m,p+sd*.5):roomAt(p+sd*.5,m);
      const mat=!r||r.hall||r.open?'hallWall':'roomWall',col=r?r.tint:0xc98d6c,f=ax==='x'?(sd>0?'S':'N'):(sd>0?'E':'W');
      if(glass){if(y0===0){ax==='x'?box('plain',s,0,p-TH,e,.8,p+TH,0x2c4a7c,f+'U'):box('plain',p-TH,0,s,p+TH,.8,e,0x2c4a7c,f+'U');}}
      else ax==='x'?box(mat,s,y0,p-TH,e,y1,p+TH,col,f):box(mat,p-TH,y0,s,p+TH,y1,e,col,f);}}
  if(glass){const t=y0===0?.8:y0;ax==='x'?box('glass',a,t,p-.02,b,y1,p+.02,0xffffff,'SN'):box('glass',p-.02,t,a,p+.02,y1,b,0xffffff,'EW');
    const n=Math.max(1,Math.round((b-a)/2.5));for(let k=0;k<=n;k++){const q=a+(b-a)*k/n;ax==='x'?cbox('plain',q,t,p,.1,y1-t,.14,0xe9ecf1):cbox('plain',p,t,q,.14,y1-t,.1,0xe9ecf1);}
    ax==='x'?box('plain',a,y1-.12,p-.08,b,y1,p+.08,0xe9ecf1):box('plain',p-.08,y1-.12,a,p+.08,y1,b,0xe9ecf1);}
  if(y0===0){const s=ax==='x'?solid(a,p-TH,b,p+TH,!glass):solid(p-TH,a,p+TH,b,!glass);if(glass)tall.push(s);}
}
for(const [ax,p,a,b,ds,glass] of WALLS){let c=a;
  for(const d of ds){wallPiece(ax,p,c,d-1,0,WALL_H,glass);wallPiece(ax,p,d-1,d+1,DOOR_H,WALL_H,glass);
    doors.push({x:ax==='x'?d:p,z:ax==='x'?p:d,ax});
    for(const q of [d-1,d+1])ax==='x'?cbox('plain',q,0,p,.14,DOOR_H+.07,.4,0x33415c):cbox('plain',p,0,q,.4,DOOR_H+.07,.14,0x33415c);
    ax==='x'?cbox('plain',d,DOOR_H,p,2.1,.1,.4,0x33415c):cbox('plain',p,DOOR_H,d,.4,.1,2.1,0x33415c);
    const A=ax==='x'?roomAt(d,p-.6):roomAt(p-.6,d),B=ax==='x'?roomAt(d,p+.6):roomAt(p+.6,d),inA=A&&!A.hall,r=inA?A:B,s=inA?-1:1;
    if(!glass&&(A.hall||B.hall)){const q0=p+(s>0?.2:-.27),q1=p+(s>0?.27:-.2); // door leaf, folded back flat against the wall
      ax==='x'?box('plain',d+1.02,0,q0,d+1.95,DOOR_H-.05,q1,0xb5763c):box('plain',q0,0,d+1.02,q1,DOOR_H-.05,d+1.95,0xb5763c);
      const hs=-s,dr=label(r.name.toUpperCase()+(r.cls?'\n'+r.sub:''),r.off?'#b3261e':'#14233f','#fff',.72);
      ax==='x'?sign(d,2.86,p+hs*.17,1.7,.5,hs>0?0:PI,dr):sign(p+hs*.17,2.86,d,1.7,.5,hs>0?PI/2:-PI/2,dr);
      ax==='x'?sign(d-1.25,2.75,p+hs*.55,.72,.4,PI/2,dr,128,1):sign(p+hs*.55,2.75,d-1.25,.72,.4,0,dr,128,1);}
    c=d+1;}
  wallPiece(ax,p,c,b,0,WALL_H,glass);}
// front doors
const frontDoor=solid(-2.5,28.85,2.5,29.15);tall.push(frontDoor);
box('glass',-2.5,0,28.98,2.5,WALL_H,29.02,0xffffff,'SN');for(const x of [-2.45,-1.2,0,1.2,2.45])cbox('plain',x,0,29,.1,WALL_H,.14,0x33415c);cbox('plain',0,DOOR_H,29,5,.14,.14,0x33415c);
sign(0,2.9,28.9,3.6,.6,PI,label('HADLEY JR HIGH','#14233f','#f59331',.75));
// floors, ceilings, lamps
const FLOOR={gym:['wood',0xffffff],lib:['carpet',0x8497b5],music:['carpet',0xa58cb0],office:['carpet',0x9a8a78],lounge:['carpet',0x9c7f6e],yard:['grass',0xffffff],cafe:['tile',0xf2d9b8],wc:['tile',0xb9dede],jan:['tile',0xb5b0a4]};
const pools=[];
for(const r of ROOMS){const [m,c]=r.hall?['hallFloor',0xffffff]:FLOOR[r.id]||['tile',0xe6dfd0];
  box(m,r.x0,-.1,r.z0,r.x1,0,r.z1,c,'U');
  if(r.open)continue;box('ceil',r.x0,WALL_H,r.z0,r.x1,WALL_H+.1,r.z1,0xffffff,'D');
  const st=r.hall?5:4.8,nx=Math.max(1,Math.round((r.x1-r.x0)/st)),nz=Math.max(1,Math.round((r.z1-r.z0)/st));
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const x=r.x0+(i+.5)*(r.x1-r.x0)/nx,z=r.z0+(j+.5)*(r.z1-r.z0)/nz,lx=(r.x1-r.x0)>=(r.z1-r.z0);
    cbox('lamp',x,WALL_H-.04,z,lx?2.2:.6,.05,lx?.6:2.2,0xfffbe9);if(r.hall)pools.push([x,z,lx]);}}
{const g=new T.PlaneGeometry(1,1),t=tex(64,64,(c,w,h)=>{const a=c.createRadialGradient(32,32,2,32,32,32);a.addColorStop(0,'rgba(255,250,225,.5)');a.addColorStop(1,'rgba(255,250,225,0)');c.fillStyle=a;c.fillRect(0,0,w,h);});
 const im=new T.InstancedMesh(g,new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,blending:T.AdditiveBlending}),pools.length),o=new T.Object3D();
 pools.forEach(([x,z,lx],i)=>{o.position.set(x,.012,z);o.rotation.set(-PI/2,0,0);o.scale.set(lx?4.2:2.4,lx?2.4:4.2,1);o.updateMatrix();im.setMatrixAt(i,o.matrix);});im.frustumCulled=false;scene.add(im);}
// outside world
function tree(x,z,s=1){cbox('plain',x,0,z,.35*s,2*s,.35*s,0x7a5638);for(const [a,b,c,q,k] of [[0,1.7,0,2.6,0x4f8f43],[.3,2.6,.2,2,0x5fa34e],[-.2,3.4,-.1,1.2,0x74b95d]])cbox('plain',x+a*s,b*s,z+c*s,q*s,1*s,q*s,k);}
cbox('grass',0,-.35,0,260,.2,260,0xffffff,'U');box('tile',-3.5,-.15,29.15,3.5,-.02,60,0xd9d4c8,'U');
for(let i=0;i<26;i++){const a=i/26*6.28,x=Math.sin(a)*rnd(75,95),z=Math.cos(a)*rnd(58,90);if(Math.abs(x)>6)tree(x,z,rnd(1.2,1.9));}
// windows on outside walls
const pane=(x,z,f)=>{f==='N'?box('win',x-1.2,1.1,z,x+1.2,2.8,z+.02,0xffffff,'S'):f==='S'?box('win',x-1.2,1.1,z-.02,x+1.2,2.8,z,0xffffff,'N'):f==='W'?box('win',x,1.1,z-1.2,x+.02,2.8,z+1.2,0xffffff,'E'):box('win',x-.02,1.1,z-1.2,x,2.8,z+1.2,0xffffff,'W');};

/* ---------- lockers ---------- */
const hideSpots=[],lockerSpots=[];
function lockers(ax,p,sd,a,b,col){ // runs along ax at p; sd = which side of the wall the hall is on
  const gaps=doors.filter(d=>d.ax===ax&&Math.abs((ax==='x'?d.z:d.x)-p)<.1).map(d=>ax==='x'?d.x:d.z).filter(q=>q>a-1&&q<b+1).sort((m,n)=>m-n);
  let c=a;for(const g of [...gaps,b+1.75]){const len=Math.floor((g-1.75-c)/.45)*.45;if(len>=.9){
    const q0=p+(sd>0?TH:-TH-.42),q1=q0+.42,f=ax==='x'?(sd>0?'S':'N'):(sd>0?'E':'W');
    const put=(s,e,k)=>{ax==='x'?box('locker',s,0,q0,e,1.95,q1,k,f+'EWU'):box('locker',q0,0,s,q1,1.95,e,k,f+'NSU');};
    const face=p+sd*(TH+.42+.45),ry=ax==='x'?(sd>0?0:PI):(sd>0?PI/2:-PI/2);
    if(len>4){const h=c+Math.floor(len/.9)*.45;put(c,h,col);put(h,h+.45,0xf59331);put(h+.45,c+len,col);
      hideSpots.push(ax==='x'?{x:h+.22,z:face,ry,kind:'locker',ix:h+.22,iz:p+sd*.4}:{x:face,z:h+.22,ry,kind:'locker',ix:p+sd*.4,iz:h+.22});}
    else put(c,c+len,col);
    for(let s=c+.5;s<c+len;s+=1.35)lockerSpots.push(ax==='x'?{x:s,z:face,ry:ry+PI}:{x:face,z:s,ry:ry+PI});
    ax==='x'?solid(c,q0,c+len,q1):solid(q0,c,q1,c+len);}
    c=g+1.75;}}
lockers('x',-15,1,-29.4,29.4,0x4f9aa8);lockers('x',-10,-1,-24.5,-3.2,0x4f9aa8);lockers('x',10,1,-24.5,-3.2,0x5f86c4);
lockers('x',15,-1,-29.4,-3.2,0x5f86c4);lockers('x',15,-1,3.2,29.4,0x5f86c4);lockers('z',-30,1,-9.4,9.4,0x4f9aa8);lockers('z',30,-1,-9.4,9.4,0x5f86c4);lockers('z',-2.5,1,15.6,24,0x5f86c4);

/* ---------- rooms ---------- */
const BOARD={101:'Essay due Friday\n"show, don\'t tell"',102:'3x + 7 = 22\nx = ?',lab:'H₂O  CO₂  NaCl\nGoggles ON',104:'¡Hola, clase!\nyo soy · tú eres',105:'1776 · 1787 · 1861\nCh. 9 quiz soon',106:'7 continents\n5 oceans',107:'Sleep 9 hours\nDrink water',music:'Every Good Boy\nDoes Fine',art:'Draw a hand\n(yes, all 5 fingers)',lib:'QUIET PLEASE\nthank you',comp:'while (awake) {\n  code(); }'};
const DIRV={N:[0,-1],S:[0,1],W:[-1,0],E:[1,0]};
const teacherSpots=[];
for(const r of ROOMS)if(r.cls){
  const [fx,fz]=DIRV[r.dir],ns=fz!==0,W=ns?r.x1-r.x0:r.z1-r.z0,D=ns?r.z1-r.z0:r.x1-r.x0,bx=fx>0?r.x1:fx<0?r.x0:r.cx,bz=fz>0?r.z1:fz<0?r.z0:r.cz,ry=Math.atan2(fx,fz),white=r.id==='lib'||r.id==='comp';
  const at=(u,v)=>[bx-fx*v-fz*u,bz-fz*v+fx*u];
  const ob=(m,u,v,y,w,h,d,c,only)=>{const [x,z]=at(u,v);cbox(m,x,y,z,ns?w:d,h,ns?d:w,c,only);};
  const os=(u,v,w,d)=>{const [x,z]=at(u,v),a=ns?w:d,b=ns?d:w;solid(x-a/2,z-b/2,x+a/2,z+b/2);};
  {const [x,z]=at(0,.2);sign(x,1.75,z,5,1.5,ry+PI,(g,w,h)=>{g.fillStyle=white?'#f4f6f8':'#2f5546';g.fillRect(0,0,w,h);g.strokeStyle='#b98a52';g.lineWidth=14;g.strokeRect(0,0,w,h);g.fillStyle=white?'#1d3766':'#eef4ea';g.font='600 50px "Segoe Print","Comic Sans MS",cursive';g.textAlign='center';BOARD[r.id].split('\n').forEach((l,i)=>g.fillText(l,w/2,h*.44+i*68));});}
  const tu=W*.28;ob('plain',tu,2.3,0,1.7,.76,.75,0x9b6a3f);os(tu,2.3,1.7,.75);ob('plain',tu+.5,2.3,.76,.3,.05,.22,0xd8412f);ob('plain',tu-.4,2.3,.76,.5,.34,.05,0x2b3344);
  {const [x,z]=at(-.6,1.5);teacherSpots.push({room:r,x,z,ry:ry+PI});}
  const cols=Math.min(5,Math.floor((W-2.2)/2.4)),rows=Math.min(5,Math.floor((D-6.2)/2)+1);
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const u=(i-(cols-1)/2)*2.5,v=4.3+j*2,[sx,sz]=at(u,v+.72);
    if(r.id==='music'){ob('plain',u,v+.05,0,.06,1.05,.06,0x2b3344);ob('plain',u,v+.05,1,.5,.36,.05,0x2b3344);}
    else{const wide=r.id==='lab'||r.id==='comp'||r.id==='art',c=r.id==='lab'?0x3d4350:r.id==='art'?0xe9c27a:0xd7a56b,w=wide?1.5:1;ob('plain',u,v,.68,w,.05,.6,c);for(const q of [-1,1])ob('plain',u+q*(w/2-.06),v,0,.05,.68,.5,0x6b7486);os(u,v,w,.6);
      if(r.id==='comp'){ob('plain',u,v-.1,.8,.62,.4,.05,0x222936);ob('lamp',u,v-.07,.84,.54,.32,.02,0x78b9ee);ob('plain',u,v-.1,.73,.2,.1,.15,0x222936);}
      else if(r.id==='lab'){ob('plain',u+.45,v,.73,.12,.24,.12,[0x58c4b4,0xe07a5f,0x9b7fd4][(i+j)%3]);ob('plain',u-.5,v-.1,.73,.14,.34,.2,0xe9ecf1);}
      else if(r.id==='art'){ob('plain',u,v,.73,.6,.02,.42,0xffffff);ob('plain',u+.55,v,.73,.14,.14,.14,[0xd8412f,0x3f7fc4,0x63c174][(i+j)%3]);}
      else if((i*3+j)%4)ob('plain',u-.18,v,.73,.3,.03,.22,[0xd8412f,0x3f7fc4,0x63c174,0xf2c14e][(i+j)%4]);}
    ob('plain',u,v+.8,.43,.44,.05,.42,0x3c6ab0);ob('plain',u,v+1,.5,.44,.42,.05,0x3c6ab0);for(const a of [-.18,.18])for(const b of [.62,.98])ob('plain',u+a,v+b,0,.04,.43,.04,0x8d96a6,'NSEW');
    r.seats.push({x:sx,z:sz,ry,room:r});}
  for(const q of [-1,1])for(let k=0;k<(r.id==='lib'?3:1);k++){const lib=r.id==='lib',v=lib?5+k*4:D*.62;ob('books',q*(W/2-.36),v,0,.42,lib?2.1:1.1,lib?3.2:2,0xffffff);os(q*(W/2-.36),v,.42,lib?3.2:2);}
  if(ns)for(const q of [-5.2,5.2])pane(r.cx+q,r.dir==='N'?-28.84:28.84,r.dir);
  else if(Math.abs(bx)===50)for(const q of [-5,5])pane(r.dir==='W'?-49.84:49.84,r.cz+q,r.dir);
}
for(const z of [-25,-20,-15,-10])pane(49.84,z,'E');
// gym
{const t=tex(640,832,(g,w,h)=>{g.strokeStyle='#fff';g.lineWidth=5;g.strokeRect(60,40,w-120,h-80);g.beginPath();g.moveTo(60,h/2);g.lineTo(w-60,h/2);g.stroke();g.beginPath();g.arc(w/2,h/2,64,0,7);g.fillStyle='#f59331';g.fill();g.stroke();
   for(const s of [0,1]){const y=s?h-40:40,d=s?-1:1;g.fillStyle='#2c4a7ccc';g.fillRect(w/2-70,s?h-200:40,140,160);g.strokeRect(w/2-70,s?h-200:40,140,160);g.beginPath();g.arc(w/2,y+d*35,215,s?PI:0,s?0:PI);g.stroke();}
   g.fillStyle='#14233f';g.font='700 74px "Bahnschrift",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('H',w/2,h/2+4);});
 const m=new T.Mesh(new T.PlaneGeometry(17,24),new T.MeshLambertMaterial({map:t,transparent:true,depthWrite:false}));m.rotation.x=-PI/2;m.position.set(-39.2,.015,-16);scene.add(m);
 for(const s of [-1,1]){const z=-16+s*12.6;cbox('plain',-39.2,2.1,z,1.8,1.1,.08,0xffffff);cbox('plain',-39.2,2.35,z-s*.05,.6,.4,.06,0xd8412f);cbox('plain',-39.2,2.35,z-s*.35,.5,.04,.5,0xf5732f);}
 for(let i=0;i<3;i++)box('plain',-49.85,0,-25,-49.85+.8*(3-i),.42*(i+1),-7,[0xc98d4f,0xd9a163,0xe6b377][i]);solid(-50,-25,-47.4,-7);
 for(const z of [-24,-19,-9.2])sign(-30.2,2.7,z,1.1,.7,-PI/2,label('GO\nHADLEY','#f59331','#14233f',.75));}
const CONES=[[-45.5,-26],[-32.5,-26],[-32.5,-5.5],[-45.5,-5.5]];
for(const [x,z] of CONES){cbox('plain',x,0,z,.4,.04,.4,0xf5732f);cbox('plain',x,.04,z,.24,.3,.24,0xf5732f);cbox('plain',x,.34,z,.14,.22,.14,0xffffff);}
// cafeteria
{const r=ROOM.cafe;for(const x of [36.8,44.4])for(const z of [-21.5,-17.4,-13.3,-9.2]){cbox('plain',x,.7,z,5,.07,.95,0xf4f1e8);for(const q of [-1.7,1.7])cbox('plain',x+q,0,z,.12,.7,.7,0x6b7486);solid(x-2.5,z-.48,x+2.5,z+.48);
   for(const s of [-1,1]){cbox('plain',x,.42,z+s*.85,5,.05,.34,0x2c4a7c);for(const q of [-1.7,0,1.7])r.seats.push({x:x+q,z:z+s*.85,ry:s>0?PI:0,room:r});}
   for(const q of [-1.7,0,1.7])if(Math.random()<.5)cbox('plain',x+q,.77,z+.22,.4,.03,.28,pick([0xd8412f,0x63c174,0xf2c14e]));}
 cbox('plain',40.5,0,-26.2,13,.95,.9,0xb9c2cf);cbox('plain',40.5,.95,-26.2,13.1,.05,1,0xe9ecf1);solid(34,-26.65,47,-25.75);
 for(let i=0;i<6;i++)cbox('plain',35.4+i*2,1,-26.2,1.2,.1,.6,[0xe8b04a,0xb4532a,0x63a852,0xf0e2c0,0xd8412f,0x8a5a34][i]);
 sign(40.5,2.5,-28.8,6,.9,0,label('TODAY: MYSTERY NUGGETS','#2f5546','#fff',.6));teacherSpots.push({room:r,x:40.5,z:-27.6,ry:0,staff:'lunch'});}
teacherSpots.push({room:ROOM.gym,x:-39.2,z:-16,ry:0,staff:'coach',turn:1});
// courtyard
for(const [x,z] of [[7,-6],[20.5,-6],[7,6],[20.5,6]]){tree(x,z,1.15);solid(x-.3,z-.3,x+.3,z+.3);}
box('hallFloor',12.75,-.05,-10,14.75,.01,10,0xffffff,'U');box('hallFloor',2.5,-.05,-1,25,.011,1,0xffffff,'U');cbox('plain',13.75,0,0,2,.5,2,0xb9b09d);cbox('plain',13.75,.5,0,.9,.6,.9,0xb9b09d);cbox('plain',13.75,1.1,0,.5,.6,.35,0xf2c14e);cbox('plain',13.75,1.6,.1,.36,.34,.36,0xf2c14e);cbox('plain',13.75,1.68,.34,.2,.08,.2,0xf5732f);solid(12.75,-1,14.75,1);
for(const [x,z] of [[10,-3.2],[17.5,-3.2],[10,3.2],[17.5,3.2]]){cbox('plain',x,.42,z,1.9,.08,.5,0xa9713f);for(const q of [-.8,.8])cbox('plain',x+q,0,z,.1,.42,.4,0x4a4f5e);solid(x-.95,z-.25,x+.95,z+.25);}
// restroom stalls
for(let i=0;i<3;i++){const z=-8.2+i*1.5;box('plain',-9.85,.2,z-.75,-8.1,2,z-.69,0x5f9aa0);cbox('plain',-9.3,0,z,.55,.42,.42,0xffffff);solid(-9.85,z-.78,-8.1,z-.68);hideSpots.push({x:-7.7,z,ry:PI/2,kind:'stall',ix:-8.5,iz:z});}
box('plain',-9.85,.2,-4.45,-8.1,2,-4.39,0x5f9aa0);solid(-9.85,-4.48,-8.1,-4.38);for(const z of [-7.5,-5.6]){cbox('plain',-2.95,.75,z,.5,.12,.7,0xffffff);box('lamp',-2.68,1.2,z-.4,-2.65,2,z+.4,0xbfdcea,'W');}
// janitor
for(const z of [2.2,8]){cbox('plain',-9.5,0,z,.6,2,1.8,0x7d8797);solid(-9.85,z-.9,-9.2,z+.9,1);}cbox('plain',-7,0,1.2,.5,.5,.5,0xf2c14e);cbox('plain',-7,.5,1.2,.06,1.1,.06,0xa9713f);
// lost & found
cbox('plain',-9.2,0,27.6,2.6,.85,1.2,0xa9713f);solid(-10.5,27,-7.9,28.2);for(let i=0;i<9;i++)cbox('plain',-10.1+i*.23,.8,27.3+(i%3)*.3,.4,.18,.35,[0xd8412f,0x3f7fc4,0x63c174,0xf2c14e,0x9b7fd4][i%5]);
sign(-9.2,2.2,28.8,3,.7,PI,label('LOST & FOUND','#f59331','#14233f',.7));
for(const x of [-14.8,-12]){cbox('plain',x,0,21,1,.5,2,0xe9ecf1);cbox('plain',x,.5,21,1,.12,2,0x9fd0d8);solid(x-.5,20,x+.5,22);}
// main office: front counter, then the principal's corner behind a partition
cbox('plain',6,0,21,4,1,.6,0x9b6a3f);solid(4,20.7,8,21.3);box('roomWall',9.4,0,21.9,9.6,WALL_H,26.2,0xe8d7c3);solid(9.4,21.9,9.6,26.2,1);
box('roomWall',9.4,0,21.8,12.6,WALL_H,22,0xe8d7c3);solid(9.4,21.8,12.6,22,1);
cbox('plain',12.3,0,25.4,2,.78,1,0x6d4327);solid(11.3,24.9,13.3,25.9);cbox('plain',11.8,.78,25.4,.14,.16,.14,0xd8412f);sign(12.3,2.6,28.8,2.4,.5,PI,label('PRINCIPAL','#14233f','#fff',.7));
teacherSpots.push({room:ROOM.office,x:6,z:22.1,ry:PI,staff:'secretary',turn:1});
// lounge
cbox('plain',18,0,28.2,3,.45,.9,0x8a4b3a);cbox('plain',18,.45,28.55,3,.5,.25,0x8a4b3a);solid(16.5,27.7,19.5,28.7);cbox('plain',22.5,0,22,1.6,.72,1.6,0xd7a56b);solid(21.7,21.2,23.3,22.8);
cbox('plain',28.9,0,26,1.1,1.05,1.3,0xe9ecf1);cbox('plain',28.9,1.05,26,1.1,.12,1.3,0x4a5266);solid(28.3,25.3,29.5,26.7);cbox('plain',29.3,0,19,.8,.9,2.4,0xb9c2cf);solid(28.9,17.8,29.7,20.2);
teacherSpots.push({room:ROOM.lounge,x:22.5,z:23.6,ry:PI/2,staff:'lounge',turn:1});
// trophy case
cbox('plain',-2.1,0,-5,.5,.8,3,0x9b6a3f);box('glass',-2.35,.8,-6.5,-1.85,2.1,-3.5,0xffffff);cbox('plain',-2.1,2.1,-5,.5,.1,3,0x9b6a3f);solid(-2.35,-6.5,-1.8,-3.5);for(const z of [-6,-5.3,-4.2]){cbox('plain',-2.1,.8,z,.18,.12,.18,0x3a3f4d);cbox('plain',-2.1,.92,z,.12,.35,.12,0xf2c14e);cbox('plain',-2.1,1.2,z,.26,.2,.2,0xf2c14e);}
// hall posters
const POST=[['READ A BOOK\nTODAY','#f6efdd','#14233f'],['BE KIND\nIT\'S FREE','#f59331','#14233f'],['SCIENCE FAIR\nIN THE LAB','#63c174','#14233f'],['CHESS CLUB\nTHURSDAYS','#2c4a7c','#fff'],['NO RUNNING\nIN THE HALLS','#e2442f','#fff'],['SMILE!\nYOU\'RE ON\nCAMERA','#14233f','#ffd23f']];
[[-29.82,-14.2,PI/2],[29.82,-14.2,-PI/2],[-25.18,-4,-PI/2],[-25.18,4,-PI/2],[-2.32,-1,PI/2],[-2.32,8.5,PI/2],[2.32,23,-PI/2],[2.32,26,-PI/2]].forEach(([x,z,ry],i)=>{const p=POST[i%6];sign(x,1.7,z,.9,1.15,ry,label(p[0],p[1],p[2],.42));});

for(const k in buckets){const b=buckets[k],g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.u,2));g.setAttribute('color',new T.Float32BufferAttribute(b.c,3));g.setIndex(b.i);
  const m=new T.Mesh(g,MAT[k]);m.matrixAutoUpdate=false;if(k==='glass')m.renderOrder=3;scene.add(m);}
scene.add(new T.HemisphereLight(0xffffff,0xb7a58c,.82));{const d=new T.DirectionalLight(0xfff3dc,.34);d.position.set(.5,1,.8);scene.add(d);}

/* ---------- sight and walking ---------- */
function rayLen(list,ax,az,dx,dz,max){let best=max;for(const s of list){let t0=0,t1=best;
  if(Math.abs(dx)<1e-7){if(ax<s.x0||ax>s.x1)continue;}else{let a=(s.x0-ax)/dx,b=(s.x1-ax)/dx;if(a>b){const q=a;a=b;b=q;}if(a>t0)t0=a;if(b<t1)t1=b;if(t0>t1)continue;}
  if(Math.abs(dz)<1e-7){if(az<s.z0||az>s.z1)continue;}else{let a=(s.z0-az)/dz,b=(s.z1-az)/dz;if(a>b){const q=a;a=b;b=q;}if(a>t0)t0=a;if(b<t1)t1=b;if(t0>t1)continue;}
  best=t0;}return best;}
const canSee=(ax,az,bx,bz)=>{const d=hyp(bx-ax,bz-az);return d<.01||rayLen(opaque,ax,az,(bx-ax)/d,(bz-az)/d,d)>=d-.001;};
const GW=202,GH=118,CS=.5,GX=-50.5,GZ=-29.5,gridAll=new Uint8Array(GW*GH);let grid=gridAll;
const cellOf=(x,z)=>clamp((x-GX)/CS|0,0,GW-1)+clamp((z-GZ)/CS|0,0,GH-1)*GW,cellX=i=>GX+(i%GW+.5)*CS,cellZ=i=>GZ+((i/GW|0)+.5)*CS;
for(let i=0;i<GW*GH;i++){const x=cellX(i),z=cellZ(i);if(x<-49.7||x>49.7||z<-28.7||z>28.7){grid[i]=1;continue;}for(const s of solids)if(x>s.x0-.3&&x<s.x1+.3&&z>s.z0-.3&&z<s.z1+.3){grid[i]=1;break;}}
const freeCell=(x,z)=>{const c=cellOf(x,z);if(!grid[c])return c;let b=c,bd=1e9;const q=c%GW,w=c/GW|0;for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){const a=q+i,e=w+j;if(a<0||e<0||a>=GW||e>=GH)continue;const n=a+e*GW;if(grid[n])continue;const d=hyp(cellX(n)-x,cellZ(n)-z)+(canSee(x,z,cellX(n),cellZ(n))?0:5);if(d<bd){bd=d;b=n;}}return b;};
const walkable=(ax,az,bx,bz)=>{const d=hyp(bx-ax,bz-az),n=Math.max(1,Math.ceil(d/.2));for(let i=0;i<=n;i++)if(grid[cellOf(ax+(bx-ax)*i/n,az+(bz-az)*i/n)])return false;return true;};
const NB=[1,-1,GW,-GW],floodQ=new Int32Array(GW*GH);
function flood(dist,goal,stop){dist.fill(-1);let h=0,t=0;floodQ[t++]=goal;dist[goal]=0;while(h<t){const c=floodQ[h++];if(c===stop)break;for(const n of NB){const m=c+n;if(m>=0&&m<dist.length&&dist[m]<0&&!grid[m]){dist[m]=dist[c]+1;floodQ[t++]=m;}}}return dist;}
// One step downhill through a flood field, cutting diagonals where both corners are clear.
function downhill(dist,c){let b=c,bd=dist[c];const x=c%GW;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){if(x+i<0||x+i>=GW)continue;const m=c+i+j*GW;if(m<0||m>=dist.length||dist[m]<0||dist[m]>=bd)continue;if(i&&j&&(grid[c+i]||grid[c+j*GW]))continue;bd=dist[m];b=m;}return b;}
const pathDist=new Int16Array(GW*GH);
// Same grid with the staff-only rooms closed, so students and the guide line never cut through them.
const gridPublic=gridAll.slice();for(let i=0;i<gridPublic.length;i++){const r=roomAt(cellX(i),cellZ(i));if(r&&r.off)gridPublic[i]=1;}
function findPublicPath(ax,az,bx,bz){const a=roomAt(ax,az),b=roomAt(bx,bz);if(a&&a.off||b&&b.off)return findPath(ax,az,bx,bz);grid=gridPublic;try{return findPath(ax,az,bx,bz);}finally{grid=gridAll;}}
function findPath(ax,az,bx,bz){const s=freeCell(ax,az),g=freeCell(bx,bz);flood(pathDist,g,s);if(pathDist[s]<0)return null;
  const raw=[];let c=s;while(c!==g&&raw.length<900){raw.push(c);const n=downhill(pathDist,c);if(n===c)break;c=n;}raw.push(g);
  const out=[];let i=0;while(i<raw.length-1){let j=i+1;while(j+1<raw.length&&j-i<70&&walkable(cellX(raw[i]),cellZ(raw[i]),cellX(raw[j+1]),cellZ(raw[j+1])))j++;out.push([cellX(raw[j]),cellZ(raw[j])]);i=j;}
  if(!out.length)out.push([cellX(g),cellZ(g)]);return out;}
// Push a circle out of every solid it overlaps.
function collide(o,r){for(let k=0;k<2;k++)for(const s of solids){const px=clamp(o.x,s.x0,s.x1),pz=clamp(o.z,s.z0,s.z1),dx=o.x-px,dz=o.z-pz,d=dx*dx+dz*dz;if(d>=r*r)continue;
  if(d>1e-8){const l=Math.sqrt(d);o.x=px+dx/l*r;o.z=pz+dz/l*r;}else{const a=o.x-s.x0,b=s.x1-o.x,c=o.z-s.z0,e=s.z1-o.z,m=Math.min(a,b,c,e);if(m===a)o.x=s.x0-r;else if(m===b)o.x=s.x1+r;else if(m===c)o.z=s.z0-r;else o.z=s.z1+r;}}}
