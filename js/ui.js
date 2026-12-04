/* ui.js — Helper antarmuka: ikon, format tanggal, toast, modal, kontrol status, grafik, cetak. */
const HARI = ['Ahad', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ikon = (n, c) => `<svg class="i ${c || ''}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const $ = (s, el) => (el || document).querySelector(s);
const $$ = (s, el) => Array.from((el || document).querySelectorAll(s));

function tglObj(t) { const p = t.split('-').map(Number); return new Date(Date.UTC(p[0], p[1] - 1, p[2])); }
function namaHari(t) { return HARI[tglObj(t).getUTCDay()]; }
function tglIndo(t, opsi) {
  if (!t) return '-';
  const p = t.split('-').map(Number), s = p[2] + ' ' + BULAN[p[1] - 1] + ' ' + p[0];
  return opsi === 'tanpaHari' ? s : namaHari(t) + ', ' + s;
}
function tglPendek(t) { const p = t.split('-').map(Number); return p[2] + ' ' + BLN[p[1] - 1]; }
function bulanIndo(b) { const p = b.split('-').map(Number); return BULAN[p[1] - 1] + ' ' + p[0]; }
function geserTgl(t, n) { const d = tglObj(t); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function geserBulan(b, n) { const p = b.split('-').map(Number); const d = new Date(Date.UTC(p[0], p[1] - 1 + n, 1)); return d.toISOString().slice(0, 7); }
function hariIniLokal() { const d = new Date(Date.now() + 7 * 3600e3); return d.toISOString().slice(0, 10); }
function inisial(n) { return String(n || '?').replace(/[^A-Za-z ]/g, '').split(' ').filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase() || '?'; }

// ---------- Toast ----------
function toast(pesan, jenis) {
  const el = document.createElement('div');
  el.className = 'toast ' + (jenis || 'ok');
  el.innerHTML = ikon(jenis === 'galat' ? 'awas' : jenis === 'info' ? 'info' : 'cek') + '<span>' + esc(pesan) + '</span>';
  $('#toast').appendChild(el);
  setTimeout(() => el.remove(), jenis === 'galat' ? 6000 : 3500);
}

// ---------- Modal ----------
function modal(o) {
  const d = document.createElement('dialog');
  d.className = 'modal';
  d.innerHTML = `<div class="modal-k"><h3>${esc(o.judul)}</h3><button class="btn hantu ikon" style="margin-left:auto" data-tutup aria-label="Tutup">${ikon('x')}</button></div>
    <form class="modal-i" method="dialog" novalidate>${o.isi || ''}</form>
    <div class="modal-b">${(o.tombol || []).map((t, i) => `<button class="btn ${t.kelas || ''}" data-i="${i}">${t.label}</button>`).join('')}</div>`;
  document.body.appendChild(d);
  const tutup = () => { d.close(); d.remove(); };
  d.addEventListener('close', () => d.remove());
  $$('[data-tutup]', d).forEach((b) => (b.onclick = tutup));
  $$('.modal-b [data-i]', d).forEach((b) => {
    b.onclick = async () => {
      const t = o.tombol[+b.dataset.i];
      if (!t.aksi) return tutup();
      const lanjut = await sibuk(b, () => t.aksi(d, nilaiForm($('form', d))));
      if (lanjut !== false) tutup();
    };
  });
  $('form', d).addEventListener('submit', (e) => { e.preventDefault(); const u = $('.modal-b .utama', d); if (u) u.click(); });
  d.showModal();
  if (o.saatBuka) o.saatBuka(d);
  return d;
}
function nilaiForm(f) {
  const o = {};
  $$('[name]', f).forEach((el) => {
    if (el.type === 'checkbox') { if (!o[el.name]) o[el.name] = []; if (el.checked) o[el.name].push(el.value); }
    else if (el.type === 'radio') { if (el.checked) o[el.name] = el.value; }
    else o[el.name] = el.value.trim();
  });
  return o;
}
function konfirmasi(judul, pesan, label, kelas) {
  return new Promise((res) => {
    let ok = false;
    const d = modal({ judul, isi: `<p style="margin:0">${pesan}</p>`, tombol: [{ label: 'Batal' }, { label: label || 'Ya, lanjutkan', kelas: kelas || 'utama', aksi: () => { ok = true; } }] });
    d.addEventListener('close', () => res(ok));
  });
}
// Jalankan aksi dengan tombol bertanda sibuk; galat tampil sebagai toast.
async function sibuk(btn, fn) {
  if (btn.disabled) return false;
  const asli = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = '<span class="putar"></span> ' + (btn.dataset.sibuk || 'Menyimpan…');
  try { return await fn(); }
  catch (e) { toast(e.message, 'galat'); return false; }
  finally { btn.disabled = false; btn.innerHTML = asli; }
}

// ---------- Kontrol ----------
function seg(nama, opsi, nilai, kelas) {
  return `<div class="seg ${kelas || ''}" data-seg="${esc(nama)}" role="radiogroup">${opsi.map((o) => {
    const v = typeof o === 'string' ? o : o.v, l = typeof o === 'string' ? o : o.l;
    return `<button type="button" role="radio" aria-checked="${v === nilai}" data-v="${esc(v)}" class="${v === nilai ? 'on' : ''}">${esc(l)}</button>`;
  }).join('')}</div>`;
}
// Satu pendengar global untuk semua kontrol tersegmen.
document.addEventListener('click', (e) => {
  const b = e.target.closest('.seg button');
  if (!b) return;
  const s = b.parentElement;
  $$('button', s).forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-checked', x === b); });
  s.dispatchEvent(new CustomEvent('ganti', { bubbles: true, detail: { nama: s.dataset.seg, nilai: b.dataset.v } }));
});
function pil(teks, kelas) { return `<span class="pil ${esc(kelas || teks)}">${esc(teks)}</span>`; }
function kosong(ik, judul, teks, cta) { return `<div class="kosong">${ikon(ik)}<b>${esc(judul)}</b><div>${teks || ''}</div>${cta ? '<div class="mt">' + cta + '</div>' : ''}</div>`; }
function skel(n, tinggi) { return Array.from({ length: n || 3 }, () => `<div class="skel" style="height:${tinggi || 56}px;margin-bottom:10px"></div>`).join(''); }
function opsiSelect(list, nilai, kosongLabel) {
  return (kosongLabel !== undefined ? `<option value="">${esc(kosongLabel)}</option>` : '') +
    list.map((o) => { const v = typeof o === 'object' ? o.v : o, l = typeof o === 'object' ? o.l : o; return `<option value="${esc(v)}" ${String(v) === String(nilai) ? 'selected' : ''}>${esc(l)}</option>`; }).join('');
}
function pilihBulan(nama, nilai) {
  return `<div class="baris"><button class="btn ikon" type="button" data-bulan-geser="-1" aria-label="Bulan sebelumnya">${ikon('kiri')}</button>
    <input class="in" type="month" name="${nama}" value="${nilai}" style="width:auto">
    <button class="btn ikon" type="button" data-bulan-geser="1" aria-label="Bulan berikutnya">${ikon('kanan')}</button></div>`;
}
function pilihTanggal(nilai, maks) {
  return `<div class="baris"><button class="btn ikon" type="button" data-tgl-geser="-1" aria-label="Hari sebelumnya">${ikon('kiri')}</button>
    <input class="in" type="date" name="tanggal" value="${nilai}" ${maks ? 'max="' + maks + '"' : ''} style="width:auto">
    <button class="btn ikon" type="button" data-tgl-geser="1" aria-label="Hari berikutnya">${ikon('kanan')}</button></div>`;
}
// Pasang tombol geser tanggal/bulan di dalam elemen.
function pasangGeser(el, onGanti) {
  $$('[data-tgl-geser]', el).forEach((b) => (b.onclick = () => { const i = $('input[type=date]', el); const n = geserTgl(i.value, +b.dataset.tglGeser); if (i.max && n > i.max) return; i.value = n; onGanti(n); }));
  $$('[data-bulan-geser]', el).forEach((b) => (b.onclick = () => { const i = $('input[type=month]', el); i.value = geserBulan(i.value, +b.dataset.bulanGeser); onGanti(i.value); }));
  $$('input[type=date],input[type=month]', el).forEach((i) => (i.onchange = () => i.value && onGanti(i.value)));
}

// ---------- Grafik SVG ringan ----------
function grafikBatang(data, o) {
  o = o || {};
  const W = 560, H = 220, kiri = 34, bawah = 26, atas = 14, lebar = (W - kiri - 8) / data.length;
  let s = `<svg class="grafik" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.label || 'grafik')}">`;
  [0, 25, 50, 75, 100].forEach((v) => { const y = atas + (H - atas - bawah) * (1 - v / 100); s += `<line x1="${kiri}" x2="${W}" y1="${y}" y2="${y}" stroke="#E4ECE7"/><text x="${kiri - 6}" y="${y + 4}" text-anchor="end">${v}</text>`; });
  if (o.target) { const y = atas + (H - atas - bawah) * (1 - o.target / 100); s += `<line x1="${kiri}" x2="${W}" y1="${y}" y2="${y}" stroke="#D4A017" stroke-dasharray="5 4"/>`; }
  data.forEach((d, i) => {
    const x = kiri + i * lebar + lebar * 0.2, w = lebar * 0.6;
    if (d.persen != null) { const h = (H - atas - bawah) * d.persen / 100; s += `<rect x="${x}" y="${H - bawah - h}" width="${w}" height="${h}" rx="4" fill="${o.warna || '#0F5132'}"><title>${esc(d.label)}: ${d.persen}%</title></rect><text x="${x + w / 2}" y="${H - bawah - h - 4}" text-anchor="middle" style="font-size:10px;fill:#0F5132">${d.persen}</text>`; }
    else s += `<rect x="${x}" y="${H - bawah - 3}" width="${w}" height="3" rx="1.5" fill="#E4ECE7"/>`;
    s += `<text x="${x + w / 2}" y="${H - 8}" text-anchor="middle">${esc(d.label)}</text>`;
  });
  return s + '</svg>';
}
function grafikGaris(data, o) {
  o = o || {};
  const W = 560, H = 220, kiri = 34, bawah = 26, atas = 14, langkah = (W - kiri - 20) / Math.max(data.length - 1, 1);
  const y = (v) => atas + (H - atas - bawah) * (1 - v / 100);
  let s = `<svg class="grafik" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.label || 'grafik')}">`;
  [0, 25, 50, 75, 100].forEach((v) => { s += `<line x1="${kiri}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="#E4ECE7"/><text x="${kiri - 6}" y="${y(v) + 4}" text-anchor="end">${v}</text>`; });
  const titik = data.map((d, i) => ({ x: kiri + 10 + i * langkah, v: d.persen, l: d.label }));
  const ada = titik.filter((t) => t.v != null);
  if (ada.length) {
    const garis = ada.map((t) => t.x + ',' + y(t.v)).join(' ');
    s += `<polygon points="${ada[0].x},${H - bawah} ${garis} ${ada[ada.length - 1].x},${H - bawah}" fill="rgba(31,138,87,.12)"/>`;
    s += `<polyline points="${garis}" fill="none" stroke="#1F8A57" stroke-width="2.5"/>`;
    ada.forEach((t) => { s += `<circle cx="${t.x}" cy="${y(t.v)}" r="4" fill="#fff" stroke="#0F5132" stroke-width="2"><title>${esc(t.l)}: ${t.v}%</title></circle>`; });
  }
  titik.forEach((t) => { s += `<text x="${t.x}" y="${H - 8}" text-anchor="middle">${esc(t.l)}</text>`; });
  return s + '</svg>';
}

