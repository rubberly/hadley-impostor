'use strict';
// The school: an invented two-story floor plan, its grounds, collision, sight lines, walking grid and baked lighting.
// Upstairs lives in the same flat plan, shifted by OFF along z. realZ/floorY turn plan coordinates into the 3D world,
// so collision, sight and pathfinding stay 2D on both floors and the stair landings join them.
const T=THREE,rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],clamp=(v,a,b)=>v<a?a:v>b?b:v,hyp=Math.hypot,PI=Math.PI;
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}return a;};
const WALL_H=3.4,DOOR_H=2.35,OFF=200,FH=4.2,TALL=7.9,TH=.15,isUp=z=>z>100,realZ=z=>z>100?z-OFF:z;
const lin=h=>new T.Color(h).convertSRGBToLinear();

const ROOMS=[
 {id:'101',name:'Room 101',sub:'English',x0:-30,x1:-15,z0:-29,z1:-15,dir:'N',tint:0xe9e1cf,cls:1},
 {id:'102',name:'Room 102',sub:'Math',x0:-15,x1:-2.5,z0:-29,z1:-15,dir:'N',tint:0xdde4e8,cls:1},
 {id:'stA',name:'Center Stairs',x0:-2.5,x1:2.5,z0:-29,z1:-15,stair:1,h:FH,win:0,tint:0xe6e3da},
 {id:'lab',name:'Science Lab',sub:'Science',x0:2.5,x1:15,z0:-29,z1:-15,dir:'N',tint:0xdfe8e0,cls:1},
 {id:'104',name:'Room 104',sub:'Spanish',x0:15,x1:30,z0:-29,z1:-15,dir:'N',tint:0xece0d0,cls:1},
 {id:'105',name:'Room 105',sub:'History',x0:-25,x1:-10,z0:-10,z1:0,dir:'W',tint:0xe6dfd0,cls:1},
 {id:'106',name:'Room 106',sub:'Geography',x0:-25,x1:-10,z0:0,z1:10,dir:'W',tint:0xdde1ea,cls:1},
 {id:'107',name:'Room 107',sub:'Health',x0:-30,x1:-16,z0:15,z1:29,dir:'S',tint:0xe4e8d6,cls:1},
 {id:'stB',name:'West Stairs',x0:-16,x1:-11,z0:15,z1:29,stair:1,h:FH,win:0,tint:0xe6e3da},
 {id:'music',name:'Band Room',sub:'Band',x0:-50,x1:-30,z0:-3,z1:12,dir:'W',tint:0xe3dbe2,cls:1},
 {id:'art',name:'Art Room',sub:'Art',x0:-50,x1:-30,z0:12,z1:29,dir:'W',tint:0xefe8d6,cls:1},
 {id:'thea',name:'Theater',sub:'Drama',x0:30,x1:50,z0:-3,z1:12,dir:'E',tint:0x8f6f6a,cls:1,win:0},
 {id:'shop',name:'Tech Shop',sub:'Tech Ed',x0:30,x1:50,z0:12,z1:29,dir:'E',tint:0xdcdfe0,cls:1},
 {id:'gym',name:'Gym',sub:'P.E.',x0:-50,x1:-30,z0:-29,z1:-3,tint:0xe8e0d0,h:TALL,win:[5.3,7.1]},
 {id:'cafe',name:'Cafeteria',sub:'Lunch',x0:30,x1:50,z0:-29,z1:-3,tint:0xece2d2,h:TALL,win:[.7,6.4]},
 {id:'wc',name:'Restroom',x0:-10,x1:-2.5,z0:-10,z1:0,tint:0xd8e4e4},
 {id:'jan',name:'Janitor',x0:-10,x1:-2.5,z0:0,z1:10,tint:0xcfcabc,off:1},
 {id:'nurse',name:'Lost & Found',win:0,x0:-11,x1:-2.5,z0:15,z1:29,tint:0xdfe9ea},
 {id:'office',name:'Main Office',win:0,x0:2.5,x1:15,z0:15,z1:29,tint:0xe5dccd,off:1},
 {id:'lounge',name:"Teachers' Lounge",x0:15,x1:25,z0:15,z1:29,tint:0xe3d6c8,off:1},
 {id:'stC',name:'East Stairs',x0:25,x1:30,z0:15,z1:29,stair:1,h:FH,win:0,tint:0xe6e3da},
 {id:'yard',name:'Courtyard',x0:2.5,x1:25,z0:-10,z1:10,open:1,h:FH,tint:0xffffff},
 {id:'h1',name:'North Hall',x0:-30,x1:30,z0:-15,z1:-10,hall:1},{id:'h2',name:'South Hall',x0:-30,x1:30,z0:10,z1:15,hall:1},
 {id:'v1',name:'West Hall',x0:-30,x1:-25,z0:-10,z1:10,hall:1},{id:'v2',name:'Main Hall',x0:-2.5,x1:2.5,z0:-10,z1:10,hall:1},
 {id:'v3',name:'East Hall',x0:25,x1:30,z0:-10,z1:10,hall:1},{id:'v4',name:'Front Entrance',x0:-2.5,x1:2.5,z0:15,z1:29,hall:1},
 // upstairs
 {f:1,id:'201',name:'Room 201',sub:'Writing',x0:-30,x1:-15,z0:-29,z1:-15,dir:'N',tint:0xe6e3d6,cls:1},
 {f:1,id:'202',name:'Room 202',sub:'Algebra',x0:-15,x1:-2.5,z0:-29,z1:-15,dir:'N',tint:0xdbe3ea,cls:1},
 {f:1,id:'stAu',name:'Center Stairs',x0:-2.5,x1:2.5,z0:-29,z1:-15,stair:1,win:[.2,2.9],tint:0xe6e3da},
 {f:1,id:'203',name:'Room 203',sub:'Biology',x0:2.5,x1:15,z0:-29,z1:-15,dir:'N',tint:0xdfe8dd,cls:1},
 {f:1,id:'204',name:'Room 204',sub:'French',x0:15,x1:30,z0:-29,z1:-15,dir:'N',tint:0xeaddd8,cls:1},
 {f:1,id:'205',name:'Room 205',sub:'Civics',x0:-25,x1:-10,z0:-10,z1:0,dir:'W',tint:0xe6dfd0,cls:1},
 {f:1,id:'206',name:'Room 206',sub:'Reading',x0:-25,x1:-10,z0:0,z1:10,dir:'W',tint:0xdfe3ea,cls:1},
 {f:1,id:'207',name:'Room 207',sub:'Geometry',x0:-30,x1:-16,z0:15,z1:29,dir:'S',tint:0xe2e7da,cls:1},
 {f:1,id:'stBu',name:'West Stairs',x0:-16,x1:-11,z0:15,z1:29,stair:1,win:[.2,2.9],tint:0xe6e3da},
 {f:1,id:'208',name:'Room 208',sub:'Journalism',x0:-11,x1:2.5,z0:15,z1:29,dir:'S',tint:0xe9e1cf,cls:1},
 {f:1,id:'209',name:'Room 209',sub:'Earth Science',x0:2.5,x1:15,z0:15,z1:29,dir:'S',tint:0xdfe6e4,cls:1},
 {f:1,id:'210',name:'Room 210',sub:'Debate',x0:15,x1:25,z0:15,z1:29,dir:'S',tint:0xe7dfe2,cls:1},
 {f:1,id:'stCu',name:'East Stairs',x0:25,x1:30,z0:15,z1:29,stair:1,win:[.2,2.9],tint:0xe6e3da},
 {f:1,id:'lib',name:'Library',sub:'Study Hall',x0:-50,x1:-30,z0:-3,z1:12,dir:'W',tint:0xe4dac6,cls:1},
 {f:1,id:'stem',name:'STEM Lab',sub:'Robotics',x0:-50,x1:-30,z0:12,z1:29,dir:'W',tint:0xdfe5ea,cls:1},
 {f:1,id:'comp',name:'Computer Lab',sub:'Coding',x0:30,x1:50,z0:-3,z1:12,dir:'E',tint:0xd7dfe6,cls:1},
 {f:1,id:'choir',name:'Choir Room',sub:'Choir',x0:30,x1:50,z0:12,z1:29,dir:'E',tint:0xe9dfd6,cls:1},
 {f:1,id:'wc2',name:'Upstairs Restroom',x0:-10,x1:-2.5,z0:-10,z1:0,tint:0xd8e4e4},
 {f:1,id:'serv',name:'Server Room',x0:-10,x1:-2.5,z0:0,z1:10,tint:0xc9ced4,off:1},
 {f:1,id:'yardUp',name:'Courtyard',x0:2.5,x1:25,z0:-10,z1:10,open:1,void:1,h:FH,tint:0xffffff},
 {f:1,id:'u1',name:'Upper North Hall',x0:-30,x1:30,z0:-15,z1:-10,hall:1},{f:1,id:'u2',name:'Upper South Hall',x0:-30,x1:30,z0:10,z1:15,hall:1},
 {f:1,id:'w1',name:'Upper West Hall',x0:-30,x1:-25,z0:-10,z1:10,hall:1},{f:1,id:'w2',name:'Upper Main Hall',x0:-2.5,x1:2.5,z0:-10,z1:10,hall:1},
 {f:1,id:'w3',name:'Upper East Hall',x0:25,x1:30,z0:-10,z1:10,hall:1}];
const ROOM={},OUT={id:'out',name:'School Grounds',open:1,out:1,x0:-80,x1:80,z0:-62,z1:66,cx:0,cz:45};
for(const r of ROOMS){r.f=r.f||0;r.y=r.f*FH;r.z0+=r.f*OFF;r.z1+=r.f*OFF;ROOM[r.id]=r;r.seats=[];r.lamps=[];r.wins=[];r.doors=[];r.cx=(r.x0+r.x1)/2;r.cz=(r.z0+r.z1)/2;r.h=r.h||WALL_H;if(r.hall)r.tint=0xe8e4d8;if(r.win===undefined)r.win=[.95,2.8];}
const inRoom=(x,z)=>{for(const r of ROOMS)if(x>=r.x0&&x<r.x1&&z>=r.z0&&z<r.z1)return r;return null;};
const roomAt=(x,z)=>inRoom(x,z)||OUT;

const STAIRS=[{x0:-2.5,zd:-15,s:-1},{x0:-16,zd:15,s:1},{x0:25,zd:15,s:1}].map(s=>({...s,x1:s.x0+5,mid:s.x0+2.5}));
const S_A=4,S_B=9.5,S_D=14,MIDY=FH/2; // along a stairwell: hall side, flight, landing
const LOW=-.6,drop=z=>z>=33?LOW:z>31?LOW*(z-31)/2:0; // the street side sits four steps below the front doors
function floorY(x,z){if(!isUp(z)&&z>30)return drop(z);const up=isUp(z),rz=realZ(z);for(const s of STAIRS)if(x>s.x0&&x<s.x1){const d=(rz-s.zd)*s.s;if(d>0&&d<S_D){const k=clamp((d-S_A)/(S_B-S_A),0,1);return up?FH-k*MIDY:k*MIDY;}}return up?FH:0;}
const onLanding=(x,z)=>{const rz=realZ(z);for(const s of STAIRS)if(x>s.x0&&x<s.x1){const d=(rz-s.zd)*s.s;if(d>S_B&&d<S_D)return s;}return null;};

// floor, axis, position, from, to, door centres, kind (0 wall, 1 glass to the courtyard, 2 outside wall)
const WALLS=[
 [0,'x',-29,-50,50,[-34],2],[0,'x',29,-50,-2.5,[],2],[0,'x',29,-2.5,2.5,[0],2],[0,'x',29,2.5,50,[],2],[0,'z',-50,-29,29,[],2],[0,'z',50,-29,29,[-6],2],
 [0,'x',-15,-30,30,[-18,-5,0,5,18],0],[0,'x',-10,-25,-2.5,[-12,-6],0],[0,'x',-10,2.5,25,[13.75],1],[0,'x',0,-25,-2.5,[-12,-4],0],[0,'x',10,-25,-2.5,[-12,-6],0],[0,'x',10,2.5,25,[13.75],1],
 [0,'x',15,-30,-2.5,[-20,-13.5,-7],0],[0,'x',15,2.5,30,[9,20,27.5],0],[0,'x',-3,-50,-30,[-32.5],0],[0,'x',-3,30,50,[32.5],0],[0,'x',12,-50,-30,[-32.5],0],[0,'x',12,30,50,[32.5],0],
 [0,'z',-30,-29,29,[-12.5,-6,4,13.5],0],[0,'z',30,-29,29,[-12.5,-6,4,13.5],0],[0,'z',-25,-10,10,[],0],[0,'z',25,-10,10,[0],1],[0,'z',-10,-10,10,[],0],[0,'z',-2.5,-10,10,[5],0],[0,'z',2.5,-10,10,[0],1],
 [0,'z',-15,-29,-15,[-17],0],[0,'z',-2.5,-29,-15,[],0],[0,'z',2.5,-29,-15,[],0],[0,'z',15,-29,-15,[-17],0],[0,'z',-16,15,29,[],0],[0,'z',-11,15,29,[],0],[0,'z',-2.5,15,29,[],0],[0,'z',2.5,15,29,[19],0],[0,'z',15,15,29,[26],0],[0,'z',25,15,29,[],0],
 [1,'x',-29,-30,30,[],2],[1,'x',29,-50,50,[],2],[1,'z',-50,-3,29,[],2],[1,'z',50,-3,29,[],2],
 [1,'x',-15,-30,30,[-18,-5,0,5,18],0],[1,'x',-10,-25,-2.5,[-12,-6],0],[1,'x',-10,2.5,25,[],1],[1,'x',0,-25,-2.5,[-12],0],[1,'x',10,-25,-2.5,[-12,-6],0],[1,'x',10,2.5,25,[],1],
 [1,'x',15,-30,30,[-20,-13.5,-5,9,20,27.5],0],[1,'x',-3,-50,-30,[],0],[1,'x',-3,30,50,[],0],[1,'x',12,-50,-30,[-32.5],0],[1,'x',12,30,50,[32.5],0],
 [1,'z',-30,-29,29,[4,13.5],0],[1,'z',30,-29,29,[4,13.5],0],[1,'z',-25,-10,10,[],0],[1,'z',25,-10,10,[],1],[1,'z',-10,-10,10,[],0],[1,'z',-2.5,-10,10,[],0],[1,'z',2.5,-10,10,[],1],
 [1,'z',-15,-29,-15,[-17],0],[1,'z',-2.5,-29,-15,[],0],[1,'z',2.5,-29,-15,[],0],[1,'z',15,-29,-15,[-17],0],[1,'z',-16,15,29,[],0],[1,'z',-11,15,29,[],0],[1,'z',2.5,15,29,[17],0],[1,'z',15,15,29,[17],0],[1,'z',25,15,29,[],0]];

// collision / blocks sight / blocks the follow camera. The last two are split by floor.
const solids=[],opaque=[[],[]],tall=[[],[]];
const solid=(x0,z0,x1,z1,see)=>{const s={x0,z0,x1,z1},f=isUp(z0)?1:0;solids.push(s);if(see){opaque[f].push(s);tall[f].push(s);}return s;};

