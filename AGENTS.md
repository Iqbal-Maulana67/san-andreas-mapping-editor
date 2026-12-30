# AGENTS.md — San Andreas Mapping Editor

## Tujuan proyek

Repositori: https://github.com/Iqbal-Maulana67/san-andreas-mapping-editor.git

Bangun editor mapping berbasis web untuk pembuat map interior server SA-MP/open.mp. Alur utama pengguna: memilih objek berdasarkan model ID, menempatkan dan mengatur posisinya dalam viewport 3D, menyimpan proyek, lalu mengekspor kode Pawn yang bisa dipakai di server.

## Keputusan teknologi

- Gunakan **Vite + React + TypeScript** untuk aplikasi web. Editor ini berfokus pada interaksi di browser; versi awal tidak memerlukan backend atau akun.
- Gunakan **Three.js melalui React Three Fiber** untuk viewport 3D. Pakai kontrol kamera dan transformasi dari ekosistem Three.js bila sesuai.
- Gunakan **Zustand** untuk state editor yang perlu diakses lintas panel. Simpan dokumen map terpisah dari state UI sementara, seperti pilihan objek dan posisi kamera.
- Gunakan **CSS biasa atau CSS Modules** untuk styling awal. Jaga antarmuka responsif, tetapi prioritaskan desktop untuk pekerjaan editing 3D.
- Gunakan **Vitest** untuk logika murni seperti validasi dokumen, transformasi koordinat, dan ekspor Pawn. Tambahkan pengujian browser hanya untuk alur yang memang memerlukannya.
- Gunakan **npm** dan commit `package-lock.json` setelah aplikasi dibuat. Ikuti versi stabil dan dokumentasi resmi saat memasang dependensi; jangan mengunci versi dalam dokumen ini.

## Cakupan versi pertama

1. Viewport 3D dengan grid, orientasi sumbu, orbit/pan/zoom, pemilihan objek, serta gizmo move/rotate. Sediakan input numerik untuk posisi dan rotasi agar presisi.
2. Katalog objek yang bisa dicari lewat model ID dan nama. Jika aset visual suatu model belum tersedia, tampilkan placeholder yang jelas; model ID tetap menjadi sumber kebenaran ekspor.
3. Tambah, duplikasi, hapus, serta ubah objek. Sediakan undo/redo dan opsi snap grid/sudut.
4. Pengaturan map untuk nama proyek, interior ID, dan virtual world ID. Izinkan nilai default yang sesuai target ekspor, dan tampilkan maknanya di UI.
5. Simpan dan buka proyek sebagai JSON berversi. Autosave lokal boleh ditambahkan setelah impor/ekspor manual bekerja dengan baik.
6. Ekspor Pawn dengan `CreateDynamicObject` sebagai pilihan utama untuk server yang memakai streamer. Tambahkan `CreateObject` sebagai pilihan terpisah bila parameternya telah ditangani dan diuji. Tampilkan pratinjau kode dan sediakan unduh/salin.

Fitur kolaborasi, akun, penyimpanan cloud, serta dukungan penuh semua material dan objek GTA adalah tahap lanjutan. Jangan menjadikan fitur itu syarat agar alur dasar bisa dipakai.

## Aturan data dan kompatibilitas SA-MP

- Dokumen map adalah sumber kebenaran. Minimal setiap objek memiliki ID internal stabil, `modelId`, posisi `x/y/z`, dan rotasi `rx/ry/rz` dalam satuan yang dinyatakan jelas. Simpan interior/virtual world pada level proyek, dengan override per objek hanya bila ada kebutuhan nyata.
- Beri `schemaVersion` pada format JSON. Validasi file impor, nilai numerik, model ID, serta batas ukuran file sebelum mengubah dokumen aktif. Perubahan skema harus memiliki migrasi atau pesan kesalahan yang jelas.
- Pisahkan koordinat dan rotasi SA-MP dari koordinat viewport Three.js melalui fungsi konversi terpusat. Dokumentasikan sumbu, handedness, urutan rotasi, dan satuan. Uji round trip agar ekspor tidak menggeser atau membalik objek.
- Generator Pawn adalah fungsi murni dari dokumen yang sudah tervalidasi. Buat output deterministik, angka dengan presisi yang konsisten, dan jangan menyisipkan input teks mentah ke kode. Pastikan interior ID dan virtual world ID pada `CreateDynamicObject` mengikuti API streamer yang didukung.
- Jangan menganggap preview placeholder sebagai representasi bentuk GTA yang akurat. UI perlu menyatakan batasan visual tersebut.
- Jangan mengambil atau menyertakan model, tekstur, atau arsip game berhak cipta tanpa hak distribusi yang jelas. Dukung aset yang disediakan pengguna atau yang berlisensi sesuai, dan catat sumber/lisensinya.

## Susunan kode saat scaffold dibuat

- `src/editor/`: viewport, kontrol kamera, gizmo, interaksi pointer.
- `src/features/objects/`: katalog, daftar objek, panel properti.
- `src/features/projects/`: skema dokumen, validasi, impor/ekspor JSON.
- `src/features/export/`: generator Pawn dan pengaturan target ekspor.
- `src/lib/coordinates/`: konversi koordinat/rotasi SA-MP ↔ Three.js.
- `src/store/`: state dokumen, selection, history, dan state UI.
- `src/components/`: komponen UI umum; `src/styles/`: gaya global dan token.

Ini adalah arah struktur, bukan alasan membuat semua folder sebelum diperlukan. Pertahankan fungsi domain seperti serialisasi dan ekspor terpisah dari komponen React.

## Cara kerja untuk agen dan kontributor

- Baca `AGENTS.md`, `README.md`, dan kode yang relevan sebelum mengubah proyek. Jangan mengasumsikan struktur di atas sudah ada.
- Kerjakan satu alur pengguna sampai berfungsi, termasuk keadaan kosong, input tidak valid, dan umpan balik UI yang diperlukan.
- Gunakan TypeScript strict. Hindari `any` tanpa alasan yang ditulis jelas. Beri nama yang menunjukkan satuan dan ruang koordinat bila nilainya mudah tertukar.
- Pertahankan perubahan kecil dan dapat ditinjau. Jangan mengubah kontrak JSON atau output Pawn diam-diam; perbarui dokumentasi dan pengujian yang relevan.
- Setelah scaffold tersedia, jalankan script yang ada di `package.json` untuk typecheck, test, lint, dan build sesuai perubahan. Jangan mengklaim pengujian lulus jika belum dijalankan.
- Jika spesifikasi SA-MP/open.mp atau streamer belum jelas, periksa dokumentasi resminya sebelum mengimplementasikan ekspor. Jelaskan asumsi yang tersisa di kode atau dokumentasi.

## Kriteria selesai untuk alur dasar

Pengguna bisa membuat map baru, menempatkan dan mengedit beberapa objek, menyimpan JSON, memuatnya lagi tanpa kehilangan data, lalu mengekspor kode Pawn dengan posisi, rotasi, interior, dan virtual world yang sesuai dokumen. Alur ini harus bisa digunakan tanpa login atau layanan eksternal.
