// Visual vapor is separate from physics time. Text and hit targets never move.
export function createSteam(canvas){
 const context=canvas.getContext('2d'),sprite=document.createElement('canvas');sprite.width=sprite.height=128;
 const c=sprite.getContext('2d'),g=c.createRadialGradient(61,54,5,64,64,63);g.addColorStop(0,'rgba(255,255,249,.94)');g.addColorStop(.4,'rgba(240,246,237,.85)');g.addColorStop(.73,'rgba(220,231,224,.30)');g.addColorStop(1,'rgba(220,231,224,0)');c.fillStyle=g;c.fillRect(0,0,128,128);
 let width=0,height=0,time=0,emission=0,puffs=[],emitted=0,lastPoint={x:0,y:0};
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 function puff(x,y,r,a){context.globalAlpha=a;context.drawImage(sprite,x-r,y-r,r*2,r*2);}
 function cloudOutline(x,y,w,h){
  // The filled silhouette itself is scalloped; no rectangular backing is used.
  const r=Math.min(30,w*.13,h*.17),phase=reduced?0:time*.48;
  const bulge=i=>12+(Math.sin(i*1.83+phase)+1)*8;
  const divisions=(n,seed)=>{const weights=Array.from({length:n},(_,i)=>1+Math.sin(i*2.1+seed)*.27),sum=weights.reduce((a,b)=>a+b,0);let total=0;return [0,...weights.map(v=>(total+=v)/sum)];};
  context.beginPath();context.moveTo(x+r,y);
  const nx=Math.max(3,Math.round((w-2*r)/95)),ny=Math.max(2,Math.round((h-2*r)/88)),top=divisions(nx,.7),right=divisions(ny,2),bottom=divisions(nx,3.1),left=divisions(ny,4.7);
  for(let i=0;i<nx;i++){const a=x+r+(w-2*r)*top[i],b=x+r+(w-2*r)*top[i+1],d=bulge(i);context.bezierCurveTo(a+(b-a)*.12,y-d,b-(b-a)*.12,y-d,b,y);}
  context.bezierCurveTo(x+w+9,y-9,x+w+10,y+r*.45,x+w,y+r);
  for(let i=0;i<ny;i++){const a=y+r+(h-2*r)*right[i],b=y+r+(h-2*r)*right[i+1],d=bulge(i+nx);context.bezierCurveTo(x+w+d,a+(b-a)*.12,x+w+d,b-(b-a)*.12,x+w,b);}
  context.bezierCurveTo(x+w+10,y+h+9,x+w-r*.45,y+h+10,x+w-r,y+h);
  for(let i=0;i<nx;i++){const a=x+w-r-(w-2*r)*bottom[i],b=x+w-r-(w-2*r)*bottom[i+1],d=bulge(i+nx+ny);context.bezierCurveTo(a-(a-b)*.12,y+h+d,b+(a-b)*.12,y+h+d,b,y+h);}
  context.bezierCurveTo(x-10,y+h+9,x-9,y+h-r*.45,x,y+h-r);
  for(let i=0;i<ny;i++){const a=y+h-r-(h-2*r)*left[i],b=y+h-r-(h-2*r)*left[i+1],d=bulge(i+2*nx+ny);context.bezierCurveTo(x-d,a-(a-b)*.12,x-d,b+(a-b)*.12,x,b);}
  context.bezierCurveTo(x-9,y-10,x+r*.45,y-9,x+r,y);context.closePath();
 }
 return {draw(dt,point,cloud,emit){
  const dpr=Math.min(devicePixelRatio,1.5),host=canvas.parentElement,nextWidth=host.clientWidth,nextHeight=host.clientHeight;if(width!==nextWidth||height!==nextHeight){width=nextWidth;height=nextHeight;canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);canvas.style.width=width+'px';canvas.style.height=height+'px';}
  context.setTransform(dpr,0,0,dpr,0,0);context.clearRect(0,0,width,height);time+=Math.min(dt,.08);
  if(point){const dx=point.x-lastPoint.x,dy=point.y-lastPoint.y;if(Math.abs(dx)>16||Math.abs(dy)>16)for(const p of puffs){p.x+=dx;p.y+=dy;}lastPoint=point;}
  if(emit&&!reduced){emission+=dt;while(emission>.095){emission-=.095;const n=emitted++;puffs.push({x:lastPoint.x,y:lastPoint.y,age:0,seed:n*.931,life:1.8+(n%5)*.12,r:8+(n%4)*1.8});}}else emission=0;
  puffs=puffs.filter(p=>p.age<p.life);for(const p of puffs){p.age+=dt;const t=p.age/p.life;p.x-=dt*(13+Math.sin(p.seed)*8);p.y-=dt*(26+8*Math.cos(p.seed));puff(p.x+Math.sin(p.age*2+p.seed)*6,p.y,p.r+31*t,(1-t)*.72);}
  if(cloud){
   const {left:x,width:w,height:h}=cloud,y=cloud.top+scrollY;
   const fill=context.createLinearGradient(0,y-10,0,y+h+18);fill.addColorStop(0,'#fffef7');fill.addColorStop(.55,'#f3f7eb');fill.addColorStop(1,'#dce5d7');
   context.save();context.globalAlpha=.98;context.shadowColor='rgba(220,234,219,.62)';context.shadowBlur=13;context.fillStyle=fill;cloudOutline(x,y,w,h);context.fill();context.restore();
   // Low-opacity drifting wisps soften the lobes without moving the text.
   for(let i=0;i<12;i++){const a=i/12*Math.PI*2,drift=reduced?0:Math.sin(time*.6+i)*4;puff(x+w/2+Math.cos(a)*(w*.48+drift),y+h/2+Math.sin(a)*(h*.48+drift),25,.19);}
  }
  context.globalAlpha=1;
 },get metrics(){return {time,emitted,particles:puffs.length,reduced,first:puffs[0]?{x:puffs[0].x,y:puffs[0].y,age:puffs[0].age}:null};},clear(){puffs=[];emission=0;}};
}