/* ---------- surfaces ---------- */
const scene=new T.Scene();
const tex=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;t.encoding=T.sRGBEncoding;return t;};
const photo=n=>{const t=new T.Texture(),im=new Image();t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=8;t.encoding=T.sRGBEncoding;im.onload=()=>{t.image=im;t.needsUpdate=true;};im.src=PROPS.tex[n];t.image=im;return t;};
const speck=(g,w,h,n,cols,s=2)=>{for(let i=0;i<n;i++){g.fillStyle=pick(cols);g.fillRect(rnd(w),rnd(h),rnd(1,s),rnd(1,s));}};
const block=(g,w,h)=>{for(let r=0;r<17;r++){const y=r*h/17;for(let x=(r%2?-w/16:0);x<w;x+=w/8){g.fillStyle=`rgba(${Math.random()<.5?'255,255,255':'60,60,70'},${rnd(.05)})`;g.fillRect(x,y,w/8,h/17);}g.fillStyle='rgba(40,40,50,.13)';g.fillRect(0,y,w,2);g.fillStyle='rgba(255,255,255,.35)';g.fillRect(0,y+2,w,1);for(let x=(r%2?w/16:0);x<=w;x+=w/8){g.fillStyle='rgba(40,40,50,.11)';g.fillRect(x,y,2,h/17);}}};
const TX={
 hallWall:tex(1024,1024,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);speck(g,w,h,9000,['#f6f6f6','#efefef','#fff'],4);block(g,w,h);g.fillStyle='#a3191f';g.fillRect(0,h*.655,w,h*.052);g.fillStyle='#1c1c1f';g.fillRect(0,h*.712,w,h*.011);g.fillStyle='#26282d';g.fillRect(0,h*.968,w,h*.032);g.fillStyle='rgba(60,50,40,.1)';for(let i=0;i<26;i++)g.fillRect(rnd(w),h*rnd(.8,.95),rnd(10,70),rnd(1,4));}),
 roomWall:tex(1024,1024,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);speck(g,w,h,9000,['#f7f7f7','#f1f1f1','#fff'],4);block(g,w,h);g.fillStyle='#33363d';g.fillRect(0,h*.968,w,h*.032);}),
 vct:tex(1024,1024,(g,w,h)=>{const n=8,s=w/n;for(let i=0;i<n;i++)for(let j=0;j<n;j++){g.fillStyle=(i===0||i===7)&&0?'#a3191f':pick(['#d9d4c7','#d5d0c3','#dcd8cc','#d2ccbe']);g.fillRect(i*s,j*s,s,s);}speck(g,w,h,15000,['#b5ad9c','#eeeae0','#a39b8b','#c7c0b1'],5);g.fillStyle='rgba(60,55,45,.35)';for(let i=0;i<n;i++){g.fillRect(i*s,0,1.5,h);g.fillRect(0,i*s,w,1.5);}}),
 tile:tex(512,512,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);const s=w/4;for(let i=0;i<4;i++)for(let j=0;j<4;j++){g.fillStyle=pick(['#fff','#f4f4f4','#fafafa','#eee']);g.fillRect(i*s,j*s,s,s);}speck(g,w,h,5000,['#dcdcdc','#fff','#cfcfcf'],4);g.fillStyle='rgba(50,50,50,.3)';for(let i=0;i<4;i++){g.fillRect(i*s,0,1.5,h);g.fillRect(0,i*s,w,1.5);}}),
 ceil:tex(512,512,(g,w,h)=>{g.fillStyle='#f1f0ec';g.fillRect(0,0,w,h);speck(g,w,h,5200,['#cfcdc6','#fff','#bdbbb4'],3);g.fillStyle='#fbfbfa';g.fillRect(0,0,w,14);g.fillRect(0,0,14,h);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(0,14,w,2);g.fillRect(14,0,2,h);}),
 locker:tex(1024,1024,(g,w,h)=>{for(let i=0;i<4;i++){const x=i*256,a=g.createLinearGradient(x,0,x+256,0);a.addColorStop(0,'#c9ced6');a.addColorStop(.06,'#fff');a.addColorStop(.5,'#eef0f3');a.addColorStop(.93,'#dfe3e8');a.addColorStop(1,'#7c828c');g.fillStyle=a;g.fillRect(x,0,256,h);g.strokeStyle='#20242c';g.lineWidth=5;g.strokeRect(x+4,6,248,h-12);
   for(let k=0;k<6;k++)for(const y of [70,850]){g.fillStyle='#191c22';g.fillRect(x+70,y+k*17,116,6);g.fillStyle='rgba(255,255,255,.8)';g.fillRect(x+70,y+6+k*17,116,2);}
   g.fillStyle='#8d949e';g.fillRect(x+196,470,26,104);g.fillStyle='#d5dae0';g.fillRect(x+200,474,14,96);g.fillStyle='#14161a';g.beginPath();g.arc(x+209,612,17,0,7);g.fill();g.fillStyle='#c9ced4';g.beginPath();g.arc(x+209,612,10,0,7);g.fill();g.fillStyle='#d8d8d2';g.fillRect(x+98,208,60,26);g.fillStyle='#222';g.font='700 21px sans-serif';g.textAlign='center';g.fillText(String(212+i*3),x+128,228);}
   const a=g.createLinearGradient(0,h*.9,0,h);a.addColorStop(0,'rgba(0,0,0,0)');a.addColorStop(1,'rgba(0,0,0,.5)');g.fillStyle=a;g.fillRect(0,h*.9,w,h*.1);}),
 books:tex(1024,512,(g,w,h)=>{g.fillStyle='#3b2a1c';g.fillRect(0,0,w,h);for(let r=0;r<4;r++){let x=8;while(x<w-20){const bw=rnd(10,26),bh=rnd(78,108);g.fillStyle=pick(['#7d2f29','#274b6e','#33603f','#a37f30','#5a3b68','#cfc7b2','#2d313c','#95552c','#51626b']);g.fillRect(x,r*128+118-bh,bw,bh);g.fillStyle='rgba(255,255,255,.35)';if(bw>15)g.fillRect(x+3,r*128+118-bh*.75,bw-6,5);g.fillStyle='rgba(0,0,0,.3)';g.fillRect(x+bw-2,r*128+118-bh,2,bh);x+=bw+1;}g.fillStyle='#6f5034';g.fillRect(0,r*128+116,w,12);}}),
 ao:tex(8,128,(g,w,h)=>{const a=g.createLinearGradient(0,0,0,h);a.addColorStop(0,'rgba(10,10,16,0)');a.addColorStop(.6,'rgba(10,10,16,.13)');a.addColorStop(1,'rgba(10,10,16,.5)');g.fillStyle=a;g.fillRect(0,0,w,h);}),
 fence:tex(128,128,(g,w,h)=>{g.strokeStyle='#8b9096';g.lineWidth=3;for(let i=-4;i<8;i++){g.beginPath();g.moveTo(i*32,0);g.lineTo(i*32+128,128);g.moveTo(i*32+128,0);g.lineTo(i*32,128);g.stroke();}}),
 brick:photo('brick'),grass:photo('grass'),asphalt:photo('asphalt'),concrete:photo('concrete'),parquet:photo('parquet'),carpet:photo('carpet'),roof:photo('roofgravel'),leaf:photo('leaves_tint')};
const lam=o=>new T.MeshLambertMaterial(Object.assign({vertexColors:true},o)),std=o=>new T.MeshStandardMaterial(Object.assign({vertexColors:true,metalness:0,roughness:.6},o));
const MAT={plain:lam({}),gloss:std({roughness:.34}),metal:std({roughness:.3,metalness:.75}),hallWall:lam({map:TX.hallWall}),roomWall:lam({map:TX.roomWall}),vct:std({map:TX.vct,roughness:.24}),tile:std({map:TX.tile,roughness:.38}),wood:std({map:TX.parquet,roughness:.22}),
 carpet:lam({map:TX.carpet}),ceil:lam({map:TX.ceil}),locker:std({map:TX.locker,roughness:.42,metalness:.15}),books:lam({map:TX.books}),brick:lam({map:TX.brick}),grass:lam({map:TX.grass}),asphalt:lam({map:TX.asphalt}),concrete:lam({map:TX.concrete}),roof:lam({map:TX.roof}),
 leaf:lam({map:TX.leaf,alphaTest:.45,side:T.DoubleSide}),fence:lam({map:TX.fence,alphaTest:.4,side:T.DoubleSide}),lamp:new T.MeshBasicMaterial({vertexColors:true}),ao:new T.MeshBasicMaterial({map:TX.ao,transparent:true,depthWrite:false,vertexColors:true}),
 glass:std({color:0xbfd6dd,transparent:true,opacity:.16,roughness:.05,metalness:.1,depthWrite:false,side:T.DoubleSide})};
for(const k in MAT)MAT[k].shadowSide=T.DoubleSide;
const SCALE={hallWall:[3.4,3.4],roomWall:[3.4,3.4],vct:[2.44,2.44],tile:[1.22,1.22],wood:[3,3],carpet:[2.4,2.4],ceil:[.61,.61],locker:[1.8,1.95],grass:[5,5],books:[2,2.1],brick:[1.5,1.5],asphalt:[5,5],concrete:[3,3],roof:[4,4],fence:[.5,.5],ao:[1,1]};
const CUTUP={hallWall:1.7,roomWall:1.7,vct:1.7,tile:1.8,wood:2,carpet:1.8,ceil:1.9};  // these are split up so baked light has somewhere to land
const GAIN={asphalt:2.1,brick:1.75},BRICK=0xb6c0bd;const buckets={};let zone=null,absY=false; // zone: a room id while furnishing, so whole rooms can be skipped when out of view
function quad(mat,v,n,uv,col,room,f){if(!absY&&!zone&&f===undefined&&!room)v=v.map(p=>[p[0],p[1]+drop(p[2]),p[2]]);const key=mat+'|'+(zone||(f===undefined?'out':'f'+f)),b=buckets[key]||(buckets[key]={mat,p:[],n:[],u:[],c:[],i:[],r:[]}),c=lin(col).multiplyScalar(GAIN[mat]||1);
  let nu=1,nv=1;const cs=CUTUP[mat];if(cs){nu=Math.max(1,Math.round(hyp(v[1][0]-v[0][0],v[1][1]-v[0][1],v[1][2]-v[0][2])/cs));nv=Math.max(1,Math.round(hyp(v[3][0]-v[0][0],v[3][1]-v[0][1],v[3][2]-v[0][2])/cs));}
  const o=b.p.length/3;for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const a=i/nu,e=j/nv;for(let k=0;k<3;k++)b.p.push((v[0][k]*(1-a)+v[1][k]*a)*(1-e)+(v[3][k]*(1-a)+v[2][k]*a)*e);b.n.push(...n);for(let k=0;k<2;k++)b.u.push((uv[0][k]*(1-a)+uv[1][k]*a)*(1-e)+(uv[3][k]*(1-a)+uv[2][k]*a)*e);b.c.push(c.r,c.g,c.b);b.r.push(room);}
  for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const q=o+j*(nu+1)+i;b.i.push(q,q+1,q+nu+2,q,q+nu+2,q+nu+1);}}
// Axis-aligned box in plan coordinates; heights are measured from that floor.
function box(mat,x0,y0,z0,x1,y1,z1,col=0xffffff,only,room){
  const up=isUp(z0)?1:0,Y=up*FH,R=room||inRoom((x0+x1)/2,(z0+z1)/2),f=R||up||room===undefined&&inRoom((x0+x1)/2,(z0+z1)/2)?up:undefined;z0-=up*OFF;z1-=up*OFF;
  const [su,sv]=SCALE[mat]||[1,1],w=(x1-x0)/su,d=(z1-z0)/su,wall=mat.endsWith('Wall'),v0=wall?y0/sv:0,v1=v0+(y1-y0)/sv,r=a=>[[0,v0],[a,v0],[a,v1],[0,v1]],fu=[[x0/su,-z1/su],[x1/su,-z1/su],[x1/su,-z0/su],[x0/su,-z0/su]];y0+=Y;y1+=Y;
  const F=(k,v,n,uv)=>{if(!only||only.includes(k))quad(mat,v,n,uv,col,R,f);},bu=mat==='brick'||mat==='concrete';
  F('S',[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],[0,0,1],bu?[[x0/su,y0/sv],[x1/su,y0/sv],[x1/su,y1/sv],[x0/su,y1/sv]]:r(w));F('N',[[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]],[0,0,-1],bu?[[-x1/su,y0/sv],[-x0/su,y0/sv],[-x0/su,y1/sv],[-x1/su,y1/sv]]:r(w));
  F('E',[[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]],[1,0,0],bu?[[-z1/su,y0/sv],[-z0/su,y0/sv],[-z0/su,y1/sv],[-z1/su,y1/sv]]:r(d));F('W',[[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]],[-1,0,0],bu?[[z0/su,y0/sv],[z1/su,y0/sv],[z1/su,y1/sv],[z0/su,y1/sv]]:r(d));
  F('U',[[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]],[0,1,0],fu);F('D',[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]],[0,-1,0],[fu[3],fu[2],fu[1],fu[0]]);}
