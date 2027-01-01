# Roadmap

- [x] Harga paket positif memakai snapshot durasi awal, tambahan waktu tarif konsol, durasi manual melepas paket. Temuan pemeriksaan ditutup: paket bawaan/harga kosong atau nol tetap tarif konsol. 137 tes lulus/6 integrasi lama skip; browser simulasi: paket Rp40.000 +1 jam Rp55.000, durasi manual, mobile/reload, paket bawaan 3 jam Rp45.000 (bukan gratis). Build OK; perlu Publish.

- [x] Laporan dimuat per periode dengan default Company Report/hari usaha hari ini; cache periode tidak mengunduh ulang saat pindah tab, Backup tetap lengkap. 131 tes lulus/6 integrasi lama skip; browser harian/bulanan/cache/QRIS/mobile/Backup dan 8 fixture waktu penerimaan melalui RPC autentikasi lulus; review bersih, build OK. Kecepatan tablet toko fisik belum diuji; perlu Publish.

- [x] Windows 1.1.0 mencakup pairing LG terenkripsi per toko, WoL/standby, volume/HDMI, alarm native 10/5/2 menit, layar habis LAN token/IP-terbatas dan kembali HDMI. 125 tes lulus/6 integrasi lama skip; UI desktop/mobile, jembatan preload, protokol lgtv2 nyata dengan TV TLS simulasi dan layar habis teruji. Review bersih. ZIP x64 151,2 MiB dan petunjuk cabang siap; belum diuji TV/Windows/printer fisik, perlu Publish web.
- [ ] Uji pairing, Wake-on-LAN dan pembukaan browser pada LG 43NU835BPSA fisik; menunggu cabang/perangkat pengguna.

- [x] Siapkan RenToPlay Windows 1.0.0 portable x64: jendela kasir rentoplay.id, profil perangkat terpisah, paket ZIP dan petunjuk; 5 tes pembukaan/keamanan lulus, EXE Windows x64 terverifikasi. Kontrol LG belum termasuk.
- [ ] Uji RenToPlay Windows pada PC cabang (masuk, kode perangkat, transaksi, cetak dan unduh); kontrol LG menunggu cabang siap. Memerlukan PC/printer/TV pengguna; pengujian pembukaan Electron saat ini memakai simulasi, bukan Windows fisik.

- [x] Ringankan kasir: baseline 300 nota/200 log dengan seluruh nota shift/sesi/meja aktif; cache + cursor atomik dipakai ulang, audit operasional tiap 1 jam; arsip hanya saat Reports/Backup, backup/reset/restore wajib arsip lengkap; tanpa log masuk/keluar dan peringatan pemadatan rutin. Browser akun aktif dengan arsip simulasi: pindah Kasir tanpa baseline, Backup 1.500 nota lengkap, reload memakai perubahan; tidak menulis transaksi toko. Pengujian regresi cache/offline/keuangan lulus; perlu Publish dan uji kecepatan tablet toko pengguna.

- [x] DP Reservasi dengan Playing Card: scan/input kartu dan saran kartu pelanggan, validasi kartu aktif/saldo/shift, pemotongan saldo + riwayat kartu + PAY-IN + reservasi atomik, nomor kartu pada rincian. 102 tes lulus, 6 integrasi lama dilewati, build OK; alur browser Rp100.000−Rp5.000=Rp95.000 dan check-in tanpa potongan kedua terverifikasi tersinkron di RentoPlay Demo. Semua data uji dibersihkan, Station 02 dan modul demo dikembalikan. Perlu Publish untuk rentoplay.id.

- [x] Perbaiki undangan pengelola toko: Pusat Kontrol dan API hanya menerima role Manager, termasuk default saat role tidak dikirim; role Installer/Admin/Kasir ditolak. Akun Semua Umurw di RentoPlay Demo telah diverifikasi menjadi Manager tanpa mengubah akun Developer. 96 tes lulus, 6 tes integrasi lama dilewati, build OK. Perlu Publish agar penguncian undangan berlaku di rentoplay.id.

