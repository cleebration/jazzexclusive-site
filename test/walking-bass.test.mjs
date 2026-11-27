/*
 * Walking Bass, Ausbaustufe (Auftrag 446): Tagesziel, Serie, Statistik,
 * Teilen-Text und Sprachwahl. Geprüft werden die reinen Funktionen aus
 * public/assets/spiele/walking-bass.js – ohne Browser.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  tagWien, vortag, tagesziel, ZIEL_MIN, ZIEL_MAX, MAX_PUNKTE, normal, leer,
  spielEnde, serieAktuell, heute, teilenText, sprache, kurzDatum, TXT, LINK, STATS_KEY, REKORD_KEY,
} from "../public/assets/spiele/walking-bass.js";

let n = 0;
const pruefe = (name, fn) => { fn(); n++; console.log("  ✓ " + name); };
console.log("\nWalking Bass\n");

pruefe("Wiener Datum: Mitternacht MEZ/MESZ zählt zum neuen Tag", () => {
  assert.equal(tagWien(new Date("2026-11-27T22:59:00Z")), "2026-11-27");
  assert.equal(tagWien(new Date("2026-11-27T23:01:00Z")), "2026-11-28");
  assert.equal(tagWien(new Date("2026-07-01T21:59:00Z")), "2026-07-01");
  assert.equal(tagWien(new Date("2026-07-01T22:01:00Z")), "2026-07-02");
});

pruefe("Vortag über Monats- und Jahresgrenze", () => {
  assert.equal(vortag("2026-03-01"), "2026-02-28");
  assert.equal(vortag("2027-01-01"), "2026-12-31");
  assert.equal(vortag("2028-03-01"), "2028-02-29");
});

pruefe("Tagesziel: für alle gleich, im Rahmen, erreichbar, nicht jeden Tag gleich", () => {
  const werte = new Set();
  let d = "2027-01-01";
  for (let i = 0; i < 120; i++) {
    const z = tagesziel(d);
    assert.equal(z, tagesziel(d));
    assert.ok(z >= ZIEL_MIN && z <= ZIEL_MAX && z % 100 === 0, d + " → " + z);
    assert.ok(z <= MAX_PUNKTE);
    werte.add(z); d = vortag(d);
  }
  assert.ok(werte.size >= 8, "zu wenig Abwechslung: " + werte.size);
});

pruefe("Serie: Tage in Folge, Lücke setzt zurück, gleicher Tag zählt einmal", () => {
  let st = leer();
  const sieg = (day) => spielEnde(st, day, MAX_PUNKTE);
  let r = sieg("2026-11-25"); st = r.st; assert.equal(r.zielNeu, true);
  r = sieg("2026-11-25"); st = r.st; assert.equal(r.zielNeu, false);
  st = sieg("2026-11-26").st;
  assert.equal(serieAktuell(st, "2026-11-26"), 2);
  assert.equal(serieAktuell(st, "2026-11-27"), 2, "gestern geschafft: Serie hält noch");
  assert.equal(serieAktuell(st, "2026-11-28"), 0, "ein Tag ausgelassen: Serie weg");
  st = sieg("2026-11-28").st;
  assert.equal(st.daily.streak, 1); assert.equal(st.daily.best, 2); assert.equal(st.ziele, 3);
});

pruefe("Statistik: Durchgänge, Summe, heute bestes; unter Ziel kein Serientag", () => {
  const day = "2026-11-27", z = tagesziel(day);
  let st = spielEnde(null, day, z - 100).st;
  assert.equal(st.daily.last, null);
  st = spielEnde(st, day, 500).st;
  assert.equal(st.spiele, 2); assert.equal(st.summe, z - 100 + 500);
  assert.equal(heute(st, day).best, z - 100); assert.equal(heute(st, day).versuche, 2);
  assert.equal(heute(st, "2026-11-28").best, 0);
});

pruefe("normal() verträgt kaputte oder alte Daten", () => {
  assert.deepEqual(normal("x"), leer());
  assert.deepEqual(normal({ spiele: 3 }).daily, { last: null, streak: 0, best: 0 });
});

pruefe("Teilen-Text DE/EN mit Datum, Punkten, Ziel, Serie und Link", () => {
  const day = "2026-11-27", z = tagesziel(day);
  const st = spielEnde(null, day, MAX_PUNKTE).st;
  const de = teilenText(st, day, "de"), en = teilenText(st, day, "en");
  assert.ok(de.startsWith("JazzExclusive Walking Bass · 27.11. · 3200 Punkte · Ziel " + z + " ✓ · 🔥1"), de);
  assert.ok(en.includes("Nov 27") && en.includes("3200 points") && en.includes("Goal " + z), en);
  assert.ok(de.endsWith("\n" + LINK) && LINK.startsWith("https://www.jazzexclusive.at/"));
  assert.ok(teilenText(leer(), day, "de").includes("✗"));
  assert.equal(kurzDatum("2026-01-05", "en"), "Jan 5");
});

pruefe("Sprache: Cookie cleeb_lang vor Seitensprache, sonst Deutsch", () => {
  assert.equal(sprache("a=1; cleeb_lang=en", "de"), "en");
  assert.equal(sprache("cleeb_lang=de", "en"), "de");
  assert.equal(sprache("", "en-GB"), "en");
  assert.equal(sprache("cleeb_lang=fr", "de"), "de");
  assert.equal(sprache(undefined, undefined), "de");
});

pruefe("Texte DE und EN haben dieselben Schlüssel", () => {
  assert.deepEqual(Object.keys(TXT.de).sort(), Object.keys(TXT.en).sort());
});

pruefe("Rekord-Schlüssel unverändert, neuer Schlüssel im Datenschutztext erwähnt", () => {
  assert.equal(REKORD_KEY, "jazzexclusive-walkingbass-rekord");
  assert.equal(STATS_KEY, "jazzexclusive-walkingbass-stats");
  const ds = readFileSync(new URL("../src/pages/datenschutz.html", import.meta.url), "utf8");
  assert.match(ds, /Walking Bass[\s\S]*Statistik/);
});

console.log(`\n${n} Pruefungen bestanden.\n`);
