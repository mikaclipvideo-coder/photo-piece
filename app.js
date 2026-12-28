import { devine, propre } from './references.js';
const $ = id => document.getElementById(id);
const LIB = 'https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.7.0/+esm';
const FONDS = {
  graphite: {a:'#3b424a', b:'#15181c', nom:'rgba(255,255,255,.15)', bande:'#d93c18', txt:'#fff'},
  blanc:    {a:'#ffffff', b:'#d5dade', nom:'rgba(25,35,45,.13)',    bande:'#1b2026', txt:'#fff'},
  bleu:     {a:'#2468b4', b:'#0b2547', nom:'rgba(255,255,255,.17)', bande:'#f4f6f8', txt:'#0b2547'},
  rouge:    {a:'#c92f20', b:'#58100b', nom:'rgba(255,255,255,.18)', bande:'#15181c', txt:'#fff'},
  jaune:    {a:'#ffd22e', b:'#e9a400', nom:'rgba(40,28,0,.16)',     bande:'#15181c', txt:'#ffd22e'}
};
const NOMS = {graphite:'Gris foncé', blanc:'Blanc', bleu:'Bleu', rouge:'Rouge', jaune:'Jaune'};
const FORMATS = {carre:[1600,1600], portrait:[1440,1800], paysage:[1800,1350]};
const COULEURS = {'#ffffff':'Blanc', '#15181c':'Noir', '#e23a17':'Rouge', '#ffd22e':'Jaune'};
const CLE = 'aurmikauto-photo', NB = 4;

// ---------- Réglages ----------
const lire = (cle, defaut) => { try { return JSON.parse(localStorage.getItem(cle)) ?? defaut; } catch { return defaut; } };
const ecrire = (cle, v) => { try { localStorage.setItem(cle, JSON.stringify(v)); } catch {} };
// Ligne à placer : x et y (part de l'image), s (taille), r (angle), c (couleur).
const ligneNeuve = (t = '', n = 0) => ({t, x:.58, y:.12 + .13 * (n % 7), s:.09, r:0, c:'#ffffff'});
function reprendre(r, libres = []) { // versions d'avant : 1re ligne de la bande = voiture, 2e = pièce
  if ('voiture' in r) return structuredClone(r);
  const l = r.lignes || [r.texte, r.texte2].map(t => ({t:t || '', libre:false})).concat(libres.map(x => ({...x, libre:true})));
  const b = l.filter(x => !x.libre && x.t?.trim()), {texte, texte2, ...v} = r;
  v.voiture = b[0]?.t || ''; v.piece = b[1]?.t || '';
  v.lignes = [...b.slice(2).map((x, i) => ligneNeuve(x.t, i)), ...l.filter(x => x.libre && x.t?.trim()).map(({libre, ...x}) => x)];
  return v;
}
const R = {voiture:'', piece:'', ref:'', lignes:[ligneNeuve()], ia:false, parRef:false, multi:false,
  place:'gauche', fond:'graphite', format:'carre', detourer:true, marque:'AURMIKAUTO'};
{ const a = lire(CLE, null); if (a) Object.assign(R, reprendre(a)); }
const garder = () => ecrire(CLE, R);

// ---------- Les photos en cours ----------
// orig : photo entière, coupe : photo détourée, pos : place dans l'image finale,
// echec : détourage raté (photo gardée entière), bougee : placée à la main, passe : retouches à annuler
const vueNeuve = orig => ({orig, coupe:null, echec:false, pos:{x:0, y:0, s:1, r:0}, bougee:false, passe:[]});
let vues = [], active = 0;
let courant = null;                  // photo de « Mes photos » en cours de modification
let choisi = -1;                     // ligne choisie
let retouche = false, gomme = true, occupe = false;
const V = () => vues[active];
const visibles = () => R.multi ? vues : vues.slice(active, active + 1);
const decoupe = v => R.detourer && !v.echec;
const image = v => v && (decoupe(v) ? v.coupe : v.orig);

const toile = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const police = (px, gras = true) => gras ? `italic 800 ${px}px "Barlow Condensed",sans-serif` : `600 ${px}px "Barlow Condensed",sans-serif`;
const marque = () => (R.marque.trim() || 'AURMIKAUTO').toLocaleUpperCase('fr');

