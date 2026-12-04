/* hal-admin.js — W-11/12 Data Induk, W-13 Akun Pengguna, W-14 Hari Khusus & Pengaturan, W-15 Log. Khusus Operator. */
const HARI_KBM = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
const aktifTeks = (v) => String(v || 'YA').toUpperCase() === 'TIDAK' ? pil('Nonaktif', 'abu') : pil('Aktif');

async function simpanMaster(tabel, data, pesanUlang) {
  const j = await API.tulis('masterSimpan', { tabel, data });
  toast(j.message); await App.bootBaru(); if (pesanUlang) pesanUlang();
  return j;
}
async function hapusMaster(tabel, id, nama, lanjut) {
  if (!(await konfirmasi('Hapus data?', '<b>' + esc(nama) + '</b> akan dihapus permanen dari data induk. Absensi lama tetap tersimpan.', 'Hapus', 'bahaya'))) return;
  try { const j = await API.tulis('masterHapus', { tabel, id }); toast(j.message); await App.bootBaru(); lanjut && lanjut(); } catch (e) { toast(e.message, 'galat'); }
}

// ================= W-11 DATA INDUK =================
HAL.data = {
  judul: 'Data Induk',
  tab: 'siswa',
  tampil(el) {
    this.el = el;
    const tabs = [['siswa', 'Siswa'], ['guru', 'Guru'], ['jadwal', 'Jadwal KBM'], ['exkul', 'Jadwal Exkul'], ['kelas', 'Kelas'], ['impor', 'Impor & Migrasi']];
    el.innerHTML = `<div class="kepala"><div><h1>Data Induk</h1><p>Data siswa, guru, jadwal pelajaran, exkul, dan kelas yang dipakai seluruh aplikasi.</p></div><div class="aksi" id="dmAksi"></div></div>
      <div class="tab" id="dmTab">${tabs.map((t) => `<button data-t="${t[0]}" class="${this.tab === t[0] ? 'on' : ''}">${t[1]}</button>`).join('')}</div><div id="dmIsi"></div>`;
    $('#dmTab', el).onclick = (e) => { const b = e.target.closest('button'); if (!b) return; this.tab = b.dataset.t; this.tampil(el); };
    this[this.tab]();
  },
  aksi(html) { $('#dmAksi', this.el).innerHTML = html; },
  ulang() { this.tampil(this.el); },
  // ---------- Siswa ----------
  siswa() {
    const w = $('#dmIsi', this.el);
    this.aksi(`<button class="btn utama" id="smBaru">${ikon('plus')} Tambah siswa</button>`);
    this.fs = this.fs || { q: '', kelas: '', hal: 0 };
    w.innerHTML = `<div class="kartu"><div class="baris" style="margin-bottom:14px"><div class="cari" style="flex:1;min-width:200px">${ikon('cari')}<input class="in" id="smCari" placeholder="Cari nama, NIS, atau wali" value="${esc(this.fs.q)}"></div>
      <select class="in" id="smKelas" style="width:auto">${opsiSelect(App.kelas().map((k) => ({ v: k.id, l: k.nama })), this.fs.kelas, 'Semua kelas')}</select></div><div id="smTabel"></div></div>`;
    const gambar = () => {
      const q = this.fs.q.toLowerCase(), semua = (App.boot.siswa || []).filter((s) => (!this.fs.kelas || String(s.kelas) === this.fs.kelas) && (!q || (s.nama + ' ' + s.nis + ' ' + (s.namaWali || '')).toLowerCase().includes(q)))
        .sort((a, b) => String(a.kelas) === String(b.kelas) ? a.nama.localeCompare(b.nama) : +a.kelas - +b.kelas);
      const per = 50, hal = Math.min(this.fs.hal, Math.max(0, Math.ceil(semua.length / per) - 1)), list = semua.slice(hal * per, hal * per + per);
      $('#smTabel', w).innerHTML = semua.length ? `<div class="tabel-wrap"><table class="t"><thead><tr><th>NIS</th><th>Nama</th><th class="num">Kelas</th><th class="num">L/P</th><th>Wali</th><th>No. WhatsApp wali</th><th>Status</th><th></th></tr></thead><tbody>
        ${list.map((s) => `<tr><td class="mono">${esc(s.nis || '-')}</td><td><b>${esc(s.nama)}</b></td><td class="num">${esc(s.kelas)}</td><td class="num">${esc(s.lp || '-')}</td><td>${esc(s.namaWali || '-')}</td><td class="mono">${s.hpWali ? esc(s.hpWali) : '<span class="pil peringatan polos">Belum ada</span>'}</td><td>${aktifTeks(s.aktif)}</td>
          <td class="nowrap"><button class="btn kecil hantu ikon" data-ubah="${esc(s.id)}" aria-label="Ubah">${ikon('ubah', 'sm')}</button><button class="btn kecil hantu ikon bahaya" data-hapus="${esc(s.id)}" aria-label="Hapus">${ikon('hapus', 'sm')}</button></td></tr>`).join('')}</tbody></table></div>
        <div class="baris mt"><span class="small muted">Menampilkan ${hal * per + 1}–${hal * per + list.length} dari ${semua.length} siswa</span><span class="sp"></span>
          <button class="btn kecil" data-hal="-1" ${hal ? '' : 'disabled'}>${ikon('kiri', 'sm')}</button><button class="btn kecil" data-hal="1" ${(hal + 1) * per < semua.length ? '' : 'disabled'}>${ikon('kanan', 'sm')}</button></div>`
        : kosong('siswa', 'Belum ada siswa', 'Tambahkan satu per satu, atau tempel daftar dari Excel di tab Impor & Migrasi.');
    };
    gambar();
    $('#smCari', w).oninput = debounce((e) => { this.fs.q = e.target.value; this.fs.hal = 0; gambar(); }, 200);
    $('#smKelas', w).onchange = (e) => { this.fs.kelas = e.target.value; this.fs.hal = 0; gambar(); };
    w.onclick = (e) => {
      const h = e.target.closest('[data-hal]'); if (h) { this.fs.hal += +h.dataset.hal; gambar(); return; }
      const u = e.target.closest('[data-ubah]'); if (u) return this.formSiswa(App.boot.siswa.find((s) => s.id === u.dataset.ubah));
      const d = e.target.closest('[data-hapus]'); if (d) { const s = App.boot.siswa.find((x) => x.id === d.dataset.hapus); hapusMaster('Siswa', s.id, s.nama, () => this.ulang()); }
    };
    $('#smBaru', this.el).onclick = () => this.formSiswa();
  },
  formSiswa(s) {
    s = s || { kelas: this.fs.kelas || '1', aktif: 'YA' };
    modal({
      judul: s.id ? 'Ubah data siswa' : 'Tambah siswa',
      isi: `<div class="grid g2" style="gap:0 12px"><label class="f"><span>NIS / NISN</span><input class="in mono" name="nis" value="${esc(s.nis || '')}" inputmode="numeric"></label>
        <label class="f"><span>Kelas</span><select class="in" name="kelas">${opsiSelect(App.kelas().map((k) => ({ v: k.id, l: k.nama })), s.kelas)}</select></label></div>
        <label class="f"><span>Nama lengkap</span><input class="in" name="nama" value="${esc(s.nama || '')}" required></label>
        <div class="grid g2" style="gap:0 12px"><label class="f"><span>Jenis kelamin</span><select class="in" name="lp">${opsiSelect([{ v: 'L', l: 'Laki-laki' }, { v: 'P', l: 'Perempuan' }], s.lp, '-')}</select></label>
        <label class="f"><span>Status</span><select class="in" name="aktif">${opsiSelect([{ v: 'YA', l: 'Aktif' }, { v: 'TIDAK', l: 'Nonaktif (lulus/pindah)' }], s.aktif)}</select></label></div>
        <label class="f"><span>Nama wali murid</span><input class="in" name="namaWali" value="${esc(s.namaWali || '')}"></label>
        <label class="f"><span>Nomor WhatsApp wali</span><input class="in mono" name="hpWali" value="${esc(s.hpWali || '')}" inputmode="tel" placeholder="08xxxxxxxxxx"><small>Dipakai untuk pesan otomatis saat siswa Alpa.</small></label>`,
      tombol: [{ label: 'Batal' }, { label: 'Simpan', kelas: 'utama', aksi: (d, v) => simpanMaster('Siswa', Object.assign({ id: s.id }, v), () => this.ulang()) }]
    });
  },
  // ---------- Guru ----------
  guru() {
    const w = $('#dmIsi', this.el);
    this.aksi(`<button class="btn utama" id="gmBaru">${ikon('plus')} Tambah guru</button>`);
    const jp = {}; (App.boot.jadwal || []).forEach((j) => { jp[j.kodeGuru] = (jp[j.kodeGuru] || 0) + 1; });
    w.innerHTML = `<div class="kartu"><p class="ket">Kode guru dipakai sebagai kolom di rekap bulanan (mis. MH, AZ, NR). Urutan tabel ini = urutan kolom rekap.</p><div class="tabel-wrap"><table class="t"><thead><tr><th>Kode</th><th>Nama</th><th>NIP</th><th class="num">Jam/minggu</th><th>Status</th><th></th></tr></thead><tbody>
      ${(App.boot.guru || []).map((g) => `<tr><td><span class="kode">${esc(g.kode)}</span></td><td><b>${esc(g.nama)}</b></td><td class="mono">${esc(g.nip || '-')}</td><td class="num">${jp[g.kode] || 0}</td><td>${aktifTeks(g.aktif)}</td>
        <td class="nowrap"><button class="btn kecil hantu ikon" data-ubah="${esc(g.kode)}" aria-label="Ubah">${ikon('ubah', 'sm')}</button><button class="btn kecil hantu ikon bahaya" data-hapus="${esc(g.kode)}" aria-label="Hapus">${ikon('hapus', 'sm')}</button></td></tr>`).join('')}</tbody></table></div></div>`;
    w.onclick = (e) => {
      const u = e.target.closest('[data-ubah]'); if (u) return this.formGuru(App.guru(u.dataset.ubah));
      const d = e.target.closest('[data-hapus]'); if (d) { const g = App.guru(d.dataset.hapus); hapusMaster('Guru', g.kode, g.kode + ' — ' + g.nama, () => this.ulang()); }
    };
    $('#gmBaru', this.el).onclick = () => this.formGuru();
  },
  formGuru(g) {
    const baru = !g; g = g || { aktif: 'YA' };
    modal({
      judul: baru ? 'Tambah guru' : 'Ubah data guru',
      isi: `<div class="grid g2" style="gap:0 12px"><label class="f"><span>Kode guru</span><input class="in mono" name="kode" value="${esc(g.kode || '')}" maxlength="5" ${baru ? '' : 'readonly'} placeholder="mis. AZ" style="text-transform:uppercase"><small>${baru ? '2–5 huruf, unik.' : 'Kode tidak dapat diubah.'}</small></label>
        <label class="f"><span>Status</span><select class="in" name="aktif">${opsiSelect([{ v: 'YA', l: 'Aktif' }, { v: 'TIDAK', l: 'Nonaktif' }], g.aktif)}</select></label></div>
        <label class="f"><span>Nama lengkap & gelar</span><input class="in" name="nama" value="${esc(g.nama || '')}" required></label>
        <label class="f"><span>NIP / NUPTK</span><input class="in mono" name="nip" value="${esc(g.nip || '')}"></label>`,
      tombol: [{ label: 'Batal' }, { label: 'Simpan', kelas: 'utama', aksi: (d, v) => { if (baru && App.guru(v.kode.toUpperCase())) throw new Error('Kode ' + v.kode + ' sudah dipakai.'); return simpanMaster('Guru', v, () => this.ulang()); } }]
    });
  },
  // ---------- Kelas ----------
  kelas() {
    const w = $('#dmIsi', this.el);
    this.aksi(`<button class="btn utama" id="kmBaru">${ikon('plus')} Tambah kelas</button>`);
    const jml = {}; (App.boot.siswa || []).forEach((s) => { jml[s.kelas] = (jml[s.kelas] || 0) + 1; });
    w.innerHTML = `<div class="kartu"><div class="tabel-wrap"><table class="t"><thead><tr><th>Kode kelas</th><th>Nama</th><th class="num">Siswa</th><th></th></tr></thead><tbody>
      ${App.kelas().map((k) => `<tr><td class="mono">${esc(k.id)}</td><td><b>${esc(k.nama)}</b></td><td class="num">${jml[k.id] || 0}</td><td class="nowrap"><button class="btn kecil hantu ikon" data-ubah="${esc(k.id)}">${ikon('ubah', 'sm')}</button><button class="btn kecil hantu ikon bahaya" data-hapus="${esc(k.id)}">${ikon('hapus', 'sm')}</button></td></tr>`).join('')}</tbody></table></div>
      <p class="small muted mt">Kode kelas dipakai di jadwal dan data siswa (mis. 1–6). Walikelas diatur di menu Akun Pengguna.</p></div>`;
    const form = (k) => modal({ judul: k ? 'Ubah kelas' : 'Tambah kelas', isi: `<label class="f"><span>Kode kelas</span><input class="in mono" name="id" value="${esc(k ? k.id : '')}" ${k ? 'readonly' : ''} required></label><label class="f"><span>Nama</span><input class="in" name="nama" value="${esc(k ? k.nama : '')}" placeholder="Kelas 1" required></label>`,
      tombol: [{ label: 'Batal' }, { label: 'Simpan', kelas: 'utama', aksi: (d, v) => simpanMaster('Kelas', v, () => this.ulang()) }] });
    w.onclick = (e) => {
      const u = e.target.closest('[data-ubah]'); if (u) return form(App.kelas().find((k) => k.id === u.dataset.ubah));
      const d = e.target.closest('[data-hapus]'); if (d) hapusMaster('Kelas', d.dataset.hapus, 'Kelas ' + d.dataset.hapus, () => this.ulang());
    };
    $('#kmBaru', this.el).onclick = () => form();
  },
  // ---------- Jadwal KBM ----------
  jadwal() {
    const w = $('#dmIsi', this.el);
    this.kj = this.kj || (App.kelas()[0] || {}).id || '1';
    this.aksi(`<button class="btn" id="jmUbah">${ikon('ubah')} Ubah jadwal kelas ${esc(this.kj)}</button>`);
    const rows = (App.boot.jadwal || []).filter((j) => String(j.kelas) === String(this.kj));
    const urutJam = [...new Set(rows.map((r) => r.jamKe))].sort((a, b) => (a[0] === 'P' ? -10 + +a.slice(1) : +a) - (b[0] === 'P' ? -10 + +b.slice(1) : +b));
    const waktu = {}; rows.forEach((r) => { if (r.waktu) waktu[r.jamKe] = r.waktu; });
    const per = {}; rows.forEach((r) => { per[r.jamKe + '|' + r.hari] = r; });
    const jamGuru = {}; rows.forEach((r) => { jamGuru[r.kodeGuru] = (jamGuru[r.kodeGuru] || 0) + 1; });
    w.innerHTML = `<div class="tab" id="jmKelas">${App.kelas().map((k) => `<button data-k="${esc(k.id)}" class="${String(k.id) === String(this.kj) ? 'on' : ''}">${esc(k.nama)}</button>`).join('')}</div>
      <div class="kartu" style="padding:0"><div class="tabel-wrap" style="border:0"><table class="t matriks"><thead><tr><th class="kiri">Jam</th>${HARI_KBM.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>
        ${urutJam.map((j) => `<tr><td class="kiri nowrap"><b>${esc(j)}</b><div class="small muted mono">${esc(waktu[j] || '')}</div></td>${HARI_KBM.map((h) => { const r = per[j + '|' + h]; return r ? `<td><div class="small"><b>${esc(r.mapel)}</b></div><span class="kode" style="height:22px;margin-top:2px">${esc(r.kodeGuru)}</span></td>` : '<td class="kosong"></td>'; }).join('')}</tr>`).join('') || `<tr><td colspan="7">${kosong('kal', 'Belum ada jadwal untuk kelas ini', 'Klik Ubah jadwal untuk menambah jam pelajaran.')}</td></tr>`}</tbody></table></div></div>
      <div class="kartu mt"><h3>Jam pelajaran per guru (kelas ${esc(this.kj)})</h3><div class="baris mt">${Object.keys(jamGuru).map((k) => `<span class="baris" style="gap:6px;margin-right:12px"><span class="kode">${esc(k)}</span><span class="small">${jamGuru[k]} jam/minggu</span></span>`).join('') || '<span class="muted small">-</span>'}</div>
      <p class="small muted mt">Satu baris = satu jam pelajaran (30 menit). Jumlah baris per hari inilah yang dihitung sebagai jam mengajar di absensi guru.</p></div>`;
    $('#jmKelas', w).onclick = (e) => { const b = e.target.closest('button'); if (!b) return; this.kj = b.dataset.k; this.ulang(); };
    $('#jmUbah', this.el).onclick = () => this.ubahJadwal(rows.map((r) => Object.assign({}, r)));
  },
  ubahJadwal(rows) {
    const w = $('#dmIsi', this.el), guru = App.guruAktif().map((g) => ({ v: g.kode, l: g.kode + ' — ' + g.nama }));
    this.aksi('');
    const urut = () => rows.sort((a, b) => HARI_KBM.indexOf(a.hari) - HARI_KBM.indexOf(b.hari) || String(a.waktu).localeCompare(String(b.waktu)));
    const gambar = () => {
      urut();
      w.innerHTML = `<div class="kartu"><div class="baris"><h3 style="margin:0">Ubah jadwal kelas ${esc(this.kj)}</h3><span class="sp"></span><button class="btn" id="jeTambah">${ikon('plus')} Tambah jam</button></div>
        <p class="ket mt">Setiap baris = satu jam pelajaran 30 menit. Untuk mapel 2 jam berturut-turut, buat 2 baris (jam ke-1 dan ke-2).</p>
        <div class="tabel-wrap"><table class="t"><thead><tr><th>Hari</th><th>Jam ke</th><th>Waktu</th><th>Mata pelajaran</th><th>Guru</th><th></th></tr></thead><tbody id="jeBody">
        ${rows.map((r, i) => `<tr data-i="${i}"><td><select class="in kecil" data-f="hari">${opsiSelect(HARI_KBM, r.hari)}</select></td><td><input class="in kecil" data-f="jamKe" value="${esc(r.jamKe)}" style="width:70px"></td>
          <td><input class="in kecil mono" data-f="waktu" value="${esc(r.waktu)}" placeholder="08.00-08.30" style="width:130px"></td><td><input class="in kecil" data-f="mapel" value="${esc(r.mapel)}"></td>
          <td><select class="in kecil" data-f="kodeGuru">${opsiSelect(guru, r.kodeGuru, 'Pilih…')}</select></td><td><button class="btn kecil hantu ikon bahaya" data-hapus aria-label="Hapus">${ikon('hapus', 'sm')}</button></td></tr>`).join('')}</tbody></table></div>
        <div class="bilah-simpan"><span class="info">${rows.length} jam pelajaran</span><span class="sp"></span><button class="btn" id="jeBatal">Batal</button><button class="btn utama" id="jeSimpan">${ikon('cek')} Simpan jadwal</button></div></div>`;
      $('#jeBody', w).oninput = (e) => { const tr = e.target.closest('[data-i]'); if (tr && e.target.dataset.f) rows[+tr.dataset.i][e.target.dataset.f] = e.target.value; };
      $('#jeBody', w).onchange = $('#jeBody', w).oninput;
      $('#jeBody', w).onclick = (e) => { if (e.target.closest('[data-hapus]')) { rows.splice(+e.target.closest('[data-i]').dataset.i, 1); gambar(); } };
      $('#jeTambah', w).onclick = () => { const akhir = rows[rows.length - 1] || { hari: 'Senin', jamKe: '0' }; rows.push({ hari: akhir.hari, jamKe: String((+akhir.jamKe || 0) + 1), waktu: '', mapel: akhir.mapel || '', kodeGuru: akhir.kodeGuru || '' }); gambar(); };
      $('#jeBatal', w).onclick = () => this.ulang();
      $('#jeSimpan', w).onclick = (e) => sibuk(e.currentTarget, async () => {
        const salah = rows.filter((r) => !r.mapel || !r.kodeGuru);
        if (salah.length) throw new Error(salah.length + ' baris belum lengkap (mapel/guru).');
        const j = await API.tulis('jadwalSimpanKelas', { kelas: this.kj, rows });
        toast(j.message); await App.bootBaru(); this.ulang();
      });
    };
    gambar();
  },
  // ---------- Exkul ----------
  exkul() {
    const w = $('#dmIsi', this.el);
    this.aksi(`<button class="btn utama" id="xmBaru">${ikon('plus')} Tambah exkul</button>`);
    w.innerHTML = `<div class="kartu"><div class="tabel-wrap"><table class="t"><thead><tr><th>Exkul</th><th>Hari</th><th>Waktu</th><th>Pembina</th><th>Status</th><th></th></tr></thead><tbody>
      ${(App.boot.exkul || []).map((x) => { const g = App.guru(x.pembina); return `<tr><td><b>${esc(x.nama)}</b></td><td>${esc(x.hari)}</td><td class="mono">${esc(x.waktu)}</td><td>${g ? esc(g.kode + ' — ' + g.nama) : '<span class="pil peringatan polos">Belum ditentukan</span>'}</td><td>${aktifTeks(x.aktif)}</td>
        <td class="nowrap"><button class="btn kecil hantu ikon" data-ubah="${esc(x.id)}">${ikon('ubah', 'sm')}</button><button class="btn kecil hantu ikon bahaya" data-hapus="${esc(x.id)}">${ikon('hapus', 'sm')}</button></td></tr>`; }).join('') || `<tr><td colspan="6">${kosong('exkul', 'Belum ada exkul', '')}</td></tr>`}</tbody></table></div></div>`;
    const form = (x) => { x = x || { hari: 'Sabtu', aktif: 'YA' }; modal({ judul: x.id ? 'Ubah exkul' : 'Tambah exkul',
      isi: `<label class="f"><span>Nama exkul</span><input class="in" name="nama" value="${esc(x.nama || '')}" required></label><div class="grid g2" style="gap:0 12px"><label class="f"><span>Hari</span><select class="in" name="hari">${opsiSelect(HARI_KBM.concat(['Ahad']), x.hari)}</select></label>
        <label class="f"><span>Waktu</span><input class="in mono" name="waktu" value="${esc(x.waktu || '')}" placeholder="13.00-14.30"></label></div>
        <label class="f"><span>Pembina</span><select class="in" name="pembina">${opsiSelect(App.guruAktif().map((g) => ({ v: g.kode, l: g.kode + ' — ' + g.nama })), x.pembina, 'Belum ditentukan')}</select></label>
        <label class="f"><span>Status</span><select class="in" name="aktif">${opsiSelect([{ v: 'YA', l: 'Aktif' }, { v: 'TIDAK', l: 'Nonaktif' }], x.aktif)}</select></label>`,
      tombol: [{ label: 'Batal' }, { label: 'Simpan', kelas: 'utama', aksi: (d, v) => simpanMaster('Exkul', Object.assign({ id: x.id }, v), () => this.ulang()) }] }); };
    w.onclick = (e) => {
      const u = e.target.closest('[data-ubah]'); if (u) return form(App.boot.exkul.find((x) => x.id === u.dataset.ubah));
      const d = e.target.closest('[data-hapus]'); if (d) { const x = App.boot.exkul.find((y) => y.id === d.dataset.hapus); hapusMaster('Exkul', x.id, x.nama, () => this.ulang()); }
    };
    $('#xmBaru', this.el).onclick = () => form();
  },
  // ---------- Impor & migrasi ----------
  impor() {
    const w = $('#dmIsi', this.el); this.aksi('');
    w.innerHTML = `<div class="grid g2">
      <div class="kartu"><h3>Tempel daftar siswa dari Excel</h3><p class="ket">Salin kolom dari Excel/Google Sheets dengan urutan: <b>NIS, Nama, Kelas, L/P, Nama wali, No. WA wali</b>. Baris dengan NIS yang sudah ada akan diperbarui, bukan digandakan.</p>
        <textarea class="in mono" id="ipTeks" rows="9" placeholder="2026001	Ahmad Dani	4	L	Pak Dani	081234567890"></textarea>
        <div class="baris mt"><button class="btn" id="ipPindai">${ikon('cari')} Periksa dulu</button><button class="btn utama" id="ipSimpan" disabled>${ikon('unggah')} Simpan ke data siswa</button></div><div id="ipHasil" class="mt"></div></div>
      <div class="kartu"><h3>Ambil dari spreadsheet lama</h3><p class="ket">Misalnya buku induk atau aplikasi tabungan sekolah. Spreadsheet lama hanya dibaca, tidak diubah. Kolom dikenali dari judul kolom (NIS, Nama, Kelas, Wali, No WA, …).</p>
        <label class="f"><span>Link atau ID spreadsheet</span><input class="in" id="mgSumber" placeholder="https://docs.google.com/spreadsheets/d/…"></label>
        <div class="grid g2" style="gap:0 12px"><label class="f"><span>Nama sheet (opsional)</span><input class="in" id="mgSheet" placeholder="Sheet pertama"></label>
          <label class="f"><span>Jenis data</span><select class="in" id="mgJenis">${opsiSelect([{ v: 'siswa', l: 'Siswa' }, { v: 'guru', l: 'Guru (Kode, Nama, NIP)' }], 'siswa')}</select></label></div>
        <div class="baris"><button class="btn" id="mgPindai">${ikon('cari')} Pindai</button><button class="btn utama" id="mgJalan" disabled>${ikon('unggah')} Jalankan migrasi</button></div><div id="mgHasil" class="mt"></div>
        <p class="small muted mt">Spreadsheet harus dimiliki atau dibagikan ke akun Google yang sama dengan aplikasi ini.</p></div></div>`;
    const urai = () => $('#ipTeks', w).value.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => { const c = l.split(/\t|;|,(?=\s*\S)/).map((x) => x.trim()); return { nis: c[0], nama: c[1], kelas: c[2], lp: c[3], namaWali: c[4], hpWali: c[5] }; })
      .filter((r) => !/^nis/i.test(r.nis || ''));
    const tampil = (r, el2) => { el2.innerHTML = `<div class="banner ${r.galat && r.galat.length ? 'emas' : 'hijau'}">${ikon('info')}<div><b>${r.tambah} baru · ${r.ubah} diperbarui · ${r.lewati} dilewati</b>${r.kolom ? '<br>Kolom dikenali: ' + esc(r.kolom.join(', ')) : ''}${r.galat && r.galat.length ? '<br>' + r.galat.map(esc).join('<br>') : ''}</div></div>`; };
    $('#ipPindai', w).onclick = (e) => sibuk(e.currentTarget, async () => { const rows = urai(); if (!rows.length) throw new Error('Tempel data terlebih dahulu.'); const j = await API.tulis('siswaImpor', { rows, pindai: true }); tampil(j.data, $('#ipHasil', w)); $('#ipSimpan', w).disabled = !(j.data.tambah || j.data.ubah); });
    $('#ipSimpan', w).onclick = (e) => sibuk(e.currentTarget, async () => { const j = await API.tulis('siswaImpor', { rows: urai() }); toast(j.message); tampil(j.data, $('#ipHasil', w)); await App.bootBaru(); e.currentTarget.disabled = true; });
    const dataMg = () => ({ sumber: $('#mgSumber', w).value, sheet: $('#mgSheet', w).value, jenis: $('#mgJenis', w).value });
    $('#mgPindai', w).onclick = (e) => sibuk(e.currentTarget, async () => { const r = await API.baca('migrasiPindai', dataMg()); tampil(r, $('#mgHasil', w)); $('#mgHasil', w).insertAdjacentHTML('beforeend', `<p class="small muted">Sheet: ${esc(r.sheet)} (${r.jumlahBaris} baris). Sheet lain: ${esc(r.daftarSheet.join(', '))}</p>`); $('#mgJalan', w).disabled = !(r.tambah || r.ubah); });
    $('#mgJalan', w).onclick = (e) => sibuk(e.currentTarget, async () => { const j = await API.tulis('migrasiJalankan', dataMg()); toast(j.message); tampil(j.data, $('#mgHasil', w)); await App.bootBaru(); e.currentTarget.disabled = true; });
  }
};

