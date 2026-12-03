/* api.js — Komunikasi ke Google Apps Script (fetch + JSON), cache lokal SWR, anti-dobel, coba ulang. */
const API = (() => {
  const NS = 'absen:v1:';
  let token = localStorage.getItem(NS + 'token') || '';
  let uid = localStorage.getItem(NS + 'uid') || '';
  const inflight = {};
  let epoch = 0;
  const k = (x) => NS + uid + ':' + x;

  const Store = {
    get(x) { try { const v = localStorage.getItem(k(x)); return v ? JSON.parse(v) : null; } catch (e) { return null; } },
    set(x, d) {
      try { localStorage.setItem(k(x), JSON.stringify({ t: Date.now(), d })); }
      catch (e) { Store.bersih(); try { localStorage.setItem(k(x), JSON.stringify({ t: Date.now(), d })); } catch (e2) { } }
    },
    hapus(x) { localStorage.removeItem(k(x)); },
    bersih() { Object.keys(localStorage).filter((x) => x.indexOf(NS + uid + ':') === 0).forEach((x) => localStorage.removeItem(x)); }
  };
  const reqId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
  const jeda = (ms) => new Promise((r) => setTimeout(r, ms));

  async function kirim(action, data, opts) {
    opts = opts || {};
    const url = (window.APP_CONFIG || {}).GAS_URL || '';
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/.test(url) || url.indexOf('XXXX') > -1)
      throw new Error('Alamat server belum diisi. Buka js/config.js lalu tempel URL /exec Apps Script.');
    const body = JSON.stringify({ action, data: data || {}, token, reqId: opts.reqId });
    const maks = opts.write ? (opts.reqId ? 3 : 1) : 3;
    let galat = null;
    for (let i = 0; i < maks; i++) {
      const ctl = new AbortController();
      const tm = setTimeout(() => ctl.abort(), opts.write ? 90000 : 30000);
      try {
        const t0 = performance.now();
        const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body, redirect: 'follow', signal: ctl.signal });
        clearTimeout(tm);
        if (!res.ok) throw new Error('Server ' + res.status);
        const j = await res.json();
        API.terakhir = { action, total: Math.round(performance.now() - t0), server: j.ms };
        if (j.auth === false) { const e = new Error(j.message); e.auth = true; throw e; }
        return j;
      } catch (e) {
        clearTimeout(tm);
        galat = e;
        if (e.auth) { if (API.onAuthGagal) API.onAuthGagal(e.message); throw e; }
        if (i < maks - 1) await jeda(700 * (i + 1));
      }
    }
    if (galat && galat.name === 'AbortError') throw new Error('Server terlalu lama merespons. Periksa sinyal lalu coba lagi.');
    throw new Error(navigator.onLine === false ? 'Tidak ada koneksi internet.' : 'Gagal terhubung ke server. Coba lagi.');
  }

  // Baca data. opts.cache = kunci simpanan lokal (tampil instan), opts.ttl = umur segar (ms),
  // opts.onSegar(data) dipanggil bila data server berbeda dari simpanan.
  function baca(action, data, opts) {
    opts = opts || {};
    data = data || {};
    const fk = epoch + '|' + action + '|' + JSON.stringify(data);
    const jalan = () => {
      if (inflight[fk]) return inflight[fk];
      const p = kirim(action, data).then((j) => { if (!j.success) throw new Error(j.message); if (opts.cache) Store.set(opts.cache, j.data); return j.data; });
      inflight[fk] = p;
      p.then(() => delete inflight[fk], () => delete inflight[fk]);
      return p;
    };
    if (opts.cache) {
      const c = Store.get(opts.cache);
      if (c) {
        if (Date.now() - c.t > (opts.ttl === undefined ? 60000 : opts.ttl)) {
          jalan().then((d) => { if (opts.onSegar && JSON.stringify(d) !== JSON.stringify(c.d)) opts.onSegar(d); }).catch(() => { });
        }
        return Promise.resolve(c.d);
      }
    }
    return jalan();
  }
  async function tulis(action, data) {
    epoch++;
    const j = await kirim(action, data, { write: true, reqId: reqId() });
    if (!j.success) throw new Error(j.message);
    return j;
  }
  async function masuk(username, sandi) {
    const j = await kirim('login', { username, sandi });
    if (!j.success) throw new Error(j.message);
    token = j.data.token; uid = j.data.boot.user.id;
    localStorage.setItem(NS + 'token', token); localStorage.setItem(NS + 'uid', uid);
    Store.set('boot', j.data.boot);
    return j.data.boot;
  }
  function gantiToken(t) { token = t; localStorage.setItem(NS + 'token', t); }
  function keluar() { Store.bersih(); token = ''; uid = ''; localStorage.removeItem(NS + 'token'); localStorage.removeItem(NS + 'uid'); }
  return { baca, tulis, masuk, keluar, gantiToken, Store, adaSesi: () => !!token, terakhir: null, onAuthGagal: null };
})();
