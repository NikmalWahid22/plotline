# Changelog

Semua perubahan penting pada Plotline dicatat di sini. Formatnya mengikuti [Keep a Changelog](https://keepachangelog.com/id-ID/1.1.0/), dan penomoran versinya mengikuti [Semantic Versioning](https://semver.org/lang/id/).

Pembagian phase:
- **Phase 1 sampai 3: fase build** (menuju `v1.0.0`).
- **Phase 4 dan seterusnya: fase pembaruan**, satu tema dan satu rilis per phase.

## [Belum dirilis]

### Phase 3 (menuju v1.0.0)
### Keamanan (Sprint 5, sesi 1)
- Pendaftaran umum kini ditutup juga di sisi Supabase ("Allow new users to sign up" mati). Sebelumnya hanya halaman signup yang disembunyikan, sedangkan API Supabase masih menerima pendaftaran.
- Header keamanan: `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy` (lewat `next.config.ts`).
- Dependensi diperbarui: `npm audit --omit=dev` dari 6 temuan (1 kritis, 1 tinggi) menjadi 0.

### Direncanakan
- Tes ketahanan, anti-tidur Supabase, pembersihan elemen yang belum berfungsi, serah-terima dokumen. Lihat `PHASE3-PLAN.md`.

## [0.2.0] Phase 2, Des 2026

### Ditambahkan
- Edit ide (judul, hook, platform) dan tombol "+" di tiap kolom Papan.
- Edit script per scene dan shot. Tambah, hapus, dan urutkan scene dan shot dengan seret (dnd-kit), mouse, sentuh, atau keyboard.
- Output AI diperluas: durasi, instruksi suara, spesifikasi kamera, label A-Roll dan B-Roll. Script lama tetap terbaca.
- Gaya bahasa bawaan di Pengaturan, dipakai otomatis di Generate.
- Seret di Kalender dengan dnd-kit (mouse dan sentuh). Ide baru bisa dibuat langsung dari Kalender.
- Statistik "Terbit minggu ini", progres shot di kartu Syuting, target rilis mingguan di Kalender, hook di kartu backlog.
- Ekspor jadwal ke `.ics` (Google Calendar dan Apple Calendar).
- Cetak shot list ke PDF lewat browser.
- Halaman Privasi, Syarat, dan 404 bergaya aplikasi. Chip "Jatah" ikut berkurang setelah generate.

### Diubah
- Pendaftaran umum ditutup lewat `SIGNUP_OPEN` di `lib/signup.ts` (Confirm email dinyalakan dengan SMTP bawaan Supabase).

### Database
- Kolom `published_at` pada `ideas` dan `default_tone` pada `profiles`. SQL ada di folder `supabase/`.

### Dicoret
- Pengembalian jatah saat panggilan Gemini gagal: fungsi pengembalian yang bisa dipanggil dari aplikasi membuat jatah bisa dilewati pengguna.

## [0.1.0] Phase 1, Nov 2026

### Ditambahkan
- Login dan daftar, onboarding, Papan visual dengan seret kartu, Idea Generator (Gemini), Script dan Shot List, Kalender mingguan, Pengaturan dan kuota harian, landing page, tampilan HP.
- Deploy ke Vercel (`plotline-creator.vercel.app`), Lighthouse di atas 85.