// cleebration Markenspiel (walkingbass) – eine Datei, keine Abhängigkeiten. Claude, Chat MyProj Eggstra, 08.11.2026.
// Ausbaustufe (Auftrag 446): Tagesziel für alle gleich (Wiener Datum), Serie, Statistik, Teilen, DE/EN.
// Spielmechanik (Bass-Linie, Tempo, Trefferfenster, Punkte) unverändert.
const lies = (k, f) => { try { const v = localStorage.getItem(k); return v == null ? f : JSON.parse(v) } catch { return f } };
const schreib = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch {} };
const mischen = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a };
let actx = null;
function audio() { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); } catch { actx = null } return actx }
function ton(f, dauer = .15, typ = 'triangle', laut = .2, wann = 0) {
  const a = audio(); if (!a) return;
  const t = a.currentTime + wann, o = a.createOscillator(), g = a.createGain();
  o.type = typ; o.frequency.value = f; g.gain.setValueAtTime(laut, t); g.gain.exponentialRampToValueAtTime(.0001, t + dauer);
  o.connect(g).connect(a.destination); o.start(t); o.stop(t + dauer + .02);
}
const $ = (s, el = document) => el.querySelector(s);

// ---------- Reine Funktionen (ohne DOM, in test/walking-bass.test.mjs geprüft) ----------
export const LINK = 'https://www.jazzexclusive.at/walking-bass';
export const REKORD_KEY = 'jazzexclusive-walkingbass-rekord';
export const STATS_KEY = 'jazzexclusive-walkingbass-stats';
export const NOTEN = 32, MAX_PUNKTE = NOTEN * 100;

export function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) }
  return h >>> 0;
}
// Datum in Wiener Zeit als JJJJ-MM-TT – für alle am selben Kalendertag gleich.
export function tagWien(d = new Date()) {
  try {
    const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Vienna', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d);
    const g = (t) => p.find((x) => x.type === t).value;
    return g('year') + '-' + g('month') + '-' + g('day');
  } catch { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') }
}
export function vortag(key) {
  const [y, m, d] = key.split('-').map(Number), t = new Date(Date.UTC(y, m - 1, d - 1));
  return t.getUTCFullYear() + '-' + String(t.getUTCMonth() + 1).padStart(2, '0') + '-' + String(t.getUTCDate()).padStart(2, '0');
}
// Tagesziel: 1600 bis 2800 Punkte in Hunderterschritten, allein aus dem Datum abgeleitet.
export const ZIEL_MIN = 1600, ZIEL_MAX = 2800;
export const tagesziel = (day) => ZIEL_MIN + 100 * (hash('jazzexclusive-walkingbass|' + day) % ((ZIEL_MAX - ZIEL_MIN) / 100 + 1));

export function leer() { return { spiele: 0, summe: 0, ziele: 0, daily: { last: null, streak: 0, best: 0 }, tag: null } }
export function normal(st) {
  const s = Object.assign(leer(), st && typeof st === 'object' ? st : {});
  s.daily = Object.assign({ last: null, streak: 0, best: 0 }, s.daily || {});
  return s;
}
// Serie: Tage in Folge, an denen das Tagesziel erreicht wurde.
export function zielErreicht(st, day) {
  const d = st.daily;
  if (d.last === day) return st;
  d.streak = d.last === vortag(day) ? d.streak + 1 : 1;
  d.last = day; if (d.streak > (d.best || 0)) d.best = d.streak;
  st.ziele = (st.ziele || 0) + 1;
  return st;
}
export function serieAktuell(st, today) {
  const d = st && st.daily; if (!d || !d.last) return 0;
  return d.last === today || d.last === vortag(today) ? d.streak : 0;
}
// Ein Durchgang ist zu Ende (punkte am Tag day). Liefert {st, zielNeu}.
export function spielEnde(st, day, punkte) {
  st = normal(st);
  if (!st.tag || st.tag.day !== day) st.tag = { day, best: 0, versuche: 0 };
  st.spiele++; st.summe += punkte; st.tag.versuche++;
  if (punkte > st.tag.best) st.tag.best = punkte;
  let zielNeu = false;
  if (punkte >= tagesziel(day) && st.daily.last !== day) { zielErreicht(st, day); zielNeu = true }
  return { st, zielNeu };
}
export const heute = (st, day) => (st && st.tag && st.tag.day === day ? st.tag : { day, best: 0, versuche: 0 });

export function kurzDatum(day, L) {
  const [, m, d] = day.split('-').map(Number);
  if (L === 'de') return d + '.' + m + '.';
  return ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1] + ' ' + d;
}
export function teilenText(st, day, L) {
  const T = TXT[L] || TXT.de, t = heute(st, day), ziel = tagesziel(day), serie = serieAktuell(st, day);
  return T.titel + ' · ' + kurzDatum(day, L) + ' · ' + t.best + ' ' + T.punkte + ' · ' + T.ziel + ' ' + ziel + (t.best >= ziel ? ' ✓' : ' ✗') +
    (serie ? ' · 🔥' + serie : '') + '\n' + LINK;
}
// Sprache: Cookie cleeb_lang, sonst Seitensprache (<html lang>), sonst Deutsch.
export function sprache(cookie, seite) {
  const m = String(cookie || '').match(/(?:^|;\s*)cleeb_lang=(de|en)/);
  if (m) return m[1];
  return String(seite || 'de').toLowerCase().startsWith('en') ? 'en' : 'de';
}