// ================= W-13 AKUN PENGGUNA =================
HAL.akun = {
  judul: 'Akun Pengguna',
  tampil(el) {
    this.el = el;
    el.innerHTML = `<div class="kepala"><div><h1>Akun Pengguna</h1><p>Setiap guru/staf punya akun sendiri. Satu akun boleh memegang lebih dari satu peran (mis. Walikelas sekaligus Guru PJ).</p></div>
      <div class="aksi"><button class="btn utama" id="akBaru">${ikon('plus')} Tambah akun</button></div></div><div class="kartu" id="akIsi">${skel(5, 44)}</div>`;
    $('#akBaru', el).onclick = () => this.form();
    this.muat();
  },
  muat() {
    API.baca('penggunaDaftar', {}, { cache: 'akun', ttl: 0, onSegar: (d) => this.gambar(d) }).then((d) => this.gambar(d)).catch((e) => { $('#akIsi', this.el).innerHTML = kosong('awas', 'Gagal memuat', esc(e.message)); });
  },
  gambar(list) {
    this.list = list;
    $('#akIsi', this.el).innerHTML = list.length ? `<div class="tabel-wrap"><table class="t"><thead><tr><th>Nama</th><th>Username</th><th>Peran</th><th>Terkait</th><th>Status</th><th></th></tr></thead><tbody>
      ${list.map((u) => `<tr><td><b>${esc(u.nama)}</b></td><td class="mono">${esc(u.username)}</td><td>${u.peran.map((p) => `<span class="pil polos abu" style="margin:2px">${PERAN[p]}</span>`).join('')}</td>
        <td class="small">${[u.kelas ? 'Kelas ' + esc(u.kelas) : '', u.kodeGuru ? 'Guru ' + esc(u.kodeGuru) : ''].filter(Boolean).join(' · ') || '-'}</td><td>${u.aktif === 'TIDAK' ? pil('Nonaktif', 'abu') : pil('Aktif')}</td>
        <td class="nowrap"><button class="btn kecil hantu ikon" data-ubah="${esc(u.id)}" aria-label="Ubah">${ikon('ubah', 'sm')}</button><button class="btn kecil hantu ikon bahaya" data-hapus="${esc(u.id)}" aria-label="Hapus">${ikon('hapus', 'sm')}</button></td></tr>`).join('')}</tbody></table></div>`
      : kosong('kunci', 'Belum ada akun', 'Buat akun untuk TU, walikelas, guru PJ, dan kepala sekolah. Saat ini Anda masuk memakai akses darurat.');
    $('#akIsi', this.el).onclick = async (e) => {
      const u = e.target.closest('[data-ubah]'); if (u) return this.form(this.list.find((x) => x.id === u.dataset.ubah));
      const d = e.target.closest('[data-hapus]');
      if (d) { const x = this.list.find((y) => y.id === d.dataset.hapus); if (!(await konfirmasi('Hapus akun?', 'Akun <b>' + esc(x.nama) + '</b> tidak bisa masuk lagi. Riwayat absensi tetap tersimpan.', 'Hapus akun', 'bahaya'))) return;
        try { const j = await API.tulis('penggunaHapus', { id: x.id }); toast(j.message); this.muat(); App.bootBaru(); } catch (er) { toast(er.message, 'galat'); } }
    };
  },
  form(u) {
    const baru = !u; u = u || { peran: [], aktif: 'YA' };
    const acak = () => { const h = 'abcdefghjkmnpqrstuvwxyz23456789'; let s = ''; const r = crypto.getRandomValues(new Uint8Array(10)); r.forEach((b) => { s += h[b % h.length]; }); return s; };
    modal({
      judul: baru ? 'Tambah akun' : 'Ubah akun ' + u.username,
      isi: `<label class="f"><span>Nama lengkap</span><input class="in" name="nama" value="${esc(u.nama || '')}" required></label>
        <div class="grid g2" style="gap:0 12px"><label class="f"><span>Username</span><input class="in mono" name="username" value="${esc(u.username || '')}" autocapitalize="none" required placeholder="mis. bu.ummi"><small>Huruf kecil, angka, titik.</small></label>
        <label class="f"><span>Status</span><select class="in" name="aktif">${opsiSelect([{ v: 'YA', l: 'Aktif' }, { v: 'TIDAK', l: 'Nonaktif' }], u.aktif)}</select></label></div>
        <div class="f"><span style="display:block;margin-bottom:6px;font-weight:500">Peran</span>${Object.keys(PERAN).map((p) => `<label class="cek"><input type="checkbox" name="peran" value="${p}" ${u.peran.includes(p) ? 'checked' : ''}> ${PERAN[p]} <span class="small muted">— ${{ operator: 'kelola semua data & pengaturan', tu: 'absen guru KBM & pembina exkul', pj: 'absen kegiatan yang dipegang', walikelas: 'absen siswa kelasnya', kepsek: 'lihat semua rekap & dashboard', admintpq: 'absen ustadz TPQ hari ini', kepalatpq: 'kelola data TPQ, koreksi & rekap TPQ' }[p]}</span></label>`).join('')}</div>
        <div class="grid g2" style="gap:0 12px"><label class="f" id="fKelasWk"><span>Kelas (untuk walikelas)</span><select class="in" name="kelas">${opsiSelect(App.kelas().map((k) => ({ v: k.id, l: k.nama })), u.kelas, '-')}</select></label>
        <label class="f"><span>Kode guru (opsional)</span><select class="in" name="kodeGuru">${opsiSelect(App.guruAktif().map((g) => ({ v: g.kode, l: g.kode + ' — ' + g.nama })), u.kodeGuru, '-')}</select></label></div>
        <label class="f"><span>${baru ? 'Sandi awal' : 'Sandi baru (kosongkan bila tidak diganti)'}</span><div class="baris" style="flex-wrap:nowrap"><input class="in mono" name="sandi" ${baru ? 'required' : ''} minlength="8" autocomplete="new-password"><button type="button" class="btn" id="fAcak">Buat acak</button></div>
          <small>Minimal 8 karakter. Berikan sandi ini langsung ke pemilik akun; ia bisa menggantinya di menu Profil.</small></label>`,
      tombol: [{ label: 'Batal' }, { label: 'Simpan akun', kelas: 'utama', aksi: async (d, v) => {
        const j = await API.tulis('penggunaSimpan', Object.assign({ id: u.id }, v)); toast(j.message); this.muat(); App.bootBaru();
      } }],
      saatBuka: (d) => { $('#fAcak', d).onclick = () => { $('[name=sandi]', d).value = acak(); }; }
    });
  }
};

