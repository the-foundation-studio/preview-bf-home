/* Big Fish Consulting, home v2. No libraries.
   The page is complete without this file. If anything here fails, the classes that hide content are removed. */
try {
(() => {
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const outCurve = (k) => 1 - (1 - clamp(k)) ** 4; // close to the CSS --out curve
  const motion = root.classList.contains('motion');
  const wide = matchMedia('(min-width: 1024px)');
  const mouse = matchMedia('(hover: hover) and (pointer: fine)');

  /* Runs draw(seconds, delta) only while el is on screen and the tab is visible. fps() can lower the rate */
  function loop(el, draw, fps = () => 60) {
    let seen = false, id = 0, last = 0, time = 0;
    const tick = (now) => {
      id = requestAnimationFrame(tick);
      const delta = now - last;
      if (delta < 1000 / fps() - 4) return;
      last = now;
      const step = Math.min(delta, 50) / 1000;
      draw(time += step, step);
    };
    const update = () => {
      const run = seen && !document.hidden;
      if (run && !id) { last = performance.now(); id = requestAnimationFrame(tick); }
      if (!run && id) { cancelAnimationFrame(id); id = 0; }
    };
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; el.classList.toggle('live', seen); update(); }).observe(el);
    document.addEventListener('visibilitychange', update);
  }

  /* Adds .in once, when that share of el is on screen, or when the visitor is already past it.
     A fast fling can jump over an element between two observer checks, so the scroll also checks the waiting ones */
  const waiting = new Set();
  let checking = 0;
  const check = () => {
    checking = 0;
    waiting.forEach((w) => { const r = w.el.getBoundingClientRect(); if (r.top < innerHeight - w.share * Math.min(r.height, innerHeight)) w.go(); });
  };
  addEventListener('scroll', () => { if (waiting.size && !checking) checking = requestAnimationFrame(check); }, { passive: true });
  function enter(el, share, done) {
    const w = { el, share, go: () => {
      if (!waiting.delete(w)) return;
      io.disconnect();
      el.classList.add('in');
      done?.();
    } };
    const io = new IntersectionObserver(([e]) => {
      if (e.intersectionRatio >= share || e.boundingClientRect.bottom < 0) w.go();
    }, { threshold: [0, share] });
    waiting.add(w);
    io.observe(el);
  }

  menu();
  faq();
  tiles();
  $$('a[href="#"]').forEach((a) => a.addEventListener('click', (e) => e.preventDefault()));
  centrePhoto();
  if (motion) {
    hero();
    services();
    quote();
    numbers();
    icons();
    waves();
    brands();
    team();
    enter($('.brands h2'), 1);
    enter($('.final'), .25);
    footerName();
  }

  /* ---------- Menu v2: full-screen tide ----------
     Open: a sky wave and a navy wave rise from the bottom, then the links come up line by line.
     Close: the content fades, the waves drain back down. Without "motion" it simply appears.
     Review switches: ?open (opens at load, no animation), ?hover=0..4 (preview of that service), ?group=0|1 (phone accordion) */
  function menu() {
    const panel = $('#menu'), link = $('.header__menu');
    const groups = $$('.fm__group', panel), big = $$('.fm__big a', panel), list = $('.fm__big', panel);
    const shots = $$('.fm__shot', panel), caps = $$('.fm__cap', panel);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = link.className + ' fm-toggle';
    button.setAttribute('aria-controls', 'menu');
    button.setAttribute('aria-expanded', 'false');
    button.innerHTML = '<span class="fm-roll" aria-hidden="true"><span>( MENU )</span><span>( CLOSE )</span></span><span class="sr-only">Menu</span>';
    link.replaceWith(button);

    let timer = 0;
    const set = (open, instant = false) => {
      clearTimeout(timer);
      root.style.setProperty('--scrollbar', `${open ? innerWidth - root.clientWidth : 0}px`);
      root.classList.toggle('menu-instant', instant);
      root.classList.toggle('menu-open', open);
      // Keeps the panel on screen while the waves drain
      root.classList.toggle('menu-closing', !open && motion && !instant);
      if (!open) timer = setTimeout(() => root.classList.remove('menu-closing'), 720);
      button.setAttribute('aria-expanded', open);
      $('.sr-only', button).textContent = open ? 'Close menu' : 'Menu';
      panel.inert = !open;
      $('#main').inert = $('.footer').inert = open;
      if (open) panel.scrollTop = 0; else if (!instant) button.focus({ preventScroll: true });
    };
    button.addEventListener('click', () => set(!root.classList.contains('menu-open')));
    document.addEventListener('click', (e) => {
      if (root.classList.contains('menu-open') && e.target.closest('.fm a, .header a')) set(false);
    }, true);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && root.classList.contains('menu-open')) set(false);
    });

    // Service preview: the hovered or focused service wipes in over the last one and stays
    let now = 0;
    const show = (i) => {
      if (i === now) return;
      shots.forEach((s, k) => { s.classList.toggle('was-on', k === now); s.classList.toggle('is-on', k === i); });
      caps.forEach((c, k) => c.classList.toggle('is-on', k === i));
      big.forEach((a, k) => a.classList.toggle('is-on', k === i));
      now = i;
    };
    big.forEach((a, i) => {
      a.addEventListener('pointerenter', () => { if (mouse.matches) show(i); });
      a.addEventListener('focus', () => show(i));
    });
    // The other services dim only while the pointer is on the list
    list.addEventListener('pointerenter', () => { if (mouse.matches) list.classList.add('is-pointing'); });
    list.addEventListener('pointerleave', () => list.classList.remove('is-pointing'));

    // Tablet and desktop show both groups open, the phone opens one at a time and starts closed
    const roomy = matchMedia('(min-width: 640px)');
    const layout = () => groups.forEach((d) => {
      if (roomy.matches) { d.removeAttribute('name'); d.open = true; } else { d.open = false; d.name = 'fm'; }
      $('summary', d).tabIndex = roomy.matches ? -1 : 0;
    });
    layout();
    roomy.addEventListener('change', layout);

    const q = new URLSearchParams(location.search);
    if (q.has('open')) set(true, true);
    if (q.has('hover')) { show(+q.get('hover')); list.classList.add('is-pointing'); big[now].classList.add('is-forced'); }
    if (q.has('group') && !roomy.matches) groups[+q.get('group')].open = true;
    // ?scrub=ms freezes the opening at that moment; add &close to freeze the closing instead (review prints only)
    if (q.has('scrub')) {
      // Reading a style forces the change through, so the transitions start at once (no frame wait, steady in headless prints)
      const t = +q.get('scrub'), flush = () => getComputedStyle(panel).opacity;
      if (q.has('close')) { set(true, true); flush(); root.classList.remove('menu-instant'); flush(); set(false); button.blur(); } // a frozen close has no real click, so it shows the mouse look (no focus ring)
      else set(true);
      flush();
      $$('.fm, .fm *, .header, .header *').forEach((el) => getComputedStyle(el).opacity);
      clearTimeout(timer);
      document.getAnimations().forEach((a) => { a.pause(); a.currentTime = t; });
    }
  }

  /* ---------- FAQ: one answer open at a time ---------- */
  function faq() {
    const items = $$('.faq__item');
    const slide = (item, open) => {
      const answer = $('.faq__answer', item);
      const from = item.open ? answer.offsetHeight : 0;
      const fade = getComputedStyle(answer).opacity;
      answer.getAnimations().forEach((a) => a.cancel());
      item.classList.toggle('is-closing', !open);
      if (open) item.open = true;
      const finish = () => { if (!open) { item.open = false; item.classList.remove('is-closing'); } };
      if (!motion) return finish();
      answer.animate([{ height: `${from}px`, opacity: from ? fade : 0 }, { height: `${open ? answer.offsetHeight : 0}px`, opacity: open ? 1 : 0 }],
        { duration: 320, easing: 'cubic-bezier(.22, 1, .36, 1)' }).onfinish = finish;
    };
    items.forEach((item) => {
      item.removeAttribute('name');
      $('summary', item).addEventListener('click', (e) => {
        e.preventDefault();
        const open = !item.open || item.classList.contains('is-closing');
        if (open) items.forEach((other) => { if (other !== item && other.open && !other.classList.contains('is-closing')) slide(other, false); });
        slide(item, open);
      });
    });
  }

  /* ---------- Our work: on touch, the first tap shows the panel, the second follows the link ---------- */
  function tiles() {
    const all = $$('.tile:not(.tile--open)');
    let touch = false;
    document.addEventListener('pointerdown', (e) => {
      touch = e.pointerType !== 'mouse';
      if (touch) { const here = e.target.closest?.('.tile'); all.forEach((t) => { if (t !== here) t.classList.remove('is-open'); }); }
    });
    all.forEach((t) => t.addEventListener('click', (e) => {
      if (!touch || !e.detail || t.classList.contains('is-open')) return;
      e.preventDefault();
      t.classList.add('is-open');
    }));
  }

  /* The team photo swipes sideways on a phone and starts in the middle */
  function centrePhoto() {
    const frame = $('.team__frame'), photo = $('.team__photo');
    const centre = () => { frame.scrollLeft = (frame.scrollWidth - frame.clientWidth) / 2; };
    if (photo.complete) centre(); else photo.addEventListener('load', centre, { once: true });
    wide.addEventListener('change', centre);
  }

  /* ---------- Hero ---------- */
  function hero() {
    const section = $('.hero'), title = $('h1', section), caret = $('.caret', section);
    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      if (document.fonts.check(font, 'Big Ideas')) type();
      else { caret.classList.add('is-resting'); title.animate({ opacity: [0, 1] }, { duration: 700, easing: 'ease-out' }); }
      section.classList.add('in');
      lines(section);
    };
    // The headline is typed only in Lora. A late font would move the letters, so wait for it; if it does not come, a fade
    const font = '400 100px Lora';
    Promise.race([document.fonts.load(font, 'Big Ideas'), new Promise((r) => setTimeout(r, 2500))]).then(start, start);

    /* The whole headline stays in the page. A clip opens it letter by letter, and the caret follows */
    function type() {
      let box, rest, gap, letters, pad, last;
      const measure = () => {
        title.style.clipPath = caret.style.transform = '';
        box = title.getBoundingClientRect(); rest = caret.getBoundingClientRect(); gap = rest.left - box.right;
        letters = [];
        const range = document.createRange(), walk = document.createTreeWalker(title, NodeFilter.SHOW_TEXT);
        while (walk.nextNode()) {
        for (let i = 0; i < walk.currentNode.length; i++) {
          range.setStart(walk.currentNode, i);
          range.setEnd(walk.currentNode, i + 1);
          const r = range.getBoundingClientRect();
          if (r.width) letters.push({ right: r.right - box.left, left: r.left - box.left, top: r.top - box.top, bottom: r.bottom - box.top });
        }
        }
        pad = box.height; last = letters.at(-1);
      };
      measure();
      let typing = true;
      const again = () => { if (typing) measure(); };
      document.fonts.addEventListener('loadingdone', again);
      addEventListener('resize', again);
      const t0 = performance.now() + 450;
      const show = (n) => {
        const at = letters[Math.max(n - 1, 0)], x = n ? at.right : letters[0].left;
        const firstLine = at.top < last.top - 4;
        const shape = firstLine
          ? [[-pad, -pad], [x, -pad], [x, at.bottom], [-pad, at.bottom]]
          : [[-pad, -pad], [box.width + pad, -pad], [box.width + pad, letters[0].top < at.top - 4 ? at.top : -pad], [x, letters[0].top < at.top - 4 ? at.top : -pad], [x, box.height + pad], [-pad, box.height + pad]];
        title.style.clipPath = `polygon(${shape.map((p) => p.map((v) => `${v.toFixed(1)}px`).join(' ')).join(', ')})`;
        caret.style.transform = `translate(${(box.left + x + gap - rest.left).toFixed(1)}px, ${(at.top - last.top).toFixed(1)}px)`;
      };
      const tick = (now) => {
        const n = Math.floor(clamp((now - t0) / 1000) * letters.length);
        if (n < letters.length) { show(n); return requestAnimationFrame(tick); }
        typing = false;
        title.style.clipPath = caret.style.transform = '';
        caret.classList.add('is-resting');
        document.fonts.removeEventListener('loadingdone', again);
        removeEventListener('resize', again);
      };
      show(0);
      requestAnimationFrame(tick);
    }
  }

  /* Contour lines: the same drawing as the SVG, on a canvas. It drifts all the time and bends around the pointer */
  function lines(section) {
    const svg = $('.contour', section), canvas = $('.hero__lines canvas'), inkCtx = canvas.getContext('2d');
    const { width: W, height: H } = svg.viewBox.baseVal;
    const glow = document.createElement('canvas'), glowCtx = glow.getContext('2d');
    glow.className = 'hero__glow';
    canvas.after(glow);
    const paths = $$('path', svg).map((p) => {
      const token = p.getAttribute('d').match(/[MCLHVZ]|-?[\d.]+(?:e-?\d+)?/gi), steps = [];
      for (let i = 0, x = 0, y = 0, cmd; i < token.length;) {
        if (/[A-Z]/i.test(token[i])) cmd = token[i++];
        if (cmd === 'Z') { steps.push(['Z']); continue; }
        if (cmd === 'H' || cmd === 'V') { if (cmd === 'H') x = +token[i++]; else y = +token[i++]; steps.push(['L', x, y]); continue; }
        const n = cmd === 'C' ? 6 : 2, a = token.slice(i, i += n).map(Number);
        [x, y] = a.slice(-2);
        steps.push([cmd, ...a]);
      }
      let fill = p.getAttribute('fill');
      const id = fill.match(/#([^)]+)\)/)?.[1], def = id && svg.querySelector(`[id="${id}"]`);
      if (def) {
        fill = inkCtx.createLinearGradient(...['x1', 'y1', 'x2', 'y2'].map((k) => +def.getAttribute(k)));
        $$('stop', def).forEach((s) => fill.addColorStop(+(s.getAttribute('offset') || 0), s.getAttribute('stop-color')));
      }
      return { steps, fill };
    });

    let scale = 1; // canvas pixels per drawing unit
    let seenFrom = 0, seenTo = W; // the part of the drawing that is inside the screen, across
    const size = () => {
      const w = canvas.clientWidth, h = w * H / W;
      const ratio = Math.min(devicePixelRatio, mouse.matches ? 1.5 : 1.25, Math.sqrt(2.6e6 / (w * h)));
      scale = w * ratio / W;
      canvas.width = Math.round(W * scale);
      canvas.height = Math.round(H * scale);
      const r = canvas.getBoundingClientRect();
      seenFrom = clamp(-r.left / r.width) * W; seenTo = clamp((root.clientWidth - r.left) / r.width) * W;
    };
    new ResizeObserver(() => requestAnimationFrame(size)).observe(canvas);
    size();

    const pointer = { x: 0, y: 0, tx: 0, ty: 0, on: 0, want: 0 };
    if (mouse.matches) {
      section.addEventListener('pointermove', (e) => {
        const r = canvas.getBoundingClientRect();
        pointer.tx = (e.clientX - r.left) * W / r.width;
        pointer.ty = (e.clientY - r.top) * W / r.width;
        if (pointer.on < .01) { pointer.x = pointer.tx; pointer.y = pointer.ty; }
        pointer.want = 1;
      });
      section.addEventListener('pointerleave', () => { pointer.want = 0; });
    }
    const wander = !mouse.matches, drift = wander ? 1.6 : 1;

    /* A second, smaller canvas shows part of the drawing through a gradient mask, stronger */
    const strong = (x, y, w, h, mask, alpha) => {
      glow.width = Math.ceil(w * scale); glow.height = Math.ceil(h * scale);
      glowCtx.drawImage(canvas, -x * scale, -y * scale);
      glowCtx.globalCompositeOperation = 'destination-in';
      glowCtx.setTransform(scale, 0, 0, scale, 0, 0);
      glowCtx.fillStyle = mask;
      glowCtx.fillRect(0, 0, w, h);
      const unit = canvas.clientWidth / W;
      glow.style.cssText = `width:${w * unit}px;height:${h * unit}px;opacity:${alpha.toFixed(3)};transform:translate(${x * unit}px,${y * unit}px)`;
    };
    const spot = glowCtx.createRadialGradient(300, 300, 30, 300, 300, 300);
    spot.addColorStop(0, '#000'); spot.addColorStop(1, 'transparent');
    const front = glowCtx.createLinearGradient(0, 0, 0, 290);
    front.addColorStop(0, 'transparent'); front.addColorStop(.17, '#000'); front.addColorStop(1, 'transparent');

    loop(section, (t, step) => {
      const ease = (rate) => 1 - Math.exp(-rate * step);
      if (wander && t > 1.5) {
        const mid = (seenFrom + seenTo) / 2, half = (seenTo - seenFrom) / 2;
        pointer.tx = mid + half * .7 * Math.sin(t * .29);
        pointer.ty = H * (.32 + .16 * Math.sin(t * .41 + 1.2));
        if (!pointer.want) { pointer.x = pointer.tx; pointer.y = pointer.ty; pointer.want = 1; }
      }
      pointer.x += (pointer.tx - pointer.x) * ease(12);
      pointer.y += (pointer.ty - pointer.y) * ease(12);
      pointer.on += (pointer.want - pointer.on) * ease(6);
      const { x: px, y: py, on } = pointer;
      const move = (x, y) => {
        const a = drift * (7 * Math.sin(x / 230 + t * .9) + 5 * Math.cos(y / 170 - t * .7));
        if (on < .01) return [x + a * .4, y + a];
        const dx = x - px, dy = y - py, r = Math.hypot(dx, dy) || 1;
        const push = on * 112 * Math.exp(-r * r / 45000) * (r / (r + 40)) / r;
        return [x + dx * push + a * .4, y + dy * push + a];
      };
      inkCtx.setTransform(1, 0, 0, 1, 0, 0);
      inkCtx.clearRect(0, 0, canvas.width, canvas.height);
      inkCtx.setTransform(scale, 0, 0, scale, 0, 0);
      for (const { steps, fill } of paths) {
        inkCtx.beginPath();
        for (const s of steps) {
          if (s[0] === 'C') inkCtx.bezierCurveTo(...move(s[1], s[2]), ...move(s[3], s[4]), ...move(s[5], s[6]));
          else if (s[0] === 'Z') inkCtx.closePath();
          else inkCtx[s[0] === 'M' ? 'moveTo' : 'lineTo'](...move(s[1], s[2]));
        }
        inkCtx.fillStyle = fill;
        inkCtx.fill();
      }
      const risen = outCurve(t / 1.5);
      if (t < 1.5) strong(0, H * (1.05 - 1.1 * risen) - 30, W, 290, front, .5 * (1 - risen * .9));
      else if (on > .01) strong(px - 300, py - 300, 600, 600, spot, .43 * on);
      else glow.style.opacity = 0;
    }, () => (!wander && (pointer.on > .01 || pointer.want) ? 60 : 30));
  }

  /* ---------- Services ---------- */
  function services() {
    const section = $('.services'), items = $$('.service'), nav = $$('.services__nav a');
    const mark = (now) => {
      items.forEach((el, i) => { el.classList.toggle('is-on', i === now); el.classList.toggle('is-past', i < now); });
      nav.forEach((a, i) => (i === Math.max(now, 0) ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    };
    // Desktop: the stage is pinned and the scroll picks the service. It is a normal scroll, nothing is held back
    const step = () => (section.offsetHeight - innerHeight) / items.length;
    const go = (i) => scrollTo({ top: section.getBoundingClientRect().top + scrollY + step() * (i + .3), behavior: 'instant' });
    let now = -2;
    const read = () => {
      if (!wide.matches) return;
      const top = section.getBoundingClientRect().top;
      const next = top > innerHeight * .6 ? -1 : clamp(Math.floor(-top / step()), 0, items.length - 1);
      if (next !== now) mark(now = next);
    };
    addEventListener('scroll', read, { passive: true });
    addEventListener('resize', read);

    document.addEventListener('click', (e) => {
      const i = wide.matches ? items.findIndex((el) => `#${el.id}` === e.target.closest('a')?.getAttribute('href')) : -1;
      if (i < 0) return;
      e.preventDefault();
      history.replaceState(null, '', `#${items[i].id}`);
      go(i);
    });
    items.forEach((el, i) => el.addEventListener('focusin', () => { if (!wide.matches) el.classList.add('is-on'); else if (i !== now) go(i); }));
    addEventListener('load', () => { const i = items.findIndex((el) => `#${el.id}` === location.hash); if (wide.matches && i >= 0) go(i); });

    // Phone and tablet: each card is dealt when its photo reaches the middle of the screen
    const deal = new IntersectionObserver((list) => list.forEach((e) => {
      if (wide.matches || !(e.isIntersecting || e.boundingClientRect.bottom < 0)) return;
      e.target.parentElement.classList.add('is-on');
    }), { rootMargin: '0px 0px -45%' });
    const mode = () => {
      now = -2;
      items.forEach((el) => { el.classList.remove('is-on', 'is-past'); deal.unobserve($('.service__media', el)); if (!wide.matches) deal.observe($('.service__media', el)); });
      read();
    };
    wide.addEventListener('change', mode);
    mode();
  }

  /* ---------- Quote: once it is on screen, the words rise in one after another, then the author (CSS) ---------- */
  function quote() {
    const section = $('.quote'), text = $('blockquote', section);
    const words = text.textContent.trim().split(/\s+/);
    text.innerHTML = `<span class="sr-only">${words.join(' ')}</span><span aria-hidden="true">${words.map((w, i) => `<span class="word" style="--i:${i}">${w}</span>`).join(' ')}</span>`;
    section.style.setProperty('--words', words.length);
    enter(text, .4, () => section.classList.add('in'));
  }

  /* ---------- Numbers: digits roll like a counter. Screen readers get the plain value ---------- */
  function numbers() {
    $$('.stat__number').forEach((el, n) => {
      let k = 0;
      const value = el.textContent;
      const digits = [...value].map((c) => {
        if (!/\d/.test(c)) return c;
        const reel = [...Array(10).keys(), ...Array(+c + 1).keys()];
        return `<span class="digit"><b>${c}</b><span class="reel" style="--to:${(-100 * (reel.length - 1) / reel.length).toFixed(3)}%;--wait:${n * 120 + k++ * 70}ms">${reel.map((d) => `<span>${d}</span>`).join('')}</span></span>`;
      }).join('');
      el.innerHTML = `<span class="sr-only">${value}</span><span aria-hidden="true">${digits}</span>`;
    });
    enter($('.stats'), .35);
    enter($('.numbers h2'), 1);
  }

  /* ---------- Services card: the wave lines move one row at a time, like water passing under the card.
     Each row sways a few pixels inside its own band and the rows overflow the card, so no line is ever cut or appears.
     Pointer: while the card is hovered or focused. Touch: while the card is on screen. Leaving eases every row back home ---------- */
  function waves() {
    const cards = $$('.card').map((el) => ({ el, rows: $$('.card__waves i', el), want: 0, level: 0, size: 0 }));
    let id = 0, last = 0, time = 0;
    const tick = (now) => {
      const real = (now - last) / 1000, step = Math.min(real, .05); // the sway never skips ahead; joining and leaving follow the clock
      last = now; time += step;
      let busy = false;
      cards.forEach((c) => {
        if (!c.want && !c.level) return;
        busy = true;
        c.level = c.want ? Math.min(1, c.level + real / 1.1) : Math.max(0, c.level - real / .8);
        const amp = 9 / 440 * c.size, n = c.rows.length;
        c.rows.forEach((row, r) => {
          const k = clamp(c.level * 2 - r / (n - 1)), lv = k * k * (3 - 2 * k); // rows join top first, leave bottom first
          const a = time * 2.4 - r * .55;
          row.style.transform = lv ? `translate(${(amp * .6 * lv * Math.cos(a)).toFixed(2)}px, ${(amp * lv * Math.sin(a)).toFixed(2)}px)` : '';
        });
      });
      id = busy ? requestAnimationFrame(tick) : 0;
    };
    const set = (c, on) => {
      c.want = on ? 1 : 0;
      if (on) c.size = c.el.offsetWidth;
      if (!id) { last = performance.now(); id = requestAnimationFrame(tick); }
    };
    cards.forEach((c) => {
      c.el.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'touch') set(c, true); });
      c.el.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') set(c, false); });
      c.el.addEventListener('focus', () => set(c, true));
      c.el.addEventListener('blur', () => set(c, false));
      if (!mouse.matches) new IntersectionObserver(([e]) => set(c, e.isIntersecting), { threshold: .5 }).observe(c.el);
    });
  }

  /* ---------- Stat icons: each piece moves on its own and the four icons play in a continuous loop, on every screen.
     Every piece leaves its place and comes back to it inside one cycle, so the loop restarts exactly as drawn.
     The loop starts when the numbers come in and rests while the section is off screen or the tab is hidden ---------- */
  function icons() {
    // Per piece, in the order of the pieces in the icon: transform at the peak, the small overshoot, delay in ms, and the end (when not the start)
    const moves = [
      [['scaleY(.35)', 'scaleY(1.06)', 0], ['scaleY(.35)', 'scaleY(1.06)', 70], ['translateY(-10px)', 'translateY(2px)', 150], ['translateY(10px)', 'translateY(-2px)', 150]],
      [['translateY(-9px)', 'translateY(1.5px)', 0], ['scale(.84)', 'scale(1.03)', 70], ['scaleX(.25)', 'scaleX(1.06)', 150]],
      [['scale(0)', 'scale(1.35)', 150], ['scale(0)', 'scale(1.35)', 210], ['scale(0)', 'scale(1.35)', 270], ['translateX(-7px)', 'translateX(1.5px)', 0], ['scaleY(.9)', 'scaleY(1.02)', 40], ['translateX(7px)', 'translateX(-1.5px)', 0]],
      [['rotate(45deg) scale(.7)', 'rotate(90deg) scale(1.04)', 0, 'rotate(90deg)'], ['rotate(45deg) scale(.7)', 'rotate(90deg) scale(1.04)', 80, 'rotate(90deg)'],
        ['scaleX(.15)', 'scaleX(1.05)', 130], ['scaleX(.15)', 'scaleX(1.05)', 180], ['scaleX(.15)', 'scaleX(1.05)', 230], ['scaleX(.15)', 'scaleX(1.05)', 280]],
    ];
    // One cycle: the gesture takes 780 ms per piece, the icons follow each other 160 ms apart, then everything rests until the cycle ends
    const GESTURE = 780, NEXT = 160, CYCLE = 2600;
    const section = $('.stats'), runs = [];
    $$('.stat', section).forEach((el, n) => $$('.stat__icon .p', el).forEach((p, k) => {
      const [peak, over, delay, end = 'none'] = moves[n]?.[k] || ['none', 'none', 0];
      const a = (n * NEXT + delay) / CYCLE, b = a + GESTURE / CYCLE, at = (x) => a + (b - a) * x;
      const frames = [
        { offset: a, transform: 'none', easing: 'cubic-bezier(.3, 0, .2, 1)' },
        { offset: at(.4), transform: peak, easing: 'cubic-bezier(.45, 0, .25, 1)' },
        { offset: at(.74), transform: over, easing: 'ease-in-out' },
        { offset: b, transform: end },
        { offset: 1, transform: end }, // a square turned 90° looks as drawn, so the jump back to 0° at the restart is invisible
      ];
      if (a > 0) frames.unshift({ offset: 0, transform: 'none' });
      const run = p.animate(frames, { duration: CYCLE, iterations: Infinity });
      run.pause();
      runs.push(run);
    }));
    if (!runs.length) return;
    let started = false, seen = false;
    const update = () => {
      const go = started && seen && !document.hidden;
      if (go === (runs[0].playState === 'running')) return;
      const t = runs[0].currentTime; // every piece shares one clock, so the icons never drift apart
      runs.forEach((r) => { r.currentTime = t; go ? r.play() : r.pause(); });
    };
    const look = () => { const r = section.getBoundingClientRect(); seen = r.bottom > 0 && r.top < innerHeight; update(); };
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; update(); }).observe(section);
    let pending = 0; // WebKit can miss an observer call on a fast scroll, so the scroll checks too
    addEventListener('scroll', () => { if (!pending) pending = requestAnimationFrame(() => { pending = 0; look(); }); }, { passive: true });
    document.addEventListener('visibilitychange', update);
    enter(section, .35, () => setTimeout(() => { started = true; update(); }, 350));
  }

  /* ---------- Brands: bubbles rise once, float, and move away from the pointer ---------- */
  function brands() {
    const area = $('.bubbles'), pushes = $$('.bubble__push', area).map((el) => ({ el, x: 0, y: 0 }));
    enter(area, .33);
    $$('img', area).forEach((img) => {
      const ready = () => img.parentElement.classList.add('is-loaded');
      if (img.complete && img.naturalWidth) ready(); else { img.addEventListener('load', ready, { once: true }); img.addEventListener('error', ready, { once: true }); }
    });
    let at = null;
    if (mouse.matches) {
      area.parentElement.addEventListener('pointermove', (e) => { at = e; });
      area.parentElement.addEventListener('pointerleave', () => { at = null; });
    }
    loop(area, (t, step) => {
      if (!at && pushes.every((p) => !p.x && !p.y)) return;
      const box = area.getBoundingClientRect(), k = 1 - Math.exp(-9 * step), unit = box.width / 1920;
      pushes.forEach((p) => {
        const li = p.el.parentElement, r = li.offsetWidth / 2;
        let tx = 0, ty = 0;
        if (at) {
          const dx = box.left + li.offsetLeft + r - at.clientX, dy = box.top + li.offsetTop + r - at.clientY, d = Math.hypot(dx, dy) || 1;
          const push = 46 * unit * Math.exp(-((d / (r + 110 * unit)) ** 2));
          tx = dx / d * push; ty = dy / d * push;
        }
        p.x += (tx - p.x) * k; p.y += (ty - p.y) * k;
        if (!at && Math.hypot(p.x, p.y) < .05) p.x = p.y = 0;
        p.el.style.transform = p.x || p.y ? `translate(${p.x.toFixed(2)}px, ${p.y.toFixed(2)}px)` : '';
      });
    });
  }

  /* ---------- Team: the three waves are drawn by the CSS, then keep moving ---------- */
  function team() {
    const section = $('.team'), waves = $$('.team__waves path');
    const points = waves[0].getAttribute('d').match(/-?[\d.]+/g).map(Number);
    let since = 0;
    enter(section, .3);
    loop(section, (t, step) => {
      if (!section.classList.contains('in')) return;
      since += step;
      const height = 9 * clamp(since / 1.2);
      waves.forEach((path, i) => {
        const p = points.map((v, k) => (k % 2 ? (v + height * Math.sin(points[k - 1] / 170 + since * 1.14 + i * .9)).toFixed(1) : v));
        path.setAttribute('d', `M${p[0]} ${p[1]}C${p.slice(2).join(' ')}`);
      });
    }, () => 30);
  }

  function footerName() {
    const name = $('.footer__name'), word = $('span', name);
    enter(name, .35, () => word.style.setProperty('--w', `${word.offsetWidth}px`));
  }
})();
} catch (error) {
  document.documentElement.classList.remove('js', 'motion');
  throw error;
}
