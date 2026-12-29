
<img width="720" height="1600" alt="0160cd02-e596-4d76-9905-93125b22e731" src="https://github.com/user-attachments/assets/a5e103ad-b127-4eea-82c4-0a92e4d36ce3" />




# KeuanganApp

Aplikasi pencatatan pemasukan dan pengeluaran bulanan yang dibuat dengan Expo dan React Native. Data transaksi dan anggaran disimpan secara lokal menggunakan SQLite.

## Fitur

- Catat pemasukan dan pengeluaran berdasarkan kategori, tanggal, dan catatan.
- Lihat ringkasan saldo bulanan dan pindah antarbulan.
- Ketuk transaksi untuk mengedit, atau tekan lama untuk menghapus.
- Atur anggaran bulanan untuk tiap kategori pengeluaran; aplikasi menampilkan peringatan saat pengeluaran melampaui anggaran.
- Lihat perbandingan pengeluaran per kategori melalui grafik pai.
- Ekspor transaksi pada bulan yang sedang dipilih ke CSV. Di Android dan iOS, file dibagikan melalui menu berbagi; di web, file diunduh.

## Teknologi

- Expo SDK 58
- React Native
- React Navigation
- Expo SQLite
- Expo FileSystem dan Expo Sharing
- react-native-svg

## Persyaratan

- Node.js dan npm
- Android emulator atau perangkat Android untuk pengujian Android
- macOS dan Xcode untuk menjalankan aplikasi di iOS

## Instalasi dan menjalankan

Jalankan perintah berikut dari folder root repositori:

```powershell
npm.cmd install
npm.cmd start
```

Di Windows PowerShell, akhiran `.cmd` menghindari pemanggilan `npm.ps1` yang mungkin diblokir oleh Execution Policy.

Untuk menjalankan target tertentu:

```powershell
npm.cmd run android
npm.cmd run web
```

Untuk iOS, gunakan macOS:

```sh
npm run ios
```

## Catatan data

Database bernama `keuangan.db`. Anggaran disimpan per kategori dan per bulan, terpisah dari tabel transaksi. Mengisi anggaran dengan `0` lalu menyimpannya akan menghapus anggaran kategori tersebut untuk bulan yang dipilih.

