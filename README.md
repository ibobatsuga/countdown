# Countdown 90 Menit

Countdown timer 90 menit dengan dua tema (Horison Emerald):

- **Space**: angka digital 7-segmen di atas background luar angkasa
- **Kids**: angka gaya tulisan tangan (Playpen Sans) dan tombol warna-warni di atas background anak-anak

Ganti tema dengan tombol bulat kecil di pojok kanan bawah (atau tombol `T`). Pilihan tema diingat browser.
Situs statis murni (HTML, CSS, JS), tanpa build step, jadi bisa langsung di-deploy ke Vercel.

## Fitur

- Mulai dari **90:00**
- **Mulai / Jeda**, **Reset** (kembali ke 90:00)
- **−1 Menit / +1 Menit**: bisa dipakai saat timer berjalan maupun dijeda
- Angka berubah merah/oranye di 5 menit terakhir, berkedip dan bunyi *beep* saat waktu habis
- Tombol layar penuh; tombol otomatis tersembunyi saat timer berjalan dan mouse diam 3 detik
- Layar tidak tidur selama timer berjalan (di browser yang mendukung Wake Lock)
- Waktu tetap tersimpan kalau halaman tidak sengaja di-refresh

## Shortcut keyboard

| Tombol        | Aksi              |
|---------------|-------------------|
| `Spasi`       | Mulai / Jeda      |
| `↑` atau `+`  | Tambah 1 menit    |
| `↓` atau `-`  | Kurangi 1 menit   |
| `R`           | Reset ke 90:00    |
| `F`           | Layar penuh       |
| `T`           | Ganti tema        |

## Menjalankan secara lokal

```bash
python3 -m http.server 8000
```

Lalu buka http://localhost:8000.

## Struktur

```
index.html              halaman
style.css               tampilan
script.js               logika timer
assets/space.svg        background tema Space
assets/kids.svg         background tema Kids
fonts/                  DSEG7 Classic dan Playpen Sans (SIL Open Font License 1.1)
```

Durasi default bisa diubah di `script.js` (`DEFAULT_MINUTES`).
