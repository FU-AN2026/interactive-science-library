import {installTransport} from '../transport-dock.mjs';
import { atTime, SURFACES, TRACK_LENGTH } from './physics.mjs';
const $ = id => document.getElementById(id);
const keys = ['ice', 'steel'];
let phase = 'ready', elapsed = 0, previousTime = null, frame = null;
const lanes = ['A', 'B'].map((letter, i) => {
  const node = document.createElement('article');
  node.className = 'lane';
  node.id = `lane-${letter}`;
  const ticks = Array.from({ length: 13 }, (_, value) => `<span class="tick ${value % 2 ? 'minor' : ''}" data-value="${value}" style="left:${value / 12 * 100}%">${value % 2 ? '' : value}</span>`).join('');
  node.innerHTML = `
    <header class="lane-head"><span class="lane-letter">${letter}</span><div class="surface-picker"><label for="surface-${letter}">跑道${letter}接觸面</label><select id="surface-${letter}" aria-describedby="surface-note"><option value="ice">冰面</option><option value="steel">乾燥鋼板</option></select></div><span class="mu"></span><span class="phase">待出發</span><button class="force-toggle" aria-expanded="false" aria-controls="force-${letter}">放大受力</button></header>
    <div class="compact-force"><svg viewBox="0 0 90 12" aria-hidden="true"><line y1="6" y2="6" stroke="currentColor" stroke-width="2"/><path fill="currentColor"/></svg><span>摩擦力 <b class="compact-force-value">—</b></span><small>藍色 → 速度</small></div>
    <div class="lane-body"><section id="force-${letter}" class="force-card" aria-label="跑道${letter}局部受力示意"><h2>雪橇接觸面的受力</h2><p class="direction">滑行方向 →</p>
      <svg class="force-art" viewBox="0 0 400 205" role="img" aria-label="鋼底雪橇，滑動時摩擦力朝左"><use href="#sled" x="0" y="0" width="400" height="180"/><g class="force-arrow" hidden><line x1="340" y1="189" y2="189" stroke-width="6"/><path/><circle cx="340" cy="189" r="3"/></g></svg>
      <p class="force-value">摩擦力 <span>—</span></p><p class="force-note">出發前，箭頭先隱藏。</p></section>
    <section class="track-panel" aria-label="跑道${letter}位置與速度"><div class="track-title"><h2>移動與停止位置</h2><span>兩跑道共用刻度</span></div>
      <div class="track-window" role="img" aria-label="雪橇位置示意"><div class="plate"></div><div class="travel-range"><div class="origin-line"></div><div class="trail"></div><div class="velocity-vector" hidden><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 12" preserveAspectRatio="none" aria-hidden="true"><line x1="0" y1="6" y2="6" stroke="currentColor" stroke-width="2"/><path fill="currentColor"/></svg></div><div class="vehicle"><svg viewBox="0 0 400 180" aria-hidden="true"><use href="#sled"/></svg></div><div class="position-dot"></div><div class="stop-flag" hidden><span class="flag-label"></span></div><div class="ruler">${ticks}</div></div></div>
      <div class="axis-caption"><span>共同起點 0 m</span><span>距離（m）</span></div>
      <dl class="readouts"><div class="reading"><dt>目前速度</dt><dd class="speed">—</dd></div><div class="reading"><dt>目前位置</dt><dd class="distance">0.00 <small>m</small></dd></div><div class="reading stop"><dt>停止位置</dt><dd class="stop-distance">尚未出發</dd></div></dl>
    </section></div>`;
  $('tracks').append(node);
  node.querySelector('.force-toggle').addEventListener('click',e=>{const open=node.classList.toggle('force-open');e.currentTarget.setAttribute('aria-expanded',String(open));e.currentTarget.textContent=open?'收合受力':'放大受力';});
  const query = name => node.querySelector(name);
  const refs = Object.fromEntries(['mu', 'phase', 'compact-force-value', 'force-art', 'force-arrow', 'force-value span', 'force-note', 'track-window', 'trail', 'velocity-vector', 'vehicle', 'position-dot', 'stop-flag', 'flag-label', 'speed', 'distance', 'stop-distance'].map(name => [name, query('.' + name)]));
  const select = $(`surface-${letter}`);
  select.value = keys[i];
  select.addEventListener('change', () => {
    if (!SURFACES[select.value]) return;
    keys[i] = select.value;
    reset(`跑道${letter}已換成${SURFACES[select.value].name}，兩邊已一起回到起點。`);
  });
  return { node, refs, select };
});
const note = document.createElement('p');
note.id = 'surface-note'; note.className = 'limits';
note.textContent = '只選接觸面，不調係數。更換任一接觸面時，兩邊會一起重設，確保每次初始條件相同。';
$('tracks').after(note);

