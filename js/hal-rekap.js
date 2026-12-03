/* hal-rekap.js — W-04 Rekap Bulanan Guru KBM, W-09 Pusat Rekap & Cetak, W-10 Dashboard Kepala. */

// Tabel matriks rekap guru (dipakai di layar & cetak).
function tabelRekapGuru(d, cetakMode) {
  const kode = d.guru.map((g) => g.kode);
  const sel = (b, k) => { const v = b.sel[k]; return v ? `<td>${v}</td>` : `<td class="kosong"></td>`; };
  const baris = d.baris.map((b) => {
    if (b.tipe === 'weekend' || b.tipe === 'libur') return `<tr class="${b.tipe === 'weekend' ? 'weekend' : 'libur'}"><td class="kiri">${b.hari}</td><td>${+b.tanggal.slice(8)}</td><td colspan="${kode.length + 2}">${esc(b.berita)}</td><td class="kiri berita">${esc(b.berita)}</td></tr>`;
    if (b.tipe !== 'kbm') return `<tr class="belum"><td class="kiri">${b.hari}</td><td>${+b.tanggal.slice(8)}</td>${kode.map(() => '<td>·</td>').join('')}<td>-</td><td>${b.tipe === 'belum' ? (cetakMode ? 'Belum' : '<span class="pil peringatan polos">Belum diisi</span>') : '-'}</td><td class="kiri berita">${b.tipe === 'mendatang' ? '' : b.tipe === 'kosong' ? 'Tidak ada jadwal' : ''}</td></tr>`;
    return `<tr class="${b.status === 'Pasif' ? 'pasif' : ''}"><td class="kiri">${b.hari}</td><td>${+b.tanggal.slice(8)}</td>${kode.map((k) => sel(b, k)).join('')}<td class="tid">${b.timeInDay}</td>
      <td>${cetakMode ? b.status : pil(b.status)}</td><td class="kiri berita">${esc(b.berita)}</td></tr>`;
  }).join('');
  const t = d.total;
  return `<table class="${cetakMode ? '' : 't matriks'}"><thead><tr><th class="kiri">Hari</th><th>Tgl</th>${kode.map((k) => `<th title="${esc((d.guru.find((g) => g.kode === k) || {}).nama || '')}">${esc(k)}</th>`).join('')}<th>Time In Day</th><th>Status</th><th class="kiri">Berita harian</th></tr></thead>
    <tbody>${baris}</tbody>
    <tfoot><tr class="jumlah gelap"><td class="kiri" colspan="2">Jumlah @guru</td>${kode.map((k) => `<td>${t[k].jumlah}</td>`).join('')}<td>${d.grand.jumlah}</td><td colspan="2" class="kiri">Total jam = Pasif + Aktif</td></tr>
    <tr class="pasif"><td class="kiri" colspan="2">Pasif KBM</td>${kode.map((k) => `<td>${t[k].pasif}</td>`).join('')}<td>${d.grand.pasif}</td><td colspan="2" class="kiri">Tanggal Pasif: ${d.hariPasif.map((x) => +x.slice(8)).join(', ') || '-'}</td></tr>
    <tr class="aktif"><td class="kiri" colspan="2">Aktif KBM</td>${kode.map((k) => `<td>${t[k].aktif}</td>`).join('')}<td>${d.grand.aktif}</td><td colspan="2" class="kiri">Jumlah dikurangi Pasif</td></tr></tfoot></table>`;
}

