# Prototipe desain v0.1

## Tujuan

Menguji susunan layar dan alur kerja editor mapping interior sebelum scaffold Vite/React dibuat. Prototipe ini memakai HTML, CSS, dan JavaScript biasa, serta membaca katalog asli dari `data/model-catalog.json`.

## Jalankan

Dari root repository:

```bash
node prototype/serve.mjs
```

Buka `http://127.0.0.1:4173/` di browser desktop. Tidak perlu memasang package.

## Susunan antarmuka

| Area | Kegunaan |
| --- | --- |
| Header | Nama proyek, impor/simpan JSON, dan alur ekspor. |
| Kiri | Pencarian model berdasarkan ID/nama, filter kategori interior, gambar katalog, dan tambah objek. |
| Tengah | Denah konseptual dengan grid, zoom, pilihan objek, seret posisi, serta daftar scene. |
| Kanan | Properti posisi/rotasi objek, detail model, dan pengaturan interior/virtual world proyek. |

Visual memakai panel arang, aksen amber untuk aksi aktif, dan warna berbeda untuk sumbu X/Y/Z. Denah memakai bentuk sederhana supaya interaksi dapat ditinjau tanpa mengklaim bentuk asli model GTA.

## Alur yang dapat dicoba

1. Cari model, gunakan filter kategori, lalu klik kartu untuk menambahkannya.
2. Pilih objek pada denah atau daftar scene. Seret untuk mengubah posisi; masukkan angka untuk posisi/rotasi yang tepat.
3. Duplikat/hapus objek, gunakan undo/redo, toggle grid/snap, dan ubah zoom.
4. Ubah nama proyek, interior ID, dan virtual world ID pada tab Proyek.
5. Simpan JSON prototipe, lalu impor kembali. Lihat dialog contoh ekspor Pawn.

Shortcut: `/` fokus pencarian, `Ctrl+Z` undo, `Ctrl+Y` redo, `Delete` hapus objek terpilih.

## Batas prototipe

- Denah adalah simulasi 2D dengan ukuran 20 × 14 meter. Belum ada renderer 3D, geometri model GTA, kamera, atau konversi koordinat ke SA-MP.
- Dialog Pawn hanya memperlihatkan rancangan tampilan output. Kodenya ditandai sebagai **contoh prototipe** dan belum siap digunakan di server.
- File JSON memakai `prototypeVersion: 1`; ini bukan kontrak dokumen final editor.
- Thumbnail berasal dari URL eksternal Prineside. Jika gagal dimuat, UI menampilkan placeholder. Atribusi sumber ditampilkan pada katalog dan tab Proyek.

Keputusan implementasi final tetap mengikuti `AGENTS.md`. Saat membuat aplikasi sebenarnya, pertahankan alur yang terbukti berguna dan evaluasi ulang detail interaksi bersama pengguna.
