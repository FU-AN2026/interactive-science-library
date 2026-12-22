// Keep the original controls and listeners; only their container changes.
// The library supplies the visible part of this iframe, never simulation state.
export function installTransport(controls, {label='播放控制'}={}) {
  if(!controls || document.querySelector('.transport-dock')) return;
  const dock=document.createElement('section'),space=document.createElement('div');
  dock.className='transport-dock';dock.setAttribute('aria-label',label);
  space.className='transport-space';space.setAttribute('aria-hidden','true');
  controls.classList.add('docked-controls');
  dock.append(controls);document.body.append(space,dock);
  const embedded=parent!==window;let host=null,raf=0,lastHeight=70,publishTimer=0;
  document.documentElement.classList.add('has-transport-dock');
  document.documentElement.dataset.embedded=String(embedded);
  function place(){
    raf=0;const vv=window.visualViewport;
    if(embedded&&!host)return;
    const visible=host || {top:vv?.offsetTop||0,bottom:(vv?.offsetTop||0)+(vv?.height||innerHeight),height:vv?.height||innerHeight,visible:true};
    const measured=dock.getBoundingClientRect().height;if(measured)lastHeight=measured;
    const height=lastHeight;
    document.documentElement.style.setProperty('--transport-height',`${Math.ceil(height)+20}px`);
    document.documentElement.style.setProperty('--host-height',`${visible.height}px`);document.documentElement.style.setProperty('--visible-bottom',`${visible.bottom}px`);
    document.documentElement.classList.toggle('compact-layout',(visible.width||innerWidth)<=1100);
    document.documentElement.classList.toggle('short-layout',visible.height<800&&(visible.width||innerWidth)>visible.height);
    document.documentElement.classList.toggle('very-short-layout',visible.height<500&&(visible.width||innerWidth)>700);
    const enough=!embedded && visible.visible && visible.bottom-visible.top>=height+12;
    dock.hidden=!enough;
    if(enough)dock.style.top=`${Math.max(visible.top+6,visible.bottom-height-8)}px`;
  }
  function schedule(){if(!raf)raf=requestAnimationFrame(place);}
  new ResizeObserver(schedule).observe(dock);
  addEventListener('resize',schedule);visualViewport?.addEventListener('resize',schedule);visualViewport?.addEventListener('scroll',schedule);
  if(embedded){
    dock.hidden=true;
    function publish(){
      publishTimer=0;
      parent.postMessage({type:'tool-player-state',label,buttons:[...controls.querySelectorAll('button[id]')].filter(b=>!b.hidden&&getComputedStyle(b).display!=='none').map(b=>({id:b.id,text:b.textContent.trim(),disabled:b.disabled,primary:b.classList.contains('primary')||b.classList.contains('play'),name:b.getAttribute('aria-label')||b.textContent.trim()})),clock:controls.querySelector('output')?.textContent||((controls.querySelector('#time')?.textContent||'')+(controls.querySelector('#time')?' s':''))},location.origin);
    }
    function publishSoon(){if(!publishTimer)publishTimer=setTimeout(publish,80);}
    new MutationObserver(publishSoon).observe(controls,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['disabled','aria-label']});
    addEventListener('message',e=>{
      if(e.source!==parent || e.origin!==location.origin)return;
      if(e.data?.type==='tool-player-action'){
        const button=[...controls.querySelectorAll('button[id]')].find(b=>b.id===e.data.id);
        if(button&&!button.disabled)button.click();publishSoon();return;
      }
      if(e.data?.type==='tool-player-size'&&Number.isFinite(e.data.height)){
        document.documentElement.style.setProperty('--transport-height',`${Math.min(200,Math.max(70,e.data.height+20))}px`);return;
      }
      if(e.data?.type!=='tool-visible-viewport')return;
      const v=e.data.viewport;
      if(!v || ![v.top,v.bottom,v.height].every(Number.isFinite) || v.height<=0)return;
      host=v;schedule();
    });
    parent.postMessage({type:'tool-viewport-ready'},location.origin);
    publish();
  }
  schedule();
}