// ================= W-04 REKAP BULANAN GURU KBM =================
HAL['rekap-kbm'] = {
  judul: 'Rekap Bulanan KBM',
  tampil(el) {
    this.el = el; this.bulan = this.bulan || App.hariIni().slice(0, 7);
    el.innerHTML = `<div class="kepala"><div><h1>Rekap Bulanan Guru KBM</h1><p>Jam mengajar tiap guru per hari, dipisah jam Aktif dan Pasif sebagai dasar perhitungan gaji.</p></div>
      <div class="aksi" id="rBln">${pilihBulan('bulan', this.bulan)}<button class="btn utama" id="rCetak">${ikon('cetak')} Cetak / Unduh PDF</button></div></div><div id="rIsi">${skel(3, 110)}</div>`;
    pasangGeser($('#rBln', el), (b) => { this.bulan = b; this.muat(); });
    $('#rCetak', el).onclick = () => { if (!this.d) return; cetak({ judul: 'Rekap Absensi Kehadiran Guru', periode: 'Bulan ' + bulanIndo(this.d.bulan), isi: tabelRekapGuru(this.d, true), lanskap: true }); };
    this.muat();
  },
  muat() {
    const bulan = this.bulan, isi = $('#rIsi', this.el);
    API.baca('rekapGuru', { bulan }, { cache: 'rekapGuru_' + bulan, ttl: 20000, onSegar: (d) => { if (this.bulan === bulan) this.gambar(d); } })
      .then((d) => { if (this.bulan === bulan) this.gambar(d); }).catch((e) => { isi.innerHTML = kosong('awas', 'Gagal memuat rekap', esc(e.message)); });
  },
  gambar(d) {
    this.d = d;
    const g = d.grand;
    $('#rIsi', this.el).innerHTML = `
      ${d.belumDiisi ? `<div class="banner emas">${ikon('awas')}<div><b>${d.belumDiisi} hari KBM belum diisi</b> bulan ini. Jamnya belum masuk ke total di bawah — minta TU atau Operator melengkapi.</div></div>` : ''}
      <div class="grid g4">
        <div class="kartu stat gelap"><div class="lbl">${ikon('tabel')} Total jam ${bulanIndo(d.bulan)}</div><div class="ang">${g.jumlah}<small>jam</small></div><div class="small" style="color:#CFE6D8">Jumlah @guru = Pasif + Aktif</div></div>
        <div class="kartu stat"><div class="lbl">${pil('Aktif')} Jam KBM Aktif</div><div class="ang" style="color:var(--hadir)">${g.aktif}<small>jam</small></div><div class="small muted">Tarif normal</div></div>
        <div class="kartu stat ungu"><div class="lbl">${pil('Pasif')} Jam KBM Pasif</div><div class="ang">${g.pasif}<small>jam</small></div><div class="small muted">${d.hariPasif.length ? 'Tanggal ' + d.hariPasif.map((x) => +x.slice(8)).join(' & ') : 'Tidak ada hari Pasif'}</div></div>
        <div class="kartu stat"><div class="lbl">${ikon('guru')} Kehadiran guru</div><div class="ang">${d.kehadiran == null ? '-' : d.kehadiran}<small>%</small></div><div class="small muted">${d.jamTidakHadir} jam ditinggalkan (sudah termasuk yang digantikan)</div></div>
      </div>
      <div class="kartu mt" style="padding:0"><div class="baris" style="padding:16px"><h3 style="margin:0">Matriks kehadiran — ${bulanIndo(d.bulan)}</h3><span class="sp"></span>
        <span class="legenda"><span><i style="background:var(--green)"></i>Aktif</span><span><i style="background:var(--pasif-solid)"></i>Pasif</span><span><i style="background:#D5DDD8"></i>Weekend/libur</span><span><i style="background:repeating-linear-gradient(135deg,#F1F4F2 0 3px,#C9D3CD 3px 5px)"></i>Tidak mengajar</span></span></div>
        <div class="tabel-wrap" style="border-radius:0 0 16px 16px;border-width:1px 0 0">${tabelRekapGuru(d)}</div></div>
      <div class="kartu mt"><h3>Keterangan kode guru</h3><div class="baris mt">${d.guru.map((x) => `<span class="baris" style="gap:6px;margin-right:12px"><span class="kode">${esc(x.kode)}</span><span class="small">${esc(x.nama)}</span></span>`).join('')}</div></div>`;
  }
};

