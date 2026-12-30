# San Andreas Mapping Editor

Editor mapping berbasis web untuk membuat map interior server SA-MP/open.mp. Proyek masih pada tahap penyiapan data katalog. Aplikasi editornya belum dibuat.

## Arah aplikasi

Stack yang direncanakan: Vite, React, TypeScript, React Three Fiber/Three.js, dan Zustand. Alur pertama yang dituju adalah mencari model, menempatkan objek dalam viewport 3D, menyimpan proyek sebagai JSON, lalu mengekspor Pawn `CreateDynamicObject`. Rincian arsitektur dan aturan kontribusi ada di [AGENTS.md](AGENTS.md).

## Katalog objek

Hasil scraping dari [Prineside DevTools — GTA SA and SA-MP model ID](https://dev.prineside.com/en/gtasa_samp_model_id/) tersimpan di [`data/model-catalog.json`](data/model-catalog.json). Hasil saat ini memuat **11.329 model unik**, **65 kategori**, dan **2.026 model** yang termasuk kategori **Interior objects**. Kategori dapat tumpang tindih, sehingga satu model memiliki beberapa `categoryIds`. Waktu pengambilan tercatat pada `scrapedAt` di file JSON.

Setiap model berisi:

| Field | Kegunaan |
| --- | --- |
| `id`, `name`, `description` | Pencarian berdasarkan ID/nama dan label tambahan jika tersedia. |
| `categoryIds` | Filter berdasarkan kategori yang diberikan situs sumber. |
| `imageUrl`, `sourceUrl` | URL thumbnail eksternal dan halaman detail sumber. |
| `radius`, `length`, `width`, `height` | Ukuran dari atribut daftar sumber, dalam meter. |
| `isSampModel`, `hasGifPreview` | Penanda yang tersedia di atribut kartu sumber. |

Di tingkat katalog tersedia `schemaVersion`, `sourceUrl`, `scrapedAt`, `units`, `imagePolicy`, dan daftar `categories` yang berisi ID, nama, URL, serta jumlah model. Kategori `all` adalah daftar lengkap; untuk menampilkan objek interior, filter `categoryIds` yang memuat `interior-objects`.

Nilai `description` dapat `null` karena tidak semua kartu di situs memiliki deskripsi. Data ini berasal dari halaman daftar, bukan audit detail setiap model. Properti seperti collision, animasi aktual, TXD, IDE, dan DFF belum diekstrak. URL gambar menunjuk ke server sumber dan gambar **tidak disalin ke repo**. Periksa izin penggunaan gambar serta keandalan hotlink sebelum menampilkannya pada website publik; sediakan placeholder saat gambar tidak tersedia. Prineside menyatakan materi situs tidak boleh disalin tanpa rujukan sumber, sehingga atribusi dan tautan sumber harus dipertahankan.

## Memperbarui katalog

Gunakan Node.js 22 atau lebih baru:

```bash
node scripts/scrape-prineside.mjs --plan
node scripts/scrape-prineside.mjs
```

`--plan` membaca jumlah kategori dan halaman tanpa menulis dataset. Perintah kedua menelusuri daftar model dan kategori secara bertahap, memvalidasi jumlah serta ID unik, lalu menulis ulang `data/model-catalog.json`. Scraper mengurutkan halaman berdasarkan ID untuk menghindari duplikasi dari urutan ukuran bawaan situs. Perubahan sumber atau struktur HTML dapat memerlukan penyesuaian skrip.

## Status repository

Repo ini berisi panduan pengembangan, scraper, dan katalog objek. Belum ada `package.json` atau perintah menjalankan aplikasi; langkah berikutnya adalah membuat scaffold editor sesuai [AGENTS.md](AGENTS.md).

Sumber data: [Prineside DevTools](https://dev.prineside.com/en/gtasa_samp_model_id/), © Prineside dan therainycat. Atribusi ini juga berlaku untuk URL gambar dan halaman detail yang tercatat dalam dataset.