export const TXT = {
  de: {
    titel: 'JazzExclusive Walking Bass', punkte: 'Punkte', combo: 'Serie', rekord: 'Rekord', ziel: 'Ziel',
    tagesziel: (d, z) => `Tagesziel ${d}: ${z} Punkte – für alle gleich.`,
    start: 'Start (Ton an)', nochmal: (p) => `Nochmal (${p} Punkte)`,
    feld: 'Taktfläche – im Takt tippen', anleitung: 'Tippe, wenn die Note die goldene Linie trifft.',
    swing: 'Swing!', gut: 'Gut',
    geschafft: 'Tagesziel geschafft! 🎉', zielHeute: 'Heute schon geschafft ✓ – morgen gibt es ein neues Ziel.',
    serie: (n) => (n > 1 ? `${n} Tage in Folge 🔥` : 'Serie gestartet – morgen weiter!'),
    knapp: (n) => `Noch ${n} Punkte bis zum Tagesziel – gleich nochmal!`,
    statistik: 'Statistik', teilen: 'Teilen', schliessen: 'Schließen', kopiert: 'Ergebnis kopiert', nichtKopiert: 'Kopieren nicht möglich',
    inFolge: 'Tage in Folge', laengste: 'längste Serie', ziele: 'Tagesziele',
    spiele: 'Durchgänge', schnitt: 'Ø Punkte', heuteBest: 'heute bestes',
    fuss: 'Neues Tagesziel um Mitternacht (Wiener Zeit). Serie und Statistik bleiben nur in deinem Browser.',
  },
  en: {
    titel: 'JazzExclusive Walking Bass', punkte: 'points', combo: 'Combo', rekord: 'Record', ziel: 'Goal',
    tagesziel: (d, z) => `Daily goal ${d}: ${z} points – the same for everyone.`,
    start: 'Start (sound on)', nochmal: (p) => `Play again (${p} points)`,
    feld: 'Beat area – tap in time', anleitung: 'Tap when the note hits the golden line.',
    swing: 'Swing!', gut: 'Good',
    geschafft: 'Daily goal reached! 🎉', zielHeute: 'Already done today ✓ – a new goal comes tomorrow.',
    serie: (n) => (n > 1 ? `${n} days in a row 🔥` : 'Streak started – come back tomorrow!'),
    knapp: (n) => `${n} points to go for the daily goal – try again!`,
    statistik: 'Statistics', teilen: 'Share', schliessen: 'Close', kopiert: 'Result copied', nichtKopiert: 'Copying not possible',
    inFolge: 'days in a row', laengste: 'longest streak', ziele: 'daily goals',
    spiele: 'rounds', schnitt: 'avg. points', heuteBest: 'best today',
    fuss: 'New daily goal at midnight (Vienna time). Streak and stats stay in your browser only.',
  },
};

