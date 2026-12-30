# Contoh Undangan Digital

Platform undangan pernikahan digital: pilih desain, pesan paket, isi sendiri, lalu bagikan tautannya.

> Repo portofolio. Nama usaha "Contoh" dan logonya fiktif. Nama pasangan, rekening, dan ulasan di dalamnya fiktif.

## Tampilan

### Beranda

![Halaman beranda](docs/images/beranda.png)

### Dashboard pelanggan

![Dashboard pelanggan](docs/images/dashboard-pelanggan.png)

### Contoh tema

![Contoh tema](docs/images/tema-contoh.png)

## Fitur

- Katalog tema adat, floral, elegan, dan minimalis dengan pratinjau langsung
- Pemesanan paket, transfer manual, dan integrasi Midtrans
- Editor undangan untuk pelanggan, galeri foto, musik, dan RSVP
- Login email dan Google untuk pelanggan, login terpisah dengan TOTP untuk admin
- Panel admin untuk pesanan, tema, paket, dan ulasan

## Teknologi

PHP 8.4, Laravel 13, Better Auth (Node.js 22), React untuk tema undangan, Tailwind CSS, Vite, MySQL/MariaDB, PHPUnit, Playwright.

## Menjalankan

Isi koneksi MySQL dan `BETTER_AUTH_SECRET` di `.env` sebelum migrasi.

```sh
composer install
npm ci
cp .env.example .env
php artisan key:generate
npm run build
php artisan migrate --seed
php artisan db:seed --class=DemoReviewSeeder
php artisan serve
```

## Pengujian

Jalankan `npm run build:auth` lebih dulu, lalu:

```sh
php vendor/bin/phpunit
npm test
```
