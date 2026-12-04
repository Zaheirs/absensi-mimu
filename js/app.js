/* app.js — Inti aplikasi: masuk, menu per peran, router halaman (SPA), beranda, profil. */
const PERAN = { operator: 'Operator', tu: 'Tata Usaha', pj: 'Guru PJ', walikelas: 'Walikelas', kepsek: 'Kepala Sekolah', admintpq: 'Admin TPQ', kepalatpq: 'Kepala TPQ' };
const MENU = [
  { id: 'beranda', label: 'Beranda', ikon: 'home', peran: ['operator', 'tu', 'pj', 'walikelas'] },
  { id: 'dashboard', label: 'Dashboard Kepala', ikon: 'grafik', peran: ['operator', 'kepsek'] },
  { grup: 'Absensi' },
  { id: 'kbm', label: 'Absen Guru KBM', ikon: 'guru', peran: ['operator', 'tu'] },
  { id: 'exkul', label: 'Absen Guru Exkul', ikon: 'exkul', peran: ['operator', 'tu'] },
  { id: 'siswa', label: 'Absen Siswa', ikon: 'siswa', peran: ['operator', 'walikelas'] },
  { id: 'kegiatan', label: 'Kegiatan & Istighosah', ikon: 'bulan', peran: ['operator', 'pj', 'kepsek'] },
  { grup: 'Laporan' },
  { id: 'rekap-kbm', label: 'Rekap Bulanan KBM', ikon: 'tabel', peran: ['operator', 'tu', 'kepsek'] },
  { id: 'rekap', label: 'Pusat Rekap & Cetak', ikon: 'cetak', peran: ['operator', 'tu', 'pj', 'walikelas', 'kepsek'] },
  { grup: 'Pengelolaan' },
  { id: 'data', label: 'Data Induk', ikon: 'data', peran: ['operator'] },
  { id: 'akun', label: 'Akun Pengguna', ikon: 'kunci', peran: ['operator'] },
  { id: 'pengaturan', label: 'Hari Khusus & Pengaturan', ikon: 'atur', peran: ['operator'] },
  { id: 'log', label: 'Log & Notifikasi', ikon: 'log', peran: ['operator'] },
  { grup: 'TPQ KH. Sarbuyan' },
  { id: 'tpq', label: 'Absen Ustadz TPQ', ikon: 'buku', peran: ['operator', 'admintpq', 'kepalatpq'] },
  { id: 'tpq-rekap', label: 'Rekap TPQ', ikon: 'tabel', peran: ['operator', 'admintpq', 'kepalatpq'] },
  { id: 'tpq-data', label: 'Data TPQ', ikon: 'data', peran: ['operator', 'kepalatpq'] }
];
const TAB_UTAMA = { operator: ['beranda', 'kbm', 'siswa', 'rekap-kbm'], tu: ['beranda', 'kbm', 'exkul', 'rekap-kbm'], walikelas: ['beranda', 'siswa', 'rekap'], pj: ['beranda', 'kegiatan', 'rekap'], kepsek: ['dashboard', 'rekap-kbm', 'rekap'], admintpq: ['tpq', 'tpq-rekap'], kepalatpq: ['tpq', 'tpq-rekap', 'tpq-data'] };
const HAL = {};

