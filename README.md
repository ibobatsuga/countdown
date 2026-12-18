# Countdown 90 Menit

Countdown timer digital 90 menit dengan background tema luar angkasa (Horison Emerald).
Situs statis murni (HTML, CSS, JS), tanpa build step, jadi bisa langsung di-deploy ke Vercel.

## Fitur

- Tampilan digital 7-segmen, mulai dari **90:00**
- **Mulai / Jeda**, **Reset** (kembali ke 90:00)
- **−1 Menit / +1 Menit**: bisa dipakai saat timer berjalan maupun dijeda
- Angka berubah merah di 5 menit terakhir, berkedip dan bunyi *beep* saat waktu habis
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
assets/background.svg   background
fonts/                  font DSEG7 Classic (SIL Open Font License 1.1)
```

Durasi default bisa diubah di `script.js` (`DEFAULT_MINUTES`).
