/* hal-tpq.js — Absen ustadz TPQ KH. Sarbuyan, Rekap TPQ, dan Data TPQ. */
const HARI_PENDEK = { Ahad: 'Ah', Senin: 'Sn', Selasa: 'Sl', Rabu: 'Rb', Kamis: 'Km', Jumat: 'Jm', Sabtu: 'Sb' };
const tpqUstadz = () => ((App.boot.tpq || {}).ustadz || []).filter((u) => String(u.aktif).toUpperCase() !== 'TIDAK');
const tpqNama = (k) => (((App.boot.tpq || {}).ustadz || []).find((u) => u.kode === k) || {}).nama || k;

// ================= ABSEN USTADZ TPQ =================
HAL.tpq = {
  judul: 'Absen Ustadz TPQ',
  st: null,
  tampil(el, param, ulang) {
    if (ulang && this.st && this.st.ubah) return;
    this.el = el;
    const tgl = param || App.hariIni();
    el.innerHTML = `<div class="kepala"><div><h1>Absen Ustadz/Ustadzah TPQ</h1><p>${tglIndo(tgl)}</p></div></div>${skel(4, 90)}`;
    API.baca('tpqAmbil', { tanggal: tgl }, { cache: 'tpq_' + tgl, ttl: 15000, onSegar: (d) => { if (this.st && this.st.d.tanggal === tgl && !this.st.ubah) this.pasang(d); } })
      .then((d) => this.pasang(d)).catch((e) => { el.innerHTML = kosong('awas', 'Gagal memuat', esc(e.message)); });
  },
  pasang(d) { this.st = { d, kel: d.kelompok.map((k) => JSON.parse(JSON.stringify(k))), ubah: false }; this.gambar(); },
  boleh() { const t = this.st.d.tanggal; return t <= App.hariIni() && (t === App.hariIni() || App.punya('operator', 'kepalatpq')); },
  gambar() {
    const el = this.el, s = this.st, d = s.d, boleh = this.boleh();
    el.innerHTML = `<div class="kepala"><div><h1>Absen Ustadz/Ustadzah TPQ</h1><p>${tglIndo(d.tanggal)} · Pembiasaan &amp; Mengaji. Pagi &amp; Siang: Senin–Kamis, Malam: setiap hari.</p></div>
        <div class="aksi" id="tTgl">${pilihTanggal(d.tanggal, App.hariIni())}</div></div>
      ${!boleh ? `<div class="banner biru">${ikon('info')}<div>Mode lihat saja. ${d.tanggal > App.hariIni() ? 'Tanggal ini belum terjadi.' : 'Hanya Kepala TPQ atau Operator yang dapat mengubah absensi selain hari ini.'}</div></div>` : ''}
      <div id="tKel">${s.kel.map((k, ki) => this.kartu(k, ki, boleh)).join('')}</div>
      ${boleh ? `<div class="bilah-simpan"><span class="info" id="tInfo">${s.kel.every((k) => k.tersimpan) ? '<span class="titik ok"></span>Tersimpan ' + esc(String(s.kel[0].waktu).slice(11, 16)) + ' oleh ' + esc(s.kel[0].oleh) : '<span class="titik"></span>Belum disimpan'}</span><span class="sp"></span>
        <button class="btn" id="tBatal">Batal</button><button class="btn utama" id="tSimpan">${ikon('cek')} Simpan absen TPQ</button></div>` : ''}`;
    pasangGeser($('#tTgl', el), (t) => { if (s.ubah && !confirm('Perubahan belum disimpan. Pindah tanggal?')) return; location.hash = '#/tpq/' + t; });
    this.aksi(boleh);
  },
  kartu(k, ki, boleh) {
    const ada = k.rows.map((r) => r.kode), dipakaiGanti = k.pengganti.map((p) => p.pengganti);
    const calonBantu = tpqUstadz().filter((u) => !ada.includes(u.kode) && !dipakaiGanti.includes(u.kode));
    return `<div class="kartu ${ki ? 'mt' : ''}" data-k="${ki}" style="padding:0;overflow:hidden">
      <div class="baris" style="padding:16px;gap:16px;border-bottom:1px solid var(--line)">
        <div style="flex:1;min-width:200px"><h3 style="margin:0">Kelompok ${esc(k.kelompok)}</h3><p class="ket" style="margin:2px 0 0">${k.rows.filter((r) => r.status === 'Hadir').length} hadir dari ${k.rows.length}${k.pengganti.length ? ' · ' + k.pengganti.length + ' pengganti' : ''}</p></div>
        <div class="hari-kbm" data-hari>
          <button type="button" data-v="Aktif" class="${k.status === 'Aktif' ? 'on' : ''}" ${boleh ? '' : 'disabled'}><b>Aktif</b><small>Mengaji berjalan</small></button>
          <button type="button" data-v="Pasif" class="${k.status === 'Pasif' ? 'on' : ''}" ${boleh ? '' : 'disabled'}><b>Pasif</b><small>Ada sebab khusus</small></button></div></div>
      ${k.status === 'Pasif' ? `<div style="padding:12px 16px 0"><label class="f" style="margin:0"><span>Sebab Pasif <b style="color:var(--alpa)">*</b></span><input class="in" data-sebab value="${esc(k.sebab)}" maxlength="200" placeholder="mis. libur Maulid, rapat wali santri" ${boleh ? '' : 'disabled'}></label></div>` : ''}
      <div class="daftar">${k.rows.map((r, i) => {
        const absen = r.status !== 'Hadir', p = k.pengganti.find((x) => x.absen === r.kode);
        const calonGanti = tpqUstadz().filter((u) => !ada.includes(u.kode) && (!dipakaiGanti.includes(u.kode) || (p && p.pengganti === u.kode)));
        return `<div class="item ${absen ? 'sorot' : ''}" data-i="${i}">
          <span class="kode">${esc(r.kode)}</span>
          <div class="nama"><b>${esc(r.nama)}</b><span>${r.jenis === 'Bantu' ? 'Guru bantu' : 'Ustadz tetap'}</span></div>
          <div class="jam"></div>
          <div class="seg-wrap">${r.jenis === 'Bantu' ? pil('Hadir') : boleh ? seg('status', ['Hadir', 'Sakit', 'Ijin', 'Lainnya'], r.status) : pil(r.status)}</div>
          <div class="ket-wrap"><input class="in kecil" data-f="keterangan" value="${esc(r.keterangan)}" placeholder="Keterangan" maxlength="200" ${boleh ? '' : 'disabled'}></div>
          <div class="aksi-wrap baris">${r.jenis === 'Bantu' && boleh ? `<button class="btn kecil bahaya" type="button" data-buang>${ikon('hapus', 'sm')} Hapus</button>` : ''}
            ${absen ? `<label class="small muted nowrap">Pengganti <select class="in kecil" data-ganti style="width:auto" ${boleh ? '' : 'disabled'}>${opsiSelect(calonGanti.map((u) => ({ v: u.kode, l: u.kode + ' — ' + u.nama })), p ? p.pengganti : '', 'Tidak ada')}</select></label>` : ''}</div></div>`;
      }).join('')}</div>
      ${boleh && calonBantu.length ? `<div class="baris" style="padding:12px 16px;border-top:1px solid var(--line)"><span class="small muted">Guru bantu hadir:</span>
        <select class="in kecil" data-bantu style="width:auto">${opsiSelect(calonBantu.map((u) => ({ v: u.kode, l: u.kode + ' — ' + u.nama })), '', 'Pilih ustadz…')}</select>
        <button class="btn kecil" type="button" data-tambah>${ikon('plus', 'sm')} Tambah</button></div>` : ''}
    </div>`;
  },
  aksi(boleh) {
    const el = this.el, s = this.st, w = $('#tKel', el);
    if (!boleh || !w) return;
    const ubah = () => { s.ubah = true; const y = window.scrollY; this.gambar(); window.scrollTo(0, y); const i = $('#tInfo', el); if (i) i.innerHTML = '<span class="titik"></span>Ada perubahan belum disimpan'; };
    const kel = (e) => s.kel[+e.target.closest('[data-k]').dataset.k];
    const baris = (e) => kel(e).rows[+e.target.closest('[data-i]').dataset.i];
    w.addEventListener('ganti', (e) => {
      const k = kel(e), r = baris(e); r.status = e.detail.nilai;
      if (r.status === 'Hadir') k.pengganti = k.pengganti.filter((p) => p.absen !== r.kode);
      ubah();
    });
    w.addEventListener('click', (e) => {
      const hb = e.target.closest('[data-hari] button');
      if (hb && !hb.disabled && !hb.classList.contains('on')) { kel(e).status = hb.dataset.v; return ubah(); }
      if (e.target.closest('[data-buang]')) { const k = kel(e); k.rows.splice(+e.target.closest('[data-i]').dataset.i, 1); return ubah(); }
      if (e.target.closest('[data-tambah]')) {
        const k = kel(e), v = $('[data-bantu]', e.target.closest('[data-k]')).value;
        if (!v) return toast('Pilih ustadz dulu.', 'info');
        k.rows.push({ kode: v, nama: tpqNama(v), jenis: 'Bantu', status: 'Hadir', keterangan: '' }); ubah();
      }
    });
    w.addEventListener('input', (e) => {
      if (e.target.hasAttribute('data-sebab')) { kel(e).sebab = e.target.value; s.ubah = true; }
      if (e.target.dataset.f) { baris(e).keterangan = e.target.value; s.ubah = true; }
    });
    w.addEventListener('change', (e) => {
      if (!e.target.hasAttribute('data-ganti')) return;
      const k = kel(e), r = baris(e);
      k.pengganti = k.pengganti.filter((p) => p.absen !== r.kode);
      if (e.target.value) k.pengganti.push({ absen: r.kode, pengganti: e.target.value });
      ubah();
    });
    $('#tBatal', el).onclick = () => this.pasang(s.d);
    const b = $('#tSimpan', el);
    b.onclick = () => sibuk(b, async () => {
      const kosongSebab = s.kel.find((k) => k.status === 'Pasif' && !String(k.sebab || '').trim());
      if (kosongSebab) throw new Error('Isi sebab Pasif untuk kelompok ' + kosongSebab.kelompok + '.');
      const j = await API.tulis('tpqSimpan', { tanggal: s.d.tanggal, kelompok: s.kel.map((k) => ({ kelompok: k.kelompok, status: k.status, sebab: k.sebab, rows: k.rows, pengganti: k.pengganti })) });
      toast(j.message);
      const baru = Object.assign({}, s.d, { kelompok: s.kel.map((k) => Object.assign(k, { tersimpan: true, waktu: j.data.waktu, oleh: App.user.nama })) });
      API.Store.set('tpq_' + s.d.tanggal, baru); this.pasang(baru);
    });
  }
};