function render() {
  lanes.forEach(({ node, refs }, i) => {
    const s = atTime(keys[i], elapsed), started = phase !== 'ready';
    const surface = SURFACES[keys[i]];
    const force = started ? s.friction : 0;
    const percent = s.x / TRACK_LENGTH * 100;
    node.dataset.surface = keys[i];
    refs.mu.textContent = `μₖ ≈ ${surface.mu.toFixed(2)}`;
    refs.phase.textContent = !started ? '待出發' : s.stopped ? '已停止' : phase === 'paused' ? '已暫停' : '滑行中';
    refs.phase.dataset.stopped = String(started && s.stopped);
    refs['force-arrow'].toggleAttribute('hidden', force === 0);
    const forceEnd = 340 - force * 35;
    refs['force-arrow'].querySelector('line').setAttribute('x2', String(forceEnd));
    refs['force-arrow'].querySelector('path').setAttribute('d', `M${forceEnd + 8} 183L${forceEnd - 3} 189L${forceEnd + 8} 195Z`);
    refs['compact-force-value'].textContent = !started?'—':force?('← '+force.toFixed(2)+' N'):'0.00 N';
    const compact=node.querySelector('.compact-force svg'),length=force*14,head=Math.min(8,length*.35);
    compact.style.visibility=force?'visible':'hidden';
    compact.querySelector('line').setAttribute('x1',85);compact.querySelector('line').setAttribute('x2',85-length+head*.8);
    compact.querySelector('path').setAttribute('d',`M${85-length} 6L${85-length+head} ${6-head*.65}L${85-length+head} ${6+head*.65}Z`);
    refs['force-value span'].textContent = !started ? '—' : force ? `← ${force.toFixed(2)} N` : '0.00 N';
    refs['force-note'].textContent = !started ? '出發前，箭頭先隱藏。' : s.stopped ? '已停住、沒有推力，摩擦力為0。' : phase === 'paused' ? '時間凍結；保留當下受力狀態。' : '滑動摩擦力朝後，讓速度降低。';
    refs.vehicle.style.left = `${percent}%`;
    refs.trail.style.width = `${percent}%`;
    refs['position-dot'].style.left = `${percent}%`;
    refs['velocity-vector'].hidden = !started || s.stopped;
    refs['velocity-vector'].style.left = `${percent}%`;
    // Keep a continuous shaft and tip inside the same proportional total length.
    const vectorLength = s.v * 48;
    const headLength = Math.min(8, vectorLength * .35);
    const headHalfHeight = Math.min(5, headLength * .65);
    const velocitySvg = refs['velocity-vector'].firstElementChild;
    refs['velocity-vector'].style.width = `${vectorLength}px`;
    velocitySvg.setAttribute('viewBox', `0 0 ${vectorLength || 1} 12`);
    velocitySvg.querySelector('line').setAttribute('x2', String(vectorLength - headLength + headLength * .2));
    velocitySvg.querySelector('path').setAttribute('d', `M${vectorLength} 6L${vectorLength - headLength} ${6 - headHalfHeight}L${vectorLength - headLength} ${6 + headHalfHeight}Z`);
    refs['stop-flag'].hidden = !started || !s.stopped;
    refs['stop-flag'].style.left = `${percent}%`;
    refs['stop-flag'].classList.toggle('far', percent > 50);
    refs['flag-label'].textContent = `停止 ${s.x.toFixed(2)} m`;
    refs.speed.innerHTML = started ? `${s.v.toFixed(2)} <small>m/s</small>` : '待出發';
    refs.distance.innerHTML = `${s.x.toFixed(2)} <small>m</small>`;
    refs['stop-distance'].innerHTML = !started ? '尚未出發' : s.stopped ? `${s.x.toFixed(2)} <small>m</small>` : '尚未停止';
    refs['track-window'].setAttribute('aria-label', `跑道${i ? 'B' : 'A'}，${surface.name}；目前位置${s.x.toFixed(2)}公尺${started ? `，速度${s.v.toFixed(2)}公尺每秒` : '，待出發'}${started && s.stopped ? '，已停止' : ''}`);
    refs['force-art'].setAttribute('aria-label', `鋼底雪橇；${force ? `滑動摩擦力向左${force.toFixed(2)}牛頓` : started ? '摩擦力為零' : '等待出發'}`);
  });
  $('clock').innerHTML = `${elapsed.toFixed(2)} <small>s</small>`;
  $('start').disabled = phase === 'running' || phase === 'finished';
  $('start').textContent = phase === 'paused' ? '▶ 同步繼續' : phase === 'running' ? '▶ 播放中' : phase === 'finished' ? '✓ 比較完成' : '▶ 同步出發';
  $('pause').disabled = phase !== 'running';
}
function maxDuration() { return Math.max(...keys.map(key => atTime(key, 0).stopTime)); }
function finish() {
  phase = 'finished'; previousTime = null; frame = null;
  const results = keys.map(key => atTime(key, elapsed));
  $('status').textContent = results[0].stopTime === results[1].stopTime
    ? '兩邊同時停止，停止位置相同：接觸面與初始條件都相同。'
    : `跑道${results[0].stopTime < results[1].stopTime ? 'A' : 'B'}先停。兩邊都已停止；對照共同刻度，再說說摩擦力與減速的關係。`;
}
function animate(now) {
  if (phase !== 'running') return;
  if (previousTime !== null) elapsed = Math.min(maxDuration(), elapsed + Math.max(0, now - previousTime) / 1000);
  previousTime = now;
  if (elapsed >= maxDuration()) finish();
  render();
  if (phase === 'running') frame = requestAnimationFrame(animate);
}
function play() {
  if (phase !== 'ready' && phase !== 'paused') return;
  phase = 'running'; previousTime = null;
  $('status').textContent = '兩邊使用同一個時鐘。觀察橘色摩擦力箭頭、藍色速度箭頭和雪橇位置。';
  render(); frame = requestAnimationFrame(animate);
}
function pause(message = '已暫停。速度、受力與位置保留在這個瞬間；按「同步繼續」接著看。') {
  if (phase !== 'running') return;
  phase = 'paused'; previousTime = null;
  cancelAnimationFrame(frame); frame = null;
  $('status').textContent = message; render();
}
function reset(message = '兩邊已回到共同起點。按「同步出發」開始新一次比較。') {
  cancelAnimationFrame(frame); frame = null;
  phase = 'ready'; elapsed = 0; previousTime = null;
  $('status').textContent = message; render();
}
$('start').addEventListener('click', play);
$('pause').addEventListener('click', () => pause());
$('reset').addEventListener('click', () => reset());
document.addEventListener('visibilitychange', () => { if (document.hidden) pause('離開畫面時已自動暫停；回來後按「同步繼續」，不會漏掉中間過程。'); });
// Read-only inspection for local QA; no answer collection or persistent storage.
Object.defineProperty(window, 'sledPreview', { value: Object.freeze({ get state() { return { phase, elapsed, surfaces: [...keys], lanes: keys.map(key => atTime(key, elapsed)) }; } }) });
render();

const status=document.getElementById('status');const statusRow=document.createElement('div');statusRow.className='play-status';statusRow.append(status);document.querySelector('#tracks').before(statusRow);
installTransport(document.querySelector('.console'),{label:'雪橇同步播放控制'});
