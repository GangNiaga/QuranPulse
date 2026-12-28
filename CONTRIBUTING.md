# Panduan Sumbangan (Contributing Guide) — QuranPulse

Terima kasih kerana berminat menyumbang kepada **QuranPulse** (`QuranPulseBeta7`). Projek ini dibina sebagai **Wakaf Manfaat Digital** untuk memudahkan umat Islam membaca, mempelajari, dan menghayati Al-Quran serta ibadah harian dengan ketepatan ilmiah, privasi tinggi, dan kualiti kejuruteraan bertaraf antarabangsa.

Semua penyumbang diwajibkan mematuhi [Garis Panduan Kandungan Berunsur Islam (JAKIM 2024)](ISLAMIC_CONTENT_GUIDELINES.md), [Tatakelakuan Komuniti](CODE_OF_CONDUCT.md), [Dasar Keselamatan](SECURITY.md), [Dasar Privasi](PRIVACY.md), dan [Dokumentasi Pematuhan Syariah & Pengesahan Kandungan](docs/SHARIAH-AND-CONTENT-VERIFICATION.md).

---

## 1. Persediaan Persekitaran Lokal

### Prasyarat
- **Node.js 18+** atau **Bun 1.x** (disyorkan Bun untuk kelajuan pemasangan dan menjalankan `bun test`).
- **Git** yang dikonfigurasi dengan identiti penyumbang anda.
- Pelayar Chromium / **Playwright** untuk pengesahan visual mobile-first.

### Pemasangan & Pelaksanaan Lokal

```bash
# 1. Klon repositori
git clone https://github.com/thisisniagahub/QuranPulseBeta7.git
cd QuranPulseBeta7

# 2. Pasang kebergantungan (pilih Bun atau npm)
bun install
# atau: npm install

# 3. Salin templat pemboleh ubah persekitaran
cp .env.example .env.local
```

> **Nota Penting Privasi & Rahsia:**
> - **JANGAN** sekali-kali commit fail `.env` atau `.env.local` ke dalam Git.
> - Aplikasi teras (Al-Quran, Waktu Solat JAKIM, Tahlil, Kiblat, Tasbih, Iqra, Wakaf, dan rujukan tempatan e-Fatwa) boleh berjalan tanpa kunci API berbayar. Ciri AI/ASR/TTS dan penyegerakan awan Supabase akan menyusut taraf (*graceful degradation*) secara jujur dengan HTTP `503` jika pemboleh ubah pelayan berkaitan tidak ditetapkan.

### Skrip Utama (`package.json`)

| Arahan | Fungsi |
|---|---|
| `bun run dev` / `npm run dev` | Menjalankan pelayan pembangunan Next.js di **`http://localhost:3001`** (`next dev -p 3001`) |
| `bun test` | Menjalankan keseluruhan suite ujian unit dalam `tests/` |
| `npx tsc --noEmit` | Semakan jenis TypeScript ketat (selaras `typescript.ignoreBuildErrors: false` di `next.config.ts`) |
| `bun run lint` | Semakan kualiti kod ESLint 9 (`eslint .`) |
| `bun run build` | Binaan produksi Next.js (`next build`) |
| `bun run build:mobile` | Eksport statik SPA (`NEXT_PUBLIC_BUILD_TARGET=mobile`) dan penyegerakan Capacitor (`npx cap sync`) |

---

## 2. Konvensyen Commit (Conventional Commits)

