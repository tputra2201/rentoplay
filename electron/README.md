# RenToPlay Windows 1.1.0 — Uji LG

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
- **Kontrol LG disertakan untuk uji cabang:** pairing, sinyal nyala Wake-on-LAN, standby, volume/HDMI, pengingat 10/5/2 menit dan layar waktu habis di browser TV. Belum diuji pada LG 43NU835BPSA fisik; firmware bisa menolak perintah. Browser tidak mengunci remote.
- Paket portable, tanpa installer dan tanpa tanda tangan penerbit. Windows fisik, perangkat kasir terdaftar, printer, dan TV perlu diuji di lokasi.

## Mengemas ulang (pengembang)

Jalankan dari folder proyek, dengan Node.js dan Bun terpasang:

```sh
mkdir -p /tmp/rentoplay-desktop-stage
cp electron/*.cjs electron/package.json /tmp/rentoplay-desktop-stage/
cd /tmp/rentoplay-desktop-stage && bun install --production
bunx --bun @electron/packager . RenToPlay --platform=win32 --arch=x64 --electron-version=45.8.3 --out=/tmp/rentoplay-desktop-release --overwrite
```

Seluruh folder hasil pengemasan harus dibagikan bersama, bukan EXE saja. Tidak memerlukan salinan kode situs, database, atau kunci rahasia.

## Setup dan pengujian LG di cabang (satu TV dahulu)

1. Publikasikan pembaruan web RenToPlay agar pilihan **LG webOS (Windows)** muncul. Windows membuka situs yang terbit, bukan preview. IP dan pilihan LG disimpan per toko pada PC ini.
2. Sambungkan PC dan TV pada LAN/Wi-Fi yang sama, bukan guest network. Catat IP TV, MAC antarmuka Wi-Fi/LAN yang digunakan dan HDMI konsol. Gunakan DHCP reservation router agar IP TV tetap.
3. Pada TV aktifkan izin koneksi aplikasi/perangkat dan fitur menyalakan TV melalui jaringan (nama menu mengikuti firmware). TV standby tetap memerlukan listrik/jaringan; TV yang dicabut listriknya tidak bisa dinyalakan melalui LAN.
4. Buka **Setup → Station → detail Station → layar TV**. Isi IP, pilih **LG webOS (Windows)** dan MAC. Tekan **Pairing TV LG**, lalu setujui permintaan di layar TV dalam satu menit. Kunci disimpan terenkripsi pada profil Windows dan dipisahkan per toko; tidak perlu kode enam angka Companion Android.
5. Tekan **Periksa volume dan input TV**, lalu pilih **HDMI saat Release** sesuai input konsol yang ditemukan TV. Jangan mengandalkan HDMI bawaan sebelum diuji.
6. Uji **Tes Pengingat**, **Tes Layar Penuh**, lalu **Kembali ke HDMI/Lepas Layar**. Windows mungkin meminta izin firewall: izinkan RenToPlay hanya pada jaringan **Private**, bukan Public. Layar habis memakai TCP **18765** di PC, hanya menerima IP TV yang dikonfigurasi dengan tautan acak. Tidak menyediakan data kasir atau tombol kontrol melalui jaringan.
7. Uji **Standby** dan **Nyalakan**. Nyalakan berarti tiga paket WoL dikirim, bukan konfirmasi TV sudah hidup. Jika gagal, periksa fitur jaringan TV, MAC Wi-Fi/LAN yang benar dan router; gunakan remote sebagai cadangan.
8. Jalankan satu sesi uji dengan sisa lebih dari 10 menit. Pastikan pengingat muncul pada 10, 5, 2 menit dan browser menampilkan WAKTU HABIS saat 00. Tambahkan waktu sebelum 00 untuk memastikan alarm lama tidak muncul; akhiri sesi/Release untuk kembali HDMI. Teks dan menit mengikuti **Pengaturan TV → Pengingat Waktu**. Untuk tes singkat boleh ubah menit sementara, lalu kembalikan ke 10/5/2.
9. Setelah satu TV lulus, ulangi pada empat unit lain; IP dan pairing masing-masing berbeda. Catat hasil tiap TV, khususnya nyala dan pembukaan browser, sebelum dipakai pelanggan.

## Batasan LG dan alarm Windows

- Aplikasi harus tetap terbuka. Alarm dijalankan proses Windows saat kasir diminimalkan atau halaman dimuat ulang, tetapi tidak saat aplikasi ditutup atau PC dimatikan/sleep paksa. Paket meminta Windows mencegah sleep otomatis selama terbuka; periksa pengaturan daya sendiri.
- Saat masuk kembali jadwal mengikuti sesi yang dibaca kasir. Pengingat lama yang sudah lewat tidak dikirim bertumpuk. Tidak ada program yang diam-diam terus berjalan setelah aplikasi ditutup.
- Layar habis dilayani lokal oleh PC, sehingga tidak memerlukan internet TV. Browser dapat menyisakan bilah alamat dan remote dapat keluar/beralih HDMI; bukan overlay terkunci di atas HDMI dan bukan jaminan LG menerima pembukaan browser. Remote tetap cadangan.
- Splash video, pemblokiran remote, dan nyala setelah listrik dicabut tidak termasuk mode LG ini. Pengaturan splash Android tetap khusus Android TV Companion.
- Jangan menghapus profil/kunci pairing atau pindah penggunaan kasir dengan antrean belum tersinkron. Jika identitas sertifikat TV berubah, aplikasi menolak koneksi; periksa IP/perangkat sebelum setup ulang.

Referensi protokol: https://github.com/hobbyquaker/lgtv2 (paket 2.1.1). Pengujian otomatis menggunakan protokol/TV simulasi, bukan bukti kompatibilitas TV fisik.
