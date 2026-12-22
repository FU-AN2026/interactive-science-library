// Keep the B animation and original click handling unchanged.
if(!new URLSearchParams(location.search).has('style'))history.replaceState(null,'',location.pathname+'?style=color');
const script=document.createElement('script');script.src='category.js';script.onload=()=>document.querySelector('#variant').textContent='聲音與音樂 · 點選一個開始探索';document.body.append(script);