// ---------- Dessin ----------
function fond(x, W, H, f) {
  const g = x.createRadialGradient(W / 2, H * .45, 0, W / 2, H * .45, Math.hypot(W, H) * .6);
  g.addColorStop(0, f.a); g.addColorStop(1, f.b);
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  x.save(); x.translate(W / 2, H / 2); x.rotate(-Math.PI / 9);
  const taille = Math.min(W, H) * .062;
  x.font = police(taille); x.fillStyle = f.nom; x.textAlign = 'left'; x.textBaseline = 'middle';
  const m = marque(), l = x.measureText(m).width + taille * .7, d = Math.hypot(W, H) / 2 + l;
  let n = 0;
  for (let y = -d; y < d; y += taille * 1.45, n++)
    for (let i = -d - (n % 2) * l / 2; i < d; i += l) x.fillText(m, i, y);
  x.restore();
}
const dansBande = () => [R.voiture, R.piece].map(t => t.trim()).filter(Boolean);
function zone(W, H) {                // partie libre à côté de la bande
  const n = dansBande().length, b = n ? Math.min(W, H) * (n === 1 ? .15 : .2) : 0, z = {x:0, y:0, w:W, h:H, b};
  if (R.place === 'gauche') { z.x = b; z.w -= b; }
  if (R.place === 'droite') z.w -= b;
  if (R.place === 'haut') { z.y = b; z.h -= b; }
  if (R.place === 'bas') z.h -= b;
  return z;
}
function cases(W, H) {               // la place de chaque photo
  const z = zone(W, H), n = visibles().length, m = n > 1 ? Math.min(W, H) * .012 : 0;
  const c = (x, y, w, h) => ({x:z.x + z.w * x + m, y:z.y + z.h * y + m, w:z.w * w - 2 * m, h:z.h * h - 2 * m});
  if (n < 2) return [c(0, 0, 1, 1)];
  if (n === 2) return z.w > z.h * 1.05 ? [c(0, 0, .5, 1), c(.5, 0, .5, 1)] : [c(0, 0, 1, .5), c(0, .5, 1, .5)];
  if (n === 3) return [c(0, 0, .5, .5), c(.5, 0, .5, .5), c(0, .5, 1, .5)];
  return [c(0, 0, .5, .5), c(.5, 0, .5, .5), c(0, .5, .5, .5), c(.5, .5, .5, .5)];
}
function bande(x, W, H, f, b) {
  if (!b) return;
  const cote = R.place === 'gauche' || R.place === 'droite', L = cote ? H : W, u = Math.min(W, H);
  x.save();
  if (R.place === 'gauche') { x.translate(b / 2, H / 2); x.rotate(-Math.PI / 2); }
  if (R.place === 'droite') { x.translate(W - b / 2, H / 2); x.rotate(Math.PI / 2); }
  if (R.place === 'haut') x.translate(W / 2, b / 2);
  if (R.place === 'bas') x.translate(W / 2, H - b / 2);
  x.fillStyle = f.bande; x.fillRect(-L / 2, -b / 2, L, b);
  x.fillStyle = f.txt; x.textAlign = 'center'; x.textBaseline = 'middle';
  const ecrit = (t, y, px, gras) => {
    x.font = police(px, gras); const w = x.measureText(t).width;
    if (w > L * .92) x.font = police(px * L * .92 / w, gras);
    x.fillText(t, 0, y);
  };
  const [t1, t2] = dansBande();
  if (t2) { ecrit(t1, -b * .17, u * .1, true); ecrit(t2, b * .27, u * .066, false); } else ecrit(t1, b * .03, u * .115, true);
  x.restore();
}
function mesure(x, l, W, H) {        // taille réelle d'une ligne, limitée à la largeur de l'image
  let px = l.s * Math.min(W, H); x.font = police(px);
  let w = x.measureText(l.t).width; const max = W * .95;
  if (w > max) { px *= max / w; w = max; }
  return {px, w};
}
function dessinerLignes(x, W, H, final) {
  R.lignes.forEach((l, i) => {
    if (!l.t.trim()) return;
    const {px, w} = mesure(x, l, W, H);
    x.save(); x.translate(l.x * W, l.y * H); x.rotate(l.r);
    x.font = police(px); x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round';
    x.lineWidth = px * .14; x.strokeStyle = l.c === '#15181c' || l.c === '#e23a17' ? '#fff' : '#15181c';
    x.strokeText(l.t, 0, 0); x.fillStyle = l.c; x.fillText(l.t, 0, 0);
    if (i === choisi && !final) { x.setLineDash([14, 10]); x.lineWidth = 4; x.strokeStyle = '#6db8ff'; x.strokeRect(-w / 2 - 18, -px * .6, w + 36, px * 1.2); }
    x.restore();
  });
}
function touche(p) {                 // quelle ligne est sous le doigt ? (-1 : aucune)
  const [W, H] = FORMATS[R.format], x = $('c').getContext('2d'); let t = -1;
  x.save();
  R.lignes.forEach((l, i) => {
    if (!l.t.trim()) return;
    const {px, w} = mesure(x, l, W, H), a = p.x - l.x * W, b = p.y - l.y * H, c = Math.cos(-l.r), s = Math.sin(-l.r);
    if (Math.abs(a * c - b * s) < w / 2 + 40 && Math.abs(a * s + b * c) < Math.max(px * .6, 70)) t = i;
  });
  x.restore(); return t;
}
function dessiner(cv, larg, final) {
  const [W, H] = FORMATS[R.format], k = larg / W, f = FONDS[R.fond] || FONDS.graphite;
  cv.width = Math.round(W * k); cv.height = Math.round(H * k);
  const x = cv.getContext('2d'); x.scale(k, k);
  fond(x, W, H, f);
  const z = zone(W, H), cs = cases(W, H), vs = visibles();
  vs.forEach((v, i) => {
    const im = image(v), c = decoupe(v) ? z : cs[i]; if (!im) return;
    x.save(); x.beginPath(); x.rect(c.x, c.y, c.w, c.h); x.clip();
    x.translate(v.pos.x, v.pos.y); x.rotate(v.pos.r); x.scale(v.pos.s, v.pos.s);
    if (retouche && v === V() && !final) { x.globalAlpha = .3; x.drawImage(v.orig, -v.orig.width / 2, -v.orig.height / 2); x.globalAlpha = 1; }
    x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 40 * k; x.shadowOffsetY = 18 * k;
    x.drawImage(im, -im.width / 2, -im.height / 2);
    x.restore();
    if (!final && vs.length > 1 && v === V()) { const q = cs[i]; x.save(); x.setLineDash([18, 14]); x.lineWidth = 4; x.strokeStyle = '#6db8ff'; x.strokeRect(q.x, q.y, q.w, q.h); x.restore(); }
  });
  bande(x, W, H, f, z.b);
  dessinerLignes(x, W, H, final);
  if (!vs.length && !final) {
    x.fillStyle = R.fond === 'blanc' || R.fond === 'jaune' ? '#15181c' : '#fff';
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = police(H * .055, false);
    x.fillText('Ta pièce sera ici', z.x + z.w / 2, z.y + z.h / 2);
  }
}
let prevu = false;
function maj() {
  if (prevu) return; prevu = true;
  requestAnimationFrame(() => { prevu = false; dessiner($('c'), 900); });
}