// ---------- Darstellung ----------
const CSS = `
.sp{background:var(--sp-bg,#16131F);color:var(--sp-ink,#F5F2FF);border-radius:18px;padding:18px;display:flex;flex-direction:column;gap:12px;font-family:var(--sp-font-body,system-ui,sans-serif);max-width:760px;margin:0 auto;min-height:380px;position:relative;box-sizing:border-box}
.sp-hud{display:flex;flex-wrap:wrap;gap:8px;font-size:.88rem}
.sp-hud span{background:rgba(255,255,255,.1);padding:4px 10px;border-radius:8px;font-variant-numeric:tabular-nums}
.sp-mitte{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;text-align:center}
.sp-hinweis{font-size:.88rem;opacity:.75;margin:0}
.sp-btn{font:700 1rem var(--sp-font-body,system-ui,sans-serif);border:0;border-radius:12px;padding:11px 20px;cursor:pointer;background:var(--sp-akzent,#E8443A);color:var(--sp-akzent-ink,#fff)}
.sp-btn2{font:600 .9rem var(--sp-font-body,system-ui,sans-serif);border:1px solid rgba(255,255,255,.35);border-radius:10px;padding:8px 14px;cursor:pointer;background:transparent;color:inherit}
.sp-btn:focus-visible,.sp button:focus-visible{outline:3px solid var(--sp-akzent2,#F2A30E);outline-offset:2px}
.sp canvas{display:block;width:100%;height:auto;border-radius:12px;touch-action:manipulation;user-select:none;-webkit-user-select:none;max-width:100%}
.sp-gross{font-family:var(--sp-font-display,inherit);font-size:clamp(1.3rem,5vw,2rem);line-height:1.15}
.sp-ziel{margin:0;font-size:.95rem;text-align:center}
.sp-meldung{margin:0;min-height:1.3em;text-align:center;font-weight:600;color:var(--sp-akzent2,#F2A30E)}
.sp-leiste{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}
.sp-stat{background:rgba(0,0,0,.35);border-radius:12px;padding:14px}
.sp-stat[hidden]{display:none}
.sp-stat dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(90px,1fr));gap:10px;margin:0 0 10px;text-align:center}
.sp-stat dt{font-size:.78rem;opacity:.75;order:2}.sp-stat dd{margin:0;font-size:1.35rem;font-weight:700;font-variant-numeric:tabular-nums;order:1}
.sp-stat dl>div{display:flex;flex-direction:column}
.sp-fuss{margin:0;font-size:.78rem;opacity:.7;text-align:center}
@media(prefers-reduced-motion:reduce){.sp *{transition:none!important;animation:none!important}}
`;
function stil(extra = '') {
  if (!document.getElementById('sp-stil')) { const s = document.createElement('style'); s.id = 'sp-stil'; s.textContent = CSS; document.head.appendChild(s) }
  if (extra) { const s = document.createElement('style'); s.textContent = extra; document.head.appendChild(s) }
}
function leinwand(cv, w, h) { const c = cv.getContext('2d'); if (!c) return null; const d = Math.min(devicePixelRatio || 1, 2); cv.width = w * d; cv.height = h * d; c.scale(d, d); if (!c.roundRect) c.roundRect = function (x, y, ww, hh) { this.rect(x, y, ww, hh) }; return c }
function seitenSprache() { return (window.SiteI18n && window.SiteI18n.lang) || document.documentElement.lang || 'de' }