const cbox=(mat,x,y,z,w,h,d,col,only)=>box(mat,x-w/2,y,z-d/2,x+w/2,y+h,z+d/2,col,only);
// Any upright prism or a bar between two points (world heights relative to that floor).
function cyl(mat,x,y,z,r0,r1,h,col,n=10,cap=true){const up=isUp(z)?1:0,R=inRoom(x,z),f=R?up:undefined,Y=up*FH+y,Z=realZ(z);for(let i=0;i<n;i++){const a=i/n*2*PI,b=(i+1)/n*2*PI,m=(a+b)/2,s=Math.sin,c=Math.cos;quad(mat,[[x+s(a)*r0,Y,Z+c(a)*r0],[x+s(b)*r0,Y,Z+c(b)*r0],[x+s(b)*r1,Y+h,Z+c(b)*r1],[x+s(a)*r1,Y+h,Z+c(a)*r1]],[s(m),0,c(m)],[[0,0],[1,0],[1,1],[0,1]],col,R,f);if(cap)quad(mat,[[x,Y+h,Z],[x+s(a)*r1,Y+h,Z+c(a)*r1],[x+s(b)*r1,Y+h,Z+c(b)*r1],[x,Y+h,Z]],[0,1,0],[[0,0],[1,0],[1,1],[0,1]],col,R,f);}}
function bar(mat,x0,y0,z0,x1,y1,z1,t,col){const up=isUp(z0)?1:0,R=inRoom((x0+x1)/2,(z0+z1)/2),Y=up*FH,a=new T.Vector3(x0,y0+Y,realZ(z0)),b=new T.Vector3(x1,y1+Y,realZ(z1)),d=b.clone().sub(a).normalize(),s=new T.Vector3().crossVectors(d,Math.abs(d.y)>.9?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize(),u=new T.Vector3().crossVectors(s,d);
  for(const [p,q] of [[s,u],[u,s.clone().negate()],[s.clone().negate(),u.clone().negate()],[u.clone().negate(),s]]){const c=(v,k,m)=>v.clone().addScaledVector(p,t/2).addScaledVector(q,k*t/2).toArray();quad(mat,[c(a,-1),c(a,1),c(b,1),c(b,-1)],p.toArray(),[[0,0],[1,0],[1,1],[0,1]],col,R,R?up:undefined);}}
// One shared atlas for every sign, board and poster.
const atlas=document.createElement('canvas');atlas.width=2048;atlas.height=4096;const ag=atlas.getContext('2d');let ax0=2,ay0=2,arow=0;
function sign(x,y,z,w,h,ry,draw,px=104,both){const W=Math.round(w*px),H=Math.round(h*px);if(ax0+W+2>2048){ax0=2;ay0+=arow+4;arow=0;}if(ay0+H>4096)return;const X=ax0,Y=ay0;ax0+=W+4;arow=Math.max(arow,H);ag.save();ag.beginPath();ag.rect(X,Y,W,H);ag.clip();ag.translate(X,Y);draw(ag,W,H);ag.restore();
  const up=isUp(z)?1:0,R=inRoom(x,z);for(const k of both?[0,1]:[0]){const a=ry+k*PI,s=Math.sin(a),c=Math.cos(a),cx=x+s*.02,cz=realZ(z)+c*.02,yy=y+up*FH,U0=X/2048,U1=(X+W)/2048,V0=1-(Y+H)/4096,V1=1-Y/4096;
    quad('sign',[[cx-c*w/2,yy-h/2,cz+s*w/2],[cx+c*w/2,yy-h/2,cz-s*w/2],[cx+c*w/2,yy+h/2,cz-s*w/2],[cx-c*w/2,yy+h/2,cz+s*w/2]],[s,0,c],[[U0,V0],[U1,V0],[U1,V1],[U0,V1]],0xffffff,R,R?up:undefined);}}
const label=(txt,bg,fg,sz=.5)=>(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';const ls=txt.split('\n');let s=h*sz/ls.length*1.15;const f=()=>{g.font=`700 ${s}px "Bahnschrift","Arial Narrow",sans-serif`;};f();while(Math.max(...ls.map(l=>g.measureText(l).width))>w*.9){s*=.94;f();}ls.forEach((l,i)=>g.fillText(l,w/2,h/2+(i-(ls.length-1)/2)*s*1.12));};
// Furniture helper: u runs along a wall, v comes out from it. dir is the side of the room the wall is on.
const DIRV={N:[0,-1],S:[0,1],W:[-1,0],E:[1,0]};
function frame(bx,bz,dir){const [fx,fz]=DIRV[dir],ns=fz!==0,at=(u,v)=>[bx-fx*v-fz*u,bz-fz*v+fx*u];return{at,ry:Math.atan2(fx,fz),b(m,u,v,y,w,h,d,c,only){const [x,z]=at(u,v);cbox(m,x,y,z,ns?w:d,h,ns?d:w,c,only);},c(m,u,v,y,r0,r1,h,c,n){const [x,z]=at(u,v);cyl(m,x,y,z,r0,r1,h,c,n);},
  s(u,v,w,d,see){const [x,z]=at(u,v),a=(ns?w:d)/2,b=(ns?d:w)/2;solid(x-a,z-b,x+a,z+b,see);},sign(u,v,y,w,h,draw,px){const [x,z]=at(u,v);sign(x,y,z,w,h,Math.atan2(-fx,-fz),draw,px);},bar(m,u0,v0,y0,u1,v1,y1,t,c){const a=at(u0,v0),b=at(u1,v1);bar(m,a[0],y0,a[1],b[0],y1,b[1],t,c);}};}

/* ---------- shell ---------- */
const CUTX=[...new Set(ROOMS.flatMap(r=>[r.x0,r.x1]))].sort((a,b)=>a-b),CUTZ=[...new Set(ROOMS.flatMap(r=>[realZ(r.z0),realZ(r.z1-.001)].map(v=>Math.round(v*2)/2)))].sort((a,b)=>a-b),doors=[];
const FRAME=0x2a2a2d,ALU=0x9aa1a8;
// one face of a wall: on = the room it looks into
function wallFace(ax,p,sd,s,e,y0,y1,f){if(y1-y0<.01)return;const m=(s+e)/2,zo=f*OFF,r=ax==='x'?inRoom(m,p+zo+sd*.5):inRoom(p+sd*.5,m+zo);if(!r&&f&&Math.abs(ax==='x'?p+sd*.5:m)<29&&Math.abs(ax==='x'?m:p+sd*.5)<50)return; // the gym and cafeteria already cover this
  const ext=!r||r.open,mat=ext?'brick':r.hall?'hallWall':'roomWall',face=ax==='x'?(sd>0?'S':'N'):(sd>0?'E':'W'),col=ext?BRICK:r.tint;
  ax==='x'?box(mat,s,y0,p-TH+zo,e,y1,p+TH+zo,col,face,r||undefined):box(mat,p-TH,y0,s+zo,p+TH,y1,e+zo,col,face,r||undefined);
  if(!ext&&y0===0&&!r.stair){const F=.45,q=p+sd*(TH+.005);aoStrip(ax,q,q+sd*F,s,e,.006,f,r);}}
function aoStrip(ax,q,q1,s,e,y,f,r){const Y=y+f*FH,n=[0,1,0],uv=[[0,0],[1,0],[1,1],[0,1]];let v=ax==='x'?[[s,Y,q],[e,Y,q],[e,Y,q1],[s,Y,q1]]:[[q,Y,s],[q,Y,e],[q1,Y,e],[q1,Y,s]];const A=(v[1][0]-v[0][0])*(v[3][2]-v[0][2])-(v[1][2]-v[0][2])*(v[3][0]-v[0][0]);if(A>0){v=[v[1],v[0],v[3],v[2]];}quad('ao',v,n,uv,0xffffff,null,f);}
const sideH=(ax,p,sd,m,f)=>{const r=ax==='x'?inRoom(m,p+f*OFF+sd*.5):inRoom(p+sd*.5,m+f*OFF);return!r?(f?FH+.7:(Math.abs(ax==='x'?m:p)>30&&(ax==='x'?p:m)<-2.9?2*FH+.7:FH)):r.open?(f?FH+.7:FH):r.h;};
const spanBox=(m,ax,p,s,e,y0,y1,t,zo,col,only)=>ax==='x'?box(m,s,y0,p-t+zo,e,y1,p+t+zo,col,only):box(m,p-t,y0,s+zo,p+t,y1,e+zo,col,only);
function glazing(ax,p,s,e,y0,y1,f,step=1.3){const zo=f*OFF;spanBox('glass',ax,p,s,e,y0,y1,.012,zo,0xffffff,ax==='x'?'S':'E');const n=Math.max(1,Math.round((e-s)/step));for(let k=0;k<=n;k++){const q=s+(e-s)*k/n;spanBox('metal',ax,p,q-.035,q+.035,y0,y1,.06,zo,ALU);}const rows=y1-y0>2.4?[y0,y0+(y1-y0)*.36,y0+(y1-y0)*.68,y1-.07]:[y0,y1-.07];for(const y of rows)spanBox('metal',ax,p,s,e,y,y+.07,.07,zo,ALU);}
function wallRun(f,ax,p,a,b,kind,y0=0){ // a stretch with no door in it (or the piece above a door)
  if(b-a<.01)return;const zo=f*OFF,cuts=[a,...(ax==='x'?CUTX:CUTZ).filter(c=>c>a+.01&&c<b-.01),b];
  for(let i=0;i<cuts.length-1;i++){const s=cuts[i],e=cuts[i+1],m=(s+e)/2;let wn=null;
    if(kind===2&&!y0&&e-s>3){const r=[-1,1].map(d=>ax==='x'?inRoom(m,p+zo+d*.5):inRoom(p+d*.5,m+zo)).find(Boolean);if(r&&r.win){wn=[s+1,e-1,r.win[0],r.win[1]];r.wins.push(ax==='x'?{x:m,z:p,y:(r.win[0]+r.win[1])/2,w:e-s-2}:{x:p,z:m,y:(r.win[0]+r.win[1])/2,w:e-s-2});}}
    if(kind===1){const t=y0||.85;if(!y0)for(const sd of [-1,1])wallFace(ax,p,sd,s,e,0,.85,f);if(!y0)spanBox('concrete',ax,p,s,e,.82,.88,.2,zo,0xd9d5ca);glazing(ax,p,s,e,t,WALL_H-.1,f,1.6);for(const sd of [-1,1])wallFace(ax,p,sd,s,e,WALL_H-.1,sideH(ax,p,sd,m,f),f);}
    else for(const sd of [-1,1]){const H=sideH(ax,p,sd,m,f);if(wn){wallFace(ax,p,sd,s,wn[0],0,H,f);wallFace(ax,p,sd,wn[1],e,0,H,f);wallFace(ax,p,sd,wn[0],wn[1],0,wn[2],f);wallFace(ax,p,sd,wn[0],wn[1],wn[3],H,f);}else wallFace(ax,p,sd,s,e,y0,H,f);}
    if(wn){glazing(ax,p,wn[0],wn[1],wn[2],wn[3],f);spanBox('concrete',ax,p,wn[0]-.1,wn[1]+.1,wn[2]-.1,wn[2],.22,zo,0xd9d5ca);}
    if(!y0){const see=kind===0||kind===2&&!wn,o=ax==='x'?solid(s,p-TH+zo,e,p+TH+zo,see):solid(p-TH,s+zo,p+TH,e+zo,see);if(!see)tall[f].push(o);}}}
for(const [f,ax,p,a,b,ds,kind] of WALLS){let c=a;const zo=f*OFF;for(const d of ds){const w=p===29||p===-29||Math.abs(p)===50||d===0&&Math.abs(p)===15||[-13.5,27.5].includes(d)&&p===15?1.15:1;wallRun(f,ax,p,c,d-w,kind);wallRun(f,ax,p,d-w,d+w,kind===1?1:0,DOOR_H);
    const D={x:ax==='x'?d:p,z:(ax==='x'?p:d)+zo,ax,w};doors.push(D);const A=ax==='x'?roomAt(d,p-.6+zo):roomAt(p-.6,d+zo),B=ax==='x'?roomAt(d,p+.6+zo):roomAt(p+.6,d+zo);for(const r of [A,B])if(r.doors)r.doors.push(D);
    for(const q of [d-w,d+w])spanBox('gloss',ax,p,q-.06,q+.06,0,DOOR_H+.06,.2,zo,FRAME);spanBox('gloss',ax,p,d-w,d+w,DOOR_H,DOOR_H+.1,.2,zo,FRAME);
    if(kind!==1&&!A.out&&!B.out&&!A.stair&&!B.stair){const inA=!A.hall,r=inA?A:B,s=inA?-1:1; // maple door folded back against the wall, with its glass slot and handle
      const q0=p+s*.235,t=.028,put=(m,u0,u1,y0,y1,tt,col)=>spanBox(m,ax,q0,d+w+u0,d+w+u1,y0,y1,tt,zo,col);
      put('gloss',.03,.97,.01,DOOR_H-.04,t,0x9c6b3c);put('gloss',.12,.24,1.1,1.95,t+.004,0x1c242b);put('metal',.8,.92,.98,1.02,t+.05,0xb9bec4);put('metal',.03,.97,.01,.24,t+.003,0xa7adb3);
      if(A.hall||B.hall){const hs=-s,dr=(g,W,H)=>{g.fillStyle=r.off?'#7d1f1a':'#1c1c1f';g.fillRect(0,0,W,H);g.fillStyle='#d8232f';g.fillRect(0,H-5,W,5);label(r.name.toUpperCase()+(r.cls?'\n'+r.sub:''),'rgba(0,0,0,0)','#fff',.74)(g,W,H);};
        ax==='x'?sign(d,2.82,p+hs*.17+zo,1.5,.42,hs>0?0:PI,dr):sign(p+hs*.17,2.82,d+zo,1.5,.42,hs>0?PI/2:-PI/2,dr);ax==='x'?sign(d-w-.22,2.78,p+hs*.48+zo,.62,.34,PI/2,dr,130,1):sign(p+hs*.48,2.78,d-w-.22+zo,.62,.34,0,dr,130,1);
        ax==='x'?sign(d-w-.35,1.5,p+hs*.17+zo,.22,.2,hs>0?0:PI,label(r.name.replace(/^Room /,''),'#1c1c1f','#fff',.5),160):sign(p+hs*.17,1.5,d-w-.35+zo,.22,.2,hs>0?PI/2:-PI/2,label(r.name.replace(/^Room /,''),'#1c1c1f','#fff',.5),160);}}
    if(A.stair||B.stair){const hs=A.hall?-1:1;sign(d,2.78,p+hs*.17+zo,1.2,.36,hs>0?0:PI,label('STAIRS','#1f5a3a','#fff',.75));}
    if(A.out||B.out||A.stair||B.stair){const s=A.out||A.stair?1:-1;const ex=(g,W,H)=>{label('EXIT','#f7f4ec','#c4261c',.95)(g,W,H);};if(A.out||B.out)ax==='x'?sign(d,2.72,p+s*.2+zo,.5,.24,s>0?0:PI,ex,150):sign(p+s*.2,2.72,d+zo,.5,.24,s>0?PI/2:-PI/2,ex,150);}
    c=d+w;}
  wallRun(f,ax,p,c,b,kind);}

// floors, ceilings, ceiling lights
const FLOOR={gym:['wood',0xffffff],lib:['carpet',0x8d99ad],music:['carpet',0x8b8398],choir:['carpet',0x8c8a98],thea:['carpet',0x7d4f4d],office:['carpet',0x948a7c],lounge:['carpet',0x93806f],yard:['grass',0xffffff],cafe:['vct',0xf3e9d9],wc:['tile',0xb5c4c6],wc2:['tile',0xb5c4c6],jan:['concrete',0xb9b7b0],shop:['concrete',0xc9c8c4],serv:['tile',0xb9bfc6]};
for(const r of ROOMS){if(r.void)continue;const [m,c]=r.hall||r.stair?['vct',0xffffff]:FLOOR[r.id]||['vct',0xeee9df];
  const fl=(z0,z1)=>box(m,r.x0,-.1,z0,r.x1,0,z1,c,'U',r);
  if(r.stair){const s=STAIRS.find(q=>q.x0===r.x0),a=s.s>0?r.z0:r.z1-S_A,b=s.s>0?r.z0+S_A:r.z1;fl(a,b);if(r.f)box('ceil',r.x0,WALL_H,r.z0,r.x1,WALL_H+.1,r.z1,0xffffff,'D',r);else box('ceil',r.x0,WALL_H,a,r.x1,WALL_H+.1,b,0xffffff,'D',r);}
  else{fl(r.z0,r.z1);if(!r.open)box('ceil',r.x0,r.h,r.z0,r.x1,r.h+.1,r.z1,r.h>5?0xb9bcc0:0xffffff,'D',r);}
  if(r.open)continue;
  const big=r.h>5,st=big?6.4:r.hall?4.9:4.3,nx=Math.max(1,Math.round((r.x1-r.x0)/st)),nz=Math.max(1,Math.round((r.z1-r.z0)/st)),lx=(r.x1-r.x0)>=(r.z1-r.z0);
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const x=r.x0+(i+.5)*(r.x1-r.x0)/nx,z=r.z0+(j+.5)*(r.z1-r.z0)/nz;let h=r.h;if(r.stair&&!r.f){const s=STAIRS.find(q=>q.x0===r.x0);if((realZ(z)-s.zd)*s.s>S_A)continue;h=WALL_H;}
    r.lamps.push({x,y:r.y+h,z:realZ(z)});const w=lx?1.2:.6,d=lx?.6:1.2;
    if(big){cyl('metal',x,h-1,z,.34,.12,.42,0x8f969d,12);cyl('lamp',x,h-1.02,z,.31,.31,.03,0xfff6e0,12);bar('metal',x,h-.6,z,x,h,z,.03,0x555b62);}
    else{cbox('lamp',x,h-.015,z,w,.02,d,r.id==='thea'?0x6b5a48:0xfdf8ea,'D');for(const q of [-1,1]){cbox('plain',x+(lx?0:q*.31),h-.03,z+(lx?q*.31:0),lx?1.26:.03,.04,lx?.03:1.26,0xf7f7f5);cbox('plain',x+(lx?q*.61:0),h-.03,z+(lx?0:q*.61),lx?.03:.64,.04,lx?.64:.03,0xf7f7f5);}}}
  if(r.hall)for(let k=3;k<Math.max(r.x1-r.x0,r.z1-r.z0)-2;k+=9.7){const x=lx?r.x0+k:r.cx+1.2,z=lx?r.cz+1.2:r.z0+k;cbox('plain',x,r.h-.02,z,.6,.025,.6,0xdadbd8,'D');cyl('plain',x+.9,r.h-.05,z,.07,.05,.05,0xf4f4f2,10);}}
// roof, parapet, roof units
for(const [x0,z0,x1,z1] of [[-50,-29,2.5,29],[25,-29,50,29],[2.5,-29,25,-10],[2.5,10,25,29]])box('roof',x0,2*FH-.2,z0,x1,2*FH,z1,0xc7c5c0,'UD');
for(const [x0,z0,x1,z1] of [[-50.3,-29.3,50.3,-28.9],[-50.3,28.9,50.3,29.3],[-50.3,-29,-49.9,29],[49.9,-29,50.3,29],[2.3,-10.2,25.2,-9.9],[2.3,9.9,25.2,10.2],[2.3,-10,2.6,10],[24.9,-10,25.2,10]])box('concrete',x0,2*FH+.7,z0,x1,2*FH+.85,z1,0xcfcac0);
for(const [x,z] of [[-40,-15],[-40,10],[-20,-22],[-18,4],[12,-20],[38,-18],[40,12],[10,22]]){cbox('metal',x,2*FH,z,3.4,1.5,2.2,0xb6babd);cyl('metal',x-.7,2*FH+1.5,z,.6,.6,.12,0x6e7479,14);cyl('metal',x+.8,2*FH+1.5,z,.6,.6,.12,0x6e7479,14);}
// concrete band between the floors, on the outside
for(const [x0,z0,x1,z1] of [[-50.2,-29.2,50.2,-29.14],[-50.2,29.14,50.2,29.2],[-50.2,-29.2,-50.14,29.2],[50.14,-29.2,50.2,29.2]])box('concrete',x0,FH-.35,z0,x1,FH+.05,z1,0xd5d0c6);

/* ---------- stairs ---------- */
for(const s of STAIRS){const dz=d=>s.zd+s.s*d,bx=(m,x0,x1,d0,d1,y0,y1,c,o)=>{const a=dz(d0),b=dz(d1);box(m,x0,y0,Math.min(a,b),x1,y1,Math.max(a,b),c,o);},n=11,rise=MIDY/n,run=(S_B-S_A)/n,{x0,x1,mid}=s;
  for(let i=0;i<n;i++){bx('concrete',x0+TH,mid-.04,S_A+i*run,S_A+(i+1)*run,0,(i+1)*rise,0xb9b5ac);bx('gloss',x0+TH,mid-.04,S_A+i*run-.01,S_A+i*run+.05,(i+1)*rise-.03,(i+1)*rise+.006,0x2b2f36);const y=MIDY+(i+1)*rise;bx('concrete',mid+.04,x1-TH,S_B-(i+1)*run,S_B-i*run,y-.28,y,0xb9b5ac);bx('gloss',mid+.04,x1-TH,S_B-i*run-.05,S_B-i*run+.01,y-.03,y+.006,0x2b2f36);}
  bx('vct',x0+TH,x1-TH,S_B,S_D-TH,MIDY-.16,MIDY,0xffffff);
  // closed-in space under the upper flight
  const za=dz(S_A),zb=dz(S_B),X=mid+.03;bx('roomWall',mid,x1,S_A-.02,S_A+.1,0,FH-.1,0xe6e3da);quad('plain',s.s>0?[[X,0,za],[X,0,zb],[X,MIDY-.1,zb],[X,FH-.1,za]]:[[X,0,zb],[X,0,za],[X,FH-.1,za],[X,MIDY-.1,zb]],[-1,0,0],[[0,0],[1,0],[1,1],[0,1]],0xd9d5ca,ROOM.stA,0);quad('plain',[[X-.06,0,za],[X-.06,0,zb],[X-.06,MIDY-.1,zb],[X-.06,FH-.1,za]].reverse(),[-1,0,0],[[0,0],[1,0],[1,1],[0,1]],0xd9d5ca,ROOM.stA,0);
  const R=0x1d1d20;for(const h of [.5,.95]){bar('gloss',mid-.06,h,za,mid-.06,MIDY+h,zb,.045,R);bar('gloss',mid+.1,FH+h,za,mid+.1,MIDY+h,zb,.045,R);bar('gloss',x0+TH+.07,.9,za,x0+TH+.07,MIDY+.9,zb,.045,R);}
  for(let i=0;i<=5;i++){const k=i/5,z=za+(zb-za)*k;bar('gloss',mid-.06,MIDY*k,z,mid-.06,MIDY*k+.95,z,.03,R);bar('gloss',mid+.1,FH-MIDY*k,z,mid+.1,FH-MIDY*k+.95,z,.03,R);}
  for(let i=0;i<=8;i++)bar('gloss',x0+TH+i*(2.5-TH)/8,FH,za,x0+TH+i*(2.5-TH)/8,FH+1,za,.028,R);bar('gloss',x0+TH,FH+1,za,mid,FH+1,za,.05,R);
  const so=(u,xa,xb,d0,d1,see)=>{const a=dz(d0)+u*OFF,b=dz(d1)+u*OFF;solid(xa,Math.min(a,b),xb,Math.max(a,b),see);};so(0,mid-.05,x1,S_A,S_B,1);so(1,x0,mid+.12,S_A-.03,S_B);solids[solids.length-1].wall=1;
  sign((x0+x1)/2,2.5+FH/2,dz(S_D-.2),1.6,.5,s.s>0?PI:0,label('KEEP RIGHT\nNO RUNNING','#1c1c1f','#fff',.8));}

/* ---------- lockers ---------- */
const hideSpots=[],lockerSpots=[];
function lockers(f,ax,p,sd,a,b,col){const zo=f*OFF,gaps=doors.filter(d=>d.ax===ax&&isUp(d.z)===!!f&&Math.abs((ax==='x'?realZ(d.z):d.x)-p)<.1).map(d=>ax==='x'?d.x:realZ(d.z)).filter(q=>q>a-1&&q<b+1).sort((m,n)=>m-n);
  let c=a;for(const g of [...gaps,b+1.85]){const len=Math.floor((g-1.85-c)/.45)*.45;if(len>=.9){const q0=p+(sd>0?TH:-TH-.4)+(ax==='x'?zo:0),q1=q0+.4,o=ax==='x'?0:zo,F=ax==='x'?(sd>0?'S':'N'):(sd>0?'E':'W');
    const put=(s,e,k)=>{ax==='x'?box('locker',s,.1,q0,e,2,q1,k,F+'EW'):box('locker',q0,.1,s+o,q1,2,e+o,k,F+'NS');ax==='x'?box('plain',s,0,q0+.02,e,.1,q1-.02,0x1b1d21,F):box('plain',q0+.02,0,s+o,q1-.02,.1,e+o,0x1b1d21,F);
      // sloped top
      const yo=f*FH,w0=ax==='x'?realZ(sd>0?q0:q1):(sd>0?q0:q1),w1=ax==='x'?realZ(sd>0?q1:q0):(sd>0?q1:q0),V=ax==='x'?[[s,2.18+yo,w0],[e,2.18+yo,w0],[e,2+yo,w1],[s,2+yo,w1]]:[[w0,2.18+yo,s],[w0,2.18+yo,e],[w1,2+yo,e],[w1,2+yo,s]],cr=(V[1][0]-V[0][0])*(V[3][2]-V[0][2])-(V[1][2]-V[0][2])*(V[3][0]-V[0][0]);quad('gloss',cr>0?[V[1],V[0],V[3],V[2]]:V,[0,1,0],[[0,0],[1,0],[1,1],[0,1]],k,inRoom(ax==='x'?(s+e)/2:p+sd,ax==='x'?p+sd+zo:(s+e)/2+zo),f);};
    const face=p+sd*(TH+.4+.45),ry=ax==='x'?(sd>0?0:PI):(sd>0?PI/2:-PI/2);
    if(len>4){const h=c+Math.floor(len/.9)*.45;put(c,h,col);put(h,h+.45,0xf0ece0);put(h+.45,c+len,col);hideSpots.push(ax==='x'?{x:h+.22,z:face+zo,ry,kind:'locker',ix:h+.22,iz:p+sd*.4+zo}:{x:face,z:h+.22+zo,ry,kind:'locker',ix:p+sd*.4,iz:h+.22+zo});}else put(c,c+len,col);
    for(let s=c+.5;s<c+len;s+=1.35)lockerSpots.push(ax==='x'?{x:s,z:face+zo,ry:ry+PI}:{x:face,z:s+zo,ry:ry+PI});
    ax==='x'?solid(c,q0,c+len,q1):solid(q0,c+o,q1,c+len+o);}c=g+1.85;}}
for(const f of [0,1]){const A=f?0x8d9299:0xb3202a,B=f?0x8d9299:0xb3202a;lockers(f,'x',-15,1,-29.2,29.2,A);lockers(f,'x',-10,-1,-24.2,-8,A);lockers(f,'x',10,1,-24.2,-8,B);lockers(f,'x',15,-1,-29.2,f?29.2:-3.2,B);if(!f)lockers(f,'x',15,-1,3.2,29.2,B);lockers(f,'z',-30,1,f?-9.2:-4,9.2,A);lockers(f,'z',30,-1,f?-9.2:-4,9.2,B);lockers(f,'z',-25,-1,-5.5,5.5,A);}

/* ---------- classrooms ---------- */
const BOARD={101:'Essay due Friday\n"show, don\'t tell"',102:'3x + 7 = 22\nx = ?',lab:'H₂O  CO₂  NaCl\nGoggles ON',104:'¡Hola, clase!\nyo soy · tú eres',105:'1776 · 1787 · 1861\nCh. 9 quiz soon',106:'7 continents\n5 oceans',107:'Sleep 9 hours\nDrink water',music:'Concert B♭ scale\nBars 12 to 28',art:'Draw a hand\n(all 5 fingers)',thea:'ACT TWO\nplaces, please',shop:'Measure twice\ncut once',201:'Thesis statement:\nwhat are you arguing?',202:'y = mx + b\nslope = rise / run',203:'Cell: nucleus,\nmembrane, mitochondria',204:'Bonjour!\nje suis · tu es',205:'3 branches:\nname them',206:'Read ch. 4\n20 minutes',207:'a² + b² = c²',208:'WHO WHAT WHEN\nWHERE WHY',209:'Igneous\nSedimentary',210:'Claim. Evidence.\nReasoning.',lib:'QUIET PLEASE\nthank you',stem:'Robot build day\nteams of 3',comp:'while (awake) {\n  code(); }',choir:'Warm up:\ndo re mi fa so'};
const teacherSpots=[];
for(const r of ROOMS)if(r.cls){zone=r.id;
  const ns=r.dir==='N'||r.dir==='S',W=ns?r.x1-r.x0:r.z1-r.z0,D=ns?r.z1-r.z0:r.x1-r.x0,F=frame(r.dir==='E'?r.x1:r.dir==='W'?r.x0:r.cx,r.dir==='S'?r.z1:r.dir==='N'?r.z0:r.cz,r.dir),id=r.id,ry=F.ry,{b,s,at}=F;
  const drama=id==='thea',wide=['lab','comp','art','203','209','stem','shop'].includes(id),chairs=id==='music'||id==='choir'||drama,bw=Math.min(4.8,W-6);
  // whiteboard over the front windows, screen, flag, clock, teacher's desk
  if(drama){b('gloss',0,1.6,0,W-.4,.7,2.9,0x5b4330);b('plain',0,.35,.7,W-.4,2.7,.12,0x6f1d1f);for(let u=-W/2+.6;u<W/2-.4;u+=.55)b('plain',u,.46,.7,.28,2.7,.16,0x841f22);s(0,1.6,W-.4,2.9);}
  else{b('metal',0,.2,.82,bw+.12,1.36,.05,ALU);F.sign(0,.24,1.5,bw,1.24,(g,w,h)=>{g.fillStyle='#f6f8f8';g.fillRect(0,0,w,h);g.fillStyle='rgba(120,130,140,.1)';for(let i=0;i<9;i++)g.fillRect(rnd(w),rnd(h),rnd(40,160),rnd(8,26));g.fillStyle=pick(['#1d3766','#8c2420','#1f5a3a','#22252b']);g.textAlign='center';const l=BOARD[id].split('\n');g.font='600 34px "Segoe Print","Comic Sans MS",cursive';l.forEach((t,i)=>g.fillText(t,w/2,h*.45+i*46,w*.92));});b('metal',0,.3,.8,bw*.6,.03,.12,0xb9bec4);
    b('plain',0,2.4,WALL_H-.42,.4,.16,.34,0xe9eaea);bar('plain',...(()=>{const [x,z]=at(0,2.4);return[x,WALL_H-.28,z,x,WALL_H,z];})(),.04,0xd0d2d2);}
  const tu=W*.31,tv=drama?3.9:2.1;if(!drama){b('gloss',tu,tv,.72,1.6,.04,.75,0xa5784a);b('plain',tu,tv+.3,.1,1.5,.62,.03,0x8a6238);for(const q of [-.72,.72])b('plain',tu+q,tv,0,.05,.72,.68,0x6e7580);s(tu,tv,1.6,.75);b('gloss',tu-.3,tv-.1,.86,.52,.32,.03,0x14161a);b('gloss',tu-.3,tv-.1,.76,.18,.1,.12,0x14161a);b('plain',tu+.45,tv,.76,.22,.09,.3,0xb9b3a4);F.c('gloss',tu+.1,tv+.2,.76,.04,.045,.1,0xb23a34,8);b('plain',tu,tv-.8,.45,.46,.06,.46,0x22262e);b('plain',tu,tv-1.02,.5,.46,.55,.06,0x22262e);}
  {const u=-W/2+.35;F.bar('gloss',u,.3,1.75,u,.75,2.35,.025,0x8a6238);const [x,z]=at(u+.02,.55);b('plain',u,.58,1.62,.03,.5,.42,0xb23a34);b('plain',u-.004,.5,1.9,.034,.22,.18,0x22375c);for(let i=0;i<3;i++)b('plain',u,.58,1.68+i*.15,.036,.06,.42,0xe9e6de);}
  F.sign(W/2-.7,.19,2.75,.34,.34,(g,w,h)=>{g.fillStyle='#e9e6de';g.fillRect(0,0,w,h);g.fillStyle='#22252b';g.beginPath();g.arc(w/2,h/2,w*.47,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(w/2,h/2,w*.41,0,7);g.fill();g.strokeStyle='#111';g.lineWidth=3;g.beginPath();g.moveTo(w/2,h/2);g.lineTo(w/2,h*.2);g.moveTo(w/2,h/2);g.lineTo(w*.68,h*.6);g.stroke();},150);
  {const [x,z]=at(-.6,drama?4:1.55);teacherSpots.push({room:r,x,z,ry:ry+PI});}
  const cols=Math.min(5,Math.floor((W-1.9)/2.3)),rows=Math.min(5,Math.floor((D-6.2)/1.95)+1),v00=drama?6:4.2;
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const u=(i-(cols-1)/2)*2.35,v=v00+j*1.95,[sx,sz]=at(u,v+.7);if(v+1.2>D-.5)continue;
    if(drama){b('plain',u,v+.75,.4,.56,.1,.5,0x7a2426);b('plain',u,v+1.02,.4,.56,.62,.1,0x7a2426);for(const q of [-.31,.31]){b('gloss',u+q,v+.8,.28,.05,.36,.5,0x1d1f24);b('plain',u+q,v+.85,0,.05,.3,.1,0x1d1f24);}}
    else{if(chairs){F.c('gloss',u,v+.02,0,.14,.02,.03,0x17191d,8);F.c('gloss',u,v+.02,.03,.014,.014,1,0x17191d,6);b('gloss',u,v+.02,1.0,.46,.34,.02,0x17191d);b('plain',u,v+.035,1.04,.4,.27,.02,0xf3f1ea);}
      else{const w=wide?1.5:.72,top=id==='lab'||id==='203'||id==='209'?0x24272d:id==='art'||id==='shop'?0xb98d5a:0xc9b492;b('gloss',u,v,.7,w,.035,.52,top);b('gloss',u,v,.69,w+.02,.012,.54,0x2b2f36);for(const q of [-1,1])for(const e of [-.2,.2])b('metal',u+q*(w/2-.06),v+e,0,.03,.7,.03,0x8d949b);if(!wide)b('metal',u,v+.02,.5,w-.12,.02,.4,0x7b8289);s(u,v,w,.52);
        if(id==='comp'){b('gloss',u,v-.1,.86,.56,.34,.025,0x14161a);b('lamp',u,v-.085,.88,.52,.3,.004,0x5f8fc0);b('gloss',u,v-.1,.735,.2,.13,.14,0x14161a);b('gloss',u,v+.14,.735,.42,.02,.13,0x1d1f24);}
        else if(top===0x24272d){F.c('glass',u+.42,v,.735,.05,.035,.16,[0x9fd8cf,0xe0b09f,0xc0b2e0][(i+j)%3],8);b('gloss',u-.48,v-.05,.735,.15,.05,.2,0xd8dadb);bar('gloss',...(()=>{const [x,z]=at(u-.48,v-.05);return[x,.78,z,x,1.05,z];})(),.06,0xd8dadb);F.c('metal',u-.1,v-.14,.735,.03,.03,.16,0xa7adb3,6);}
        else if(id==='art'){b('plain',u,v,.737,.5,.006,.36,0xf7f5ee);F.c('gloss',u+.5,v-.05,.735,.045,.05,.11,[0x3f7fc4,0xd9d5ca,0x8c2420][(i+j)%3],8);}
        else if(id==='stem'||id==='shop'){b('gloss',u+.3,v,.737,.3,.1,.22,[0x3c6ea5,0x4a4f58,0xb23a34][(i+j)%3]);for(const q of [-.14,.14])F.c('gloss',u+.3+q,v+.12,.737,.05,.05,.03,0x17191d,8);}
        else if((i*3+j)%4){b('plain',u-.14,v,.737,.21,.025,.28,[0x8c2420,0x2f5f94,0x3f7a4f,0x3a3f4a][(i+j)%4]);if((i+j)%2)b('plain',u+.14,v+.02,.737,.2,.004,.27,0xf7f5ee);}}
      const cc=id==='lib'?0xd9722e:r.f?0x9c2026:0x2b2e33;b('gloss',u,v+.76,.43,.42,.03,.4,cc);b('gloss',u,v+.96,.6,.42,.3,.03,cc);for(const a of [-.17,.17]){b('metal',u+a,v+.6,0,.022,.43,.022,0xa3a9af);b('metal',u+a,v+.95,0,.022,.8,.022,0xa3a9af);}}
    r.seats.push({x:sx,z:sz,ry,room:r});}
  if(id==='lib')for(const q of [-1,1])for(let k=0;k<3;k++){const v=5.2+k*4.2;b('books',q*(W/2-.36),v,0,.42,2.1,3.3,0xffffff);s(q*(W/2-.36),v,.42,3.3,1);}
  else if(!drama){const q=id==='105'||id==='205'?1:-1,v=D*.6;b('books',q*(W/2-.36),v,0,.38,1.05,2,0xffffff,'NSEW');b('gloss',q*(W/2-.36),v,1.05,.42,.04,2.04,0x8a6238);s(q*(W/2-.36),v,.42,2);}
  // posters and a cork board on the side walls
  const side=(q,v,y,w,h,dr)=>{const [x,z]=at(q*(W/2-TH-.02),v);sign(x,y,z,w,h,ns?(r.dir==='N'?(q>0?PI/2:-PI/2)*(1):(q>0?-PI/2:PI/2)):(r.dir==='W'?(q>0?0:PI):(q>0?PI:0)),dr);};
  const PS=[['STUDY HARD','#a3191f','#fff'],['MISTAKES ARE\nPROOF YOU\nARE TRYING','#e9d9a8','#33302a'],['ASK\nQUESTIONS','#3f7a4f','#fff'],['LISTEN\nFIRST','#8c2420','#fff'],['THINK\nTWICE','#b3202a','#fff']];
  for(const q of [-1,1]){const p=pick(PS);side(q,D*.36,1.8,.62,.86,label(p[0],p[1],p[2],.5));side(q,D*.86,1.75,1.7,1,(g,w,h)=>{g.fillStyle='#b08a5c';g.fillRect(0,0,w,h);speck(g,w,h,900,['#a07b4e','#bd9869'],3);g.strokeStyle='#6f5034';g.lineWidth=7;g.strokeRect(0,0,w,h);for(let i=0;i<9;i++){g.save();g.translate(14+(i%5)*w*.19,12+(i/5|0)*h*.46);g.rotate(rnd(-.06,.06));g.fillStyle=pick(['#fff','#fdf3c4','#d8e8f4','#f6d9d4']);g.fillRect(0,0,w*.15,h*.36);g.fillStyle='rgba(40,50,70,.55)';for(let k=0;k<5;k++)g.fillRect(4,6+k*7,w*.15-8-rnd(8),2);g.restore();}});}
}
zone=null;

/* ---------- gym ---------- */
zone='gym';const lines=tex(680,1040,(g,w,h)=>{g.strokeStyle='#f6f4ee';g.lineWidth=5;g.strokeRect(30,20,w-60,h-40);g.beginPath();g.moveTo(30,h/2);g.lineTo(w-30,h/2);g.stroke();g.fillStyle='#a3191f';g.beginPath();g.arc(w/2,h/2,82,0,7);g.fill();g.stroke();for(const s of [0,1]){g.save();if(s){g.translate(w,h);g.rotate(PI);}g.fillStyle='rgba(163,25,31,.85)';g.fillRect(w/2-82,20,164,230);g.strokeRect(w/2-82,20,164,230);g.beginPath();g.arc(w/2,250,82,0,PI);g.stroke();g.beginPath();g.arc(w/2,76,262,.1,PI-.1);g.stroke();g.restore();}g.fillStyle='#1c1c1f';g.font='700 104px "Bahnschrift",sans-serif';g.textAlign='center';g.textBaseline='middle';paw(g,w/2,h/2,52,'#1a1a1c','#fff');});
const court=new T.Mesh(new T.PlaneGeometry(16,24.5).rotateX(-PI/2),new T.MeshStandardMaterial({map:lines,transparent:true,depthWrite:false,roughness:.3}));court.position.set(-39,.012,-16);court.receiveShadow=true;scene.add(court);
for(const s of [-1,1]){const z=-16+s*11.2;cbox('glass',-39,2.75,z,1.8,1.05,.04,0xffffff);for(const [a,b,w,h] of [[0,2.73,1.86,.05],[0,3.8,1.86,.05]])cbox('gloss',-39+a,b,z,w,h,.06,0xe9e9e6);for(const q of [-.92,.92])cbox('gloss',-39+q,2.73,z,.05,1.1,.06,0xe9e9e6);cbox('gloss',-39,2.98,z-s*.03,.6,.04,.03,0xb23a34);
  for(let i=0;i<14;i++){const a=i/14*6.283,b=(i+1)/14*6.283;bar('gloss',-39+Math.sin(a)*.23,3.03,z-s*.3+Math.cos(a)*.23,-39+Math.sin(b)*.23,3.03,z-s*.3+Math.cos(b)*.23,.028,0xd9622b);if(i%2)bar('plain',-39+Math.sin(a)*.23,3.02,z-s*.3+Math.cos(a)*.23,-39+Math.sin(a)*.13,2.6,z-s*.3+Math.cos(a)*.13,.012,0xf4f4f0);}bar('gloss',-39,3.4,z+s*.05,-39,5.6,z+s*1.55,.12,0x2a2a2d);}
for(let i=0;i<6;i++){box('gloss',-49.85,.36*i+.28,-25,-49.85+.62*(6-i),.36*(i+1),-7,0xb98450,'UE');box('plain',-49.85,0,-25,-49.85+.62*(6-i)-.06,.36*i+.28,-7,0x22262e,'E');}solid(-50,-25,-46.1,-7);
for(const [x,t] of [[-46,'VOLLEYBALL\nCHAMPIONS'],[-42,'TRACK\n1ST PLACE'],[-36,'BASKETBALL\nCHAMPIONS'],[-32.6,'WRESTLING']])sign(x,5.9,-3.2,1.5,2.1,PI,(g,w,h)=>{g.fillStyle='#a3191f';g.fillRect(0,0,w,h);g.fillStyle='#1c1c1f';g.fillRect(0,h*.82,w,h*.05);label(t,'rgba(0,0,0,0)','#fff',.3)(g,w,h);});
sign(-30.2,4.6,-20,6,1.3,-PI/2,label('HOME OF THE WILDCATS','#a3191f','#fff',.7));for(let z=-27;z<-4;z+=3)if(Math.abs(z+12.5)>2&&Math.abs(z+6)>2&&z!==-12)box('plain',-30.28,.2,z-1.4,-30.16,2.1,z+1.4,0xa3191f,'W');
sign(-30.2,6.2,-12,2.6,1.1,-PI/2,(g,w,h)=>{g.fillStyle='#111317';g.fillRect(0,0,w,h);g.font='700 52px Consolas,monospace';g.textAlign='center';g.fillStyle='#ff5a3c';g.fillText('00   00',w/2,h*.8);g.fillStyle='#ffd23f';g.fillText('8:00',w/2,h*.42);});
const CONES=[[-45,-26],[-32.5,-26],[-32.5,-5.2],[-45,-5.2]];for(const [x,z] of CONES){cbox('gloss',x,0,z,.36,.03,.36,0xd9622b);cyl('gloss',x,.03,z,.14,.03,.48,0xe8692b,10);cyl('gloss',x,.2,z,.108,.082,.12,0xf4f4f0,10,false);}
teacherSpots.push({room:ROOM.gym,x:-39,z:-16,ry:0,staff:'coach',turn:1});

/* ---------- cafeteria ---------- */
zone='cafe';{const r=ROOM.cafe;for(const x of [36.7,44.6])for(const z of [-22.4,-18.9,-15.4,-11.9,-8.4]){cbox('gloss',x,.71,z,6,.045,.76,0xdedad0);cbox('gloss',x,.7,z,6.04,.03,.8,0xa3191f);for(const q of [-2.2,0,2.2]){cbox('metal',x+q,.05,z,.06,.66,.5,0x8d949b);cbox('metal',x+q,.02,z,.06,.05,1.5,0x8d949b);}solid(x-3,z-.4,x+3,z+.4);
   for(const s of [-1,1])for(const q of [-2.4,-.8,.8,2.4]){cyl('gloss',x+q,.4,z+s*.74,.17,.17,.05,0x2b2e33,12);cyl('metal',x+q,.06,z+s*.74,.025,.025,.35,0x8d949b,6,false);r.seats.push({x:x+q,z:z+s*.74,ry:s>0?PI:0,room:r});if(Math.random()<.35){cbox('gloss',x+q,.757,z+s*.18,.38,.02,.27,pick([0x8c2420,0xa3191f,0x4a4f58]));cbox('gloss',x+q-.08,.777,z+s*.18,.12,.03,.1,0xc98a3a);cbox('plain',x+q+.1,.777,z+s*.2,.07,.1,.07,0xf1efe8);}}}
 cbox('metal',40.5,0,-26.4,13,.9,.9,0xb9bec4);cbox('metal',40.5,.9,-26.4,13.1,.04,1.1,0xd3d7da);solid(34,-26.95,47,-25.8);for(let i=0;i<6;i++){cbox('gloss',35.4+i*2,.94,-26.4,1.3,.05,.6,[0xc78f3a,0x8f4526,0x4f7f3c,0xd9c9a2,0x9c2f26,0x6f4a2b][i]);cbox('glass',35.4+i*2,1.2,-26.05,1.8,.5,.02,0xffffff);}bar('metal',34.2,1.7,-26.05,46.8,1.7,-26.05,.04,0xb9bec4);
 for(const [i,t] of ['TODAY\nMystery nuggets','SIDES\nCorn · Apple','DRINKS\nMilk · Water'].entries())sign(36.5+i*4,2.7,-28.8,3.2,1.1,0,(g,w,h)=>{g.fillStyle='#14161a';g.fillRect(0,0,w,h);label(t,'rgba(0,0,0,0)','#ffe0a8',.66)(g,w,h);});
 for(const z of [-25,-4.2]){cyl('gloss',49.2,0,z,.3,.34,.95,0x4a4f58,12);solid(48.9,z-.35,49.6,z+.35);}cbox('gloss',31,0,-27.6,.9,1.9,.8,0x8c2420);sign(31,1.2,-27.17,.8,1.3,0,label('COLD\nDRINKS','#b5302a','#fff',.6));solid(30.5,-28,31.5,-27.1);
 teacherSpots.push({room:r,x:40.5,z:-27.7,ry:0,staff:'lunch'});}

/* ---------- service rooms ---------- */
for(const [id,zo] of [['wc',0],['wc2',OFF]]){zone=id;for(let i=0;i<3;i++){const z=-8.2+i*1.5+zo;box('gloss',-9.85,.2,z-.75,-8.1,2,z-.71,0x6f8a94);box('gloss',-8.16,.2,z-.75,-8.1,2,z-.3,0x6f8a94);cbox('gloss',-9.2,0,z,.5,.4,.36,0xf4f4f2);cbox('gloss',-9.62,.36,z,.18,.42,.42,0xf4f4f2);solid(-9.85,z-.78,-8.1,z-.68);hideSpots.push({x:-7.7,z,ry:PI/2,kind:'stall',ix:-8.5,iz:z});}
 box('gloss',-9.85,.2,-4.45+zo,-8.1,2,-4.41+zo,0x6f8a94);solid(-9.85,-4.48+zo,-8.1,-4.38+zo);cbox('gloss',-2.98,.78,-6.5+zo,.55,.06,3.4,0xd3d0c8);for(const z of [-7.6,-6.5,-5.4]){cbox('gloss',-2.98,.8,z+zo,.36,.045,.46,0xf7f7f5);bar('metal',-2.75,.84,z+zo,-2.75,1.02,z+zo,.03,0xc9ced4);bar('metal',-2.75,1.02,z+zo,-2.9,1.02,z+zo,.03,0xc9ced4);}box('metal',-2.68,1.15,-8.1+zo,-2.65,2.1,-4.9+zo,0xcfd9de,'W');solid(-3.25,-8.2+zo,-2.6,-4.8+zo);}
zone='jan';for(const z of [2.2,8]){for(const y of [.1,.75,1.4,2])cbox('metal',-9.5,y,z,.6,.04,1.8,0x8d949b);for(const q of [-.88,.88])cbox('metal',-9.5,0,z+q,.6,2.04,.04,0x6e757c);for(let i=0;i<9;i++)cbox('gloss',-9.5,.14+(i%3)*.65,z-.65+(i/3|0)*.62,.3,.3,.3,pick([0x3c6ea5,0xb5ab98,0xd9a93a,0x8c2420]));solid(-9.85,z-.9,-9.2,z+.9,1);}cbox('gloss',-7,.06,1.2,.42,.4,.5,0xd9a93a);bar('gloss',-7,.4,1.2,-6.8,1.5,1.0,.035,0xa9713f);
zone='serv';for(const x of [-8.6,-6.4,-4.2]){cbox('gloss',x,0,4.6+OFF,.8,2.1,1.1,0x15171b);for(let i=0;i<14;i++)cbox('lamp',x-.3+(i*7%13)*.045,.3+i*.12,4.04+OFF,.03,.02,.01,i%4?0x3cff7a:0xffb03c,'N');solid(x-.4,4.05+OFF,x+.4,5.15+OFF,1);}
zone='nurse';cbox('gloss',-7,0,27.8,2.6,.8,1,0xa9845a);solid(-8.3,27.3,-5.7,28.3);for(let i=0;i<9;i++)cbox('plain',-7.95+i*.23,.78,27.5+(i%3)*.26,.4,.14,.32,[0xb23a34,0x3c6ea5,0x4f8a5b,0xd9a93a,0x6f5aa0][i%5]);sign(-7,2.4,28.8,3,.6,PI,label('LOST & FOUND','#b3202a','#fff',.7));
for(const z of [19,22.6]){cbox('metal',-9.9,.3,z,.9,.08,2,0x9aa1a8);cbox('plain',-9.9,.38,z,.86,.16,1.94,0xdfe9ea);cbox('plain',-9.9,.54,z-.75,.6,.09,.34,0xffffff);solid(-10.4,z-1,-9.4,z+1);}cbox('gloss',-3,0,24.5,.5,1.8,1.2,0xe9ecee);sign(-3.27,1.3,24.5,.5,.5,-PI/2,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#b3261e';g.fillRect(w*.38,h*.1,w*.24,h*.8);g.fillRect(w*.1,h*.38,w*.8,h*.24);});solid(-3.3,23.9,-2.7,25.1);
zone='office';cbox('gloss',6,0,21,4,1.02,.12,0x8a6238);cbox('gloss',6,1.02,21,4.1,.05,.7,0xd3cdbf);solid(4,20.7,8,21.3);box('roomWall',9.4,0,21.9,9.6,WALL_H,26.2,0xe5dccd);solid(9.4,21.9,9.6,26.2,1);box('roomWall',9.4,0,21.8,12.6,WALL_H,22,0xe5dccd);solid(9.4,21.8,12.6,22,1);
cbox('gloss',12.3,.74,25.4,2,.05,1,0x4f3220);cbox('gloss',12.3,.05,25.8,1.9,.7,.05,0x44291a);for(const q of [-.9,.9])cbox('gloss',12.3+q,0,25.4,.08,.75,.9,0x44291a);solid(11.3,24.9,13.3,25.9);cyl('gloss',11.8,.79,25.4,.04,.045,.11,0xb23a34,10);cbox('gloss',12.8,.9,25.4,.5,.32,.03,0x14161a);cbox('gloss',12.3,.45,26.9,.6,.1,.6,0x1d1f24);cbox('gloss',12.3,.55,27.2,.6,.8,.1,0x1d1f24);sign(12.3,2.5,28.8,2.2,.4,PI,label('PRINCIPAL GRIMSBY','#1c1c1f','#fff',.7));for(const x of [4.6,5.5,6.4]){cbox('plain',x,.4,16.2,.55,.07,.5,0xa3191f);cbox('plain',x,.47,15.95,.55,.45,.06,0xa3191f);for(const q of [-.22,.22])cbox('metal',x+q,0,16.2,.03,.42,.42,0x6e757c);}solid(4.3,15.8,6.7,16.5);
teacherSpots.push({room:ROOM.office,x:6,z:22.1,ry:PI,staff:'secretary',turn:1});
zone='lounge';cbox('plain',17.4,0,28.2,3,.42,.9,0x6b4a3d);cbox('plain',17.4,.42,28.55,3,.45,.25,0x6b4a3d);for(const q of [-1.45,1.45])cbox('plain',17.4+q,0,28.2,.2,.62,.95,0x61422f);solid(15.9,27.7,18.9,28.7);cyl('gloss',20,.7,21.5,.8,.8,.05,0xc9b492,20);cyl('metal',20,0,21.5,.06,.06,.7,0x6e757c,8,false);solid(19.4,20.9,20.6,22.1);for(const [a,b] of [[0,-1.2],[0,1.2]])cbox('gloss',20+a,.43,21.5+b,.42,.05,.42,0xa3191f);
cbox('gloss',24.3,0,26,.9,1.05,1.3,0xd8d9d6);cbox('gloss',24.3,1.05,26,.9,.1,1.3,0x3a3f47);cbox('lamp',23.95,1.15,25.6,.12,.02,.2,0x4fd07a);solid(23.8,25.3,24.8,26.7);cbox('gloss',24.5,0,18.6,.7,.9,2.4,0x9b9488);cbox('gloss',24.5,.9,18.6,.74,.04,2.44,0xd3cdbf);cbox('gloss',24.5,.94,18.2,.3,.36,.3,0x17191d);cbox('gloss',24.5,0,16.4,.75,1.85,.8,0xe4e6e7);solid(24.1,15.9,24.9,19.9);
teacherSpots.push({room:ROOM.lounge,x:20.4,z:23.8,ry:PI/2,staff:'lounge',turn:1});zone=null;

/* ---------- hallway details ---------- */
cbox('gloss',-2.12,0,-5,.42,.75,3,0x5f4128);box('glass',-2.33,.75,-6.5,-1.92,2.15,-3.5,0xffffff,'ENS');for(const y of [.75,1.4,2.15])cbox('metal',-2.12,y,-5,.42,.03,3,0x9aa1a8);solid(-2.35,-6.5,-1.85,-3.5);
for(const [z,y,h] of [[-6.2,.78,.42],[-5.7,.78,.3],[-4,.78,.46],[-6,1.43,.36],[-4.9,1.43,.44],[-3.9,1.43,.3]]){cbox('gloss',-2.12,y,z,.14,.08,.14,0x2b1d12);cyl('metal',-2.12,y+.08,z,.02,.03,h*.5,0xc9a24a,8);cyl('metal',-2.12,y+.08+h*.5,z,.03,.09,h*.4,0xd9b254,12);}
function fountain(x,z,dir){const F=frame(x,z,dir);F.b('metal',0,.35,.62,.44,.34,.36,0xb9bec4);F.b('metal',.5,.35,.82,.44,.34,.36,0xb9bec4);F.b('gloss',.5,.24,1.16,.4,.5,.16,0x3a3f47);F.b('lamp',.5,.33,1.5,.12,.04,.005,0x5fd08a);F.b('metal',.25,.2,.5,1.1,1.25,.03,0xa7adb3);}
function extinguisher(x,z,dir){const F=frame(x,z,dir);F.b('gloss',0,.2,.95,.3,.66,.1,0xd8d9d6);F.b('glass',0,.26,.98,.25,.6,.01,0xffffff);F.c('gloss',0,.22,1.02,.065,.065,.4,0xb3261e,10);}
function cork(x,z,dir,w,t){const F=frame(x,z,dir);F.sign(0,.17,1.65,w,1.15,(g,W,H)=>{g.fillStyle='#b08a5c';g.fillRect(0,0,W,H);speck(g,W,H,1500,['#a07b4e','#bd9869'],3);g.strokeStyle='#8d949b';g.lineWidth=8;g.strokeRect(0,0,W,H);g.fillStyle='#a3191f';g.fillRect(12,10,W-24,H*.2);g.fillStyle='#fff';g.font=`700 ${H*.15}px Bahnschrift,sans-serif`;g.textAlign='center';g.fillText(t,W/2,H*.17+6);for(let i=0;i<12;i++){g.save();g.translate(16+(i%6)*W*.16,H*.28+(i/6|0)*H*.35);g.rotate(rnd(-.06,.06));g.fillStyle=pick(['#fff','#fdf3c4','#d8e8f4','#f6d9d4','#dff0d8']);g.fillRect(0,0,W*.13,H*.3);g.fillStyle='rgba(40,50,70,.6)';g.fillRect(4,5,W*.1,4);for(let k=0;k<4;k++)g.fillRect(4,14+k*6,W*.1*rnd(.6,1),2);g.restore();}});}
for(const zo of [0,OFF]){fountain(-4,-10+zo,'S');extinguisher(-16.5,10+zo,'N');extinguisher(28.5,-15+zo,'N');cork(-5,10+zo,'N',2.2,zo?'UPSTAIRS NEWS':'HALL NEWS');cork(-27.5,15+zo,'S',2.2,'CLUBS');fountain(-2.5,zo?-2:-1.4,'W');}
for(const [x,z,ry,t,bg,fg] of [[-29.82,-14.2,PI/2,'BE KIND\nIT\'S FREE','#b3202a','#fff'],[29.82,-14.2,-PI/2,'SCIENCE FAIR\nMARCH 12','#3f7a4f','#fff'],[2.32,23,-PI/2,'NO RUNNING\nIN THE HALLS','#8c2420','#fff'],[2.32,26,-PI/2,'WELCOME\nWILDCATS','#a3191f','#fff'],[-2.32,27,PI/2,'SMILE!\nYOU\'RE ON\nCAMERA','#1c1e23','#ffd23f'],[-29.82,-14.2+OFF,PI/2,'READ A BOOK\nTODAY','#e9d9a8','#33302a'],[29.82,-14.2+OFF,-PI/2,'SPRING\nMUSICAL','#5a3b68','#fff'],[-2.32,3+OFF,PI/2,'QUIET\nTESTING','#e9e6de','#8c2420']])sign(x,1.75,z,.8,1.1,ry,label(t,bg,fg,.42));
for(const [x,z,ry] of [[-10,-12.5,PI/2],[10,12.5,PI/2],[0,6,0],[-10,-12.5+OFF,PI/2],[10,12.5+OFF,PI/2]])sign(x,3.05,z,.42,.42,ry,(g,w,h)=>{g.fillStyle='#22252b';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.beginPath();g.arc(w/2,h/2,w*.44,0,7);g.fill();g.strokeStyle='#111';g.lineWidth=3;g.beginPath();g.moveTo(w/2,h/2);g.lineTo(w/2,h*.18);g.moveTo(w/2,h/2);g.lineTo(w*.7,h*.58);g.stroke();},130,1);
for(const [x,z] of [[-24.2,10.5],[24.4,-10.5],[-2,9.4],[-24.2,10.5+OFF],[24.4,-10.5+OFF]]){cyl('gloss',x,0,z,.24,.28,.85,0x3a3f47,12);cyl('plain',x,.85,z,.28,.2,.08,0x24272d,12);solid(x-.28,z-.28,x+.28,z+.28);}
box('carpet',-2.2,.0,25.5,2.2,.015,28.6,0x4a4f58,'U');

/* ---------- courtyard ---------- */
function tree(x,z,s=1){cyl('plain',x,0,z,.2*s,.11*s,2.6*s,0x5a4534,8,false);for(const [a,b,c] of [[.9,3.2,.3],[-.8,3.3,-.4],[.2,3.6,-.9],[-.3,3.5,.9]])bar('plain',x,2.2*s,z,x+a*s,b*s,z+c*s,.09*s,0x5a4534);
  const tint=pick([0xcfe0b4,0xb8d49c,0xdbe2b0]),R=inRoom(x,z);for(let i=0;i<26;i++){const a=rnd(6.283),t=rnd(1)**.6,e=rnd(-.5,1),r=1.75*s*t*Math.sqrt(1-e*e*.6),X=x+Math.sin(a)*r,Z=z+Math.cos(a)*r,Y=(3.7+e*1.35)*s,k=rnd(.75,1.2)*s,q=rnd(6.283),p=rnd(-.5,.5),u=new T.Vector3(Math.cos(q),0,-Math.sin(q)).multiplyScalar(k),v=new T.Vector3(Math.sin(q)*Math.sin(p),Math.cos(p),Math.cos(q)*Math.sin(p)).multiplyScalar(k),o=new T.Vector3(X,Y,Z),P=(m,n)=>o.clone().addScaledVector(u,m).addScaledVector(v,n).toArray(),N=new T.Vector3(X-x,(Y-3.3*s)*1.2+.6,Z-z).normalize().toArray();quad('leaf',[P(-1,-1),P(1,-1),P(1,1),P(-1,1)],N,[[0,0],[1,0],[1,1],[0,1]],tint,R,undefined);}}
for(const [x,z] of [[7,-6],[20.5,-6],[7,6],[20.5,6]]){tree(x,z,1.05);solid(x-.3,z-.3,x+.3,z+.3);for(let i=0;i<10;i++){const a=i/10*6.283,b=(i+1)/10*6.283;bar('concrete',x+Math.sin(a)*.9,.08,z+Math.cos(a)*.9,x+Math.sin(b)*.9,.08,z+Math.cos(b)*.9,.17,0xb9b4a8);}}
box('concrete',12.6,-.05,-10,14.9,.02,10,0xcfcabf,'U');box('concrete',2.5,-.05,-1.15,25,.021,1.15,0xcfcabf,'U');cyl('concrete',13.75,0,0,1.1,1.05,.5,0xc2bdb1,20);cyl('gloss',13.75,.5,0,.35,.3,.7,0x5a5f66,14);cyl('metal',13.75,1.2,0,.5,.5,.06,0x9a7b3d,24);solid(12.75,-1,14.75,1);
const bench=(x,z,rot)=>{const w=rot?.5:1.9,d=rot?1.9:.5;for(const q of [-.17,0,.17])cbox('gloss',x+(rot?q:0),.42,z+(rot?0:q),rot?.14:w,.05,rot?d:.14,0x8a5f38);for(const q of [-.75,.75])cbox('gloss',x+(rot?0:q),0,z+(rot?q:0),rot?.42:.06,.42,rot?.06:.42,0x2b2f36);solid(x-w/2,z-d/2,x+w/2,z+d/2);};
for(const [x,z] of [[10,-3.2],[17.5,-3.2],[10,3.2],[17.5,3.2]])bench(x,z);

/* ---------- grounds ---------- */
const ground=(m,x0,z0,x1,z1,y,c)=>{for(const q of [31,33])if(z0<q-.01&&z1>q+.01){ground(m,x0,z0,x1,q,y,c);ground(m,x0,q,x1,z1,y,c);return;}box(m,x0,y-.1,z0,x1,y,z1,c,'U');};
for(let i=0;i<8;i++)for(let j=0;j<8;j++){const x0=-160+i*40,z0=-140+j*35;if(x0>=-40&&x0<40&&z0>=-35&&z0<0)continue;ground('grass',x0,z0,x0+40,z0+35,-.06,0xe9ecd8);}
ground('concrete',-9,33,9,38,.0,0xd3cec3);ground('concrete',-52,36.5,52,38.2,.005,0xd3cec3);ground('concrete',50.1,-29,57,-2,0,0xd3cec3);ground('concrete',-38,-33,-30,-29.1,0,0xd3cec3);
ground('asphalt',-62,38.4,62,47,-.02,0xb5b5b8);ground('asphalt',-56,47,56,62,-.02,0xb5b5b8);box('concrete',-62,-.05,38.15,62,.1,38.4,0xbdb8ad);for(const x of [-30,30])ground('asphalt',x-4,62,x+4,70,-.02,0xb5b5b8);
ground('asphalt',-160,69,160,79,-.03,0xa9a9ad);ground('concrete',-160,66.6,160,68.6,-.01,0xcfcabf);ground('concrete',-160,79.4,160,81,-.01,0xcfcabf);for(let x=-158;x<158;x+=6)ground('plain',x,73.9,x+3,74.08,-.018,0xe0b63a);
for(let i=0;i<9;i++)ground('plain',-3.6+i*.9,38.5,-3.15+i*.9,46.9,-.008,0xe9e9e6);for(let i=0;i<26;i++){const x=-52+i*4.1;if(Math.abs(Math.abs(x)-30)<4.2)continue;ground('plain',x,56.6,x+.12,61.6,-.008,0xdededb);ground('plain',x,47.6,x+.12,52.4,-.008,0xdededb);}
ground('asphalt',8,-52,48,-34,-.02,0xbcbcc0);ground('grass',-62,-58,0,-34,-.05,0xd9e8c0);for(const [x0,z0,x1,z1] of [[-60,-57,-2,-56.88],[-60,-35.1,-2,-35],[-60,-57,-59.88,-35],[-2.1,-57,-2,-35],[-31.06,-57,-30.94,-35]])ground('plain',x0,z0,x1,z1,-.04,0xe9ecec);
for(const [a,b,c,d] of [[12,-50,28,-36],[30,-50,46,-36]])for(const [x0,z0,x1,z1] of [[a,b,c,b+.08],[a,d-.08,c,d],[a,b,a+.08,d],[c-.08,b,c,d],[a,(b+d)/2-.04,c,(b+d)/2+.04]])ground('plain',x0,z0,x1,z1,-.008,0xe0b63a);
for(const [x,z,s] of [[20,-50.6,1],[20,-35.4,-1],[38,-50.6,1],[38,-35.4,-1]]){cyl('metal',x,0,z,.07,.07,3.4,0x6e757c,8);cbox('gloss',x,2.75,z+s*.5,1.7,1,.05,0xe9e9e6);cbox('gloss',x,2.95,z+s*.54,.55,.4,.02,0xb23a34);bar('metal',x,3.3,z,x,3.3,z+s*.5,.08,0x6e757c);for(let i=0;i<10;i++){const a=i/10*6.283,b=(i+1)/10*6.283;bar('gloss',x+Math.sin(a)*.23,3.0,z+s*.8+Math.cos(a)*.23,x+Math.sin(b)*.23,3.0,z+s*.8+Math.cos(b)*.23,.03,0xd9622b);}solid(x-.12,z-.12,x+.12,z+.12);}
for(const x of [-58.5,-3.5]){for(const z of [-49.5,-42.5])bar('gloss',x,0,z,x,2.3,z,.09,0xf1f1ee);bar('gloss',x,2.3,-49.5,x,2.3,-42.5,.09,0xf1f1ee);solid(x-.1,-49.6,x+.1,-49.4);solid(x-.1,-42.6,x+.1,-42.4);}
for(const z of [-24,-19,-14]){cbox('gloss',54,.7,z,1.9,.06,.8,0x5f7a52);for(const q of [-.7,.7]){cbox('gloss',54,.42,z+q,1.9,.05,.28,0x5f7a52);}for(const q of [-.7,.7])cbox('metal',54+q,0,z,.08,.7,1.4,0x3a3f47);solid(53,z-.85,55,z+.85);}
/* ---------- Hadley's front: modelled from public photos of the entrance ---------- */
// Own quads in absolute heights, optionally turned half round (the gym entrance faces north).
let turn=null;const STONE=0xd8cbb4,CAPC=0x35302e,PANE=0x2b3943,RB=BRICK;
function quad3(mat,v,col){const q=turn?v.map(p=>[2*turn[0]-p[0],p[1],2*turn[1]-p[2]]):v,A=new T.Vector3(...q[0]),n=new T.Vector3(...q[1]).sub(A).cross(new T.Vector3(...q[3]).sub(A));if(n.lengthSq()<1e-9)n.copy(new T.Vector3(...q[1]).sub(A).cross(new T.Vector3(...q[2]).sub(A)));n.normalize();
  const [su,sv]=SCALE[mat]||[1,1],uv=v.map(p=>Math.abs(n.y)>.7?[p[0]/su,p[2]/su]:[(Math.abs(n.x)>.8?p[2]:p[0])/su,p[1]/sv]);absY=true;quad(mat,q,n.toArray(),uv,col,null,undefined);absY=false;}
function bx(m,x0,y0,z0,x1,y1,z1,c,only='NSEWU'){const F={S:[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]],N:[[x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]],E:[[x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]],W:[[x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]],U:[[x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]],D:[[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]]};for(const k of only)quad3(m,F[k],c);}
const bq=(m,x,y,z,w,h,d,c,o)=>bx(m,x-w/2,y,z-d/2,x+w/2,y+h,z+d/2,c,o);
const so=(x0,z0,x1,z1,see=1)=>{if(turn){[x0,x1]=[2*turn[0]-x1,2*turn[0]-x0];[z0,z1]=[2*turn[1]-z1,2*turn[1]-z0];}solid(x0,z0,x1,z1,see);};
// A facade panel between two plan points (left to right from the street), pushed out along its normal.
function panel(mat,x0,z0,x1,z1,y0,y1,col,off=0,u0=0,u1=1){const L=hyp(x1-x0,z1-z0),dx=(x1-x0)/L,dz=(z1-z0)/L,P=(t,y)=>[x0+dx*L*t-dz*off,y,z0+dz*L*t+dx*off];quad3(mat,[P(u0,y0),P(u1,y0),P(u1,y1),P(u0,y1)],col);}
function facade(x0,z0,x1,z1,top,wins){panel('brick',x0,z0,x1,z1,LOW,top,RB);panel('concrete',x0,z0,x1,z1,top-.2,top+.1,CAPC,.08);panel('concrete',x0,z0,x1,z1,.5,.76,STONE,.07);if(wins)panel('concrete',x0,z0,x1,z1,2.66,2.8,STONE,.05);const L=hyp(x1-x0,z1-z0);
  for(let i=0;i<wins;i++){const c=(i+.5)/wins,w=Math.min(1.05,L/wins*.36)/L,g=.035/L;panel('gloss',x0,z0,x1,z1,.94,2.62,0xf0eee8,.06,c-w-.07/L,c+w+.07/L);for(const s of [-1,1])for(const t of [0,1])panel('gloss',x0,z0,x1,z1,1.02+t*.79,1.75+t*.79,PANE,.075,s<0?c-w:c+g,s<0?c-g:c+w);}}
// Tall brick gable on two piers with a pale sign, grey soffit and glass set back inside.
function gable(cx,zf,wall,base,txt,half=3.4,eave=5,peak=8.7){const zi=zf-2.3,w=.95,ih=half-w,X=(s,a)=>cx+s*a,slope=(peak-eave)/half,B=(s,a,b)=>s<0?[cx-b,cx-a]:[cx+a,cx+b];
  for(const s of [-1,1]){const [p0,p1]=B(s,ih,half),flip=v=>s>0?v:v.slice().reverse();bx('brick',p0,base,zf-.9,p1,eave,zf,RB);so(p0,zf-.9,p1,zf);
    bx('brick',p0,base,wall,p1,eave,zf-.9,RB,s<0?'E':'W');bx('brick',p0,base,wall,p1,eave,zf-.9,RB,s<0?'W':'E');
    quad3('brick',flip([[X(s,half),eave,zf],[cx,peak,zf],[cx,peak-1.2,zf],[X(s,ih),eave-.1,zf]]),RB);
    quad3('roof',flip([[X(s,half+.14),eave-.08,zf+.12],[X(s,half+.14),eave-.08,wall],[cx,peak+.1,wall],[cx,peak+.1,zf+.12]]),0x6a6a6e);
    quad3('concrete',flip([[X(s,half+.14),eave-.28,zf+.12],[X(s,half+.14),eave-.05,zf+.12],[cx,peak+.14,zf+.12],[cx,peak-.1,zf+.12]]),CAPC);
    quad3('plain',flip([[X(s,ih),eave-.1,zf],[cx,peak-1.2,zf],[cx,peak-1.2,zi],[X(s,ih),eave-.1,zi]]),0xc9c8c6);bq('lamp',X(s,half-.47),3.6,zf+.07,.2,.3,.14,0xfff0cf);}
  quad3('gloss',[[cx-ih,3.5,zi],[cx+ih,3.5,zi],[cx+ih,eave-.1,zi],[cx-ih,eave-.1,zi]],PANE);quad3('gloss',[[cx-ih,eave-.1,zi],[cx+ih,eave-.1,zi],[cx,peak-1.2,zi],[cx,peak-1.2,zi]],PANE);
  for(const q of [-1.6,-.8,0,.8,1.6])bq('gloss',cx+q,3.5,zi+.05,.07,peak-1.2-Math.abs(q)*slope-3.5,.07,0x17181a);for(const y of [3.5,4.4,5.3])bq('gloss',cx,y,zi+.06,Math.min(ih,(peak-1.2-y)/slope)*2,.08,.07,0x17181a);
  bx('plain',cx-ih,3.44,wall,cx+ih,3.5,zi,0xb9b8b5,'D');bq('gloss',cx,3.3,zf-.38,ih*2,1.06,.2,0x9d9d99,'NSUD');absY=true;sign(turn?2*turn[0]-cx:cx,3.83,turn?2*turn[1]-(zf-.26):zf-.26,ih*2,1,turn?PI:0,(g,W,H)=>{g.fillStyle='#e9e9e4';g.fillRect(0,0,W,H);label(txt,'rgba(0,0,0,0)','#1a1a1c',.76)(g,W,H);},150);absY=false;}
gable(0,33.2,29.15,LOW,'HADLEY\nJUNIOR HIGH SCHOOL');turn=[-34,-29];gable(-34,-25.6,-28.85,0,'GYMNASIUM',3.2,4.8,8.2);turn=null;
bx('concrete',-2.45,LOW,29.1,2.45,.004,31,0xd3cec3,'US');for(let i=0;i<4;i++)bx('concrete',-2.45,LOW,31+i*.5,2.45,-.15*i-.02,31.5+i*.5,0xd3cec3,'US');
for(const x of [-.8,.8]){for(const [z,y] of [[31.1,0],[33.1,LOW]])bq('gloss',x,y,z,.05,.95,.05,0x141416);absY=true;for(const h of [.5,.95])bar('gloss',x,h,31.1,x,LOW+h,33.1,.05,0x141416);absY=false;solid(x-.03,31.05,x+.03,33.15);}
for(const [a,b,c,d,n] of [[3.4,31,5.4,31,0],[5.4,31,7.4,33,1],[7.4,33,12.6,33,2],[12.6,33,14.4,31.2,1],[14.4,31.2,14.4,29.1,0]]){facade(a,b,c,d,4.3,n);facade(-c,d,-a,b,4.3,n);}
for(const s of [-1,1]){const p=[[3.4,29.1],[3.4,31],[5.4,31],[7.4,33],[12.6,33],[14.4,31.2],[14.4,29.1]].map(([x,z])=>[s*x,4.3,z]);for(const [a,b,c,d] of [[0,1,2,5],[2,3,4,5],[0,5,5,6]]){const v=[p[a],p[b],p[c],p[d]];quad3('roof',s>0?v:v.reverse(),0xc7c5c0);}s>0?solid(3.4,29.15,14.4,33,1):solid(-14.4,29.15,-3.4,33,1);}
// planters and vine trellis along the newer wing
for(const x of [33,39.5,46]){cbox('concrete',x,0,33.5,4.6,.75,1,0xd9d4c8);solid(x-2.3,33,x+2.3,34);for(const q of [-2,0,2])cbox('gloss',x+q,.7,33.5,.09,2.9,.09,0x3b3b3e);for(const q of [-.4,0,.4])cbox('gloss',x,3.55,33.5+q,4.9,.09,.09,0x3b3b3e);for(let i=0;i<14;i++){const u=rnd(-2,2),h=rnd(.6,3.1),k=rnd(.35,.6);quad('leaf',[[x+u-k,h-k,33.5+rnd(-.2,.2)],[x+u+k,h-k,33.55],[x+u+k,h+k,33.5],[x+u-k,h+k,33.45]],[0,.4,.9],[[0,0],[1,0],[1,1],[0,1]],0xb8d49c,null,undefined);}}
for(let i=0;i<60;i++){const x=rnd(19,28.5),z=rnd(33.2,34);cbox('plain',x,0,z,.16,rnd(.3,.5),.16,0x3f6f36,'NSEW');cbox('plain',x,.42,z,.15,.1,.15,0xf2c531);}
// yellow fire-lane curb
box('gloss',-62,-.04,38.14,62,.11,38.41,0xe0ae1c,'US');
// our own paw drawing, not the school's logo
function paw(g,x,y,r,c,claw){const e=(a,b,p,q,t=0)=>{g.beginPath();g.ellipse(x+a*r,y+b*r,p*r,q*r,t,0,7);g.fill();};g.fillStyle=c;e(0,.34,.52,.42);e(-.34,.5,.26,.26);e(.34,.5,.26,.26);for(const [a,b,t] of [[-.66,-.1,-.4],[-.24,-.5,-.12],[.24,-.5,.12],[.66,-.1,.4]]){g.fillStyle=c;e(a,b,.19,.28,t);g.fillStyle=claw;g.beginPath();g.moveTo(x+(a-.07)*r,y+(b-.26)*r);g.lineTo(x+(a+.07)*r,y+(b-.26)*r);g.lineTo(x+(a+Math.sin(t)*.2)*r,y+(b-.55)*r);g.fill();}}
const decal=(w,h,x,y,z,draw,o={})=>{const m=new T.Mesh(new T.PlaneGeometry(w,h).rotateX(-PI/2),new T.MeshLambertMaterial({map:tex(Math.round(w*200),Math.round(h*200),draw),...o}));m.position.set(x,y,z);m.receiveShadow=true;scene.add(m);};
decal(3.4,2.4,0,.018,26.6,(g,w,h)=>{g.fillStyle='#a3191f';g.fillRect(0,0,w,h);speck(g,w,h,9000,['#8c1318','#b3262b','#7c1015'],3);g.strokeStyle='#1a1a1c';g.lineWidth=20;g.strokeRect(10,10,w-20,h-20);paw(g,w/2,h*.45,150,'#1a1a1c','#f4f1e8');g.fillStyle='#f4f1e8';g.font='700 54px Bahnschrift,sans-serif';g.textAlign='center';g.fillText('WILDCATS',w/2,h-42);});
for(const x of [12,-27])decal(7,.9,x,LOW-.005,39.2,(g,w,h)=>{g.fillStyle='#e8b923';g.font=`700 ${h*.85}px Bahnschrift,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText('NO PARKING  FIRE LANE',w/2,h/2,w*.96);},{transparent:true,depthWrite:false});
for(const [x,z,ry] of [[-2.32,24.6,PI/2],[4.6,-14.82,0],[-5,-14.82+OFF,0],[-2.32,0+OFF,PI/2]])sign(x,1.8,z,1.1,1.1,ry,(g,w,h)=>{g.fillStyle='#f4f1e8';g.fillRect(0,0,w,h);g.fillStyle='#b3202a';g.fillRect(0,h*.76,w,h*.24);paw(g,w/2,h*.42,w*.36,'#1a1a1c','#b3202a');g.fillStyle='#fff';g.font=`700 ${h*.15}px Bahnschrift,sans-serif`;g.textAlign='center';g.textBaseline='alphabetic';g.fillText('WILDCATS',w/2,h*.94);},200);
cyl('metal',-13,0,34.5,.07,.04,9,0xc9ced4,10);solid(-13.2,34.3,-12.8,34.7);for(let i=0;i<7;i++)cbox('plain',-11.95,7.2+i*.2,34.5,2,.2,.02,i%2?0xeeeae0:0xa32b28);cbox('plain',-12.5,7.8,34.5,.9,.8,.03,0x22375c);
cbox('brick',15,0,35,4.4,.9,.6,BRICK);cbox('gloss',15,.9,35,4,1.5,.4,0x1c1c1f);sign(15,1.65,35.21,3.7,1.2,0,(g,w,h)=>{g.fillStyle='#101216';g.fillRect(0,0,w,h);label('GO WILDCATS\nPICTURE DAY FRIDAY','rgba(0,0,0,0)','#ffb347',.6)(g,w,h);});solid(12.8,34.7,17.2,35.3);
for(const x of [-22,-19.5,22,24.5])bench(x,35.4);for(let i=0;i<5;i++){bar('metal',-30-i*.8,0,34,-30-i*.8,.8,34,.05,0x8d949b);bar('metal',-30-i*.8,.8,34,-30-i*.8,.8,35.2,.05,0x8d949b);bar('metal',-30-i*.8,.8,35.2,-30-i*.8,0,35.2,.05,0x8d949b);}solid(-33.4,33.9,-29.9,35.3);
// bushes, trees, fence, lamps
for(let x=-47;x<48;x+=2.1)if(Math.abs(x)>15.4&&x<29){const s=rnd(.7,.95),R=rnd(6);for(let i=0;i<5;i++){const a=R+i*1.26;cbox('leaf',x+Math.sin(a)*.2,0,30.6+Math.cos(a)*.2,1.1*s,.95*s,1.1*s,0xa8c48a,'NSEW');}cbox('plain',x,.02,30.6,.8*s,.82*s,.8*s,0x3c5a2e);}solid(-50,29.1,-14.4,31.2);solid(14.4,29.1,50,31.2);
for(const [x,z,s] of [[-42,34.2,1.5],[-26,33.8,1.3],[29,34,1.4],[42,34.2,1.5],[-66,10,1.8],[-58,-10,1.6],[-68,-25,1.7],[64,6,1.7],[60,20,1.5],[66,-30,1.9],[70,38,1.6],[-70,40,1.7],[-72,-48,1.8],[60,-52,1.7],[4,-57,1.6]]){tree(x,z,s);solid(x-.4,z-.4,x+.4,z+.4);}for(let i=0;i<26;i++){const x=-125+i*10+rnd(-3,3);tree(x,rnd(82.5,84)-.5,rnd(1.4,2));if(i%2)tree(x,rnd(-92,-74),rnd(1.6,2.5));}
const fencing=(x0,z0,x1,z1)=>{const L=hyp(x1-x0,z1-z0),n=Math.round(L/3),a=Math.abs(x1-x0)>.1;quad('fence',[[x0,0,z0],[x1,0,z1],[x1,2.2,z1],[x0,2.2,z0]],a?[0,0,1]:[1,0,0],[[0,0],[L/.5,0],[L/.5,4.4],[0,4.4]],0xffffff,null,undefined);for(let i=0;i<=n;i++){const k=i/n;cyl('metal',x0+(x1-x0)*k,0,z0+(z1-z0)*k,.035,.035,2.3,0x8d949b,6);}bar('metal',x0,2.22,z0,x1,2.22,z1,.045,0x8d949b);solid(Math.min(x0,x1)-.1,Math.min(z0,z1)-.1,Math.max(x0,x1)+.1,Math.max(z0,z1)+.1);};
fencing(-76,-60,76,-60);for(const x of [-76,76])for(const [a,b] of [[-60,31],[31,33],[33,64]])fencing(x,a,x,b);fencing(-76,64,-34,64);fencing(-26,64,26,64);fencing(34,64,76,64);solid(-34,64,-26,64.3);solid(26,64,34,64.3);for(const x of [-30,30]){cbox('gloss',x,.9,64,8,.12,.1,0xd9a93a);cyl('metal',x-4,0,64,.08,.08,1.2,0x3a3f47);}
for(const [x,z] of [[-40,54.5],[-10,54.5],[12,54.5],[42,54.5]]){cyl('metal',x,0,z,.09,.06,6.5,0x4a5058,8);cbox('metal',x,6.4,z,1.7,.12,.35,0x4a5058);solid(x-.15,z-.15,x+.15,z+.15);}

// vehicles and houses baked from Sunline City
const b64a=(s,Ty)=>{const q=atob(s),u=new Uint8Array(q.length);for(let i=0;i<q.length;i++)u[i]=q.charCodeAt(i);return new Ty(u.buffer);};
const carMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.28,metalness:.35}),WHEEL={sedan:[1.43,-1.4,.35,.8],hatch:[1.27,-1.25,.33,.77],suv:[1.45,-1.45,.41,.84],pickup:[1.75,-1.62,.42,.86],van:[1.72,-1.5,.37,.85]},carGeo={};
function carMesh(kind,paint){const key=kind+paint;if(!carGeo[key]){const P=[],N=[],Cc=[],I=[],pc=lin(paint),add=(k,fn)=>{const d=PROPS.cars[k],p=b64a(d.p,Int16Array),n=b64a(d.n,Int8Array),c=b64a(d.c,Uint8Array),i=b64a(d.i,Uint16Array),o=P.length/3,v=p.length/3;for(let j=0;j<v;j++){const q=fn(p[j*3]/1000,p[j*3+1]/1000,p[j*3+2]/1000);P.push(...q);N.push(n[j*4]/127,n[j*4+1]/127,n[j*4+2]/127);const m=c[j*4+3]>127;Cc.push(m?pc.r:c[j*4]/255,m?pc.g:c[j*4+1]/255,m?pc.b:c[j*4+2]/255);}for(const j of i)I.push(o+j);};
   add(kind,(x,y,z)=>[x,y,z]);const [a,b,r,w]=WHEEL[kind];for(const z of [a,b])for(const s of [-1,1])add('wheel',(x,y,q)=>[s*w+x,r+y*r/.36,z+q*r/.36]);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('color',new T.Float32BufferAttribute(Cc,3));g.setIndex(I);carGeo[key]=g;}
  const m=new T.Mesh(carGeo[key],carMat);m.castShadow=true;scene.add(m);return m;}
const PAINT=[0xc9ccd0,0x1b1d22,0x6d7278,0x8c2420,0xa3191f,0xe9e9e6,0x3b4a3f,0x9a8a6c];
{let k=0;for(const z of [50,59.2])for(let i=0;i<25;i++){const x=-50+i*4.1;if(Math.abs(Math.abs(x)-30)<6||Math.random()<.38||k>15)continue;k++;const m=carMesh(pick(['sedan','suv','hatch','pickup','van','sedan','suv']),pick(PAINT));m.position.set(x,-.02+LOW,z);m.rotation.y=Math.random()<.7?0:PI;m.updateMatrix();m.matrixAutoUpdate=false;solid(x-1,z-2.4,x+1,z+2.4);}}
const traffic=Array.from({length:6},(_,i)=>{const m=carMesh(['sedan','suv','hatch','van','pickup','sedan'][i],PAINT[i]);m.rotation.y=i%2?PI/2:-PI/2;return{m,d:i%2?1:-1,x:rnd(-150,150),v:rnd(9,13)};});
function moveTraffic(dt){for(const c of traffic){c.x+=c.d*c.v*dt;if(c.x*c.d>155)c.x=-155*c.d;c.m.position.set(c.x,-.03+LOW,c.d>0?76.5:71.5);}}
// school buses in the drop-off lane
const BUSES=[-34,-18,18];for(const x of BUSES){const z=42.6,Y=0xdb9a1c,K=0x17191d,bb=(m,a,y0,z0,b,y1,z1,c,o)=>box(m,x-b,y0,z0,x-a,y1,z1,c,o&&(o==='E'?'W':o==='W'?'E':o));bb('gloss',2.75,.45,z-1.26,3.65,2.7,z-1.2,0x222a31,'N');for(const q of [2.72,3.2,3.66])bb('gloss',q-.03,.45,z-1.28,q+.03,2.75,z-1.2,K,'NEW');bb('gloss',x-5.2-x,.5,z-1.22,x+3.8-x,2.95,z+1.22,Y);bb('gloss',x+3.8-x,.5,z-1.05,x+5.3-x,1.65,z+1.05,Y);bb('gloss',x-5.1-x,2.95,z-1.1,x+3.6-x,3.08,z+1.1,0xe9e4d4);bb('gloss',x-5.22-x,1.15,z-1.24,x+3.82-x,1.21,z+1.24,K);bb('gloss',x-5.22-x,.8,z-1.24,x+3.82-x,.85,z+1.24,K);for(let i=0;i<9;i++)bb('gloss',x-4.9+i*.95-x,1.75,z-1.235,x-4.15+i*.95-x,2.5,z+1.235,0x222a31,'NS');bb('gloss',x+3.79-x,1.75,z-1,x+3.83-x,2.7,z+1,0x222a31,'E');bb('gloss',x-5.23-x,1.75,z-.8,x-5.19-x,2.6,z+.8,0x222a31,'W');bb('gloss',x+5.3-x,.45,z-1.1,x+5.42-x,.7,z+1.1,K);for(const q of [-.7,.7])bb('lamp',x+5.3-x,1,z+q-.12,x+5.32-x,1.2,z+q+.12,0xf4f0dc,'E');for(const q of [-.9,.9]){bb('gloss',x+3.8-x,2.75,z+q-.1,x+3.86-x,2.93,z+q+.1,0xb3261e);bb('gloss',x-5.26-x,2.75,z+q-.1,x-5.2-x,2.93,z+q+.1,0xb3261e);}
 sign(x+.6,2.78,z-1.23,4,.28,PI,label('SCHOOL BUS','#db9a1c','#17191d',.95));sign(x+.6,2.78,z+1.23,4,.28,0,label('SCHOOL BUS','#db9a1c','#17191d',.95));
 for(const a of [-3.2,4.1])for(const q of [-1.1,.82])for(let i=0;i<14;i++){for(const [zz,n] of [[z+q-.01,-1],[z+q+.29,1]]){const t=i/14*6.283,u=(i+1)/14*6.283,p=g=>[x-a+Math.sin(g)*.25,.48+Math.cos(g)*.25,zz];quad('plain',n>0?[[x-a,.48,zz],p(u),p(t),[x-a,.48,zz]]:[[x-a,.48,zz],p(t),p(u),[x-a,.48,zz]],[0,0,n],[[0,0],[1,0],[1,1],[0,1]],0xb9b4a0,null);}const t=i/14*6.283,u=(i+1)/14*6.283,r=.48,p=(g,zz)=>[x-a+Math.sin(g)*r,.48+Math.cos(g)*r,zz];quad('plain',[p(t,z+q),p(u,z+q),p(u,z+q+.28),p(t,z+q+.28)],[Math.sin(t),Math.cos(t),0],[[0,0],[1,0],[1,1],[0,1]],0x17191d,null);for(const [zz,n] of [[z+q,-1],[z+q+.28,1]])quad('plain',n>0?[[x-a,.48,zz],p(u,zz),p(t,zz),[x-a,.48,zz]]:[[x-a,.48,zz],p(t,zz),p(u,zz),[x-a,.48,zz]],[0,0,n],[[0,0],[1,0],[1,1],[0,1]],0x24272d,null);}
 solid(x-5.3,z-1.25,x+5.4,z+1.25);tall[0].push(solids[solids.length-1]);}
{const HC={wall:[0xb9b3a4,0x8fa0a6,0xc2a98a],wall2:[0xa9b3a0,0xb9a99a,0xd0cbbd],glass:0x2c3a44,trim:0xeeebe2,slab:0xa7a39a,door:0x6f2b26,roof:0x4a4642,roofflat:0x5a5753,gdoor:0xe0ddd4,drive:0x9c9a94,deck:0x8a6a48},hm=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});const ks=Object.keys(PROPS.houses);
 for(let i=0;i<11;i++){const k=ks[i%ks.length],P=[],Q=[];for(const c in PROPS.houses[k]){const p=b64a(PROPS.houses[k][c],Int16Array),col=lin(Array.isArray(HC[c])?HC[c][i%3]:HC[c]||0x999999);for(let j=0;j<p.length;j+=3){P.push(p[j]/100,p[j+1]/100,p[j+2]/100);Q.push(col.r,col.g,col.b);}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('color',new T.Float32BufferAttribute(Q,3));g.computeVertexNormals();const m=new T.Mesh(g,hm);m.position.set(-110+i*22,-.05+LOW,94);m.rotation.y=PI;m.updateMatrix();m.matrixAutoUpdate=false;scene.add(m);}}

/* ---------- bake light into vertex colours, then build the meshes ---------- */
{const t=new T.CanvasTexture(atlas);t.encoding=T.sRGBEncoding;t.anisotropy=8;MAT.sign=lam({map:t});MAT.sign.shadowSide=T.DoubleSide;}
for(const r of ROOMS){if(!r.lamps.length)continue;let e=0;const n=9;for(let i=0;i<n;i++)for(let j=0;j<n;j++)e+=lampLight(r,r.x0+(i+.5)/n*(r.x1-r.x0),r.y,realZ(r.z0)+(j+.5)/n*(r.z1-r.z0),0,1,0)/n/n;r.gain=(r.id==='thea'?.34:r.off?.6:.72)/e;}
function lampLight(r,x,y,z,nx,ny,nz){let e=0;for(const l of r.lamps){const dx=l.x-x,dy=l.y-y,dz=l.z-z,d2=dx*dx+dy*dy+dz*dz;if(d2>190)continue;const d=Math.sqrt(d2)+.01,c=(dx*nx+dy*ny+dz*nz)/d;e+=Math.max(0,c*.85+.15)*Math.max(0,dy/d)/(1+d2*.22);}return e;}
const NOBAKE={lamp:1,ao:1,glass:1},staticMeshes=[];
for(const key in buckets){const b=buckets[key],g=new T.BufferGeometry(),c=b.c;if(!NOBAKE[b.mat])for(let i=0;i<b.r.length;i++){const r=b.r[i];if(!r||r.open||!r.gain)continue;const x=b.p[i*3],y=b.p[i*3+1],z=b.p[i*3+2],nx=b.n[i*3],ny=b.n[i*3+1],nz=b.n[i*3+2];
    let e=ny<-.5&&b.mat==='ceil'?.72+.07*Math.min(3,lampLight(r,x,y-.8,z,0,1,0)*r.gain*1.2):.16+lampLight(r,x,y,z,nx,ny,nz)*r.gain;for(const w of r.wins){const dx=w.x-x,dy=w.y+r.y-y,dz=w.z-z,d2=dx*dx+dy*dy+dz*dz;e+=.55*Math.max(0,((dx*nx+dy*ny+dz*nz)/Math.sqrt(d2+.01))*.7+.3)*Math.min(2,w.w/5)/(1+d2*.13);}
    if(r.stair&&!r.f)e=Math.max(e,.5);e=Math.min(1.15,e);c[i*3]*=e;c[i*3+1]*=e;c[i*3+2]*=e*.985;}
  g.setAttribute('position',new T.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(b.u,2));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(b.i);
  const m=new T.Mesh(g,MAT[b.mat]);m.matrixAutoUpdate=false;m.zone=key.split('|')[1];m.mat=b.mat;m.castShadow=!['ao','lamp','glass','sign','ceil'].includes(b.mat);m.receiveShadow=!['ao','lamp','glass'].includes(b.mat);if(b.mat==='glass')m.renderOrder=4;if(b.mat==='ao')m.renderOrder=1;scene.add(m);staticMeshes.push(m);b.p=b.n=b.u=b.c=b.i=b.r=null;}

/* ---------- sight and walking ---------- */
function rayLen(lists,ax,az,dx,dz,max){const list=lists[0].length!==undefined?lists[isUp(az)?1:0]:lists;let best=max;for(const s of list){let t0=0,t1=best;
  if(Math.abs(dx)<1e-7){if(ax<s.x0||ax>s.x1)continue;}else{let a=(s.x0-ax)/dx,b=(s.x1-ax)/dx;if(a>b){const q=a;a=b;b=q;}if(a>t0)t0=a;if(b<t1)t1=b;if(t0>t1)continue;}
  if(Math.abs(dz)<1e-7){if(az<s.z0||az>s.z1)continue;}else{let a=(s.z0-az)/dz,b=(s.z1-az)/dz;if(a>b){const q=a;a=b;b=q;}if(a>t0)t0=a;if(b<t1)t1=b;if(t0>t1)continue;}best=t0;}return best;}
const canSee=(ax,az,bx,bz)=>{if(isUp(az)!==isUp(bz))return false;const d=hyp(bx-ax,bz-az);return d<.01||rayLen(opaque,ax,az,(bx-ax)/d,(bz-az)/d,d)>=d-.001;};
const CS=.5,GX=-80,GW=320,R0=256,GH=R0+120,GZ0=-62,GZ1=OFF-30,gridAll=new Uint8Array(GW*GH),link=new Int32Array(GW*GH).fill(-1);let grid=gridAll;
const rowOfZ=z=>isUp(z)?R0+clamp((z-GZ1)/CS|0,0,119):clamp((z-GZ0)/CS|0,0,R0-1),cellOf=(x,z)=>clamp((x-GX)/CS|0,0,GW-1)+rowOfZ(z)*GW,cellX=i=>GX+(i%GW+.5)*CS,cellZ=i=>{const r=i/GW|0;return r<R0?GZ0+(r+.5)*CS:GZ1+(r-R0+.5)*CS;};
for(let i=0;i<GW*GH;i++){const x=cellX(i),z=cellZ(i);if(isUp(z)){const r=inRoom(x,z);if(!r||r.void)gridAll[i]=1;}else if(x<-75.5||x>75.5||z<-59.5||z>63.6)gridAll[i]=1;const r=i/GW|0;if(r===R0-1||r===R0)gridAll[i]=1;}
for(const s of solids){const a=rowOfZ(s.z0-.3),b=rowOfZ(s.z1+.3);for(let r=a;r<=b;r++)for(let q=clamp((s.x0-.3-GX)/CS|0,0,GW-1);q<=clamp((s.x1+.3-GX)/CS|0,0,GW-1);q++){const i=q+r*GW,x=cellX(i),z=cellZ(i);if(x>s.x0-.3&&x<s.x1+.3&&z>s.z0-.3&&z<s.z1+.3)gridAll[i]=1;}}
// the stair landings exist on both floors: stepping between the two copies of the same spot changes floor
for(let i=0;i<GW*R0;i++){const x=cellX(i),z=cellZ(i);if(gridAll[i]||!onLanding(x,z))continue;const j=cellOf(x,z+OFF);if(!gridAll[j]){link[i]=j;link[j]=i;}}
const freeCell=(x,z)=>{const c=cellOf(x,z);if(!grid[c])return c;let b=c,bd=1e9;const q=c%GW,w=c/GW|0;for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++){const a=q+i,e=w+j;if(a<0||e<0||a>=GW||e>=GH)continue;const n=a+e*GW;if(grid[n]||(e<R0)!==(w<R0))continue;const d=hyp(cellX(n)-x,cellZ(n)-z)+(canSee(x,z,cellX(n),cellZ(n))?0:5);if(d<bd){bd=d;b=n;}}return b;};
const walkable=(ax,az,bx,bz)=>{if(isUp(az)!==isUp(bz))return false;const d=hyp(bx-ax,bz-az),n=Math.max(1,Math.ceil(d/.2));for(let i=0;i<=n;i++)if(grid[cellOf(ax+(bx-ax)*i/n,az+(bz-az)*i/n)])return false;return true;};
const NB=[1,-1,GW,-GW],floodQ=new Int32Array(GW*GH);
function flood(dist,goal,stop){dist.fill(-1);let h=0,t=0;floodQ[t++]=goal;dist[goal]=0;while(h<t){const c=floodQ[h++];if(c===stop)break;for(const n of NB){const m=c+n;if(m>=0&&m<dist.length&&dist[m]<0&&!grid[m]){dist[m]=dist[c]+1;floodQ[t++]=m;}}const l=link[c];if(l>=0&&dist[l]<0&&!grid[l]){dist[l]=dist[c]+1;floodQ[t++]=l;}}return dist;}
function downhill(dist,c){let b=c,bd=dist[c];const x=c%GW;if(link[c]>=0&&dist[link[c]]>=0&&dist[link[c]]<bd)return link[c];for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){if(x+i<0||x+i>=GW)continue;const m=c+i+j*GW;if(m<0||m>=dist.length||dist[m]<0||dist[m]>=bd)continue;if(i&&j&&(grid[c+i]||grid[c+j*GW]))continue;bd=dist[m];b=m;}return b;}
const pathDist=new Int16Array(GW*GH);
// Same grid with the staff-only rooms closed, so students and the guide line never cut through them.
const gridPublic=gridAll.slice();for(let i=0;i<gridPublic.length;i++){const r=inRoom(cellX(i),cellZ(i));if(r&&r.off)gridPublic[i]=1;}
function findPublicPath(ax,az,bx,bz){if(roomAt(ax,az).off||roomAt(bx,bz).off)return findPath(ax,az,bx,bz);grid=gridPublic;try{return findPath(ax,az,bx,bz);}finally{grid=gridAll;}}
function findPath(ax,az,bx,bz){const s=freeCell(ax,az),g=freeCell(bx,bz);flood(pathDist,g,s);if(pathDist[s]<0)return null;
  const raw=[];let c=s;while(c!==g&&raw.length<1500){raw.push(c);const n=downhill(pathDist,c);if(n===c)break;c=n;}raw.push(g);
  const out=[];let i=0;while(i<raw.length-1){let j=i+1;while(j+1<raw.length&&j-i<70&&walkable(cellX(raw[i]),cellZ(raw[i]),cellX(raw[j+1]),cellZ(raw[j+1])))j++;out.push([cellX(raw[j]),cellZ(raw[j])]);i=j;}
  if(!out.length)out.push([cellX(g),cellZ(g)]);return out;}
function collide(o,r,h=0){for(let k=0;k<2;k++)for(const s of solids){if(h>.3&&s.h<=h+.04||s.z0-r>o.z||s.z1+r<o.z||s.x0-r>o.x||s.x1+r<o.x)continue;const px=clamp(o.x,s.x0,s.x1),pz=clamp(o.z,s.z0,s.z1),dx=o.x-px,dz=o.z-pz,d=dx*dx+dz*dz;if(d>=r*r)continue;
  if(d>1e-8){const l=Math.sqrt(d);o.x=px+dx/l*r;o.z=pz+dz/l*r;}else{const a=o.x-s.x0,b=s.x1-o.x,c=o.z-s.z0,e=s.z1-o.z,m=Math.min(a,b,c,e);if(m===a)o.x=s.x0-r;else if(m===b)o.x=s.x1+r;else if(m===c)o.z=s.z0-r;else o.z=s.z1+r;}}}

// How tall each piece of furniture is, read from its own geometry. Anything over 1.35 m, and every wall, can't be climbed.
{const B=new Map(),S=2,key=(x,z,f)=>(Math.floor(x/S)+200)*1000+Math.floor(z/S)+200+f*1e6;for(const s of solids){s.h=0;s.f=isUp(s.z0)?1:0;if(s.wall||tall[s.f].includes(s)){s.h=Infinity;continue;}s.b=floorY((s.x0+s.x1)/2,(s.z0+s.z1)/2);for(let x=Math.floor((s.x0-.1)/S);x<=Math.floor((s.x1+.1)/S);x++)for(let z=Math.floor((realZ(s.z0)-.1)/S);z<=Math.floor((realZ(s.z1)+.1)/S);z++){const k=key(x*S,z*S,s.f);B.has(k)?B.get(k).push(s):B.set(k,[s]);}}
 for(const m of staticMeshes){if(m.mat==='ao'||m.mat==='glass')continue;const a=m.geometry.attributes.position.array;for(let i=0;i<a.length;i+=3)for(let f=0;f<2;f++){const l=B.get(key(a[i],a[i+2],f));if(l)for(const s of l){const y=a[i+1]-s.b;if(y>s.h&&y<2.9&&a[i]>s.x0-.1&&a[i]<s.x1+.1&&a[i+2]>realZ(s.z0)-.1&&a[i+2]<realZ(s.z1)+.1)s.h=y;}}}
 for(const s of solids)if(!s.h||s.h>1.35)s.h=Infinity;}
// height of the furniture top under a point that is h above the floor (0 = plain floor)
function topAt(x,z,h){let t=0;for(const s of solids)if(s.h<=h+.06&&s.h>t&&x>s.x0&&x<s.x1&&z>s.z0&&z<s.z1)t=s.h;return t;}
const inSolid=(x,z,h)=>{for(const s of solids)if(x>s.x0&&x<s.x1&&z>s.z0&&z<s.z1&&s.h>h)return true;return false;};