Semua mesej commit **mesti** mengikut spesifikasi [Conventional Commits 1.0.0](https://www.conventionalcommits.org/):

```text
<type>(<scope>): <ringkasan padat dalam bentuk imperatif>
```

### Jenis Commit Yang Dibenarkan
- `feat`: Ciri baharu untuk pengguna (cth. `feat(tahlil): tambah sokongan dhamir jamak doa arwah`)
- `fix`: Pembaikan pepijat (cth. `fix(jakim): petakan alias zon WPKL01 ke WLY01`)
- `content`: Semakan, pembetulan, atau penambahan teks keagamaan, terjemahan, tahlil, atau entri e-Fatwa
- `security`: Penambahbaikan keselamatan, had kadar, header HTTP, atau sanitasi input
- `docs`: Perubahan dokumentasi sahaja (cth. `docs(shariah): kemas kini jadual audit 12 entri e-fatwa`)
- `test`: Penambahan atau pengemaskinian ujian unit/Playwright
- `refactor`: Penstrukturan semula kod tanpa mengubah tingkah laku luaran
- `chore`: Tugas penyelenggaraan binaan, kebergantungan, atau konfigurasi

---

## 3. Peraturan Keras Menyunting Teks Suci (Al-Quran, Hadis, Tahlil & Fatwa)

Ketepatan teks wahyu dan rujukan syarak adalah **garis merah tidak boleh dikompromi** dalam QuranPulse.

### A. Teks Al-Quran (`src/lib/quran-service.ts`, `src/lib/quran/data.ts`, data mushaf)
1. **Dilarang Menulis Semula Secara Manual:** Teks ayat Al-Quran wajib diambil terus daripada sumber sahih yang telah disahkan — **Mushaf Rasm Uthmani** (`quran-uthmani` melalui `api.alquran.cloud/v1` / korpus Tanzil/KFGQPC yang disahkan).
2. **Pemeliharaan Baris (*Tashkeel*) & Tanda Waqaf:** Setiap suntingan mesti mengekalkan kesemua baris Arab (fathah, kasrah, dhammah, sukun, syaddah, tanwin, alif khanjariyyah, dan tanda waqaf) secara tepat dalam pengekodan UTF-8 tanpa pembuangan aksara senyap.
3. **Semakan Silang Wajib:** Sebarang PR yang menyentuh teks Arab Al-Quran wajib melampirkan sumber rujukan (Nombor Surah, Nombor Ayat, edisi mushaf) dan disemak sekurang-kurangnya oleh dua penyemak sebelum digabung (*merge*).
4. **Degradasi Jujur:** Jangan sesekali mereka-reka teks ayat, nombor muka surat mushaf, atau tafsir apabila API luar talian; gunakan bendera `isFallback: true` dan mesej telus.

### B. Teks Hadis, Tahlil & Doa (`src/lib/tahlil-data.ts`, komponen ibadah)
1. **Rujukan Muktabar Wajib:** Setiap hadis mesti menyertakan perawi, nama kitab, dan nombor hadis (cth. *Sahih al-Bukhari 2772*, *Sunan Ibn Majah 242*). Dilarang memasukkan hadis palsu (*maudhu'*).
2. **Ketepatan Tatabahasa & Baris Arab Tahlil:** Perubahan pada bacaan Tahlil & Doa Arwah wajib menyemak baris *tashkeel*, ketepatan ganti nama (*dhamir* lelaki `لَهُ`, perempuan `لَهَا`, jamak `لَهُمْ`), serta keselarasan teks Arab, transliterasi Rumi, dan terjemahan Bahasa Melayu.
3. **Pengujian Regresi:** Pastikan `tests/tahlil-data.test.ts` dikemas kini dan lulus sepenuhnya bagi setiap perubahan data tahlil.

### C. Entri e-Fatwa & Panduan Ilmiah (`src/lib/fatwa-db.json`, `src/lib/fatwa-db.ts`)
1. **Sumber Berautoriti Sahaja:** Entri baharu hanya diterima daripada sumber rasmi **JAKIM / Muzakarah MJK**, **Pejabat Mufti Negeri**, atau panduan ilmiah ulama muktabar yang dilabel secara jujur (cth. `status: "Panduan Ilmiah (Bukan Fatwa Rasmi Negeri)"`).
2. **Tiada Penyalinan Teks Penuh Berhak Cipta:** Masukkan ringkasan padat yang tepat berserta metadata (`authority`, `year`, `citation_badge`, `status`) tanpa menyalin bulat-bulat teks artikel berhak cipta.
3. **Pengasingan Kata Kunci RAG:** Elakkan kata kunci terlalu umum dalam `keywords` agar enjin `searchFatwaDB()` tidak memaparkan lencana fatwa yang tidak berkaitan dengan soalan pengguna.

---

## 4. Polisi Pull Request & Mandat Wajib Test Dahulu

QuranPulse menguatkuasakan **Mandat Wajib Test Dahulu** (*Test-First Verification Gate*). Tiada PR akan diluluskan atau digabung berdasarkan andaian bahawa kod berfungsi hanya kerana suntingan berjaya ditulis.

### Senarai Semak Wajib Sebelum Membuka PR

Setiap PR **mesti** melaksanakan kesemua pengesahan berikut secara lokal dan melaporkan keputusan sebenar (beserta *exit code*) dalam deskripsi PR:

1. **Ujian Unit (`bun test`)**
   ```bash
   bun test
   ```
   Semua ujian dalam `tests/` (`asr-multipart`, `media-recorder-utils`, `qibla`, `rate-limit`, `recitation`, `srs-engine`, `tahlil-data`, `verse-poster`, `wakaf-fatwa`) mesti lulus. Tambah ujian baharu bagi setiap logik atau pembaikan pepijat.

2. **Semakan Jenis TypeScript (`tsc`)**
   ```bash
   npx tsc --noEmit
   ```
   Mesti selesai dengan **0 ralat**.

3. **Semakan Linter (`eslint`)**
   ```bash
   bun run lint
   ```
   Mesti lulus tanpa ralat ESLint.

4. **Binaan Produksi (`next build`)**
   ```bash
   bun run build
   ```
   Mesti berjaya membina output produksi sepenuhnya (`ignoreBuildErrors: false`).

5. **Ujian Live Pelayar Mobile-First (Playwright)**
   Bagi sebarang perubahan UI, susun atur, CSS, atau interaksi pengguna, penyumbang **WAJIB** menguji aplikasi yang sedang berjalan (`http://localhost:3001`) menggunakan **Playwright** pada kedua-dua saiz viewport mudah alih teras:
   - **`360×800`** (Android kompak)
   - **`390×844`** (iPhone moden)

   Kriteria lulus mandatori pada kedua-dua viewport:
   - **0 pertindihan (*overlap*)** antara teks, kad, navigasi bawah, dan butang.
   - **0 limpahan mendatar (*horizontal overflow*)** (`document.documentElement.scrollWidth <= window.innerWidth`).
   - **0 ralat konsol pelayar** (`console.error` / `pageerror`).
   - **0 respons HTTP 4xx/5xx** yang tidak dijangka semasa aliran pengguna normal.
   - Semua butang dan aliran interaksi utama yang diubah benar-benar diuji secara klik/input sebenar.

### Aliran Kerja PR
1. Cipta cawangan baharu daripada `main` menggunakan nama deskriptif (cth. `feat/tahlil-full-baqarah` atau `fix/qibla-ios-compass`).
2. Pastikan perubahan tertumpu kepada satu objektif jelas (*small, reviewable PR*).
3. Sertakan bukti ringkas ujian (`OBSERVED`), batasan yang belum diuji (`NOT TESTED`), dan tangkapan skrin bagi perubahan UI.
4. Jangan ubah fail sensitif (`.env*`, sijil, atau konfigurasi rahsia) dalam PR.

---

## 5. Penyelenggaraan & Hubungan

Jika anda ingin mencadangkan ciri baharu yang besar atau perubahan seni bina, buka *GitHub Issue* terlebih dahulu untuk perbincangan bersama penyelenggara bagi mengelakkan pertindihan kerja.

*Semoga setiap baris kod yang bersih, sahih, dan bermanfaat menjadi saham amal jariah buat semua penyumbang.*
