const player = (() => {
  const $ = id => document.getElementById(id);
  const { works, cover, source } = library;
  const audio = $('audio');
  const seek = $('seek');
  const volume = $('volume');
  const now = document.querySelector('.now');
  const toggle = $('toggle');
  const status = $('status');
  const random = $('random');
  let index = Math.max(0,works.findIndex(w => w.hot));
  let loaded = -1;
  let lyrics = [];
  let request;
  let sequence = 0;
  let previousFocus;
  let buffering;

  const format = t => Number.isFinite(t) ? Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2,'0') : '0:00';
  function icon(button, name, label) {
    button.querySelector('use').setAttribute('href','#' + name);
    button.setAttribute('aria-label',label);
  }

  function display() {
    $('art').replaceChildren(cover(works[index],index));
    $('song').textContent = works[index].title;
    updateControls();
  }

  function updateControls() {
    const playing = !audio.paused && !audio.ended;
    icon(toggle,playing ? 'pause' : 'play',playing ? '暂停' : '播放');
    document.querySelectorAll('.track').forEach(btn => {
      const active = playing && Number(btn.dataset.index) === index;
      btn.setAttribute('aria-pressed',active);
      icon(btn,active ? 'pause' : 'play',(active ? '暂停 ' : '播放 ') + works[btn.dataset.index].title);
    });
  }

  // Abort old lyrics on rapid track changes. Audio playback never waits on this request.
  async function readLyrics(path) {
    request?.abort();
    lyrics = [];
    $('lyric').textContent = '';
    if (!path) return;
    const controller = request = new AbortController();
    try {
      const response = await fetch(path,{signal:controller.signal});
      if (!response.ok) return;
      const text = await response.text();
      if (controller.signal.aborted) return;
      for (const line of text.split(/\r?\n/)) {
        const words = line.replace(/\[[^\]]*\]/g,'').trim();
        for (const match of line.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)) {
          lyrics.push({at:Number(match[1])*60+Number(match[2]),words});
        }
      }
      lyrics.sort((a,b) => a.at - b.at);
      updateTime();
    } catch { /* Missing lyrics should leave the music playable. */ }
  }

  function updateTime() {
    const t = audio.currentTime;
    const duration = audio.duration;
    $('elapsed').textContent = format(t);
    $('duration').textContent = format(duration);
    seek.disabled = !Number.isFinite(duration) || !duration;
    seek.value = seek.disabled ? 0 : 100*t/duration;
    seek.style.setProperty('--value',seek.value+'%');
    seek.setAttribute('aria-valuetext',format(t) + ' / ' + format(duration));
    const current = lyrics.findLast(line => line.at <= t)?.words || '';
    if ($('lyric').textContent !== current) $('lyric').textContent = current;
  }

  function message(value) {
    clearTimeout(buffering);
    status.textContent = value;
  }

  function play(i) {
    if (!works.length) return;
    const token = ++sequence;
    message('');
    index = (i + works.length) % works.length;
    if (loaded !== index || audio.error) {
      loaded = index;
      audio.src = source(works[index]);
      readLyrics(works[index].lrc);
      updateTime();
      display();
    }
    audio.play().catch(err => {
      if (token !== sequence || err.name === 'AbortError') return;
      message('暂时无法播放，请点击播放重试');
      updateControls();
    });
  }

  function select(i) {
    if (i === loaded && !audio.paused) audio.pause();
    else play(i);
  }

  function expand(open) {
    if (open) previousFocus = document.activeElement;
    document.body.classList.toggle('expanded',open);
    for (const el of document.querySelectorAll('header,main,footer')) el.inert = open;
    now.setAttribute('aria-expanded',open);
    now.setAttribute('aria-label',open ? '收起播放器' : '展开播放器');
    if (open) $('close-player').focus();
    else (previousFocus || now).focus({preventScroll:true});
  }

  if (!works.length) {
    random.disabled = true;
    return {select,updateControls};
  }
  $('player').hidden = false;
  display();
  audio.addEventListener('playing',() => message(''));
  audio.addEventListener('waiting',() => {
    clearTimeout(buffering);
    buffering = setTimeout(() => { if (!audio.paused) message('缓冲中…'); },450);
  });
  audio.addEventListener('pause',() => { updateControls(); if (!audio.error) message(''); });
  audio.addEventListener('play',updateControls);
  audio.addEventListener('error',() => { message('暂时无法播放，请点击播放重试'); updateControls(); });
  audio.addEventListener('ended',() => { if (index < works.length - 1) play(index+1); else updateControls(); });
  for (const event of ['timeupdate','durationchange','seeked']) audio.addEventListener(event,updateTime);
  seek.addEventListener('input',() => {
    if (Number.isFinite(audio.duration)) audio.currentTime = audio.duration * seek.value / 100;
    seek.style.setProperty('--value',seek.value+'%');
  });
  volume.addEventListener('input',() => { audio.muted = false; audio.volume = Number(volume.value); });
  $('mute-btn').onclick = () => {
    if (!audio.volume) { audio.volume = 1; audio.muted = false; }
    else audio.muted = !audio.muted;
  };
  audio.addEventListener('volumechange',() => {
    const silent = audio.muted || !audio.volume;
    volume.value = silent ? 0 : audio.volume;
    volume.style.setProperty('--value', volume.value * 100+'%');
    icon($('mute-btn'),silent ? 'mute' : 'volume',silent ? '取消静音' : '静音');
  });
  toggle.onclick = () => select(index);
  $('prev').onclick = () => play(index-1);
  $('next').onclick = () => play(index+1);
  random.onclick = () => play(index + 1 + Math.floor(Math.random() * (works.length - 1)));
  now.onclick = () => expand(!document.body.classList.contains('expanded'));
  $('expand-player').onclick = () => expand(true);
  $('close-player').onclick = () => expand(false);
  document.addEventListener('keydown',event => {
    if (event.key === 'Escape' && document.body.classList.contains('expanded')) expand(false);
  });
  return {select,updateControls};
})();
