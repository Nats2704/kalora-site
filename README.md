# Kalora

Dasbor demo pemanas biomassa untuk kandang ayam broiler. Semua data sensor, peringatan dan pesan WhatsApp merupakan simulasi di browser.

## Menjalankan secara lokal

Gunakan Node.js 22.12+ atau 20.19.x dengan npm. Dari direktori proyek, jalankan

```sh
npm ci
npm run dev
```

Buka http://localhost:3000 atau alamat yang tercetak di terminal bila port tersebut sudah dipakai. Tekan Ctrl+C untuk menghentikan server.

## Hosting statis

Sajikan `index.html` dan direktori `assets/` bersama-sama. Tidak perlu proses build. Peta Esri dan sebagian font WhatsApp memerlukan koneksi internet.