// ---------- Place des pièces ----------
function cadre(im) {                 // rectangle réellement occupé par la pièce
  const n = 200, k = n / Math.max(im.width, im.height), c = toile(Math.max(1, im.width * k | 0), Math.max(1, im.height * k | 0));
  const x = c.getContext('2d', {willReadFrequently:true}); x.drawImage(im, 0, 0, c.width, c.height);
  const d = x.getImageData(0, 0, c.width, c.height).data;
  let a = c.width, b = c.height, e = -1, g = -1;
  for (let j = 0; j < c.height; j++) for (let i = 0; i < c.width; i++)
    if (d[(j * c.width + i) * 4 + 3] > 60) { a = Math.min(a, i); e = Math.max(e, i); b = Math.min(b, j); g = Math.max(g, j); }
  if (e < 0) return null;
  const q = im.width / c.width;
  return {x:a * q, y:b * q, w:(e - a + 1) * q, h:(g - b + 1) * q};
}
function placer(v) {
  const im = image(v), i = visibles().indexOf(v); if (!im || i < 0) return;
  const c = cases(...FORMATS[R.format])[i], r = (decoupe(v) && cadre(im)) || {x:0, y:0, w:im.width, h:im.height};
  const s = Math.min(c.w / r.w, c.h / r.h) * (visibles().length > 1 ? .94 : .88);
  v.pos = {s, r:0, x:c.x + c.w / 2 - (r.x + r.w / 2 - im.width / 2) * s, y:c.y + c.h / 2 - (r.y + r.h / 2 - im.height / 2) * s};
  v.bougee = false;
}
function ranger(tout = true) {       // tout : même celles placées à la main
  visibles().forEach(v => { if (tout || !v.bougee) placer(v); }); maj();
}
function degager() {                 // aucune ligne ne reste cachée sur la bande
  const [W, H] = FORMATS[R.format], z = zone(W, H), x = $('c').getContext('2d'); if (!z.b) return;
  x.save();
  for (const l of R.lignes) {
    const {px, w} = mesure(x, l, W, H), c = Math.abs(Math.cos(l.r)), s = Math.abs(Math.sin(l.r));
    const a = Math.min(z.w / 2, (w * c + px * s) / 2 + 15), b = Math.min(z.h / 2, (w * s + px * c) / 2 + 15);
    if (R.place === 'gauche') l.x = Math.max(l.x, (z.x + a) / W);
    if (R.place === 'droite') l.x = Math.min(l.x, (z.w - a) / W);
    if (R.place === 'haut') l.y = Math.max(l.y, (z.y + b) / H);
    if (R.place === 'bas') l.y = Math.min(l.y, (z.h - b) / H);
  }
  x.restore(); garder();
}
function selonBande(faire) {         // si la bande apparaît ou change de taille, les pièces suivent
  const T = FORMATS[R.format], avant = zone(...T).b; faire(); garder();
  if (zone(...T).b !== avant) { degager(); ranger(false); }
  maj();
}

// ---------- Messages et boutons ----------
function reussi(t) { $('ok').textContent = t || ''; $('ok').hidden = !t; }
function dire(t) { reussi(); $('msg').textContent = t || ''; $('msg').hidden = !t; }
function attente(t, p = 0) { $('attente').hidden = !t; if (t) { $('etape').textContent = t; $('barre').firstChild.style.width = p * 100 + '%'; } }
async function travail(faire) {      // un seul travail à la fois
  if (occupe) return;
  occupe = true; boutons();
  try { await faire(); } catch (e) { console.error(e); dire('Quelque chose n’a pas marché. Essaie encore une fois.'); }
  occupe = false; attente(); boutons(); maj();
}
function boutons() {
  const v = V(), pret = !occupe && visibles().length > 0 && visibles().every(image);
  for (const i of ['prendre', 'galerie', 'multi', 'detourer', 'ia', 'trouver', 'vider']) $(i).disabled = occupe;
  const plein = R.multi && vues.length >= NB; if (plein) $('prendre').disabled = $('galerie').disabled = true;
  for (const i of ['partager', 'enregistrer', 'recentrer']) $(i).disabled = !pret;
  $('retouche').disabled = !(pret && decoupe(v) && v.coupe);
  $('annuler').disabled = !v?.passe.length;
  $('actions').hidden = !vues.length;
  $('mes').inert = $('vues').inert = occupe;
  $('barreVues').hidden = !(R.multi && vues.length);
  $('prendre').textContent = plein ? '4 photos sur 4' : R.multi && vues.length ? `Prendre la photo ${Math.min(NB, vues.length + 1)}` : 'Prendre une photo';
  $('aideVues').textContent = vues.length < NB ? `${vues.length} photo${vues.length > 1 ? 's' : ''} sur ${NB}. Continue avec « Prendre la photo ${vues.length + 1} ».` : 'Les 4 photos sont là.';
  $('vues').replaceChildren(...vues.map((_, i) => {
    const d = document.createElement('div'), a = document.createElement('button'), x = document.createElement('button');
    a.textContent = 'Photo ' + (i + 1); a.classList.toggle('on', i === active); a.onclick = () => activer(i);
    x.className = 'croix'; x.textContent = '✕'; x.setAttribute('aria-label', 'Enlever la photo ' + (i + 1));
    x.onclick = () => { modeRetouche(false); vues.splice(i, 1); active = Math.max(0, Math.min(active, vues.length - 1)); ranger(); boutons(); };
    d.append(a, x); return d;
  }));
}
function activer(i) { if (i === active) return; modeRetouche(false); active = i; boutons(); maj(); }

