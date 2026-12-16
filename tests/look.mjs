// Screenshots of the main places and states. ONLY=name,name limits it.
export default async({ev,shot,sleep})=>{const only=(process.env.ONLY||'').split(',').filter(Boolean),want=n=>!only.length||only.some(o=>n.includes(o));
  if(want('title')){await shot('01-title');}
  await ev(`__hold=true;document.getElementById('play').click()`);
  const go=async(n,x,z,yaw,steps=0,pre='',pitch=.12)=>{if(!want(n))return;await ev(`__g("(()=>{${pre};P.seated=null;P.x=${x};P.z=${z};P.yaw=P.ry=${yaw};P.pitch=${pitch};camD=3.3;for(let i=0;i<${steps};i++){if(dialog)answer(dialog.opts.findIndex(o=>o.ok));P.safe=1;update(1/30);}P.x=${x};P.z=${z};P.yaw=P.ry=${yaw};P.spd=0;camFeet=floorY(P.x,P.z);for(let i=0;i<8;i++)render(1/30);hudT=0;updateHud(.02);drawMini();render(.01)})()")`);await sleep(500);await shot(n);};
  await go('02-bus',-14,39.5,3.14,20);await go('03-front',0,44,3.14,10,'',.02);await go('03b-left',8,46.5,-2.6,5,'',.02);await go('03c-right',20,45.9,2.5,5,'',.0);await go('03d-steps',0,35.5,3.14,5,'',.08);await go('03e-gym',-34,-40,0,5,'',.05);await go('04-entrance',0,27,3.14,60);
  await go('05-hall',-10,-12.5,-1.57,200);await go('06-stairs',-1.3,-16.5,3.14,5);await go('07-landing',-1.2,-25.2,1.57,0);await go('08-upstairs',-10,212.5,1.57,100);
  await go('09-yard',6,0,1.57,20);await go('10-uphall',0,203,.9,20);
  await go('11-gym',-33,-6,-2.4,100,'startPhase(7)');await go('12-cafe',33,-6,2.5,900,'startPhase(5)');
  await go('13-class',-17,-17.5,3.5,900,'startPhase(1)');await go('14-lib',-33,210,-2,10);await go('15-comp',33,210,2,10);await go('16-thea',33,10,2,10);
  await go('17-office',4,17,.6,5);await go('18-wc',-4,-2,-2.4,5);await go('19-field',20,-31,2.6,5);await go('20-lot',30,50,2.6,5);
};
