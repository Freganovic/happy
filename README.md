# Christmas & New Year 2027 - Proyek Lokal

Struktur proyek:

```
christmas-2027/
├── public/               <- FRONTEND (tampilan, animasi, musik, form, album)
│   ├── index.html        <- struktur halaman
│   ├── styles.css        <- seluruh tampilan
│   ├── app.js            <- logika halaman (animasi, form, album, musik)
│   └── local-shim.js     <- penghubung lokal ke backend (hanya untuk mode lokal)
├── server/               <- BACKEND
│   └── server.js         <- server Node.js: simpan harapan & album
├── package.json
└── README.md
```

## Cara menjalankan di VS Code

1. Pastikan **Node.js 18 atau lebih baru** sudah terpasang (cek dengan `node -v` di terminal).
2. Buka folder `christmas-2027` di VS Code (**File → Open Folder**).
3. Buka terminal di VS Code (**Terminal → New Terminal**), lalu jalankan:
   ```
   npm start
   ```
4. Buka browser dan kunjungi **http://localhost:3000**

Untuk menghentikan server, tekan `Ctrl+C` di terminal.

## Data

- Harapan dan informasi album tersimpan di `server/data/store.json`.
- Foto album yang diunggah tersimpan di `server/data/uploads/`.
- Folder `server/data/` dibuat otomatis saat server pertama kali berjalan.

## Catatan

- Mode lokal hanya bisa dipakai dari komputer Anda. Untuk dibagikan ke grup, versi di claude.ai tetap menjadi versi yang bisa diakses semua anggota: https://claude.ai/artifact/9TAKyuC5Hdi9FksDxVH9bB
- Jika ingin dibagikan lewat internet dari komputer Anda, server ini perlu di-hosting (misalnya di Render, Railway, atau VPS).
- Untuk mengubah tampilan, edit `public/styles.css`. Untuk mengubah perilaku, edit `public/app.js`.
