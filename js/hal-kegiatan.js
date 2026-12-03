/* hal-kegiatan.js — W-07 Kegiatan Saya & W-08 Absen Kegiatan, Foto & Berita Acara. */
HAL.kegiatan = {
  judul: 'Kegiatan & Istighosah',
  saring: { q: '', jenis: '' },
  tampil(el, param, ulang) {
    this.el = el;
    if (param) return this.detail(param, ulang);
    el.innerHTML = `<div class="kepala"><div><h1>${App.punya('operator', 'kepsek') ? 'Kegiatan & Istighosah' : 'Kegiatan Saya'}</h1><p>Istighosah bulanan dan kegiatan evenan: absensi guru & siswa, foto, dan berita acara.</p></div>
      <div class="aksi">${App.punya('operator', 'pj') ? `<button class="btn utama" id="gBaru">${ikon('plus')} Buat kegiatan</button>` : ''}</div></div>
      <div class="kartu"><div class="baris" style="margin-bottom:14px"><div class="cari" style="flex:1;min-width:200px">${ikon('cari')}<input class="in" id="gCari" placeholder="Cari nama kegiatan" value="${esc(this.saring.q)}"></div>
        ${seg('jenis', [{ v: '', l: 'Semua' }, 'Istighosah', 'Evenan'], this.saring.jenis, 'netral')}</div><div id="gDaftar">${skel(4, 72)}</div></div>`;
    const b = $('#gBaru', el); if (b) b.onclick = () => this.form();
    $('#gCari', el).oninput = debounce((e) => { this.saring.q = e.target.value; this.gambarDaftar(); }, 200);
    el.querySelector('[data-seg=jenis]').addEventListener('ganti', (e) => { this.saring.jenis = e.detail.nilai; this.gambarDaftar(); });
    API.baca('kegiatanDaftar', {}, { cache: 'kegiatan', ttl: 15000, onSegar: (d) => { this.daftar = d; this.gambarDaftar(); } })
      .then((d) => { this.daftar = d; this.gambarDaftar(); }).catch((e) => { $('#gDaftar', el).innerHTML = kosong('awas', 'Gagal memuat', esc(e.message)); });
  },
  gambarDaftar() {
    const w = $('#gDaftar', this.el); if (!w || !this.daftar) return;
    const q = this.saring.q.toLowerCase();
    const list = this.daftar.filter((k) => (!this.saring.jenis || k.jenis === this.saring.jenis) && (!q || k.nama.toLowerCase().includes(q)));
    w.innerHTML = list.length ? `<div class="daftar-keg">${list.map((k) => {
      const p = k.tanggal.split('-');
      return `<a class="keg ${k.jenis === 'Istighosah' ? 'istighosah' : ''}" href="#/kegiatan/${esc(k.id)}"><div class="tglbox"><b>${+p[2]}</b><small>${BLN[+p[1] - 1]} ${p[0].slice(2)}</small></div>
        <div style="min-width:0"><h4>${esc(k.nama)}</h4><div class="small muted">${namaHari(k.tanggal)}${k.waktu ? ' · ' + esc(k.waktu) : ''}${k.tempat ? ' · ' + esc(k.tempat) : ''} · PJ ${esc(k.namaPj)}</div></div><span class="sp"></span>
        <div style="text-align:right">${pil(k.jenis)}<div class="small muted mt" style="margin-top:4px">${k.absen.total ? k.absen.hadir + '/' + k.absen.total + ' hadir' : 'Belum diabsen'}${k.foto.length ? ' · ' + k.foto.length + ' foto' : ''}</div></div></a>`;
    }).join('')}</div>` : kosong('bulan', this.daftar.length ? 'Tidak ada yang cocok' : 'Belum ada kegiatan', App.punya('operator', 'pj') && !this.daftar.length ? 'Buat istighosah bulan ini dengan tombol Buat kegiatan.' : '');
  },
  form(k) {
    const op = App.punya('operator');
    k = k || { jenis: 'Istighosah', tanggal: App.hariIni(), peserta: 'Semua', kelas: '', pjId: op ? '' : App.user.id };
    const kelasDipilih = String(k.kelas || '').split(',');
    modal({
      judul: k.id ? 'Ubah kegiatan' : 'Buat kegiatan',
      isi: `<label class="f"><span>Nama kegiatan</span><input class="in" name="nama" value="${esc(k.nama || '')}" placeholder="mis. Istighosah Awal Bulan Desember" required></label>
        <div class="grid g2" style="gap:0 12px"><label class="f"><span>Jenis</span><select class="in" name="jenis">${opsiSelect(['Istighosah', 'Evenan'], k.jenis)}</select></label>
        <label class="f"><span>Tanggal</span><input class="in" type="date" name="tanggal" value="${esc(k.tanggal)}" required></label>
        <label class="f"><span>Waktu</span><input class="in" name="waktu" value="${esc(k.waktu || '')}" placeholder="06.30 - 07.30"></label>
        <label class="f"><span>Tempat</span><input class="in" name="tempat" value="${esc(k.tempat || '')}" placeholder="Halaman madrasah"></label></div>
        <div class="f"><span style="display:block;margin-bottom:6px;font-weight:500">Peserta</span>
          ${['Semua', 'Kelas', 'Guru'].map((p) => `<label class="cek"><input type="radio" name="peserta" value="${p}" ${k.peserta === p ? 'checked' : ''}> ${p === 'Semua' ? 'Semua guru & siswa kelas 1–6' : p === 'Kelas' ? 'Guru & siswa kelas tertentu' : 'Guru saja'}</label>`).join('')}</div>
        <div id="fKelas" class="baris" ${k.peserta === 'Kelas' ? '' : 'hidden'} style="margin-bottom:14px">${App.kelas().map((c) => `<label class="cek" style="min-height:36px;margin-right:8px"><input type="checkbox" name="kelas" value="${esc(c.id)}" ${kelasDipilih.includes(String(c.id)) ? 'checked' : ''}> ${esc(c.nama)}</label>`).join('')}</div>
        ${op ? `<label class="f"><span>Penanggung jawab (Guru PJ)</span><select class="in" name="pjId">${opsiSelect((App.boot.daftarPj || []).map((p) => ({ v: p.id, l: p.nama })), k.pjId, 'Pilih guru PJ…')}</select>
          <small>Daftar ini berisi akun dengan peran Guru PJ (atur di Akun Pengguna).</small></label>` : ''}`,
      tombol: [{ label: 'Batal' }, { label: k.id ? 'Simpan perubahan' : 'Buat kegiatan', kelas: 'utama', aksi: async (d, v) => {
        if (!v.nama) throw new Error('Nama kegiatan wajib diisi.');
        const j = await API.tulis('kegiatanSimpan', Object.assign({ id: k.id }, v));
        toast(j.message); API.Store.hapus('kegiatan');
        if (k.id) { API.Store.hapus('keg_' + k.id); this.detail(k.id); } else location.hash = '#/kegiatan/' + j.data.id;
      } }],
      saatBuka: (d) => { $$('[name=peserta]', d).forEach((r) => (r.onchange = () => { $('#fKelas', d).hidden = r.value !== 'Kelas' || !r.checked; })); }
    });
  },
  // ---------- Detail (W-08) ----------
  detail(id, ulang) {
    const el = this.el;
    if (ulang && this.st && this.st.ubah) return;
    if (!this.st || this.st.id !== id) { this.tab = 'guru'; el.innerHTML = `<a class="btn hantu" href="#/kegiatan">${ikon('kiri')} Kembali</a>${skel(6)}`; }
    API.baca('kegiatanAbsenAmbil', { id }, { cache: 'keg_' + id, ttl: 15000, onSegar: (d) => { if (this.st && this.st.id === id && !this.st.ubah) this.pasang(d); } })
      .then((d) => this.pasang(d)).catch((e) => { el.innerHTML = `<a class="btn hantu" href="#/kegiatan">${ikon('kiri')} Kembali</a>` + kosong('awas', 'Gagal memuat kegiatan', esc(e.message)); });
  },
  pasang(d) {
    this.st = { id: d.kegiatan.id, d, guru: d.guru.map((x) => Object.assign({}, x)), siswa: d.siswa.map((x) => Object.assign({}, x)), ubah: false, kelasF: '' };
    this.gambar();
  },
  bolehTulis() { const k = this.st.d.kegiatan; return App.punya('operator') || (App.punya('pj') && k.pjId === App.user.id); },
  gambar() {
    const el = this.el, s = this.st, k = s.d.kegiatan, boleh = this.bolehTulis(), belum = k.tanggal > App.hariIni();
    const hitung = (l) => l.reduce((a, x) => { a[x.status]++; return a; }, { Hadir: 0, Sakit: 0, Ijin: 0, Alpa: 0 });
    const hg = hitung(s.guru), hs = hitung(s.siswa);
    const tabs = [['guru', 'Absen guru (' + s.guru.length + ')'], s.siswa.length ? ['siswa', 'Absen siswa (' + s.siswa.length + ')'] : null, ['berkas', 'Foto & berita acara']].filter(Boolean);
    el.innerHTML = `<a class="btn hantu" href="#/kegiatan" style="margin-bottom:8px">${ikon('kiri')} Semua kegiatan</a>
      <div class="kepala"><div><div style="margin-bottom:6px">${pil(k.jenis)}</div><h1>${esc(k.nama)}</h1>
        <p>${tglIndo(k.tanggal)}${k.waktu ? ' · ' + esc(k.waktu) : ''}${k.tempat ? ' · ' + esc(k.tempat) : ''} · Peserta: ${k.peserta === 'Semua' ? 'semua guru & siswa' : k.peserta === 'Kelas' ? 'guru & kelas ' + esc(k.kelas) : 'guru saja'}</p></div>
        <div class="aksi">${boleh ? `<button class="btn" id="dUbah">${ikon('ubah')} Ubah</button>` : ''}${App.punya('operator') ? `<button class="btn bahaya" id="dHapus">${ikon('hapus')} Hapus</button>` : ''}
          <a class="btn" href="#/rekap">${ikon('cetak')} Cetak rekap</a></div></div>
      ${belum ? `<div class="banner biru">${ikon('info')}<div>Kegiatan belum berlangsung. Absensi bisa diisi mulai ${tglIndo(k.tanggal)}.</div></div>` : ''}
      <div class="grid g4" style="margin-bottom:16px">
        <div class="kartu stat"><div class="lbl">Guru hadir</div><div class="ang">${hg.Hadir}<small>/ ${s.guru.length}</small></div></div>
        <div class="kartu stat"><div class="lbl">Siswa hadir</div><div class="ang">${hs.Hadir}<small>/ ${s.siswa.length}</small></div></div>
        <div class="kartu stat"><div class="lbl">Tidak hadir</div><div class="ang" style="color:var(--alpa)">${s.guru.length + s.siswa.length - hg.Hadir - hs.Hadir}</div><div class="small muted">Sakit ${hg.Sakit + hs.Sakit} · Ijin ${hg.Ijin + hs.Ijin} · Alpa ${hg.Alpa + hs.Alpa}</div></div>
        <div class="kartu stat"><div class="lbl">Dokumentasi</div><div class="ang">${k.foto.length}<small>foto</small></div><div class="small muted">${k.beritaAcara.length} berita acara</div></div></div>
      <div class="tab" id="dTab">${tabs.map((t) => `<button data-t="${t[0]}" class="${this.tab === t[0] ? 'on' : ''}">${t[1]}</button>`).join('')}</div>
      <div id="dIsi"></div>`;
    $('#dTab', el).onclick = (e) => { const b = e.target.closest('button'); if (!b) return; this.tab = b.dataset.t; this.gambar(); };
    const u = $('#dUbah', el); if (u) u.onclick = () => this.form(Object.assign({}, k));
    const hp = $('#dHapus', el); if (hp) hp.onclick = async () => {
      if (!(await konfirmasi('Hapus kegiatan ini?', 'Kegiatan <b>' + esc(k.nama) + '</b> akan dihapus dari daftar. Foto di Google Drive tidak ikut terhapus.', 'Hapus', 'bahaya'))) return;
      try { const j = await API.tulis('kegiatanHapus', { id: k.id }); toast(j.message); API.Store.hapus('kegiatan'); location.hash = '#/kegiatan'; } catch (e) { toast(e.message, 'galat'); }
    };
    if (this.tab === 'berkas') return this.berkas(boleh);
    this.absen(this.tab, boleh && !belum);
  },
  absen(jenis, boleh) {
    const isi = $('#dIsi', this.el), s = this.st, list = s[jenis];
    const kelasAda = [...new Set(s.siswa.map((x) => x.kelas))];
    isi.innerHTML = `<div class="kartu siswa" style="padding:0;overflow:hidden">
      <div class="baris" style="padding:14px 16px"><div class="cari" style="flex:1;min-width:180px">${ikon('cari')}<input class="in" id="aCari" placeholder="Cari nama"></div>
        ${jenis === 'siswa' && kelasAda.length > 1 ? `<select class="in" id="aKelas" style="width:auto">${opsiSelect(kelasAda.map((c) => ({ v: c, l: 'Kelas ' + c })), s.kelasF, 'Semua kelas')}</select>` : ''}
        ${boleh ? `<button class="btn" id="aSemua">${ikon('cek')} Semua Hadir</button>` : ''}</div>
      <div class="daftar" id="aDaftar">${list.map((x, i) => `<div class="item ${x.status === 'Alpa' ? 'merah' : ''}" data-i="${i}" data-k="${esc(x.kelas || '')}" data-cari="${esc(x.nama.toLowerCase())}">
        <span class="${jenis === 'guru' ? 'kode' : 'muted small mono'}">${jenis === 'guru' ? esc(x.info) : 'K' + esc(x.kelas)}</span>
        <div class="nama"><b>${esc(x.nama)}</b><span class="mono">${esc(jenis === 'siswa' ? x.info || '' : '')}</span></div>
        <div class="seg-wrap">${boleh ? seg('status', ['Hadir', 'Sakit', 'Ijin', 'Alpa'], x.status) : pil(x.status)}</div>
        <div class="ket-wrap"><input class="in kecil" data-f value="${esc(x.keterangan)}" placeholder="Keterangan" ${boleh ? '' : 'disabled'}></div></div>`).join('') || kosong('siswa', 'Tidak ada peserta', '')}</div></div>
      ${boleh ? `<div class="bilah-simpan"><span class="info" id="aInfo">${s.d.tersimpan ? '<span class="titik ok"></span>Sudah tersimpan' : '<span class="titik"></span>Belum disimpan'}</span><span class="sp"></span><button class="btn utama" id="aSimpan">${ikon('cek')} Simpan absensi kegiatan</button></div>` : ''}`;
    const saring = () => { const q = $('#aCari', isi).value.toLowerCase(), k = s.kelasF; $$('#aDaftar .item', isi).forEach((it) => { it.hidden = (q && !it.dataset.cari.includes(q)) || (k && it.dataset.k !== k); }); };
    $('#aCari', isi).oninput = debounce(saring, 200);
    const ak = $('#aKelas', isi); if (ak) ak.onchange = () => { s.kelasF = ak.value; saring(); };
    saring();
    const tandai = () => { s.ubah = true; const i = $('#aInfo', isi); if (i) i.innerHTML = '<span class="titik"></span>Ada perubahan belum disimpan'; };
    const d = $('#aDaftar', isi);
    d.addEventListener('ganti', (e) => { const it = e.target.closest('[data-i]'); list[+it.dataset.i].status = e.detail.nilai; it.classList.toggle('merah', e.detail.nilai === 'Alpa'); tandai(); });
    d.addEventListener('input', (e) => { if (e.target.hasAttribute('data-f')) { list[+e.target.closest('[data-i]').dataset.i].keterangan = e.target.value; tandai(); } });
    const sm = $('#aSemua', isi); if (sm) sm.onclick = () => { list.forEach((x) => { x.status = 'Hadir'; }); s.ubah = true; this.absen(jenis, boleh); tandai(); };
    const b = $('#aSimpan', isi);
    if (b) b.onclick = () => sibuk(b, async () => {
      const rows = s.guru.map((x) => ({ jenis: 'guru', refId: x.refId, status: x.status, keterangan: x.keterangan })).concat(s.siswa.map((x) => ({ jenis: 'siswa', refId: x.refId, status: x.status, keterangan: x.keterangan })));
      const j = await API.tulis('kegiatanAbsenSimpan', { id: s.id, rows });
      toast(j.message);
      const baru = Object.assign({}, s.d, { guru: s.guru, siswa: s.siswa, tersimpan: true });
      API.Store.set('keg_' + s.id, baru); API.Store.hapus('kegiatan');
      this.pasang(baru);
    });
  },
  berkas(boleh) {
    const isi = $('#dIsi', this.el), s = this.st, k = s.d.kegiatan;
    isi.innerHTML = `<div class="grid g2">
      <div class="kartu"><h3>Foto kegiatan</h3><p class="ket">Foto diperkecil otomatis sebelum diunggah, lalu disimpan di Google Drive madrasah.</p>
        ${boleh ? `<label class="dropzone">${ikon('unggah')}<div><b>Pilih foto</b> — bisa beberapa sekaligus</div><input type="file" accept="image/*" multiple hidden id="bFoto"></label>` : ''}
        <div class="galeri" id="bGaleri">${k.foto.map((f) => `<figure data-id="${esc(f.id)}"><div class="skel" style="width:100%;height:100%"></div>${boleh ? `<button type="button" data-hapus="${esc(f.id)}" aria-label="Hapus foto">${ikon('hapus', 'sm')}</button>` : ''}</figure>`).join('')}</div>
        ${!k.foto.length ? '<p class="small muted mt">Belum ada foto.</p>' : ''}</div>
      <div class="kartu"><h3>Berita acara</h3><p class="ket">Dokumen PDF, Word, atau foto berita acara (maks. 10 MB).</p>
        ${boleh ? `<label class="dropzone">${ikon('berkas')}<div><b>Pilih berkas berita acara</b></div><input type="file" accept=".pdf,.doc,.docx,image/*" hidden id="bBa"></label>` : ''}
        <div class="mt">${k.beritaAcara.map((f) => `<div class="baris" style="padding:10px 0;border-bottom:1px solid var(--line)">${ikon('berkas')}<div style="min-width:0;flex:1"><b class="small" style="word-break:break-all">${esc(f.nama)}</b><div class="small muted">${Math.round(f.ukuran / 1024)} KB · ${esc(String(f.waktu).slice(0, 16))}</div></div>
          <button class="btn kecil" data-buka="${esc(f.id)}">${ikon('mata', 'sm')} Buka</button>${boleh ? `<button class="btn kecil bahaya ikon" data-hapus="${esc(f.id)}" aria-label="Hapus">${ikon('hapus', 'sm')}</button>` : ''}</div>`).join('') || '<p class="small muted">Belum ada berita acara.</p>'}</div></div></div>`;
    // Muat thumbnail satu per satu (dari simpanan lokal bila ada).
    $$('#bGaleri figure', isi).forEach(async (fig) => {
      const id = fig.dataset.id, c = API.Store.get('thumb_' + id);
      let url = c && c.d;
      if (!url) { try { url = await API.baca('berkasThumb', { id }); if (url) API.Store.set('thumb_' + id, url); } catch (e) { url = null; } }
      const sk = $('.skel', fig); if (!sk) return;
      sk.outerHTML = url ? `<img src="${url}" alt="Foto kegiatan" data-buka="${esc(id)}" style="cursor:zoom-in">` : `<div class="muted small" data-buka="${esc(id)}" style="cursor:pointer;padding:8px;text-align:center">${ikon('gambar')}<br>Buka foto</div>`;
    });
    isi.onclick = async (e) => {
      const bk = e.target.closest('[data-buka]');
      if (bk) { try { toast('Membuka berkas…', 'info'); const f = await API.baca('berkasAmbil', { id: bk.dataset.buka }); bukaBase64(f.nama, f.mime, f.data); } catch (er) { toast(er.message, 'galat'); } return; }
      const hp = e.target.closest('[data-hapus]');
      if (hp && await konfirmasi('Hapus berkas?', 'Berkas dipindahkan ke tempat sampah Google Drive.', 'Hapus', 'bahaya')) {
        try { const j = await API.tulis('berkasHapus', { kegiatanId: k.id, fileId: hp.dataset.hapus }); toast(j.message); ['foto', 'beritaAcara'].forEach((x) => { k[x] = k[x].filter((f) => f.id !== hp.dataset.hapus); }); API.Store.set('keg_' + k.id, s.d); this.gambar(); } catch (er) { toast(er.message, 'galat'); }
      }
    };
    const unggah = async (files, jenis) => {
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        try {
          toast('Mengunggah ' + (i + 1) + ' dari ' + files.length + '…', 'info');
          const data = jenis === 'foto' ? await kompresFoto(f) : await bacaBerkas(f);
          if (jenis !== 'foto' && f.size > 10 * 1024 * 1024) throw new Error(f.name + ' lebih dari 10 MB.');
          const j = await API.tulis('berkasUnggah', { kegiatanId: k.id, jenis, nama: jenis === 'foto' ? f.name.replace(/\.\w+$/, '') + '.jpg' : f.name, mime: jenis === 'foto' ? 'image/jpeg' : f.type || 'application/octet-stream', data });
          k[jenis === 'foto' ? 'foto' : 'beritaAcara'].push(j.data);
        } catch (er) { toast(er.message, 'galat'); }
      }
      API.Store.set('keg_' + k.id, s.d); API.Store.hapus('kegiatan');
      toast('Unggahan selesai.'); this.gambar();
    };
    const bf = $('#bFoto', isi); if (bf) bf.onchange = () => unggah(Array.from(bf.files), 'foto');
    const bb = $('#bBa', isi); if (bb) bb.onchange = () => unggah(Array.from(bb.files), 'ba');
  }
};