// ---------- Photo et détourage ----------
async function charger(fichier) {
  const url = URL.createObjectURL(fichier);
  try {
    const i = new Image(); i.src = url; await i.decode();
    const k = Math.min(1, (R.multi ? 1200 : 1600) / Math.max(i.naturalWidth, i.naturalHeight));
    const c = toile(Math.round(i.naturalWidth * k), Math.round(i.naturalHeight * k));
    c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); return c;
  } finally { URL.revokeObjectURL(url); }
}
const ouvrir = fichiers => travail(async () => {
  dire(''); modeRetouche(false); choisir(-1);
  const place = R.multi ? NB - vues.length : 1;
  if (place < 1) { dire('Tu as déjà 4 photos. Enlève-en une avec sa croix, ou appuie sur « Tout enlever pour une autre pièce ».'); return; }
  let trop = fichiers.length > place;
  for (const f of fichiers.slice(0, place)) {
    attente('Ouverture de la photo…');
    let o; try { o = await charger(f); } catch { dire("Cette photo ne s'ouvre pas. Essaie avec une autre."); continue; }
    if (!R.multi || !vues.length) nouvellePiece();
    vues.push(vueNeuve(o)); active = vues.length - 1;
    if (R.detourer) await detourer(V());
    ranger(); boutons();
  }
  if (trop) dire(R.multi ? 'Seulement 4 photos au maximum : les autres n’ont pas été ajoutées.' : 'Une seule photo a été prise. Coche « Multi-photo » pour en réunir jusqu’à 4.');
  if (R.ia && vues.length && !R.piece.trim()) await reconnaitre();
});
function nouvellePiece() {
  vues = []; active = 0; courant = null; proposer(); avis('');
  if (R.ia || R.parRef) { R.piece = $('piece').value = ''; R.ref = $('ref').value = ''; garder(); }
  galerie();
}
async function detourer(v) {
  attente('Préparation du détourage…');
  try {
    const {removeBackground} = await import(LIB);
    const res = await removeBackground(await enBlob(v.orig, 'image/png'), {
      model: 'isnet_quint8', output: {format:'image/png'},
      progress: (cle, fait, total) => {
        if (cle.startsWith('fetch')) attente('Téléchargement de l’outil de détourage (long la première fois seulement)…', total ? fait / total : 0);
        else attente('Je détoure la pièce…', total ? fait / total : .5);
      }
    });
    const b = await createImageBitmap(res), c = toile(v.orig.width, v.orig.height), x = c.getContext('2d');
    x.drawImage(b, 0, 0, c.width, c.height); b.close();
    // Découpe franche : pas de morceaux à moitié transparents.
    const px = x.getImageData(0, 0, c.width, c.height), d = px.data;
    for (let i = 3; i < d.length; i += 4) d[i] = Math.max(0, Math.min(255, (d[i] - 77) * 2.5));
    x.putImageData(px, 0, 0);
    if (cadre(c)) { v.coupe = c; v.echec = false; }
    else { v.echec = true; dire('Je n’ai pas trouvé la pièce sur cette photo, je la garde entière. Rapproche-toi ou mets-la sur un sol uni.'); }
  } catch (e) {
    console.error(e); v.echec = true;
    dire('Le détourage n’a pas marché, la photo est gardée entière. Vérifie la connexion, puis décoche et recoche « Enlever le décor ».');
  }
}