// ================= W-09 PUSAT REKAP & CETAK =================
HAL.rekap = {
  judul: 'Pusat Rekap & Cetak',
  jenis: null,
  daftarJenis() {
    return [
      { id: 'kbm', judul: 'Rekap guru KBM', ket: 'Bulanan, jam Aktif & Pasif', peran: ['operator', 'tu', 'kepsek'] },
      { id: 'exkul', judul: 'Rekap pembina exkul', ket: 'Bulanan per sesi', peran: ['operator', 'tu', 'kepsek'] },
      { id: 'siswa', judul: 'Rekap siswa per kelas', ket: 'Bulanan, H/S/I/A per siswa', peran: ['operator', 'walikelas', 'kepsek'] },
      { id: 'istighosah', judul: 'Rekap istighosah', ket: 'Satu tahun pelajaran', peran: ['operator', 'pj', 'kepsek'] },
      { id: 'kegiatan', judul: 'Rekap kegiatan', ket: 'Per kegiatan evenan', peran: ['operator', 'pj', 'kepsek'] }
    ].filter((j) => App.punya(...j.peran));
  },
  tampil(el) {
    this.el = el;
    const daftar = this.daftarJenis();
    if (!this.jenis || !daftar.find((j) => j.id === this.jenis)) this.jenis = daftar[0] && daftar[0].id;
    this.f = this.f || { bulan: App.hariIni().slice(0, 7), kelas: App.punya('walikelas') && !App.punya('operator', 'kepsek') ? App.user.kelas : '1', ta: App.boot.pengaturan.TAHUN_AJARAN, peserta: 'guru', kegiatan: '' };
    el.innerHTML = `<div class="kepala"><div><h1>Pusat Rekap & Cetak</h1><p>Pilih jenis laporan, atur periode, lalu cetak atau simpan sebagai PDF (pilih "Simpan sebagai PDF" di jendela cetak).</p></div></div>
      <div class="pilih-laporan" id="pJenis">${daftar.map((j) => `<button data-j="${j.id}" class="${j.id === this.jenis ? 'on' : ''}">${ikon(j.id === 'kbm' ? 'tabel' : j.id === 'exkul' ? 'exkul' : j.id === 'siswa' ? 'siswa' : j.id === 'istighosah' ? 'bulan' : 'kal')}<b>${j.judul}</b><span>${j.ket}</span></button>`).join('')}</div>
      <div class="kartu"><div class="baris" id="pFilter" style="margin-bottom:16px"></div><div id="pPratinjau">${skel(4)}</div></div>`;
    $('#pJenis', el).onclick = (e) => { const b = e.target.closest('button'); if (!b) return; this.jenis = b.dataset.j; this.tampil(el); };
    this.filter();
  },
  filter() {
    const el = this.el, f = this.f, j = this.jenis, w = $('#pFilter', el);
    const kelasOps = App.kelas().map((k) => ({ v: k.id, l: k.nama }));
    const wkSaja = App.punya('walikelas') && !App.punya('operator', 'kepsek');
    let h = '';
    if (j === 'kbm' || j === 'exkul' || j === 'siswa') h += pilihBulan('bulan', f.bulan);
    if (j === 'siswa') h += wkSaja ? `<span class="pil abu polos">Kelas ${esc(App.user.kelas)}</span>` : `<select class="in" data-f="kelas" style="width:auto">${opsiSelect(kelasOps, f.kelas)}</select>`;
    if (j === 'istighosah') h += `<input class="in" data-f="ta" value="${esc(f.ta)}" style="width:120px" aria-label="Tahun pelajaran">${seg('peserta', [{ v: 'guru', l: 'Guru' }, { v: 'siswa', l: 'Siswa' }], f.peserta, 'netral')}${f.peserta === 'siswa' ? `<select class="in" data-f="kelasI" style="width:auto">${opsiSelect(kelasOps, f.kelasI || '', 'Semua kelas')}</select>` : ''}`;
    if (j === 'kegiatan') h += `<select class="in" data-f="kegiatan" style="min-width:260px;width:auto">${opsiSelect((App.boot.kegiatan || []).map((k) => ({ v: k.id, l: tglPendek(k.tanggal) + ' ' + k.tanggal.slice(0, 4) + ' — ' + k.nama })), f.kegiatan, 'Pilih kegiatan…')}</select>`;
    w.innerHTML = h + `<span class="sp"></span><button class="btn utama" id="pCetak">${ikon('cetak')} Cetak / Unduh PDF</button>`;
    pasangGeser(w, (b) => { f.bulan = b; this.muat(); });
    $$('[data-f]', w).forEach((x) => (x.onchange = () => { f[x.dataset.f] = x.value; if (x.dataset.f === 'kelasI') f.kelasI = x.value; this.muat(); }));
    const sg = w.querySelector('[data-seg=peserta]'); if (sg) sg.addEventListener('ganti', (e) => { f.peserta = e.detail.nilai; this.filter(); });
    $('#pCetak', w).onclick = () => this.hasil && cetak(this.hasil);
    this.muat();
  },
  async muat() {
    const p = $('#pPratinjau', this.el), f = this.f, j = this.jenis;
    p.innerHTML = skel(4); this.hasil = null;
    try {
      if (j === 'kbm') {
        const d = await API.baca('rekapGuru', { bulan: f.bulan }, { cache: 'rekapGuru_' + f.bulan, ttl: 20000 });
        this.hasil = { judul: 'Rekap Absensi Kehadiran Guru', periode: 'Bulan ' + bulanIndo(f.bulan), isi: tabelRekapGuru(d, true), lanskap: true };
        p.innerHTML = `<div class="tabel-wrap">${tabelRekapGuru(d)}</div>`;
      } else if (j === 'exkul') {
        const d = await API.baca('rekapExkul', { bulan: f.bulan });
        const tb = `<table class="t"><thead><tr><th class="kiri">Tanggal</th><th class="kiri">Exkul</th><th class="kiri">Pembina</th><th>Status</th><th class="kiri">Keterangan</th></tr></thead><tbody>${d.rows.map((r) => `<tr><td class="kiri">${tglIndo(r.tanggal)}</td><td class="kiri">${esc(r.exkul)}</td><td class="kiri">${esc(r.pembina)}</td><td>${esc(r.status)}</td><td class="kiri">${esc(r.keterangan)}</td></tr>`).join('') || '<tr><td colspan="5">Belum ada data</td></tr>'}</tbody></table>`;
        this.hasil = { judul: 'Rekap Kehadiran Pembina Ekstrakurikuler', periode: 'Bulan ' + bulanIndo(f.bulan), isi: tb };
        p.innerHTML = `<div class="tabel-wrap">${tb}</div>`;
      } else if (j === 'siswa') {
        const d = await API.baca('rekapSiswa', { bulan: f.bulan, kelas: f.kelas });
        const sing = { Hadir: 'H', Sakit: 'S', Ijin: 'I', Alpa: 'A' };
        const tb = `<table class="t matriks"><thead><tr><th class="kiri">Nama siswa</th><th>NIS</th>${d.tanggal.map((t) => `<th>${+t.slice(8)}</th>`).join('')}<th>H</th><th>S</th><th>I</th><th>A</th><th>%</th></tr></thead><tbody>
          ${d.siswa.map((s) => `<tr><td class="kiri">${esc(s.nama)}</td><td class="mono">${esc(s.nis || '')}</td>${d.tanggal.map((t) => { const v = s.status[t]; return `<td${v === 'Alpa' ? ' style="color:var(--alpa);font-weight:700"' : ''}>${v ? sing[v] : ''}</td>`; }).join('')}<td>${s.hitung.Hadir}</td><td>${s.hitung.Sakit}</td><td>${s.hitung.Ijin}</td><td>${s.hitung.Alpa}</td><td>${s.persen == null ? '-' : s.persen}</td></tr>`).join('') || `<tr><td colspan="${d.tanggal.length + 7}">Belum ada data</td></tr>`}</tbody>
          <tfoot><tr class="gelap aktif"><td class="kiri" colspan="2">Kehadiran kelas</td>${d.perTanggal.map((x) => `<td>${x.persen == null ? '' : Math.round(x.persen)}</td>`).join('')}<td colspan="5">${d.persen == null ? '-' : d.persen + '%'}</td></tr></tfoot></table>`;
        this.hasil = { judul: 'Rekap Absensi Siswa Kelas ' + d.kelas, periode: 'Bulan ' + bulanIndo(f.bulan) + ' · H = Hadir, S = Sakit, I = Ijin, A = Alpa', isi: tb, lanskap: d.tanggal.length > 12 };
        p.innerHTML = `<div class="tabel-wrap">${tb}</div>`;
      } else if (j === 'istighosah') {
        const d = await API.baca('rekapIstighosah', { ta: f.ta, jenis: f.peserta, kelas: f.peserta === 'siswa' ? (f.kelasI || '') : '' });
        const sing = { Hadir: 'H', Sakit: 'S', Ijin: 'I', Alpa: 'A' };
        const tb = d.kegiatan.length ? `<table class="t matriks"><thead><tr><th class="kiri">Nama</th>${f.peserta === 'siswa' ? '<th>Kelas</th>' : '<th>Kode</th>'}${d.kegiatan.map((k) => `<th title="${esc(k.nama)}">${tglPendek(k.tanggal)}</th>`).join('')}<th>H</th><th>S</th><th>I</th><th>A</th></tr></thead><tbody>
          ${d.peserta.map((x) => `<tr><td class="kiri">${esc(x.nama)}</td><td>${esc(f.peserta === 'siswa' ? x.kelas : x.info)}</td>${d.kegiatan.map((k) => `<td>${x.status[k.id] ? sing[x.status[k.id]] : '-'}</td>`).join('')}<td>${x.hitung.Hadir}</td><td>${x.hitung.Sakit}</td><td>${x.hitung.Ijin}</td><td>${x.hitung.Alpa}</td></tr>`).join('')}</tbody></table>`
          : kosong('bulan', 'Belum ada istighosah di tahun pelajaran ' + esc(d.ta), 'Buat kegiatan berjenis Istighosah di menu Kegiatan.');
        this.hasil = d.kegiatan.length ? { judul: 'Rekap Kehadiran Istighosah ' + (f.peserta === 'siswa' ? 'Siswa' : 'Guru'), periode: 'Tahun Pelajaran ' + d.ta + (d.kelas ? ' · Kelas ' + d.kelas : ''), isi: tb, lanskap: d.kegiatan.length > 6 } : null;
        p.innerHTML = d.kegiatan.length ? `<div class="tabel-wrap">${tb}</div>` : tb;
      } else if (j === 'kegiatan') {
        if (!f.kegiatan) { p.innerHTML = kosong('kal', 'Pilih kegiatan', 'Pilih kegiatan di atas untuk melihat rekap kehadirannya.'); return; }
        const d = await API.baca('rekapKegiatan', { id: f.kegiatan });
        const k = d.kegiatan;
        const tabel = (judul, list, h) => `<h3 style="margin:16px 0 8px">${judul} — Hadir ${h.Hadir}, Sakit ${h.Sakit}, Ijin ${h.Ijin}, Alpa ${h.Alpa}</h3><table class="t"><thead><tr><th>No</th><th class="kiri">Nama</th><th>Ket.</th><th>Status</th><th class="kiri">Keterangan</th></tr></thead><tbody>${list.map((x, i) => `<tr><td>${i + 1}</td><td class="kiri">${esc(x.nama)}</td><td>${esc(x.kelas ? 'Kls ' + x.kelas : x.info)}</td><td>${esc(x.status)}</td><td class="kiri">${esc(x.keterangan)}</td></tr>`).join('')}</tbody></table>`;
        const isi = tabel('Guru', d.guru, d.hitungGuru) + (d.siswa.length ? tabel('Siswa', d.siswa, d.hitungSiswa) : '');
        this.hasil = { judul: 'Daftar Hadir ' + k.nama, periode: tglIndo(k.tanggal) + (k.waktu ? ' · ' + k.waktu : '') + (k.tempat ? ' · ' + k.tempat : ''), isi };
        p.innerHTML = `<div class="tabel-wrap" style="padding:0 12px 12px">${isi}</div>`;
      }
    } catch (e) { p.innerHTML = kosong('awas', 'Gagal memuat laporan', esc(e.message)); }
  }
};

