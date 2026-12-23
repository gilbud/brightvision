# Layar informasi suku bunga dan kurs

## Coba di komputer
`npm install` lalu `npm run dev`. Tampilan: `/`  Admin: `/?admin`

## Database (Supabase, paket gratis)
1. Buat proyek di supabase.com, jalankan isi `supabase.sql` di SQL Editor.
2. Authentication: buat user admin (Add user), lalu MATIKAN "Allow new users to sign up".
   Wajib, karena semua user yang login bisa mengubah data.
3. Salin `.env.example` menjadi `.env`, isi Project URL dan anon key.

## Deploy (Cloudflare Pages, paket gratis)
Unggah proyek ke GitHub, buat proyek Pages dari repo itu.
Build command `npm run build`, output `dist`, isi kedua variabel VITE_ di Environment variables.

## Pasang di TV
- Tiap unit: `https://alamat-anda/?unit=kertonatan`
- Jika layar tidak bisa diputar dari pengaturan TV/box: tambahkan `&rotate=90` atau `&rotate=270`
- Letakkan logo resmi di `public/logo.png`
- Gunakan browser mode kiosk / layar penuh.