- [x] Pulihkan akses RentoPlay Demo: profil parsial dilengkapi pada pemuatan lokal/sinkronisasi/Pusat Kontrol tanpa mengaktifkan modul nonaktif; data pusat Demo dilengkapi. Dashboard akun Installer asli, reload profil parsial dan simulasi tampilan Manager lulus tanpa error; 93 tes lulus, 6 tes integrasi lama dilewati, build OK. Login akun Manager pertama belum diuji langsung; publikasi diperlukan untuk pengaman web toko baru berikutnya.

- [x] Opsi 1 otoritas modul: hanya Installer dapat mengubah modul dari Setup Store/Pusat Kontrol; Manager/Admin melihat status saja dan tetap dapat mengubah sebutan unit serta SALES labels. Klien dan store_apply_intents sama-sama menegakkan aturan; 89 tes lulus, tampilan Manager/Installer teruji tanpa error, dan RPC pusat teruji dalam transaksi rollback tanpa mengubah data toko. Perlu Publish untuk pembaruan tampilan web.

- [x] Promo pada sesi dengan sisa tagihan: tanda lunas dibuka saat pesanan/waktu/sewa tambahan membuat tagihan melebihi pembayaran; bonus jam/menu gratis dapat diberikan selama sesi aktif; diskon hanya memotong sisa tanpa kelebihan bayar. Kasus MADRID Rp208.000−Rp80.000 dan HOLIBITE +60 menit lulus bersama seluruh 81 tes; build OK. Sesi MADRID asli sudah berakhir saat pemeriksaan baca-saja, tidak ada transaksi asli diubah. Publikasi web diperlukan.

- [x] Laporan Pembayaran QRIS mencakup DP Reservasi, top-up/pembelian Playing Card dan pembayaran sesi aktif pada waktu penerimaan, tanpa hitung ganda penggunaan DP. Pengujian agregasi/regresi dan akun Cosmo Gaming DT: DP QRIS wawa Rp90.000 terbaca setelah reload, aplikasi DP Maurent Rp50.000 tidak dihitung kembali. Publikasi web masih diperlukan; APK tidak perlu dibuild ulang.

- [x] Pulihkan akses saat kuota browser penuh: shadow menyimpan identitas record tanpa payload duplikat; retry penyimpanan durabel tetap menolak kegagalan. 31 tes lulus; simulasi quota gagal sebelum perbaikan lalu journal berhasil; browser penuh membuka halaman masuk dan dashboard Cosmo Gaming DT tanpa error, antrean offline toko lain tetap utuh. Menunggu publikasi untuk rentoplay.id.

- [x] Pindah Station: pusat mengizinkan transfer aktif yang diverifikasi sumber/tujuan satu transaksi, tetap menolak replay sesi selesai/VOID. 32 tes lulus pada salinan SQL terisolasi; akun Cosmo Gaming DT teruji lewat dua Station sementara: pindah, kembali, reload, timer/pembayaran tetap sama. Unit uji dibersihkan; perbaikan pusat langsung aktif tanpa publikasi web/APK.

- [x] Notifikasi antrean lama dan pemindaian pemicunya dihapus; pemeriksaan identitas jaringan berulang diganti sesi lokal dengan pemeriksaan membership pusat tetap aktif. 27 tes lulus; dashboard akun aktif dan reload tanpa notifikasi teruji, antrean lama tetap utuh. Pesan koneksi diperjelas dan klasifikasinya lulus tes; tampilan pesan gagal masuk belum terverifikasi lewat browser. Belum dipublikasikan.

- [x] Companion 1.6.1: TextureView + pemutar lokal, stop audio/video saat SCREEN_OFF, pemutar baru saat SCREEN_ON, pembatalan callback lama, filter Home/input opsional dan pemulihan fokus. 14 tes web + 10 aturan JVM (21 kasus tombol) lulus, source Android API35 terkompilasi, XML valid.
- [ ] Build/install Companion 1.6.1 dengan kunci lama, aktifkan ulang Aksesibilitas, uji standby bersuara/nyala Home/HDMI/PS-CEC dan Release/pola — membutuhkan TV pengguna; HDMI hardware dan TV mati sementara STB hidup dapat melewati kontrol Android. APK Kasir tidak perlu dibuild ulang.