// ---------- Nom de la pièce : IA et référence ----------
const CLE_REF = CLE + '-references', CLE_VU = CLE + '-appris';
let nomAuto = '';                    // nom mis par l'IA ou la référence, pas par Mika
let empreinte = null;                // ce que l'IA a « vu », pour retenir une correction
function avis(t) { $('avis').textContent = t || ''; $('avis').hidden = !t; }
function proposer(noms = [], extra) {
  $('propose').replaceChildren(...noms.map(n => {
    const b = document.createElement('button'); b.textContent = n; b.classList.toggle('on', n === R.piece);
    b.onclick = () => { mettrePiece(n); retenir(); proposer(noms, extra); }; return b;
  }), ...(extra ? [extra] : []));
}
function mettrePiece(nom) { nomAuto = nom; selonBande(() => { R.piece = nom; }); $('piece').value = nom; }
function retenir() {                 // Mika a choisi ou corrigé le nom : on s'en souvient
  const nom = R.piece.trim(); if (!nom) return;
  R.ref = $('ref').value.trim(); const ref = propre(R.ref);
  if (R.parRef && ref) { const l = lire(CLE_REF, {}); l[ref] = nom; ecrire(CLE_REF, l); avis(`C’est retenu : ${R.ref.trim()} = ${nom}.`); }
  if (R.ia && empreinte) {
    const l = lire(CLE_VU, []).filter(x => pareil(x.v, empreinte) < .995); l.push({nom, v:empreinte.map(x => +x.toFixed(3))});
    ecrire(CLE_VU, l.slice(-150)); avis(`C’est retenu : « ${nom} ».`);
  }
}
const pareil = (a, b) => { let q = 0, m = 0, n = 0; for (let i = 0; i < a.length; i++) { q += a[i] * b[i]; m += a[i] ** 2; n += b[i] ** 2; } return q / Math.sqrt(m * n); };
function pourIA(v) {                 // la pièce vue de deux façons : dans la photo, et seule sur du blanc
  const im = decoupe(v) && v.coupe, r = (im && cadre(im)) || {x:0, y:0, w:v.orig.width, h:v.orig.height};
  const cote = Math.max(r.w, r.h) * 1.08, X = r.x + r.w / 2 - cote / 2, Y = r.y + r.h / 2 - cote / 2;
  return (im ? [v.orig, im] : [v.orig]).map(src => {
    // réduction en deux temps, sinon l'image est trop crénelée
    const g = toile(896, 896), y = g.getContext('2d'); y.fillStyle = '#fff'; y.fillRect(0, 0, 896, 896);
    y.drawImage(src, -X * 896 / cote, -Y * 896 / cote, src.width * 896 / cote, src.height * 896 / cote);
    const c = toile(224, 224), x = c.getContext('2d', {willReadFrequently:true}); x.imageSmoothingQuality = 'high'; x.drawImage(g, 0, 0, 224, 224);
    return x.getImageData(0, 0, 224, 224).data;
  });
}
const demander = vuesIA => new Promise((ok, non) => {
  const w = new Worker('ia.js', {type:'module'}), fin = (f, x) => { w.terminate(); f(x); };
  w.onerror = e => fin(non, e.message || 'worker');
  w.onmessage = ({data}) => {
    if (data.erreur) fin(non, data.erreur);
    else if (data.noms) fin(ok, data);
    else attente(data.calcul ? 'L’IA regarde la pièce…' : 'Téléchargement de l’IA (long la première fois seulement)…', data.progres ?? 1);
  };
  w.postMessage({vues:vuesIA});
});
async function reconnaitre() {
  const v = V(); if (!v) return;
  attente('L’IA se prépare…'); proposer(); empreinte = null;
  try {
    const rep = await demander(pourIA(v)); empreinte = rep.empreinte;
    // Une pièce déjà corrigée qui ressemble beaucoup passe devant.
    const connu = lire(CLE_VU, []).map(x => ({nom:x.nom, q:pareil(x.v, empreinte)})).sort((a, b) => b.q - a.q)[0];
    const noms = [...new Set([...(connu?.q > .9 ? [connu.nom] : []), ...rep.noms])].slice(0, 5);
    mettrePiece(noms[0]); proposer(noms);
    avis('Je pense que c’est : ' + noms[0] + '. Si ce n’est pas ça, touche le bon nom, écris-le dans la case IA, ou coche « avec sa référence ».');
  } catch (e) {
    console.error(e); avis('L’IA n’a pas pu répondre. Vérifie la connexion, puis décoche et recoche la case.');
  }
}
function parReference() {
  const ref = $('ref').value.trim(), c = propre(ref); R.ref = ref; garder(); $('ref').blur();
  if (!c) { avis('Écris d’abord la référence marquée sur la pièce.'); return; }
  const a = document.createElement('a'); a.className = 'b'; a.target = '_blank'; a.rel = 'noopener';
  a.href = 'https://www.google.com/search?q=' + encodeURIComponent(ref + ' pièce auto'); a.textContent = 'Chercher sur Google';
  const su = lire(CLE_REF, {})[c], l = devine(ref);
  if (su) { mettrePiece(su); proposer([], a); avis(`Référence déjà connue : ${su}.`); }
  else if (l.length) {
    mettrePiece(l[0].nom); proposer(l.length > 1 ? l.map(x => x.nom) : [], a);
    avis(`${l[0].nom}, d’après un numéro de type ${l[0].marque}. Vérifie, et corrige dans la case IA si besoin.`);
  } else { if (R.piece === nomAuto) mettrePiece(''); proposer([], a); avis('Je ne connais pas cette référence. Cherche-la sur Google, puis écris le nom dans la case IA : je le retiendrai pour la prochaine fois.'); }
}

