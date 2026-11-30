# GreenScan - Firebase Integration Guide

## Daftar Isi
1. [Persyaratan](#persyaratan)
2. [Konfigurasi Firebase](#konfigurasi-firebase)
3. [Environment Variables](#environment-variables)
4. [Struktur Data Firebase](#struktur-data-firebase)
5. [Mode Operasi](#mode-operasi)
6. [Testing](#testing)

---

## Persyaratan

- Firebase Project dengan Realtime Database sudah aktif
- ESP32 sudah dikonfigurasi untuk mengirim data ke Firebase
- Node.js 18+ dan npm

---

## Konfigurasi Firebase

### 1. Buat Firebase Project

1. Buka [Firebase Console](https://console.firebase.google.com/)
2. Klik **Add Project** atau pilih project yang sudah ada
3. Aktifkan **Realtime Database** di menu Build > Realtime Database
4. Pilih region yang sesuai (misalnya: `asia-southeast1`)
5. Set security rules sesuai kebutuhan

### 2. Dapatkan Firebase Configuration

1. Di Firebase Console, buka **Project Settings** (ikon gear)
2. Scroll ke bagian **Your apps**
3. Pilih atau buat Web App (ikon `</>`
4. Copy konfigurasi Firebase:
   - API Key
   - Auth Domain
   - Database URL
   - Project ID
   - App ID

### 3. Setup Environment Variables

Buat file `.env.local` di root folder `frontend/`:

```bash
cp .env.example .env.local
```

Edit `.env.local` dan isi dengan credentials Firebase Anda:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_DATABASE_URL=https://your-project.firebaseio.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_APP_ID=1:1234567890:web:abcdefghijklmnop

# ID tempat sampah yang akan dimonitor
NEXT_PUBLIC_GREENSCAN_BIN_ID=BIN-001
```

**PENTING:** Jangan commit file `.env.local` ke Git! File ini sudah masuk .gitignore.

---

## Struktur Data Firebase

Dashboard mengambil data dari path:

```
/smart_trash/{BIN_ID}
```

Contoh: `/smart_trash/BIN-001`

### Format Data yang Diharapkan

```json
{
  "id_tempat_sampah": "BIN-001",
  "kepenuhan_persen": 75,
  "gas_metana_ppm": 480,
  "status_alarm": false,
  "mode": "WARNING"
}
```

### Field Descriptions

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `id_tempat_sampah` | string | Ya | ID unik tempat sampah (harus sesuai dengan `NEXT_PUBLIC_GREENSCAN_BIN_ID`) |
| `kepenuhan_persen` | number | Ya | Persentase kepenuhan tong (0-100) |
| `gas_metana_ppm` | number \| null | Ya | Konsentrasi gas metana dalam PPM |
| `status_alarm` | boolean | Ya | Status alarm (true/false) |
| `mode` | string | Opsional | Mode sistem: "SAFE", "WARNING", atau "DANGER" |

**Catatan:** Field `mode` bersifat opsional. Jika tidak ada, sistem akan menggunakan "SAFE" sebagai default.

---

## Mode Operasi

Dashboard GreenScan mendukung dua mode operasi:

### 1. Mode DEMO (Simulasi)

Digunakan ketika:
- Firebase credentials belum dikonfigurasi
- File `.env.local` tidak ada atau kosong
- Untuk testing tampilan tanpa perangkat fisik

**Fitur:**
- Data simulasi dengan 3 kondisi: SAFE, WARNING, DANGER
- Tombol simulasi aktif
- Indikator: "SIMULASI • Bukan data perangkat"

### 2. Mode FIREBASE (Realtime)

Digunakan ketika:
- Firebase credentials sudah dikonfigurasi dengan benar
- Koneksi ke Firebase berhasil

**Fitur:**
- Data realtime dari perangkat ESP32
- Update otomatis setiap 5 detik (sesuai interval ESP32)
- Tombol simulasi dinonaktifkan
- Indikator status koneksi:
  - **TERHUBUNG**: Data berhasil diterima
  - **TIDAK TERHUBUNG**: Koneksi Firebase error
  - **TIDAK ADA DATA**: Firebase terhubung tapi belum ada data di path yang ditentukan

---

## Testing

### 1. Jalankan Development Server

```bash
npm run dev
```

Buka browser di `http://localhost:3000`

### 2. Test Mode Demo

Hapus atau kosongkan file `.env.local`, kemudian restart dev server.

Dashboard akan menggunakan mode simulasi.

### 3. Test Firebase Connection

Pastikan `.env.local` terisi dengan credentials yang valid.

Restart dev server dan cek:
- Status koneksi di header (ikon WiFi)
- Data yang ditampilkan berubah sesuai data di Firebase
- Console browser untuk log koneksi

### 4. Test dengan Data Dummy

Jika ESP32 belum siap, Anda bisa memasukkan data dummy ke Firebase secara manual:

1. Buka Firebase Console > Realtime Database
2. Navigasi ke path `/smart_trash/BIN-001`
3. Tambahkan data JSON seperti contoh di atas
4. Dashboard akan langsung update

---

## Security Rules

Untuk penggunaan production, set Firebase Realtime Database Rules dengan benar.

**Contoh rules untuk read-only (frontend):**

```json
{
  "rules": {
    "smart_trash": {
      "$binId": {
        ".read": true,
        ".write": false
      }
    }
  }
}
```

**Catatan:** `.write` di-set `false` karena frontend hanya membaca data. ESP32 menggunakan Firebase Admin SDK dengan service account untuk menulis data.

**Jangan gunakan `.read: true, .write: true` di production!**

---

## Troubleshooting

### Dashboard masih mode DEMO padahal sudah setting .env.local

- Pastikan nama variabel dimulai dengan `NEXT_PUBLIC_`
- Restart development server setelah mengubah `.env.local`
- Cek console browser untuk error Firebase

### Status "TIDAK ADA DATA"

- Cek path di Firebase: `/smart_trash/BIN-001`
- Pastikan ESP32 sudah mengirim data
- Pastikan `NEXT_PUBLIC_GREENSCAN_BIN_ID` sesuai dengan data di Firebase

### Status "TIDAK TERHUBUNG"

- Cek credentials Firebase di `.env.local`
- Pastikan Database URL benar (format: `https://xxx.firebaseio.com`)
- Cek Firebase Security Rules

### Error: "Firebase not configured"

- Pastikan semua environment variables terisi
- Minimal harus ada: `NEXT_PUBLIC_FIREBASE_API_KEY` dan `NEXT_PUBLIC_FIREBASE_DATABASE_URL`

---

## Kontak

Jika ada pertanyaan teknis, hubungi tim development GreenScan.
