// njt-olvaso.js – a Nemzeti Jogszabálytár (njt.jog.gov.hu) jogszabályoldalainak szó szerinti olvasása böngészőből.
// Változatlanul futtasd a megnyitott njt-oldalon; navigálás után: (0, eval)(sessionStorage.getItem('njt-olvaso'))
(function njtBetolt() {
  const VERZIO = '1.3';
  const varj = ms => new Promise(r => setTimeout(r, ms));
  const HORGONY = '#jogszab span.jhId, #jogszab .pH > span[id]';
  const SZERK = /^(SZ|ME|FE|RE|TA|AC|CI|NR|PR|PB)/;
  const MELL = /^ME[^@]*$/;
  const MENTES = 'njt-mentes:';
  let megjVerzio = null;
  const alapUrl = () => location.origin + location.pathname.replace(/\.\d+$/, '');
  const stabilUrl = () => /\.\d+$/.test(location.pathname) ? location.origin + location.pathname
                        : megjVerzio ? alapUrl() + '.' + megjVerzio : null;

  const horgonyok_ = () => [...document.querySelectorAll(HORGONY)];
  const rend_ = () => horgonyok_().map(e => e.id).join('\n');
  const REND = rend_();
  const KEVERT = 'az oldal horgonyainak sorrendje megváltozott a betöltés közben, a szöveg összekeveredhetett; nyisd meg újra az oldalt, futtasd le újra a szkriptet, és ismételd meg az olvasást (az erről az oldalról eddig olvasott szöveget ne használd)';
  const ep = () => rend_() === REND ? null : { hiba: KEVERT };
  const blokk = e => { const p = e.closest('.pH'); return p ? Number(p.getAttribute('data-b-n')) : null; };
  const tisztit = s => s.replace(/\u00a0/g, ' ').replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();

  function fej() {
    const tar = document.getElementById('jogszab');
    const hat = document.getElementById('hataly');
    if (!tar || !hat) return { hiba: 'ez nem njt jogszabályoldal, vagy az oldal szerkezete megváltozott' };
    const kor = hat.querySelector('.circle');
    const ht = hat.querySelector('.hatalyText');
    const cim = document.querySelector('.jogszabalyMainTitle');
    const alcim = document.querySelector('.jogszabalySubtitle');
    const tiszta = e => { if (!e) return null; const k = e.cloneNode(true); k.querySelectorAll('sup').forEach(x => x.remove()); return tisztit(k.textContent); };
    return {
      cim: tiszta(cim), targy: tiszta(alcim),
      idoallapot: ht ? tisztit(ht.textContent).replace(/^Hat\u00e1lyos:\s*/, '') : null,
      allapot: !kor ? null : kor.classList.contains('now') ? 'ma hatályos' : kor.classList.contains('future') ? 'jövőbeli (még nem hatályos)' : 'korábbi (már nem hatályos)',
      dokumentum: hat.getAttribute('dataid'),
      link: stabilUrl() || location.origin + location.pathname,
      stabilLink: !!stabilUrl(),
      betoltetlenBlokk: new Set([...document.querySelectorAll('#jogszab .pH')].map(blokk)).size,
      szerkezet: ep() ? 'összekeveredett' : 'rendben',
      olvaso: VERZIO
    };
  }

  const hatra = bns => [...new Set([...document.querySelectorAll('#jogszab .pH')].map(blokk))]
    .filter(b => b !== null && !isNaN(b) && (!bns || bns.includes(b))).sort((a, b) => a - b);
  async function tolt(bns) {
    const kell = hatra(bns);
    if (!kell.length) return 'nem kellett';
    const futamok = [];
    for (const b of kell) { const u = futamok[futamok.length - 1]; if (u && b === u[u.length - 1] + 1) u.push(b); else futamok.push([b]); }
    for (const f of futamok) {
      try {
        let kesz = false;
        window.jogszabalyLoader.loadAllEmptyBlock(() => { kesz = true; }, f);
        for (let k = 0; k < 120 && !kesz; k++) await varj(250);
        if (!kesz) return 'időtúllépés';
      } catch (e) {
        const p = [...document.querySelectorAll('#jogszab .pH')].find(x => f.includes(blokk(x)));
        if (p) { p.scrollIntoView(); await varj(4000); }
        return 'görgetéssel';
      }
    }
    return 'betöltve';
  }

  function hatar(id, mind) {
    const i = mind.findIndex(e => e.id === id);
    let j = i + 1;
    const melleklet = MELL.test(id);
    const szamozott = !SZERK.test(id);
    for (; j < mind.length; j++) {
      const x = mind[j].id;
      if (melleklet ? MELL.test(x) : szamozott ? SZERK.test(x) : (SZERK.test(x) && !x.startsWith(id + '@'))) break;
    }
    return [i, j];
  }

  async function biztosit(id) {
    for (let k = 0; k < 6; k++) {
      const mind = horgonyok_();
      const [i, j] = hatar(id, mind);
      if (i < 0) return 'nincs ilyen horgony ebben az időállapotban';
      const kell = [...new Set(mind.slice(i, j).map(blokk).filter(b => b !== null))];
      if (!kell.length) return ep() ? KEVERT : [mind, i, j];
      if (await tolt(kell) === 'időtúllépés') break;
    }
    return 'a rész nem töltődött be teljesen';
  }

  function szoveg(a, b) {
    const r = document.createRange();
    r.setStartAfter(a);
    if (b) r.setEndBefore(b); else r.setEndAfter(document.getElementById('jogszab').lastChild);
    const f = r.cloneContents();
    f.querySelectorAll('sup.fnSup, .footnote').forEach(e => e.remove());
    f.querySelectorAll('p, div, tr, h1, h2, h3, h4').forEach(e => e.append('\n'));
    return tisztit(f.textContent);
  }

  const DIGRAF = ['cs', 'dz', 'gy', 'ly', 'ny', 'sz', 'ty', 'zs'];
  function jeloles(sor) {
    let m = /^(\d{1,3}(?:\.\d{1,3})*)\.(?=\s|$)/.exec(sor || '');
    if (m) return /^\d+\. sz\u00e1m\u00fa mell\u00e9klet/.test(sor) ? null : { jel: m[1] + '.', szint: m[1].split('.').length, betu: null };
    m = /^([a-z]{1,3})\)(?=\s|$)/.exec(sor || '');
    if (m) return { jel: m[1] + ')', szint: DIGRAF.includes(m[1]) ? 101 : 100 + m[1].length, betu: m[1] };
    return null;
  }
  function kivag(sorok, k, veg) {
    veg = veg == null ? sorok.length : veg;
    const sajat = jeloles(sorok[k]);
    if (!sajat) return { veg: k + 1, megallt: null };
    let elozo = sajat.betu;
    for (let n = k + 1; n < veg; n++) {
      const j = jeloles(sorok[n]);
      if (!j) continue;
      let szint = j.szint;
      if (j.betu) {
        if (DIGRAF.includes(j.betu) && elozo && elozo.length === 2 && elozo[0] === j.betu[0] && !DIGRAF.includes(elozo)) szint = 102;
        elozo = j.betu;
      }
      if (szint <= sajat.szint) return { veg: n, megallt: j.jel };
    }
    return { veg, megallt: null };
  }
  const lapoz = (t, opc) => {
    const tol = opc.tol || 0, max = opc.max || 6000;
    return { hossz: t.length, tol, kovetkezo: tol + max < t.length ? tol + max : null, szoveg: t.slice(tol, tol + max) };
  };

  async function olvas(id, opc) {
    opc = opc || {};
    if (!stabilUrl()) await idoallapotok();
    const f = fej();
    if (f.hiba) return f;
    const ki = { cim: f.cim, idoallapot: f.idoallapot, allapot: f.allapot, dokumentum: f.dokumentum, horgony: id };
    const db = document.querySelectorAll('[id="' + id.replace(/"/g, '\\"') + '"]').length;
    if (db > 1) ki.figyelem = 'ez a horgony ' + db + '-szor szerepel az oldalon (az első példányt olvasod); olvasd inkább a befoglaló egységet';
    const e = await biztosit(id);
    if (typeof e === 'string') return Object.assign(ki, e === KEVERT ? { talalt: false, hiba: e } : { talalt: false, ok: e });
    const [mind, i, j] = e;
    let t;
    if (SZERK.test(id)) t = szoveg(mind[i], mind[j]);
    else {
      const sorok = szoveg(mind[i], mind[j]).split('\n');
      if (jeloles(sorok[0])) {
        const kv = kivag(sorok, 0);
        t = sorok.slice(0, kv.veg).join('\n');
        ki.alpontokkal = true;
        ki.megallt = kv.megallt || 'az egység vége';
      } else t = szoveg(mind[i], mind[i + 1]);
    }
    return Object.assign(ki, { talalt: !!t, link: f.link + '#' + id, stabilLink: f.stabilLink }, lapoz(t, opc));
  }

  async function pont(mell, jel, alpont, opc) {
    if (alpont && typeof alpont === 'object') { opc = alpont; alpont = null; }
    opc = opc || {};
    if (!stabilUrl()) await idoallapotok();
    const f = fej();
    if (f.hiba) return f;
    const norm = s => { s = String(s).trim(); return /^\d/.test(s) ? s.replace(/\.?$/, '.') : s.replace(/\)?$/, ')'); };
    const ki = { cim: f.cim, idoallapot: f.idoallapot, allapot: f.allapot, dokumentum: f.dokumentum,
                 melleklet: mell, pont: norm(jel) + (alpont ? ' ' + norm(alpont) : '') };
    if (!MELL.test(mell || '')) return Object.assign(ki, { talalt: false, ok: 'az első paraméter melléklet horgonya legyen, például ME1' });
    const e = await biztosit(mell);
    if (typeof e === 'string') return Object.assign(ki, e === KEVERT ? { talalt: false, hiba: e } : { talalt: false, ok: e });
    const [mind, i, j] = e;
    const sorok = szoveg(mind[i], mind[j]).split('\n');
    const helyek = [];
    sorok.forEach((s, k) => { const x = jeloles(s); if (x && x.jel === norm(jel)) helyek.push(k); });
    if (!helyek.length) return Object.assign(ki, { talalt: false, ok: 'nincs ilyen jelölésű pont ebben a mellékletben, ebben az időállapotban' });
    if (helyek.length > 1) ki.figyelem = 'ez a jelölés ' + helyek.length + '-szer áll sor elején a mellékletben (az elsőt olvasod)';
    let a = helyek[0];
    let kv = kivag(sorok, a);
    let b = kv.veg, megallt = kv.megallt;
    if (alpont) {
      let k2 = -1;
      for (let n = a + 1; n < b; n++) { const x = jeloles(sorok[n]); if (x && x.jel === norm(alpont)) { k2 = n; break; } }
      if (k2 < 0) return Object.assign(ki, { talalt: false, ok: 'a pontnak nincs ilyen jelölésű alpontja' });
      kv = kivag(sorok, k2, b);
      a = k2; megallt = kv.megallt || megallt; b = kv.veg;
    }
    const t = sorok.slice(a, b).join('\n');
    let hid = null;
    const eleje = sorok[a].slice(0, 120);
    for (let k = i + 1; k < j; k++) { if (szoveg(mind[k], mind[k + 1]).startsWith(eleje)) { hid = mind[k].id; break; } }
    return Object.assign(ki, { talalt: true, link: f.link + '#' + (hid || mell), linkPontos: !!hid, stabilLink: f.stabilLink,
                               megallt: megallt || 'a melléklet vége' }, lapoz(t, opc));
  }

  async function horgonyok(id, opc) {
    opc = opc || {};
    const e = await biztosit(id);
    if (typeof e === 'string') return e === KEVERT ? { horgony: id, talalt: false, hiba: e } : { horgony: id, talalt: false, ok: e };
    const [mind, i, j] = e;
    const lista = [];
    for (let k = i; k < j; k++) {
      if (!SZERK.test(mind[k].id)) continue;
      let n = k + 1; while (n < j && !SZERK.test(mind[n].id)) n++;
      lista.push({ horgony: mind[k].id, eleje: szoveg(mind[k], mind[n]).slice(0, opc.hossz || 90) });
    }
    return { horgony: id, db: lista.length, lista: lista.slice(opc.tol || 0, (opc.tol || 0) + (opc.max || 80)) };
  }

  async function keres(minta, opc) {
    opc = opc || {};
    const f = fej();
    if (f.hiba) return f;
    await tolt();
    if (document.querySelector('#jogszab .pH')) return { talalt: false, ok: 'a jogszabály nem töltődött be teljesen' };
    if (ep()) return ep();
    const re = new RegExp(minta, 'i');
    const mind = horgonyok_();
    const talalatok = [];
    let ossz = 0, szerk = null;
    for (let k = 0; k < mind.length; k++) {
      if (SZERK.test(mind[k].id)) szerk = mind[k].id;
      const t = szoveg(mind[k], mind[k + 1]);
      const m = re.exec(t);
      if (!m) continue;
      ossz++;
      if (talalatok.length < (opc.max || 25))
        talalatok.push({ horgony: szerk, hely: mind[k].id, reszlet: t.slice(Math.max(0, m.index - 120), m.index + m[0].length + 120) });
    }
    return { cim: f.cim, idoallapot: f.idoallapot, minta, osszesTalalat: ossz, talalatok };
  }

  async function idoallapotok(datum, opc) {
    opc = opc || {};
    const gomb = document.querySelector('button.changeVersion');
    if (!gomb) return { hiba: 'nincs időállapot-választó (a jogszabálynak egyetlen időállapota van, vagy az oldal megváltozott)', megjelenitett: fej() };
    let w = document.getElementById('versionWindow');
    let nyitottam = false;
    if (!w || !w.querySelector('a')) {
      gomb.click(); nyitottam = true;
      for (let k = 0; k < 10; k++) { await varj(500); w = document.getElementById('versionWindow'); if (w && w.querySelector('a')) break; }
    }
    if (!w || !w.querySelector('a')) return { hiba: 'az időállapot-lista nem nyílt meg' };
    const alap = alapUrl();
    let adat = [];
    try { adat = JSON.parse(window.versionChooser.versionAjax.responseText).data || []; } catch (e) {}
    const d = s => { const m = /(\d{4})\. (\d{2})\. (\d{2})\./.exec(s || ''); return m ? m[1] + '-' + m[2] + '-' + m[3] : null; };
    const sorok = [...w.querySelectorAll('a')];
    const lista = sorok.map(a => {
      const [k, v] = a.textContent.split('\u2013');
      const megj = a.classList.contains('disabled');
      let ver = a.getAttribute('data-version');
      if (!ver) { const x = adat.find(y => (y.comingIntoForce || '').slice(0, 10) === d(k)); if (x && x.version != null) ver = String(x.version); }
      if (megj && ver) megjVerzio = ver;
      return { idoszak: tisztit(a.textContent), kezdete: d(k), vege: d(v), verzio: ver,
               megjelenitett: megj, link: ver ? alap + '.' + ver : (megj ? location.origin + location.pathname : null) };
    });
    if (nyitottam) gomb.click();
    const most = new Date(), ket = n => String(n).padStart(2, '0');
    const ma = most.getFullYear() + '-' + ket(most.getMonth() + 1) + '-' + ket(most.getDate());
    const fed = x => lista.find(l => l.kezdete && l.kezdete <= x && (!l.vege || x <= l.vege)) || null;
    const ki = { cim: fej().cim, db: lista.length, ma, maHatalyos: fed(ma),
                 kovetkezo: lista.filter(l => l.kezdete > ma).sort((a, b) => a.kezdete < b.kezdete ? -1 : 1)[0] || null,
                 megjegyzes: 'a verziószámok nincsenek dátumsorrendben; a verziószám nélküli cím (' + alap + ') mindig a ma hatályos szöveget mutatja, ezért hivatkozásban a verziószámos linket használd' };
    if (datum) { ki.datum = datum; ki.lefedi = fed(datum); if (!ki.lefedi) ki.figyelem = 'erre a dátumra nincs időállapot az njt-n (2010 előtti, vagy a jogszabály akkor nem volt hatályos)'; }
    else ki.lista = lista.slice(opc.tol || 0, (opc.tol || 0) + (opc.max || 15));
    return ki;
  }

  const helyNev = h => Array.isArray(h) ? h.join(' ') : h;
  async function teljes(h) {
    const r = Array.isArray(h) ? await pont(h[0], h[1], h[2] || null, { max: 1e7 }) : await olvas(h, { max: 1e7 });
    return r && r.talalt ? r : null;
  }

  async function ment(helyek, nev) {
    if (fej().hiba) return fej();
    if (!Array.isArray(helyek) || !helyek.length) return { hiba: "adj meg listát, például njt.ment(['SZ72', 'SZ8@BE1', ['ME1', '9.2.']])" };
    const tetelek = [], hianyzik = [], szamozott = [];
    for (const h of helyek) {
      const r = await teljes(h);
      if (!r) { hianyzik.push(helyNev(h)); continue; }
      tetelek.push({ hely: h, szoveg: r.szoveg });
      if (!Array.isArray(h) && !SZERK.test(h)) szamozott.push(h);
    }
    const f = fej();
    if (ep()) return ep();
    try { sessionStorage.setItem(MENTES + (nev || 'alap'), JSON.stringify({ alap: alapUrl(), idoallapot: f.idoallapot, link: f.link, tetelek })); }
    catch (e) { return { hiba: 'a mentés nem sikerült (sessionStorage): ' + e.message }; }
    const ki = { mentve: tetelek.length, nev: nev || 'alap', idoallapot: f.idoallapot, link: f.link, hianyzik };
    if (szamozott.length) ki.figyelem = 'számozott horgony (' + szamozott.join(', ') + ") másik időállapotban más pontra mutathat; mellékleti pontot így adj meg: ['ME1', '9.2.']";
    return ki;
  }

  async function hasonlit(nev) {
    if (fej().hiba) return fej();
    let adat = null;
    try { adat = JSON.parse(sessionStorage.getItem(MENTES + (nev || 'alap'))); } catch (e) {}
    if (!adat) return { hiba: 'nincs mentett szöveg ezen a néven; előbb a másik időállapot oldalán futtasd: njt.ment([...])' };
    if (adat.alap !== alapUrl()) return { hiba: 'a mentett szöveg másik jogszabályból való: ' + adat.alap };
    const azonos = [], elter = [], hianyzik = [];
    for (const t of adat.tetelek) {
      const n = helyNev(t.hely);
      const r = await teljes(t.hely);
      if (!r) { hianyzik.push(n); continue; }
      const x = t.szoveg, y = r.szoveg;
      if (x === y) { azonos.push(n); continue; }
      let a = 0; while (a < x.length && a < y.length && x[a] === y[a]) a++;
      let b = 0; while (b < x.length - a && b < y.length - a && x[x.length - 1 - b] === y[y.length - 1 - b]) b++;
      const resz = s => s.slice(Math.max(0, a - 150), s.length - b + 100).slice(0, 1500);
      elter.push({ hely: n, elsoElteres: a, hosszMentett: x.length, hosszItt: y.length, mentett: resz(x), itt: resz(y), linkItt: r.link });
    }
    const f = fej();
    if (ep()) return ep();
    const ki = { mentett: { idoallapot: adat.idoallapot, link: adat.link }, itt: { idoallapot: f.idoallapot, link: f.link }, azonos, elter, hianyzik,
                 megjegyzes: 'azonos: a két időállapotban betűre egyező egységek. elter: az első és az utolsó eltérés közötti szakasz eleje (legfeljebb 1500 karakter); idézet előtt olvasd el az egységet mindkét időállapotban. hianyzik: ebben az időállapotban nem található.' };
    if (adat.link === f.link) ki.figyelem = 'ugyanazt az időállapotot hasonlítod önmagához; navigálj a másik időállapotra';
    return ki;
  }

  try { sessionStorage.setItem('njt-olvaso', '(' + njtBetolt.toString() + ')()'); } catch (e) {}
  window.njt = { VERZIO, fej, olvas, pont, horgonyok, keres, idoallapotok, ment, hasonlit };
  return 'njt-olvaso ' + VERZIO + ' betöltve';
})();