const App = {
  boot: null, user: null, aktif: null, wadah: {}, pasangPwa: null,
  punya(...r) { return !!this.user && this.user.peran.some((p) => r.includes(p)); },
  bolehHal(id) { const m = MENU.find((x) => x.id === id); return !m || this.punya(...m.peran); },
  hariIni() { return (this.boot && this.boot.hariIni) || hariIniLokal(); },
  guru(kode) { return ((this.boot && this.boot.guru) || []).find((g) => g.kode === kode); },
  guruAktif() { return ((this.boot && this.boot.guru) || []).filter((g) => String(g.aktif).toUpperCase() !== 'TIDAK'); },
  kelas() { return (this.boot && this.boot.kelas) || []; },
  setBoot(b) {
    this.boot = b; this.user = b.user;
    $('#sideNama').textContent = b.user.nama;
    $('#sidePeran').textContent = b.user.peran.map((p) => PERAN[p]).join(' · ') + (b.user.kelas ? ' (Kelas ' + b.user.kelas + ')' : '');
    $('#avatar').textContent = inisial(b.user.nama);
    $('#chipTa').textContent = 'T.A. ' + (b.pengaturan.TAHUN_AJARAN || '');
    const st = b.beranda && b.beranda.statusHari, ch = $('#chipHari');
    if (b.beranda && !b.beranda.libur && this.punya('operator', 'tu', 'kepsek')) { ch.hidden = false; ch.className = 'chip-hari pil ' + st; ch.textContent = 'Hari ini: KBM ' + st; }
    else ch.hidden = true;
    this.menu();
    this.pasangLogo();
  },
  menu() {
    let html = '';
    MENU.forEach((m) => {
      if (m.grup) { html += `<div class="grup">${m.grup}</div>`; return; }
      if (this.punya(...m.peran)) html += `<a href="#/${m.id}" data-id="${m.id}">${ikon(m.ikon)}<span>${m.label}</span></a>`;
    });
    $('#nav').innerHTML = html.replace(/(<div class="grup">[^<]*<\/div>)(?=<div class="grup">|$)/g, '');
    const utama = (TAB_UTAMA[this.user.peran.includes('operator') ? 'operator' : this.user.peran[0]] || ['beranda']).filter((id) => this.bolehHal(id));
    $('#tabbar').innerHTML = utama.map((id) => { const m = MENU.find((x) => x.id === id); return `<a href="#/${id}" data-id="${id}">${ikon(m.ikon)}<span>${m.label.replace('Absen ', '').replace('Rekap Bulanan KBM', 'Rekap KBM').replace('Pusat Rekap & Cetak', 'Cetak').replace('Kegiatan & Istighosah', 'Kegiatan').replace('Dashboard Kepala', 'Dashboard')}</span></a>`; }).join('')
      + `<button type="button" id="tabMenu">${ikon('menu')}<span>Menu</span></button>`;
    $('#tabMenu').onclick = () => document.body.classList.add('menu-buka');
    this.tandaiMenu();
  },
  tandaiMenu() { const id = (this.aktif || '').split('/')[0]; $$('#nav a, #tabbar a').forEach((a) => a.classList.toggle('on', a.dataset.id === id)); },
  async logoData() {
    const id = this.boot && this.boot.pengaturan.KOP_LOGO_ID;
    if (!id) return '';
    const c = API.Store.get('logo_' + id);
    if (c) return c.d;
    try { const f = await API.baca('berkasAmbil', { id }); const url = 'data:' + f.mime + ';base64,' + f.data; API.Store.set('logo_' + id, url); return url; } catch (e) { return ''; }
  },
  async pasangLogo() {
    const url = await this.logoData();
    if (url) { $('#brandLogo').innerHTML = `<img src="${url}" alt="Logo madrasah">`; }
  },
  // Muat ulang data awal di latar belakang (tanpa menghalangi layar).
  segarBoot(paksa) {
    return API.baca('boot', {}, { cache: 'boot', ttl: paksa ? 0 : 30000, onSegar: (b) => { this.setBoot(b); this.ulangHal(); } });
  },
  // Ambil data awal terbaru dari server (dipakai setelah mengubah data induk).
  async bootBaru() { const b = await API.baca('boot', {}); API.Store.set('boot', b); this.setBoot(b); return b; },
  ulangHal() { if (this.aktif) this.buka(this.aktif, true); },
  // ---------- Router ----------
  buka(rute, ulang) {
    const [id, ...sisa] = rute.split('/');
    const param = sisa.join('/');
    const h = HAL[id];
    if (!h || !this.bolehHal(id)) { location.hash = '#/' + this.halAwal(); return; }
    if (!ulang && this.aktif === rute && this.wadah[id] && !this.wadah[id].hidden) return;
    this.aktif = rute;
    Object.keys(this.wadah).forEach((k) => { this.wadah[k].hidden = k !== id; });
    let el = this.wadah[id];
    if (!el) { el = document.createElement('section'); el.className = 'halaman'; $('#konten').appendChild(el); this.wadah[id] = el; }
    el.hidden = false;
    $('#judulTop').textContent = h.judul;
    document.body.classList.remove('menu-buka');
    this.tandaiMenu();
    if (!ulang) window.scrollTo(0, 0);
    try { h.tampil(el, param, !!ulang); } catch (e) { console.error(e); el.innerHTML = kosong('awas', 'Halaman gagal dimuat', esc(e.message)); }
  },
  halAwal() { return this.punya('operator', 'tu', 'pj', 'walikelas') ? 'beranda' : this.punya('kepsek') ? 'dashboard' : 'tpq'; },
  rute() { const r = (location.hash || '').replace(/^#\/?/, ''); if (!r) { location.hash = '#/' + this.halAwal(); return; } this.buka(r); },
  // ---------- Masuk/keluar ----------
  tampilMasuk(pesan) {
    $('#muatAwal').hidden = true; $('#aplikasi').hidden = true; $('#layarMasuk').hidden = false;
    $('#versiMasuk').textContent = 'Absensi Terpadu v1.0';
    if (pesan) toast(pesan, 'info');
    setTimeout(() => $('#formMasuk [name=username]').focus(), 50);
  },
  mulai(boot) {
    this.setBoot(boot);
    $('#muatAwal').hidden = true; $('#layarMasuk').hidden = true; $('#aplikasi').hidden = false;
    this.rute();
  },
  keluar() {
    API.keluar(); this.boot = null; this.user = null; this.aktif = null;
    Object.values(this.wadah).forEach((w) => w.remove()); this.wadah = {};
    this.tampilMasuk('Anda sudah keluar.');
  }
};

// ---------- Inisialisasi ----------
document.addEventListener('DOMContentLoaded', async () => {
  API.onAuthGagal = (m) => { App.keluar(); toast(m || 'Sesi berakhir. Silakan masuk lagi.', 'info'); };
  $('#formMasuk').addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = nilaiForm(e.target);
    await sibuk($('#tombolMasuk'), async () => {
      const b = await API.masuk(f.username.toLowerCase(), f.sandi);
      e.target.reset(); App.mulai(b); toast('Selamat datang, ' + b.user.nama + '.');
    });
  });
  $('#tombolMasuk').dataset.sibuk = 'Memeriksa…';
  $('#lihatSandi').onclick = () => { const i = $('#formMasuk [name=sandi]'); i.type = i.type === 'password' ? 'text' : 'password'; };
  $('#tombolKeluar').onclick = async () => { if (await konfirmasi('Keluar dari aplikasi?', 'Data yang belum disimpan akan hilang.', 'Keluar', 'bahaya')) App.keluar(); };
  $('#bukaMenu').onclick = () => document.body.classList.add('menu-buka');
  document.addEventListener('click', (e) => { if (document.body.classList.contains('menu-buka') && !e.target.closest('.sidebar') && !e.target.closest('#bukaMenu') && !e.target.closest('#tabMenu')) document.body.classList.remove('menu-buka'); });
  $('#tombolSegar').onclick = async () => {
    const b = $('#tombolSegar'); b.disabled = true;
    try { await App.bootBaru(); Object.keys(localStorage).filter((x) => /:(kbm|siswa|exkul|keg|kegiatan|rekapGuru|dash|cari|beranda)/.test(x)).forEach((x) => localStorage.removeItem(x)); App.ulangHal(); toast('Data diperbarui.'); }
    catch (e) { toast(e.message, 'galat'); } finally { b.disabled = false; }
  };
  window.addEventListener('hashchange', () => App.user && App.rute());
  const net = () => { $('#offline').hidden = navigator.onLine; };
  window.addEventListener('online', net); window.addEventListener('offline', net); net();
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); App.pasangPwa = e; });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(() => { });

  if (!API.adaSesi()) return App.tampilMasuk();
  const c = API.Store.get('boot');
  if (c) { App.mulai(c.d); App.segarBoot(true).catch(() => { }); return; }
  try { App.mulai(await API.baca('boot', {}, { cache: 'boot' })); }
  catch (e) { App.tampilMasuk(e.auth ? 'Silakan masuk.' : e.message); }
});

