/* La cabane de Rayen : logique de l'application (sans dépendance, fonctionne en file://) */
(function () {
  'use strict';
  const D = window.CABANE, ISO = window.ISO;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fmt = n => Math.round(n).toLocaleString('fr-FR').replace(/ | /g, ' ');

  /* ---------- Mémoire locale ---------- */
  const store = {
    get(k, d) { try { const v = localStorage.getItem('cabane.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('cabane.' + k, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ } }
  };
  let done = new Set(store.get('done', []));
  let bought = new Set(store.get('mat', []));
  let quotes = store.get('budget', {});

  /* ---------- Icônes (un seul style : trait 2 px) ---------- */
  const ICON = {
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    drop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12l5 5L20 6"/></svg>',
    warn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17v.5" stroke-linecap="round"/></svg>',
    cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4h2l2.4 11h10.2L20 8H6.2"/><circle cx="9" cy="19.5" r="1.4"/><circle cx="17" cy="19.5" r="1.4"/></svg>'
  };

  /* ---------- Images : cadre neutre si absente, zoom au clic ---------- */
  function wireImages(root) {
    $$('img', root).forEach(img => {
      const ph = img.closest('.ph');
      const fail = () => { if (ph) ph.classList.add('missing'); };
      if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) fail();
      img.addEventListener('error', fail, { once: true });
      img.addEventListener('load', () => ph && ph.classList.remove('missing'), { once: true });
    });
  }
  const zoom = $('#zoom');
  document.addEventListener('click', e => {
    const img = e.target.closest('img[data-zoom]');
    if (!img || img.closest('.missing')) return;
    $('img', zoom).src = img.src; $('img', zoom).alt = img.alt;
    zoom.showModal();
  });
  zoom.addEventListener('click', e => { if (e.target === zoom || e.target.closest('.close')) zoom.close(); });

  /* ---------- Onglets ---------- */
  const TABS = ['etapes', 'eclatee', 'materiaux', 'budget', 'final'];
  const tabBtns = $$('.tabs [role=tab]');
  function showTab(id, focus) {
    const m = /^etapes\/(\d+)$/.exec(id || '');
    if (m) { id = 'etapes'; Steps.go(+m[1]); }
    if (TABS.indexOf(id) < 0) id = 'etapes';
    tabBtns.forEach(b => {
      const on = b.dataset.tab === id;
      b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1;
      $('#p-' + b.dataset.tab).hidden = !on;
      if (on && focus) b.focus();
    });
    if (!m && location.hash.slice(1) !== id) history.replaceState(null, '', '#' + id);
    if (id === 'eclatee') Exp.open();
    if (id === 'final') Final.open();
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }
  tabBtns.forEach((b, i) => {
    b.addEventListener('click', () => showTab(b.dataset.tab));
    b.addEventListener('keydown', e => {
      const k = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (k) { e.preventDefault(); showTab(TABS[(i + k + TABS.length) % TABS.length], true); }
    });
  });
  window.addEventListener('hashchange', () => showTab(location.hash.slice(1)));

  /* ---------- Rendu 3D dans un <svg> ---------- */
  const boundsCache = {};
  function boundsFor(key, list) {
    if (boundsCache[key]) return boundsCache[key];
    let b = [1e9, 1e9, -1e9, -1e9];
    list.forEach(o => { const r = ISO.render(o).bounds; b = [Math.min(b[0], r[0]), Math.min(b[1], r[1]), Math.max(b[2], r[2]), Math.max(b[3], r[3])]; });
    return (boundsCache[key] = b);
  }
  function drawIso(svg, opts, bounds, pad, extra) {
    const r = ISO.render(opts);
    const p = pad || 24;
    const vb = [bounds[0] - p, bounds[1] - p, bounds[2] - bounds[0] + 2 * p, bounds[3] - bounds[1] + 2 * p];
    svg.setAttribute('viewBox', vb.map(v => v.toFixed(0)).join(' '));
    const g = ISO.groundPoly(r.cam, -2.4, -0.4, 5.4, 3.8);
    let s = '<polygon class="ground" points="' + g + '"/>';
    s += r.svg;
    if (opts.step === 1 || opts.step === 2) s += ISO.strings(r.cam);
    if (extra) s += extra(r, vb);
    svg.innerHTML = s;
    return r;
  }

  /* =========================================================
     ÉTAPES
     ========================================================= */
  const Steps = (function () {
    let cur = Math.min(store.get('cur', 0), D.steps.length - 1);
    const rail = $('#rail'), art = $('#step');
    const HL = { 0: [], 1: [], 10: ['chem', 'amen'], 12: ['murs', 'chain', 'pign', 'chem'], 16: [] };
    const VIEW = { 10: 'cut-ne', 13: 'cut', 14: 'cut', 15: 'cut-ne', 16: 'nw' };
    const matIndex = {};
    D.materiaux.forEach(c => c.items.forEach(it => { matIndex[it.id] = it; }));

    function renderRail() {
      rail.innerHTML = D.steps.map(s => '<li class="' + (done.has(s.n) ? 'is-done' : '') + (s.n === cur ? ' is-current' : '') + '">' +
        '<button type="button" data-step="' + s.n + '"' + (s.n === cur ? ' aria-current="step"' : '') + '>' +
        '<span class="num">' + (done.has(s.n) ? ICON.check.replace('<svg', '<svg width="14" height="14"') : s.n) + '</span>' +
        '<span><span class="t">' + esc(s.titre) + '</span><span class="d">' + esc(s.duree) + '</span></span></button></li>').join('');
    }
    function stepState(n) {
      const v = VIEW[n] || 'nw';
      return { view: v === 'cut-ne' ? 'ne' : v === 'cut' ? 'nw' : v, cut: v.indexOf('cut') === 0, step: n, fini: n >= 12, explode: 0, wall: true, highlightStep: n, hl: HL[n] };
    }
    function render(focus) {
      const s = D.steps[cur];
      const needs = (s.mats || []).map(id => matIndex[id]).filter(Boolean);
      art.innerHTML =
        '<div class="step-head"><div>' +
          '<p class="step-kicker">Étape ' + s.n + ' sur ' + (D.steps.length - 1) + '</p>' +
          '<h2 tabindex="-1">' + esc(s.titre) + '</h2>' +
          '<div class="chips"><span class="chip">' + ICON.clock + esc(s.duree) + '</span>' +
          (s.attente ? '<span class="chip wait">' + ICON.drop + 'Attente : ' + esc(s.attente) + '</span>' : '') + '</div>' +
        '</div>' +
        '<button class="btn ' + (done.has(s.n) ? 'done' : 'ghost') + '" type="button" id="toggleDone" aria-pressed="' + done.has(s.n) + '">' +
          (done.has(s.n) ? ICON.check.replace('<svg', '<svg width="18" height="18"') + 'Étape faite' : 'Marquer comme faite') + '</button></div>' +
        '<p class="step-intro">' + esc(s.intro) + '</p>' +
        '<div class="step-visual' + (s.img ? '' : ' solo') + '">' +
          '<figure class="vis"><span class="vis-tag"><span class="sw"></span>' + (s.n === 0 ? 'Le terrain, avant le chantier' : (HL[s.n] && HL[s.n].length === 0 && s.n !== 1 ? 'La cabane terminée' : 'En couleur : ce que tu fais à cette étape')) + '</span>' +
          '<svg class="iso" id="stepSvg" role="img" aria-label="Schéma 3D de la cabane à l\'étape ' + s.n + '"></svg>' +
          '<figcaption>' + (VIEW[s.n] === 'cut' ? 'Vue en coupe : façade et toit retirés pour voir dedans.' : VIEW[s.n] === 'cut-ne' ? 'Vue en coupe depuis le côté du lit : on voit le feu dans le mur ouest.' : 'Schéma 3D à l\'échelle, vu du côté de la cheminée (nord-ouest).') + '</figcaption></figure>' +
          (s.img ? '<figure class="vis photo ph"><img src="images/' + s.img + '" alt="Illustration de l\'étape : ' + esc(s.titre) + '" loading="lazy" data-zoom><figcaption>Illustration générée par ChatGPT. Les cotes du dossier font foi.</figcaption></figure>' : '') +
        '</div>' +
        '<div class="step-body"><div><h3>À faire</h3><ol class="todo">' + s.actions.map(a => '<li>' + esc(a) + '</li>').join('') + '</ol></div>' +
        '<div>' +
          '<div class="box ctrl"><h4>' + ICON.check + 'Contrôle avant de continuer</h4><p>' + esc(s.controle) + '</p></div>' +
          (s.attention.length ? '<div class="box warn"><h4>' + ICON.warn + 'Attention</h4><ul>' + s.attention.map(a => '<li>' + esc(a) + '</li>').join('') + '</ul></div>' : '') +
          (needs.length ? '<div class="box need"><h4>' + ICON.cart + 'Il te faut</h4><ul>' + needs.map(m => '<li>' + esc(m.a) + (m.q ? ' · ' + esc(m.q) : '') + '</li>').join('') + '</ul><p style="margin-top:10px"><a href="#materiaux">Voir toute la liste</a></p></div>' : '') +
        '</div></div>' +
        '<nav class="step-nav" aria-label="Changer d\'étape">' +
          '<button class="btn ghost" type="button" data-go="-1"' + (cur === 0 ? ' disabled' : '') + '>← ' + (cur > 0 ? esc(D.steps[cur - 1].titre) : 'Début') + '</button>' +
          '<span class="kbd">Flèches ← → du clavier</span>' +
          '<button class="btn" type="button" data-go="1"' + (cur === D.steps.length - 1 ? ' disabled' : '') + '>' + (cur < D.steps.length - 1 ? esc(D.steps[cur + 1].titre) : 'Fin') + ' →</button>' +
        '</nav>';
      const st = stepState(s.n);
      const svg = $('#stepSvg');
      const b = boundsFor('steps-' + st.view, [{ view: st.view, step: 16, fini: true, explode: 0, wall: true }, { view: st.view, step: 3, explode: 0, wall: true }]);
      drawIso(svg, st, b, 30);
      svg.classList.toggle('dim', !!(st.hl ? st.hl.length : true) && s.n !== 0 && s.n !== 16);
      wireImages(art);
      renderRail();
      const curEl = $('.is-current', rail);
      if (curEl) rail.scrollTo({ left: curEl.offsetLeft - 16, top: curEl.offsetTop - 80 });
      updateProgress();
      store.set('cur', cur);
      if (focus) { $('h2', art).focus({ preventScroll: true }); }
    }
    function go(n, focus) {
      cur = Math.max(0, Math.min(D.steps.length - 1, n));
      render(focus);
      if (focus) window.scrollTo({ top: 0 });
    }
    rail.addEventListener('click', e => { const b = e.target.closest('[data-step]'); if (b) go(+b.dataset.step, true); });
    art.addEventListener('click', e => {
      const g = e.target.closest('[data-go]'); if (g) return go(cur + +g.dataset.go, true);
      if (e.target.closest('#toggleDone')) {
        done.has(cur) ? done.delete(cur) : done.add(cur);
        store.set('done', [...done]);
        render();
      }
    });
    document.addEventListener('keydown', e => {
      if ($('#p-etapes').hidden || e.target.closest('input, textarea, [role=tab]') || zoom.open) return;
      if (e.key === 'ArrowRight') go(cur + 1, true);
      if (e.key === 'ArrowLeft') go(cur - 1, true);
    });
    return { render, go };
  })();

  function updateProgress() {
    const n = done.size, t = D.steps.length;
    $('#progressTxt').textContent = n + ' / ' + t;
    $('#ring').style.strokeDashoffset = (113.1 * (1 - n / t)).toFixed(1);
  }

  /* =========================================================
     VUE ÉCLATÉE
     ========================================================= */
  const Exp = (function () {
    const svg = $('#expSvg'), legend = $('#legend'), card = $('#layerCard'), range = $('#explode'), out = $('#explodeVal');
    let st = { view: 'nw', fini: false, wall: true, explode: 1 }, sel = null, opened = false, raf = 0;
    const byId = {}; D.layers.forEach(l => { byId[l.id] = l; });

    legend.innerHTML = D.layers.map(l => '<li><button type="button" data-layer="' + l.id + '" aria-pressed="false"><span class="n">' + l.n + '</span><span>' + esc(l.nom) + '</span><span class="s">étape ' + l.step + '</span></button></li>').join('');

    function callouts(r, vb) {
      const midX = vb[0] + vb[2] / 2;
      const L = [], R = [];
      D.layers.forEach(l => { const a = r.anchors[l.id]; if (a) (a.x < midX ? L : R).push({ l, a }); });
      const place = (arr, x) => {
        arr.sort((p, q) => p.a.y - q.a.y);
        let last = -1e9;
        return arr.map(o => { const y = Math.max(o.a.y, last + 30); last = y; return { o, x, y }; });
      };
      const left = place(L, vb[0] + 22), right = place(R, vb[0] + vb[2] - 22);
      return left.concat(right).map(({ o, x, y }) =>
        '<g class="callout' + (sel === o.l.id ? ' on' : '') + '" data-l="' + o.l.id + '" role="button" tabindex="-1" aria-label="' + esc(o.l.nom) + '">' +
        '<line x1="' + o.a.x.toFixed(1) + '" y1="' + o.a.y.toFixed(1) + '" x2="' + x.toFixed(1) + '" y2="' + y.toFixed(1) + '"/>' +
        '<circle cx="' + o.a.x.toFixed(1) + '" cy="' + o.a.y.toFixed(1) + '" r="3"/>' +
        '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="13"/><text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '">' + o.l.n + '</text></g>').join('');
    }
    function draw() {
      const key = 'exp-' + st.view;
      const b = boundsFor(key, [
        { view: st.view, step: 16, fini: false, explode: 1, wall: true },
        { view: st.view, step: 16, fini: false, explode: 0, wall: true }
      ]);
      const wide = [b[0] - 70, b[1], b[2] + 70, b[3]];
      drawIso(svg, { view: st.view, step: 14, fini: st.fini, explode: st.explode, wall: st.wall }, wide, 16, callouts);
      applySel();
    }
    function applySel() {
      svg.classList.toggle('has-sel', !!sel);
      $$('.pz', svg).forEach(g => g.classList.toggle('on', g.dataset.l === sel));
      $$('.callout', svg).forEach(g => g.classList.toggle('on', g.dataset.l === sel));
      $$('button', legend).forEach(b => b.setAttribute('aria-pressed', b.dataset.layer === sel));
      const l = byId[sel];
      card.innerHTML = l
        ? '<h3>' + l.n + '. ' + esc(l.nom) + '</h3><p>' + esc(l.resume) + '</p>' +
          '<h4>Cotes</h4><ul>' + l.cotes.map(c => '<li>' + esc(c) + '</li>').join('') + '</ul>' +
          '<h4>Matériaux</h4><ul>' + l.mats.map(c => '<li>' + esc(c) + '</li>').join('') + '</ul>' +
          '<button class="btn" type="button" data-goto="' + l.step + '">Voir l\'étape ' + l.step + ' →</button>'
        : '<h3>Comment la lire</h3><p class="empty">La cabane est séparée en 11 couches, dans l\'ordre où tu les construis : des fondations en bas jusqu\'à la membrane du toit en haut. La cheminée part à droite, la porte vient vers toi.</p><p class="empty">Clique un numéro, une couche du dessin ou une ligne de la liste pour voir ses cotes et ses matériaux.</p>';
    }
    function select(id) { sel = sel === id ? null : id; applySel(); }
    let drawRaf = 0;
    function setExplode(v) {
      st.explode = v; range.value = Math.round(v * 100); out.textContent = Math.round(v * 100) + ' %';
      cancelAnimationFrame(drawRaf);
      drawRaf = requestAnimationFrame(draw);
    }
    range.addEventListener('input', () => { cancelAnimationFrame(raf); setExplode(range.value / 100); });
    $$('[data-view]').forEach(b => b.addEventListener('click', () => {
      st.view = b.dataset.view; $$('[data-view]').forEach(x => x.setAttribute('aria-checked', x === b)); draw();
    }));
    $$('[data-fini]').forEach(b => b.addEventListener('click', () => {
      st.fini = b.dataset.fini === '1'; $$('[data-fini]').forEach(x => x.setAttribute('aria-checked', x === b)); draw();
    }));
    $('#showWall').addEventListener('change', e => { st.wall = e.target.checked; draw(); });
    legend.addEventListener('click', e => { const b = e.target.closest('[data-layer]'); if (b) select(b.dataset.layer); });
    svg.addEventListener('click', e => { const g = e.target.closest('[data-l]'); if (g && g.dataset.l !== 'decor') select(g.dataset.l); else if (!g) select(null); });
    svg.addEventListener('pointerover', e => {
      if (sel) return;
      const g = e.target.closest('[data-l]'); if (!g || g.dataset.l === 'decor') return;
      $$('button', legend).forEach(b => b.classList.toggle('hover', b.dataset.layer === g.dataset.l));
    });
    card.addEventListener('click', e => { const b = e.target.closest('[data-goto]'); if (b) { Steps.go(+b.dataset.goto); showTab('etapes'); } });

    function open() {
      if (opened) return;
      opened = true;
      if (reduceMotion) { setExplode(1); return; }
      // Ouverture : la cabane assemblée s'écarte couche par couche
      const t0 = performance.now(), dur = 1400;
      st.explode = 0; range.value = 0; out.textContent = '0 %'; draw();
      const tick = t => {
        const k = Math.min(1, (t - t0 - 250) / dur);
        if (k < 0) { raf = requestAnimationFrame(tick); return; }
        const ease = 1 - Math.pow(1 - k, 4);
        st.explode = ease; range.value = Math.round(ease * 100); out.textContent = Math.round(ease * 100) + ' %';
        draw();
        if (k < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }
    applySel();
    return { open };
  })();

  /* =========================================================
     MATÉRIAUX
     ========================================================= */
  const Mat = (function () {
    const list = $('#matList');
    let filter = 'all';
    const all = []; D.materiaux.forEach(c => c.items.forEach(i => all.push(i)));
    function render() {
      list.innerHTML = D.materiaux.map(c => {
        const n = c.items.filter(i => bought.has(i.id)).length;
        return '<section class="mcat"><div class="mcat-head"><h3>' + esc(c.cat) + '</h3><span class="cnt">' + n + ' / ' + c.items.length + ' achetés</span></div>' +
          (c.note ? '<p class="mcat-note">' + esc(c.note) + '</p>' : '') +
          '<div class="mrow mhead-row" aria-hidden="true"><span></span><span>Article</span><span>Quantité</span><span>Prix indicatif</span><span>Remarque</span><span>Étapes</span></div>' +
          c.items.map(i => {
            const on = bought.has(i.id);
            const hid = (filter === 'todo' && on) || (filter === 'done' && !on);
            return '<div class="mrow' + (on ? ' is-done' : '') + (hid ? ' hidden' : '') + '">' +
              '<input type="checkbox" id="m-' + i.id + '" data-id="' + i.id + '"' + (on ? ' checked' : '') + '>' +
              '<label class="art" for="m-' + i.id + '">' + esc(i.a) + '</label>' +
              '<span class="q">' + esc(i.q || '—') + '</span>' +
              '<span class="p' + (!i.p || i.p === 'à chiffrer' ? ' tbd' : '') + '">' + esc(i.p || 'à chiffrer') + '</span>' +
              '<span class="r">' + esc(i.r || '') + '</span>' +
              '<span class="e">' + (i.e || []).map(n => '<button type="button" data-step="' + n + '" title="' + esc(D.steps[n].titre) + '">Ét. ' + n + '</button>').join('') + '</span></div>';
          }).join('') + '</section>';
      }).join('');
      const n = all.filter(i => bought.has(i.id)).length;
      $('#matStats').innerHTML = '<div><b>' + all.length + '</b><span>articles</span></div><div><b>' + n + '</b><span>achetés ou déjà là</span><span class="bar"><i style="width:' + (100 * n / all.length).toFixed(1) + '%"></i></span></div><div><b>~1 200 DT</b><span>déjà chiffrés</span></div>';
    }
    list.addEventListener('change', e => {
      const id = e.target.dataset.id; if (!id) return;
      e.target.checked ? bought.add(id) : bought.delete(id);
      store.set('mat', [...bought]); render();
      const el = $('#m-' + CSS.escape(id)); if (el) el.focus();
    });
    list.addEventListener('click', e => { const b = e.target.closest('[data-step]'); if (b) { Steps.go(+b.dataset.step); showTab('etapes'); } });
    $$('.filter [data-f]').forEach(b => b.addEventListener('click', () => {
      filter = b.dataset.f; $$('.filter [data-f]').forEach(x => x.setAttribute('aria-checked', x === b)); render();
    }));
    $('#doseTable').innerHTML = '<thead><tr><th>Usage</th><th class="num">Ciment (sacs de 50 kg)</th><th class="num">Sable</th><th class="num">Gravier</th><th class="num">Eau</th></tr></thead><tbody>' +
      D.dosages.map(d => '<tr><td>' + esc(d.usage) + '</td><td class="num">' + esc(d.ciment) + '</td><td class="num">' + esc(d.sable || '—') + '</td><td class="num">' + esc(d.gravier || '—') + '</td><td class="num">' + esc(d.eau || '—') + '</td></tr>').join('') + '</tbody>';
    render();
  })();

  /* =========================================================
     BUDGET
     ========================================================= */
  (function () {
    const known = D.budgetConnu, todo = D.budgetAChiffrer;
    const COLORS = ['oklch(0.55 0.14 40)', 'oklch(0.66 0.12 50)', 'oklch(0.5 0.02 60)', 'oklch(0.82 0.04 70)'];
    const QUOTED = 'oklch(0.5 0.1 150)';
    const knownTotal = known.reduce((a, k) => a + k.montant, 0);
    $('#known').innerHTML = '<thead><tr><th>Poste</th><th>Détail</th><th class="num">Montant</th></tr></thead><tbody>' +
      known.map((k, i) => '<tr><td><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:' + COLORS[i] + ';margin-right:8px"></span><b>' + esc(k.nom) + '</b></td><td>' + esc(k.detail) + '</td><td class="num">' + fmt(k.montant) + ' DT</td></tr>').join('') +
      '</tbody><tfoot><tr><td colspan="2">Sous-total connu</td><td class="num">' + fmt(knownTotal) + ' DT</td></tr></tfoot>';

    const tb = $('#quotes');
    tb.innerHTML = '<thead><tr><th>Poste</th><th class="num">Devis 1</th><th class="num">Devis 2</th><th class="num">Retenu</th></tr></thead><tbody>' +
      todo.map(t => {
        const q = quotes[t.id] || {};
        return '<tr data-id="' + t.id + '"><td><b>' + esc(t.nom) + '</b><span class="sub">' + esc(t.detail) + '</span></td>' +
          ['d1', 'd2', 'r'].map(f => '<td><input inputmode="decimal" autocomplete="off" data-f="' + f + '" value="' + esc(q[f] || '') + '" aria-label="' + esc(t.nom) + ' : ' + (f === 'd1' ? 'devis 1' : f === 'd2' ? 'devis 2' : 'montant retenu') + ' en dinars"></td>').join('') + '</tr>';
      }).join('') + '</tbody><tfoot><tr><td>Sous-total chiffré</td><td></td><td></td><td class="num" id="quotedTotal">0 DT</td></tr></tfoot>';

    const num = v => { if (v == null || String(v).trim() === '') return null; const n = parseFloat(String(v).replace(/\s/g, '').replace(',', '.')); return isFinite(n) && n >= 0 ? n : NaN; };
    function retained(id) {
      const q = quotes[id] || {}, r = num(q.r), a = num(q.d1), b = num(q.d2);
      if (r != null && !isNaN(r)) return r;
      const c = [a, b].filter(x => x != null && !isNaN(x));
      return c.length ? Math.min.apply(null, c) : null;
    }
    function update() {
      let quoted = 0, missing = 0;
      todo.forEach(t => {
        const v = retained(t.id), row = $('tr[data-id="' + t.id + '"]', tb), rin = $('input[data-f=r]', row);
        rin.placeholder = v != null && !num((quotes[t.id] || {}).r) ? fmt(v) : '';
        if (v == null) missing++; else quoted += v;
      });
      $('#quotedTotal').textContent = fmt(quoted) + ' DT';
      const total = knownTotal + quoted;
      $('#totalAll').textContent = fmt(total) + ' DT';
      const segs = known.map((k, i) => ({ n: k.nom, v: k.montant, c: COLORS[i] }));
      if (quoted > 0) segs.push({ n: 'Tes devis', v: quoted, c: QUOTED });
      const scale = Math.max(total, 1);
      $('#stack').innerHTML = segs.map(s => '<i style="flex:0 0 calc(' + (100 * s.v / scale).toFixed(2) + '% - 2px);background:' + s.c + '" title="' + esc(s.n) + ' : ' + fmt(s.v) + ' DT"></i>').join('');
      $('#stack').setAttribute('aria-label', 'Répartition : ' + segs.map(s => s.n + ' ' + fmt(s.v) + ' DT').join(', '));
      $('#stackKey').innerHTML = segs.map(s => '<li><i style="background:' + s.c + '"></i>' + esc(s.n) + ' <b>' + fmt(s.v) + ' DT</b></li>').join('');
      $('#totalHint').textContent = missing
        ? missing + ' poste' + (missing > 1 ? 's' : '') + ' sur ' + todo.length + ' encore à chiffrer : le vrai total sera plus élevé.'
        : 'Tous les postes sont chiffrés. Garde 10 % de marge pour les imprévus : ' + fmt(total * 1.1) + ' DT.';
    }
    tb.addEventListener('input', e => {
      const inp = e.target, id = inp.closest('tr').dataset.id;
      const v = num(inp.value);
      inp.setAttribute('aria-invalid', v != null && isNaN(v));
      quotes[id] = Object.assign({}, quotes[id], { [inp.dataset.f]: inp.value });
      store.set('budget', quotes); update();
    });
    $('#resetBudget').addEventListener('click', () => {
      quotes = {}; store.set('budget', quotes);
      $$('input', tb).forEach(i => { i.value = ''; i.removeAttribute('aria-invalid'); });
      update();
    });
    update();
  })();

  /* =========================================================
     RÉSULTAT FINAL
     ========================================================= */
  const Final = (function () {
    let view = 'nw', opened = false;
    const svg = $('#finalSvg');
    function draw() {
      const b = boundsFor('final-' + view, [{ view, step: 16, fini: true, explode: 0, wall: true }]);
      drawIso(svg, { view, step: 16, fini: true, explode: 0, wall: true }, b, 20);
    }
    $$('[data-fview]').forEach(b => b.addEventListener('click', () => {
      view = b.dataset.fview; $$('[data-fview]').forEach(x => x.setAttribute('aria-checked', x === b)); draw();
    }));
    $('#rules').innerHTML = D.regles.map(r => '<li>' + esc(r) + '</li>').join('');
    heights();
    function open() { if (opened) return; opened = true; draw(); }
    return { open };
  })();

  /* Élévation côté façade : tout reste sous le haut du mur */
  function heights() {
    const s = 82, G = 300, X = x => 40 + (3.4 - x) * s, Y = z => G - z * s; // façade vue du nord : l'ouest est à droite
    const roofZ = x => 2.62 - Math.abs(x - 1.5) * Math.tan(Math.PI / 12);
    let o = '';
    o += '<rect x="14" y="' + Y(2.84) + '" width="' + (X(-1.0) - 14) + '" height="' + (2.84 * s) + '" fill="#d8d0c2"/>';
    o += '<rect x="10" y="' + Y(2.84) + '" width="' + (X(-1.0) - 6) + '" height="5" fill="#c3b8a5"/>';
    o += '<text class="muted" x="22" y="' + (Y(2.84) + 24) + '">mur du jardin (derrière)</text>';
    // cabane
    o += '<rect x="' + X(3) + '" y="' + Y(2.06) + '" width="' + (3 * s) + '" height="' + (1.96 * s) + '" fill="#f1ebe1" stroke="#c9bfae"/>';
    o += '<polygon points="' + [[3, 2.06], [1.5, 2.44], [0, 2.06]].map(p => X(p[0]) + ',' + Y(p[1])).join(' ') + '" fill="#efe8dd" stroke="#c9bfae"/>';
    o += '<polyline points="' + [[3.3, roofZ(3.3)], [1.5, 2.62], [-0.3, roofZ(-0.3)]].map(p => X(p[0]) + ',' + Y(p[1])).join(' ') + '" fill="none" stroke="#8d969c" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/>';
    o += '<rect x="' + X(1.9) + '" y="' + Y(1.86) + '" width="' + (0.8 * s) + '" height="' + (1.76 * s) + '" fill="#9b6a3f"/>';
    o += '<line x1="' + X(1.9) + '" x2="' + X(1.1) + '" y1="' + Y(1.4) + '" y2="' + Y(1.4) + '" stroke="#5b4f48" stroke-width="3"/>';
    o += '<line x1="' + X(1.9) + '" x2="' + X(1.1) + '" y1="' + Y(0.5) + '" y2="' + Y(0.5) + '" stroke="#5b4f48" stroke-width="3"/>';
    // cheminée en applique (à droite : côté ouest)
    o += '<rect x="' + X(0) + '" y="' + Y(1.25) + '" width="' + (0.6 * s) + '" height="' + (1.25 * s) + '" fill="#a59889"/>';
    o += '<polygon points="' + [[0, 1.25], [-0.6, 1.25], [-0.575, 1.45], [-0.025, 1.45]].map(p => X(p[0]) + ',' + Y(p[1])).join(' ') + '" fill="#a59889"/>';
    o += '<rect x="' + X(-0.025) + '" y="' + Y(2.45) + '" width="' + (0.55 * s) + '" height="' + (1.0 * s) + '" fill="#efe8dd" stroke="#c9bfae"/>';
    o += '<rect x="' + X(-0.1) + '" y="' + Y(2.49) + '" width="' + (0.4 * s) + '" height="' + (0.04 * s) + '" fill="#aab3b9"/>';
    o += '<rect x="' + X(-0.18) + '" y="' + Y(2.62) + '" width="' + (0.24 * s) + '" height="' + (0.13 * s) + '" fill="#7f888e"/>';
    o += '<rect x="' + X(-0.08) + '" y="' + Y(2.68) + '" width="' + (0.44 * s) + '" height="' + (0.06 * s) + '" fill="#aab3b9"/>';
    // sol et dalle
    o += '<line x1="0" x2="420" y1="' + G + '" y2="' + G + '" stroke="#6f5843" stroke-width="2"/>';
    o += '<rect x="' + X(3) + '" y="' + Y(0.1) + '" width="' + (3 * s) + '" height="' + (0.1 * s) + '" fill="#b8b5ad"/>';
    // repères
    const marks = [
      { z: 2.80, x: X(-1.0) - 4, t: 'Haut du mur', v: '2,80', ly: 46 },
      { z: 2.68, x: X(-0.3), t: 'Chapeau (max 2,70)', v: '2,68', ly: 78 },
      { z: 2.62, x: X(1.5), t: 'Faîtage', v: '2,62', ly: 110 },
      { z: 2.06, x: X(0), t: 'Chaînage', v: '2,06', ly: 150 },
      { z: 0.10, x: X(0), t: 'Dalle', v: '0,10', ly: Y(0.1) - 10 }
    ];
    const lx = 432;
    marks.forEach(m => {
      o += '<polyline points="' + m.x + ',' + Y(m.z) + ' ' + (lx - 70) + ',' + Y(m.z) + ' ' + (lx - 8) + ',' + m.ly + '" fill="none" stroke="#9a8f80" stroke-width="1" stroke-dasharray="3 3"/>';
      o += '<circle cx="' + m.x + '" cy="' + Y(m.z) + '" r="3" fill="#7a4a2a"/>';
      o += '<text class="val" x="' + lx + '" y="' + (m.ly + 5) + '">' + m.v + ' m</text><text class="lbl" x="' + (lx + 62) + '" y="' + (m.ly + 5) + '">' + m.t + '</text>';
    });
    o += '<text class="muted" x="' + X(3) + '" y="' + (G + 20) + '">Façade nord, vue depuis le jardin · l\'ouest (le feu) est à droite</text>';
    const svg = $('#heights');
    svg.setAttribute('viewBox', '0 30 650 300');
    svg.innerHTML = o;
  }

  /* ---------- Démarrage ---------- */
  wireImages(document);
  Steps.render();
  showTab(location.hash.slice(1) || 'etapes');
})();