// ================= W-14 HARI KHUSUS & PENGATURAN =================
HAL.pengaturan = {
  judul: 'Hari Khusus & Pengaturan',
  tab: 'hari',
  tampil(el) {
    this.el = el;
    el.innerHTML = `<div class="kepala"><div><h1>Hari Khusus & Pengaturan</h1><p>Kalender libur dan agenda khusus, identitas madrasah untuk kop cetakan, dan notifikasi WhatsApp.</p></div></div>
      <div class="tab" id="pgTab">${[['hari', 'Hari khusus'], ['umum', 'Identitas & kop'], ['wa', 'WhatsApp']].map((t) => `<button data-t="${t[0]}" class="${this.tab === t[0] ? 'on' : ''}">${t[1]}</button>`).join('')}</div><div id="pgIsi"></div>`;
    $('#pgTab', el).onclick = (e) => { const b = e.target.closest('button'); if (!b) return; this.tab = b.dataset.t; this.tampil(el); };
    this[this.tab]();
  },
  hari() {
    const w = $('#pgIsi', this.el);
    this.bln = this.bln || App.hariIni().slice(0, 7);
    const hk = {}; (App.boot.hariKhusus || []).forEach((h) => { hk[h.tanggal] = h; });
    const hari = []; const p = this.bln.split('-').map(Number); const n = new Date(Date.UTC(p[0], p[1], 0)).getUTCDate();
    const awal = new Date(Date.UTC(p[0], p[1] - 1, 1)).getUTCDay();
    for (let i = 0; i < awal; i++) hari.push(null);
    for (let d = 1; d <= n; d++) hari.push(this.bln + '-' + String(d).padStart(2, '0'));
    const daftar = (App.boot.hariKhusus || []).filter((h) => h.tanggal.slice(0, 7) === this.bln).sort((a, b) => a.tanggal < b.tanggal ? -1 : 1);
    w.innerHTML = `<div class="grid g-2-1"><div class="kartu"><div class="baris" style="margin-bottom:12px" id="hkBln">${pilihBulan('bulan', this.bln)}<span class="sp"></span><button class="btn utama" id="hkBaru">${ikon('plus')} Tambah hari khusus</button></div>
        <div class="kalender">${HARI.map((h) => `<div class="hd">${h.slice(0, 3)}</div>`).join('')}${hari.map((t) => t ? `<button type="button" data-t="${t}" class="${namaHari(t) === 'Ahad' ? 'ahad' : ''} ${hk[t] ? esc(hk[t].jenis) + ' ' + (hk[t].hariKbm === 'Pasif' ? 'Pasif' : '') : ''} ${t === App.hariIni() ? 'hari-ini' : ''}"><b>${+t.slice(8)}</b>${hk[t] ? `<small>${esc(hk[t].keterangan || hk[t].jenis)}</small>` : ''}</button>` : '<span></span>').join('')}</div>
        <p class="small muted mt">Klik tanggal untuk menambah atau mengubah. Ahad otomatis libur.</p></div>
      <div class="kartu"><h3>${bulanIndo(this.bln)}</h3>${daftar.map((h) => `<div class="baris" style="padding:10px 0;border-bottom:1px solid var(--line)"><div style="flex:1"><b>${tglIndo(h.tanggal)}</b><div class="small muted">${esc(h.keterangan)}</div></div>${pil(h.jenis)} ${pil(h.hariKbm === 'Libur' ? 'Libur' : 'KBM ' + h.hariKbm, h.hariKbm)}</div>`).join('') || '<p class="muted small">Tidak ada hari khusus bulan ini.</p>'}
        <div class="banner biru mt">${ikon('info')}<div class="small"><b>Libur</b> = tidak ada absensi & jam. <b>Pasif</b> = absensi tetap diisi, jam masuk kolom Pasif (mis. istighosah, hari berduka). <b>Aktif</b> = KBM biasa.</div></div></div></div>`;
    pasangGeser($('#hkBln', w), (b) => { this.bln = b; this.hari(); });
    const form = (t) => { const h = hk[t] || { tanggal: t || App.hariIni(), jenis: 'Libur', hariKbm: 'Libur' };
      modal({ judul: hk[t] ? 'Ubah hari khusus' : 'Tambah hari khusus',
        isi: `<label class="f"><span>Tanggal</span><input class="in" type="date" name="tanggal" value="${esc(h.tanggal)}" ${hk[t] ? 'readonly' : ''}></label>
          <div class="grid g2" style="gap:0 12px"><label class="f"><span>Jenis</span><select class="in" name="jenis" id="hkJenis">${opsiSelect(['Libur', 'Istighosah', 'Hari Berduka', 'Kegiatan', 'Lainnya'], h.jenis)}</select></label>
          <label class="f"><span>Perlakuan KBM</span><select class="in" name="hariKbm" id="hkKbm">${opsiSelect([{ v: 'Libur', l: 'Libur (tanpa absensi)' }, { v: 'Pasif', l: 'KBM Pasif' }, { v: 'Aktif', l: 'KBM Aktif' }], h.hariKbm)}</select></label></div>
          <label class="f"><span>Keterangan</span><input class="in" name="keterangan" value="${esc(h.keterangan || '')}" placeholder="mis. Libur Hari Berduka (Alm. …)"><small>Tampil di kolom Berita Harian rekap.</small></label>`,
        tombol: [hk[t] ? { label: 'Hapus', kelas: 'bahaya', aksi: async () => { const j = await API.tulis('masterHapus', { tabel: 'HariKhusus', id: t }); toast(j.message); await App.bootBaru(); this.hari(); } } : null, { label: 'Batal' },
          { label: 'Simpan', kelas: 'utama', aksi: (d, v) => simpanMaster('HariKhusus', v, () => this.hari()) }].filter(Boolean),
        saatBuka: (d) => { $('#hkJenis', d).onchange = (e) => { $('#hkKbm', d).value = e.target.value === 'Libur' ? 'Libur' : e.target.value === 'Kegiatan' ? 'Aktif' : 'Pasif'; }; } }); };
    $('#hkBaru', w).onclick = () => form();
    $$('.kalender [data-t]', w).forEach((b) => (b.onclick = () => form(b.dataset.t)));
  },
  muatAtur() { return API.baca('pengaturanAmbil', {}); },
  async umum() {
    const w = $('#pgIsi', this.el); w.innerHTML = skel(4);
    try {
      const d = await this.muatAtur(), v = d.nilai, logo = await App.logoData();
      const f = (k, l, h) => `<label class="f"><span>${l}</span><input class="in" name="${k}" value="${esc(v[k])}">${h ? `<small>${h}</small>` : ''}</label>`;
      w.innerHTML = `<div class="grid g2"><form class="kartu" id="pgForm"><h3>Identitas madrasah</h3><p class="ket">Dipakai di kop setiap cetakan/PDF.</p>
          ${f('NAMA_MADRASAH', 'Nama madrasah')}${f('ALAMAT', 'Alamat')}${f('KOTA', 'Kota (untuk tanggal tanda tangan)')}${f('TAHUN_AJARAN', 'Tahun pelajaran aktif', 'Format 2026/2027. Dipakai untuk rekap istighosah 1 tahun dan grafik.')}
          ${f('KEPALA_MADRASAH', 'Nama kepala madrasah')}${f('NIP_KEPALA', 'NIP kepala madrasah (opsional)')}<button class="btn utama">${ikon('cek')} Simpan identitas</button></form>
        <div class="kartu"><h3>Logo kop</h3><p class="ket">Gambar PNG/JPG, sebaiknya latar transparan, maks. 2 MB.</p>
          <div style="width:120px;height:120px;border:1px solid var(--line);border-radius:14px;display:grid;place-items:center;overflow:hidden;background:var(--surface-2)">${logo ? `<img src="${logo}" alt="Logo" style="max-width:100%;max-height:100%">` : ikon('gambar')}</div>
          <label class="dropzone mt">${ikon('unggah')}<div><b>Pilih logo</b></div><input type="file" accept="image/*" hidden id="pgLogo"></label></div></div>`;
      $('#pgForm', w).onsubmit = (e) => { e.preventDefault(); sibuk($('button', e.target), async () => { const j = await API.tulis('pengaturanSimpan', { nilai: nilaiForm(e.target) }); toast(j.message); await App.bootBaru(); }); };
      $('#pgLogo', w).onchange = async (e) => { const fl = e.target.files[0]; if (!fl) return; try { toast('Mengunggah logo…', 'info'); const data = await bacaBerkas(fl); const j = await API.tulis('logoUnggah', { nama: fl.name, mime: fl.type, data }); toast(j.message); await App.bootBaru(); this.umum(); } catch (er) { toast(er.message, 'galat'); } };
    } catch (e) { w.innerHTML = kosong('awas', 'Gagal memuat', esc(e.message)); }
  },
  async wa() {
    const w = $('#pgIsi', this.el); w.innerHTML = skel(4);
    try {
      const d = await this.muatAtur(), v = d.nilai, tok = d.rahasia.FONNTE_TOKEN;
      const pratinjau = (t) => t.replace(/\{(\w+)\}/g, (m, k) => ({ nama_wali: 'Bapak Dani', nama_siswa: 'Ahmad Dani Ramadhan', kelas: '4', hari: 'Rabu', tanggal: '2 Desember 2026', nama_madrasah: v.NAMA_MADRASAH }[k] || m));
      w.innerHTML = `<div class="grid g2"><div class="kartu"><h3>Pesan otomatis siswa Alpa</h3><p class="ket">Dikirim ke nomor WA wali saat walikelas menyimpan absensi dengan status Alpa. Pesan masuk antrean dan dikirim dalam ±1 menit.</p>
          <label class="f"><span>Kirim otomatis</span>${seg('NOTIF_WA_AKTIF', [{ v: 'YA', l: 'Aktif' }, { v: 'TIDAK', l: 'Matikan' }], String(v.NOTIF_WA_AKTIF).toUpperCase() === 'TIDAK' ? 'TIDAK' : 'YA', 'netral')}</label>
          <label class="f"><span>Templat pesan</span><textarea class="in" id="waTpl" rows="7">${esc(v.TEMPLATE_WA_ALPA)}</textarea>
            <small>Isian otomatis: ${['nama_wali', 'nama_siswa', 'kelas', 'hari', 'tanggal', 'nama_madrasah'].map((k) => `<button type="button" class="btn kecil hantu mono" data-sisip="{${k}}" style="min-height:28px;padding:0 6px">{${k}}</button>`).join(' ')}</small></label>
          <div class="wa-bubble" id="waPre">${esc(pratinjau(v.TEMPLATE_WA_ALPA))}</div>
          <button class="btn utama mt" id="waSimpan">${ikon('cek')} Simpan pengaturan pesan</button></div>
        <div class="kartu"><h3>Token Fonnte</h3><p class="ket">WhatsApp dikirim lewat layanan Fonnte (fonnte.com). Token disimpan aman di server dan tidak pernah tampil utuh.</p>
          <p>Status: ${tok.ada ? pil('Terpasang ' + tok.samar, 'ok') : pil('Belum diisi', 'peringatan')}</p>
          <label class="f"><span>${tok.ada ? 'Ganti token' : 'Tempel token'}</span><input class="in mono" id="waTok" autocomplete="off" placeholder="Token dari dashboard Fonnte"></label>
          <div class="baris"><button class="btn utama" id="waTokSimpan">Simpan token</button>${tok.ada ? `<button class="btn bahaya" id="waTokHapus">Hapus token</button>` : ''}</div>
          <hr style="border:0;border-top:1px solid var(--line);margin:18px 0"><h3>Uji kirim</h3><p class="ket">Kirim pesan percobaan ke nomor Anda sendiri.</p>
          <div class="baris" style="flex-wrap:nowrap"><input class="in mono" id="waUji" placeholder="08xxxxxxxxxx" inputmode="tel"><button class="btn" id="waUjiB">${ikon('wa')} Kirim uji</button></div></div></div>`;
      const tpl = $('#waTpl', w);
      tpl.oninput = () => { $('#waPre', w).textContent = pratinjau(tpl.value); };
      $$('[data-sisip]', w).forEach((b) => (b.onclick = () => { const p = tpl.selectionStart; tpl.value = tpl.value.slice(0, p) + b.dataset.sisip + tpl.value.slice(tpl.selectionEnd); tpl.oninput(); tpl.focus(); }));
      $('#waSimpan', w).onclick = (e) => sibuk(e.currentTarget, async () => { const on = $('[data-seg=NOTIF_WA_AKTIF] .on', w).dataset.v; const j = await API.tulis('pengaturanSimpan', { nilai: { NOTIF_WA_AKTIF: on, TEMPLATE_WA_ALPA: tpl.value } }); toast(j.message); await App.bootBaru(); });
      $('#waTokSimpan', w).onclick = (e) => sibuk(e.currentTarget, async () => { const t = $('#waTok', w).value.trim(); if (!t) throw new Error('Tempel token terlebih dahulu.'); const j = await API.tulis('pengaturanSimpan', { rahasia: { FONNTE_TOKEN: t } }); toast('Token tersimpan.'); this.wa(); return j; });
      const th = $('#waTokHapus', w); if (th) th.onclick = (e) => sibuk(e.currentTarget, async () => { if (!(await konfirmasi('Hapus token Fonnte?', 'WhatsApp otomatis berhenti terkirim sampai token diisi lagi.', 'Hapus', 'bahaya'))) return; await API.tulis('pengaturanSimpan', { rahasia: { FONNTE_TOKEN: '__HAPUS__' } }); toast('Token dihapus.'); this.wa(); });
      $('#waUjiB', w).onclick = (e) => sibuk(e.currentTarget, async () => { const r = await API.baca('waUji', { nomor: $('#waUji', w).value }); toast('Pesan uji terkirim. Cek WhatsApp nomor tersebut.'); return r; });
    } catch (e) { w.innerHTML = kosong('awas', 'Gagal memuat', esc(e.message)); }
  }
};