- [x] Antrean kosong dihapus setelah pengiriman dan antrean kosong lama dibersihkan dengan lock + baca ulang; transaksi tertunda, tab aktif, toko lain, dan data rusak tetap dipertahankan. 26 tes lulus; akun aktif: 20 antrean kosong lama terhapus dan tiga kali reload tidak menyimpan antrean kosong baru. Belum dipublikasikan.

- [x] Antrean transaksi luring tersimpan per toko dan dipulihkan dengan penguncian eksklusif setelah tutup–buka; journal/outbox dipindahkan atomik, antrean lama tanpa identitas tetap ditahan. Tes regresi dan uji akun aktif: tambah pelanggan luring, buka jendela baru, sambungkan internet, baca kembali dari pusat, hapus data uji. Publikasi tetap menunggu perintah pengguna.

- [x] Volume dan HDMI selalu terlihat di panel Station, status dibaca otomatis; kontrol daya tidak diubah. Lima tes lulus, build OK; akun aktif teruji dengan bridge simulasi (volume 35→36, HDMI 2), desktop/mobile tanpa error. Uji TV fisik menunggu perangkat pengguna.

- [x] Warna soft kelompok kartu TV lintas tema; rapikan Setup Station/Kafe/Store, IP TV dalam detail Daftar Station. Penyimpanan IP, daftar dan buka ulang teruji pada akun aktif; tab Kafe/Store, lima tema dan lebar mobile diperiksa tanpa error runtime.

- [x] Pola arah/OK di Setup Station, Release tetap terpisah dari billing, WOL subnet dengan tiga pengiriman; Cast wake tidak dipakai (tidak ada protokol generik terverifikasi). 12 tes Bun + JVM pola/WOL lulus, sumber Android terkompilasi API35, penyimpanan/kirim pola dan Release diuji akun aktif dengan bridge simulasi; tampilan desktop/mobile diperiksa. ZIP Kasir 1.6.0 dan Companion 1.4.0 siap; panduan standby PC/ADB di README Companion.

- [x] Implementasi kontrol TV: splash saat SCREEN_ON/boot, PIN angka yang dapat diubah, release terpisah dari timer, volume, Home/HDMI perangkat, Wake-on-LAN dan standby dengan izin opsional. Kasir 1.5.0/Companion 1.3.0; 31 tes lulus, sumber Android dikompilasi terhadap API35, uji JVM PIN dan alarm lulus, pengaturan tersimpan/Release diuji pada akun aktif dengan simulasi bridge native.
- [ ] Build/install APK Kasir 1.6.0 dan Companion 1.4.0 dengan kunci lama, kirim pola baru, uji fisik nyala remote/tombol/WOL, pola, standby dan Home/HDMI — memerlukan perangkat TV/tablet pengguna; dukungan daya/input tergantung firmware TCL.

- [x] Perkuat sinkronisasi multi-perangkat: antrean aksi eksplisit per tab, baseline pusat sebelum layar dibuka, RPC atomik menolak base basi/kiriman ganda, sesi retired dan shift close dilindungi, konflik disalin untuk pemeriksaan. Pengujian aturan lokal dan RPC autentikasi lulus; baris uji sementara dibersihkan.
- [ ] Publikasikan pembaruan web dan buka ulang pada semua perangkat — menunggu perintah publikasi pengguna; pengaman pusat sudah aktif dan menolak pengiriman versi lama. Uji operasional beberapa kasir fisik bersamaan masih menunggu perangkat pengguna.

