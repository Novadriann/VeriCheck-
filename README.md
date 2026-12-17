# VeriCheck+ · Next.js

Migrasi prototipe VeriCheck+ REV 3 untuk demo audit rekam medis dan coding sebelum klaim.

[Demo di Vercel](https://vericheck-plus.vercel.app) · Proyek vericheck-plus di tim Nova, dengan database Neon Free terhubung ke Production.

## Hasil analisis

- HTML awal menempatkan antarmuka, aturan audit, login, serta data simulasi dalam satu file. Akun, temuan, dan notifikasi tersimpan di browser. Pada proyek ini, data disimpan di server dan dapat dipakai oleh beberapa pengguna dari browser atau perangkat berbeda.
- SRS menjadi acuan untuk proses audit dokumen RME, audit coding, tindak lanjut temuan, pemantauan kesiapan klaim, dan laporan. SRS mencantumkan PHP/MySQL dan lima peran. Migrasi ini memakai Next.js/JavaScript, empat peran yang diminta, dan PostgreSQL di Vercel.
- Data awal berasal dari simulasi REV 3. Nama, alamat, tanggal lahir, nomor kartu, dan SEP kasus contoh 244001 telah disamarkan. Integrasi SIMRS, pengajuan langsung ke BPJS, serta peran tambahan di SRS berada di luar migrasi ini. Perubahan yang tersimpan di localStorage versi HTML lama tidak diimpor.
- Tampilan, navigasi, instrumen audit, dan ekspor PDF/Excel memakai antarmuka REV 3. Login, validasi audit, izin akses, dan transisi temuan diperiksa ulang oleh backend.

## Struktur

| Lokasi | Fungsi |
| --- | --- |
| public/vericheck.html dan public/frontend/ | Markup, CSS, interaksi, dan definisi instrumen audit. |
| app/api/[endpoint]/route.js | API Next.js untuk sesi, audit, temuan, profil, akun, dan notifikasi. |
| server/workflow.js dan server/security.js | Pemeriksaan akses, aturan audit dan tindak lanjut, serta login dengan hash scrypt dan cookie HttpOnly. |
| server/store.js dan server/demo-data.json | Data awal dan penyimpanan persisten. SQLite lokal dan PostgreSQL di Vercel memakai model snapshot untuk mempertahankan struktur prototipe. Perubahan serentak diperiksa sebelum ditulis. |

## Akses

| Peran | Username | Wewenang |
| --- | --- | --- |
| Verifikator | verifikator | Dashboard, data pasien, audit dokumen dan coding, penugasan dan verifikasi temuan, kesiapan klaim, laporan, dan manajemen akun. |
| DPJP | dpjp.rizki | Melihat RME terkait permintaan sendiri dan menandai perbaikan sudah dilengkapi. |
| Coder | coder.yuli | Melihat RME terkait permintaan sendiri dan menandai perbaikan sudah dilengkapi. |
| Perawat | perawat.anita | Melihat RME terkait permintaan sendiri dan menandai perbaikan sudah dilengkapi. |

Semua peran dapat mengelola profil dan kata sandi sendiri serta membaca notifikasi miliknya. Empat akun di tabel menerima kata sandi awal melalui variabel server saat database dibuat. Akun contoh tambahan tetap tampil sesuai daftar prototipe dan memerlukan pengaturan ulang kata sandi oleh Verifikator sebelum bisa masuk. Fitur Reset Data Simulasi mengganti data demo bersama pada database yang sedang dipakai.

## Menjalankan lokal

Gunakan Node.js 24. File .env.local di workspace ini sudah berisi kata sandi demo yang diberikan. Pada checkout baru, salin .env.example ke .env.local, lalu isi empat nilai kata sandi. SQLite akan dibuat otomatis di .data saat login pertama.

```powershell
cd 'D:\KULIAH\MIK\VeriCheck Next'
npm ci
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000). Untuk memeriksa build produksi lokal, jalankan npm run build lalu npm run start.

## Deploy ke Vercel

1. Jalankan npx vercel@latest login, setujui otorisasi di browser, lalu jalankan npx vercel@latest link dari folder proyek ini. Untuk impor dari Git, pilih folder ini sebagai Root Directory jika repositori juga memuat folder lain. Pilih preset Next.js.
2. Hubungkan proyek ke [Neon Postgres](https://vercel.com/marketplace/neon). Pastikan koneksi database tersedia bagi proyek sebagai DATABASE_URL. Backend juga dapat membaca POSTGRES_URL dari integrasi Neon.
3. Pada Environment Variables proyek, isi VERICHECK_VERIFIKATOR_PASSWORD, VERICHECK_DPJP_PASSWORD, VERICHECK_CODER_PASSWORD, dan VERICHECK_PERAWAT_PASSWORD. Terapkan keempat variabel dan URL database pada lingkungan yang akan dipakai. Untuk demo terbatas, gunakan nilai akun yang sudah disepakati. Untuk URL yang dibuka ke publik, tetapkan kata sandi yang unik dan kuat.
4. Jalankan npx vercel@latest deploy --prod dari folder ini. Buka URL yang dihasilkan dan masuk sebagai Verifikator. Login pertama membuat tabel dan data demo. Gunakan database terpisah untuk Preview dan Production jika memakai keduanya.

Perubahan variabel kata sandi awal tidak mengganti hash akun yang sudah disimpan. Gunakan Pengaturan Akun atau Reset Sandi untuk database yang sudah berjalan. File .env.local dan database lokal dikecualikan dari Git dan unggahan Vercel.

Rujukan resmi [Deploy Next.js](https://nextjs.org/docs/app/getting-started/deploying), [PostgreSQL di Vercel](https://vercel.com/docs/postgres), dan [variabel lingkungan Vercel](https://vercel.com/docs/cli/env).
