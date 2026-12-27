// The Bakery website. No libraries. The page reads fine without this file; this adds the turning hamster,
// the flashlight, the clips, and the download button that always points at the newest release.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const phone = matchMedia('(max-width: 767px)');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const typing = (e) => e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
  const seen = (el) => { const r = el.getBoundingClientRect(); return r.bottom > innerHeight * .25 && r.top < innerHeight * .75; };

  /* ---------------------------------------------------------------- the header comes back as soon as you scroll up, anywhere on the page */
  const bar = $('.bar');
  if (bar) {
    let last = scrollY, up = 0;
    const move = () => {
      const y = Math.max(0, scrollY), d = y - last; last = y;
      bar.classList.toggle('is-top', y < 12);
      if (y < 12) { up = 0; bar.classList.remove('is-away'); return; }
      up = d < 0 ? up - d : 0; // a few pixels are enough, but not the trembling of a finger
      if (d > 0) bar.classList.add('is-away'); else if (up > 8) bar.classList.remove('is-away');
    };
    addEventListener('scroll', move, { passive: true }); move();
  }

  /* ---------------------------------------------------------------- the turn: 60 pictures, one every 6 degrees */
  const turn = $('[data-turn]');
  if (turn) {
    const N = 60, FRONT = 57, HALF = 27, stage = $('.turn-stage', turn), cv = $('canvas', turn), cx = cv.getContext('2d'), pics = [];
    // Standing screens: the hamster gets the space between the text and the buttons, and at most 58% of the width.
    const fit = () => {
      stage.style.removeProperty('--ham-h'); if (!matchMedia('(max-width: 1100px) and (orientation: portrait)').matches) return;
      const was = stage.className; stage.classList.remove('all-front', 'all-back');
      const top = stage.getBoundingClientRect().top, text = Math.max(...$$('.lead', stage).map((p) => p.getBoundingClientRect().bottom - top)); stage.className = was;
      const room = $('.turn-foot', stage).getBoundingClientRect().top - top + 16 - text - 14; stage.style.setProperty('--ham-h', Math.round(Math.max(110, Math.min(room, innerWidth * .58 * 900 / 585))) + 'px');
    };
    addEventListener('resize', fit); addEventListener('load', fit); if (document.fonts) document.fonts.ready.then(fit);
    const get = (i) => pics[i] || (pics[i] = Object.assign(new Image(), { src: `assets/turn/${String(i).padStart(2, '0')}.webp`, onload: () => { need = true; } }));
    let need = true, extra = 0, extraTo = 0, shown = -1, last = -1, drag = null;
    const path = Array.from({ length: HALF + 1 }, (_, k) => FRONT - k);
    get(FRONT); addEventListener('load', () => path.forEach(get));
    const all = () => { for (let i = 0; i < N; i++) get(i); };
    const nearest = (f) => { for (let d = 0; d < N / 2; d++) for (const s of [d, -d]) { const p = pics[(f + s + N) % N]; if (p && p.complete && p.naturalWidth) return (f + s + N) % N; } return -1; };
    const fromScroll = () => { if (calm) return 0; const room = turn.offsetHeight - innerHeight; return clamp((scrollY / Math.max(1, room) - .06) / .62, 0, 1); };
    let eased = fromScroll();
    const draw = () => {
      const to = fromScroll();
      eased += (to - eased) * (calm ? 1 : .22); if (Math.abs(to - eased) < .001) eased = to;
      extra += (extraTo - extra) * (calm ? 1 : .16); if (Math.abs(extraTo - extra) < .02) extra = extraTo;
      const at = eased * HALF + extra, off = ((at % N) + N) % N, away = clamp(Math.min(off, N - off) / HALF, 0, 1); // 0 faces you, 1 shows its back
      const want = ((FRONT - Math.round(at)) % N + N) % N, f = nearest(want);
      if (need || f !== shown) { if (f >= 0) { if (!turn.classList.contains('live')) { turn.classList.add('live'); fit(); } cx.clearRect(0, 0, cv.width, cv.height); cx.drawImage(pics[f], 0, 0, cv.width, cv.height); shown = f; } need = false; }
      if (away !== last) {
        last = away; stage.style.setProperty('--wipe', away.toFixed(4));
        stage.classList.toggle('all-front', away < .01); stage.classList.toggle('all-back', away > .99);
      }
      requestAnimationFrame(draw);
    };
    draw();
    addEventListener('scroll', () => { if (!drag && Math.abs(extraTo) > 0 && scrollY < turn.offsetHeight) extraTo = 0; }, { passive: true });
    cv.addEventListener('pointerdown', (e) => { all(); drag = { x: e.clientX, from: extraTo }; cv.setPointerCapture(e.pointerId); });
    cv.addEventListener('pointermove', (e) => { if (drag) extraTo = drag.from - (e.clientX - drag.x) / 7; });
    for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, () => { drag = null; });
    const around = () => { all(); extraTo = Math.abs(extraTo) < 1 ? (eased > .5 ? -eased * HALF : HALF) : 0; };
    $('[data-spin]', turn).addEventListener('click', around);
    addEventListener('keydown', (e) => { if (e.key.toLowerCase() === 'g' && !typing(e) && !e.repeat && seen(stage)) around(); });
  }

  /* ---------------------------------------------------------------- the flashlight */
  const torch = $('[data-torch]');
  if (torch) {
    const btn = $('[data-light]', torch); let x = .27, y = .56, tx = x, ty = y, mine = false, on = true, vis = false;
    const light = (v) => { on = v; torch.classList.toggle('is-off', !v); btn.setAttribute('aria-pressed', v); };
    const aim = (e) => { const r = torch.getBoundingClientRect(); mine = true; tx = (e.clientX - r.left) / r.width; ty = (e.clientY - r.top) / Math.min(r.height, $('.torch-dark', torch).offsetHeight); };
    torch.addEventListener('pointermove', aim); torch.addEventListener('pointerdown', aim);
    btn.addEventListener('click', () => light(!on));
    addEventListener('keydown', (e) => { if (e.key.toLowerCase() === 'f' && !typing(e) && !e.repeat && seen(torch)) light(!on); });
    new IntersectionObserver(([e]) => { vis = e.isIntersecting; if (vis) requestAnimationFrame(tick); }).observe(torch);
    const tick = (t) => { // until somebody takes over, it searches the room by itself
      if (!mine && !calm) { tx = .38 + Math.cos(t / 2100) * .24; ty = .52 + Math.sin(t / 1500) * .13; }
      x += (tx - x) * .14; y += (ty - y) * .14; torch.style.setProperty('--x', (x * 100).toFixed(2) + '%'); torch.style.setProperty('--y', (y * 100).toFixed(2) + '%');
      if (vis) requestAnimationFrame(tick);
    };
  }

  /* ---------------------------------------------------------------- ten ways */
  const ways = $('[data-ways]');
  if (ways) {
    const v = $('video', ways), list = $$('[data-clip]', ways); let now = -1, vis = false, tapped = false;
    const play = () => { if (!calm || tapped) v.play().catch(() => {}); };
    const show = (i, go = true) => {
      if (i === now) { if (go) { v.currentTime = 0; play(); } return; }
      now = i; list.forEach((b, k) => b.setAttribute('aria-current', k === i)); const n = list[i].dataset.clip;
      v.poster = `assets/clips/${n}.webp`; v.src = `assets/clips/${n}.mp4`; v.setAttribute('aria-label', 'A murder from the game: ' + list[i].textContent.toLowerCase()); if (go) play();
    };
    list.forEach((b, i) => { b.addEventListener('click', () => { tapped = true; show(i); }); b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') show(i); }); });
    v.addEventListener('ended', () => { if (vis && !calm) show((now + 1) % list.length); });
    show(4, false);
    new IntersectionObserver(([e]) => { vis = e.isIntersecting; vis ? play() : v.pause(); }, { threshold: .25 }).observe(ways);
  }

  /* ---------------------------------------------------------------- blood on or off */
  const gore = $('[data-gore]');
  if (gore) $('input', gore).addEventListener('change', (e) => gore.classList.toggle('is-soft', !e.target.checked));

  /* ---------------------------------------------------------------- the roles: one hamster rides down the list and keeps changing */
  const roles = $('[data-roles]');
  if (roles) {
    const img = $('.rider img', roles), rows = $$('li', roles); let now = 'worker', hover = null;
    const put = (n) => { if (n === now) return; now = n; img.src = `assets/roles/${n}.webp`; img.classList.remove('pop'); void img.offsetWidth; img.classList.add('pop'); };
    const pick = () => { if (hover) return put(hover); const c = innerHeight / 2; let best = rows[0], d = 1e9; for (const r of rows) { const b = r.getBoundingClientRect(), k = Math.abs((b.top + b.bottom) / 2 - c); if (k < d) { d = k; best = r; } } put(best.dataset.role); };
    addEventListener('scroll', () => { hover = null; if (!phone.matches) pick(); }, { passive: true });
    rows.forEach((r) => { r.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && hover !== r.dataset.role) { hover = r.dataset.role; pick(); } }); r.addEventListener('pointerleave', () => { hover = null; }); });
    new IntersectionObserver(([e], o) => { if (e.isIntersecting && !phone.matches) { rows.forEach((r) => { new Image().src = `assets/roles/${r.dataset.role}.webp`; }); o.disconnect(); } }, { rootMargin: '600px' }).observe(roles);
  }

  /* ---------------------------------------------------------------- the rooms move sideways while the page scrolls down */
  const rooms = $('[data-rooms]');
  if (rooms) {
    const strip = $('.strip', rooms), PACE = .5; let far = 0;
    const fit = () => {
      const pin = !calm && !phone.matches && innerHeight > 520; rooms.classList.toggle('is-pinned', pin); strip.style.transform = ''; rooms.style.height = '';
      if (!pin) { strip.tabIndex = 0; far = 0; return; }
      strip.removeAttribute('tabindex'); far = strip.scrollWidth - innerWidth; rooms.style.height = innerHeight + far * PACE + 'px'; move();
    };
    const move = () => { if (far > 0) strip.style.transform = `translate3d(${-clamp(-rooms.getBoundingClientRect().top / PACE, 0, far)}px, 0, 0)`; };
    addEventListener('scroll', move, { passive: true }); addEventListener('resize', fit); addEventListener('load', fit); fit();
  }

  /* ---------------------------------------------------------------- arrivals */
  const groups = [['.torch-text > *', 'rise'], ['.match article p', 'rise'], ['.match article img', 'open'], ['.ways-list h2, .ways-list li', 'rise'], ['.gore-text > *', 'rise'], ['.roles > h2 > span, .teams p', 'rise'], ['.rooms-head > *', 'rise'], ['.keys-text h2, .keys tr', 'rise']];
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -1% 0px' });
  for (const [sel, how] of groups) $$(sel).forEach((el) => { const same = [...el.parentElement.children].filter((c) => c.matches(sel)); el.classList.add(how); el.style.setProperty('--n', how === 'open' ? 0 : Math.min(same.indexOf(el), 9)); io.observe(el); });
  $$('.gore-pics').forEach((el) => { el.classList.add('settle'); io.observe(el); });

  /* ---------------------------------------------------------------- the newest release, straight from GitHub */
  const here = location.hostname.match(/^([\w-]+)\.github\.io$/i), first = location.pathname.split('/')[1];
  const REPO = here && first ? `${here[1]}/${first}` : 'ofek-levi/the-bakery', FILE = 'TheBakery-Windows.zip';
  const buttons = $$('[data-download]');
  buttons.forEach((a) => { a.href = `https://github.com/${REPO}/releases/latest/download/${FILE}`; });
  fetch(`https://api.github.com/repos/${REPO}/releases/latest`).then((r) => { if (!r.ok) throw r.status; return r.json(); }).then((d) => {
    const zip = (d.assets || []).find((a) => a.name === FILE) || (d.assets || []).find((a) => a.name.endsWith('.zip'));
    if (!zip) return;
    buttons.forEach((a) => { a.href = zip.browser_download_url; });
    $('[data-version]').textContent = d.tag_name.replace(/^v/i, ''); $('[data-size]').textContent = Math.round(zip.size / 1048576) + ' MB';
  }).catch(() => { // the preview on your own computer, before anything is published
    if (!here) buttons.forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); if (a.dataset.was) return; a.dataset.was = a.textContent; a.textContent = 'Not online yet'; setTimeout(() => { a.textContent = a.dataset.was; delete a.dataset.was; }, 1800); }));
  });
})();