// ---------- Doigts : déplacer, agrandir, retoucher ----------
function modeRetouche(v) {
  if (v) choisir(-1);
  retouche = v; $('outils').hidden = !v; $('aide').hidden = v;
  $('retouche').textContent = v ? 'Retouche terminée' : 'Retoucher le détourage';
  $('retouche').classList.toggle('on', v); maj();
}
const doigts = new Map(); let dernier = null, surTexte = false;
const point = e => { const r = $('c').getBoundingClientRect(), W = FORMATS[R.format][0]; return {x:(e.clientX - r.left) * W / r.width, y:(e.clientY - r.top) * W / r.width}; };
function trait(p, q) {
  const v = V(), x = v.coupe.getContext('2d'), P = v.pos;
  const local = p => { const a = p.x - P.x, b = p.y - P.y, c = Math.cos(-P.r), s = Math.sin(-P.r); return {x:(a * c - b * s) / P.s + v.coupe.width / 2, y:(a * s + b * c) / P.s + v.coupe.height / 2}; };
  const a = local(p), b = local(q), r = $('taille').value / 200 * FORMATS[R.format][0] / P.s;
  const nb = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / (r * .3)));
  x.save(); x.beginPath();
  for (let i = 0; i <= nb; i++) { const cx = a.x + (b.x - a.x) * i / nb, cy = a.y + (b.y - a.y) * i / nb; x.moveTo(cx + r, cy); x.arc(cx, cy, r, 0, 7); }
  if (gomme) { x.globalCompositeOperation = 'destination-out'; x.fill(); } else { x.clip(); x.drawImage(v.orig, 0, 0); }
  x.restore(); maj();
}
const cv = $('c');
cv.addEventListener('pointerdown', e => {
  if (document.activeElement?.matches('input')) document.activeElement.blur();   // ferme le clavier
  const p = point(e);
  if (!doigts.size && !retouche) {
    const t = touche(p); surTexte = t >= 0; if (t !== choisi) choisir(t);
    if (!surTexte && visibles().length > 1) {
      const i = cases(...FORMATS[R.format]).findIndex(c => p.x >= c.x && p.x <= c.x + c.w && p.y >= c.y && p.y <= c.y + c.h);
      if (i >= 0) activer(i);
    }
  }
  if (occupe || (!surTexte && !image(V()))) return;
  cv.setPointerCapture(e.pointerId); doigts.set(e.pointerId, p);
  if (retouche && doigts.size === 1) {
    const v = V(), s = toile(v.coupe.width, v.coupe.height); s.getContext('2d').drawImage(v.coupe, 0, 0);
    v.passe.push(s); if (v.passe.length > 4) v.passe.shift();
    trait(p, p); $('annuler').disabled = false;
  }
  dernier = null;
});
cv.addEventListener('pointermove', e => {
  const avant = doigts.get(e.pointerId); if (!avant) return;
  const p = point(e); doigts.set(e.pointerId, p);
  if (retouche) { if (doigts.size === 1) trait(avant, p); return; }
  const l = surTexte && R.lignes[choisi], v = V(), [W, H] = FORMATS[R.format];
  if (surTexte ? !l : !v) return;
  const bouger = (dx, dy) => { l.x = Math.min(1, Math.max(0, l.x + dx / W)); l.y = Math.min(1, Math.max(0, l.y + dy / H)); };
  if (doigts.size === 1) {
    if (l) bouger(p.x - avant.x, p.y - avant.y); else { v.bougee = true; v.pos.x += p.x - avant.x; v.pos.y += p.y - avant.y; }
    maj(); return;
  }
  const [a, b] = [...doigts.values()], m = {x:(a.x + b.x) / 2, y:(a.y + b.y) / 2, d:Math.hypot(a.x - b.x, a.y - b.y), r:Math.atan2(b.y - a.y, b.x - a.x)};
  if (dernier?.d) {
    const r = m.r - dernier.r, z = m.d / dernier.d;
    if (l) { l.s = Math.min(.3, Math.max(.03, l.s * z)); l.r += r; bouger(m.x - dernier.x, m.y - dernier.y); $('tailleLibre').value = l.s * 100; }
    else {
      const o = v.pos, s = Math.min(20, Math.max(.05, o.s * z)), k = s / o.s, dx = (o.x - dernier.x) * k, dy = (o.y - dernier.y) * k;
      v.bougee = true; v.pos = {s, r:o.r + r, x:m.x + dx * Math.cos(r) - dy * Math.sin(r), y:m.y + dx * Math.sin(r) + dy * Math.cos(r)};
    }
    maj();
  }
  dernier = m;
});
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, e => { doigts.delete(e.pointerId); dernier = null; garder(); });
// iPhone : sans ça, l'appui long ouvre la loupe au lieu de déplacer.
cv.addEventListener('touchstart', e => e.preventDefault(), {passive:false});
cv.addEventListener('wheel', e => { const v = V(); if (!v || retouche) return; e.preventDefault(); v.bougee = true; v.pos.s = Math.min(20, Math.max(.05, v.pos.s * (e.deltaY < 0 ? 1.06 : .94))); maj(); }, {passive:false});

// ---------- Lignes à placer ----------
function choisir(i) {
  choisi = i; const l = R.lignes[i]; $('reglLibre').hidden = !l;
  if (l) { $('tailleLibre').value = l.s * 100; for (const b of $('couleurs').children) { b.classList.toggle('on', b.dataset.v === l.c); b.setAttribute('aria-pressed', b.dataset.v === l.c); } }
  maj();
}
function lignes() {
  $('lignes').replaceChildren(...R.lignes.map((l, i) => {
    const e = document.createElement('label'), d = document.createElement('div'), t = document.createElement('input'), x = document.createElement('button');
    e.className = 'nom'; e.textContent = 'Ligne ' + (i + 1); t.id = 'ligne' + i; e.htmlFor = t.id;
    d.className = 'libre'; d.style.marginTop = '2px'; t.type = 'text'; t.maxLength = 60; t.value = l.t; t.placeholder = 'Prix, état, référence…'; t.autocomplete = 'off'; t.enterKeyHint = 'done';
    t.oninput = () => { l.t = t.value; garder(); maj(); };
    t.onfocus = () => { if (retouche) modeRetouche(false); choisir(i); };
    x.className = 'croix'; x.textContent = '✕'; x.setAttribute('aria-label', 'Supprimer la ligne ' + (i + 1));
    x.onclick = () => { R.lignes.splice(i, 1); garder(); lignes(); choisir(-1); };
    d.append(t, x); const g = document.createElement('div'); g.append(e, d); return g;
  }));
}
$('ajouter').onclick = () => { R.lignes.push(ligneNeuve('', R.lignes.length)); garder(); lignes(); $('ligne' + (R.lignes.length - 1)).focus(); };
$('tailleLibre').oninput = e => { const l = R.lignes[choisi]; if (l) { l.s = e.target.value / 100; garder(); maj(); } };
for (const k in COULEURS) {
  const b = document.createElement('button'); b.dataset.v = k; b.textContent = COULEURS[k]; b.style.background = k; b.style.color = k === '#ffffff' || k === '#ffd22e' ? '#15181c' : '#fff';
  b.onclick = () => { const l = R.lignes[choisi]; if (l) { l.c = k; garder(); choisir(choisi); } }; $('couleurs').append(b);
}