// ================= BERANDA (W-02) =================
HAL.beranda = {
  judul: 'Beranda',
  tampil(el) {
    const gambar = (b) => {
      const u = App.user, r = b.beranda || {}, op = App.punya('operator'), tu = App.punya('operator', 'tu');
      const jamSekarang = new Date(Date.now() + 7 * 3600e3).toISOString().slice(11, 16);
      let kartu = '';
      if (tu) {
        const g = r.guru || {};
        const persen = g.terjadwal ? Math.round((g.tersimpan ? g.terjadwal : 0) / g.terjadwal * 100) : 0;
        kartu += `<a class="kartu stat" href="#/kbm" style="text-decoration:none;color:inherit">
          <div class="lbl">${ikon('guru')} Absen guru KBM hari ini</div>
          ${r.libur ? `<div class="ang" style="font-size:22px">Libur</div><div class="muted small">${esc(r.hariKhusus ? r.hariKhusus.keterangan : 'Tidak ada KBM')}</div>`
            : `<div class="ang">${g.tersimpan ? g.hadir : 0}<small>/ ${g.terjadwal} guru hadir</small></div>
          <div class="bar"><i style="width:${persen}%"></i></div>
          <div class="small ${g.tersimpan ? '' : 'muted'}">${g.tersimpan ? (g.tidakHadir.length ? 'Tidak hadir: ' + esc(g.tidakHadir.join(', ')) : 'Semua guru hadir') : 'Belum diisi · ' + g.jamTerjadwal + ' jam terjadwal'}</div>`}</a>`;
      }
      if (App.punya('operator', 'walikelas')) {
        const s = r.siswa || { kelasSudah: [], hitung: {} };
        if (App.punya('walikelas') && !op) {
          const sudah = s.kelasSudah.includes(u.kelas);
          kartu += `<a class="kartu stat" href="#/siswa" style="text-decoration:none;color:inherit"><div class="lbl">${ikon('siswa')} Absen siswa kelas ${esc(u.kelas)}</div>
            <div class="ang" style="font-size:22px">${sudah ? 'Sudah diisi' : 'Belum diisi'}</div>
            <div class="small muted">${sudah ? 'Ketuk untuk melihat atau mengoreksi.' : 'Isi sekali sehari, sebelum KBM selesai.'}</div></a>`;
        } else {
          kartu += `<a class="kartu stat" href="#/siswa" style="text-decoration:none;color:inherit"><div class="lbl">${ikon('siswa')} Absen siswa hari ini</div>
            <div class="ang">${s.kelasSudah.length}<small>/ ${s.kelasTotal} kelas tersimpan</small></div>
            <div class="bar"><i style="width:${s.kelasTotal ? s.kelasSudah.length / s.kelasTotal * 100 : 0}%"></i></div>
            <div class="small muted">Hadir ${s.hitung.Hadir || 0} · Sakit ${s.hitung.Sakit || 0} · Ijin ${s.hitung.Ijin || 0} · Alpa ${s.hitung.Alpa || 0}</div></a>`;
        }
      }
      if (op) {
        const w = r.wa || {};
        kartu += `<a class="kartu stat" href="#/log" style="text-decoration:none;color:inherit"><div class="lbl">${ikon('wa')} WhatsApp ke wali hari ini</div>
          <div class="ang">${w.terkirim || 0}<small>terkirim</small></div>
          <div class="small ${w.gagal ? '' : 'muted'}">${w.antri || 0} antre · ${w.gagal || 0} gagal</div></a>`;
      }
      const keg = (r.kegiatan || []).slice(0, 3);
      const daftarKeg = keg.length ? `<div class="daftar-keg">${keg.map((k) => kartuKegiatan(k)).join('')}</div>` : kosong('kal', 'Belum ada kegiatan terdekat', App.punya('operator', 'pj') ? 'Buat istighosah atau kegiatan di menu Kegiatan.' : '');
      el.innerHTML = `
        <div class="sambut"><div style="position:relative;z-index:1">
          <div>${u.peran.map((p) => `<span class="peran-pil">${PERAN[p]}${p === 'walikelas' ? ' ' + esc(u.kelas) : ''}</span>`).join('')}</div>
          <h1>Assalamu'alaikum, ${esc(u.nama)}</h1><p>${esc(b.pengaturan.NAMA_MADRASAH)} · Tahun Pelajaran ${esc(b.pengaturan.TAHUN_AJARAN)}</p></div>
          <div class="tgl"><b>${tglIndo(r.tanggal || App.hariIni())}</b><span class="small mono">${jamSekarang} WIB</span></div></div>
        ${r.hariKhusus ? `<div class="banner emas mt">${ikon('kal')}<div><b>${esc(r.hariKhusus.jenis)}</b> — ${esc(r.hariKhusus.keterangan || '')}</div></div>` : ''}
        ${tu && !r.libur ? `<div class="kartu mt"><div class="baris" style="gap:16px">
            <div style="flex:1;min-width:220px"><h3>Status hari KBM hari ini</h3><p class="ket" style="margin:0">Berlaku untuk semua guru hari ini dan menjadi dasar hitungan jam Aktif atau Pasif pada rekap gaji.</p></div>
            <div class="hari-kbm" id="tglHari">
              <button type="button" data-v="Aktif" class="${r.statusHari === 'Aktif' ? 'on' : ''}"><b>Aktif</b><small>KBM berjalan normal</small></button>
              <button type="button" data-v="Pasif" class="${r.statusHari === 'Pasif' ? 'on' : ''}"><b>Pasif</b><small>Agenda khusus / libur berbayar</small></button>
            </div></div></div>` : ''}
        <div class="grid g3 mt">${kartu}</div>
        <div class="grid ${tu ? 'g-2-1' : 'g2'} mt">
          ${tu ? `<div class="kartu"><div class="baris"><h3 style="margin:0">Berita harian KBM</h3><span class="sp"></span><a class="btn kecil" href="#/kbm">Buka absen guru</a></div>
            <p class="ket mt" style="margin-bottom:10px">Ringkasan otomatis dari absensi guru dan guru pengganti hari ini.</p>
            <div class="berita-box">${r.berita ? esc(r.berita) : '<span style="font-weight:400" class="muted">Belum ada — isi absen guru KBM hari ini.</span>'}</div>
            ${r.catatan ? `<p class="small mt" style="margin-bottom:0">${esc(r.catatan)}</p>` : ''}</div>` : ''}
          <div class="kartu"><div class="baris"><h3 style="margin:0">Kegiatan terdekat</h3><span class="sp"></span>${App.punya('operator', 'pj', 'kepsek') ? '<a class="btn kecil" href="#/kegiatan">Semua kegiatan</a>' : ''}</div><div class="mt">${daftarKeg}</div></div>
        </div>`;
      const th = $('#tglHari', el);
      if (th) th.onclick = async (e) => {
        const bt = e.target.closest('button'); if (!bt || bt.classList.contains('on')) return;
        const v = bt.dataset.v;
        if (!(await konfirmasi('Tandai hari ini ' + v + '?', v === 'Pasif' ? 'Semua jam mengajar hari ini akan dihitung sebagai jam <b>Pasif</b> pada rekap.' : 'Semua jam mengajar hari ini dihitung sebagai jam <b>Aktif</b>.', 'Ya, tandai ' + v))) return;
        try { const j = await API.tulis('kbmStatusHari', { tanggal: App.hariIni(), status: v }); toast(j.message); App.boot.beranda.statusHari = v; App.setBoot(App.boot); gambar(App.boot); API.Store.hapus('kbm_' + App.hariIni()); }
        catch (er) { toast(er.message, 'galat'); }
      };
    };
    gambar(App.boot);
    API.baca('beranda', {}, { cache: 'beranda', ttl: 0, onSegar: (d) => { App.boot.beranda = d; API.Store.set('boot', App.boot); App.setBoot(App.boot); if (App.aktif === 'beranda') gambar(App.boot); } })
      .then((d) => { if (JSON.stringify(d) !== JSON.stringify(App.boot.beranda)) { App.boot.beranda = d; App.setBoot(App.boot); if (App.aktif === 'beranda') gambar(App.boot); } }).catch(() => { });
  }
};

