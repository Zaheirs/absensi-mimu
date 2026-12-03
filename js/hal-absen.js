/* hal-absen.js — W-03 Absen Guru KBM, W-05 Absen Guru Exkul, W-06 Absen Siswa. */

// Berita harian di browser (sama persis dengan server) agar pratinjau langsung tampil.
function beritaLokal(rows, pengganti, hk) {
  const bagian = [];
  rows.forEach((r) => {
    if (r.status === 'Hadir') return;
    const jam = (+r.jamJadwal || 0) - (+r.jamHadir || 0);
    let s = r.kode + '=' + r.status.toUpperCase() + '(' + jam + ')';
    const p = pengganti.filter((x) => x.absen === r.kode && x.pengganti && +x.jam > 0);
    if (p.length === 1 && +p[0].jam === jam) s += '>' + p[0].pengganti;
    else if (p.length) s += '>' + p.map((x) => x.pengganti + '(' + x.jam + ')').join('');
    bagian.push(s);
  });
  const awal = hk && hk.hariKbm !== 'Libur' ? String(hk.keterangan || hk.jenis).toUpperCase() : '';
  if (!bagian.length) return awal || '100%';
  return (awal ? awal + ' — ' : '') + bagian.join(' | ');
}

// ================= W-03 ABSEN GURU KBM =================
HAL.kbm = {
  judul: 'Absen Guru KBM',
  st: null,
  tampil(el, param, ulang) {
    const tgl = param || (this.st && this.st.tgl) || App.hariIni();
    if (ulang && this.st && this.st.ubah) return;
    this.el = el;
    if (!this.st || this.st.tgl !== tgl || !el.innerHTML) el.innerHTML = `<div class="kepala"><div><h1>Absen Guru KBM Harian</h1><p>${tglIndo(tgl)}</p></div></div>${skel(6)}`;
    this.muat(tgl);
  },
  muat(tgl) {
    API.baca('kbmAmbil', { tanggal: tgl }, { cache: 'kbm_' + tgl, ttl: 15000, onSegar: (d) => { if (this.st && this.st.tgl === tgl && !this.st.ubah) this.pasang(d); } })
      .then((d) => this.pasang(d)).catch((e) => { this.el.innerHTML = kosong('awas', 'Gagal memuat absensi', esc(e.message), '<button class="btn" onclick="HAL.kbm.muat(\'' + tgl + '\')">Coba lagi</button>'); });
  },
  pasang(d) {
    this.st = { tgl: d.tanggal, d, rows: d.rows.map((r) => Object.assign({}, r)), peng: d.pengganti.map((p) => Object.assign({}, p)), statusHari: d.statusHari, catatan: d.catatan || '', ubah: false };
    this.gambar();
  },
  bisaSimpan() { const t = this.st.tgl; return t <= App.hariIni() && (t === App.hariIni() || App.punya('operator')) && !this.st.d.libur; },
  gambar() {
    const el = this.el, s = this.st, d = s.d, boleh = this.bisaSimpan();
    const terjadwal = s.rows.reduce((a, r) => a + (+r.jamJadwal || 0), 0);
    const tidakHadir = s.rows.filter((r) => r.status !== 'Hadir');
    const jamTinggal = tidakHadir.reduce((a, r) => a + r.jamJadwal - r.jamHadir, 0);
    const jamGanti = s.peng.reduce((a, p) => a + (+p.jam || 0), 0);
    const pilGuru = App.guruAktif();
    el.innerHTML = `
      <div class="kepala"><div><h1>Absen Guru KBM Harian</h1><p>${tglIndo(s.tgl)} · ${d.rows.length} guru terjadwal sesuai jadwal pelajaran.</p></div>
        <div class="aksi" id="kTgl">${pilihTanggal(s.tgl, App.hariIni())}</div></div>
      ${d.libur ? `<div class="banner biru">${ikon('kal')}<div><b>${namaHari(s.tgl) === 'Ahad' ? 'Hari Ahad' : 'Hari libur'}</b> — ${esc(d.hariKhusus ? d.hariKhusus.keterangan : 'tidak ada KBM')}. Absensi tidak diperlukan.</div></div>` : ''}
      ${d.hariKhusus && !d.libur ? `<div class="banner emas">${ikon('kal')}<div><b>${esc(d.hariKhusus.jenis)}</b> — ${esc(d.hariKhusus.keterangan || '')}. Jika jam hari ini dibayar dengan tarif khusus, pilih <b>Pasif</b>.</div></div>` : ''}
      ${!boleh && !d.libur ? `<div class="banner biru">${ikon('info')}<div>Mode lihat saja. ${s.tgl > App.hariIni() ? 'Tanggal ini belum terjadi.' : 'Hanya Operator yang dapat mengubah absensi selain hari ini.'}</div></div>` : ''}
      ${d.libur ? '' : `
      <div class="kartu"><div class="baris" style="gap:16px">
        <div style="flex:1;min-width:220px"><h3>Status hari KBM</h3><p class="ket" style="margin:0">Berlaku untuk semua guru. Jam hari <b>Pasif</b> dihitung terpisah pada rekap (tarif berbeda).</p></div>
        <div class="hari-kbm" id="kHari">
          <button type="button" data-v="Aktif" class="${s.statusHari === 'Aktif' ? 'on' : ''}" ${boleh ? '' : 'disabled'}><b>Aktif</b><small>KBM berjalan normal</small></button>
          <button type="button" data-v="Pasif" class="${s.statusHari === 'Pasif' ? 'on' : ''}" ${boleh ? '' : 'disabled'}><b>Pasif</b><small>Agenda khusus / libur berbayar</small></button></div></div></div>
      <div class="grid g4 mt">
        <div class="kartu stat"><div class="lbl">${ikon('guru')} Guru terjadwal</div><div class="ang">${s.rows.length}<small>guru</small></div><div class="small muted">${terjadwal} jam pelajaran</div></div>
        <div class="kartu stat"><div class="lbl">${ikon('cek')} Hadir</div><div class="ang" style="color:var(--hadir)">${s.rows.length - tidakHadir.length}<small>guru</small></div><div class="small muted">${s.rows.reduce((a, r) => a + (+r.jamHadir || 0), 0)} jam diajar sendiri</div></div>
        <div class="kartu stat"><div class="lbl">${ikon('awas')} Tidak hadir</div><div class="ang" style="color:${tidakHadir.length ? 'var(--alpa)' : 'inherit'}">${tidakHadir.length}<small>guru</small></div><div class="small muted">${jamTinggal} jam ditinggalkan</div></div>
        <div class="kartu stat"><div class="lbl">${ikon('tukar')} Guru pengganti</div><div class="ang" style="color:${jamGanti < jamTinggal ? 'var(--sakit)' : 'var(--hadir)'}">${jamGanti}<small>/ ${jamTinggal} jam</small></div><div class="small muted">${jamTinggal ? (jamGanti >= jamTinggal ? 'Semua jam terisi' : 'Masih ' + (jamTinggal - jamGanti) + ' jam kosong') : 'Tidak perlu pengganti'}</div></div>
      </div>
      <div class="kartu mt" style="padding:0;overflow:hidden">
        <div class="baris" style="padding:16px 16px 12px"><h3 style="margin:0">Daftar kehadiran guru</h3><span class="sp"></span>
          <span class="legenda"><span><i style="background:var(--hadir-solid)"></i>Hadir</span><span><i style="background:var(--sakit-solid)"></i>Sakit</span><span><i style="background:var(--ijin-solid)"></i>Ijin</span><span><i style="background:var(--alpa-solid)"></i>Lainnya</span></span></div>
        <div class="daftar" id="kDaftar">${s.rows.length ? s.rows.map((r) => this.baris(r, pilGuru, boleh)).join('') : kosong('kal', 'Tidak ada jadwal KBM', 'Belum ada guru terjadwal pada hari ' + namaHari(s.tgl) + '. Periksa Data Induk → Jadwal KBM.')}</div></div>
      <div class="grid g2 mt">
        <div class="kartu"><h3>Berita harian KBM</h3><p class="ket">Dibuat otomatis untuk kolom Berita Harian di rekap bulanan.</p><div class="berita-box" id="kBerita">${esc(beritaLokal(s.rows, s.peng, d.hariKhusus))}</div></div>
        <div class="kartu"><h3>Catatan khusus hari ini</h3><p class="ket">Opsional — kejadian penting KBM untuk arsip.</p><textarea class="in" id="kCatatan" maxlength="1000" ${boleh ? '' : 'disabled'} placeholder="mis. Kelas 3 dan 5 didampingi guru piket.">${esc(s.catatan)}</textarea></div>
      </div>
      ${boleh ? `<div class="bilah-simpan"><span class="info" id="kInfo">${d.tersimpan ? '<span class="titik ok"></span>Tersimpan ' + esc(d.waktu.slice(11, 16)) + ' oleh ' + esc(d.oleh) : '<span class="titik"></span>Belum disimpan'}</span><span class="sp"></span>
        <button class="btn" id="kBatal">Batal</button><button class="btn utama" id="kSimpan">${ikon('cek')} Simpan absensi</button></div>` : ''}`}`;
    pasangGeser($('#kTgl', el), (t) => { if (this.st.ubah && !confirm('Perubahan belum disimpan. Pindah tanggal?')) return; location.hash = '#/kbm/' + t; });
    if (d.libur) return;
    this.pasangAksi(boleh);
  },
  baris(r, pilGuru, boleh) {
    const s = this.st, absen = r.status !== 'Hadir';
    const ditinggal = r.jamJadwal - r.jamHadir;
    const peng = s.peng.filter((p) => p.absen === r.kode);
    const terisi = peng.reduce((a, p) => a + (+p.jam || 0), 0);
    return `<div class="item ${absen ? 'sorot' : ''}" data-kode="${esc(r.kode)}">
      <span class="kode">${esc(r.kode)}</span>
      <div class="nama"><b>${esc(r.nama)}</b><span>${esc(r.mapel || '-')}</span></div>
      <div class="jam">${r.jamJadwal}<small>jam</small></div>
      <div class="seg-wrap">${boleh ? seg('status', ['Hadir', 'Sakit', 'Ijin', 'Lainnya'], r.status) : pil(r.status)}</div>
      <div class="ket-wrap"><input class="in kecil" data-f="keterangan" value="${esc(r.keterangan)}" placeholder="${absen ? 'Alasan, mis. surat dokter' : 'Keterangan (opsional)'}" ${boleh ? '' : 'disabled'} maxlength="200"></div>
      <div class="aksi-wrap baris">${absen ? `<label class="small muted nowrap">Masih mengajar <input class="in kecil angka" type="number" min="0" max="${r.jamJadwal}" data-f="jamHadir" value="${r.jamHadir}" ${boleh ? '' : 'disabled'}> jam</label>` : ''}</div>
      ${absen ? `<div class="panel-ganti"><div class="baris"><b>${ikon('tukar', 'sm')} Guru pengganti untuk ${esc(r.kode)}</b><span class="sp"></span>
          <span class="kuota pil ${terisi === ditinggal ? 'ok' : terisi > ditinggal ? 'Alpa' : 'peringatan'} polos">${terisi} / ${ditinggal} jam</span></div>
        ${peng.map((p) => `<div class="bar-ganti" data-i="${s.peng.indexOf(p)}">
          <select class="in kecil" data-p="pengganti" ${boleh ? '' : 'disabled'}>${opsiSelect(pilGuru.filter((g) => g.kode !== r.kode).map((g) => ({ v: g.kode, l: g.kode + ' — ' + g.nama })), p.pengganti, 'Pilih guru…')}</select>
          <input class="in kecil" type="number" min="1" max="${ditinggal}" data-p="jam" value="${esc(p.jam)}" ${boleh ? '' : 'disabled'} aria-label="Jam">
          ${boleh ? `<button class="btn ikon bahaya kecil" type="button" data-hapus-p aria-label="Hapus">${ikon('hapus', 'sm')}</button>` : '<span></span>'}</div>`).join('')}
        ${boleh && ditinggal > terisi ? `<button class="btn kecil mt" type="button" data-tambah-p>${ikon('plus', 'sm')} Tambah pengganti</button>` : ''}
        ${!peng.length && !boleh ? '<p class="small muted" style="margin:6px 0 0">Tidak ada pengganti.</p>' : ''}</div>` : ''}
    </div>`;
  },
  pasangAksi(boleh) {
    const el = this.el, s = this.st;
    const tandai = () => { s.ubah = true; const i = $('#kInfo', el); if (i) i.innerHTML = '<span class="titik"></span>Ada perubahan belum disimpan'; $('#kBerita', el).textContent = beritaLokal(s.rows, s.peng, s.d.hariKhusus); };
    const gambarUlang = () => { const y = window.scrollY; this.gambar(); s.ubah = true; tandai(); window.scrollTo(0, y); };
    const hk = $('#kHari', el);
    if (hk) hk.onclick = (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; s.statusHari = b.dataset.v; $$('button', hk).forEach((x) => x.classList.toggle('on', x === b)); tandai(); };
    const daftar = $('#kDaftar', el);
    daftar.addEventListener('ganti', (e) => {
      const kode = e.target.closest('[data-kode]').dataset.kode, r = s.rows.find((x) => x.kode === kode);
      r.status = e.detail.nilai;
      r.jamHadir = r.status === 'Hadir' ? r.jamJadwal : 0;
      if (r.status === 'Hadir') s.peng = s.peng.filter((p) => p.absen !== kode);
      else if (!s.peng.some((p) => p.absen === kode)) s.peng.push({ absen: kode, pengganti: '', jam: r.jamJadwal });
      gambarUlang();
    });
    daftar.addEventListener('input', (e) => {
      const it = e.target.closest('[data-kode]'); if (!it) return;
      const r = s.rows.find((x) => x.kode === it.dataset.kode);
      if (e.target.dataset.f === 'keterangan') { r.keterangan = e.target.value; tandai(); }
      if (e.target.dataset.p) { const p = s.peng[+e.target.closest('[data-i]').dataset.i]; p[e.target.dataset.p] = e.target.dataset.p === 'jam' ? +e.target.value : e.target.value; tandai(); }
    });
    daftar.addEventListener('change', (e) => {
      const it = e.target.closest('[data-kode]'); if (!it) return;
      const r = s.rows.find((x) => x.kode === it.dataset.kode);
      if (e.target.dataset.f === 'jamHadir') { r.jamHadir = Math.max(0, Math.min(+e.target.value || 0, r.jamJadwal)); gambarUlang(); }
      if (e.target.dataset.p) gambarUlang();
    });
    daftar.addEventListener('click', (e) => {
      const it = e.target.closest('[data-kode]'); if (!it) return;
      const kode = it.dataset.kode, r = s.rows.find((x) => x.kode === kode);
      if (e.target.closest('[data-tambah-p]')) { const sisa = r.jamJadwal - r.jamHadir - s.peng.filter((p) => p.absen === kode).reduce((a, p) => a + (+p.jam || 0), 0); s.peng.push({ absen: kode, pengganti: '', jam: Math.max(sisa, 1) }); gambarUlang(); }
      if (e.target.closest('[data-hapus-p]')) { s.peng.splice(+e.target.closest('[data-i]').dataset.i, 1); gambarUlang(); }
    });
    const cat = $('#kCatatan', el); if (cat) cat.oninput = () => { s.catatan = cat.value; tandai(); };
    const batal = $('#kBatal', el); if (batal) batal.onclick = () => { this.pasang(s.d); };
    const simpan = $('#kSimpan', el);
    if (simpan) simpan.onclick = () => sibuk(simpan, async () => {
      const kosongP = s.peng.filter((p) => !p.pengganti);
      if (kosongP.length && !(await konfirmasi('Ada pengganti belum dipilih', 'Baris pengganti tanpa nama guru akan diabaikan. Lanjut simpan?', 'Simpan'))) return;
      const j = await API.tulis('kbmSimpan', { tanggal: s.tgl, statusHari: s.statusHari, catatan: s.catatan, rows: s.rows.map((r) => ({ kode: r.kode, status: r.status, jamHadir: r.jamHadir, keterangan: r.keterangan })), pengganti: s.peng.filter((p) => p.pengganti && +p.jam > 0) });
      toast(j.message);
      const baru = Object.assign({}, s.d, { rows: s.rows, pengganti: s.peng.filter((p) => p.pengganti), statusHari: s.statusHari, catatan: s.catatan, berita: j.data.berita, tersimpan: true, waktu: j.data.waktu, oleh: App.user.nama });
      API.Store.set('kbm_' + s.tgl, baru);
      this.pasang(baru);
      API.Store.hapus('beranda');
      if (s.tgl === App.hariIni()) { App.boot.beranda.statusHari = s.statusHari; App.setBoot(App.boot); }
    });
  }
};