// ---------- Sortie ----------
const enBlob = (c, type, q) => new Promise(o => c.toBlob(o, type, q));
async function fichier() {
  const c = toile(1, 1); dessiner(c, FORMATS[R.format][0], true);
  const b = await enBlob(c, 'image/jpeg', .93);
  const nom = ['aurmikauto', R.voiture, R.piece].join(' ').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 80).replace(/^-|-$/g, '');
  const h = new Date(), d = [h.getHours(), h.getMinutes(), h.getSeconds()].map(v => String(v).padStart(2, '0')).join('');
  return new File([b], `${nom}-${d}.jpg`, {type:'image/jpeg'});
}
function telecharger(f) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
async function partager(f) { try { await navigator.share({files:[f]}); } catch (e) { if (e.name !== 'AbortError') telecharger(f); } }
// iPhone : seul le menu de partage permet de ranger l'image dans Photos.
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
$('enregistrer').onclick = async () => {
  dire(''); const f = await fichier(); garderPhoto();
  if (IOS && navigator.canShare?.({files:[f]})) { reussi('Choisis « Enregistrer l’image » : elle sera dans Photos, prête pour Leboncoin.'); await partager(f); }
  else { telecharger(f); reussi('Photo enregistrée dans le dossier Téléchargements. Sur Leboncoin, ajoute-la depuis ta galerie.'); }
};
$('partager').onclick = async () => {
  const f = await fichier(); garderPhoto();
  if (navigator.canShare?.({files:[f]})) await partager(f); else telecharger(f);
};

// ---------- Mes photos (gardées dans le téléphone) ----------
const GARDES = ['voiture', 'piece', 'ref', 'lignes', 'place', 'fond', 'format', 'detourer', 'multi'], MAX = 40;
const base = new Promise((ok, non) => {
  const o = indexedDB.open(CLE, 1);
  o.onupgradeneeded = () => o.result.createObjectStore('photos', {keyPath:'id'});
  o.onsuccess = () => ok(o.result); o.onerror = () => non(o.error);
});
base.catch(() => {});
const stock = async (mode, faire) => {
  const b = await base;
  return new Promise((ok, non) => { const t = b.transaction('photos', mode), r = faire(t.objectStore('photos')); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => non(t.error); });
};
async function garderPhoto() {
  const id = courant ??= Date.now(), m = toile(1, 1), vs = visibles().map(v => ({...v, pos:{...v.pos}}));
  dessiner(m, 360, true);
  const f = {id, r:structuredClone(Object.fromEntries(GARDES.map(k => [k, R[k]])))};
  try {
    f.mini = await enBlob(m, 'image/jpeg', .85);
    f.vues = await Promise.all(vs.map(async v => ({pos:v.pos, echec:v.echec, orig:await enBlob(v.orig, 'image/jpeg', .93), coupe:v.coupe && await enBlob(v.coupe, 'image/png')})));
    await stock('readwrite', s => s.put(f));
    const cles = await stock('readonly', s => s.getAllKeys());
    for (const k of cles.slice(0, Math.max(0, cles.length - MAX))) await stock('readwrite', s => s.delete(k));
    navigator.storage?.persist?.().catch(() => {});
  } catch (e) { console.error(e); dire('La photo n’a pas pu être gardée dans « Mes photos » (mémoire pleine ou navigation privée).'); }
  galerie();
}
async function enToile(b) {
  const i = await createImageBitmap(b), c = toile(i.width, i.height); c.getContext('2d').drawImage(i, 0, 0); i.close(); return c;
}
const rouvrir = id => travail(async () => {
  dire(''); modeRetouche(false); attente('Ouverture de la photo…');
  const f = await stock('readonly', s => s.get(id)), l = [];
  for (const v of f.vues || [f]) l.push({...vueNeuve(await enToile(v.orig)), coupe:v.coupe ? await enToile(v.coupe) : null, echec:v.echec, pos:{...v.pos}, bougee:true});
  vues = l; active = 0; courant = id; empreinte = null;
  const r = reprendre(f.r, f.libres); R.multi = false; R.ref = '';
  for (const k of GARDES) if (k in r) R[k] = r[k];
  garder(); champs(); lignes(); choisir(-1); proposer(); avis(''); galerie(); scrollTo({top:0, behavior:'smooth'});
});
let liens = [], dessin = 0;
async function galerie() {
  const n = ++dessin; let l;
  try { l = (await stock('readonly', s => s.getAll())).reverse(); } catch { return; }
  if (n !== dessin) return;
  liens.forEach(u => URL.revokeObjectURL(u)); liens = [];
  $('mes').hidden = !l.length;
  $('mini').replaceChildren(...l.map(f => {
    const d = document.createElement('div'), b = document.createElement('button'), x = document.createElement('button'), i = new Image();
    const r = reprendre(f.r, f.libres), nom = [r.voiture, r.piece].filter(Boolean).join(', ') || 'photo sans texte';
    i.src = URL.createObjectURL(f.mini); i.alt = ''; liens.push(i.src);
    b.className = 'ouvre' + (f.id === courant ? ' on' : ''); b.setAttribute('aria-label', 'Modifier ' + nom); b.append(i); b.onclick = () => rouvrir(f.id);
    x.className = 'suppr'; x.textContent = 'Supprimer'; x.setAttribute('aria-label', 'Supprimer ' + nom);
    x.onclick = async () => { if (!confirm('Supprimer cette photo de « Mes photos » ?')) return; await stock('readwrite', s => s.delete(f.id)); if (courant === f.id) courant = null; galerie(); };
    d.append(b, x); return d;
  }));
}

