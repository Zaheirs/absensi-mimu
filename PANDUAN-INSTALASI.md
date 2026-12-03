# Panduan Instalasi — Absensi Terpadu MI Miftahul Ulum Semampir

Versi 1.0.0 · perkiraan waktu ±45–60 menit · kerjakan di laptop.

Aplikasi terdiri dari dua bagian:

| Bagian | Tempat | Isi |
|---|---|---|
| **Backend** (server) | Google Apps Script di akun Google madrasah | 11 berkas `.gs` + `appsscript.json` |
| **Frontend** (tampilan) | GitHub Pages | isi ZIP `absensi-mimu-v1.0.0.zip` |

Data tersimpan di Google Sheets, foto dan berita acara di Google Drive, keduanya dibuat otomatis.

---

## A. Backend — Google Apps Script

1. **Buat proyek.** Buka <https://script.google.com/home/projects/create> dengan akun Google madrasah. Ganti nama proyek menjadi `Absensi Terpadu MI Miftahul Ulum Backend`.
2. **Tampilkan `appsscript.json`.** ⚙ Setelan proyek → centang *Tampilkan file manifes "appsscript.json" di editor*.
3. **Tempel berkas, urut seperti ini:**

   | No | Nama berkas | Isi |
   |---|---|---|
   | 1 | `appsscript.json` | sudah ada — ganti isinya saja |
   | 2 | `Config.gs` | **ganti nama** `Kode.gs` menjadi `Config`, lalu ganti isinya |
   | 3 | `Core.gs` | inti server: sesi login, cache, pintu masuk API |
   | 4 | `Auth.gs` | login, akun pengguna, daftar hak akses |
   | 5 | `Master.gs` | data induk, beranda, pengaturan |
   | 6 | `AbsenGuru.gs` | absen guru KBM, Aktif/Pasif, pengganti, rekap |
   | 7 | `AbsenSiswa.gs` | absen siswa walikelas |
   | 8 | `Notifikasi.gs` | antrean WhatsApp Fonnte |
   | 9 | `Kegiatan.gs` | istighosah & evenan, foto, berita acara |
   | 10 | `Laporan.gs` | dashboard kepala sekolah |
   | 11 | `Migrasi.gs` | impor dari spreadsheet lama |
   | 12 | `Sistem.gs` | setup, data awal jadwal KBM 2026-2027 |

   Berkas baru: klik **+** di samping *Berkas* → *Skrip* → ketik nama **tanpa** `.gs`. Setiap berkas: Ctrl+A → Ctrl+V → Ctrl+S.
4. **Jalankan `setupAppEnvironment` sekali.** Buka `Sistem.gs`, pilih fungsi `setupAppEnvironment`, klik ▷ Jalankan, izinkan akses (*Lanjutan → Buka … (tidak aman) → Izinkan*). Tunggu log menulis **Setup selesai!**
5. **Catat sandi darurat** yang tampil di log (username `darurat`). Hanya tampil sekali. Lupa? Jalankan fungsi `resetAksesDarurat`.
6. **Terbitkan.** Deploy → Deployment baru → Aplikasi web. Jalankan sebagai: **Saya**. Yang memiliki akses: **Siapa saja**. Salin URL berakhiran `/exec`.
7. **Uji.** Buka `URL/exec?ping` di browser. Berhasil bila tampil `{"success":true …`.

Setup juga memasang dua pemicu otomatis: pengirim WhatsApp (tiap 1 menit) dan penghangat cache (tiap 10 menit, jam sekolah).

## B. Frontend — GitHub Pages

1. **Ekstrak** `absensi-mimu-v1.0.0.zip`. Folder hasil `absensi-mimu` langsung berisi `index.html`, `css`, `js`, `icons`. **Folder inilah yang di-push.**
2. **Isi alamat server.** Buka `js/config.js` dengan Notepad, ganti isinya:
   ```js
   window.APP_CONFIG = { GAS_URL: 'https://script.google.com/macros/s/ID_ANDA/exec' };
   ```
