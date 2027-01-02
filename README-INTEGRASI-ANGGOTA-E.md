# Integrasi Frontend Anggota E — Jabar EventGo

## Konfigurasi
1. Salin `.env.example` menjadi `.env` di folder frontend (sejajar dengan `package.json`).
2. Pastikan `VITE_API_URL=http://localhost:3000` sesuai alamat backend.
3. Jalankan backend NestJS terlebih dahulu.
4. Jalankan `npm install`, lalu `npm run dev`.

## Endpoint yang digunakan
- `GET /events/mine/dashboard` — daftar event milik penyelenggara dan ringkasan.
- `POST /events` — tambah event.
- `PATCH /events/:id` — ubah event.
- `DELETE /events/:id` — hapus event.

Request penyelenggara mengirim `Authorization: Bearer <token>` dari `localStorage` key `token`, sesuai implementasi `Login.jsx`.

## Catatan penting
- Field `harga` tidak dikirim. Semua event ditampilkan sebagai Gratis.
- `ownerId` tidak dikirim dari frontend; backend mengisinya dari pengguna terautentikasi.
- Backend saat ini menolak penghapusan event yang sudah memiliki pendaftar. Frontend akan menampilkan pesan error dari backend.
- File peserta/check-in lama untuk anggota lain tetap dipertahankan dan belum diintegrasikan ke API tiket.
- Penyimpanan poster dari file menggunakan data URL dalam kolom teks `poster`; untuk produksi sebaiknya gunakan layanan penyimpanan gambar dan simpan URL-nya.
- `GET /events/mine/dashboard` harus mengembalikan bentuk `{ ringkasan: {...}, events: [...] }`, sesuai `EventsService` yang dibagikan.
