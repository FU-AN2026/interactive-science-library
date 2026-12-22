const canvas=document.createElement('canvas');canvas.id='cv';canvas.className='train-reveal';canvas.setAttribute('aria-hidden','true');canvas.hidden=true;document.getElementById('world').append(canvas);const bar=document.createElement('div');bar.className='train-reveal-controls';bar.hidden=true;bar.innerHTML='<button id="bR" aria-label="重播火車揭曉">再看揭曉 ↻</button><label><input id="fl" type="checkbox">衝擊閃光</label><button id="bA" hidden></button><button id="bB" hidden></button><p id="tip" hidden></p>';document.getElementById('world').append(bar);const reduced=matchMedia('(prefers-reduced-motion:reduce)');document.getElementById('fl').checked=!reduced.matches;const simple=()=>innerWidth<1100||reduced.matches||document.getElementById('simple').checked;function anchor(){const a=window.trainRevealAnchor||{left:innerWidth*.4,right:innerWidth*.8,top:innerHeight*.4,bottom:innerHeight*.7};return{left:a.left,right:a.right,top:a.top-scrollY,bottom:a.bottom-scrollY};}

const cv=document.getElementById('cv'),c=cv.getContext('2d');
let sc={L:5,R:5},x=340,v=0,phase='idle',t0=0,txt='',sub='',drops=[],chs=[],scr=[],blobs=[];
let W=innerWidth,H=innerHeight;const LIME='#C8FF2E',CYAN='#38E8FF',PINK='#FF4FA3',INK='#0B0B0B',R=Math.random;
function setSc(L,R2){sc={L,R:R2};x=340;v=0;phase='idle';txt='';document.getElementById('tip').textContent='猜猜看：小車會動嗎？往哪邊？';}
document.getElementById('bA').onclick=()=>setSc(5,5);
document.getElementById('bB').onclick=()=>setSc(3,8);
document.getElementById('bR').onclick=()=>{x=340;v=0;phase='reveal';t0=performance.now();
const state=window.forestPreview?.state,n=state?.forces.net||0;if(Math.abs(n)<1e-8){txt='合力＝0！';sub=Math.abs(state?.v||0)<1e-8?'兩力相抵，從靜止仍保持靜止。':'合力為零，保持目前的速度。';}else{txt=n>0?'向右加速！':'向左加速！';sub=n>0?'合力向右，產生向右加速度。':'合力向左，產生向左加速度。';}
if(simple()){drops=[];blobs=[];scr=[];}chs=[...txt].map(()=>({fx:(R()-0.5)*700,fy:(R()-0.5)*300,fr:(R()-0.5)*6,r:(R()-0.5)*0.6,s:0.8+R()*0.5,d:R()*0.15}));
drops=[];for(let i=0;i<46;i++){const a=R()*6.28,r=90+R()*230;drops.push({x:Math.cos(a)*r,y:Math.sin(a)*r*0.5,s:2+R()*9,d:R()<0.4?10+R()*40:0,col:[LIME,PINK,CYAN,'#FFFFFF'][i%4]});}
blobs=[];for(let i=0;i<7;i++){const pts=[];for(let j=0;j<10;j++)pts.push(0.5+R());blobs.push({x:(R()-0.5)*480,y:(R()-0.5)*160,r:14+R()*26,pts,col:[PINK,LIME,CYAN][i%3]});}
scr=[];for(let i=0;i<7;i++){const p=[];let px=(R()-0.5)*420,py=(R()-0.5)*150;for(let j=0;j<9;j++){px+=(R()-0.3)*60;py+=(R()-0.5)*50;p.push([px,py]);}scr.push({p,col:[LIME,PINK,'#FFFFFF'][i%3],w:2+R()*4});}
if(simple()){drops=drops.slice(0,12);blobs=blobs.slice(0,3);scr=[];}
document.getElementById('tip').textContent=n===0?'兩邊一樣大，互相抵消：有力，不一定會動。':'兩邊不一樣大，差出來的那一份才是合力。';};
function arrow(x1,x2,y,col,lab){c.strokeStyle=col;c.fillStyle=col;c.lineWidth=6;c.beginPath();c.moveTo(x1,y);c.lineTo(x2,y);c.stroke();
const d=Math.sign(x2-x1);c.beginPath();c.moveTo(x2+d*14,y);c.lineTo(x2,y-10);c.lineTo(x2,y+10);c.fill();
c.font='500 18px sans-serif';c.textAlign='center';c.fillText(lab,(x1+x2)/2,y-16);}
function scene(bg,fg,mono){c.clearRect(0,0,W,H);if(!mono)return;c.fillStyle=bg;c.fillRect(0,0,W,H);const a=anchor(),w=a.right-a.left,h=a.bottom-a.top;c.fillStyle=fg;c.fillRect(a.left,a.top+h*.2,w,h*.6);c.fillRect(a.left+w*.05,a.top,w*.3,h*.3);c.fillRect(a.left+w*.75,a.top-h*.15,w*.08,h*.4);for(let i=0;i<4;i++){c.beginPath();c.arc(a.left+w*(.15+i*.22),a.bottom-h*.05,h*.16,0,7);c.fill();}}
function star(r,col,boil){c.fillStyle=col;c.beginPath();const n=24;for(let i=0;i<n*2;i++){const a=i/(n*2)*6.283,rr=i%2?r*(0.45+R()*0.2*boil):r*(0.6+R()*(0.4+0.8*boil));c.lineTo(Math.cos(a)*rr*1.9,Math.sin(a)*rr*0.78);}c.closePath();c.fill();}
function burst(p){if(!txt)return;const k=p<0.7?(1-p/0.7):0;
c.save();const a=anchor();c.translate((a.left+a.right)/2+(R()-0.5)*30*k,(a.top+a.bottom)/2+(R()-0.5)*22*k);
if(p<0.55){c.lineWidth=2+R()*3;for(let i=0;i<34;i++){const a=i/34*6.283+R()*0.1,r1=130,r2=150+300*p+R()*80;c.strokeStyle=R()<0.5?'rgba(255,255,255,0.7)':'rgba(200,255,46,0.6)';c.beginPath();c.moveTo(Math.cos(a)*r1,Math.sin(a)*r1*0.5);c.lineTo(Math.cos(a)*r2,Math.sin(a)*r2*0.5);c.stroke();}}
const dp=Math.min(1,p*3.5);
blobs.forEach(b=>{c.fillStyle=b.col;c.beginPath();b.pts.forEach((m,j)=>{const a=j/b.pts.length*6.283;c.lineTo(b.x*dp+Math.cos(a)*b.r*m*dp,b.y*dp+Math.sin(a)*b.r*m*dp);});c.closePath();c.fill();});
drops.forEach(d=>{c.fillStyle=d.col;c.beginPath();c.arc(d.x*dp,d.y*dp,d.s,0,7);c.fill();if(d.d&&p>0.2)c.fillRect(d.x*dp-d.s*0.35,d.y*dp,d.s*0.7,d.d*Math.min(1,(p-0.2)*1.8));});
const sp=Math.min(1,p*2.2);scr.forEach(s=>{c.strokeStyle=s.col;c.lineWidth=s.w;c.lineJoin='miter';c.beginPath();const m=Math.max(1,Math.floor(s.p.length*sp));for(let j=0;j<m;j++)c.lineTo(s.p[j][0],s.p[j][1]);c.stroke();});
const e=p<0.28?1+2.6*Math.pow(1-p/0.28,3):1+0.04*Math.sin(p*55)*(1-p);c.scale(e,e);c.rotate(-0.12+(R()-0.5)*0.08*k);
const boil=p<0.45?1:0.15;star(74,INK,boil);star(64,PINK,boil);star(54,LIME,boil);
c.font='700 '+(W<600?36:58)+'px system-ui';c.textBaseline='middle';c.textAlign='center';
const arr=[...txt];const tot=arr.reduce((a,s)=>a+c.measureText(s).width+2,0);let cx=-tot/2;
arr.forEach((s,i)=>{const o=chs[i],w=c.measureText(s).width,q=Math.min(1,Math.max(0,(p-o.d)/0.3)),ez=1-Math.pow(1-q,3),ov=q<1?0:Math.sin((p-o.d-0.3)*30)*0.12*k;
const mx=cx+w/2,tx=o.fx*(1-ez)+mx,ty=o.fy*(1-ez)+(i%2?-8:8)+(R()-0.5)*10*k,rot=o.fr*(1-ez)+o.r+ov;
c.save();c.translate(tx,ty);c.rotate(rot);c.scale(o.s,o.s);
c.fillStyle=CYAN;c.fillText(s,-6-R()*6*k,4);c.fillStyle=PINK;c.fillText(s,6+R()*6*k,-4);
c.lineWidth=10;c.strokeStyle=INK;c.strokeText(s,0,0);c.fillStyle='#FFFFFF';c.fillText(s,0,0);c.restore();cx+=w+2;});
c.restore();
if(p>0.5){c.font='400 17px sans-serif';c.textAlign='center';c.fillStyle='#E8ECF4';c.fillText(sub,W/2,Math.min(H-100,anchor().bottom+40),W-28);}}
function glitch(k){const n=Math.floor(3+R()*7*k);for(let i=0;i<n;i++){const y=R()*H,h=4+R()*26,dx=(R()-0.5)*80*k;c.drawImage(cv,0,y,W,h,dx,y,W,h);}
c.fillStyle='rgba(0,0,0,0.18)';for(let y=0;y<H;y+=3)c.fillRect(0,y,W,1);
if(R()<0.5*k){c.globalCompositeOperation='screen';c.fillStyle='rgba(56,232,255,0.12)';c.fillRect(0,R()*H,W,10+R()*30);c.globalCompositeOperation='source-over';}}
let last=performance.now();
function loop(now){const dt=Math.min(0.05,(now-last)/1000);last=now;const el=now-t0,fl=document.getElementById('fl').checked;if(phase==='reveal'&&el>=1300){phase='idle';cv.hidden=true;}
c.setTransform(1,0,0,1,0,0);
if(phase==='reveal'&&fl&&el<90)scene('#FFFFFF',INK,true);
else if(phase==='reveal'&&fl&&el<180)scene(LIME,INK,true);
else{const p=phase==='reveal'?Math.min(1,el/1300):1,k=phase==='reveal'&&p<0.6?1-p/0.6:0;
c.setTransform(1,0,0,1,(R()-0.5)*16*k*(simple()?0:1),(R()-0.5)*12*k*(simple()?0:1));scene('#0D1117','#fff',false);if(phase==='reveal')burst(p);c.setTransform(1,0,0,1,0,0);if(k>0&&!simple())glitch(k);}
requestAnimationFrame(loop);}
requestAnimationFrame(loop);

function resize(){W=innerWidth;H=innerHeight;cv.width=W;cv.height=H;}addEventListener('resize',resize);resize();const original=document.getElementById('bR').onclick;function play(){cv.hidden=false;original();}document.getElementById('bR').onclick=play;window.trainReveal={play,cancel(){phase='idle';cv.hidden=true;bar.hidden=true;},get state(){return{active:phase==='reveal',time:phase==='reveal'?Math.min(1.3,(performance.now()-t0)/1000):1.3,text:txt,simple:simple()}}};new MutationObserver(()=>{bar.hidden=document.querySelector('[data-stage="2"]').getAttribute('aria-current')!=='step';}).observe(document.querySelector('[data-stage="2"]'),{attributes:true,attributeFilter:['aria-current']});
