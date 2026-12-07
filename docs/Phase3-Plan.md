# Plotline: Rencana Phase 3 (penutup fase build)

Dibuat: 6 Desember 2026. Dasar: `PHASE2-PLAN.md` (Phase 2 selesai), `NOTES.md`, dan `DOGFOOD-LOG.md`.

## Tujuan

Plotline akan terus diperbarui secara berkala. Pembagiannya:

- **Phase 1 sampai 3 = fase build.** Membangun produk sampai layak dirilis sebagai `v1.0`.
- **Phase 4 dan seterusnya = fase pembaruan.** Tiap phase membawa satu tema dan satu rilis (`v1.1`, `v1.2`, dan seterusnya).

Phase 3 **tidak menambah fitur**. Tujuannya menutup fase build dengan rapi dan merilis `v1.0`, supaya fondasi untuk pembaruan berkala kokoh dan layak dipamerkan:

1. **Aman:** terbukti lewat tes, bukan asumsi.
2. **Tahan gangguan:** gagal dengan sopan, bukan layar kosong.
3. **Tetap hidup:** demo tidak mati diam-diam (Supabase gratis menjeda proyek yang tidak aktif 7 hari).
4. **Terdokumentasi:** README, NOTES, dan case study mencerminkan hasil akhir.

Setelah Phase 3, Plotline masuk fase pembaruan (lihat bagian "Setelah v1.0" di bawah).

## Aturan kerja

- Satu sprint = beberapa sesi, sesi sekitar 2 sampai 3 jam. Urutan boleh digeser mengikuti waktu luang.
- Setiap item punya **"selesai jika"**.
- **Jangan menguji beban atau serangan ke URL produksi** (`plotline-creator.vercel.app`) dan jangan membanjiri Supabase. Itu melanggar ketentuan layanan paket gratis dan bisa membuat akun dibatasi. Semua tes yang berat dijalankan di lokal dengan data uji.
- Jangan menempel rahasia (kunci API, `service_role`) di chat atau di commit.
- Setiap hasil tes dicatat: skenario, yang diharapkan, hasil nyata, perbaikan. Itu bahan case study.

---

## Sprint 5: Keamanan dan ketahanan (3 sesi)

### Sesi 1: Tes keamanan ✅ (7 Des 2026)

Semua 8 tes lulus. Hasil lengkap di `TEST-KEAMANAN.md` dan `NOTES.md` (masalah 14). Temuan: signup masih terbuka lewat API (diperbaiki), 6 temuan `npm audit` (diperbaiki), header keamanan belum ada (ditambahkan).

| # | Pekerjaan | Selesai jika |
|---|---|---|
| 1 | **RLS dua akun untuk semua tabel**, termasuk `scripts`, kolom `published_at` dan `default_tone` | Akun B tidak bisa membaca, mengubah, atau menghapus data akun A lewat API Supabase. Tes 11 sampai 16 di `TEST-SUPABASE.md` diulang dan diperluas ke `scripts` |
| 2 | **Pendaftaran lewat API.** Form ditutup lewat `SIGNUP_OPEN = false`, tapi server Supabase mungkin masih menerima pendaftaran | Cek Supabase → Authentication → "Allow new users to sign up". Kalau masih menyala, matikan dan catat hasilnya |
| 3 | **Validasi server action** | Panggil tiap action dengan ID bukan UUID, ID milik akun lain, teks 1 MB, platform atau status palsu, dan JSON shot rusak. Semua ditolak dengan pesan, tidak ada error 500 |
| 4 | **Kuota AI** | Tidak ada jalan memanggil Gemini tanpa memotong jatah. Dua tab yang menekan Generate bersamaan tidak melewati batas 10 per hari |
| 5 | **Rahasia** | Riwayat git tidak memuat kunci (`service_role`, API key). Tidak ada kunci rahasia berawalan `NEXT_PUBLIC_`. `.env.local` ada di `.gitignore` |
| 6 | **Teks dari pengguna** | `<script>` dan karakter khusus di judul, hook, scene, dan shot tampil sebagai teks biasa di Papan, Script, Kalender, file `.ics`, dan lembar cetak |
| 7 | **Dependensi dan header** | `npm audit` tanpa temuan tinggi atau kritis yang bisa diperbaiki. Header keamanan dicek di securityheaders.com |
| 8 | **Ekspor dan cetak** | `/calendar/export` dan `/ideas/<id>/cetak` tidak bisa dibuka tanpa login, dan tidak menampilkan data akun lain |

