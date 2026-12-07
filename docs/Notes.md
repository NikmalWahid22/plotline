# NOTES.md: catatan keputusan teknis Plotline

File ini dicatat sambil jalan. Tujuannya: ingat kenapa sebuah keputusan diambil, dan jadi bahan cerita untuk case study dan interview.

## Keputusan teknis dan alasannya

| Keputusan | Alasan |
|---|---|
| **Next.js (App Router) + TypeScript** | Frontend dan backend dalam satu project. Server action dipakai untuk memanggil Gemini, jadi API key tetap di server (awalnya direncanakan route handler, lalu diganti, lihat tabel di bawah). Paling umum, jadi AI paling jago menulis kodenya. |
| **Bukan Vite + React murni** | Vite tidak punya server bawaan, jadi API key Gemini butuh tambahan seperti Supabase Edge Functions. Lebih banyak bagian yang bergerak. Opsi cadangan kalau Next.js terlalu berat di laptop. |
| **Tailwind + shadcn/ui** | Cocok dengan gaya bento di DESIGN.md. Komponen dasar tidak dibuat dari nol supaya tampilan konsisten. |
| **Supabase (free tier)** | Database, login, dan RLS dalam satu layanan. Gratis untuk skala portfolio. |
| **Gemini API (free tier)** | Gratis. Limit bisa berubah, cek dokumentasi resmi sebelum mendesain fitur yang bergantung padanya. |
| **dnd-kit** | Drag and drop. **Sudah dipakai di Papan** (21 Nov 2026). Kalender masih memakai drag bawaan browser, rencana diganti ke dnd-kit supaya jalan di layar sentuh. |
| **Vercel + GitHub** | Deploy otomatis tiap push, gratis. |
| **Publishable key, bukan anon key** | Supabase menghentikan key lama (anon dan service_role) mulai awal 2027. Nama variabel: `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. |
| **Secret key / service_role tidak dipakai** | Itu kunci admin yang melewati RLS. Tidak boleh ada di frontend maupun dikirim ke AI. |
| **`proxy.ts`, bukan `middleware.ts`** | Next.js 16 mengganti nama file ini. Di Next.js 15 ke bawah, `proxy.ts` tidak pernah dipanggil. Cek versi dengan `npm ls next`. |
| **`getClaims()` untuk cek login di server** | Memverifikasi token. `getSession()` hanya membaca cookie yang bisa dipalsukan, jangan dipakai di kode server. |

### Keputusan yang diambil sambil membangun

| Keputusan | Alasan | Trade-off |
|---|---|---|
| **Server action, bukan route handler** untuk memanggil Gemini | Lebih sedikit kode, tetap hanya jalan di server, jadi API key tidak pernah sampai ke browser | Tidak ada endpoint publik yang bisa dites terpisah |
| **Kuota dihitung di database** (`consume_quota()`, 10 per hari, reset tengah malam WIB) | Kuota di browser bisa diakali. Di database, satu-satunya jalan adalah lewat akun | Panggilan Gemini yang gagal tetap memotong satu jatah (dipotong sebelum memanggil Gemini) |
| **Kuota dipotong sebelum Gemini dipanggil** | Mencegah akun membuang panggilan gratis dengan memutus koneksi | Pengguna bisa kehilangan jatah karena error di sisi Gemini |
| **RLS di semua tabel**, dites lewat aplikasi, bukan SQL Editor | SQL Editor berjalan dengan hak penuh dan melewati RLS, jadi hasilnya selalu "terlihat" dan menyesatkan | Tes harus manual dengan dua akun |
| **Publishable key, bukan anon key** | Supabase menghentikan key lama mulai awal 2027 | Nama variabel berbeda dari banyak tutorial |
| **Prompt Gemini dibatasi dan output divalidasi** | Mengurangi prompt injection dan hasil yang formatnya rusak | Hasil kadang ditolak walau isinya wajar |
| **Model default `gemini-3.5-flash-lite`**, cadangan lewat env (`GEMINI_MODEL`, `GEMINI_FALLBACK_MODEL`) | Gratis dan cepat, dan bisa diganti tanpa mengubah kode | Kualitas teks di bawah model yang lebih besar |
| **Next.js 16 Cache Components**: data per-request dibungkus `<Suspense>` dengan `await connection()` | Halaman statis tetap di-prerender, bagian yang butuh login dimuat belakangan | Aturan lebih ketat (misalnya `new Date()` tidak boleh di komponen yang di-prerender) |
| **Seret kartu dengan dnd-kit** | Mendukung mouse, sentuh, dan keyboard | Tambah satu dependensi |
| **Kartu pindah langsung (optimistic) lewat `useOptimistic`** | Terasa instan. Kalau server gagal, tampilan balik sendiri dan muncul pesan error | Kartu sempat terlihat pindah sebelum server mengonfirmasi |
| **Mouse harus geser 8px, sentuh harus tahan 0,25 detik** sebelum dianggap seret | Klik biasa dan scroll tetap jalan | Seret terasa sedikit "berat" di awal |
| **Perubahan tampilan HP lewat kelas responsif**, bukan komponen terpisah | Desktop tidak ikut berubah, satu kode untuk semua ukuran | Beberapa komponen punya banyak varian kelas |
| **Landing: angka dan klaim karangan dari desain Stitch dibuang** (testimoni, statistik, harga, metrik) | Tidak boleh memajang data palsu di produk sungguhan | Landing terlihat lebih sederhana dari desain awal |
| **Seret Kalender masih drag bawaan browser** | Cepat dibuat, tanpa dependensi | Tidak jalan di layar sentuh, di HP dipakai tombol "Tambah" |

### Keputusan Sprint 1 (23 Nov 2026)

| Keputusan | Alasan | Trade-off |
|---|---|---|
| **Jatah tidak dikembalikan saat Gemini gagal** | Fungsi pengembalian harus bisa dipanggil dari aplikasi, jadi pengguna bisa memanggilnya sendiri lewat browser setelah tiap generate dan jatah tidak pernah habis. Gemini tidak bisa membuktikan ke database bahwa panggilannya gagal | Satu jatah hilang tiap kegagalan |
| **Pendaftaran ditutup, Confirm email dinyalakan dengan SMTP bawaan** | SMTP bawaan Supabase hanya mengirim ke anggota tim (2 email per jam). Brevo dan Resend butuh domain sendiri, dan pengirim `@gmail.com` gagal ke penerima Gmail sejak aturan baru Gmail dan Yahoo | Hanya pemilik yang bisa punya akun sampai ada domain. Landing dan form daftar dibuat jujur lewat saklar `SIGNUP_OPEN` |
| **Halaman publik didaftarkan di `PUBLIC_PATHS`** (`lib/supabase/proxy.ts`) | `/privasi` dan `/syarat` sempat dialihkan ke login karena bukan bagian daftar publik | Halaman publik baru harus ditambahkan manual ke daftar itu |
| **Halaman 404 tidak membedakan ide yang dihapus dan ide milik akun lain** | Tidak membocorkan apakah sebuah ide ada | Pesan sedikit kurang spesifik |
| **Hero Generate dirender di dalam komponen Generator** | Chip Jatah ikut berubah setelah generate karena memakai state yang sama dengan batang jatah | Komponen hero ikut dibundel ke sisi klien |

### Keputusan Sprint 2 (25 Nov 2026)

| Keputusan | Alasan | Trade-off |
|---|---|---|
| **Kolom `published_at` di tabel `ideas`**, diisi oleh `moveIdea` dan `createIdea` | "Terbit minggu ini" harus menghitung waktu terbit sebenarnya, bukan `created_at`. Kolom dikosongkan saat ide keluar dari Terbit | Ide yang sudah terbit sebelum kolom ada diberi `created_at` sebagai perkiraan |
| **Batas "minggu ini" = 7 hari terakhir**, dihitung di server (`weekStart` dari `dashboard/page.tsx`) | Komponen klien tetap murni dan tidak memanggil jam sendiri. Gerakan optimistis membawa waktunya dari event handler | Bukan minggu kalender Senin sampai Minggu |
| **Target rilis per minggu, bukan per hari** | Frekuensi di profil (1-2, 3-4, 5+) memang per minggu. Rencana awal menulis "per hari" dan itu keliru. Yang ditampilkan adalah batas bawah rentang | Rentang atas tidak ditampilkan sebagai angka |
| **Tombol "+" per kolom hanya di desktop** | Di HP, kolom ditukar lewat tab status dan tombol "Ide Baru" sudah ada | Perilaku HP dan desktop berbeda |
| **Edit ide lewat form di kartu**, kartu tidak bisa diseret saat diedit | Seret dan ketik bentrok di kartu yang sama | Edit judul, hook, platform saja. Status tetap lewat panah atau seret |

### Keputusan Sprint 3 dan 4 (3 sampai 6 Des 2026)

| Keputusan | Alasan | Trade-off |
|---|---|---|
| **Edit script per scene dan per shot**, bukan satu editor besar | Perubahan kecil tersimpan langsung dan mudah divalidasi. Validasi memakai fungsi yang sama di browser dan di server (`cleanSceneInput`, `cleanShotInput`) | Dua kali validasi, tapi aturannya satu tempat |
| **Hapus scene ikut menghapus shot miliknya**, dengan konfirmasi yang menyebut jumlah shot | Paling bersih, tidak ada shot yatim. Dipilih user | Shot yang hilang tidak bisa dikembalikan |
| **Urutan scene dan shot lewat seret (dnd-kit sortable)**, dengan pegangan khusus | Seret hanya dari pegangan, jadi menggulir di HP tetap normal. Keyboard juga jalan | Menambah satu paket (`@dnd-kit/sortable`) |
| **Urutan scene diubah, nomor scene di shot ikut disesuaikan** lewat fungsi murni `applySceneOrder` dan `applySceneDelete` | Satu fungsi dipakai server dan tampilan optimistis, jadi hasilnya pasti sama | Server membaca ulang script sebelum menyimpan |
| **Aksi tambah, hapus, urutkan memakai data yang sudah dirapikan (`sanitizeScript`)** | Nomor di layar sama dengan nomor di database | Sedikit lebih banyak pekerjaan per aksi |
| **Seret Kalender pindah ke dnd-kit** dengan `DragOverlay`, mouse jarak 8px, sentuh tahan 250 ms | HTML5 drag tidak jalan di layar sentuh. Overlay mencegah kartu terpotong kotak gulir | Di bawah 1024px tetap tombol "Tambah" |
| **Ide baru bisa dibuat langsung dari Kalender** | Backlog kosong membuat tombol "Tambah" buntu | Hook diisi belakangan lewat Edit di Papan |
| **Field baru script (durasi, instruksi suara, kamera, A-Roll/B-Roll) semuanya opsional**, disimpan hanya kalau terisi | Script lama tetap terbaca persis seperti sebelumnya, tanpa mengubah database | Tampilan harus siap untuk field yang kosong |
| **`default_tone` di tabel `profiles`** dengan batasan nilai di database | Gaya bahasa bawaan tersimpan per akun. Batasan menolak nilai asing walau API dipanggil langsung | Kode baru butuh SQL dijalankan lebih dulu, kalau tidak profil gagal terbaca |
| **Ekspor `.ics` satu kali unduh**, acara sehari penuh, ID acara tetap (`id@plotline`) | Impor ulang tidak menggandakan acara. Tanpa langganan, tidak ada tautan publik yang perlu diamankan | Perubahan jadwal harus diekspor ulang |
| **Cetak shot list lewat halaman cetak browser** (`/ideas/[id]/cetak`), bukan pustaka PDF | Tanpa paket tambahan, tanpa biaya. Hanya garis dan teks, jadi tetap jelas tanpa warna latar | Pengguna memilih "Simpan sebagai PDF" sendiri |

## Keamanan (wajib dipatuhi)

1. API key Gemini hanya dipanggil dari server, tidak pernah dari browser.
2. Secret disimpan di `.env.local`, tidak di-commit. `.gitignore` memuat `.env*` dan `!.env.example`.
3. RLS aktif di semua tabel. User hanya akses datanya sendiri.
4. Validasi semua input di server sebelum diproses atau dikirim ke AI.
5. Error mentah dari API tidak ditampilkan ke user.
6. Kuota 10 generate per user per hari, dihitung lewat fungsi `consume_quota()` di database. Batas ditulis di dalam fungsi supaya tidak bisa diakali dari browser.

## Struktur data

- `profiles`: preferensi onboarding. Dibuat otomatis lewat trigger saat user mendaftar.
- `ideas`: kartu di papan (status: idea, filming, editing, published).
- `scripts`: script, shot list, ide thumbnail. Satu ide maksimal satu script.
- `usage_logs`: catatan pemakaian AI. User hanya bisa membaca, tidak bisa menulis langsung.

SQL lengkap ada di `supabase/schema.sql`.

## Struktur folder

- `app/`: halaman dan route (satu folder = satu URL)
- `app/*/actions.ts`: server action (simpan, pindah, hapus, generate). Tidak ada `app/api/` karena Gemini dipanggil lewat server action
- `components/`: komponen UI per fitur (`board/`, `calendar/`, `generate/`, `script/`, `landing/`, ...) dan `primitives/` untuk dasar seperti Card
- `lib/`: fungsi bantu dan koneksi (`lib/supabase/`, `lib/gemini/`)
- `types/`: tipe TypeScript
- `supabase/`: file SQL
- `design/`: screenshot referensi dari Stitch

## Log progres

- [x] PRD, DESIGN.md, desain Stitch (landing, dashboard, kalender)
- [x] Supabase project dibuat, `schema.sql` dijalankan
- [x] Project Next.js terpasang, font Plus Jakarta Sans dan warna brand aktif
- [x] Kode koneksi Supabase (`client.ts`, `server.ts`, `proxy.ts`)
- [x] Tes RLS antar-user (18 Nov 2026, tes 11 sampai 16 lulus)
- [x] Halaman login / sign up
- [x] Onboarding
- [x] Dashboard (papan) + empty state, termasuk seret kartu (dnd-kit)
- [x] Idea Generator (Gemini)
- [x] Script + shot list
- [x] Kalender mingguan
- [x] Settings + tampilan kuota
- [x] Landing page, tampilan HP untuk semua halaman
- [x] Deploy ke Vercel (`plotline-creator.vercel.app`)
- [x] Lighthouse di atas 85 (20 Nov 2026)
- [x] Case study proses: draf sudah ditulis (21 Nov 2026), tinggal mengisi bagian pribadi dan cerita Gemini
- [x] Sprint 1: Privasi, Syarat, 404, chip Jatah, pendaftaran ditutup (23 Nov 2026)
- [x] Sprint 2: edit ide, "+" per kolom, hook di backlog, progress shot, target rilis, Terbit minggu ini (25 Nov 2026)
- [x] Sprint 3: edit script, tambah/hapus/urutkan scene dan shot, seret Kalender (dnd-kit), ide baru dari Kalender (6 Des 2026)
- [x] Sprint 4: output AI diperluas, gaya bahasa bawaan, ekspor `.ics`, cetak shot list (6 Des 2026). **Phase 2 selesai**
- [x] Sprint 5 sesi 1: tes keamanan, 8 dari 8 lulus (7 Des 2026)
- [ ] Phase 3 (menutup fase build, rilis `v1.0`): ketahanan dan keamanan, anti-tidur Supabase, serah-terima (lihat `PHASE3-PLAN.md`)
- [ ] Phase 4 dan seterusnya: fase pembaruan berkala, satu tema dan satu rilis per phase
- [ ] ~~Uji ke 5 orang~~ **Diganti** dengan case study proses. Uji ke 2–3 orang jadi langkah berikutnya, bukan syarat Phase 1

## Masalah yang pernah muncul dan solusinya

- **`npm error notarget` dan `ECONNRESET` saat install:** koneksi putus di tengah pengunduhan. Solusi: hapus `node_modules` dan `package-lock.json`, atur retry npm, matikan VPN atau ganti jaringan, lalu `npm install` ulang.
- **`EPERM` saat npm membersihkan `node_modules`:** file terkunci oleh Windows atau antivirus. Solusi: tutup VS Code, restart laptop, hapus folder lewat Command Prompt.
- **Halaman tampil tanpa CSS:** package Tailwind belum utuh akibat instalasi gagal. Solusi: `npm install` ulang sampai selesai tanpa error, hapus folder `.next`, jalankan ulang.
- **Latar halaman hitam:** kemungkinan aturan dark mode dari template atau shadcn. Project ini hanya memakai tema terang (sesuai DESIGN.md). Perlu dibereskan di `globals.css` dan `page.tsx`.

### Masalah saat membangun dan deploy

Format: gejala, penyebab, solusi, pelajaran.

### 1. Build Vercel gagal, padahal jalan di komputer sendiri
- **Gejala:** `components/board/page.tsx: Type 'Idea' is not assignable to type 'BoardIdea'` saat deploy.
- **Penyebab:** ada salinan lama `page.tsx` yang nyasar di folder `components/board/`. `next dev` tidak memeriksa tipe semua file, tapi `next build` memeriksa semuanya. Vercel menjalankan `npm run build`.
- **Solusi:** `git rm components/board/page.tsx`, commit, push.
- **Pelajaran:** jalankan `npm run build` di komputer sendiri sebelum push. Dan **Redeploy** di Vercel hanya menjalankan ulang commit yang sama, jadi perbaikan harus lewat commit baru.

### 2. Dua proyek Vercel tanpa sengaja
- **Gejala:** muncul dua proyek, satu gagal dan satu berhasil.
- **Penyebab:** tiap "Import" membuat proyek baru, bukan memperbarui yang lama.
- **Solusi:** pertahankan yang punya environment variable dan statusnya Ready, hapus satunya.

### 3. Nama domain ditolak
- **Gejala:** `plotline.vercel.app` sudah dipakai, dan `plotline.studio.vercel.app` ditolak.
- **Penyebab:** nama `*.vercel.app` siapa cepat dia dapat, dan titik menandakan subdomain yang tidak lo miliki.
- **Solusi:** pakai tanda hubung (`plotline-creator.vercel.app`).
- **Pelajaran:** Site URL dan Redirect URLs di Supabase harus ikut diperbarui ke domain yang benar-benar dipakai.

### 4. Latar kotak-kotak landing tidak muncul
- **Gejala:** gradient grid tidak tampil di browser.
- **Penyebab:** `@utility` di `globals.css` tidak ikut terpakai (file belum tertimpa di sisi lo).
- **Solusi:** gradient ditulis inline di `app/page.tsx`.

### 5. Tampilan HP terlalu panjang
- **Gejala:** Generate hampir 3 layar, Script 4,6 layar, Kalender 2,7 layar di HP.
- **Solusi:** teks sekunder disembunyikan di HP, Script jadi tiga tab (Naskah, Shot List, Thumbnail), Kalender jadi strip 7 hari dengan daftar per hari.
- **Hasil terukur:** Generate 2,8 ke 1,4 layar, Script 4,6 ke 1,2 sampai 2,0 layar per tab, Kalender 2,7 ke 1,3 layar.
- **Pelajaran:** semua perubahan lewat kelas responsif supaya desktop tidak ikut berubah.

### 6. File uji ikut ter-commit
- **Gejala:** `test-gemini.mjs` dan file uji lain masuk repo.
- **Solusi:** `git rm --cached`, hapus file, lalu periksa riwayat dengan `git log -p --all | Select-String "AIza|eyJ|sb_secret|service_role"`. Hasilnya hanya teks dokumentasi dan potongan hash di `package-lock.json`, tidak ada key asli.

### 7. Peringatan hydration dari dnd-kit
- **Gejala:** `aria-describedby="DndDescribedBy-0"` berbeda dengan `-2` antara server dan browser.
- **Penyebab:** dnd-kit membuat ID otomatis yang berbeda di server dan di klien.
- **Solusi:** beri `id` tetap pada `DndContext`.

### 8. Skor Lighthouse berbeda jauh antar tes
- **Gejala:** `/dashboard` 71 dan 77 di satu tes, 95 dan 96 di tes lain.
- **Penyebab:** mode browser biasa memuat ekstensi (adblock dan sejenisnya) yang memperlambat halaman.
- **Solusi:** ukur di incognito, minimal dua kali, dan matikan "Clear storage" untuk halaman yang butuh login.

### 9. Masalah Gemini
**[ISI]** ceritakan dengan kata-kata lo sendiri: model yang sempat gagal atau tidak tersedia, kenapa ada model cadangan, dan format output yang harus divalidasi. Bagian ini paling kuat untuk case study kalau ceritanya nyata.

---

### Masalah saat Phase 2

### 10. Proyek Supabase dijeda otomatis
Gejala: email dari Supabase bahwa proyek `plotline` dijeda. Penyebab: paket gratis menjeda proyek yang tidak aktif 7 hari. Solusi: **Restore project** di dashboard (data aman selama 90 hari). Pencegahan: ping terjadwal atau pemakaian rutin (rencana di Phase 3). Pelajaran: demo di portofolio bisa mati diam-diam.

### 11. Titik koma tidak di-escape di file `.ics`
Gejala: ditemukan saat menguji pembuat `.ics` dengan pembaca iCalendar. `"\;"` di JavaScript bernilai `";"`, jadi escape tidak terjadi. Solusi: `"\\;"`. Pelajaran: uji format file dengan pembaca asli, bukan dengan mata.

### 12. Label A-Roll hilang saat dicetak
Gejala: teks putih di latar hitam tidak terbaca, karena browser biasanya tidak mencetak warna latar. Solusi: bedakan dengan bingkai tebal dan tipis, bukan warna.

### 13. Unduhan `.ics` sempat menghasilkan `export.htm`
Gejala: Edge menyimpan `export.htm` dan gagal mengunduh. Itu tanda yang diterima halaman HTML, bukan data kalender. Perbaikan: nama file dipaksa di tautan dan di header server. Penyebab pasti tidak diverifikasi. Setelah versi terbaru terpasang, impor ke Google Calendar berhasil 7 dari 7 acara.

### Masalah saat Phase 3 (tes keamanan)

### 14. Signup masih bisa lewat API walaupun halaman signup ditutup
Gejala: tes 2 gagal. Permintaan POST ke `/auth/v1/signup` dengan URL dan publishable key (keduanya publik di browser) berhasil membuat user. `SIGNUP_OPEN=false` hanya menyembunyikan halaman di aplikasi. Akun belum bisa login karena konfirmasi email aktif, tapi barisnya tetap terbuat. Perbaikan: matikan "Allow new users to sign up" di Supabase, hapus user uji. Dites ulang: `signup_disabled` (422). Pelajaran: penutupan akses harus dilakukan di sisi server/Supabase, bukan hanya di UI. Kalau signup dibuka lagi: nyalakan di Supabase dulu, baru ubah `SIGNUP_OPEN`.

### 15. `npm audit` menemukan 6 kerentanan
Gejala: `npm audit --omit=dev` melaporkan 6 temuan (1 kritis `cross-spawn`, 1 tinggi `ws`, 4 sedang `minimatch` lewat `shadcn`). Penilaian: `cross-spawn` hanya berlaku di Windows, `shadcn` adalah alat CLI, dan `ws` dibawa `@google/genai` tetapi aplikasi hanya memakai HTTP biasa, jadi risiko nyata kecil. Tetap diperbaiki dengan `npm audit fix` (tanpa `--force`). Hasil: 0 temuan, build lolos, Generate tetap jalan. `shadcn` sudah ada di `devDependencies`.

### 16. Header keamanan belum ada
Gejala: header produksi hanya memuat HSTS bawaan Vercel. Perbaikan: empat header ditambahkan lewat `next.config.ts`, dicek di localhost lalu di produksi. CSP sengaja ditunda (masuk backlog) karena butuh nonce untuk script inline Next.js.

## Catatan kuota alat AI

- Antigravity (free): limit mingguan, dihitung dari kerja agent. Pakai Flash untuk tugas rutin, satu tugas kecil per prompt, plan dulu baru eksekusi.
- Quota Antigravity berbeda dari quota Gemini API milik aplikasi ini.
- Diskusi, riset, dan review kode dilakukan di chat terpisah supaya tidak memakan quota agent.

## Hasil terukur

| Yang diukur | Hasil | Tanggal |
|---|---|---|
| Tes perilaku Supabase | 20 dari 20 lulus (data, RLS dua akun, kuota, error) | 18 Nov 2026 |
| Lighthouse `/dashboard` (incognito, Mobile) | 95 dan 96 / A11y 95 / BP 100 / SEO 100 | 20 Nov 2026 |
| Lighthouse `/login` | 92 / 95 / 100 / 91 | 20 Nov 2026 |
| Lighthouse landing | 87 dan 95 / 91 / 100 / 91 | 20 Nov 2026 |
| Panjang halaman di HP | Generate 2,8 ke 1,4, Script 4,6 ke 1,2–2,0, Kalender 2,7 ke 1,3 layar | 18 Nov 2026 |
| Seret kartu di Papan | Lulus: pindah langsung, tetap setelah refresh, klik kartu tetap jalan | 21 Nov 2026 |
| Impor `.ics` ke Google Calendar | 7 dari 7 acara masuk | 6 Des 2026 |
| Validasi file `.ics` dengan pembaca iCalendar | Lulus (escape, pelipatan 75 byte, emoji, pergantian tahun) | 6 Des 2026 |
| Cetak shot list ke PDF (A4) | Lulus: baris tidak terpotong antar halaman | 6 Des 2026 |
| Keamanan 1: RLS dua akun (ide, script, jadwal, nada bawaan, ekspor, cetak) | Lulus: data akun A tidak terlihat atau berubah dari akun B | 7 Des 2026 |
| Keamanan 2: pendaftaran lewat API | Gagal dulu (akun terbuat), lulus setelah dimatikan di Supabase (`signup_disabled`, 422) | 7 Des 2026 |
| Keamanan 3 dan 4: input buruk, kuota paralel | Lulus: ditolak rapi, kuota turun tepat sesuai pemakaian, terpisah per akun | 7 Des 2026 |
| Keamanan 5: rahasia dan riwayat git | Lulus: `.env.local` ter-ignore, tidak ada kunci di riwayat, `GEMINI_API_KEY` tanpa `NEXT_PUBLIC_`, `AIza` tidak ada di kode produksi | 7 Des 2026 |
| Keamanan 6: XSS dari teks pengguna | Lulus di Papan, Script, Kalender, Cetak, dan `.ics`: tampil sebagai teks | 7 Des 2026 |
| Keamanan 7: `npm audit` dan header | Lulus setelah perbaikan: 0 temuan, empat header baru aktif | 7 Des 2026 |
| Keamanan 8: ekspor dan cetak butuh login | Lulus: semua halaman privat mengarah ke `/login` | 7 Des 2026 |

## Yang belum dan rencana berikutnya

- **Belum diuji ke pengguna lain.** Semua pengujian dilakukan sendiri. Kriteria PRD "3 dari 5 orang mau pakai lagi" belum terpenuhi.
- Seret Kalender hanya ada di layar 1024px ke atas. Di bawah itu memakai tombol "Tambah".
- Ekspor `.ics` adalah unduhan sekali, bukan langganan yang selalu sinkron.
- Header masih punya kolom cari dan lonceng notifikasi, serta footer punya tautan "Dokumentasi", "Pintasan Keyboard", "Status Sistem". Fiturnya belum ada: perlu diredupkan atau dihapus (Phase 3).
- Tes keamanan selesai (7 Des 2026). Tes ketahanan belum dilakukan (Phase 3, Sprint 5 sesi 2).
- CSP belum dipasang (backlog).

**Pembagian phase:** Phase 1 sampai 3 adalah fase build (berujung `v1.0`). Phase 4 dan seterusnya adalah fase pembaruan berkala. Aturannya ada di `PHASE3-PLAN.md`, bagian "Setelah v1.0".
- Hasil Generate baru tersimpan saat tombol Simpan ditekan.
- Pendaftaran umum ditutup (`SIGNUP_OPEN = false` di `lib/signup.ts`). Dibuka lagi setelah ada domain sendiri dan SMTP custom.

## Ide untuk v2 (di luar scope v1)

- Pelacak performa konten dan saran berbasis data
- Halaman share publik untuk satu ide dan script
- Versi mobile dashboard
- Kalender bulanan, login Google, lupa password, pencarian ide