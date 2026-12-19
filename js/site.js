(() => {
  const $ = selector => document.querySelector(selector);
  const {works,picks,tags,track,record} = library;
  const mast = $('.mast');
  const menu = $('.menu');
  const links = [...document.querySelectorAll('nav a')];
  const sections = links.map(link => $(link.hash));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const supported = 'IntersectionObserver' in window;
  const tracks = $('#tracks');
  const filters = $('#filters');
  const records = $('#records');

  // Leave lightweight sizing boxes for direct hash navigation. No offscreen images or controls.
  function reserve(grid,entries) {
    const boxes = entries.map(entry => {
      const box = document.createElement('div');
      box.setAttribute('aria-hidden','true');
      box.innerHTML = '<span class="cover"></span><strong></strong><small></small>';
      box.querySelector('strong').textContent = entry.title || entry.album;
      box.querySelector('small').textContent = entry.artist || [entry.tag, entry.year].filter(Boolean).join('　/　');
      box.style.visibility = 'hidden';
      return box;
    });
    grid.replaceChildren(...boxes);
  }
  reserve(tracks,works);
  reserve(records,picks);

  // Asset hydration starts before the separate, one-time reveal.
  const reveal = supported && new IntersectionObserver(entries => {
    for (const {target,isIntersecting} of entries) {
      if (!isIntersecting) continue;
      target.classList.remove('wait');
      target.classList.add('enter');
      reveal.unobserve(target);
    }
  },{rootMargin:'0px 0px -5% 0px'});

  function appear(el,i = 0) {
    if (!reveal || reduced.matches || el.getBoundingClientRect().top < 0) return;
    el.style.setProperty('--delay', (i%4)*55+'ms');
    el.classList.add('wait');
    reveal.observe(el);
  }

  function filter(tag) {
    for (const btn of filters.children) btn.setAttribute('aria-pressed',btn.dataset.tag === tag);
    for (const [i,btn] of [...tracks.children].entries()) {
      btn.hidden = tag !== '全部' && works[i].filterTag !== tag;
    }
  }
  for (const tag of tags) {
    const btn = document.createElement('button');
    btn.dataset.tag = tag;
    btn.textContent = tag === 'RnB' ? 'R&B' : tag;
    btn.setAttribute('aria-pressed',tag === '全部');
    btn.onclick = () => { prepare('works'); filter(tag); };
    filters.append(btn);
  }
  filters.addEventListener('focusin',() => prepare('works'));
  tracks.onclick = event => {
    const btn = event.target.closest('.track');
    if (btn) player.select(Number(btn.dataset.index));
  };
  const setup = {
    works() {
      tracks.replaceChildren(...works.map(track));
      if (!works.length) tracks.textContent = '暂时没有可播放的作品。';
      player.updateControls();
      [...tracks.children].forEach(appear);
    },
    about() {
      const image = $('figure img');
      image.src = image.dataset.src;
    },
    picks() {
      records.replaceChildren(...picks.map(record));
      [...records.children].forEach(appear);
    }
  };
  function prepare(id) {
    if (!Object.hasOwn(setup,id)) return;
    setup[id]();
    delete setup[id];
  }
  const near = supported && new IntersectionObserver(entries => {
    for (const {target,isIntersecting} of entries) {
      if (!isIntersecting) continue;
      prepare(target.id);
      near.unobserve(target);
    }
  }, {rootMargin:'400px 0px'});
  // A tall hero ends just behind the player. Wait for the grid itself to approach.
  const gridObserver = supported && new IntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) {
      prepare('works');
      gridObserver.disconnect();
    }
  }, {rootMargin:'64px 0px'});
  if (gridObserver) gridObserver.observe(tracks);
  else prepare('works');
  for (const section of sections.slice(2)) {
    if (near) near.observe(section);
    else prepare(section.id);
  }
  document.querySelectorAll('#works .heading,#filters,#picks .heading,#picks p,.story>*,#contact>.wrap').forEach(el => appear(el));
  prepare(location.hash.slice(1));
  addEventListener('hashchange',() => prepare(location.hash.slice(1)));

  function setMenu(open) {
    mast.classList.toggle('open',open);
    menu.setAttribute('aria-expanded',open);
  }
  menu.onclick = () => setMenu(!mast.classList.contains('open'));
  document.addEventListener('click',event => {
    const link = event.target.closest('a[href^="#"]');
    if (link) prepare(link.hash.slice(1));
    if (!menu.contains(event.target)) setMenu(false);
  });
  document.addEventListener('keydown',event => {
    if (event.key === 'Escape' && mast.classList.contains('open')) {
      setMenu(false);
      menu.focus();
    }
  });
  mast.addEventListener('focusout',event => {
    if (event.relatedTarget && !mast.contains(event.relatedTarget)) setMenu(false);
  });
  let queued = false;
  function syncNav() {
    queued = false;
    mast.classList.toggle('scrolled',scrollY > 32);
    const cursor = mast.offsetHeight + innerHeight * .18;
    let active = sections.findLastIndex(el => el.getBoundingClientRect().top <= cursor);
    if (scrollY + innerHeight >= document.documentElement.scrollHeight - 2) active = links.length-1;
    links.forEach((link,i) => {
      if (i === active) link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    });
  }
  function schedule() {
    if (!queued) requestAnimationFrame(syncNav);
    queued = true;
  }
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',() => { setMenu(false); schedule(); });
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(document.body);
  syncNav();

  const mail = $('.mail a');
  const notice = $('.mail span');
  let timeout;
  $('#copy-email').onclick = async () => {
    try {
      await navigator.clipboard.writeText(mail.textContent);
      notice.textContent = '邮箱已复制';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(mail);
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      notice.textContent = '已选中邮箱，请手动复制';
    }
    clearTimeout(timeout);
    timeout = setTimeout(() => notice.textContent = '',2500);
  };
  document.body.classList.add('enhanced');
})();