3. **Buat repository** di <https://github.com/new> bernama `absensi-mimu`, Public, tanpa README.
4. **Kirim dari folder `absensi-mimu`** (buka PowerShell di folder itu — pastikan `dir` menampilkan `index.html`):
   ```
   git init
   git add .
   git commit -m "Absensi Terpadu v1.0.0"
   git branch -M main
   git remote add origin https://github.com/Zaheirs/absensi-mimu.git
   git push -u origin main
   ```
   Diminta password? Pakai Personal Access Token (github.com/settings/tokens, centang *repo*).
5. **Aktifkan Pages.** Repository → Settings → Pages → *Deploy from a branch* → `main` / `(root)` → Save. Setelah 1–2 menit situs aktif di `https://zaheirs.github.io/absensi-mimu/`.

## C. Masuk pertama & setelan awal (Operator)

1. Buka situs, masuk dengan `darurat` + sandi dari langkah A5.
2. **Akun Pengguna** → buat akun untuk TU, tiap walikelas (pilih kelasnya), Guru PJ, dan Kepala Sekolah. Satu akun boleh punya beberapa peran. Buat juga akun Operator untuk Anda sendiri, lalu pakai akun itu sehari-hari.
3. **Data Induk** → *Guru* dan *Jadwal KBM* sudah terisi dari PDF jadwal 2026-2027; periksa. *Jadwal Exkul* → isi pembina Pramuka & Banjari. *Impor & Migrasi* → tempel daftar siswa dari Excel (NIS, Nama, Kelas, L/P, Nama wali, No. WA wali) → *Periksa dulu* → *Simpan*.
4. **Hari Khusus & Pengaturan** → *Identitas & kop*: unggah logo, periksa nama kepala madrasah. *Hari khusus*: isi tanggal libur dan hari Pasif (mis. istighosah, hari berduka).
5. **WhatsApp** → tempel token Fonnte, lalu *Kirim uji* ke nomor Anda.

## Cara pakai harian

| Peran | Tugas |
|---|---|
| TU | Absen Guru KBM tiap hari: pilih **Aktif/Pasif**, ubah status guru yang tidak hadir, pilih guru pengganti. Berita harian terbentuk otomatis. |
| Walikelas | Absen Siswa sekali sehari. Siswa **Alpa** → WA otomatis ke wali. |
| Guru PJ | Kegiatan → buat istighosah/evenan → absen guru & siswa → unggah foto & berita acara. |
| Kepala Sekolah | Dashboard & rekap (lihat saja). |
| Semua | Pusat Rekap & Cetak → *Cetak / Unduh PDF* (pilih "Simpan sebagai PDF"). |

**Rumus rekap gaji:** Jumlah @guru = Pasif KBM + Aktif KBM. Jam pada tanggal berstatus Pasif masuk kolom Pasif; guru pengganti mendapat jam yang ia gantikan.

## Pembaruan

- **Kode backend berubah:** Deploy → Kelola deployment → ✏ → Versi baru → Deploy (URL `/exec` tetap).
- **Frontend berubah:** di folder `absensi-mimu`: `git add .` → `git commit -m "update"` → `git push`.

## Jika ada masalah

- **"Alamat server belum diisi"** → `js/config.js` masih contoh. Ulangi B2, lalu push.
- **"Gagal terhubung ke server"** → URL harus berakhiran `/exec` dan akses *Siapa saja*.
- **WA tidak terkirim** → Log & Notifikasi → lihat kolom *Respon*. Biasanya token Fonnte belum diisi, perangkat Fonnte terputus, atau nomor wali kosong.
- **Rekap ada "Belum diisi"** → hari itu absen guru belum disimpan. Operator dapat mengisi tanggal lampau.
- **Walikelas tidak bisa membuka kelas** → di Akun Pengguna pastikan peran Walikelas dan kelasnya sudah dipilih.
- **Tampilan versi lama** → Ctrl+Shift+R di laptop; di HP tutup aplikasi lalu buka lagi.
