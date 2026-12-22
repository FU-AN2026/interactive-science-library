'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const SR = 44100;
  const names = {piano:'鋼琴', violin:'小提琴', cello:'大提琴', recorder:'直笛'};
  const shapes = {sine:'正弦波', triangle:'三角波', square:'方波', sawtooth:'鋸齒波'};
  const lab = {A:{frequency:440, amplitude:.5, shape:'sine'}, B:{frequency:660, amplitude:.5, shape:'sine'}};
  const chosen = {A:'piano', B:'violin'};
  const cache = new Map();
  const periodicCache = new Map();
  let lockMode='none', animationFrame=0, lastLiveDraw=0;
  let context, manifest, currentPiece='canon', sources=[], playbackId=0, active=null, tab='lab';
  const epochs = {instruments:0, music:0};
  let instrumentData={}, originalData, melodyData;
  let liveDatasets={A:null,B:null};

  const setStatus = text => { $('status').textContent=text; };
  function audioContext() {
    const Constructor=window.AudioContext || window.webkitAudioContext;
    if(!Constructor) throw new Error('這個瀏覽器不支援音訊，請用較新的 Safari、Chrome 或 Edge。');
    if(!context) context=new Constructor();
    return context;
  }
  function noteLabel(hz) {
    const midi=Math.round(69+12*Math.log2(hz/440));
    const labels=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
    const exact=440*2**((midi-69)/12);
    return `${labels[(midi%12+12)%12]}${Math.floor(midi/12)-1}${Math.abs(hz-exact)>.5?' 附近':''}`;
  }
  const midiLabel = n => noteLabel(440*2**((n-69)/12));
  function stop(announce=true) {
    playbackId++;
    cancelAnimationFrame(animationFrame); animationFrame=0;
    const wasLive=active?.kind==='lab';
    const old=sources; sources=[]; active=null;
    if(context) {
      const now=context.currentTime;
      old.forEach(({source,gain}) => {
        try {
          gain.gain.cancelScheduledValues(now);
          gain.gain.setValueAtTime(gain.gain.value,now);
          gain.gain.linearRampToValueAtTime(0,now+.025);
          source.stop(now+.026);
        } catch (_) { /* A scheduled source may already have ended. */ }
      });
    }
    $('music-progress').style.setProperty('--progress','0%');
    if(wasLive){markPlaying(null);renderLab();}
    if(announce) setStatus('已停止播放。可以繼續看圖或換一組比較。');
  }
  function makeSynth(frequency,amplitude,shape,seconds=2) {
    const data=new Float32Array(Math.round(SR*seconds));
    // A finite Fourier series is used for non-sine shapes. The same PCM data
    // drives playback and the graphs; harmonics above Nyquist are excluded.
    const harmonics=Math.min(35,Math.floor((SR/2-100)/frequency));
    for(let k=1;k<=harmonics;k++) {
      let coefficient=0;
      if(shape==='sine') coefficient=k===1?1:0;
      if(shape==='square') coefficient=k%2?1/k:0;
      if(shape==='triangle') coefficient=k%2?((-1)**((k-1)/2))/(k*k):0;
      if(shape==='sawtooth') coefficient=(-1)**(k+1)/k;
      if(!coefficient)continue;
      const omega=2*Math.PI*frequency*k/SR;
      for(let i=0;i<data.length;i++) data[i]+=coefficient*Math.sin(omega*i);
    }
    let peak=0;for(const value of data)peak=Math.max(peak,Math.abs(value));
    const factor=peak?amplitude/peak:0;
    for(let i=0;i<data.length;i++)data[i]*=factor;
    return {data, rate:SR, duration:seconds};
  }
  function markPlaying(key) {
    ['A','B'].forEach(id=>{
      $('play-'+id).textContent=id===key?`■ 停止 ${id}`:`▶ 播放 ${id}`;
      $('play-'+id).setAttribute('aria-pressed',String(id===key));
      $('play-'+id).closest('.panel').classList.toggle('is-playing',id===key);
    });
  }
  function periodicWave(ctx,state) {
    const count=Math.min(35,Math.floor((ctx.sampleRate/2-100)/state.frequency));
    const key=state.shape+':'+count;
    if(periodicCache.has(key))return periodicCache.get(key);
    const real=new Float32Array(count+1),imaginary=new Float32Array(count+1);
    for(let k=1;k<=count;k++){
      if(state.shape==='sine')imaginary[k]=k===1?1:0;
      if(state.shape==='square')imaginary[k]=k%2?1/k:0;
      if(state.shape==='triangle')imaginary[k]=k%2?((-1)**((k-1)/2))/(k*k):0;
      if(state.shape==='sawtooth')imaginary[k]=(-1)**(k+1)/k;
    }
    let peak=0;
    for(let phase=0;phase<2048;phase++){
      let value=0;for(let k=1;k<=count;k++)value+=imaginary[k]*Math.sin(2*Math.PI*k*phase/2048);
      peak=Math.max(peak,Math.abs(value));
    }
    for(let k=1;k<=count;k++)imaginary[k]/=peak || 1;
    const wave=ctx.createPeriodicWave(real,imaginary,{disableNormalization:true});
    periodicCache.set(key,wave);return wave;
  }
  function smoothParameter(param,value) {
    const now=context.currentTime;
    if(param.cancelAndHoldAtTime)param.cancelAndHoldAtTime(now);
    else{const current=param.value;param.cancelScheduledValues(now);param.setValueAtTime(current,now);}
    param.setTargetAtTime(value,now,.012);
  }
  function updateLiveLab(key) {
    if(active?.kind!=='lab' || active.key!==key)return;
    const wave=periodicWave(context,lab[key]);
    if(active.wave!==wave){active.source.setPeriodicWave(wave);active.wave=wave;}
    smoothParameter(active.source.frequency,lab[key].frequency);
    smoothParameter(active.amplitude.gain,lab[key].amplitude);
  }
  async function playLab(key) {
    if(active?.kind==='lab' && active.key===key){stop();return;}
    stop(false);const id=playbackId;
    try{
      const ctx=audioContext();await ctx.resume();if(id!==playbackId)return;
      const source=ctx.createOscillator(),amplitude=ctx.createGain(),analyser=ctx.createAnalyser(),gain=ctx.createGain();
      const wave=periodicWave(ctx,lab[key]);source.setPeriodicWave(wave);source.frequency.value=lab[key].frequency;
      amplitude.gain.value=lab[key].amplitude;analyser.fftSize=4096;analyser.smoothingTimeConstant=0;
      source.connect(amplitude);amplitude.connect(analyser);analyser.connect(gain);gain.connect(ctx.destination);
      const start=ctx.currentTime+.015;gain.gain.setValueAtTime(0,start);
      gain.gain.linearRampToValueAtTime(Number($('volume').value)/100*.35,start+.025);
      sources=[{source,gain}];
      active={kind:'lab',key,id,start,duration:Infinity,source,wave,amplitude,analyser,liveData:new Float32Array(analyser.fftSize),dataset:null};
      source.onended=()=>{source.disconnect();amplitude.disconnect();analyser.disconnect();gain.disconnect();};
      source.start(start);markPlaying(key);lastLiveDraw=0;
      setStatus(`▶ ${key} 持續播放中。現在可拖曳未固定的滑桿，或按停止結束。`);
      animationFrame=requestAnimationFrame(progress);
    }catch(error){if(id===playbackId){stop(false);setStatus(`無法播放：${error.message}`);}}
  }
  function applyLocks() {
    $('lab-panels').classList.toggle('manual-open',lockMode==='none');
    const frequencyLocked=lockMode==='frequency'||lockMode==='both';
    const amplitudeLocked=lockMode==='amplitude'||lockMode==='both';
    ['A','B'].forEach(key=>{
      $('freq-'+key).disabled=frequencyLocked;$('amp-'+key).disabled=amplitudeLocked;
      $('shape-'+key).disabled=lockMode==='frequency'||lockMode==='amplitude';
      ['freq','amp'].forEach(control=>{
        $('manual-'+control+'-'+key).hidden=lockMode!=='none';
        $(control+'-number-'+key).disabled=lockMode!=='none';
        syncNumberInput(key,control,true);
      });
    });
    $('note-target').disabled=frequencyLocked;
    $('note-keys').querySelectorAll('button').forEach(button=>button.disabled=frequencyLocked);
    $('lock-description').textContent=lockMode==='none'?'持續播放時可調整頻率、振幅與波形。按停止結束。':
      lockMode==='frequency'?'頻率與波形保持不變；拖曳振幅，聽響度與看波形高度的變化。':
      lockMode==='amplitude'?'振幅與波形保持不變；拖曳頻率，聽音調與看週期間距的變化。':
      '頻率與振幅保持不變；切換基本波形，比較音色。';
  }
  async function loadAudio(file) {
    if(!cache.has(file)) {
      const task=(async()=>{
        const response=await fetch(`sound-assets/${file}`,{signal:AbortSignal.timeout(20000)});
        if(!response.ok)throw new Error(`音檔未載入（${response.status}）。請確認網路後再按播放重試。`);
        const decoded=await audioContext().decodeAudioData(await response.arrayBuffer());
        const data=new Float32Array(decoded.length);
        for(let ch=0;ch<decoded.numberOfChannels;ch++){
          const samples=decoded.getChannelData(ch);
          for(let i=0;i<data.length;i++)data[i]+=samples[i]/decoded.numberOfChannels;
        }
        return {data,rate:decoded.sampleRate,duration:decoded.duration};
      })();
      cache.set(file,task);
      task.catch(()=>cache.delete(file));
    }
    return cache.get(file);
  }
  async function play(getDataset,label,kind='other') {
    stop(false);
    const id=playbackId;
    setStatus(`正在準備：${label}…`);
    try {
      // Resume on the user's click, before waiting for downloads.
      const ctx=audioContext(); await ctx.resume();
      const dataset=await getDataset();
      if(id!==playbackId)return;
      const buffer=ctx.createBuffer(1,dataset.data.length,dataset.rate);
      buffer.copyToChannel(dataset.data,0);
      const source=ctx.createBufferSource(); source.buffer=buffer;
      const gain=ctx.createGain(); source.connect(gain);gain.connect(ctx.destination);
      const start=ctx.currentTime+.04, end=start+dataset.duration;
      const volume=Number($('volume').value)/100*.35;
      gain.gain.setValueAtTime(0,start);
      gain.gain.linearRampToValueAtTime(volume,start+.02);
      gain.gain.setValueAtTime(volume,Math.max(start+.02,end-.03));
      gain.gain.linearRampToValueAtTime(0,end);
      sources=[{source,gain}]; active={kind,start,duration:dataset.duration,dataset,id};
      source.onended=()=>{
        if(id!==playbackId)return;
        sources=[];active=null;setStatus(`播放完成：${label}。再比較另一種聲音。`);
        if(kind==='original')$('music-progress').style.setProperty('--progress','100%');
      };
      source.start(start);setStatus(`▶ 播放中：${label}`);
      animationFrame=requestAnimationFrame(progress);
    } catch(error) {
      if(id===playbackId)setStatus(`無法播放：${error.message} 可重新按播放重試。`);
    }
  }
  function canvasBase(id, xmax, title, ymax=1) {
    const canvas=$(id), width=Math.max(260,canvas.getBoundingClientRect().width || 460);
    const height=canvas.getBoundingClientRect().height || 175;
    const dpr=Math.min(window.devicePixelRatio||1,2);
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    const c=canvas.getContext('2d');c.scale(dpr,dpr);
    const bounds={left:42,top:12,width:width-55,height:height-42};
    c.fillStyle='#f8fbfc';c.fillRect(0,0,width,height);
    c.strokeStyle='#dce8eb';c.lineWidth=1;
    for(let j=0;j<=4;j++){
      const x=bounds.left+bounds.width*j/4;
      c.beginPath();c.moveTo(x,bounds.top);c.lineTo(x,bounds.top+bounds.height);c.stroke();
      c.fillStyle='#52686d';c.font='11px system-ui';c.textAlign='center';
      c.fillText((xmax*j/4).toFixed(xmax<10?2:0),x,height-12);
    }
    for(let j=0;j<=4;j++){
      const y=bounds.top+bounds.height*j/4;
      c.beginPath();c.moveTo(bounds.left,y);c.lineTo(bounds.left+bounds.width,y);c.stroke();
      c.textAlign='right';c.fillText((ymax*(1-j/2)).toFixed(1),bounds.left-6,y+4);
    }
    c.textAlign='left';c.fillText(title,6,height-1);
    return {c,bounds};
  }
  function drawWave(id,dataset,color= '#087b79',offset=0,dashed=false) {
    if(!dataset)return;
    const {c,bounds:b}=canvasBase(id,20,'時間（ms）');
    const size=Math.round(dataset.rate*.02), start=Math.max(0,Math.min(Math.round(offset*dataset.rate),dataset.data.length-size));
    c.strokeStyle=color;c.lineWidth=1.8;if(dashed)c.setLineDash([6,3]);
    c.beginPath();
    for(let i=0;i<size;i++){
      const value=dataset.data[start+i]||0;
      const x=b.left+b.width*i/(size-1),y=b.top+b.height*(.5-.5*value);
      if(i===0)c.moveTo(x,y);else c.lineTo(x,y);
    }
    c.stroke();c.setLineDash([]);
  }
  function drawEnvelope(id,dataset,color='#087b79') {
    if(!dataset)return;
    const {c,bounds:b}=canvasBase(id,dataset.duration,'時間（秒）');
    const step=Math.max(1,Math.floor(dataset.data.length/b.width));
    c.strokeStyle=color;c.lineWidth=1.2;
    for(let x=0;x<Math.ceil(b.width);x++){
      const start=x*step;let low=0,high=0;
      for(let i=start;i<Math.min(start+step,dataset.data.length);i++){low=Math.min(low,dataset.data[i]);high=Math.max(high,dataset.data[i]);}
      c.beginPath();c.moveTo(b.left+x,b.top+b.height*(.5-high*.5));c.lineTo(b.left+x,b.top+b.height*(.5-low*.5));c.stroke();
    }
  }
  function spectrum(dataset,offset=.2) {
    const n=4096, real=new Float64Array(n), imaginary=new Float64Array(n);
    const start=Math.max(0,Math.min(Math.round(offset*dataset.rate),dataset.data.length-n));
    for(let i=0;i<n;i++)real[i]=(dataset.data[start+i]||0)*(.5-.5*Math.cos(2*Math.PI*i/(n-1)));
    for(let i=1,j=0;i<n;i++){
      let bit=n>>1;for(;j&bit;bit>>=1)j^=bit;j^=bit;
      if(i<j){const value=real[i];real[i]=real[j];real[j]=value;}
    }
    for(let len=2;len<=n;len<<=1){
      const angle=-2*Math.PI/len;
      for(let i=0;i<n;i+=len){
        for(let j=0;j<len/2;j++){
          const cos=Math.cos(angle*j),sin=Math.sin(angle*j),k=i+j+len/2;
          const u=real[k]*cos-imaginary[k]*sin,v=real[k]*sin+imaginary[k]*cos;
          real[k]=real[i+j]-u;imaginary[k]=imaginary[i+j]-v;
          real[i+j]+=u;imaginary[i+j]+=v;
        }
      }
    }
    const bins=[];for(let i=0;i<=Math.floor(4000*n/dataset.rate);i++)bins.push(Math.hypot(real[i],imaginary[i])*4/n);
    return {bins,step:dataset.rate/n};
  }
  function drawSpectrum(id,dataset,color,offset=.2) {
    if(!dataset)return;
    const result=spectrum(dataset,offset),{c,bounds:b}=canvasBase(id,4000,'頻率（Hz）');
    c.strokeStyle=color;c.lineWidth=1.6;c.beginPath();
    result.bins.forEach((amplitude,i)=>{
      const x=b.left+b.width*i*result.step/4000,y=b.top+b.height*(1-Math.min(amplitude,1));
      if(i===0)c.moveTo(x,y);else c.lineTo(x,y);
    });c.stroke();
    // Spectrum amplitudes have a 0..1 axis (not a bipolar pressure axis).
    c.fillStyle='#f8fbfc';c.fillRect(0,0,38,b.top+b.height+8);c.fillStyle='#52686d';c.textAlign='right';c.font='11px system-ui';
    for(let j=0;j<=4;j++)c.fillText((1-j/4).toFixed(2),36,b.top+b.height*j/4+4);
  }
  function syncNumberInput(key,control,force=false) {
    const input=$(control+'-number-'+key);
    if(!input || (!force && input.dataset.dirty==='true'))return;
    const value=lab[key][control==='freq'?'frequency':'amplitude'];
    // Piano note presets retain their existing exact pitch, not the slider's rounding.
    input.value=value.toFixed(control==='amp'?2:value%1?2:0);
    input.dataset.dirty='false';input.setAttribute('aria-invalid','false');
    $(control+'-message-'+key).textContent='';
  }
  function addNumberInput(key,control) {
    const slider=$(control+'-'+key),isFrequency=control==='freq';
    const name=isFrequency?'頻率':'振幅',min=Number(slider.min),max=Number(slider.max),step=Number(slider.step);
    const row=document.createElement('div');row.className='manual-value';row.id='manual-'+control+'-'+key;
    row.innerHTML=`<div class="number-entry"><label for="${control}-number-${key}">輸入${name}</label><input id="${control}-number-${key}" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" aria-label="聲音 ${key} 的${name}數字輸入" aria-describedby="${control}-help-${key} ${control}-message-${key}" aria-invalid="false">${isFrequency?'<span>Hz</span>':''}</div><p class="number-help" id="${control}-help-${key}">${min}–${max}${isFrequency?' Hz':''}；每次 ${step}${isFrequency?' Hz':'（相對值）'}。按 Enter 或離開欄位套用。</p><p class="number-message" id="${control}-message-${key}" aria-live="polite"></p>`;
    slider.closest('.control').after(row);
    const input=$(control+'-number-'+key),message=$(control+'-message-'+key);
    function commit() {
      if(input.disabled || input.dataset.dirty!=='true')return;
      const raw=input.value.trim();let error='';
      const value=Number(raw);
      if(!raw)error=`請輸入${name}；目前聲音維持原值。`;
      else if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw) || !Number.isFinite(value))error='請輸入有效數字；目前聲音維持原值。';
      else if(value<min || value>max)error=`請輸入 ${min}–${max}${isFrequency?' Hz':' 的相對振幅'}；目前聲音維持原值。`;
      else if(Math.abs((value-min)/step-Math.round((value-min)/step))>1e-7)error=`${name}請以 ${step}${isFrequency?' Hz':'（相對值）'} 為間隔輸入；目前聲音維持原值。`;
      if(error){input.setAttribute('aria-invalid','true');message.textContent=error;return;}
      // Reuse the slider's own grid and live-update path. Never stop/restart audio.
      slider.value=String(value);slider.dispatchEvent(new Event('input',{bubbles:true}));
    }
    input.addEventListener('input',()=>{
      input.dataset.dirty='true';input.setAttribute('aria-invalid','false');
      message.textContent='尚未套用；按 Enter 或離開欄位後確認。';
    });
    input.addEventListener('blur',commit);
    input.addEventListener('keydown',event=>{
      if(event.key==='Enter'){event.preventDefault();commit();}
      if(event.key==='Escape'){event.preventDefault();syncNumberInput(key,control,true);}
    });
    syncNumberInput(key,control,true);
  }
  function arrangeLabComparison() {
    // Move the existing canvases and controls without replacing their nodes or
    // event handlers. The running audio graph and the instrument tab stay intact.
    const panels=$('lab-panels');
    const waveRow=document.createElement('div'),spectrumRow=document.createElement('div');
    waveRow.className='lab-plot-row lab-wave-row';waveRow.setAttribute('aria-label','A 與 B 的波形比較');
    spectrumRow.className='lab-plot-row lab-spectrum-row';spectrumRow.setAttribute('aria-label','A 與 B 的頻譜比較');
    const help=document.createElement('details');help.className='lab-input-help';
    const summary=document.createElement('summary');summary.textContent='數值範圍與輸入說明';help.append(summary);
    ['A','B'].forEach(key=>{
      const panel=$('play-'+key).closest('.panel');
      waveRow.append($('wave-'+key).closest('figure'));
      const spectrumFigure=$('spectrum-'+key).closest('figure');
      spectrumFigure.querySelector('figcaption').prepend(key+' · ');spectrumRow.append(spectrumFigure);
      ['freq','amp'].forEach(control=>{
        const slider=$(control+'-'+key),label=slider.closest('.control'),manual=$('manual-'+control+'-'+key);
        const field=document.createElement('div');field.className='lab-field';label.before(field);field.append(label,manual);
        if(control==='freq')field.append($('note-'+key));
        const description=$(control+'-help-'+key);description.prepend(key+' · ');help.append(description);
      });
    });
    panels.before(waveRow);panels.after(help,spectrumRow);
  }
  function buildPanels() {
    $('lab-panels').innerHTML=['A','B'].map(key=>`<article class="panel ${key==='B'?'b':''}"><div class="panel-top"><div class="label-title"><span class="badge">${key}</span><h3>聲音 ${key}</h3></div><button class="play" id="play-${key}">▶ 播放 ${key}</button></div><label class="control"><span class="control-top">頻率 <output id="freq-out-${key}"></output></span><input id="freq-${key}" aria-label="聲音 ${key} 的頻率" type="range" min="220" max="1047" step="1" value="${lab[key].frequency}"></label><p class="note-readout" id="note-${key}"></p><label class="control"><span class="control-top">振幅 <output id="amp-out-${key}"></output></span><input id="amp-${key}" aria-label="聲音 ${key} 的相對振幅" type="range" min="0" max="1" step=".01" value=".5"></label><label class="wave-select">基本波形 <select id="shape-${key}" aria-label="聲音 ${key} 的基本波形">${Object.entries(shapes).map(([value,label])=>`<option value="${value}">${label}</option>`).join('')}</select></label><figure><figcaption>${key==='B'?'B 虛線':'A 實線'} · 相同 20 ms 時窗／±1 振幅</figcaption><canvas id="wave-${key}" role="img" aria-label="聲音 ${key} 的時間波形"></canvas></figure><figure><figcaption>頻譜 · 0–4000 Hz／相同相對振幅刻度</figcaption><canvas class="spectrum" id="spectrum-${key}" role="img" aria-label="聲音 ${key} 的頻譜"></canvas></figure></article>`).join('');
    $('instrument-panels').innerHTML=['A','B'].map(key=>`<article class="panel ${key==='B'?'b':''}"><div class="panel-top"><span class="badge">${key}</span><label>樂器 <select id="instrument-${key}" aria-label="樂器比較 ${key} 的聲源"></select></label><button id="play-instrument-${key}" class="play">▶ 播放 ${key}</button></div><p class="note-readout">C5／Do · 同一音高基準</p><figure><figcaption>起音、持續、衰減 · 振幅刻度 ±1</figcaption><canvas class="envelope" id="envelope-instrument-${key}" role="img" aria-label="樂器 ${key} 的聲音包絡"></canvas></figure><figure><figcaption>${key==='B'?'B 虛線':'A 實線'} · 放大 20 ms／相同振幅刻度</figcaption><canvas id="wave-instrument-${key}" role="img" aria-label="樂器 ${key} 的時間波形"></canvas></figure><figure><figcaption>泛音分布 · 0–4000 Hz／同一刻度</figcaption><canvas class="spectrum" id="spectrum-instrument-${key}" role="img" aria-label="樂器 ${key} 的頻譜"></canvas></figure><div id="credit-${key}" class="credit"></div></article>`).join('');
    const options=Object.entries(names).map(([key,name])=>`<option value="${key}">${name}</option>`).join('');
    ['instrument-A','instrument-B','melody-instrument'].forEach(id=>{$(id).innerHTML=options;});
    $('instrument-B').value='violin';
    ['A','B'].forEach(key=>{
      ['freq','amp'].forEach(control=>addNumberInput(key,control));
      ['freq','amp','shape'].forEach(control=>$(control+'-'+key).addEventListener('input',()=>{
        if($(control+'-'+key).disabled)return;
        if(control==='freq')lab[key].frequency=Number($('freq-'+key).value);
        if(control==='amp')lab[key].amplitude=Number($('amp-'+key).value);
        if(control==='shape')lab[key].shape=$('shape-'+key).value;
        if(control!=='shape')syncNumberInput(key,control,true);
        updateLiveLab(key);renderLab();
        setStatus(active?.kind==='lab'?`▶ ${active.key} 持續播放中，波形與聲音同步更新。`:'參數已更新。按播放聽聽現在的聲音。');
      }));
      $('play-'+key).addEventListener('click',()=>playLab(key));
      $('instrument-'+key).addEventListener('change',()=>{stop(false);chosen[key]=$('instrument-'+key).value;renderInstruments();});
      $('play-instrument-'+key).addEventListener('click',()=>play(async()=>{
        await ready;const data=await loadAudio(manifest.instruments[chosen[key]].file);
        instrumentData[key]=data;drawInstruments();return data;
      },`${names[chosen[key]]} C5`));
    });
    arrangeLabComparison();
    const keys=[['A3',220,'La'],['C4',261.625565,'Do'],['E4',329.627557,'Mi'],['G4',391.995436,'Sol'],['C5',523.251131,'Do']];
    keys.forEach(([note,hz,solfege])=>{
      const button=document.createElement('button');button.innerHTML=`${note}<small>${solfege}</small>`;button.setAttribute('aria-label',`設定${note}，${solfege}，${hz.toFixed(2)} Hz`);
      button.addEventListener('click',()=>{
        if(lockMode==='frequency'||lockMode==='both')return;
        const key=$('note-target').value;lab[key].frequency=hz;
        $('freq-'+key).value=String(hz);syncNumberInput(key,'freq',true);updateLiveLab(key);renderLab();setStatus(`已將 ${key} 組設為 ${note}${active?.kind==='lab'?'，持續播放中。':'。按播放聽聽看。'}`);
      });$('note-keys').append(button);
    });
  }
  function renderLab() {
    ['A','B'].forEach(key=>{
      const state=lab[key];liveDatasets[key]=makeSynth(state.frequency,state.amplitude,state.shape,.12);
      $('freq-out-'+key).textContent=state.frequency.toFixed(state.frequency%1?2:0)+' Hz';
      $('amp-out-'+key).textContent=state.amplitude.toFixed(2);
      ['freq','amp'].forEach(control=>syncNumberInput(key,control));
      $('note-'+key).textContent=`${noteLabel(state.frequency)} · 週期 ${(1000/state.frequency).toFixed(2)} ms`;
      if(active?.kind!=='lab'||active.key!==key){
        drawWave('wave-'+key,liveDatasets[key],key==='A'?'#087b79':'#a24537',0,key==='B');
        drawSpectrum('spectrum-'+key,liveDatasets[key],key==='A'?'#087b79':'#a24537');
      }
    });
    const a=lab.A,b=lab.B;
    const pitch=a.frequency===b.frequency?'兩者頻率相同，音高基準相同。':`${a.frequency>b.frequency?'A':'B'} 的頻率較大，音調較高。`;
    const amplitude=a.amplitude===b.amplitude?'峰值振幅相同。':`${a.amplitude>b.amplitude?'A':'B'} 的振幅較大；相同波形與頻率下通常較響。`;
    $('lab-result').textContent=`${pitch} ${amplitude} ${a.shape===b.shape?'基本波形相同。':'基本波形不同，音色也會不同；相同峰值不等於相同平均能量。'}`;
  }
  function creditNode(item) {
    const div=document.createElement('div');div.className='credit';
    const p=document.createElement('p');p.textContent=item.credit;div.append(p);
    const a=document.createElement('a');a.href=item.source;a.target='_blank';a.rel='noopener';a.textContent='錄音／樂譜來源';div.append(a,document.createTextNode(' · '));
    const licence=document.createElement('a');licence.href=item.licenseUrl;licence.target='_blank';licence.rel='noopener';licence.textContent=item.license;div.append(licence);
    const change=document.createElement('p');change.textContent=item.changes;div.append(change);return div;
  }
  async function renderInstruments() {
    const epoch=++epochs.instruments;
    try{
      await ready;
      const selected={...chosen};
      const data=await Promise.all(['A','B'].map(key=>loadAudio(manifest.instruments[selected[key]].file)));
      if(epoch!==epochs.instruments)return;
      instrumentData={A:data[0],B:data[1]};
      ['A','B'].forEach(key=>{$('credit-'+key).replaceChildren(creditNode(manifest.instruments[selected[key]]));});
      drawInstruments();
    }catch(error){if(epoch===epochs.instruments)setStatus(`樂器錄音尚未載入：${error.message}。按播放可重試。`);}
  }
  function drawInstruments() {
    const offset=Number($('sample-position').value)/1000;
    $('sample-position-value').textContent=`起音後 ${Math.round(offset*1000)} ms`;
    ['A','B'].forEach(key=>{
      const data=instrumentData[key],color=key==='A'?'#087b79':'#a24537';if(!data)return;
      // A common 3-second axis is used for both envelopes; shorter clips end in silence.
      const padded={data:new Float32Array(Math.round(data.rate*3)),rate:data.rate,duration:3};
      padded.data.set(data.data.subarray(0,padded.data.length));
      drawEnvelope('envelope-instrument-'+key,padded,color);
      drawWave('wave-instrument-'+key,data,color,offset,key==='B');
      drawSpectrum('spectrum-instrument-'+key,data,color,offset);
    });
  }
  function renderMelody(sample,piece) {
    const melody=piece.melody,seconds=melody.beats*60/melody.bpm;
    const data=new Float32Array(Math.ceil((seconds+.05)*sample.rate));
    for(const [beat,midi,duration] of melody.notes){
      const rate=2**((midi-72)/12),start=Math.round(beat*60/melody.bpm*sample.rate);
      const length=Math.min(Math.round(duration*60/melody.bpm*sample.rate*.94),Math.floor((sample.data.length-1)/rate));
      const ramp=Math.min(Math.round(.02*sample.rate),Math.floor(length/2));
      for(let i=0;i<length;i++){
        const pos=i*rate,index=Math.floor(pos),fraction=pos-index;
        const value=sample.data[index]*(1-fraction)+(sample.data[index+1]||0)*fraction;
        const gain=ramp?Math.min(1,i/ramp,(length-1-i)/ramp):1;
        if(start+i<data.length)data[start+i]+=value*gain;
      }
    }
    // No compression or per-instrument normalization: retain the shared RMS
    // baseline of the single-note recordings and the common note schedule.
    return {data,rate:sample.rate,duration:data.length/sample.rate};
  }
  function noteTimeline(piece) {
    const melody=piece.melody;$('melody-notes').replaceChildren();
    for(let bar=0;bar<4;bar++){
      const div=document.createElement('div');div.className='bar';
      const title=document.createElement('strong');title.textContent=`第 ${bar+1} 小節`;div.append(title);
      melody.notes.forEach(([beat,midi],index)=>{
        if(beat<bar*melody.barBeats || beat>=(bar+1)*melody.barBeats)return;
        const span=document.createElement('span');span.textContent=midiLabel(midi);span.dataset.note=String(index);div.append(span);
      });$('melody-notes').append(div);
    }
  }
  async function renderMusic() {
    const epoch=++epochs.music;
    try{
      await ready;const piece=manifest.classics[currentPiece],instrument=$('melody-instrument').value;
      $('piece-title').textContent=piece.name;$('piece-composer').textContent=piece.composer;
      $('piece-credit').replaceChildren(creditNode(piece));$('melody-credit').replaceChildren(creditNode(piece.melody));
      noteTimeline(piece);
      const [original,sample]=await Promise.all([loadAudio(piece.file),loadAudio(manifest.instruments[instrument].file)]);
      if(epoch!==epochs.music)return;
      originalData=original;melodyData=renderMelody(sample,piece);
      drawMusic();
    }catch(error){if(epoch===epochs.music)setStatus(`音樂素材尚未載入：${error.message}。按播放可重試。`);}
  }
  function drawMusic(){
    if(originalData){
      drawEnvelope('music-envelope',originalData);
      const second=representativeTime(originalData);
      $('music-wave').previousElementSibling.textContent=`代表時刻 ${second.toFixed(2)} 秒 · 20 ms 時窗`;
      drawWave('music-wave',originalData,'#087b79',second);
    }
    if(melodyData){drawEnvelope('melody-envelope',melodyData,'#a24537');drawWave('melody-wave',melodyData,'#a24537',representativeTime(melodyData));}
  }
  function representativeTime(dataset){
    const step=Math.round(dataset.rate*.02);let best=0,energy=-1;
    for(let start=0;start<dataset.data.length-step;start+=step){
      let sum=0;for(let i=start;i<start+step;i++)sum+=dataset.data[i]**2;
      if(sum>energy){energy=sum;best=start;}
    }
    return best/dataset.rate;
  }
  function progress(timestamp=0){
    if(!active || !context)return;
    const state=active,second=Math.max(0,context.currentTime-state.start);
    if(state.kind==='lab' && timestamp-lastLiveDraw>=80){
      lastLiveDraw=timestamp;
      state.analyser.getFloatTimeDomainData(state.liveData);
      state.dataset={data:state.liveData,rate:context.sampleRate,duration:state.liveData.length/context.sampleRate};
      // Display a rising zero crossing for a stable 20ms waveform; samples are
      // read from the running audio graph before the separate playback volume.
      let start=0;const period=Math.ceil(context.sampleRate/lab[state.key].frequency);
      for(let i=1;i<period;i++)if(state.liveData[i-1]<=0&&state.liveData[i]>0){start=i;break;}
      const color=state.key==='A'?'#087b79':'#a24537';
      drawWave('wave-'+state.key,state.dataset,color,start/context.sampleRate,state.key==='B');
      drawSpectrum('spectrum-'+state.key,state.dataset,color,0);
    }
    if(state.kind==='original'){
      $('music-progress').style.setProperty('--progress',`${Math.min(100,second/state.duration*100)}%`);
      $('music-wave').previousElementSibling.textContent=`播放至 ${second.toFixed(2)} 秒 · 20 ms 時窗`;
      drawWave('music-wave',state.dataset,'#087b79',second);
    }
    if(state.kind==='melody'){
      drawWave('melody-wave',state.dataset,'#a24537',second);
      const melody=manifest.classics[currentPiece].melody,beat=second*melody.bpm/60;
      $('melody-notes').querySelectorAll('[data-note]').forEach(span=>{
        const [start,,duration]=melody.notes[Number(span.dataset.note)];
        span.classList.toggle('active',beat>=start && beat<start+duration);
      });
    }
    animationFrame=requestAnimationFrame(progress);
  }
  async function initManifest(){
    const response=await fetch('sound-assets/manifest.json',{signal:AbortSignal.timeout(15000)});
    if(!response.ok)throw new Error('素材清單尚未載入，請重新整理頁面。');
    manifest=await response.json();
    for(const [key,piece] of Object.entries(manifest.classics)){
      const button=document.createElement('button');button.textContent=piece.name;button.dataset.piece=key;button.setAttribute('aria-pressed',String(key===currentPiece));
      button.addEventListener('click',()=>{
        stop(false);currentPiece=key;originalData=null;melodyData=null;
        $('piece-picker').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.piece===key)));
        renderMusic();
      });$('piece-picker').append(button);
    }
    Object.values(manifest.instruments).forEach(item=>{
      const title=document.createElement('strong');title.textContent=item.name;$('all-credits').append(title,creditNode(item));
    });
    Object.values(manifest.classics).forEach(item=>{
      const title=document.createElement('strong');title.textContent=item.name;$('all-credits').append(title,creditNode(item),creditNode(item.melody));
    });
    return manifest;
  }
  buildPanels();markPlaying(null);renderLab();applyLocks();
  const ready=initManifest();ready.catch(error=>setStatus(error.message+' 聲音實驗仍可操作。'));
  ['lab','instruments','music'].forEach((key,index)=>{
    $('tab-'+key).addEventListener('click',()=>{
      stop(false);tab=key;
      ['lab','instruments','music'].forEach(id=>{
        $(id).hidden=id!==key;$('tab-'+id).setAttribute('aria-selected',String(id===key));$('tab-'+id).tabIndex=id===key?0:-1;
      });
      setStatus('先比較波形，再按播放聽聽看。');
      if(key==='lab')renderLab();if(key==='instruments')renderInstruments();if(key==='music')renderMusic();
    });
    $('tab-'+key).addEventListener('keydown',event=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
      event.preventDefault();const keys=['lab','instruments','music'];
      const next=event.key==='Home'?0:event.key==='End'?2:(index+(event.key==='ArrowRight'?1:2))%3;
      $('tab-'+keys[next]).focus();$('tab-'+keys[next]).click();
    });
  });
  $('hints').addEventListener('change',()=>document.body.classList.toggle('hints-hidden',!$('hints').checked));
  $('volume').addEventListener('input',()=>{
    $('volume-value').textContent=$('volume').value+'%';
    if(context && active)sources.forEach(({gain})=>{const now=context.currentTime;gain.gain.cancelScheduledValues(now);gain.gain.setTargetAtTime(Number($('volume').value)/100*.35,now,.015);if(Number.isFinite(active.duration))gain.gain.setTargetAtTime(0,active.start+active.duration-.03,.01);});
  });
  $('stop').addEventListener('click',()=>stop());
  $('lab-lock').addEventListener('change',()=>{lockMode=$('lab-lock').value;applyLocks();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop(false);});
  window.addEventListener('pagehide',()=>stop(false));
  $('sample-position').addEventListener('input',drawInstruments);
  $('melody-instrument').addEventListener('change',()=>{stop(false);melodyData=null;renderMusic();});
  $('play-original').addEventListener('click',()=>play(async()=>{await ready;const data=await loadAudio(manifest.classics[currentPiece].file);originalData=data;drawMusic();return data;},manifest?.classics[currentPiece]?.name || '原曲','original'));
  $('play-melody').addEventListener('click',()=>play(async()=>{
    await ready;const sample=await loadAudio(manifest.instruments[$('melody-instrument').value].file);
    const data=renderMelody(sample,manifest.classics[currentPiece]);melodyData=data;drawMusic();return data;
  },`${names[$('melody-instrument').value]}，四小節教學改編`,'melody'));
  document.querySelectorAll('[data-preset]').forEach(button=>button.addEventListener('click',()=>{
    lab.A={frequency:440,amplitude:.5,shape:'sine'};lab.B={...lab.A};
    if(button.dataset.preset==='frequency')lab.B.frequency=660;
    if(button.dataset.preset==='amplitude')lab.B.amplitude=.85;
    if(button.dataset.preset==='wave')lab.B.shape='triangle';
    ['A','B'].forEach(key=>{$('freq-'+key).value=String(lab[key].frequency);$('amp-'+key).value=String(lab[key].amplitude);$('shape-'+key).value=lab[key].shape;});
    lockMode=button.dataset.preset==='frequency'?'amplitude':button.dataset.preset==='amplitude'?'frequency':'both';
    $('lab-lock').value=lockMode;applyLocks();updateLiveLab('A');updateLiveLab('B');
    renderLab();setStatus(`已設定「${button.textContent}」${active?.kind==='lab'?'，聲音持續播放。':'。先預測，再播放比較。'}`);
  }));
  let resizeTimer;window.addEventListener('resize',()=>{
    clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(tab==='lab')renderLab();if(tab==='instruments')drawInstruments();if(tab==='music')drawMusic();},150);
  });
  // Bounded diagnostics for genuine PCM verification, not simulated audio.
  window.soundStudio={makeSynth,spectrum,renderMelody,get manifest(){return manifest;},get active(){return active;},get lab(){return lab;},get datasets(){return liveDatasets;},get instrumentData(){return instrumentData;},get melodyData(){return melodyData;},get contextState(){return context?.state || 'not-created';}};
})();