### Sesi 2: Tes ketahanan ("server down" dan "diserang")

Dijalankan di lokal atau akun uji sendiri. Hasilnya dicatat di `TEST-KETAHANAN.md` (dibuat di sesi ini).

| Skenario | Cara | Diharapkan |
|---|---|---|
| Gemini mati | Kunci API palsu di `.env.local` | Pesan ramah, model cadangan terpakai, jatah tidak hilang sia-sia |
| Supabase tidak terjangkau | URL Supabase salah di lokal, atau internet dimatikan | Halaman tidak putih kosong, ada pesan yang bisa dipahami |
| Koneksi lambat atau putus | DevTools → Network → Slow 3G dan Offline | Seret kartu dikembalikan ke posisi semula disertai pesan |
| Server action gagal | Paksa error di lokal | Setiap form menampilkan pesan, bukan diam |
| Halaman error | Paksa error saat render | Halaman error bergaya aplikasi (`error.tsx` global, perlu dicek apakah sudah ada) |
| Beban ringan | `autocannon` ke `localhost`, bukan produksi | Tidak ada halaman yang rusak, halaman paling lambat dicatat |

### Sesi 3: Anti-tidur dan pembersihan

| # | Pekerjaan | Selesai jika |
|---|---|---|
| 1 | **Anti-tidur Supabase.** Ping terjadwal lewat GitHub Actions sekali sehari (kunci di GitHub Secrets), atau catatan di README bahwa demo bisa tertidur beserta cara membangunkannya | Proyek tidak dijeda lagi, atau README menjelaskannya dengan jujur |
| 2 | **Elemen yang belum berfungsi.** Kolom cari dan lonceng notifikasi di header, serta tautan footer "Dokumentasi", "Pintasan Keyboard", "Status Sistem" | Tiap elemen berfungsi, diredupkan, atau dihapus. Tidak ada yang tampak bisa diklik tapi tidak melakukan apa pun |
| 3 | **Halaman Privasi dan Syarat** | `CONTACT_EMAIL` di `components/legal/legal-page.tsx` diisi (atau dibiarkan memakai profil GitHub dengan sadar). Pernyataan "tanpa pelacak pihak ketiga" dicek lagi (Vercel Analytics?). Kalimat tentang pemakaian data Gemini paket gratis dicek ulang dengan ketentuan Google yang berlaku |

---

## Sprint 6: Serah-terima (1 sampai 2 sesi)

| # | Pekerjaan | Selesai jika |
|---|---|---|
| 1 | **README** | Memuat tampilan, cara menjalankan, daftar fitur nyata, batasan (pendaftaran ditutup, demo bisa tertidur), dan tautan ke case study |
| 2 | **NOTES.md** | Keputusan Phase 3, hasil tes keamanan dan ketahanan, dan angka terukur terbaru |
| 3 | **Case study** | Ditambah: keputusan membuang pengembalian jatah (alasan keamanan), Supabase dijeda, tes keamanan dan ketahanan, durasi proyek (dari `git log`), dan baris "Kemampuan coding terbatas, dibantu AI" yang dirapikan |
| 4 | **DOGFOOD-LOG** | Ringkasan tiga baris: yang paling sering mengganggu, yang tidak dipakai, yang ingin ditambah. Dijadikan bagian "ide berikutnya" |
| 5 | **Rilis `v1.0`** | `npm run build` bersih, deploy terakhir dites, `CHANGELOG.md` diperbarui, lalu beri tag Git `v1.0.0`. Fase build ditutup |