// ================= W-05 ABSEN PEMBINA EXKUL =================
HAL.exkul = {
  judul: 'Absen Guru Exkul',
  tab: 'hari',
  tampil(el, param) {
    this.el = el;
    this.tgl = this.tgl || App.hariIni();
    this.bulan = this.bulan || App.hariIni().slice(0, 7);
    el.innerHTML = `<div class="kepala"><div><h1>Absen Pembina Ekstrakurikuler</h1><p>Catat kehadiran pembina tiap sesi exkul dan lihat rekap bulanannya.</p></div></div>
      <div class="tab" id="xTab"><button data-t="hari" class="${this.tab === 'hari' ? 'on' : ''}">Absen hari ini</button><button data-t="rekap" class="${this.tab === 'rekap' ? 'on' : ''}">Rekap bulanan</button></div><div id="xIsi"></div>`;
    $('#xTab', el).onclick = (e) => { const b = e.target.closest('button'); if (!b) return; this.tab = b.dataset.t; this.tampil(el); };
    this.tab === 'hari' ? this.hari() : this.rekap();
  },
  hari() {
    const isi = $('#xIsi', this.el), tgl = this.tgl;
    isi.innerHTML = skel(3, 90);
    API.baca('exkulAmbil', { tanggal: tgl }, { cache: 'exkul_' + tgl, ttl: 15000 }).then((d) => {
      const boleh = tgl === App.hariIni() || (App.punya('operator') && tgl < App.hariIni());
      const guru = App.guruAktif();
      isi.innerHTML = `<div class="baris" style="margin-bottom:16px" id="xTgl">${pilihTanggal(tgl, App.hariIni())}<span class="small muted">${tglIndo(tgl)}</span></div>
        ${d.rows.length ? `<div class="grid g2" id="xDaftar">${d.rows.map((r, i) => `<div class="kartu" data-i="${i}">
            <div class="baris"><h3 style="margin:0">${esc(r.nama)}</h3><span class="sp"></span><span class="small muted mono">${esc(r.waktu || '')}</span></div>
            <label class="f mt"><span>Pembina</span><select class="in" data-f="kode" ${boleh ? '' : 'disabled'}>${opsiSelect(guru.map((g) => ({ v: g.kode, l: g.kode + ' — ' + g.nama })), r.kode, 'Belum ditentukan')}</select></label>
            ${boleh ? seg('status', ['Hadir', 'Sakit', 'Ijin', 'Lainnya'], r.status) : pil(r.status)}
            <input class="in mt" data-f="keterangan" value="${esc(r.keterangan)}" placeholder="Keterangan (opsional)" ${boleh ? '' : 'disabled'}></div>`).join('')}</div>
          ${boleh ? `<div class="bilah-simpan"><span class="info">${d.tersimpan ? '<span class="titik ok"></span>Sudah tersimpan' : '<span class="titik"></span>Belum disimpan'}</span><span class="sp"></span><button class="btn utama" id="xSimpan">${ikon('cek')} Simpan absen exkul</button></div>` : ''}`
        : `<div class="kartu">${kosong('exkul', 'Tidak ada jadwal exkul hari ' + namaHari(tgl), 'Jadwal exkul diatur Operator di Data Induk → Jadwal Exkul.')}</div>`}`;
      pasangGeser($('#xTgl', isi), (t) => { this.tgl = t; this.hari(); });
      const daftar = $('#xDaftar', isi);
      if (daftar) daftar.addEventListener('ganti', (e) => { d.rows[+e.target.closest('[data-i]').dataset.i].status = e.detail.nilai; });
      if (daftar) daftar.addEventListener('input', (e) => { const r = d.rows[+e.target.closest('[data-i]').dataset.i]; r[e.target.dataset.f] = e.target.value; });
      const b = $('#xSimpan', isi);
      if (b) b.onclick = () => sibuk(b, async () => { const j = await API.tulis('exkulSimpan', { tanggal: tgl, rows: d.rows }); toast(j.message); d.tersimpan = true; API.Store.set('exkul_' + tgl, d); this.hari(); });
    }).catch((e) => { isi.innerHTML = kosong('awas', 'Gagal memuat', esc(e.message)); });
  },
  rekap() {
    const isi = $('#xIsi', this.el), bulan = this.bulan;
    isi.innerHTML = skel(4);
    API.baca('rekapExkul', { bulan }).then((d) => {
      const tabel = `<div class="tabel-wrap"><table class="t"><thead><tr><th>Tanggal</th><th>Exkul</th><th>Pembina</th><th>Status</th><th>Keterangan</th></tr></thead><tbody>
        ${d.rows.map((r) => `<tr><td class="nowrap">${tglIndo(r.tanggal)}</td><td>${esc(r.exkul)}</td><td>${esc(r.pembina)}</td><td>${pil(r.status)}</td><td>${esc(r.keterangan)}</td></tr>`).join('') || `<tr><td colspan="5">${kosong('kal', 'Belum ada data bulan ini', '')}</td></tr>`}</tbody></table></div>`;
      const ringkas = `<div class="tabel-wrap mt"><table class="t"><thead><tr><th>Pembina</th><th class="num">Hadir</th><th class="num">Sakit</th><th class="num">Ijin</th><th class="num">Lainnya</th><th class="num">Total sesi</th></tr></thead><tbody>
        ${d.perPembina.map((p) => `<tr><td>${esc(p.pembina || '-')}</td><td class="num">${p.Hadir}</td><td class="num">${p.Sakit}</td><td class="num">${p.Ijin}</td><td class="num">${p.Lainnya}</td><td class="num"><b>${p.total}</b></td></tr>`).join('') || '<tr><td colspan="6" class="muted">—</td></tr>'}</tbody></table></div>`;
      isi.innerHTML = `<div class="baris" style="margin-bottom:16px" id="xBln">${pilihBulan('bulan', bulan)}<span class="sp"></span><button class="btn utama" id="xCetak">${ikon('cetak')} Cetak / Unduh PDF</button></div>
        <div class="kartu"><h3>Sesi exkul — ${bulanIndo(bulan)}</h3>${tabel}<h3 class="mt">Ringkasan per pembina</h3>${ringkas}</div>`;
      pasangGeser($('#xBln', isi), (b) => { this.bulan = b; this.rekap(); });
      $('#xCetak', isi).onclick = () => cetak({ judul: 'Rekap Kehadiran Pembina Ekstrakurikuler', periode: 'Bulan ' + bulanIndo(bulan), isi: tabel.replace(/class="pil [^"]*"/g, '') + '<br>' + ringkas });
    }).catch((e) => { isi.innerHTML = kosong('awas', 'Gagal memuat', esc(e.message)); });
  }
};

// ================= W-06 ABSEN SISWA =================
HAL.siswa = {
  judul: 'Absen Siswa',
  st: null,
  tampil(el, param, ulang) {
    if (ulang && this.st && this.st.ubah) return;
    this.el = el;
    const wk = App.punya('walikelas') && !App.punya('operator');
    this.kelas = wk ? App.user.kelas : (this.kelas || (App.kelas()[0] || {}).id || '1');
    this.tgl = param || this.tgl || App.hariIni();
    el.innerHTML = `<div class="kepala"><div><h1>Absen Siswa — Kelas ${esc(this.kelas)}</h1><p>${tglIndo(this.tgl)}</p></div></div>${skel(8, 48)}`;
    this.muat();
  },
  muat() {
    const k = 'siswa_' + this.kelas + '_' + this.tgl, tgl = this.tgl, kelas = this.kelas;
    API.baca('siswaAmbil', { tanggal: tgl, kelas }, { cache: k, ttl: 15000, onSegar: (d) => { if (!this.st.ubah && this.tgl === tgl && this.kelas === kelas) this.pasang(d); } })
      .then((d) => this.pasang(d)).catch((e) => { this.el.innerHTML = kosong('awas', 'Gagal memuat', esc(e.message), '<button class="btn" onclick="HAL.siswa.muat()">Coba lagi</button>'); });
  },
  pasang(d) { this.st = { d, rows: d.rows.map((r) => Object.assign({}, r)), ubah: false }; this.gambar(); },
  gambar() {
    const el = this.el, s = this.st, d = s.d;
    const boleh = !d.libur && d.tanggal <= App.hariIni() && (d.tanggal === App.hariIni() || App.punya('operator'));
    const h = { Hadir: 0, Sakit: 0, Ijin: 0, Alpa: 0 }; s.rows.forEach((r) => h[r.status]++);
    const alpa = s.rows.filter((r) => r.status === 'Alpa');
    const tpl = App.boot.pengaturan.TEMPLATE_WA_ALPA || '';
    const contoh = alpa[0] ? tpl.replace(/\{(\w+)\}/g, (m, k) => ({ nama_wali: alpa[0].namaWali || 'Wali Murid', nama_siswa: alpa[0].nama, kelas: d.kelas, hari: namaHari(d.tanggal), tanggal: tglIndo(d.tanggal, 'tanpaHari'), nama_madrasah: App.boot.pengaturan.NAMA_MADRASAH }[k] || m)) : '';
    const waAktif = String(App.boot.pengaturan.NOTIF_WA_AKTIF).toUpperCase() === 'YA';
    const opsKelas = App.punya('operator') ? `<select class="in" id="sKelas" style="width:auto">${opsiSelect(App.kelas().map((k) => ({ v: k.id, l: k.nama })), d.kelas)}</select>` : '';
    el.innerHTML = `
      <div class="kepala"><div><h1>Absen Siswa — Kelas ${esc(d.kelas)}</h1><p>${tglIndo(d.tanggal)} · dicatat sekali sehari oleh walikelas.</p></div>
        <div class="aksi" id="sTgl">${opsKelas}${pilihTanggal(d.tanggal, App.hariIni())}</div></div>
      ${d.libur ? `<div class="banner biru">${ikon('kal')}<div>Hari libur — absensi siswa tidak diperlukan.</div></div>` : ''}
      ${!boleh && !d.libur ? `<div class="banner biru">${ikon('info')}<div>Mode lihat saja. Hanya Operator yang dapat mengubah absensi selain hari ini.</div></div>` : ''}
      <div class="grid g5">
        <div class="kartu stat"><div class="lbl">Siswa</div><div class="ang">${s.rows.length}</div></div>
        <div class="kartu stat"><div class="lbl">${pil('Hadir')}</div><div class="ang" style="color:var(--hadir)">${h.Hadir}</div></div>
        <div class="kartu stat"><div class="lbl">${pil('Sakit')}</div><div class="ang" style="color:var(--sakit)">${h.Sakit}</div></div>
        <div class="kartu stat"><div class="lbl">${pil('Ijin')}</div><div class="ang" style="color:var(--ijin)">${h.Ijin}</div></div>
        <div class="kartu stat"><div class="lbl">${pil('Alpa')}</div><div class="ang" style="color:var(--alpa)">${h.Alpa}</div></div>
      </div>
      ${alpa.length && boleh ? `<div class="banner merah mt">${ikon('wa')}<div><b>${alpa.length} siswa Alpa</b> (tanpa keterangan). ${waAktif ? 'Pesan WhatsApp ke wali murid dikirim otomatis setelah Anda menekan Simpan.' : 'Notifikasi WhatsApp sedang dimatikan Operator.'}
        ${alpa.some((a) => !a.adaWa) ? '<br>Belum ada nomor WA wali: ' + esc(alpa.filter((a) => !a.adaWa).map((a) => a.nama).join(', ')) + '.' : ''}</div></div>` : ''}
      <div class="grid ${contoh ? 'g-2-1' : ''} mt">
        <div class="kartu siswa" style="padding:0;overflow:hidden">
          <div class="baris" style="padding:14px 16px"><div class="cari" style="flex:1;min-width:180px">${ikon('cari')}<input class="in" id="sCari" placeholder="Cari nama atau NIS"></div>
            ${boleh ? `<button class="btn" id="sSemua">${ikon('cek')} Tandai semua Hadir</button>` : ''}</div>
          <div class="daftar" id="sDaftar">${s.rows.length ? s.rows.map((r, i) => `<div class="item ${r.status === 'Alpa' ? 'merah' : ''}" data-i="${i}" data-cari="${esc((r.nama + ' ' + r.nis).toLowerCase())}">
              <span class="muted mono small">${String(i + 1).padStart(2, '0')}</span>
              <div class="nama"><b>${esc(r.nama)}</b><span class="mono">${esc(r.nis || '-')}</span>${r.lp ? ' <span>· ' + esc(r.lp) + '</span>' : ''}${r.status === 'Alpa' && !r.adaWa ? ' <span class="pil Alpa polos" style="margin-left:4px">tanpa no. WA</span>' : ''}</div>
              <div class="seg-wrap">${boleh ? seg('status', ['Hadir', 'Sakit', 'Ijin', 'Alpa'], r.status) : pil(r.status)}</div>
              <div class="ket-wrap"><input class="in kecil" data-f="keterangan" value="${esc(r.keterangan)}" placeholder="${r.status === 'Sakit' || r.status === 'Ijin' ? 'mis. surat dari orang tua' : 'Catatan'}" ${boleh ? '' : 'disabled'} maxlength="200"></div></div>`).join('')
            : kosong('siswa', 'Belum ada siswa di kelas ini', App.punya('operator') ? 'Tambahkan lewat Data Induk → Siswa atau Impor.' : 'Minta Operator menambahkan data siswa.')}</div></div>
        ${contoh ? `<div class="kartu"><h3>${ikon('wa', 'sm')} Pratinjau pesan WhatsApp</h3><p class="ket">Untuk wali ${esc(alpa[0].nama)}${alpa.length > 1 ? ' (dan ' + (alpa.length - 1) + ' lainnya)' : ''}.</p><div class="wa-bubble">${esc(contoh)}</div></div>` : ''}
      </div>
      ${boleh && s.rows.length ? `<div class="bilah-simpan"><span class="info" id="sInfo">${d.tersimpan ? '<span class="titik ok"></span>Sudah tersimpan hari ini' : '<span class="titik"></span>Belum disimpan'}</span><span class="sp"></span>
        <button class="btn utama" id="sSimpan">${ikon('cek')} Simpan absensi${alpa.length && waAktif ? ' & kirim WA (' + alpa.length + ')' : ''}</button></div>` : ''}`;
    pasangGeser($('#sTgl', el), (t) => { if (s.ubah && !confirm('Perubahan belum disimpan. Pindah tanggal?')) return; this.tgl = t; location.hash = '#/siswa/' + t; });
    const sk = $('#sKelas', el); if (sk) sk.onchange = () => { this.kelas = sk.value; this.st.ubah = false; this.tampil(el, this.tgl); };
    const gambarUlang = () => { const y = window.scrollY, q = $('#sCari', el).value; s.ubah = true; this.gambar(); $('#sCari', el).value = q; saring(); window.scrollTo(0, y); const i = $('#sInfo', el); if (i) i.innerHTML = '<span class="titik"></span>Ada perubahan belum disimpan'; };
    const saring = () => { const q = $('#sCari', el).value.toLowerCase().trim(); $$('#sDaftar .item', el).forEach((it) => { it.hidden = q && it.dataset.cari.indexOf(q) < 0; }); };
    $('#sCari', el).oninput = debounce(saring, 200);
    const daftar = $('#sDaftar', el);
    daftar.addEventListener('ganti', (e) => { s.rows[+e.target.closest('[data-i]').dataset.i].status = e.detail.nilai; gambarUlang(); });
    daftar.addEventListener('input', (e) => { if (e.target.dataset.f) { s.rows[+e.target.closest('[data-i]').dataset.i].keterangan = e.target.value; s.ubah = true; } });
    const semua = $('#sSemua', el); if (semua) semua.onclick = () => { s.rows.forEach((r) => { r.status = 'Hadir'; }); gambarUlang(); };
    const simpan = $('#sSimpan', el);
    if (simpan) simpan.onclick = () => sibuk(simpan, async () => {
      const j = await API.tulis('siswaSimpan', { tanggal: d.tanggal, kelas: d.kelas, rows: s.rows.map((r) => ({ siswaId: r.siswaId, status: r.status, keterangan: r.keterangan })) });
      toast(j.message);
      const baru = Object.assign({}, d, { rows: s.rows, tersimpan: true });
      API.Store.set('siswa_' + d.kelas + '_' + d.tanggal, baru); API.Store.hapus('beranda');
      this.pasang(baru);
    });
  }
};
