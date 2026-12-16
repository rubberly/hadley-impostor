// Screenshots of the main places and states.
export default async({ev,shot,sleep})=>{
  await shot('01-title');
  await ev(`__hold=true;document.getElementById('play').click()`);
  const go=async(n,x,z,yaw,steps=0,pre='')=>{await ev(`__g("(()=>{${pre};P.x=${x};P.z=${z};P.yaw=P.ry=${yaw};camD=3.3;for(let i=0;i<${steps};i++)update(1/30);P.x=${x};P.z=${z};for(let i=0;i<8;i++)render(1/30);hudT=0;updateHud(.02);drawMini();render(.01)})()")`);await sleep(250);await shot(n);};
  await go('02-start',0,26,Math.PI,60);
  await go('03-hall',-10,-12.5,-1.57,200);
  await go('04-hall2',24,12.5,-1.57,60);
  await go('05-yard',6,0,1.57,20);
  await go('06-gym',-33,-6,-2.4,10,`startPhase(7)`);
  await go('07-cafe',33,-6,2.5,900,`startPhase(5)`);
  await go('08-class',ev?-17:0,-16.5,Math.PI,10);
  await go('09-office',4,17,.6,5);
  await go('10-lounge',17,17,.7,5);
};