// JazzExclusive – Walking Bass: im Takt tippen, wenn die Note die Linie trifft. Bass-Linie über ii–V–I in F.
const LINIE = [98, 123.5, 146.8, 138.6, 130.8, 164.8, 196, 185, 87.3, 110, 130.8, 123.5, 87.3, 98, 110, 116.5];
export function mount(root) {
  stil();
  root.classList.add('sp');
  let L = sprache(document.cookie, seitenSprache()), T = TXT[L];
  const tag = () => tagWien();
  root.innerHTML = `<div class="sp-hud"><span data-p></span><span data-s></span><span data-r></span><span data-t></span></div>
    <p class="sp-ziel" data-ziel></p>
    <canvas style="aspect-ratio:4/3" role="img"></canvas>
    <p class="sp-meldung" data-meldung aria-live="polite"></p>
    <div class="sp-mitte" style="flex:0"><button class="sp-btn" type="button" data-start></button></div>
    <div class="sp-leiste"><button class="sp-btn2" type="button" data-statknopf aria-expanded="false"></button><button class="sp-btn2" type="button" data-teilen></button></div>
    <div class="sp-stat" data-stat hidden></div>
    <p class="sp-fuss" data-fuss></p>`;
  const cv = $('canvas', root), Wd = 480, Hd = 360, c = leinwand(cv, Wd, Hd); if (!c) return () => {};
  const BPM = 112, b = 60 / BPM, ZIEL = 290, FALL = 220;
  let noten = [], t0 = 0, laeuft = false, punkte = 0, serie = 0, raf, effekte = [], a = null, letzte = null;
  const jetzt = () => a ? a.currentTime - t0 : 0;
  const hud = () => {
    $('[data-p]', root).textContent = T.punkte.replace(/^./, (x) => x.toUpperCase()) + ' ' + punkte;
    $('[data-s]', root).textContent = T.combo + ' ' + serie;
    $('[data-r]', root).textContent = T.rekord + ' ' + lies(REKORD_KEY, 0);
    const st = normal(lies(STATS_KEY, null)), n = serieAktuell(st, tag());
    $('[data-t]', root).textContent = '🔥 ' + n;
    $('[data-t]', root).title = n + ' ' + T.inFolge;
  };
  function statistik() {
    const st = normal(lies(STATS_KEY, null)), d = tag(), h = heute(st, d);
    const zeilen = [[serieAktuell(st, d), T.inFolge], [st.daily.best, T.laengste], [st.ziele, T.ziele], [st.spiele, T.spiele],
      [st.spiele ? Math.round(st.summe / st.spiele) : 0, T.schnitt], [h.best, T.heuteBest]];
    $('[data-stat]', root).innerHTML = `<dl>${zeilen.map(([w, k]) => `<div><dt>${k}</dt><dd>${w}</dd></div>`).join('')}</dl>
      <div class="sp-leiste"><button class="sp-btn2" type="button" data-zu>${T.schliessen}</button></div>`;
    $('[data-zu]', root).onclick = () => zeigeStat(false);
  }
  function zeigeStat(an) {
    const el = $('[data-stat]', root); if (an) statistik(); el.hidden = !an;
    $('[data-statknopf]', root).setAttribute('aria-expanded', String(an));
  }
  function texte() {
    T = TXT[L];
    cv.setAttribute('aria-label', T.feld);
    $('[data-ziel]', root).textContent = T.tagesziel(kurzDatum(tag(), L), tagesziel(tag()));
    const s = $('[data-start]', root); s.textContent = letzte == null ? T.start : T.nochmal(letzte);
    $('[data-statknopf]', root).textContent = T.statistik;
    $('[data-teilen]', root).textContent = T.teilen;
    $('[data-fuss]', root).textContent = T.fuss;
    hud();
    if (!$('[data-stat]', root).hidden) statistik();
  }
  function meldung(txt) { $('[data-meldung]', root).textContent = txt }
  function start() {
    a = audio(); if (!a) return;
    t0 = a.currentTime + .6; noten = []; punkte = 0; serie = 0; effekte = [];
    for (let i = 0; i < NOTEN; i++) { noten.push({ t: i * b, f: LINIE[i % 16], st: null }); ton(LINIE[i % 16], b * .9, 'triangle', .3, .6 + i * b); if (i % 2 === 1) ton(4000, .03, 'square', .02, .6 + i * b) }
    laeuft = true; $('[data-start]', root).hidden = true; meldung(''); hud();
  }
  function tippen() {
    if (!laeuft) return;
    const t = jetzt(); let best = null;
    for (const n of noten) if (!n.st && Math.abs(n.t - t) < .18 && (!best || Math.abs(n.t - t) < Math.abs(best.t - t))) best = n;
    if (!best) return;
    const d = Math.abs(best.t - t); best.st = 'ok'; serie++; punkte += d < .08 ? 100 : 50;
    effekte.push({ txt: d < .08 ? T.swing : T.gut, t });
    hud();
  }
  function ende() {
    laeuft = false; letzte = punkte;
    const rek = lies(REKORD_KEY, 0); if (punkte > rek) schreib(REKORD_KEY, punkte);
    const d = tag(), vorher = normal(lies(STATS_KEY, null)), schonHeute = vorher.daily.last === d;
    const { st, zielNeu } = spielEnde(vorher, d, punkte); schreib(STATS_KEY, st);
    const z = tagesziel(d);
    meldung(zielNeu ? T.geschafft + ' ' + T.serie(serieAktuell(st, d)) : schonHeute ? T.zielHeute : T.knapp(Math.max(0, z - punkte)));
    const s = $('[data-start]', root); s.hidden = false; texte();
  }
  async function teilen() {
    const txt = teilenText(normal(lies(STATS_KEY, null)), tag(), L);
    try { if (navigator.share) { await navigator.share({ text: txt }); return } } catch (e) { if (e && e.name === 'AbortError') return }
    try { await navigator.clipboard.writeText(txt); meldung(T.kopiert) } catch { meldung(T.nichtKopiert) }
  }
  function bild() {
    c.fillStyle = '#1E1B19'; c.fillRect(0, 0, Wd, Hd);
    for (let k = 0; k < 4; k++) { c.strokeStyle = 'rgba(242,154,46,.25)'; c.lineWidth = 1 + k; c.beginPath(); c.moveTo(150 + k * 60, 0); c.lineTo(150 + k * 60, Hd); c.stroke() }
    c.fillStyle = 'rgba(242,154,46,.18)'; c.fillRect(0, ZIEL - 18, Wd, 36);
    c.strokeStyle = '#F29A2E'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, ZIEL); c.lineTo(Wd, ZIEL); c.stroke();
    if (laeuft) {
      const t = jetzt(); let offen = false;
      for (const n of noten) {
        if (!n.st && t - n.t > .18) { n.st = 'weg'; serie = 0; hud() }
        if (!n.st) offen = true;
        const y = ZIEL - (n.t - t) * FALL; if (y < -30 || y > Hd + 30 || n.st) continue;
        const x = 150 + (Math.abs(Math.round(Math.log2(n.f / 87.3) * 3)) % 4) * 60;
        c.fillStyle = '#FBEFE4'; c.beginPath(); c.ellipse(x, y, 16, 12, -.4, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#FBEFE4'; c.lineWidth = 3; c.beginPath(); c.moveTo(x + 14, y - 4); c.lineTo(x + 14, y - 40); c.stroke();
      }
      effekte = effekte.filter(e => t - e.t < .6);
      effekte.forEach(e => { c.globalAlpha = 1 - (t - e.t) / .6; c.fillStyle = '#F29A2E'; c.font = 'italic 600 28px "EB Garamond", Georgia, serif'; c.textAlign = 'center'; c.fillText(e.txt, Wd / 2, ZIEL - 40 - (t - e.t) * 50); c.globalAlpha = 1 });
      if (!offen && t > noten[noten.length - 1].t + .6) ende();
    } else {
      c.fillStyle = '#FBEFE4'; c.textAlign = 'center'; c.font = '500 16px "Work Sans", system-ui, sans-serif';
      c.fillText(T.anleitung, Wd / 2, 140);
    }
    raf = requestAnimationFrame(bild);
  }
  cv.addEventListener('pointerdown', e => { e.preventDefault(); tippen() });
  const key = e => { if (e.code !== 'Space') return; if (!laeuft && e.target && e.target.closest && e.target.closest('button,a,input,select,textarea')) return; e.preventDefault(); tippen() };
  addEventListener('keydown', key);
  // Sprachwahl der Seite: nur ein späterer Wechsel durch den Besucher zählt, die Erstinitialisierung
  // überstimmt einen vorhandenen cleeb_lang-Cookie nicht.
  let seiteBereit = false;
  if (window.SiteI18n && window.SiteI18n.ready) window.SiteI18n.ready.then(() => { seiteBereit = true });
  const spr = (e) => { const neu = e && e.detail && e.detail.lang; if (!neu) return; const k = seiteBereit ? neu : sprache(document.cookie, neu); if (k !== L && TXT[k]) { L = k; texte() } };
  document.addEventListener('i18n:change', spr);
  $('[data-start]', root).onclick = start;
  $('[data-statknopf]', root).onclick = () => zeigeStat($('[data-stat]', root).hidden);
  $('[data-teilen]', root).onclick = teilen;
  texte();
  raf = requestAnimationFrame(bild);
  return () => { cancelAnimationFrame(raf); removeEventListener('keydown', key); document.removeEventListener('i18n:change', spr) };
}
