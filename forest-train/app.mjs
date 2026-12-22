import {fresh,forces,advance} from './physics.mjs';
import {QUESTIONS} from './questions.mjs';
import {createSteam} from './steam.mjs';
const $=id=>document.getElementById(id),baseline={left:4,right:4,mass:2,v:0,friction:false,leftDirection:-1,rightDirection:1};
const INTRO_DURATION=4.5,steam=createSteam($('steam-canvas'));
let phase='intro',introTime=0,s=fresh(baseline),playing=false,stage=0,question=0,mode='right',drawerOpen=false,cloudOpen=false,last=performance.now(),accumulator=0,scene=null,layout=null,drawAt=0,uiAt=0,guess=null,answers={};
const SCENARIO_TITLES=['同樣的力，重車加速也一樣快嗎？','拿掉推力，火車就會立刻停嗎？','兩股力一起往右推，合力有多大？','火車推不動，多用一點力就行嗎？'];
let scenarioView='picker',showChoices=false,showComparison=false;
document.body.classList.add('in-intro');
const format=n=>(Math.abs(n)<1e-7?0:n).toFixed(2),modes={left:{name:'左側外力',unit:'N',min:0,max:12,step:1},right:{name:'右側外力',unit:'N',min:0,max:12,step:1},mass:{name:'質量',unit:'kg',min:1,max:6,step:.5}};
function controls(){const m=modes[mode];$('parameter-mode').value=mode;for(const id of['parameter','parameter-number']){const e=$(id);e.min=m.min;e.max=m.max;e.step=m.step;e.value=s[mode];} $('parameter-label').textContent=m.name;$('number-name').textContent='輸入'+m.name;$('parameter').setAttribute('aria-label','調整'+m.name);$('unit').textContent=m.unit;$('input-error').textContent='';$('parameter-number').removeAttribute('aria-invalid');}
function update(){
 const f=forces(s);$('clock').textContent=format(s.t)+' s';$('play').textContent=playing?'Ⅱ 暫停':s.t?'▶ 繼續':'▶ 播放';$('play').disabled=!scene||phase==='intro';$('step').disabled=playing||!scene||phase==='intro';
 $('speed').textContent=`速度 ${format(Math.abs(s.v))} m/s ${Math.abs(s.v)<1e-9?'':s.v>0?'→':'←'}`;
 $('scene-caption').firstChild.textContent=s.friction?'水平等效阻力模型・μ=0.1':'理想水平模型・不計摩擦';
 $('motion-state').textContent=`${playing?'持續模擬':'時間暫停'} · x=${format(s.x)} m · 合力${format(f.net)} N`;
 const match=stage===3?Object.entries(QUESTIONS[question].a).every(([k,v])=>k==='v'?true:s[k]===v):s.left===4&&s.right===4&&s.mass===2&&!s.friction;
 $('condition-note').textContent=stage===3?(scenarioView==='picker'?'':showComparison?'重來可回本題起點；選新情境會重新準備。':s.t===0&&!playing?'本題起點已準備，按播放開始。':'重來可回到本題起點。'):stage<2?(match?'題目手動推進，不因行駛換關。':'目前設定已改，題目描述仍為指定情境。'):`目前 a=${format(f.a)} m/s²`;
 if(stage===2){const el=$('live-equation');if(el)el.textContent=`目前：合力 ${format(f.net)} N ÷ ${s.mass} kg → a=${format(f.a)} m/s²`;} 
}
function setCloud(open){cloudOpen=open;$('cloud').hidden=!open;$('open-cloud').hidden=open;$('veil').classList.toggle('on',open);measure();}
function setDrawer(open){drawerOpen=open;$('drawer').hidden=!open;$('toggle-drawer').setAttribute('aria-expanded',String(open));$('toggle-drawer').textContent=open?'收合條件 ▾':'調整條件 ▴';measure();}
function measure(){
 const world=$('world'),w=innerWidth,h=innerHeight;
 if(phase==='intro'){world.style.height=h+'px';layout={cx:innerWidth*.63,cy:innerHeight*.62,bodyWidth:Math.min(400,innerWidth*.47),bodyHeight:Math.min(250,innerHeight*.32)};return;}
 const dock=$('play').closest('.transport').getBoundingClientRect();document.documentElement.style.setProperty('--dock-height',`${h-dock.top}px`);
 const short=w>650&&h<550,wide=w>=1000,side=wide,cloud=$('cloud');
 // Reserve the compact strip even when closed. Neither the question nor camera
 // is resized merely by toggling it. Full question text sets its own height.
 const reserve=h-dock.top+86,error=$('input-error');
 const errorRoom=drawerOpen&&error.textContent?error.getBoundingClientRect().height+10:0;
 const r=cloud.getBoundingClientRect(),cloudBottom=r.bottom+scrollY;
 const areaTop=side?105:cloudOpen?cloudBottom+78:145;
 const required=side?Math.max(h,cloudOpen?cloudBottom+reserve+20:0):Math.max(h,areaTop+185+reserve+errorRoom);
 world.style.height=Math.ceil(required)+'px';
 const bottom=required-reserve-errorRoom;let areaLeft,areaRight;
 if(side){areaLeft=cloudOpen?r.right+54:w*.18;areaRight=w-58;}
 else{areaLeft=34;areaRight=w-34;}
 const availableHeight=Math.max(65,bottom-areaTop),bodyHeight=Math.min(wide?255:short?145:210,availableHeight*.76),cx=(areaLeft+areaRight)/2,cy=areaTop+availableHeight*.55;
 layout={cx,cy,bodyHeight,bodyWidth:Math.min(wide?510:short?330:440,(areaRight-areaLeft)*(w>=1000&&w<1100?.57:.68))};
 $('scene-caption').hidden=drawerOpen;world.classList.toggle('scroll-layout',required>h+1);
}
function reset(values=stage===3&&scenarioView==='question'?QUESTIONS[question].a:baseline){playing=false;s=fresh({...values});accumulator=0;last=performance.now();guess=null;controls();update();measure();}
function lesson(){
 const labels=['先猜一猜','動手試一試','把觀察連到概念','換一個情境'];$('cloud-label').textContent=labels[stage];document.querySelectorAll('[data-stage]').forEach(b=>b.setAttribute('aria-current',Number(b.dataset.stage)===stage?'step':'false'));
 $('change-scenario').hidden=stage!==3||scenarioView!=='question';$('next-stage').closest('.cloud-bottom').hidden=stage===3&&scenarioView==='picker';
 const node=$('lesson');if(stage===0)node.innerHTML=`<h1>左右各4 N，<br>停靠的火車會開走嗎？</h1><div class="answers"><button data-guess="right" class="${guess==='right'?'chosen':''}">會向右</button><button data-guess="same" class="${guess==='same'?'chosen':''}">保持靜止</button><button data-guess="left" class="${guess==='left'?'chosen':''}">會向左</button></div><p class="feedback">${guess?'先保留你的猜測，再動手核對。':'本題：初速0、左右各4 N、2 kg、無摩擦。'}</p>`;
 else if(stage===1)node.innerHTML='<h1>只把右力調大，<br>讓火車從站裡出發。</h1><p>打開下方「調整條件」，選右力，把4 N改成8 N。左力與質量先不動，再按播放。</p><p>播放讓時間推進；能否出站由合力決定，不會額外加入引擎推力。</p><button data-load="baseline" class="load-condition">載入停靠起點（暫停並重設時間）</button>';
 else if(stage===2)node.innerHTML='<h1>改變速度的，是合力。</h1><p>從靜止開始，左右各4 N相抵，仍保持靜止。右力改8 N、左力4 N、質量2 kg，合力向右4 N，加速度為2 m/s²。</p><p id="live-equation"></p><p class="feedback">已有速度時會怎樣？到「換題」再比較。操作完成不等於已經理解。</p>';
 else if(scenarioView==='picker'){node.innerHTML='<h1 tabindex="-1">這次想試哪一種？</h1><div class="scenario-grid" role="group" aria-label="選擇一個情境">'+SCENARIO_TITLES.map((title,i)=>`<button data-question="${i}">${title}</button>`).join('')+'</div>';}
 else{const q=QUESTIONS[question];node.innerHTML='<h1 tabindex="-1">'+SCENARIO_TITLES[question]+'</h1><p>'+q.prompt+'</p><p class="observation-prompt">先想一想，試著用自己的話說。</p><button class="reveal-choices" data-reveal-choices aria-expanded="'+showChoices+'" aria-controls="question-choices">'+(showChoices?'收起選項':'需要時看選項')+'</button><div id="question-choices"'+(showChoices?'':' hidden')+'><div class="answers">'+q.choices.map(([id,label])=>`<button data-answer="${id}" class="${answers[question]===id?'chosen':''}">${label}</button>`).join('')+'</div>'+(answers[question]?'<p class="feedback">'+q.feedback[answers[question]]+'</p>':'')+'</div>'+(showComparison?'<section class="comparison-actions" aria-label="載入本題操作條件"><p>'+q.changed+'</p><button class="load-condition" data-load="b">'+q.bLabel+(q.continuous?'（保留當下速度）':'（重設起點）')+'</button></section>':'');}
 $('next-stage').textContent=stage===3?(showComparison?'收起操作':'動手核對 →'):'下一步 →';update();requestAnimationFrame(measure);
}
function enterStage(next){if(next!==stage&&next===3){scenarioView='picker';showChoices=false;showComparison=false;setDrawer(false);}stage=next;lesson();setCloud(true);if(next===2)window.trainReveal?.play();else window.trainReveal?.cancel();}
function pickScenario(){scenarioView='picker';showChoices=false;showComparison=false;setDrawer(false);lesson();requestAnimationFrame(()=>$('lesson').querySelector('[data-question]')?.focus({preventScroll:true}));}
document.querySelectorAll('[data-stage]').forEach(b=>b.onclick=()=>enterStage(Number(b.dataset.stage)));
$('parameter-mode').onchange=()=>{mode=$('parameter-mode').value;controls();measure();};
$('toggle-drawer').onclick=()=>setDrawer(!drawerOpen);$('close-cloud').onclick=()=>setCloud(false);$('open-cloud').onclick=()=>setCloud(true);$('change-scenario').onclick=pickScenario;
$('next-stage').onclick=()=>{if(stage===3){showComparison=!showComparison;lesson();}else enterStage((stage+1)%4);};
$('lesson').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.guess){guess=b.dataset.guess;lesson();}else if(b.dataset.question!==undefined){question=Number(b.dataset.question);scenarioView='question';showChoices=false;showComparison=false;mode=QUESTIONS[question].mode;delete answers[question];reset(QUESTIONS[question].a);setDrawer(false);lesson();requestAnimationFrame(()=>$('lesson').querySelector('h1')?.focus({preventScroll:true}));}else if(b.hasAttribute('data-reveal-choices')){showChoices=!showChoices;lesson();requestAnimationFrame(()=>$('lesson').querySelector('[data-reveal-choices]')?.focus({preventScroll:true}));}else if(b.dataset.answer){answers[question]=b.dataset.answer;lesson();requestAnimationFrame(()=>$('lesson').querySelector(`[data-answer="${b.dataset.answer}"]`)?.focus({preventScroll:true}));}else if(b.dataset.load){const type=b.dataset.load,q=QUESTIONS[question];if(type==='b'&&q.continuous){s.right=q.b.right;controls();update();}else reset(type==='baseline'?baseline:type==='a'?q.a:q.b);if(stage===3)mode=q.mode;controls();update();measure();}};
function apply(value){s[mode]=value;controls();update();measure();}
$('parameter').oninput=()=>apply(Number($('parameter').value));
function commit(){const e=$('parameter-number'),raw=e.value.trim(),v=Number(raw),m=modes[mode];if(!raw||!Number.isFinite(v)||v<m.min||v>m.max||Math.abs((v-m.min)/m.step-Math.round((v-m.min)/m.step))>1e-6){$('input-error').textContent=`請輸入 ${m.min}–${m.max}，每次 ${m.step}；這次輸入未套用。`;e.setAttribute('aria-invalid','true');measure();return;}apply(v);}
$('parameter-number').onchange=commit;$('parameter-number').onkeydown=e=>{if(e.key==='Enter'){commit();e.currentTarget.blur();}};
$('play').onclick=()=>{if(phase!=='experiment')return;playing=!playing;accumulator=0;last=performance.now();update();};$('reset').onclick=()=>{if(phase!=='experiment')return;reset();lesson();};$('step').onclick=()=>{if(playing||!scene||phase!=='experiment')return;for(let i=0;i<12;i++)advance(s,1/120);update();};
$('info').onclick=()=>{$('information').showModal();$('metrics').textContent=`位置 ${format(s.x)} m；時間 ${format(s.t)} s；桌機即時量測 ${Math.round(scene?.fps||0)} FPS。`;};$('close-info').onclick=()=>$('information').close();$('simple').onchange=()=>scene?.quality($('simple').checked);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&drawerOpen&&!$('information').open){setDrawer(false);$('toggle-drawer').focus();}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing){playing=false;update();}});addEventListener('resize',measure);visualViewport?.addEventListener('resize',measure);
new ResizeObserver(measure).observe($('drawer'));new ResizeObserver(measure).observe($('cloud'));new ResizeObserver(measure).observe(document.querySelector('.transport'));
function completeIntro(){introTime=INTRO_DURATION;phase='experiment';playing=false;s=fresh(baseline);stage=0;mode='right';accumulator=0;document.body.classList.remove('in-intro');controls();lesson();setCloud(true);setDrawer(false);last=performance.now();update();}
$('skip-intro').onclick=completeIntro;
controls();lesson();setCloud(false);setDrawer(false);
function annotations(box){
 const w=innerWidth,scale=w<600?3.6:Math.min(11,w*.009),y=box.top+(box.bottom-box.top)*.57;
 for(const[key,labelId,vectorId,color]of[['left','left-label','left-vector','#ffb2c6'],['right','right-label','right-vector','#97f0ee']]){
  const value=s[key],dir=s[key+'Direction']??(key==='left'?-1:1),length=value*scale,near=key==='left'?box.left-14:box.right+14,outer=key==='left'?near-length:near+length;
  const start=key==='left'?(dir<0?near:outer):(dir>0?near:outer),end=dir>0?start+length:start-length,head=Math.min(8,length*.35),group=$(vectorId),label=$(labelId);group.style.color=color;group.style.stroke=color;group.style.fill=color;group.hidden=value===0;group.style.display=value?'':'none';group.querySelector('line').setAttribute('x1',start);group.querySelector('line').setAttribute('x2',end-dir*head*.8);group.querySelector('line').setAttribute('y1',y);group.querySelector('line').setAttribute('y2',y);group.querySelector('path').setAttribute('d',`M${end} ${y}L${end-dir*head} ${y-head*.65}L${end-dir*head} ${y+head*.65}Z`);
  label.textContent=`${key==='left'?'左力':'右力'} ${value} N ${value?(dir>0?'→':'←'):''}`;label.style.left=Math.max(label.offsetWidth/2+8,Math.min(w-label.offsetWidth/2-8,(near+outer)/2))+'px';label.style.top=(y-10)+'px';
 }
 $('speed').style.left=Math.min(w-$('speed').offsetWidth/2-12,box.right-20)+'px';$('speed').style.top=Math.max(112,box.top-17)+'px';
}
async function boot(){try{const{createForestScene}=await import('./scene.mjs');scene=createForestScene($('scene'));$('loading').hidden=true;$('skip-intro').disabled=false;last=performance.now();update();measure();if(matchMedia('(prefers-reduced-motion: reduce)').matches)completeIntro();
 window.forestPreview={get state(){return{...s,forces:forces(s),playing,stage,question,mode,drawerOpen,cloudOpen,phase,introTime,scenarioView,showChoices,showComparison}},get metrics(){return{fps:scene.fps,train:scene.geometry,wheel:scene.wheelAngle,layout:{...layout},steam:steam.metrics}}};
 let smokeAt=performance.now();
 function frame(now){requestAnimationFrame(frame);const dt=Math.min(.1,Math.max(0,(now-last)/1000));last=now;if(document.hidden){smokeAt=now;return;}if(phase==='intro'){introTime=Math.min(INTRO_DURATION,introTime+dt);if(introTime>=INTRO_DURATION)completeIntro();}else if(playing){accumulator+=dt;while(accumulator>=1/120){advance(s,1/120);accumulator-=1/120;}}if(now-drawAt<(scene.simple?1000/30:1000/60))return;const opening=phase==='intro'?{x:-6*Math.pow(1-introTime/INTRO_DURATION,3)}:null;const box=scene.render(s,layout,now,opening);window.trainRevealAnchor=box;if(phase==='experiment')annotations(box);const vaporDt=Math.min(.1,Math.max(0,(now-smokeAt)/1000));smokeAt=now;steam.draw(vaporDt,box.chimney,phase==='experiment'&&cloudOpen?$('cloud').getBoundingClientRect():null,phase==='intro'||playing);drawAt=now;if(now-uiAt>80){update();uiAt=now;}}requestAnimationFrame(frame);
 }catch(e){$('loading').hidden=false;$('loading').textContent='無法載入立體場景：'+e.message+'。請確認網路及WebGL2支援，再重新整理。';console.error(e);}}
boot();