// ---------- Cetak / PDF ----------
async function cetak(o) {
  const set = (App.boot && App.boot.pengaturan) || {};
  const tpq = o.kop === 'tpq';
  const logo = tpq ? '' : await App.logoData();
  const kota = set.KOTA || 'Surabaya';
  $('#cetak').innerHTML = `<style>@page { size: A4 ${o.lanskap ? 'landscape' : 'portrait'}; margin: 12mm; }</style>
    <div class="kop">${logo ? `<img src="${logo}" alt="">` : ''}<div><h1>${esc(tpq ? set.NAMA_TPQ : set.NAMA_MADRASAH || 'MI Miftahul Ulum Semampir')}</h1><p>${esc(tpq ? set.ALAMAT_TPQ : set.ALAMAT || '')}</p><p>Tahun Pelajaran ${esc(set.TAHUN_AJARAN || '')}</p></div></div>
    <h2>${esc(o.judul)}</h2><p class="periode">${esc(o.periode || '')}</p>${o.isi}
    <div class="ttd"><div>${esc(kota)}, ${tglIndo(hariIniLokal(), 'tanpaHari')}<br>${tpq ? 'Kepala TPQ' : 'Kepala Madrasah'}<div class="ruang"></div><b><u>${esc((tpq ? set.KEPALA_TPQ : set.KEPALA_MADRASAH) || '')}</u></b>${!tpq && set.NIP_KEPALA ? '<br>NIP. ' + esc(set.NIP_KEPALA) : ''}</div></div>`;
  document.title = o.judul + ' — ' + (o.periode || '');
  setTimeout(() => { window.print(); document.title = 'Absensi Terpadu — MI Miftahul Ulum Semampir'; }, 150);
}

// ---------- Berkas ----------
function bacaBerkas(file) {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.onerror = () => rej(new Error('Berkas tidak dapat dibaca.')); r.readAsDataURL(file); });
}
// Perkecil foto di HP sebelum dikirim (maks. 1600 px, JPEG ±80%) agar unggah cepat.
async function kompresFoto(file) {
  const url = await bacaBerkas(file);
  const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Gambar tidak dapat dibuka.')); i.src = url; });
  const skala = Math.min(1, 1600 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.round(img.width * skala); c.height = Math.round(img.height * skala);
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.8);
}
function bukaBase64(nama, mime, b64) {
  const bin = atob(b64), arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  const url = URL.createObjectURL(new Blob([arr], { type: mime }));
  const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener';
  if (!/^(image|application\/pdf)/.test(mime)) a.download = nama;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms || 250); }; };