// ================= W-10 DASHBOARD KEPALA =================
HAL.dashboard = {
  judul: 'Dashboard Kepala',
  tampil(el) {
    this.el = el; this.bulan = this.bulan || App.hariIni().slice(0, 7); this.kelas = this.kelas || ''; this.tgl = this.tgl || App.hariIni();
    if (!el.innerHTML) el.innerHTML = skel(2, 120) + skel(1, 260);
    this.muat();
  },
  muat() {
    const key = 'dash_' + this.bulan + '_' + this.kelas;
    API.baca('dashboard', { bulan: this.bulan, kelas: this.kelas }, { cache: key, ttl: 20000, onSegar: (d) => this.gambar(d) })
      .then((d) => this.gambar(d)).catch((e) => { this.el.innerHTML = kosong('awas', 'Gagal memuat dashboard', esc(e.message)); });
  },
  gambar(d) {
    const el = this.el, h = d.hariIni, j = d.jam;
    const lbl = (b) => BLN[+b.slice(5) - 1];
    const pa = j.total ? Math.round(j.aktif / j.total * 1000) / 10 : 0;
    el.innerHTML = `<div class="kepala"><div><h1>Dashboard Kepala Madrasah</h1><p>${tglIndo(d.tanggal)} · Tahun Pelajaran ${esc(d.ta)}</p></div>
        <div class="aksi" id="dBln">${pilihBulan('bulan', this.bulan)}</div></div>
      <div class="grid g4">
        <div class="kartu stat"><div class="lbl">${ikon('guru')} Kehadiran guru hari ini</div><div class="ang">${h.guruPersen == null ? '-' : h.guruPersen}<small>%</small></div><div class="small muted">${h.guruTercatat ? h.guruTercatat + ' guru tercatat · KBM ' + h.statusHari : 'Absen guru belum diisi'}</div></div>
        <div class="kartu stat"><div class="lbl">${ikon('siswa')} Kehadiran siswa hari ini</div><div class="ang">${h.siswaPersen == null ? '-' : h.siswaPersen}<small>%</small></div><div class="small muted">${h.kelasSudah} dari ${h.kelasTotal} kelas sudah absen</div></div>
        <div class="kartu stat"><div class="lbl">${ikon('awas')} Guru tidak hadir</div><div class="ang" style="color:${h.guruTidakHadir.length ? 'var(--sakit)' : 'inherit'}">${h.guruTidakHadir.length}<small>guru</small></div>
          <div class="small">${h.guruTidakHadir.map((g) => `${esc(g.kode)} ${pil(g.status)}${g.pengganti ? ' → ' + esc(g.pengganti) : ''}`).join('<br>') || '<span class="muted">Tidak ada</span>'}</div></div>
        <div class="kartu stat"><div class="lbl">${ikon('wa')} Siswa Alpa hari ini</div><div class="ang" style="color:${h.alpa.length ? 'var(--alpa)' : 'inherit'}">${h.alpa.length}<small>siswa</small></div>
          <div class="small">${h.alpa.slice(0, 4).map((a) => esc(a.nama) + ' (' + esc(a.kelas) + ')').join(', ') || '<span class="muted">Tidak ada</span>'}${h.alpa.length > 4 ? ' …' : ''}</div></div>
      </div>
      <div class="grid g2 mt">
        <div class="kartu"><div class="baris"><h3 style="margin:0">Persentase kehadiran guru per bulan</h3><span class="sp"></span><span class="legenda"><span><i style="background:#0F5132"></i>Realisasi</span><span><i style="background:#D4A017"></i>Target 95%</span></span></div>
          ${grafikBatang(d.grafikGuru.map((x) => ({ label: lbl(x.bulan), persen: x.persen })), { target: 95, label: 'Kehadiran guru per bulan' })}</div>
        <div class="kartu"><div class="baris"><h3 style="margin:0">Persentase kehadiran siswa per bulan</h3><span class="sp"></span>
          <select class="in kecil" id="dKelas" style="width:auto">${opsiSelect(App.kelas().map((k) => ({ v: k.id, l: k.nama })), this.kelas, 'Semua kelas')}</select></div>
          ${grafikGaris(d.grafikSiswa.map((x) => ({ label: lbl(x.bulan), persen: x.persen })), { label: 'Kehadiran siswa per bulan' })}</div>
      </div>
      <div class="kartu mt"><div class="baris"><h3 style="margin:0">Jam KBM Aktif dan Pasif — ${bulanIndo(d.bulan)}</h3><span class="sp"></span><a class="btn kecil" href="#/rekap-kbm">Lihat matriks</a></div>
        <p class="ket">Dasar perhitungan honor jam mengajar.${j.belumDiisi ? ' <b>' + j.belumDiisi + ' hari belum diisi.</b>' : ''}</p>
        <div style="display:flex;height:34px;border-radius:10px;overflow:hidden;background:#E6EEE9;font-size:13px;font-weight:600;color:#fff">
          ${j.total ? `<div style="width:${pa}%;background:var(--green);display:grid;place-items:center">${pa >= 12 ? 'Aktif ' + pa + '%' : ''}</div><div style="flex:1;background:var(--pasif-solid);display:grid;place-items:center">${100 - pa >= 8 ? 'Pasif ' + Math.round((100 - pa) * 10) / 10 + '%' : ''}</div>` : '<div style="padding:8px 12px;color:var(--muted)">Belum ada data</div>'}</div>
        <div class="grid g4 mt">
          <div class="stat"><div class="lbl">Total jam</div><div class="ang" style="font-size:24px">${j.total}</div></div>
          <div class="stat"><div class="lbl">Jam Aktif</div><div class="ang" style="font-size:24px;color:var(--hadir)">${j.aktif}</div></div>
          <div class="stat"><div class="lbl">Jam Pasif</div><div class="ang" style="font-size:24px;color:var(--pasif)">${j.pasif}</div><div class="small muted">${j.hariPasif.map((x) => tglPendek(x)).join(', ')}</div></div>
          <div class="stat"><div class="lbl">Jam diisi guru pengganti</div><div class="ang" style="font-size:24px">${j.pengganti}</div></div></div></div>
      <div class="kartu mt"><div class="baris"><h3 style="margin:0">Rekap kehadiran terintegrasi</h3><span class="sp"></span>
          <input class="in kecil" type="date" id="dTgl" value="${this.tgl}" max="${App.hariIni()}" style="width:auto">
          <select class="in kecil" id="dKat" style="width:auto">${opsiSelect(['Guru KBM', 'Siswa', 'Exkul', 'Istighosah', 'Evenan'], this.kat || '', 'Semua kategori')}</select>
          <div class="cari">${ikon('cari')}<input class="in kecil" id="dCari" placeholder="Cari nama / kelas" style="width:200px"></div></div>
        <div class="mt" id="dTabel">${skel(3, 44)}</div></div>
      <div class="baris mt"><span class="small muted">Pantau cepat:</span><a class="btn kecil" href="#/rekap-kbm">${ikon('tabel', 'sm')} Rekap guru KBM</a><a class="btn kecil" href="#/rekap">${ikon('siswa', 'sm')} Rekap siswa per kelas</a><a class="btn kecil" href="#/rekap">${ikon('bulan', 'sm')} Rekap istighosah 1 tahun</a></div>`;
    pasangGeser($('#dBln', el), (b) => { this.bulan = b; this.muat(); });
    $('#dKelas', el).onchange = (e) => { this.kelas = e.target.value; this.muat(); };
    $('#dTgl', el).onchange = (e) => { this.tgl = e.target.value; this.tabel(); };
    $('#dKat', el).onchange = (e) => { this.kat = e.target.value; this.saring(); };
    $('#dCari', el).oninput = debounce(() => this.saring(), 200);
    this.tabel();
  },
  tabel() {
    const tgl = this.tgl;
    API.baca('cariRekap', { tanggal: tgl }, { cache: 'cari_' + tgl, ttl: 20000, onSegar: (d) => { this.rows = d.rows; this.saring(); } })
      .then((d) => { this.rows = d.rows; this.saring(); }).catch((e) => { $('#dTabel', this.el).innerHTML = kosong('awas', 'Gagal memuat', esc(e.message)); });
  },
  saring() {
    const w = $('#dTabel', this.el); if (!w || !this.rows) return;
    const q = ($('#dCari', this.el).value || '').toLowerCase(), k = this.kat || '';
    const r = this.rows.filter((x) => (!k || x.kategori === k) && (!q || (x.entitas + ' ' + x.keterangan + ' ' + x.detail).toLowerCase().includes(q)));
    w.innerHTML = r.length ? `<div class="tabel-wrap"><table class="t"><thead><tr><th>Subjek</th><th>Kategori</th><th>Rincian</th><th>Status</th><th>Keterangan</th></tr></thead><tbody>
      ${r.map((x) => `<tr><td><div class="baris" style="flex-wrap:nowrap"><span class="kode">${esc(x.kode)}</span><b>${esc(x.entitas)}</b></div></td><td class="nowrap">${esc(x.kategori)}</td><td class="small">${esc(x.detail)}</td>
        <td>${['Hadir', 'Sakit', 'Ijin', 'Lainnya', 'Alpa'].includes(x.status) ? pil(x.status) : '<span class="small">' + esc(x.status) + '</span>'}</td><td class="small">${esc(x.keterangan)}</td></tr>`).join('')}</tbody></table></div>`
      : kosong('cari', 'Belum ada catatan', 'Tidak ada absensi tercatat pada ' + tglIndo(this.tgl) + (k || q ? ' untuk filter ini' : '') + '.');
  }
};