- [x] Temuan monitoring: logo alarm dipisahkan dari PendingIntent dan dipulihkan receiver, DP tetap di PAY-IN periode penerimaan; jarak cetak sudah benar dua baris kosong (temuan stale). 19 tes Bun dan uji JVM bridge/receiver dengan logo 1,8 juta karakter lulus; build OK. ZIP Kasir 1.4.1 siap di Files; APK perlu dibuild/install dan uji TV/printer fisik menunggu perangkat pengguna.

- [x] Tutup akses pemesanan Kafe di panel Station ketika modul mati, pertahankan tagihan lama dan Additional Rental; hapus TV/Table Connect lama dari Setup tanpa mengubah APK Companion. Dua belas tes lulus; sesi berjalan diuji dengan perubahan modul lokal tanpa menyimpan ke store.

- [x] Ringkaskan notifikasi TV, overlay habis 95%, judul/tiga baris pesan, logo lebih tajam dengan pilihan hapus latar polos; ZIP Kasir 1.3.0 dan Companion 1.2.0 siap. Delapan tes lulus dan pengaturan tersimpan melalui layar Station; kompilasi serta uji TV fisik belum dilakukan.

- [x] Perbaiki pemilihan logo di APK kasir, logo pada notifikasi TV, dan Release di samping Pause hanya saat waktu habis; ZIP Android terbaru disiapkan. Aturan Release lulus 3 tes, pemilih logo web terbuka; build/install Android dan uji layar TV menunggu perangkat pengguna.

- [x] Koreksi cetak Bluetooth: bill/struk mempertahankan jarak lama + dua baris; label satu baris + cutter terpisah dari ukuran kertas (data kiriman teruji; hasil fisik menunggu printer pengguna).

- [x] 1. Data Store: hapus hint versi, Manager/Installer boleh ubah perangkat, wildcard IP `192.168.80.*`
- [x] 2. Judul Setup & Report lebih tebal + warna aksen
- [x] 3. Setup berbentuk tabel + panel detail (Kafe menu & meja, Setup Price, Promo, Payment, Printer, Finance, Membership, Playing Card, User)
- [x] 4. Playing Card: tabel Data & Saldo + panel detail berisi riwayat transaksi
- [x] 5. Panel pembayaran TV: Additional Rental jadi dropdown
- [x] 6. Card TV & meja kafe: nama default Umum, picker hanya pelanggan terdaftar, draft order + tombol Sent Order, hapus order tercatat di Log Book
- [x] Pengaturan Unit TV & Kategori Menu Kafe jadi tabel + panel detail
- [x] Ekspor laporan ke Excel (unduh lokal + Google Drive akun pemilik, folder per store)
- [x] Menu Kafe: urutan awal Kategori lalu Nama Menu, drag tetap aktif dan menyimpan urutan manual
- [x] Tombol VOID di card TV & meja kafe + Laporan VOID (waktu, sumber, nilai, alasan, pelaku)
- [x] Auto logout bisa diatur (menit / nonaktif) + alarm waktu habis dengan nada pilihan, tampil juga di halaman masuk
- [x] Jenis promo: diskon, bonus jam rental, BOGO kafe, main X jam dapat menu gratis
- [x] Gabung tagihan TV+TV (satu nota) dan titip meja kafe ke TV induk
- [x] Tarif konsol Cosmo Gaming TS ter-reset lagi — cari akar masalah & kunci permanen
- [x] Menu Station: daftar station + IP + pesan/menit pengingat; layar penuh saat habis sampai dilepas kasir; identitas APK RenToPlay (perlu build ulang kedua APK)

- [x] Riwayat pemakaian kartu Playing Card diurutkan terbaru dulu pada tab Riwayat, detail kartu, dan detail pelanggan. 4 tes urutan lulus, 106 tes total lulus, build OK. Alur browser pada RentoPlay Demo: 4 baris tampil 18.04.54 → 18.04.51 → 18.04.49 → 18.04.49. Kartu uji, catatan kas, pelanggan uji, dan modul demo dikembalikan seperti semula. Perlu Publish untuk rentoplay.id.
