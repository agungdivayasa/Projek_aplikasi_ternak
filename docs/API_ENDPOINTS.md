# Dokumentasi RESTful API TernakKu (`/api/v1`)

Seluruh respons menggunakan format JSON seragam: `{ "success": true|false, "message": "...", "data": ... }`.

## 1. Autentikasi (`/api/v1/auth`)
- `POST /api/v1/auth/register` — Mendaftarkan akun baru (`name`, `email`, `password`, `confirmPassword`, `farmName`).
- `POST /api/v1/auth/login` — Login dan mendapatkan token JWT (`email`, `password`).
- `GET /api/v1/auth/me` — Mengambil profil pengguna yang sedang login *(Butuh Bearer Token)*.

## 2. Manajemen Ternak (`/api/v1/livestock`) *(Butuh Bearer Token)*
- `GET /api/v1/livestock` — Daftar ternak milik pengguna (mendukung `search`, `species`, `status`, `healthStatus`, `page`, `limit`, `sortBy`, `order`).
- `GET /api/v1/livestock/:id` — Detail 1 ternak.
- `POST /api/v1/livestock` — Tambah ternak baru (mendukung `ikan` dan `bibit ikan`).
- `PUT /api/v1/livestock/:id` — Perbarui data ternak, status kesehatan, status terjual, serta **Posting / Batal Posting** (`isPosted`, `sellingPrice`, `photos`, `postDescription`).
- `DELETE /api/v1/livestock/:id` — Hapus data ternak.

## 3. Dashboard (`/api/v1/dashboard/stats`) *(Butuh Bearer Token)*
- `GET /api/v1/dashboard/stats` — Statistik ringkasan populasi, kesehatan, dan komoditas.

## 4. Hasil Ternak (`/api/v1/hasil-ternak`) *(Butuh Bearer Token)*
- `GET /api/v1/hasil-ternak` — Daftar produk hasil ternak (Telur Ayam, Telur Bebek, Susu Sapi, kustom).
- `POST /api/v1/hasil-ternak` — Tambah produk hasil ternak baru.
- `PUT /api/v1/hasil-ternak/:id` — Edit produk atau ubah status posting (`isPosted`).
- `POST /api/v1/hasil-ternak/:id/stok` — Tambah atau kurangi stok (`tipe`: `tambah` | `kurangi`, `jumlah`, `keterangan`).
- `DELETE /api/v1/hasil-ternak/:id` — Hapus produk hasil ternak.

## 5. Operasional: Kesehatan, Pakan & Keuangan (`/api/v1/operasional`) *(Butuh Bearer Token)*
- `GET /api/v1/operasional?tipe=kesehatan|pakan|transaksi` — Mengambil data operasional dari MongoDB Atlas.
- `POST /api/v1/operasional` — Menyimpan catatan kesehatan, stok pakan, atau transaksi keuangan baru.
- `PUT /api/v1/operasional/:id` — Memperbarui data operasional (misal: ubah stok pakan atau edit transaksi).
- `DELETE /api/v1/operasional/:id` — Menghapus data operasional.

## 6. Pesanan Masuk (`/api/v1/pesanan`) *(Butuh Bearer Token)*
- `GET /api/v1/pesanan` — Daftar pesanan yang masuk dari Web Pembeli.
- `PUT /api/v1/pesanan/:id/status` — Ubah status pesanan (`Baru`, `Diproses`, `Selesai`, `Dibatalkan`). Status `Selesai` otomatis mengurangi stok atau menandai ternak Terjual.

## 7. API Publik Web Pembeli (`/api/v1/public`) *(Read-Only, Tanpa Login)*
- `GET /api/v1/public/livestock` — Katalog ternak yang memenuhi syarat (`isPosted: true`, `healthStatus: "sehat"`, `status: "active"`, `quantity > 0`).
- `GET /api/v1/public/livestock/:id` — Detail publik ternak yang layak jual.
- `GET /api/v1/public/hasil-ternak` — Katalog hasil ternak yang diposting dan `stok > 0`.
- `POST /api/v1/public/orders` — Membuat pesanan baru dari pembeli dengan validasi stok di server.