// ================= W-15 LOG =================
HAL.log = {
  judul: 'Log & Notifikasi',
  tab: 'wa',
  tampil(el) {
    this.el = el;
    el.innerHTML = `<div class="kepala"><div><h1>Log & Notifikasi</h1><p>Riwayat pesan WhatsApp ke wali murid dan jejak perubahan data (300 terbaru).</p></div>
      <div class="aksi"><button class="btn" id="lgProses">${ikon('segar')} Proses antrean WA sekarang</button></div></div>
      <div class="tab" id="lgTab"><button data-t="wa" class="${this.tab === 'wa' ? 'on' : ''}">WhatsApp</button><button data-t="akt" class="${this.tab === 'akt' ? 'on' : ''}">Aktivitas</button></div>
      <div class="kartu"><div class="cari" style="margin-bottom:12px">${ikon('cari')}<input class="in" id="lgCari" placeholder="Cari"></div><div id="lgIsi">${skel(6, 40)}</div></div>`;
    $('#lgTab', el).onclick = (e) => { const b = e.target.closest('button'); if (!b) return; this.tab = b.dataset.t; this.tampil(el); };
    $('#lgProses', el).onclick = (e) => sibuk(e.currentTarget, async () => { await API.baca('waProsesSekarang', {}); toast('Antrean diproses.'); this.muat(); });
    $('#lgCari', el).oninput = debounce(() => this.gambar(), 200);
    this.muat();
  },
  muat() {
    API.baca(this.tab === 'wa' ? 'logWa' : 'logAktivitas', {}).then((d) => { this.data = d; this.gambar(); }).catch((e) => { $('#lgIsi', this.el).innerHTML = kosong('awas', 'Gagal memuat', esc(e.message)); });
  },
  gambar() {
    const q = $('#lgCari', this.el).value.toLowerCase(), d = (this.data || []).filter((x) => !q || JSON.stringify(x).toLowerCase().includes(q)), w = $('#lgIsi', this.el);
    if (!d.length) { w.innerHTML = kosong('log', 'Belum ada catatan', ''); return; }
    w.innerHTML = this.tab === 'wa' ? `<div class="tabel-wrap"><table class="t"><thead><tr><th>Dibuat</th><th>Tujuan</th><th>Penerima</th><th>Pesan</th><th>Status</th><th>Respon</th><th></th></tr></thead><tbody>
      ${d.map((x) => `<tr><td class="mono small nowrap">${esc(String(x.dibuat).slice(0, 16))}</td><td class="mono">${esc(String(x.tujuan).slice(0, 4) + '••••' + String(x.tujuan).slice(-3))}</td><td>${esc(x.nama)}</td><td class="small" style="max-width:280px" title="${esc(x.pesan)}">${esc(String(x.pesan).slice(0, 80))}…</td>
        <td>${pil(x.status)}${+x.percobaan ? `<div class="small muted">${x.percobaan}x coba</div>` : ''}</td><td class="small">${esc(x.respon)}</td><td>${x.status === 'Gagal' || x.status === 'Batal' ? `<button class="btn kecil" data-ulang="${esc(x.id)}">Kirim ulang</button>` : ''}</td></tr>`).join('')}</tbody></table></div>`
      : `<div class="tabel-wrap"><table class="t"><thead><tr><th>Waktu</th><th>Pengguna</th><th>Aksi</th><th>Rincian</th></tr></thead><tbody>
      ${d.map((x) => `<tr><td class="mono small nowrap">${esc(x.waktu)}</td><td>${esc(x.pengguna)}</td><td class="mono small">${esc(x.aksi)}</td><td class="small">${esc(x.detail)}</td></tr>`).join('')}</tbody></table></div>`;
    w.onclick = (e) => { const b = e.target.closest('[data-ulang]'); if (b) sibuk(b, async () => { const j = await API.tulis('waKirimUlang', { id: b.dataset.ulang }); toast(j.message); this.muat(); }); };
  }
};