// ================= REKAP TPQ =================
function tabelTpq(k, cetakMode) {
  const lbl = { Hadir: '✓', Sakit: 'S', Ijin: 'I', Lainnya: 'L' };
  const kol = k.kolom;
  const sel = (c, isi, gaya) => c.jadwal ? `<td${gaya || ''}>${isi}</td>` : '<td class="kosong"></td>';
  const kepala = `<tr><th class="kiri">Tanggal</th>${kol.map((c) => `<th>${+c.tanggal.slice(8)}</th>`).join('')}<th>Aktif</th><th>Pasif</th><th>S</th><th>I</th><th>L</th></tr>
    <tr><th class="kiri">Hari</th>${kol.map((c) => `<th style="font-weight:400">${HARI_PENDEK[c.hari]}</th>`).join('')}<th colspan="5"></th></tr>
    <tr><th class="kiri">Status sesi</th>${kol.map((c) => c.jadwal ? `<th title="${esc(c.sebab)}" style="${c.status === 'Pasif' ? 'color:var(--pasif)' : c.status === 'Belum' ? 'color:var(--sakit)' : ''}">${c.status === 'Aktif' ? 'A' : c.status === 'Pasif' ? 'P' : c.status === 'Belum' ? '·' : ''}</th>` : '<th class="kosong"></th>').join('')}<th colspan="5"></th></tr>`;
  const badan = k.baris.map((b) => `<tr><td class="kiri nowrap"><b>${esc(b.kode)}</b>${b.jenis === 'Bantu' ? ' <span class="small muted">(bantu)</span>' : ''}</td>${kol.map((c) => { const v = b.sel[c.tanggal]; return sel(c, v ? lbl[v] : '', v && v !== 'Hadir' ? ' style="color:var(--alpa);font-weight:700"' : ''); }).join('')}
      <td><b>${b.hitung.aktif}</b></td><td>${b.hitung.pasif}</td><td>${b.hitung.Sakit}</td><td>${b.hitung.Ijin}</td><td>${b.hitung.Lainnya}</td></tr>`).join('')
    + k.pengganti.map((g) => `<tr><td class="kiri nowrap"><b>${esc(g.kode)}</b> <span class="small muted">(pengganti)</span></td>${kol.map((c) => sel(c, g.sel[c.tanggal] ? '⇄' + esc(g.sel[c.tanggal]) : '', ' style="font-size:11px"')).join('')}<td><b>${g.aktif}</b></td><td>${g.pasif}</td><td colspan="3"></td></tr>`).join('');
  return `<table class="${cetakMode ? '' : 't matriks'}"><thead>${kepala}</thead><tbody>${badan || `<tr><td colspan="${kol.length + 6}">Belum ada ustadz di kelompok ini</td></tr>`}</tbody></table>`;
}
function tabelRingkasTpq(d) {
  return `<table class="t"><thead><tr><th class="kiri">Kode</th><th class="kiri">Nama ustadz/ustadzah</th><th>Sesi Aktif</th><th>Sesi Pasif</th><th>Jumlah</th><th>Menggantikan</th><th>Guru bantu</th><th>S</th><th>I</th><th>L</th></tr></thead><tbody>
    ${d.ringkas.map((t) => `<tr><td class="kiri"><b>${esc(t.kode)}</b></td><td class="kiri">${esc(t.nama)}</td><td class="num">${t.aktif}</td><td class="num">${t.pasif}</td><td class="num"><b>${t.jumlah}</b></td><td class="num">${t.ganti}</td><td class="num">${t.bantu}</td><td class="num">${t.Sakit}</td><td class="num">${t.Ijin}</td><td class="num">${t.Lainnya}</td></tr>`).join('') || '<tr><td colspan="10">Belum ada data bulan ini</td></tr>'}</tbody></table>`;
}
HAL['tpq-rekap'] = {
  judul: 'Rekap TPQ',
  tampil(el) {
    this.el = el; this.bulan = this.bulan || App.hariIni().slice(0, 7);
    el.innerHTML = `<div class="kepala"><div><h1>Rekap Kehadiran Ustadz TPQ</h1><p>Daftar hadir Pembiasaan &amp; Mengaji per kelompok. Satu sesi = satu kelompok pada satu hari.</p></div>
      <div class="aksi" id="trBln">${pilihBulan('bulan', this.bulan)}<button class="btn utama" id="trCetak">${ikon('cetak')} Cetak / Unduh PDF</button></div></div><div id="trIsi">${skel(3, 140)}</div>`;
    pasangGeser($('#trBln', el), (b) => { this.bulan = b; this.muat(); });
    $('#trCetak', el).onclick = () => { if (!this.d) return; const d = this.d;
      cetak({ kop: 'tpq', lanskap: true, judul: 'Daftar Hadir Ustadz/Ustadzah Pembiasaan & Mengaji', periode: 'Bulan ' + bulanIndo(d.bulan) + ' · ✓ hadir, S sakit, I ijin, L lainnya, A/P status sesi Aktif/Pasif, ⇄ menggantikan',
        isi: d.kelompok.map((k) => `<h2 style="font-size:11pt;text-align:left;margin:10px 0 4px">Kelompok ${esc(k.kelompok)}</h2>${tabelTpq(k, true)}`).join('') + '<h2 style="font-size:11pt;text-align:left;margin:12px 0 4px">Rekap per ustadz</h2>' + tabelRingkasTpq(d).replace(/class="[^"]*"/g, '')
          + (d.pasif.length ? '<p style="font-size:9pt;margin-top:6px">Sesi Pasif: ' + d.pasif.map((p) => esc(tglPendek(p.tanggal) + ' ' + p.kelompok + ' (' + p.sebab + ')')).join('; ') + '</p>' : '') }); };
    this.muat();
  },
  muat() {
    const b = this.bulan;
    API.baca('tpqRekap', { bulan: b }, { cache: 'tpqRekap_' + b, ttl: 20000, onSegar: (d) => { if (this.bulan === b) this.gambar(d); } })
      .then((d) => { if (this.bulan === b) this.gambar(d); }).catch((e) => { $('#trIsi', this.el).innerHTML = kosong('awas', 'Gagal memuat rekap', esc(e.message)); });
  },
  gambar(d) {
    this.d = d;
    const sum = d.ringkas.reduce((a, t) => ({ aktif: a.aktif + t.aktif, pasif: a.pasif + t.pasif }), { aktif: 0, pasif: 0 });
    const belum = d.kelompok.reduce((a, k) => a + k.kolom.filter((c) => c.status === 'Belum').length, 0);
    $('#trIsi', this.el).innerHTML = `
      ${belum ? `<div class="banner emas">${ikon('awas')}<div><b>${belum} sesi belum diabsen</b> bulan ini (tanda · di baris status sesi).</div></div>` : ''}
      <div class="grid g3">
        <div class="kartu stat gelap"><div class="lbl">Total sesi hadir ${bulanIndo(d.bulan)}</div><div class="ang">${sum.aktif + sum.pasif}<small>sesi</small></div><div class="small" style="color:#CFE6D8">Jumlah = Aktif + Pasif</div></div>
        <div class="kartu stat"><div class="lbl">${pil('Aktif')} Sesi Aktif</div><div class="ang" style="color:var(--hadir)">${sum.aktif}</div></div>
        <div class="kartu stat ungu"><div class="lbl">${pil('Pasif')} Sesi Pasif</div><div class="ang">${sum.pasif}</div><div class="small muted">${d.pasif.length} sesi kelompok ditandai Pasif</div></div></div>
      ${d.kelompok.map((k) => `<div class="kartu mt" style="padding:0"><div class="baris" style="padding:14px 16px"><h3 style="margin:0">Kelompok ${esc(k.kelompok)}</h3><span class="small muted">${k.hari.length === 7 ? 'Setiap hari' : k.hari.join(', ')}</span></div>
        <div class="tabel-wrap" style="border-radius:0 0 16px 16px;border-width:1px 0 0">${tabelTpq(k)}</div></div>`).join('')}
      <div class="grid g-2-1 mt"><div class="kartu"><h3>Rekap per ustadz (dasar honor)</h3><p class="ket">Hadir di kelompok berbeda pada hari yang sama dihitung sebagai sesi terpisah. Menggantikan dan guru bantu sudah termasuk di Aktif/Pasif.</p><div class="tabel-wrap">${tabelRingkasTpq(d)}</div></div>
        <div class="kartu"><h3>Sesi Pasif & sebabnya</h3>${d.pasif.map((p) => `<div style="padding:8px 0;border-bottom:1px solid var(--line)"><b>${tglIndo(p.tanggal)}</b> · ${esc(p.kelompok)}<div class="small muted">${esc(p.sebab)}</div></div>`).join('') || '<p class="small muted">Tidak ada sesi Pasif bulan ini.</p>'}</div></div>`;
  }
};

