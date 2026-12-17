# VeriCheck+

VeriCheck+ adalah aplikasi web untuk memeriksa kelengkapan **rekam medis elektronik (RME)** dan kesesuaian **coding diagnosis serta tindakan** sebelum klaim diajukan. Verifikator menilai setiap kunjungan, menugaskan temuan kepada petugas, lalu memeriksa hasil perbaikannya. Dashboard dan laporan membantu memantau pekerjaan yang masih terbuka serta kunjungan yang sudah siap klaim.

**[Buka demo VeriCheck+](https://vericheck-plus.vercel.app)**

Versi ini memakai data simulasi. Langkah penggunaan di bawah mengikuti aplikasi REV 3 yang sudah dimigrasikan. Delapan tangkapan layar berasal dari SRS bagian 4.1, *User Interfaces*. Nomor halaman pada keterangan gambar mengikuti nomor yang tercetak di SRS.

## Isi README

- [Fitur utama](#fitur-utama)
- [Akun dan hak akses](#akun-dan-hak-akses)
- [Panduan penggunaan](#panduan-penggunaan)
- [Cara kerja program](#cara-kerja-program)
- [Menjalankan secara lokal](#menjalankan-secara-lokal)
- [Deploy ke Vercel](#deploy-ke-vercel)
- [Pemecahan masalah](#pemecahan-masalah)

## Fitur utama

| Menu | Fungsi |
| --- | --- |
| Dashboard | Menampilkan jumlah kunjungan, audit selesai, temuan aktif, dan kasus siap klaim. Grafik merangkum status audit, jenis temuan, dan akar masalah. |
| Data Pasien | Mencari kunjungan dan melihat RME. Dokumen yang tampil menyesuaikan jenis pelayanan, misalnya SEP, catatan kunjungan atau CPPT, hasil penunjang, resume, dan kode diagnosis/tindakan. |
| Audit Dokumen RME | Mencatat penilaian dalam dua tahap, yaitu **Kelengkapan RM** dan **Berkas Pendukung**. Sistem menghitung persentase dan membuat temuan dari jawaban yang perlu ditindaklanjuti. |
| Audit Coding | Membandingkan kode ICD-10 dan ICD-9-CM dengan dokumentasi kunjungan. Instrumen mencakup dokumentasi klinis, ketepatan kode, dan audit klinis, beserta rekap temuan coding. |
| Temuan & Perbaikan | Menetapkan akar masalah, menugaskan temuan, mengirim pengingat, dan memverifikasi hasil perbaikan. |
| Permintaan Perbaikan | Menampilkan pekerjaan yang ditugaskan kepada akun petugas serta status tindak lanjutnya. |
| Kesiapan Klaim | Menampilkan status kedua audit, jumlah temuan aktif, dan kesiapan setiap kunjungan. |
| Laporan Audit | Memfilter rekap audit berdasarkan periode, jenis audit, dan jenis pelayanan, serta mengunduh laporan PDF atau Excel. |
| Notifikasi dan akun | Membuka pemberitahuan tindak lanjut, memperbarui profil dan kata sandi, serta mengelola akun pengguna bagi Verifikator. |

## Akun dan hak akses

| Peran | Username demo | Wewenang |
| --- | --- | --- |
| Verifikator | `verifikator` | Melihat seluruh kasus, menjalankan kedua audit, menugaskan dan memverifikasi temuan, melihat kesiapan klaim, mengunduh laporan, dan mengelola akun. |
| Dokter Penanggung Jawab Pelayanan (DPJP) | `dpjp.rizki` | Melihat permintaan perbaikan yang ditugaskan beserta RME terkait, menulis catatan, dan menandai perbaikan sudah dilengkapi. |
| Coder | `coder.yuli` | Menindaklanjuti permintaan yang ditugaskan, misalnya temuan kesesuaian kode, dan menandai perbaikan sudah dilengkapi. |
| Perawat | `perawat.anita` | Menindaklanjuti permintaan yang ditugaskan, misalnya kelengkapan dokumentasi keperawatan, dan menandai perbaikan sudah dilengkapi. |

Gunakan kata sandi demo yang dibagikan pengelola. Semua peran dapat membaca notifikasi masing-masing, memperbarui profil, dan mengubah kata sandi sendiri.

## Panduan penggunaan

### 1. Masuk ke aplikasi

1. Buka alamat demo, masukkan **Username** dan **Kata sandi**, lalu klik **Masuk**.
2. Akun Verifikator diarahkan ke **Dashboard**. Akun DPJP, Coder, dan Perawat diarahkan ke **Permintaan Perbaikan**.
3. Klik ikon lonceng untuk membuka notifikasi. Untuk mengakhiri sesi, klik menu nama pengguna lalu pilih **Keluar**.

![Halaman Masuk VeriCheck+ dengan kolom username dan kata sandi](docs/images/srs-login.png)

*SRS, hlm. 16 — Halaman Masuk.*

### 2. Pantau pekerjaan dan pilih data pasien

1. Sebagai Verifikator, buka **Dashboard**. Isi tanggal awal dan akhir pada **Periode** untuk melihat ringkasan kunjungan pada rentang tersebut. Pilih **Reset** untuk menghapus filter tanggal.
2. Buka **Data Pasien**. Cari berdasarkan nomor RM, nama pasien, nomor SEP, atau DPJP. Gunakan filter jenis pelayanan, status audit, status verifikasi, atau periode bila diperlukan.
3. Klik **Lihat RME** untuk meninjau episode pelayanan, atau pilih **Audit Dokumen RME** untuk memulai penilaian. Tombol **Audit Coding** aktif setelah hasil audit dokumen disimpan.

![Dashboard dengan indikator kunjungan, status audit, temuan, dan kesiapan klaim](docs/images/srs-dashboard.png)

*SRS, hlm. 16 — Dashboard.*

![Data Pasien dengan pencarian, filter, dan aksi buka RME atau audit](docs/images/srs-data-pasien.png)

*SRS, hlm. 17 — Data Pasien.*

### 3. Lakukan Audit Dokumen RME

1. Buka **Audit Dokumen RME** lalu klik **Pilih Data RME**. Anda juga dapat membuka audit dari baris kunjungan di **Data Pasien**.
2. Pada tahap **Kelengkapan RM**, periksa dokumen di panel kiri dan isi semua jawaban di panel kanan. Pilihan mengikuti indikator, misalnya **Lengkap**, **Tidak Lengkap**, dan **Tidak Ada**.
3. Klik **Lanjut ke Berkas Pendukung**. Periksa semua indikator yang berlaku untuk jenis pelayanan tersebut dan isi keterangan saat jawaban selain **Lengkap**, **Benar**, atau **Ya**.
4. Tambahkan catatan auditor jika perlu, lalu klik **Simpan Hasil Audit RME**. Ringkasan penyimpanan menampilkan persentase kelengkapan dan jumlah temuan. Gunakan **Lanjut ke Audit Coding** untuk menilai kunjungan yang sama.

![Audit Dokumen RME dengan panel dokumen di kiri dan instrumen kelengkapan di kanan](docs/images/srs-audit-rme.png)

*SRS, hlm. 18 — Audit Dokumen RME setelah data dipilih.*

### 4. Lakukan Audit Coding

1. Pilih kasus yang sudah selesai **Audit Dokumen RME**.
2. Bandingkan diagnosis utama, diagnosis sekunder, dan prosedur dengan RME. Isi semua indikator dengan **Ya**, **Tidak**, atau **TDD** (Tidak Dapat Dinilai). Beri keterangan untuk **Tidak** dan **TDD**.
3. Pada **Rekapitulasi Temuan Audit**, tandai setiap kategori **Ada** atau **Tidak**. Isi kolom **Temuan** untuk kategori ketidaksesuaian yang bernilai **Ada**. Jika ada ketidaksesuaian, pilih **Tidak** pada kategori **Sesuai**.
4. Klik **Simpan Hasil Audit Coding**. Sistem menghitung persentase dari jumlah jawaban sesuai dibagi jumlah indikator selain TDD.

![Audit Coding dengan kode diagnosis dan tindakan serta pilihan penilaian](docs/images/srs-audit-coding.png)

*SRS, hlm. 19 — Audit Coding setelah data dipilih.*

### 5. Tindak lanjuti temuan

1. **Verifikator** membuka **Temuan & Perbaikan**, mencari nomor RM, dan membuka temuan yang belum ditindaklanjuti. Pilih **Akar masalah** dan **Tag kepada**, isi pesan perbaikan, lalu klik **Tag & Minta Dilengkapi**.
2. **Petugas yang ditugaskan** membuka notifikasi atau **Permintaan Perbaikan**. Klik **Lengkapi** untuk melihat indikator dan RME terkait. Catat hasil tindak lanjut bila perlu, lalu klik **Tandai Sudah Dilengkapi**.
3. **Verifikator** membuka temuan **Perlu Dicek** dan meninjau perbaikannya. Pilih **Sesuai — Verifikasi Selesai** untuk menutup temuan atau **Belum Sesuai — Kembalikan** untuk mengirimkannya kembali. Catatan wajib diisi saat mengembalikan temuan.

Status bergerak dari **Belum** ke **Proses** setelah penugasan. Setelah petugas mengirim hasilnya, temuan masuk tahap **Perlu Dicek** dan baru berstatus **Selesai** setelah diterima Verifikator. Riwayat tindakan tersedia di detail temuan. Dalam demo, tombol **Tandai Sudah Dilengkapi** mencatat tindak lanjut pada VeriCheck+.

![Temuan dan Perbaikan dengan rekap status serta daftar tindakan per nomor RM](docs/images/srs-temuan.png)

*SRS, hlm. 20 — Temuan & Perbaikan.*

### 6. Periksa kesiapan klaim dan unduh laporan

1. Buka **Kesiapan Klaim** dan cari nomor RM atau atur periode. Kunjungan berstatus **Siap** jika **Audit Dokumen RME** dan **Audit Coding** sudah tersimpan serta **temuan aktif berjumlah nol**. Kolom **Status Klaim** menampilkan status pengajuan dalam data simulasi.
2. Buka **Laporan Audit**, lalu atur **Periode**, **Jenis audit**, dan **Jenis pelayanan**. Periode demo mencakup September–November 2026.
3. Klik **Cetak Laporan**, lalu pilih **PDF** atau **Excel (.xlsx)**. Untuk melihat dokumen di balik angka rekap coding, klik jumlah dokumen pada kategori yang ingin diperiksa.

![Kesiapan Klaim dengan status audit dokumen, audit coding, dan jumlah temuan aktif](docs/images/srs-kesiapan-klaim.png)

*SRS, hlm. 20 — Kesiapan Klaim.*

![Laporan Audit dengan pemilih periode dan tombol Cetak Laporan](docs/images/srs-laporan-audit.png)

*SRS, hlm. 21 — Laporan Audit.*

### 7. Kelola profil dan akun

- Buka **Pengaturan Akun** untuk memperbarui nama, unit atau jabatan, dan email. Untuk mengubah kata sandi, masukkan kata sandi saat ini, isi kata sandi baru dua kali, lalu klik **Ubah Kata Sandi**.
- Sebagai Verifikator, buka **Pengguna & Akun → Data Pengguna** untuk menambah atau mengubah pengguna, mengaktifkan atau menonaktifkan akun, dan membuat kata sandi sementara lewat **Reset Sandi**.
- **Reset Data Simulasi** mengembalikan data audit, temuan, notifikasi, dan akun di database bersama ke kondisi awal. Gunakan hanya saat memang ingin menghapus hasil latihan yang sudah tersimpan.

## Cara kerja program

Frontend mempertahankan HTML, CSS, dan alur interaksi REV 3. JavaScript di browser merender tabel dan grafik, membaca jawaban auditor, serta membuat berkas PDF/Excel. Perubahan data dikirim ke Route Handler Next.js. Backend memeriksa sesi dan izin peran, memvalidasi penilaian, mencatat temuan serta notifikasi, lalu menyimpan hasil ke database agar bisa dibaca perangkat lain.

| Bagian | Lokasi | Tanggung jawab |
| --- | --- | --- |
| Antarmuka | [vericheck.html](public/vericheck.html), [frontend](public/frontend/) | Markup, CSS, navigasi, formulir, tabel, grafik, dan ekspor laporan. |
| Instrumen audit | [audit-spec.js](public/frontend/audit-spec.js) | Definisi indikator, pilihan jawaban, kategori temuan, dan perhitungan skor yang dipakai browser dan server. |
| API | [app/api](app/api/) | Menerima permintaan login, logout, pembacaan data, penyimpanan audit, tindak lanjut, dan pengelolaan akun. |
| Aturan proses | [workflow.js](server/workflow.js) | Membatasi data sesuai peran, memvalidasi audit, mengatur tahapan temuan, dan mencatat notifikasi. |
| Autentikasi | [security.js](server/security.js) | Memeriksa hash kata sandi `scrypt` dan menyimpan sesi dengan cookie `HttpOnly`. Cookie memakai atribut `Secure` di Vercel. |
| Penyimpanan | [store.js](server/store.js) | Membaca dan memperbarui data persisten. SQLite dipakai secara lokal dan Neon PostgreSQL pada Vercel. Perubahan bersamaan diperiksa sebelum disimpan. |

| Endpoint | Kegunaan |
| --- | --- |
| `POST /api/login` dan `POST /api/logout` | Membuat atau mengakhiri sesi. |
| `GET /api/state` | Memuat profil, data audit, temuan, dan notifikasi yang diizinkan untuk sesi tersebut. |
| `POST /api/audit` dan `POST /api/finding` | Menyimpan hasil audit atau menjalankan tindakan atas temuan. |
| `POST /api/notifications` | Menandai notifikasi milik akun sebagai sudah dibaca. |
| `POST /api/profile`, `POST /api/password`, dan `POST /api/users` | Mengubah profil, kata sandi, atau data pengguna sesuai izin. |
| `POST /api/reset-demo` | Memulihkan data simulasi. Akses dibatasi ke Verifikator. |

### Cakupan migrasi

- SRS menjadi rujukan alur audit dan antarmuka. Implementasi ini menggunakan **Next.js dan JavaScript**, **Neon PostgreSQL pada Vercel**, dan empat peran sesuai rancangan demo yang diminta. SRS awal mencantumkan PHP/MySQL dan daftar peran yang berbeda.
- Data awal diambil dari simulasi REV 3. Nama, alamat, tanggal lahir, nomor kartu, dan SEP pada kasus contoh RM 244001 disamarkan. Perubahan yang pernah disimpan di `localStorage` HTML lama tidak ikut diimpor.
- Koneksi ke SIMRS, perubahan langsung pada dokumen klinis, dan pengiriman klaim ke BPJS berada di luar cakupan demo.

## Menjalankan secara lokal

1. Pasang **Node.js 24**, lalu buka terminal di folder proyek.
2. Pada hasil clone baru, salin [`.env.example`](.env.example) menjadi `.env.local`. Isi empat variabel kata sandi demo. Biarkan `DATABASE_URL` kosong jika memakai SQLite lokal.

   ```powershell
   Copy-Item .env.example .env.local
   ```

3. Pasang dependensi dan jalankan aplikasi.

   ```powershell
   npm ci
   npm run dev
   ```

4. Buka [http://localhost:3000](http://localhost:3000), lalu masuk menggunakan salah satu akun demo. Database SQLite di folder `.data/` dibuat saat login pertama.

Untuk menjalankan build produksi secara lokal, jalankan `npm run build` lalu `npm run start`.

## Deploy ke Vercel

Demo yang aktif berada di proyek `vericheck-plus`, dengan Neon Free terhubung ke lingkungan Production. Untuk deploy dari salinan proyek atau menyiapkan proyek baru:

1. Jalankan `npx vercel@latest login`, lalu `npx vercel@latest link` dari direktori yang memuat `package.json`. Untuk impor Git, pilih preset **Next.js** dengan direktori proyek sebagai **Root Directory**.
2. Hubungkan [Neon PostgreSQL](https://vercel.com/marketplace/neon). Pastikan integrasi menyediakan `DATABASE_URL` atau `POSTGRES_URL` di lingkungan tujuan.
3. Tambahkan empat variabel berikut sebagai **Secret** pada lingkungan yang sama.

   | Variabel | Akun awal |
   | --- | --- |
   | `VERICHECK_VERIFIKATOR_PASSWORD` | `verifikator` |
   | `VERICHECK_DPJP_PASSWORD` | `dpjp.rizki` |
   | `VERICHECK_CODER_PASSWORD` | `coder.yuli` |
   | `VERICHECK_PERAWAT_PASSWORD` | `perawat.anita` |

4. Jalankan `npx vercel@latest deploy --prod`. Buka URL yang dihasilkan dan masuk sebagai Verifikator untuk menguji koneksi database. Aplikasi membuat tabel dan data awal pada login pertama.

Nilai variabel kata sandi dipakai saat membuat database demo. Untuk akun yang sudah ada, gunakan **Ubah Kata Sandi** atau **Reset Sandi**. File `.env.local` dan database lokal dikecualikan dari Git serta unggahan ke Vercel. Gunakan database terpisah untuk Preview dan Production bila memakai keduanya.

[Deploy Next.js](https://nextjs.org/docs/app/getting-started/deploying) · [PostgreSQL di Vercel](https://vercel.com/docs/postgres) · [Variabel lingkungan Vercel](https://vercel.com/docs/cli/env)

## Pemecahan masalah

| Gejala | Yang perlu diperiksa |
| --- | --- |
| Login gagal setelah clone | Pastikan `.env.local` berisi empat kata sandi awal dan restart proses `npm run dev` jika baru mengubah file. Jika database sudah terisi, gunakan kata sandi akun yang tersimpan. |
| Tombol Audit Coding belum aktif | Simpan **Audit Dokumen RME** untuk kunjungan itu terlebih dahulu. |
| Hasil audit belum tersimpan | Lengkapi seluruh indikator dan keterangan yang wajib. Pada Audit Coding, isi semua kategori rekap. |
| Kasus masih berstatus Belum Siap | Periksa apakah kedua audit sudah tersimpan dan semua temuan aktif sudah selesai diverifikasi. |
| Permintaan Perbaikan kosong | Pastikan Verifikator menugaskan temuan ke akun yang sedang masuk dan kosongkan filter status bila perlu. |
| Data berubah saat sedang diedit | Pilih kembali data RME atau buka lagi temuan untuk melihat keadaan terbaru sebelum menyimpan. |
| Login di Vercel gagal dengan pesan server | Periksa koneksi Neon dan variabel lingkungan pada target deployment. Deploy ulang setelah menambah atau mengubah konfigurasi. |
