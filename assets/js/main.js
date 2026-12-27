/* TopHelpers · Orange County Movers
   All content is already in the HTML. This file only adds behaviour. */
(() => {
  'use strict';
  const root = document.documentElement;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = matchMedia('(min-width: 1080px)');

  /* ---------- Links to other pages ----------
     This page is not connected to the real site: a link to another page has the address "#".
     A click on it, with any mouse button, does nothing. */
  const stay = e => { if (e.target.closest('a[href="#"]')) e.preventDefault(); };
  document.addEventListener('click', stay);
  document.addEventListener('auxclick', stay);

  /* ---------- Header and menus ---------- */
  const hdr = $('.hdr'), menu = $('#menu'), burger = $('.hdr__burger'), navBtns = $$('.nav__b');
  const onScroll = () => {
    hdr.classList.toggle('is-stuck', scrollY > 8);
    root.classList.toggle('has-scrolled', scrollY > innerHeight);
  };
  addEventListener('scroll', onScroll, { passive: true });
  requestAnimationFrame(onScroll);

  // Sections far below are not laid out yet (.lazy). A jump inside the page needs their exact height first.
  const layAll = () => root.classList.add('is-laid');
  if (location.hash) layAll();
  addEventListener('hashchange', layAll);
  document.addEventListener('click', e => { if (e.target.closest('a[href^="#"]:not([href="#"])')) layAll(); }, true);

  const setPanel = (btn, open) => btn.setAttribute('aria-expanded', open);
  const closePanels = except => navBtns.forEach(b => b !== except && setPanel(b, false));
  const setMenu = open => {
    menu.classList.toggle('is-open', open);
    document.body.classList.toggle('is-locked', open);
    $('#main').inert = open;
    $('.ftr').inert = open;
    $('.tabs').inert = open;
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    if (open) menu.scrollTop = 0;
    else closePanels();
  };

  navBtns.forEach(btn => {
    const item = btn.parentElement;
    let timer;
    btn.addEventListener('click', e => {
      const open = btn.getAttribute('aria-expanded') === 'true';
      // With a mouse, hover has already opened the panel: the click must not close it again.
      if (desktop.matches && open && e.detail > 0 && item.matches(':hover') && btn.dataset.hover) return;
      closePanels(btn);
      setPanel(btn, !open);
    });
    item.addEventListener('pointerenter', e => {
      if (!desktop.matches || e.pointerType !== 'mouse') return;
      clearTimeout(timer);
      btn.dataset.hover = '1';
      closePanels(btn);
      setPanel(btn, true);
    });
    item.addEventListener('pointerleave', e => {
      if (!desktop.matches || e.pointerType !== 'mouse') return;
      timer = setTimeout(() => { delete btn.dataset.hover; setPanel(btn, false); }, 160);
    });
    item.addEventListener('focusout', e => {
      if (desktop.matches && !item.contains(e.relatedTarget)) setPanel(btn, false);
    });
  });
  $$('[data-menu]').forEach(b => b.addEventListener('click', () => {
    const open = !menu.classList.contains('is-open');
    setMenu(open);
    const panel = b.dataset.menu && $(`[aria-controls="${b.dataset.menu}"]`);
    if (open && panel) {
      setPanel(panel, true);
      panel.scrollIntoView({ block: 'start', behavior: 'instant' });
      panel.focus({ preventScroll: true });
    } else if (open) {
      $('.menu__acct').focus({ preventScroll: true });
    }
  }));
  document.addEventListener('click', e => { if (desktop.matches && !e.target.closest('.nav')) closePanels(); });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const open = navBtns.find(b => b.getAttribute('aria-expanded') === 'true');
    if (desktop.matches && open) { setPanel(open, false); open.focus(); }
    else if (menu.classList.contains('is-open')) { setMenu(false); burger.focus(); }
  });
  desktop.addEventListener('change', () => setMenu(false));

  /* ---------- Crew photos ---------- */
  const photos = $('.scene__photos');
  const frames = $$('img', photos);
  let photoIndex = 0;
  const changePhoto = direction => {
    frames[photoIndex].setAttribute('aria-hidden', 'true');
    photoIndex = (photoIndex + direction + frames.length) % frames.length;
    frames[photoIndex].removeAttribute('aria-hidden');
  };
  $$('[data-photo]').forEach(btn => {
    btn.addEventListener('click', () => changePhoto(Number(btn.dataset.photo)));
  });
  $('.scene').addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      changePhoto(e.key === 'ArrowLeft' ? -1 : 1);
    }
  });
  let swipeStart;
  photos.addEventListener('pointerdown', e => {
    if (e.isPrimary && e.pointerType === 'touch') swipeStart = e;
  });
  photos.addEventListener('pointerup', e => {
    if (e.pointerId !== swipeStart?.pointerId) return;
    const dx = e.clientX - swipeStart.clientX;
    const dy = e.clientY - swipeStart.clientY;
    if (Math.abs(dx) > Math.max(40, Math.abs(dy))) changePhoto(dx < 0 ? 1 : -1);
    swipeStart = null;
  });
  photos.addEventListener('pointercancel', () => { swipeStart = null; });

  /* ---------- Booking buttons ----------
     On the live site the booking plugin listens to the same [data-th-open] buttons and
     reads [data-th-address]. When it is present (#th-modal-overlay) it takes over. */
  const book = $('#book');
  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-th-open]');
    if (!btn) return;
    if (menu.classList.contains('is-open')) { setMenu(false); burger.focus(); }
    closePanels();
    if ($('#th-modal-overlay')) return;
    // A button that already names its service needs no picker, and there is no booking page to open from here.
    if (btn.dataset.thService) return;
    book.showModal();
  });
  book.addEventListener('click', e => {
    if (e.target.closest('[data-close]')) book.close();
    if (e.target !== book) return;
    const { left, top, right, bottom } = book.getBoundingClientRect();
    if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) book.close();
  });
  $$('[data-th-address]').forEach(input => input.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); input.closest('div').querySelector('[data-th-open]').click(); }
  }));

  /* ---------- Rating popovers: open next to the button that was pressed ---------- */
  document.addEventListener('click', e => {
    const btn = e.target.closest('button.rate');
    const pop = btn && document.getElementById(btn.getAttribute('popovertarget'));
    if (!pop) return;
    const b = btn.getBoundingClientRect(), w = 330, h = 262;
    const y = b.bottom + 8 + h > innerHeight && b.top - h > 8 ? b.top - h - 4 : b.bottom + 8;
    pop.style.setProperty('--x', Math.max(12, Math.min(b.left, innerWidth - w - 12)) + 'px');
    pop.style.setProperty('--y', y + 'px');
  }, true);
  if ('popover' in HTMLElement.prototype) addEventListener('scroll', () => { const p = desktop.matches && $('.pop:popover-open'); if (p) p.hidePopover(); }, { passive: true });

  /* ---------- Reviews ---------- */
  const slider = $('[data-slider]');
  if (slider) {
    const track = $('.slider__t', slider), pause = $('[data-pause]'), text = $('span', pause);
    let playing = !calm.matches, held = false, seen = false;
    const step = () => track.children[1].offsetLeft - track.children[0].offsetLeft;
    const go = dir => {
      const max = track.scrollWidth - track.clientWidth;
      const left = dir > 0 && track.scrollLeft >= max - 8 ? 0 : dir < 0 && track.scrollLeft <= 8 ? max : track.scrollLeft + dir * step();
      track.scrollTo({ left, behavior: calm.matches ? 'auto' : 'smooth' });
    };
    const paint = () => { text.textContent = playing ? 'Pause reviews' : 'Play reviews'; pause.classList.toggle('is-off', !playing); };
    pause.addEventListener('click', () => { playing = !playing; paint(); });
    $('[data-prev]').addEventListener('click', () => go(-1));
    $('[data-next]').addEventListener('click', () => go(1));
    slider.addEventListener('pointerenter', () => { held = true; });
    slider.addEventListener('pointerleave', () => { held = false; });
    slider.addEventListener('focusin', () => { held = true; });
    slider.addEventListener('focusout', () => { held = false; });
    new IntersectionObserver(([en]) => { seen = en.isIntersecting; }, { threshold: .4 }).observe(slider);
    setInterval(() => { if (playing && seen && !held && !document.hidden) go(1); }, 5500);
    paint();
  }

  /* ---------- Cities: satellite map, search and A to Z list ---------- */
  const pinBox = $('[data-pins]'), dir = $('[data-dir]');
  const cityMap = () => {
    const links = $$('.ocean [data-pin]'), popular = new Set($$('.pop6 [data-city]').map(a => a.dataset.city));
    const pins = new Map();
    const notes = new Map($$('.cityc a').map(a => [a.dataset.city, $('span', a).textContent]));
    // Label side for the named cities, chosen so that no label covers another pin; the second value is for a small map.
    const side = { Fullerton: ['top'], Anaheim: ['left', 'bottom'], 'Garden Grove': ['left', 'none'], 'Santa Ana': ['left', 'bottom'], 'Huntington Beach': ['right', 'none'] };
    links.forEach(a => {
      const name = a.dataset.city;
      if (pins.has(name)) return;
      const [x, y] = a.dataset.pin.split(','), pin = document.createElement('a'), tag = document.createElement('span');
      pin.className = 'pin' + (popular.has(name) ? ' pin--big' : '') + ` pin--${side[name] ? side[name][0] : x > 72 ? 'left' : 'right'}`;
      if (side[name] && side[name][1]) pin.dataset.small = side[name][1];
      pin.href = '#'; pin.tabIndex = -1; pin.style.cssText = `left:${x}%;top:${y}%`;
      tag.textContent = name; pin.append(tag); pinBox.append(pin); pins.set(name, pin);
    });
    let lit = '';
    const light = names => {
      if (lit === names.join()) return;
      lit = names.join();
      pinBox.classList.toggle('is-busy', names.length > 0);
      pinBox.classList.toggle('is-multiple', names.length > 1);
      pins.forEach((p, n) => p.classList.toggle('is-on', names.includes(n)));
    };
    const input = $('#city-q'), none = $('[data-none]'), all = $('[data-all]'), groups = $$('.dir__g', dir);
    let found = [];
    const highlightOnFocus = a => {
      a.addEventListener('pointermove', e => { if (e.movementX || e.movementY) light([a.dataset.city]); });
      a.addEventListener('focus', () => light([a.dataset.city]));
      // The chosen city stays lit when the pointer goes away.
      a.addEventListener('pointerleave', () => light(!found.length && pins.has(document.activeElement.dataset.city) ? [document.activeElement.dataset.city] : found));
      a.addEventListener('blur', () => light(found));
    };
    links.forEach(highlightOnFocus);

    // Cities shown as photo cards above are not in the list, so searching adds them to it.
    const extra = document.createElement('div');
    extra.className = 'dir__g'; extra.hidden = true; extra.append(document.createElement('ul'));
    $('.dir__c', dir).prepend(extra);
    const listed = new Set($$('[data-city]', dir).map(a => a.dataset.city));
    const showAll = () => {
      dir.classList.add('is-open');
      all.setAttribute('aria-expanded', 'true');
    };
    const openLetter = () => {
      if (groups.some(g => '#' + g.id === location.hash)) showAll();
    };
    openLetter();
    addEventListener('hashchange', openLetter);
    all.addEventListener('click', () => {
      showAll();
      $('a', groups[0]).focus();
    });

    input.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      found = q ? [...pins.keys()].filter(n => n.toLowerCase().split(' ').some((w, k, all) => all.slice(k).join(' ').startsWith(q))) : [];
      dir.classList.toggle('is-find', !!q);
      groups.forEach(g => {
        let any = false;
        $$('li', g).forEach(li => { const hit = !q || found.includes($('a', li).dataset.city); li.hidden = !hit; any = any || hit; });
        g.hidden = !any;
      });
      const more = found.filter(n => !listed.has(n)), ul = $('ul', extra);
      ul.replaceChildren(...more.map(name => {
        const li = document.createElement('li');
        const a = document.createElement('a');
        a.href = '#';
        a.dataset.city = name;
        const title = document.createElement('b');
        title.textContent = name;
        const description = document.createElement('span');
        description.textContent = notes.get(name);
        a.append(title, description);
        highlightOnFocus(a);
        li.append(a);
        return li;
      }));
      extra.hidden = !more.length;
      none.hidden = !q || found.length > 0;
      light(found);
    });

    // On a wide screen the list scrolls inside its card, so a letter moves the list and not the page.
    const letters = $$('.abc a'), glide = calm.matches ? 'auto' : 'smooth';
    const mark = id => letters.forEach(a => desktop.matches && a.hash === '#' + id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    let chosen = null;
    letters.forEach(a => a.addEventListener('click', e => {
      if (input.value) { input.value = ''; input.dispatchEvent(new Event('input')); }
      showAll();
      if (!desktop.matches) return;
      e.preventDefault();
      chosen = a.hash.slice(1);
      mark(chosen);
      const group = document.getElementById(chosen);
      dir.scrollTo({ top: group.offsetTop, behavior: glide });
      if (!e.detail) $('a', group).focus({ preventScroll: true }); // opened with the keyboard: go on from there
    }));
    mark(groups[0].id);
    ['wheel', 'pointerdown', 'keydown'].forEach(type => dir.addEventListener(type, () => { chosen = null; }, { passive: true }));
    input.addEventListener('input', () => { chosen = null; dir.scrollTo({ top: 0, behavior: 'instant' }); mark(input.value ? '' : groups[0].id); });
    dir.addEventListener('scroll', () => {
      if (chosen || input.value || !desktop.matches) return;
      const end = dir.scrollTop + dir.clientHeight > dir.scrollHeight - 4;
      mark((end ? groups : groups.filter(g => g.offsetTop <= dir.scrollTop + 30)).at(-1)?.id);
    }, { passive: true });

    // A pin on the map points to its line in the list, or to its photo.
    pins.forEach((pin, name) => pin.addEventListener('click', () => {
      if (!desktop.matches) return;
      if (input.value) { input.value = ''; input.dispatchEvent(new Event('input')); }
      const row = $(`.dir__g[id] [data-city="${name}"]`, dir), photo = $(`.cityc [data-city="${name}"]`);
      chosen = null;
      if (row) dir.scrollTo({ top: row.offsetTop - 120, behavior: glide });
      else photo.scrollIntoView({ block: 'nearest', behavior: glide });
      (row || photo).focus({ preventScroll: true });
    }));
  };
  // County map: its picture is fetched when the section comes near. Until then the counties are plain blue.
  const relief = $$('.soca image');
  if (relief.length) new IntersectionObserver((seen, watch) => {
    if (!seen.some(e => e.isIntersecting)) return;
    watch.disconnect();
    relief.forEach(i => i.setAttribute('href', i.dataset.src));
  }, { rootMargin: '1200px 0px' }).observe(relief[0].closest('section'));

  // City photos: the one pointed at, tapped or reached with the keyboard opens.
  // A resting pointer opens nothing while the page scrolls under it.
  const slices = $$('.cityc li');
  slices.forEach(li => {
    const open = () => slices.forEach(s => s.classList.toggle('is-open', s === li));
    li.addEventListener('focusin', open);
    li.addEventListener('pointerdown', open);
    li.addEventListener('pointermove', e => { if (e.movementX || e.movementY) open(); });
  });

  // Initialize the directory before the browser follows a city-letter deep link.
  if (pinBox && dir) cityMap();

  /* ---------- Newsletter ----------
     The page has no newsletter endpoint, so the form is not sent anywhere. */
  const news = $('[data-news]');
  if (news) news.addEventListener('submit', e => e.preventDefault());
})();
