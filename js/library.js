// Keep the manager's data.js schema. Media entries are optional, including on a fresh import.
const library = (() => {
  const site = window.SITE_DATA || {};
  const media = window.SITE_MEDIA || {};
  const list = value => Array.isArray(value) ? value.filter(Boolean) : [];
  const works = list(site.works).filter(work => work.src && work.title);
  const picks = list(site.picks);
  const tags = new Set(['全部', ...list(site.filterTags), ...works.map(w => w.filterTag).filter(Boolean)]);
  const palettes = [
    ['#a6b1ac','#263738'], ['#ddbe87','#77452e'], ['#b76446','#2a211e'],
    ['#d4c4a5','#4f5545'], ['#acb0a1','#413d32'], ['#b8a689','#3e3541'],
    ['#cf995e','#403126'], ['#843e30','#e7cbab'], ['#58616b','#eae0c6'],
    ['#cba99a','#583b39'], ['#b7bcac','#313a36'], ['#57533e','#e5cda5']
  ];
  const motifs = [
    '<circle cx="106" cy="51" r="42"/><path d="M0 93 41 50 120 96 170 66 190 93V106H0Z"/><path fill="var(--stock)" d="M44 52h146v3H44zm0 8h146v5H44zm0 12h146v6H44z"/>',
    Array.from({length:9},(_,i)=>'<ellipse cx="'+(43+13*i)+'" cy="54" rx="29" ry="50" transform="rotate(24 '+(43+13*i)+' 54)" stroke="currentColor" stroke-width="2" fill="none"/>').join(''),
    Array.from({length:12},(_,i)=>'<rect x="'+(i*15+5)+'" width="10" height="65" y="'+(21+20*Math.cos(i*.75))+'"/>').join(''),
    '<circle cx="54" cy="54" r="49"/><circle cx="136" cy="54" r="49"/><path d="M0 55h190v50H0z" fill="var(--stock)"/><path d="M9 59h172v4H9zm0 13h172v3H9zm0 12h172v2H9z"/>'
  ];

  function node(tag, cls, value) {
    const el = document.createElement(tag);
    el.className = cls;
    if (value != null) el.textContent = value;
    return el;
  }

  function sleeve(work, index) {
    const paper = node('span', 'sleeve');
    const [stock, print] = palettes[index % palettes.length];
    paper.style.setProperty('--stock', stock);
    paper.style.setProperty('--print', print);
    const number = node('b','', 'DS–' + String(index + 1).padStart(3, '0'));
    number.append(node('i','',work.tag));
    paper.append(number,node('span','',work.title));
    paper.insertAdjacentHTML('beforeend','<svg viewBox="0 0 190 110" aria-hidden="true">' + motifs[index % motifs.length] + '</svg>');
    return paper;
  }

  function cover(entry, index, lazy = false) {
    const frame = node('span','cover');
    frame.setAttribute('aria-hidden','true');
    const src = media.images?.[entry.cover || entry.title] || entry.cover;
    const fallback = () => frame.prepend(sleeve(entry.title ? entry : {title:entry.album,tag:entry.artist},index));
    if (src) {
      const img = new Image();
      img.alt = '';
      if (lazy) img.loading = 'lazy';
      img.decoding = 'async';
      img.onerror = () => { img.remove(); fallback(); };
      img.src = src;
      frame.append(img);
    } else fallback();
    return frame;
  }

  function badge(frame, icon) {
    const badge = node('span','badge');
    badge.innerHTML = '<svg><use href="#' + icon + '"/></svg>';
    frame.append(badge);
  }

  function record(entry, index) {
    const link = node('a','record');
    link.href = /^https?:\/\//i.test(entry.link) ? entry.link :
      'https://music.163.com/#/search/m/?s=' + encodeURIComponent(entry.artist + ' ' + entry.album);
    link.target = '_blank';
    link.rel = 'noopener';
    const pic = cover(entry,index,true);
    badge(pic,'out');
    link.append(pic,node('strong','',entry.album),node('small','',entry.artist));
    return link;
  }

  function track(entry, index) {
    const btn = node('button','track');
    btn.dataset.index = index;
    const pic = cover(entry,index,true);
    if (entry.hot) pic.append(node('span','hot','热门'));
    badge(pic,'play');
    btn.append(pic,node('strong','',entry.title),node('small','',[entry.tag,entry.year].filter(Boolean).join('　/　')));
    return btn;
  }
  return {works, picks, tags, track, record, cover, source:work => media.audio?.[work.src] || work.src};
})();
