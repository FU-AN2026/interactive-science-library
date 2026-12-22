// Task115: display preference only, never authentication.
document.documentElement.dataset.check=new URLSearchParams(location.search).get('check')==='1'?'1':'0';
document.addEventListener('DOMContentLoaded',()=>{
 const check=document.documentElement.dataset.check==='1';
 const dev=e=>{if(e)e.setAttribute('data-check-only','');};
 for(const e of document.querySelectorAll('#effect-clock,#effect-time,#view-left,#view-right,#view-reset,#loading-debug,.debug,.validation'))dev(e);
 for(const e of document.querySelectorAll('p,small,footer span,header>a,.eyebrow')){const t=e.textContent.trim();if(/本機|未上線|未發布|未驗證|施工|驗證狀態|設定圖與試用對照|沒有帳號|不收集作答|不自動評分/.test(t))dev(e);}
 for(const a of document.querySelectorAll('a'))if(/正本|試用紀錄|設定圖與試用對照|新舊工具比較|一步返回|山谷回聲候選圖/.test(a.textContent))dev(a);
 for(const e of document.querySelectorAll('#guide-body>.small'))e.remove();
 for(const e of document.querySelectorAll('p'))if(/學生先操作、口述，再由老師接話|本輪為本機教學模型。視覺與提示不代替實測或學生學習證據/.test(e.textContent))e.remove();
 for(const e of document.querySelectorAll('#legend,.explanation>.muted')){if(!e.closest('details')){const d=document.createElement('details');const s=document.createElement('summary');s.textContent='想知道更多';d.append(s);e.before(d);d.append(e);}}
 for(const a of document.querySelectorAll('#teacher-link'))a.textContent='想知道更多 ↗';
 for(const p of document.querySelectorAll('#conditions>p,.settings>p'))dev(p);
 for(const e of document.querySelectorAll('a[href]')){const h=e.getAttribute('href');if(!h||h[0]==='#')continue;try{const u=new URL(h,location.href);if(u.origin===location.origin&&/\.html$/.test(u.pathname)){if(check)u.searchParams.set('check','1');else u.searchParams.delete('check');e.href=u.href;}}catch{}}
 const syncFrames=()=>{for(const f of document.querySelectorAll('iframe[src]')){try{const u=new URL(f.getAttribute('src'),location.href);if(u.origin!==location.origin||!u.pathname.endsWith('.html'))continue;if(check)u.searchParams.set('check','1');else u.searchParams.delete('check');if(f.src!==u.href)f.src=u.href;}catch{}}};syncFrames();new MutationObserver(syncFrames).observe(document.documentElement,{subtree:true,attributes:true,attributeFilter:['src'],childList:true});
 // Text may be updated by the experiment; preserve existing handlers and aria-expanded.
 const icons=()=>{const fixed=document.getElementById("fixed");if(fixed)fixed.toggleAttribute("data-check-only",fixed.textContent.includes("換題會載入"));for(const e of document.querySelectorAll('#fold,#close-conditions,#settings-close,#practice-back,.echo-return,.top>a')){const expanded=e.getAttribute('aria-expanded');const label=e.id==='fold'?(expanded==='false'?'展開題目':'收起題目'):(e.id.includes('close')?'收合調整條件':'返回');e.setAttribute('aria-label',label);const text=e.id==='fold'?(expanded==='false'?'⌄':'×'):(e.id.includes('close')?'×':'←');if(e.textContent!==text)e.textContent=text;}};icons();new MutationObserver(icons).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['aria-expanded']});
});