## Kriteria Phase 3 selesai

- Semua tes di Sprint 5 punya hasil tertulis (lulus, atau gagal dan sudah diperbaiki).
- Tidak ada elemen yang tampak berfungsi tapi tidak berfungsi.
- Demo tidak mati diam-diam, atau batasannya tertulis jujur di README.
- README, NOTES, dan case study sesuai kondisi akhir.
- Tag `v1.0.0` sudah dibuat dan `CHANGELOG.md` memuatnya.

## Setelah v1.0: fase pembaruan (Phase 4 dan seterusnya)

Cara kerja yang diusulkan, supaya proyek yang berjalan terus tetap rapi:

| Aturan | Isi |
|---|---|
| **Satu phase = satu tema** | Misalnya "Kalender bulanan dan jam tayang" atau "Akun dan login". Satu sampai dua sprint per phase |
| **Pilihan fitur berasal dari bukti** | `DOGFOOD-LOG.md` (apa yang mengganggu saat dipakai sendiri) dan backlog di bawah. Bukan tebakan |
| **Satu phase = satu rilis** | Tag Git `v1.1.0`, `v1.2.0`, dan seterusnya. Tiap rilis tercatat di `CHANGELOG.md` (apa yang ditambah, diubah, diperbaiki) |
| **Mulai phase dengan rencana kecil** | `PHASE4-PLAN.md` dan seterusnya, dengan format yang sama: pekerjaan, usaha, dan "selesai jika" |
| **Selesai phase dengan tes regresi** | Alur inti dites ulang: login, buat ide, generate, script, jadwalkan, ekspor. Jalankan `npm run build` sebelum push |
| **Perubahan database hati-hati** | SQL selalu idempotent (`if not exists`), dijalankan dulu sebelum kode di-deploy, dan dicatat di `supabase/` |
| **Fitur baru tidak menurunkan keamanan** | Tiap tabel atau aksi baru lolos tes RLS dua akun dan validasi server sebelum rilis |
| **Jaga proyek tetap hidup** | Anti-tidur Supabase dari Sprint 5 tetap aktif. Kalau demo mati, restore dulu sebelum apa pun |

### Backlog awal untuk Phase 4 dan seterusnya

Dipilih berdasarkan `DOGFOOD-LOG.md` saat waktunya tiba:

- Kalender bulanan dan jam tayang per ide
- Profil lengkap (nama, foto, multi-niche), login dengan Google, lupa password
- Pencarian ide (kolom cari di header)
- Tampilan Agenda di Papan
- Langganan kalender yang selalu sinkron (butuh tautan berpengaman token, bahas keamanannya dulu)
- Mode Syuting layar penuh dan batch shooting
- Membuka pendaftaran umum (butuh domain sendiri dan SMTP custom)
- Uji ke 2 sampai 3 pengguna
- Content-Security-Policy (butuh nonce untuk script inline Next.js, uji menyeluruh dulu; bisa mulai dari mode report-only)

## Ditunda atau di luar cakupan

| Item | Alasan |
|---|---|
| Fitur baru (Kalender bulanan, login Google, lupa password, pencarian ide, profil lengkap) | Phase 3 hanya menutup fase build. Fitur masuk backlog fase pembaruan di atas |
| Domain sendiri dan SMTP custom | Butuh biaya. Pendaftaran umum tetap ditutup sampai ada domain |
| Uji ke pengguna lain | Ditunda. Kalau nanti ada 2 sampai 3 orang, ikuti urutan di bagian "Penguji (ditunda)" di `PHASE2-PLAN.md` |
| Tes beban ke produksi | Melanggar ketentuan layanan paket gratis |