// ---------- Boutons de la page ----------
$('prendre').onclick = () => $('fPhoto').click();
$('galerie').onclick = () => $('fGalerie').click();
for (const i of ['fPhoto', 'fGalerie']) $(i).onchange = e => { const f = [...e.target.files]; e.target.value = ''; if (f.length) ouvrir(f); };
$('recentrer').onclick = () => ranger();
$('retouche').onclick = () => modeRetouche(!retouche);
$('gomme').onclick = $('remettre').onclick = e => { gomme = e.currentTarget.id === 'gomme'; $('gomme').classList.toggle('on', gomme); $('remettre').classList.toggle('on', !gomme); };
$('annuler').onclick = () => { const v = V(), s = v?.passe.pop(); if (s) { v.coupe = s; maj(); boutons(); } };
$('vider').onclick = () => { modeRetouche(false); nouvellePiece(); boutons(); maj(); };
$('multi').onchange = e => { modeRetouche(false); R.multi = e.target.checked; garder(); ranger(); boutons(); };
$('voiture').oninput = e => selonBande(() => { R.voiture = e.target.value; });
$('piece').oninput = e => selonBande(() => { R.piece = e.target.value; });
$('piece').onchange = retenir;
for (const i of ['voiture', 'piece', 'marque']) $(i).onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
$('marque').oninput = e => { R.marque = e.target.value; garder(); vignettes(); maj(); };
function mode(ia, ref) {             // une seule des deux cases à la fois
  R.ia = $('ia').checked = ia; R.parRef = $('parRef').checked = ref; $('blocRef').hidden = !ref; proposer(); avis(''); garder();
}
$('ia').onchange = async e => {
  mode(e.target.checked, false);
  if (!R.ia) return;
  if (V()) await travail(reconnaitre); else avis('Prends la photo : l’IA écrira le nom de la pièce toute seule.');
};
$('parRef').onchange = e => { mode(false, e.target.checked); if (R.parRef) $('ref').focus(); };
$('trouver').onclick = parReference;
$('ref').onkeydown = e => { if (e.key === 'Enter') parReference(); };
$('detourer').onchange = e => {
  R.detourer = e.target.checked; garder(); dire(''); modeRetouche(false); vues.forEach(v => { v.echec = false; });
  travail(async () => { if (R.detourer) for (const v of vues) if (!v.coupe) await detourer(v); ranger(); });
};
const voirChoix = [];
function choix(id, cle) {
  const bs = [...$(id).children], voir = () => bs.forEach(b => { b.classList.toggle('on', b.dataset.v === R[cle]); b.setAttribute('aria-pressed', b.dataset.v === R[cle]); });
  bs.forEach(b => b.onclick = () => { R[cle] = b.dataset.v; garder(); voir(); if (cle === 'fond') maj(); else { degager(); ranger(); } });
  voirChoix.push(voir);
}
function vignettes() { for (const b of $('fonds').children) fond(b.firstChild.getContext('2d'), 160, 160, FONDS[b.dataset.v]); }
function champs() {                  // remet la page d'accord avec les réglages
  for (const i of ['voiture', 'piece', 'ref', 'marque']) $(i).value = R[i];
  for (const i of ['detourer', 'multi', 'ia', 'parRef']) $(i).checked = R[i];
  $('blocRef').hidden = !R.parRef; voirChoix.forEach(v => v());
}
for (const k in FONDS) {
  const b = document.createElement('button'); b.dataset.v = k; b.setAttribute('aria-label', NOMS[k]); b.append(toile(160, 160)); $('fonds').append(b);
}
choix('fonds', 'fond'); choix('places', 'place'); choix('formats', 'format');
champs(); lignes(); boutons(); maj(); galerie();
fetch('lib/pieces.json').then(r => r.json()).then(l => $('noms').append(...l.noms.map(n => new Option(n, n)))).catch(() => {});
Promise.all([document.fonts.load('italic 800 40px "Barlow Condensed"'), document.fonts.load('600 40px "Barlow Condensed"')]).finally(() => { vignettes(); maj(); });

if ('serviceWorker' in navigator) {
  // Première visite : on recharge une fois pour que le détourage rapide soit actif.
  const vite = () => {
    if (crossOriginIsolated || vues.length || occupe || !/Chrome\//.test(navigator.userAgent) || sessionStorage.getItem(CLE + '-vite')) return;
    sessionStorage.setItem(CLE + '-vite', '1'); location.reload();
  };
  // Mise à jour : on recharge seul si aucune photo n'est en cours, sinon on propose.
  let deja = !!navigator.serviceWorker.controller;
  $('nouvelle').onclick = () => location.reload();
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!deja) { deja = true; vite(); return; }
    if (vues.length || occupe || document.activeElement?.matches('input[type=text]')) $('nouvelle').hidden = false; else location.reload();
  });
  navigator.serviceWorker.register('sw.js', {updateViaCache:'none'}).then(r => {
    document.addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => {}); });
    if (navigator.serviceWorker.controller) vite();
  }).catch(() => {});
}
