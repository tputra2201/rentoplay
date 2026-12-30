# RenToPlay Windows 1.0.0

## Menjalankan di PC kasir

1. Gunakan Windows 10/11 64-bit (Intel/AMD).
2. Ekstrak **seluruh ZIP** ke folder tetap, misalnya `C:\RenToPlay`. Jangan jalankan dari dalam ZIP dan jangan hanya menyalin file EXE.
3. Jalankan `RenToPlay.exe`. Jika Windows menampilkan peringatan penerbit tidak dikenal, paket ini belum ditandatangani. Pastikan berasal dari unduhan Anda sendiri sebelum memilih **More info → Run anyway** bila tersedia; jangan mematikan antivirus.
4. Masuk menggunakan akun RenToPlay yang sudah ada dan pilih toko. Aturan akun, toko, dan pendaftaran perangkat mengikuti aplikasi yang sedang terbit.
5. Perangkat aplikasi Windows berbeda dari Chrome/Edge. Bila toko membatasi perangkat, daftarkan kode perangkat yang ditampilkan melalui pengelola toko sebelum digunakan kasir.
6. Setelah berhasil, buat shortcut `RenToPlay.exe` di Desktop. `F11` untuk layar penuh dan `Ctrl+R` untuk memuat ulang.
7. Sebelum memindahkan penggunaan dari Chrome/Edge, pastikan transaksi pada browser lama sudah tersinkron. Sesi masuk, pengaturan printer/TV dan transaksi offline browser tidak otomatis berpindah ke aplikasi Windows.

## Penting untuk operasional

- Aplikasi membuka **https://rentoplay.id** dalam jendela tersendiri; perubahan situs mengikuti publikasi web tanpa mengganti paket Windows.
- Internet diperlukan saat membuka aplikasi dan untuk sinkronisasi. Ini **bukan** paket yang menjamin dapat mulai tanpa internet. Perilaku transaksi offline setelah aplikasi terbuka mengikuti RenToPlay yang terbit.
- Data perangkat disimpan terpisah dalam profil Windows pengguna. Jangan hapus folder data aplikasi, jangan berpindah akun Windows, dan jangan berpindah aplikasi saat masih ada transaksi belum tersinkron.
- Cetak dan unduh laporan mengikuti kemampuan aplikasi web; konfigurasi printer perlu dilakukan kembali dan diuji dengan printer cabang. Sambungan Bluetooth/USB khusus browser belum dijamin tersedia dalam paket ini.
- Gunakan email dan password. Google tidak mendukung masuk melalui jendela Electron; alur masuk eksternal tidak dijamin kembali ke aplikasi ini.
- Jangan izinkan PC sleep selama operasional. Buat backup melalui menu Backup RenToPlay setelah sinkronisasi selesai.
- **Kontrol TV LG (nyala/standby, pengingat 10/5/2 menit, layar waktu habis) belum termasuk.** Paket kasir ini disiapkan dahulu; integrasi LG menunggu cabang siap diuji.
- Paket portable, tanpa installer dan tanpa tanda tangan penerbit. Windows fisik, perangkat kasir terdaftar, printer, dan TV perlu diuji di lokasi.

## Mengemas ulang (pengembang)

Jalankan dari folder proyek, dengan Node.js dan Bun terpasang:

```sh
bunx --bun @electron/packager electron RenToPlay --platform=win32 --arch=x64 --electron-version=45.8.3 --out=/tmp/rentoplay-desktop-release --overwrite
```

Seluruh folder hasil pengemasan harus dibagikan bersama, bukan EXE saja. Tidak memerlukan salinan kode situs, database, atau kunci rahasia.