// ================= DATA TPQ =================
HAL['tpq-data'] = {
  judul: 'Data TPQ',
  tampil(el) {
    this.el = el;
    const tpq = App.boot.tpq || { ustadz: [], anggota: [], kelompok: [] }, set = App.boot.pengaturan;
    const anggota = (k) => tpq.anggota.filter((a) => a.kelompok === k).sort((a, b) => +a.urut - +b.urut).map((a) => a.kode).join(', ');
    el.innerHTML = `<div class="kepala"><div><h1>Data TPQ KH. Sarbuyan</h1><p>Daftar ustadz/ustadzah, pembagian kelompok, dan identitas untuk kop cetakan. Data madrasah tidak terpengaruh.</p></div>
      <div class="aksi"><button class="btn utama" id="tdBaru">${ikon('plus')} Tambah ustadz</button></div></div>
      <div class="grid g2">
        <div class="kartu"><h3>Ustadz/ustadzah</h3><div class="tabel-wrap mt"><table class="t"><thead><tr><th>Kode</th><th>Nama</th><th>Status</th><th></th></tr></thead><tbody>
          ${tpq.ustadz.map((u) => `<tr><td><span class="kode">${esc(u.kode)}</span></td><td><b>${esc(u.nama)}</b></td><td>${aktifTeks(u.aktif)}</td><td><button class="btn kecil hantu ikon" data-ubah="${esc(u.kode)}" aria-label="Ubah">${ikon('ubah', 'sm')}</button></td></tr>`).join('')}</tbody></table></div></div>
        <div class="kartu"><h3>Ustadz tetap per kelompok</h3><p class="ket">Tulis kode berurutan, dipisah koma. Urutan ini = urutan baris di daftar hadir. Guru bantu tidak perlu ditulis; ditambahkan saat absen.</p>
          ${tpq.kelompok.map((k) => `<form class="f" data-kel="${esc(k.id)}"><span>Kelompok ${esc(k.id)} <span class="small muted">· ${k.hari.length === 7 ? 'setiap hari' : k.hari.join(', ')}</span></span>
            <div class="baris" style="flex-wrap:nowrap"><input class="in mono" name="kode" value="${esc(anggota(k.id))}" style="text-transform:uppercase"><button class="btn">Simpan</button></div></form>`).join('')}</div></div>
      <form class="kartu mt" id="tdIdentitas"><h3>Identitas TPQ untuk kop cetakan</h3><div class="grid g3" style="gap:0 12px">
        <label class="f"><span>Nama TPQ</span><input class="in" name="NAMA_TPQ" value="${esc(set.NAMA_TPQ || '')}"></label>
        <label class="f"><span>Alamat</span><input class="in" name="ALAMAT_TPQ" value="${esc(set.ALAMAT_TPQ || '')}"></label>
        <label class="f"><span>Nama Kepala TPQ</span><input class="in" name="KEPALA_TPQ" value="${esc(set.KEPALA_TPQ || '')}"></label></div>
        <button class="btn utama">${ikon('cek')} Simpan identitas</button></form>`;
    const segar = async (j) => { toast(j.message); await App.bootBaru(); this.tampil(el); };
    $$('[data-kel]', el).forEach((f) => (f.onsubmit = (e) => { e.preventDefault(); sibuk($('button', f), async () => segar(await API.tulis('tpqAnggotaSimpan', { kelompok: f.dataset.kel, kode: $('input', f).value.split(/[,\s]+/).filter(Boolean) }))); }));
    $('#tdIdentitas', el).onsubmit = (e) => { e.preventDefault(); sibuk($('button', e.target), async () => segar(await API.tulis('tpqSetelanSimpan', { nilai: nilaiForm(e.target) }))); };
    const form = (u) => { const baru = !u; u = u || { aktif: 'YA' };
      modal({ judul: baru ? 'Tambah ustadz/ustadzah' : 'Ubah ' + u.kode,
        isi: `<div class="grid g2" style="gap:0 12px"><label class="f"><span>Kode</span><input class="in mono" name="kode" value="${esc(u.kode || '')}" maxlength="5" ${baru ? '' : 'readonly'} style="text-transform:uppercase" placeholder="mis. MA"></label>
          <label class="f"><span>Status</span><select class="in" name="aktif">${opsiSelect([{ v: 'YA', l: 'Aktif' }, { v: 'TIDAK', l: 'Nonaktif' }], u.aktif)}</select></label></div>
          <label class="f"><span>Nama lengkap</span><input class="in" name="nama" value="${esc(u.nama || '')}" required></label>`,
        tombol: [{ label: 'Batal' }, { label: 'Simpan', kelas: 'utama', aksi: async (d, v) => {
          if (baru && tpq.ustadz.some((x) => x.kode === v.kode.toUpperCase())) throw new Error('Kode ' + v.kode + ' sudah dipakai.');
          await segar(await API.tulis('tpqUstadzSimpan', v)); } }] }); };
    $('#tdBaru', el).onclick = () => form();
    el.querySelector('table').onclick = (e) => { const b = e.target.closest('[data-ubah]'); if (b) form(tpq.ustadz.find((x) => x.kode === b.dataset.ubah)); };
  }
};
