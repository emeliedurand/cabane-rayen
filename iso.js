/* Moteur 3D isométrique minimal (SVG) + modèle de la cabane à partir des vraies cotes.
   Repère : x vers l'est (0 = coin ouest de la cabane), y vers le nord (0 = côté mur du jardin),
   z vers le haut (0 = niveau du jardin). Unités : mètres. */
window.ISO = (function () {
  'use strict';

  /* ---------- Matières ---------- */
  const MAT = {
    ground:   { c: '#e3d3b4' },
    earth:    { c: '#6f5843' },
    gravel:   { c: '#cbbfa9', joint: '#b3a690', jw: 0.6 },
    concrete: { c: '#b8b5ad' },
    slab:     { c: '#c9c5bb' },
    rebar:    { c: '#5b4f48' },
    brick:    { c: '#c4673d', joint: '#e6d2bb', jw: 0.9 },
    b8:       { c: '#cf7a4b', joint: '#ead7c1', jw: 0.8 },
    render:   { c: '#f1ebe1' },
    renderJ:  { c: '#efe8dd' },
    stone:    { c: '#a59889', joint: '#7d7165', jw: 1 },
    fireb:    { c: '#dcbf78', joint: '#b39a5c', jw: 0.6 },
    soot:     { c: '#3a302a' },
    inox:     { c: '#cfd6da' },
    steel:    { c: '#7f888e' },
    wood:     { c: '#9b6a3f' },
    woodD:    { c: '#6f4826' },
    osb:      { c: '#d6ab63', joint: '#b88b45', jw: 0.6 },
    membrane: { c: '#d5dade' },
    tole:     { c: '#aab3b9' },
    gwall:    { c: '#d8d0c2' },
    gwallTop: { c: '#c9bfae' },
    glass:    { c: '#9fc9dd' },
    fire:     { c: '#ff8b3d', emit: true },
    glow:     { c: '#ffd27a', emit: true },
    mattress: { c: '#efe6d3' },
    wool:     { c: '#a2402f' },
    tile:     { c: '#2f6e8c', joint: '#e9e1cf', jw: 0.8 },
    string:   { c: '#d23c2c' },
    insul:    { c: '#f2d87b' }
  };

  /* ---------- Géométrie : solides convexes ---------- */
  function hexa(v, mat, extra) {
    // v : 8 sommets, 0-3 en bas (x0y0, x1y0, x1y1, x0y1), 4-7 en haut
    return Object.assign({ v, f: [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]], mat }, extra || {});
  }
  function box(x0, y0, z0, x1, y1, z1, mat, extra) {
    return hexa([[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], mat, extra);
  }
  function splits(a, b, step, extra) {
    const pts = new Set([a, b]);
    const n = Math.max(1, Math.ceil((b - a) / step - 1e-6));
    for (let i = 1; i < n; i++) pts.add(+(a + (b - a) * i / n).toFixed(4));
    (extra || []).forEach(p => { if (p > a + 1e-4 && p < b - 1e-4) pts.add(+p.toFixed(4)); });
    return [...pts].sort((p, q) => p - q);
  }
  /* Découpe en petits blocs (tri par profondeur fiable) */
  function blocks(x0, y0, z0, x1, y1, z1, mat, step, extra) {
    const s = step || 0.5, out = [];
    const xs = splits(x0, x1, s), ys = splits(y0, y1, s), zs = splits(z0, z1, s);
    for (let i = 0; i < xs.length - 1; i++)
      for (let j = 0; j < ys.length - 1; j++)
        for (let k = 0; k < zs.length - 1; k++)
          out.push(box(xs[i], ys[j], zs[k], xs[i + 1], ys[j + 1], zs[k + 1], mat, extra));
    return out;
  }
  /* Mur maçonné : rangs de 16 cm, briques de 30 cm décalées, ouvertures découpées */
  function masonry(axis, a0, a1, t0, t1, z0, z1, holes, mat, opt) {
    const o = opt || {}, course = o.course || 0.16, len = o.len || 0.30, out = [];
    const rows = splits(z0, z1, course, (holes || []).flatMap(h => [h.z0, h.z1]));
    rows.slice(0, -1).forEach((za, r) => {
      const zb = rows[r + 1];
      const off = (r % 2) * len / 2;
      const cuts = [];
      for (let p = a0 + off; p < a1; p += len) cuts.push(p);
      (holes || []).forEach(h => cuts.push(h.a0, h.a1));
      const ps = splits(a0, a1, 10, cuts);
      for (let i = 0; i < ps.length - 1; i++) {
        const am = (ps[i] + ps[i + 1]) / 2, zm = (za + zb) / 2;
        if ((holes || []).some(h => am > h.a0 && am < h.a1 && zm > h.z0 && zm < h.z1)) continue;
        out.push(axis === 'x'
          ? box(ps[i], t0, za, ps[i + 1], t1, zb, mat)
          : box(t0, ps[i], za, t1, ps[i + 1], zb, mat));
      }
    });
    return out;
  }
  /* Pièce en pente le long de x (toit, chevrons), découpée en tranches */
  function slope(xa, xb, za, zb, y0, y1, t, mat, nx, ny) {
    const out = [], X = splits(Math.min(xa, xb), Math.max(xa, xb), nx || 0.45), Y = splits(y0, y1, ny || 0.5);
    const zAt = x => za + (zb - za) * (x - xa) / (xb - xa);
    for (let i = 0; i < X.length - 1; i++)
      for (let j = 0; j < Y.length - 1; j++) {
        const p = X[i], q = X[i + 1], r = Y[j], s = Y[j + 1], zp = zAt(p), zq = zAt(q);
        out.push(hexa([[p, r, zp], [q, r, zq], [q, s, zq], [p, s, zp], [p, r, zp + t], [q, r, zq + t], [q, s, zq + t], [p, s, zp + t]], mat));
      }
    return out;
  }
  /* Pignon : triangle en tranches verticales, extrudé en y */
  function gable(y0, y1, zBase, rise, mat) {
    const out = [], X = splits(0, 3, 0.3, [1.5]);
    const top = x => zBase + rise * (1 - Math.abs(x - 1.5) / 1.5);
    const rows = splits(zBase, zBase + rise, 0.16);
    for (let i = 0; i < X.length - 1; i++) {
      const a = X[i], b = X[i + 1];
      for (let r = 0; r < rows.length - 1; r++) {
        const z0 = rows[r]; let z1 = rows[r + 1];
        const ta = top(a), tb = top(b);
        if (z0 >= Math.max(ta, tb) - 1e-4) break;
        const ca = Math.min(z1, ta), cb = Math.min(z1, tb);
        out.push(hexa([[a, y0, z0], [b, y0, z0], [b, y1, z0], [a, y1, z0], [a, y0, ca], [b, y0, cb], [b, y1, cb], [a, y1, ca]], mat));
      }
    }
    return out;
  }

  /* ---------- Le modèle de la cabane ---------- */
  const T15 = Math.tan(15 * Math.PI / 180);
  const ROOF_TOP = 2.62;
  const roofZ = x => ROOF_TOP - Math.abs(x - 1.5) * T15;

  function model(st) {
    const step = st.step, fini = st.fini;
    const P = []; // {layer, stepIn, stepOut, solids}
    const add = (layer, s0, solids, s1) => P.push({ layer, s0, s1: s1 == null ? 99 : s1, solids: [].concat(solids) });
    const wallMat = fini ? 'render' : 'brick';
    const isRender = fini;

    // Implantation (étapes 1 et 2)
    const stakes = [];
    [[-0.9, -0.05], [3.9, -0.05], [-0.9, 2.9], [3.9, 2.9], [-0.9, 2.0], [3.9, 2.0], [0, 2.9], [3, 2.9]].forEach(([x, y]) => stakes.push(box(x - 0.03, y - 0.03, 0, x + 0.03, y + 0.03, 0.45, 'wood')));
    stakes.push(box(-0.9, 1.97, 0.38, 3.9, 2.03, 0.44, 'wood'), box(-0.03, 2.9, 0.38, 3.03, 2.96, 0.44, 'wood'));
    add('impl', 1, stakes, 2);

    // Tranchées (étape 2)
    add('fond', 2, [
      ...blocks(-0.1, 0.12, -0.4, 0.3, 2.1, 0, 'earth'),
      ...blocks(0.3, 1.7, -0.4, 2.7, 2.1, 0, 'earth'),
      ...blocks(2.7, 0.12, -0.4, 3.1, 2.1, 0, 'earth'),
      ...blocks(-0.9, 0.25, -0.4, -0.1, 1.45, 0, 'earth')
    ], 2);
    // Semelles (étape 3)
    add('fond', 3, [
      ...blocks(-0.1, 0.12, -0.4, 0.3, 2.1, -0.1, 'concrete'),
      ...blocks(0.3, 1.7, -0.4, 2.7, 2.1, -0.1, 'concrete'),
      ...blocks(2.7, 0.12, -0.4, 3.1, 2.1, -0.1, 'concrete'),
      ...blocks(-0.9, 0.25, -0.4, -0.1, 1.45, -0.1, 'concrete'),
      // bord de dalle épaissi côté mur du jardin
      ...blocks(0.3, 0.02, -0.2, 2.7, 0.22, -0.1, 'concrete')
    ]);
    // Attentes des poteaux (étapes 3-4)
    const bars = [];
    [[0, 0], [2.8, 0], [0, 1.8], [2.8, 1.8]].forEach(([x, y]) => {
      [[0.05, 0.05], [0.15, 0.05], [0.05, 0.15], [0.15, 0.15]].forEach(([a, b]) =>
        bars.push(...blocks(x + a - 0.012, y + b - 0.012, -0.1, x + a + 0.012, y + b + 0.012, 0.7, 'rebar', 0.4)));
    });
    add('fond', 3, bars, 4);

    // Dalle (étape 4)
    add('dalle', 4, [
      ...blocks(0.2, 0.02, -0.12, 2.8, 1.8, -0.02, 'gravel', 0.45),
      ...blocks(0, 0.02, -0.02, 3, 2, 0.1, 'slab', 0.5),
      ...blocks(-0.6, 0.35, -0.1, 0, 1.35, 0.1, 'b8', 0.5)
    ]);

    // Murs et poteaux (étape 5)
    const H0 = 0.1, H1 = 1.86;
    const posts = [];
    [[0, 0], [2.8, 0], [0, 1.8], [2.8, 1.8]].forEach(([x, y]) => posts.push(...blocks(x, y, H0, x + 0.2, y + 0.2, H1, isRender ? 'render' : 'concrete', 0.4)));
    const lintelMat = isRender ? 'render' : 'concrete';
    const lintels = [
      ...blocks(0, 0.25, 0.9, 0.2, 1.45, 1.1, lintelMat, 0.4),      // linteau BA de la baie de la cheminée
      ...blocks(2.8, 0.57, 1.38, 3.0, 1.43, 1.5, lintelMat, 0.45)    // linteau de la fenêtre
    ];
    const walls = [
      // mur ouest (baie de la cheminée y 0,45-1,25 / z 0,1-0,9, grille basse y 1,5-1,7)
      ...masonry('y', 0.2, 1.8, 0, 0.2, H0, H1, [{ a0: 0.45, a1: 1.25, z0: H0, z1: 1.1 }, { a0: 1.5, a1: 1.7, z0: H0, z1: 0.2 }], wallMat),
      // mur nord (porte x 1,1-1,9 jusqu'au chaînage)
      ...masonry('x', 0.2, 2.8, 1.8, 2.0, H0, H1, [{ a0: 1.1, a1: 1.9, z0: H0, z1: H1 }], wallMat),
      // mur est (fenêtre y 0,77-1,23 / z 1,06-1,38)
      ...masonry('y', 0.2, 1.8, 2.8, 3.0, H0, H1, [{ a0: 0.77, a1: 1.23, z0: 1.06, z1: 1.38 }], wallMat)
    ].filter(b => !overlaps(b, 0, 0.25, 0.9, 0.2, 1.45, 1.1) && !overlaps(b, 2.8, 0.57, 1.38, 3.0, 1.43, 1.5));
    add('murs', 5, posts);
    add('murs', 5, walls.concat(lintels));

    // Chaînage (étape 6)
    const cm = isRender ? 'render' : 'concrete';
    add('chain', 6, [
      ...blocks(0, 0, 1.86, 0.2, 2, 2.06, cm, 0.5),
      ...blocks(2.8, 0, 1.86, 3, 2, 2.06, cm, 0.5),
      ...blocks(0.2, 1.8, 1.86, 2.8, 2, 2.06, cm, 0.5),
      ...blocks(0.2, 0, 1.86, 2.8, 0.2, 2.06, cm, 0.5)
    ]);
    // Pignons (étape 7)
    add('pign', 7, [...gable(1.8, 2.0, 2.06, 0.38, wallMat), ...gable(0, 0.2, 2.06, 0.38, wallMat)]);

    // Cheminée en applique (étape 8 ; habillage pierre à l'étape 10)
    const caissonMat = step >= 10 || fini ? 'stone' : 'b8';
    const soucheMat = fini || step >= 12 ? 'render' : 'b8';
    const chem = [
      // remplissage de la baie autour de l'ouverture du feu (sole, côtés, dessus)
      ...blocks(-0.4, 0.45, 0.1, 0.2, 1.25, 0.4, 'fireb', 0.3),
      ...blocks(-0.32, 0.45, 0.4, 0.2, 0.6, 0.8, 'fireb', 0.3),
      ...blocks(-0.32, 1.1, 0.4, 0.2, 1.25, 0.8, 'fireb', 0.3),
      ...blocks(-0.32, 0.6, 0.4, -0.22, 1.1, 0.8, 'fireb', 0.3),
      ...blocks(-0.32, 0.45, 0.8, 0.2, 1.25, 0.9, 'fireb', 0.3),
      // caisson : 3 parois de 20 cm + dessus
      ...masonry('y', 0.35, 1.35, -0.6, -0.4, 0.1, 1.25, [{ a0: 0.7, a1: 1.0, z0: 0.1, z1: 0.26 }], caissonMat, { course: 0.11 }),
      box(-0.61, 0.7, 0.12, -0.6, 1.0, 0.24, 'steel'),
      ...masonry('x', -0.4, 0, 0.35, 0.55, 0.1, 1.25, [], caissonMat, { course: 0.11 }),
      ...masonry('x', -0.4, 0, 1.15, 1.35, 0.1, 1.25, [], caissonMat, { course: 0.11 }),
      ...blocks(-0.4, 0.55, 0.9, 0, 1.15, 1.25, caissonMat === 'stone' ? 'stone' : 'b8', 0.3),
      // pyramide (avaloir) puis souche courte
      hexa([[-0.6, 0.35, 1.25], [0, 0.35, 1.25], [0, 1.35, 1.25], [-0.6, 1.35, 1.25],
            [-0.575, 0.575, 1.45], [-0.025, 0.575, 1.45], [-0.025, 1.125, 1.45], [-0.575, 1.125, 1.45]], soucheMat === 'render' ? 'render' : 'b8'),
      ...masonry('y', 0.575, 1.125, -0.575, -0.025, 1.45, 2.45, [], soucheMat, { course: 0.2 }),
      // chapeau aspirateur inox (sommet 2,68 ≤ 2,70)
      box(-0.5, 0.65, 2.45, -0.1, 1.05, 2.49, 'inox'),
      box(-0.42, 0.73, 2.49, -0.18, 0.97, 2.62, 'steel'),
      box(-0.52, 0.63, 2.62, -0.08, 1.07, 2.68, 'inox')
    ];
    add('chem', 8, chem);

    // Toit (étape 9) : sablières, faîtière, chevrons
    const charp = [
      ...blocks(0.04, 0, 2.06, 0.16, 2.0, 2.14, 'wood', 0.5),
      ...blocks(2.84, 0, 2.06, 2.96, 2.0, 2.14, 'wood', 0.5),
      ...blocks(1.45, -0.0, 2.4, 1.55, 2.4, 2.56, 'woodD', 0.4)
    ];
    [0.05, 0.55, 1.05, 1.55, 2.05, 2.34].forEach(y => {
      const west = (y + 0.06 > 0.475 && y < 1.225) ? 0.0 : -0.3; // chevrons arrêtés à 10 cm de la souche
      charp.push(...slope(1.45, west, roofZ(1.45) - 0.12, roofZ(west) - 0.12, y, y + 0.06, 0.08, 'wood', 0.35, 1));
      charp.push(...slope(1.55, 3.3, roofZ(1.55) - 0.12, roofZ(3.3) - 0.12, y, y + 0.06, 0.08, 'wood', 0.35, 1));
    });
    add('charp', 9, charp);
    // OSB, avec l'encoche du débord ouest autour de la souche (y 0,475 à 1,225)
    const osbT = 0.03, osbOff = 0.045;
    const osb = [
      ...slope(1.5, 0, roofZ(1.5) - osbOff, roofZ(0) - osbOff, 0, 2.4, osbT, 'osb'),
      ...slope(0, -0.3, roofZ(0) - osbOff, roofZ(-0.3) - osbOff, 0, 0.475, osbT, 'osb', 0.3),
      ...slope(0, -0.3, roofZ(0) - osbOff, roofZ(-0.3) - osbOff, 1.225, 2.4, osbT, 'osb', 0.3),
      ...slope(1.5, 3.3, roofZ(1.5) - osbOff, roofZ(3.3) - osbOff, 0, 2.4, osbT, 'osb')
    ];
    add('osb', 9, osb);
    const mT = 0.015;
    const memb = [
      ...slope(1.5, 0, roofZ(1.5) - mT, roofZ(0) - mT, 0, 2.4, mT, 'membrane'),
      ...slope(0, -0.3, roofZ(0) - mT, roofZ(-0.3) - mT, 0, 0.475, mT, 'membrane', 0.3),
      ...slope(0, -0.3, roofZ(0) - mT, roofZ(-0.3) - mT, 1.225, 2.4, mT, 'membrane', 0.3),
      ...slope(1.5, 3.3, roofZ(1.5) - mT, roofZ(3.3) - mT, 0, 2.4, mT, 'membrane')
    ];
    // tôle galvanisée sur ~1 m autour de la souche : on la peint directement sur les dalles de membrane concernées
    memb.forEach(b => {
      const cx = b.v.reduce((a, q) => a + q[0], 0) / 8, cy = b.v.reduce((a, q) => a + q[1], 0) / 8;
      if (cx < 0.75 && cy > 0.45 && cy < 1.45) b.mat = 'tole';
    });
    add('memb', 9, memb);

    // Menuiseries (étape 11)
    add('menu', 11, [
      box(1.1, 1.93, 0.1, 1.9, 1.97, 1.86, 'woodD'),
      ...blocks(1.14, 1.97, 0.1, 1.86, 2.0, 1.82, 'wood', 0.36),
      box(1.16, 2.0, 0.42, 1.62, 2.012, 0.47, 'steel'), box(1.16, 2.0, 1.45, 1.62, 2.012, 1.5, 'steel'),
      box(2.8, 0.77, 1.06, 2.86, 1.23, 1.38, 'woodD'),
      box(2.86, 0.79, 1.08, 2.9, 1.21, 1.36, 'glass'),
      box(3.0, 1.23, 1.06, 3.03, 1.69, 1.38, 'wood')
    ]);

    // Habillage intérieur du feu (étape 10)
    add('amen', 10, [
      ...blocks(0.2, 0.35, 0.1, 0.7, 1.35, 0.13, 'stone', 0.25),
      box(0.2, 0.3, 1.02, 0.32, 1.4, 1.14, 'woodD')
    ]);
    // Aménagement (étape 14)
    add('amen', 14, [
      ...masonry('y', 0.02, 1.8, 2.1, 2.8, 0.1, 0.45, [], fini ? 'render' : 'brick', { course: 0.17, len: 0.6 }),
      ...blocks(2.1, 0.02, 0.45, 2.8, 1.8, 0.48, 'wood', 0.6),
      ...blocks(2.14, 0.05, 0.48, 2.78, 1.77, 0.6, 'mattress', 0.6),
      ...blocks(2.14, 0.6, 0.6, 2.78, 1.6, 0.63, 'wool', 0.5),
      box(2.25, 1.6, 0.6, 2.7, 1.74, 0.68, 'mattress'),
      // table basse
      ...blocks(1.1, 0.7, 0.42, 1.9, 1.2, 0.46, 'wood', 0.4),
      ...blocks(1.38, 0.8, 0.46, 1.62, 1.1, 0.465, 'tile', 0.08),
      ...[[1.12, 0.72], [1.84, 0.72], [1.12, 1.14], [1.84, 1.14]].map(([x, y]) => box(x, y, 0.1, x + 0.04, y + 0.04, 0.42, 'woodD')),
      // étagère sur le mur nord
      box(0.3, 1.6, 1.2, 1.0, 1.8, 1.23, 'wood'),
      // lanterne sous le débord
      box(2.15, 2.02, 1.62, 2.27, 2.12, 1.8, 'glow')
    ]);
    // LED le long de la faîtière (étape 13)
    add('amen', 13, blocks(1.47, 0.05, 2.37, 1.53, 1.95, 2.4, 'glow', 0.3));
    // Feu (étapes 15+)
    add('amen', 15, [box(-0.2, 0.7, 0.4, 0.05, 1.0, 0.55, 'fire')]);

    return P.filter(p => step >= p.s0 && step <= p.s1);
  }
  function overlaps(b, x0, y0, z0, x1, y1, z1) {
    const xs = b.v.map(p => p[0]), ys = b.v.map(p => p[1]), zs = b.v.map(p => p[2]);
    return Math.min(...xs) < x1 - 1e-4 && Math.max(...xs) > x0 + 1e-4 && Math.min(...ys) < y1 - 1e-4 && Math.max(...ys) > y0 + 1e-4 && Math.min(...zs) < z1 - 1e-4 && Math.max(...zs) > z0 + 1e-4;
  }

  /* Décor fixe : sol et mur du jardin (on ne le touche pas) */
  function decor(showWall) {
    const d = [];
    if (showWall) {
      d.push(...blocks(-1.9, -0.34, 0, 4.9, -0.02, 2.8, 'gwall', 0.6));
      d.push(...blocks(-1.9, -0.36, 2.8, 4.9, 0, 2.84, 'gwallTop', 0.6));
    }
    return d;
  }

  /* Décalages de la vue éclatée (en mètres pour un écartement de 100 %) */
  const EXPLODE = {
    impl: [0, 0, 0], fond: [0, 0, -0.7], dalle: [0, 0, 0], amen: [0, 0, 0],
    murs: [0, 0, 0.75], menu: [0, 0.9, 0.75], chem: [-1.25, 0, 0.75],
    chain: [0, 0, 1.45], pign: [0, 0, 1.95], charp: [0, 0, 2.6], osb: [0, 0, 3.15], memb: [0, 0, 3.6]
  };

  /* Vue en coupe : on retire la façade et le toit pour voir dedans */
  const CUT_HIDE = { murs: 'front', chain: 'front', pign: 'front', menu: 'front', amen: 'front', charp: 'all', osb: 'all', memb: 'all' };

  /* ---------- Projection et rendu ---------- */
  function camera(view) {
    const sx = view === 'ne' ? 1 : -1;
    const d = norm([sx, 1, 0.82]);
    const f = [-d[0], -d[1], -d[2]];
    const r = norm(cross(f, [0, 0, 1]));
    const u = norm(cross(r, f));
    const L = norm([sx * 0.35, 0.55, 0.85]);
    return { d, r, u, L };
  }
  function norm(a) { const l = Math.hypot(a[0], a[1], a[2]); return [a[0] / l, a[1] / l, a[2] / l]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function shade(hex, k) {
    const n = parseInt(hex.slice(1), 16);
    const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(c => Math.max(0, Math.min(255, Math.round(c * k))));
    return '#' + ch.map(c => c.toString(16).padStart(2, '0')).join('');
  }

  const S = 100; // pixels par mètre
  function project(cam, p) { return [dot(p, cam.r) * S, -dot(p, cam.u) * S]; }

  /* Rendu : renvoie le contenu SVG (polygones triés) et les ancres des couches */
  function render(opts) {
    const cam = camera(opts.view);
    const e = opts.explode || 0;
    const parts = model({ step: opts.step, fini: opts.fini });
    const items = [];
    const anchors = {};
    parts.forEach(p => {
      if (opts.cut && CUT_HIDE[p.layer] === 'all') return;
      // toit fermé : charpente et OSB sont entièrement sous la membrane, on ne les dessine pas
      if (e < 0.15 && (p.layer === 'osb' || p.layer === 'charp') && parts.some(q => q.layer === 'memb')) return;
      const off = (EXPLODE[p.layer] || [0, 0, 0]).map(v => v * e);
      const isNew = opts.hl ? opts.hl.indexOf(p.layer) >= 0 : (opts.highlightStep != null && p.s0 === opts.highlightStep);
      p.solids.forEach(s => {
        if (opts.cut && CUT_HIDE[p.layer] === 'front' && Math.min.apply(null, s.v.map(q => q[1])) >= 1.79) return;
        items.push({ s, off, layer: p.layer, isNew });
      });
    });
    if (opts.wall !== false) decor(true).forEach(s => items.push({ s, off: [0, 0, 0], layer: 'decor', ghost: e > 0.05 }));

    let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
    const polys = [];
    items.forEach(it => {
      const V = it.s.v.map(p => [p[0] + it.off[0], p[1] + it.off[1], p[2] + it.off[2]]);
      const c = V.reduce((a, p) => [a[0] + p[0] / 8, a[1] + p[1] / 8, a[2] + p[2] / 8], [0, 0, 0]);
      const depth = dot(c, cam.d);
      const m = MAT[it.s.mat] || MAT.concrete;
      const faces = [];
      it.s.f.forEach(fi => {
        const pts = fi.map(i => V[i]);
        // normale de Newell : robuste même si deux sommets se confondent (pointe des pignons)
        let nx = 0, ny = 0, nz = 0;
        for (let a = 0; a < pts.length; a++) {
          const P = pts[a], Q = pts[(a + 1) % pts.length];
          nx += (P[1] - Q[1]) * (P[2] + Q[2]); ny += (P[2] - Q[2]) * (P[0] + Q[0]); nz += (P[0] - Q[0]) * (P[1] + Q[1]);
        }
        if (Math.hypot(nx, ny, nz) < 1e-9) return;
        let n = norm([nx, ny, nz]);
        const fc = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length, a[2] + p[2] / pts.length], [0, 0, 0]);
        if (dot(n, sub(fc, c)) < 0) n = [-n[0], -n[1], -n[2]];
        if (dot(n, cam.d) <= 1e-6) return;
        const lum = m.emit ? 1 : 0.6 + 0.42 * Math.max(0, dot(n, cam.L));
        const pr = pts.map(p => project(cam, p));
        pr.forEach(([x, y]) => { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; });
        faces.push({ pr, fill: shade(m.c, lum), stroke: m.joint ? m.joint : shade(m.c, lum), sw: m.joint ? m.jw : 0.7 });
      });
      if (!faces.length) return;
      const bb = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9];
      V.forEach(q => { for (let k = 0; k < 3; k++) { if (q[k] < bb[k]) bb[k] = q[k]; if (q[k] > bb[k + 3]) bb[k + 3] = q[k]; } });
      const sb = [1e9, 1e9, -1e9, -1e9];
      faces.forEach(f => f.pr.forEach(([x, y]) => { if (x < sb[0]) sb[0] = x; if (y < sb[1]) sb[1] = y; if (x > sb[2]) sb[2] = x; if (y > sb[3]) sb[3] = y; }));
      polys.push({ depth, faces, bb, sb, layer: it.layer, ghost: it.ghost, isNew: it.isNew });
      if (it.layer !== 'decor') {
        const a = anchors[it.layer] || (anchors[it.layer] = { sx: 0, sy: 0, n: 0, top: 1e9, pts: [] });
        const pc = project(cam, c); a.sx += pc[0]; a.sy += pc[1]; a.n++;
      }
    });
    const ordered = occlusionSort(polys, cam.d);

    let out = '';
    ordered.forEach(p => {
      const cls = 'pz l-' + p.layer + (p.ghost ? ' ghost' : '') + (p.isNew ? ' new' : '');
      out += '<g class="' + cls + '" data-l="' + p.layer + '">';
      p.faces.forEach(f => {
        out += '<polygon points="' + f.pr.map(q => q[0].toFixed(1) + ',' + q[1].toFixed(1)).join(' ') + '" fill="' + f.fill + '" stroke="' + f.stroke + '" stroke-width="' + f.sw + '" stroke-linejoin="round"/>';
      });
      out += '</g>';
    });
    Object.keys(anchors).forEach(k => { const a = anchors[k]; a.x = a.sx / a.n; a.y = a.sy / a.n; });
    return { svg: out, bounds: [minX, minY, maxX, maxY], anchors, cam };
  }
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }

  /* Tri d'occlusion : A passe avant B si un axe les sépare et que A est du côté opposé au regard.
     Sinon on garde l'ordre de profondeur. Tri topologique avec tas par profondeur. */
  function occlusionSort(polys, d) {
    const n = polys.length, EPS = 1e-4, CELL = 50;
    const behind = (A, B) =>
      (d[0] < 0 ? A[0] >= B[3] - EPS : A[3] <= B[0] + EPS) ||
      (d[1] > 0 ? A[4] <= B[1] + EPS : A[1] >= B[4] - EPS) ||
      (A[5] <= B[2] + EPS);
    const buckets = new Map();
    polys.forEach((p, i) => {
      const gx0 = Math.floor(p.sb[0] / CELL), gx1 = Math.floor(p.sb[2] / CELL), gy0 = Math.floor(p.sb[1] / CELL), gy1 = Math.floor(p.sb[3] / CELL);
      for (let gx = gx0; gx <= gx1; gx++) for (let gy = gy0; gy <= gy1; gy++) {
        const k = gx * 4096 + gy; let b = buckets.get(k); if (!b) buckets.set(k, b = []); b.push(i);
      }
    });
    const out = Array.from({ length: n }, () => []);
    const indeg = new Int32Array(n);
    const seen = new Set();
    buckets.forEach(b => {
      for (let a = 0; a < b.length; a++) for (let c = a + 1; c < b.length; c++) {
        const i = b[a], j = b[c], key = i < j ? i * n + j : j * n + i;
        if (seen.has(key)) continue; seen.add(key);
        const P = polys[i], Q = polys[j];
        if (P.sb[0] >= Q.sb[2] - 0.5 || Q.sb[0] >= P.sb[2] - 0.5 || P.sb[1] >= Q.sb[3] - 0.5 || Q.sb[1] >= P.sb[3] - 0.5) continue;
        const pq = behind(P.bb, Q.bb), qp = behind(Q.bb, P.bb);
        if (pq && !qp) { out[i].push(j); indeg[j]++; }
        else if (qp && !pq) { out[j].push(i); indeg[i]++; }
      }
    });
    // tas binaire sur la profondeur
    const heap = [];
    const push = i => { heap.push(i); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (polys[heap[p]].depth <= polys[i].depth) break; heap[k] = heap[p]; k = p; } heap[k] = i; };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { let k = 0; for (;;) { let l = 2 * k + 1, r = l + 1, m = k; const dl = l < heap.length ? polys[heap[l]].depth : Infinity, dr = r < heap.length ? polys[heap[r]].depth : Infinity; let dm = polys[last].depth; if (dl < dm) { m = l; dm = dl; } if (dr < dm) { m = r; } if (m === k) break; heap[k] = heap[m]; k = m; } heap[k] = last; } return top; };
    for (let i = 0; i < n; i++) if (!indeg[i]) push(i);
    const res = [], done = new Uint8Array(n);
    while (res.length < n) {
      if (!heap.length) { // cycle : on prend le plus lointain restant
        let best = -1; for (let i = 0; i < n; i++) if (!done[i] && (best < 0 || polys[i].depth < polys[best].depth)) best = i;
        indeg[best] = 0; push(best);
      }
      const i = pop(); if (done[i]) continue;
      done[i] = 1; res.push(polys[i]);
      out[i].forEach(j => { if (!done[j] && --indeg[j] === 0) push(j); });
    }
    return res;
  }

  /* Sol : losange sous la scène */
  function groundPoly(cam, x0, y0, x1, y1) {
    return [[x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0]].map(p => project(cam, p).map(v => v.toFixed(1)).join(',')).join(' ');
  }
  /* Cordeaux d'implantation (étape 1) */
  function strings(cam) {
    const pts = [[0, 0, 0.42], [3, 0, 0.42], [3, 2, 0.42], [0, 2, 0.42], [0, 0, 0.42]].map(p => project(cam, p));
    const ext = [
      [[-0.9, 2, 0.42], [3.9, 2, 0.42]], [[0, 2.9, 0.42], [0, -0.05, 0.42]], [[3, 2.9, 0.42], [3, -0.05, 0.42]],
      [[0, 0, 0.42], [3, 2, 0.42]], [[3, 0, 0.42], [0, 2, 0.42]]
    ];
    let s = '<polyline class="cordeau" points="' + pts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' ') + '"/>';
    ext.forEach(([a, b], i) => { const A = project(cam, a), B = project(cam, b); s += '<line class="cordeau' + (i > 2 ? ' diag' : '') + '" x1="' + A[0].toFixed(1) + '" y1="' + A[1].toFixed(1) + '" x2="' + B[0].toFixed(1) + '" y2="' + B[1].toFixed(1) + '"/>'; });
    return s;
  }

  return { render, groundPoly, strings, project, camera, ROOF_TOP };
})();