function kartuKegiatan(k) {
  const p = k.tanggal.split('-');
  return `<a class="keg ${k.jenis === 'Istighosah' ? 'istighosah' : ''}" href="#/kegiatan/${esc(k.id)}">
    <div class="tglbox"><b>${+p[2]}</b><small>${BLN[+p[1] - 1]}</small></div>
    <div style="min-width:0"><h4>${esc(k.nama)}</h4><div class="small muted">${namaHari(k.tanggal)}${k.waktu ? ' · ' + esc(k.waktu) : ''}${k.tempat ? ' · ' + esc(k.tempat) : ''}</div></div>
    <span class="sp"></span>${pil(k.jenis)}</a>`;
}

// ================= PROFIL =================
HAL.profil = {
  judul: 'Profil Saya',
  tampil(el) {
    const u = App.user;
    el.innerHTML = `<div class="kepala"><div><h1>${esc(u.nama)}</h1><p>${u.peran.map((p) => PERAN[p]).join(', ')}${u.kelas ? ' · Kelas ' + esc(u.kelas) : ''} · username <span class="mono">${esc(u.username)}</span></p></div></div>
      <div class="grid g2">
        <div class="kartu"><h3>Ganti kata sandi</h3><p class="ket">Minimal 8 karakter. Setelah diganti, perangkat lain perlu masuk ulang.</p>
          <form id="fSandi"><label class="f"><span>Sandi lama</span><input class="in" type="password" name="lama" autocomplete="current-password" required></label>
          <label class="f"><span>Sandi baru</span><input class="in" type="password" name="baru" autocomplete="new-password" minlength="8" required></label>
          <button class="btn utama" id="bSandi">Simpan sandi baru</button></form></div>
        <div class="kartu"><h3>Pasang di HP</h3><p class="ket">Aplikasi ini bisa dipasang di layar utama HP agar terbuka seperti aplikasi biasa.</p>
          <button class="btn" id="bPasang">${ikon('hp')} Pasang aplikasi</button>
          <p class="small muted mt">Di iPhone: buka di Safari → tombol Bagikan → <b>Tambahkan ke Layar Utama</b>.</p>
          <hr style="border:0;border-top:1px solid var(--line);margin:18px 0">
          <h3>Keluar</h3><p class="ket">Keluar dari akun di perangkat ini.</p><button class="btn bahaya" id="bKeluar">${ikon('keluar')} Keluar</button>
          <p class="small muted mt mono" id="infoVersi"></p></div>
      </div>`;
    $('#infoVersi', el).textContent = 'Versi aplikasi ' + (App.boot.versi || '-') + (API.terakhir ? ' · respons terakhir ' + API.terakhir.total + ' ms' : '');
    $('#fSandi', el).onsubmit = (e) => {
      e.preventDefault();
      sibuk($('#bSandi', el), async () => { const j = await API.tulis('gantiSandi', nilaiForm(e.target)); API.gantiToken(j.data.token); e.target.reset(); toast(j.message); });
    };
    $('#bKeluar', el).onclick = () => $('#tombolKeluar').click();
    $('#bPasang', el).onclick = async () => {
      if (!App.pasangPwa) return toast('Buka menu browser (⋮) lalu pilih "Instal aplikasi" atau "Tambahkan ke layar utama".', 'info');
      App.pasangPwa.prompt(); await App.pasangPwa.userChoice; App.pasangPwa = null;
    };
  }
};
