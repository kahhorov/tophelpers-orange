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

  /* ---------- Small windows (ratings, locations): open next to the button that was pressed ---------- */
  const popovers = 'popover' in HTMLElement.prototype; // not in Safari 16 and older: there a class opens the same windows
  const openPop = () => $(popovers ? '.pop:popover-open' : '.pop.is-open');
  const hidePop = p => popovers ? p.hidePopover() : p.classList.remove('is-open');
  document.addEventListener('click', e => {
    const btn = e.target.closest('button.rate, button.more');
    const pop = btn && document.getElementById(btn.getAttribute('popovertarget'));
    if (!pop) return;
    pop.style.display = 'block'; // only to measure it, before the browser opens it
    const w = pop.offsetWidth, h = pop.offsetHeight, b = btn.getBoundingClientRect();
    pop.style.display = '';
    const above = b.bottom + 8 + h > innerHeight && b.top - h > 8;
    pop.style.setProperty('--x', Math.max(12, Math.min(b.left, root.clientWidth - w - 12)) + 'px');
    pop.style.setProperty('--y', above ? 'auto' : b.bottom + 8 + 'px');
    pop.style.setProperty('--b', above ? innerHeight - b.top + 6 + 'px' : 'auto');
  }, true);
  // On phones the window is a sheet at the bottom of the screen; elsewhere it must not float away from its button
  const sheet = matchMedia('(max-width: 767px)');
  addEventListener('scroll', () => { const p = !sheet.matches && openPop(); if (p) hidePop(p); }, { passive: true });
  if (!popovers) {
    document.addEventListener('click', e => {
      const btn = e.target.closest('[popovertarget]');
      if (!btn) return;
      const p = openPop(), next = document.getElementById(btn.getAttribute('popovertarget'));
      if (p) hidePop(p);
      if (next !== p) next.classList.add('is-open');
    });
    document.addEventListener('pointerdown', e => { const p = openPop(); if (p && !p.contains(e.target) && !e.target.closest('[popovertarget]')) hidePop(p); });
    document.addEventListener('keydown', e => { const p = e.key === 'Escape' && openPop(); if (p) hidePop(p); });
  }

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

    // The eight cities at the top are not in the A to Z list, so searching adds them to it.
    const extra = document.createElement('div');
    extra.className = 'dir__g'; extra.hidden = true; extra.append(document.createElement('ul'));
    $('.dir__c', dir).prepend(extra);
    const listed = new Set($$('[data-city]', dir).map(a => a.dataset.city));
    const allText = $('span', all).textContent;
    const showAll = (open = true) => {
      dir.classList.toggle('is-open', open);
      all.setAttribute('aria-expanded', open);
      $('span', all).textContent = open ? 'Show fewer cities' : allText;
    };
    const openLetter = () => {
      if (groups.some(g => '#' + g.id === location.hash)) showAll();
    };
    openLetter();
    addEventListener('hashchange', openLetter);
    all.addEventListener('click', e => {
      const open = !dir.classList.contains('is-open');
      showAll(open);
      if (!open) $('.az').scrollIntoView({ behavior: 'instant' }); // the list got shorter: go back to its start
      else if (!e.detail) $('a', groups[2]).focus({ preventScroll: true }); // opened with the keyboard: go on from the first new city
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

    // A letter is a plain link to its place in the full list.
    $$('.abc a').forEach(a => a.addEventListener('click', () => {
      if (input.value) { input.value = ''; input.dispatchEvent(new Event('input')); }
      showAll();
    }));
  };
  // County map: its picture is fetched when the section comes near. Until then the counties are plain blue.
  const relief = $$('.soca image');
  if (relief.length) new IntersectionObserver((seen, watch) => {
    if (!seen.some(e => e.isIntersecting)) return;
    watch.disconnect();
    relief.forEach(i => i.setAttribute('href', i.dataset.src));
  }, { rootMargin: '1200px 0px' }).observe(relief[0].closest('section'));

  // Initialize the directory before the browser follows a city-letter deep link.
  if (pinBox && dir) cityMap();

  /* ---------- Newsletter ----------
     The page has no newsletter endpoint, so the form is not sent anywhere. */
  const news = $('[data-news]');
  if (news) news.addEventListener('submit', e => e.preventDefault());
})();
