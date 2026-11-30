# GreenScan - Firebase Realtime Database Testing Guide

Panduan lengkap untuk menguji koneksi Firebase Realtime Database dengan dashboard GreenScan.

---

## 📋 Daftar Isi

1. [Persiapan Firebase Project](#1-persiapan-firebase-project)
2. [Konfigurasi Environment Variables](#2-konfigurasi-environment-variables)
3. [Aktivasi Anonymous Authentication](#3-aktivasi-anonymous-authentication)
4. [Setup Firebase Security Rules](#4-setup-firebase-security-rules)
5. [Memasukkan Data Test](#5-memasukkan-data-test)
6. [Testing Mode Firebase](#6-testing-mode-firebase)
7. [Testing Realtime Update](#7-testing-realtime-update)
8. [Testing Error Scenarios](#8-testing-error-scenarios)
9. [Troubleshooting](#9-troubleshooting)

---

## 1. Persiapan Firebase Project

### A. Buat Firebase Project

1. Buka [Firebase Console](https://console.firebase.google.com/)
2. Klik **Add project** atau pilih project yang sudah ada
3. Ikuti wizard untuk membuat project
4. Tunggu hingga project siap

### B. Aktifkan Realtime Database

1. Di Firebase Console, buka menu **Build** → **Realtime Database**
2. Klik **Create Database**
3. Pilih lokasi database (contoh: `asia-southeast1`)
4. Pilih mode **Start in test mode** (untuk development)
5. Klik **Enable**

**PENTING:** Test mode hanya untuk development. Ubah Security Rules untuk production.

### C. Dapatkan Firebase Configuration

1. Di Firebase Console, klik ikon **Settings** (⚙️) → **Project settings**
2. Scroll ke bagian **Your apps**
3. Jika belum ada Web App:
   - Klik ikon `</>` (Web)
   - Registrasi app dengan nama (contoh: "GreenScan Web")
   - **Jangan** centang Firebase Hosting
   - Klik **Register app**
4. Copy configuration values:
   - API Key
   - Auth Domain
   - Database URL
   - Project ID
   - App ID

---

## 2. Konfigurasi Environment Variables

### A. Buat File `.env.local`

Di folder `frontend/`, buat file `.env.local`:

```bash
cd C:\Projects\GreenScan\frontend
copy .env.example .env.local
```

### B. Isi Environment Variables

Edit `.env.local` dengan credentials dari Firebase Console:

```env
# Firebase Configuration
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_DATABASE_URL=https://your-project-default-rtdb.asia-southeast1.firebasedatabase.app
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_APP_ID=1:1234567890:web:abcdefghijklmnop

# GreenScan Configuration
NEXT_PUBLIC_GREENSCAN_BIN_ID=BIN-001
```

**Format Database URL:**
- Regional: `https://[PROJECT-ID]-default-rtdb.[REGION].firebasedatabase.app`
- US Central: `https://[PROJECT-ID]-default-rtdb.firebaseio.com`

**PENTING:**
- File `.env.local` TIDAK akan di-commit ke Git (sudah ada di `.gitignore`)
- Jangan share credentials di chat, dokumentasi, atau screenshot

### C. Restart Development Server

Setelah mengisi `.env.local`:

```bash
npm run dev
```

Buka `http://localhost:3000`

---

## 3. Aktivasi Anonymous Authentication

Frontend GreenScan menggunakan **Anonymous Authentication** untuk kompatibilitas dengan ESP32 firmware.

### A. Aktifkan Anonymous Sign-In

1. Di Firebase Console, buka **Build** → **Authentication**
2. Klik tab **Sign-in method**
3. Klik **Anonymous**
4. Toggle **Enable**
5. Klik **Save**

### B. Verifikasi Authentication

Setelah mengaktifkan:

1. Buka dashboard di browser
2. Buka **Developer Tools** (F12)
3. Lihat tab **Console**
4. Harus muncul log: `Firebase Auth: Signing in anonymously...`
5. Lalu: `Firebase Auth: User authenticated [UID]`

Jika tidak muncul error, authentication berhasil.

---

## 4. Setup Firebase Security Rules

### A. Rules untuk Development (Authenticated Read)

Gunakan rules berikut untuk development:

```json
{
  "rules": {
    "smart_trash": {
      "$binId": {
        ".read": "auth != null",
        ".write": "auth != null"
      }
    }
  }
}
```

**Penjelasan:**
- `.read: "auth != null"` → User harus authenticated (termasuk anonymous)
- `.write: "auth != null"` → ESP32 (dengan anonymous auth) bisa write

### B. Apply Rules

1. Di Firebase Console, buka **Realtime Database**
2. Klik tab **Rules**
3. Paste rules di atas
4. Klik **Publish**

### C. Rules untuk Production (Nanti)

Untuk production, gunakan rules lebih strict:

```json
{
  "rules": {
    "smart_trash": {
      "$binId": {
        ".read": "auth != null",
        ".write": "auth.uid == 'ESP32_UID' || auth.token.admin == true"
      }
    }
  }
}
```

**Note:** Rules production membutuhkan konfigurasi tambahan untuk ESP32 UID.

---

## 5. Memasukkan Data Test

### A. Buka Realtime Database Console

1. Di Firebase Console, buka **Realtime Database**
2. Pastikan Anda di tab **Data**
3. Lihat struktur database (awalnya kosong atau hanya root)

### B. Buat Struktur Data

**Path yang digunakan:**
```
/smart_trash/BIN-001
```

**Cara membuat:**

1. Hover pada root database URL
2. Klik ikon **+** (Add child)
3. Name: `smart_trash`
4. Value: (kosongkan, akan isi child)
5. Klik **Add**

6. Hover pada `smart_trash`, klik **+**
7. Name: `BIN-001`
8. Value: (kosongkan)
9. Klik **Add**

### C. Tambahkan Field Data

Pada node `BIN-001`, tambahkan field berikut:

#### **Field 1: id_tempat_sampah**
- Name: `id_tempat_sampah`
- Value: `BIN-001` (string)

#### **Field 2: kepenuhan_persen**
- Name: `kepenuhan_persen`
- Value: `30` (number)

#### **Field 3: gas_metana_ppm**
- Name: `gas_metana_ppm`
- Value: `150` (number)

#### **Field 4: status_alarm**
- Name: `status_alarm`
- Value: `false` (boolean)

### D. Hasil Akhir JSON

Struktur database harus seperti ini:

```json
{
  "smart_trash": {
    "BIN-001": {
      "id_tempat_sampah": "BIN-001",
      "kepenuhan_persen": 30,
      "gas_metana_ppm": 150,
      "status_alarm": false
    }
  }
}
```

**ATAU** bisa langsung import JSON:

1. Hover pada `smart_trash`, klik icon menu (⋮)
2. Pilih **Import JSON**
3. Paste JSON berikut:

```json
{
  "BIN-001": {
    "id_tempat_sampah": "BIN-001",
    "kepenuhan_persen": 30,
    "gas_metana_ppm": 150,
    "status_alarm": false
  }
}
```

4. Klik **Import**

---

## 6. Testing Mode Firebase

### A. Verifikasi Status Koneksi

Setelah data dimasukkan:

1. Buka dashboard di `http://localhost:3000`
2. Lihat header bagian kanan atas
3. Status harus berubah dari **SIMULASI** menjadi **TERHUBUNG**
4. Indikator WiFi harus hijau (🟢)

**Jika masih SIMULASI:**
- Cek `.env.local` sudah terisi
- Restart dev server
- Clear browser cache (Ctrl+Shift+R)

### B. Verifikasi Data Ditampilkan

Dashboard harus menampilkan:

- **Kapasitas:** 30%
- **Gas Metana:** 150 PPM
- **Status:** AMAN (hijau)

**Jika data tidak muncul:**
- Buka Console (F12) untuk lihat error
- Cek path database: `/smart_trash/BIN-001`
- Verifikasi Anonymous Auth aktif

### C. Mode Simulasi Disabled

Ketika Firebase aktif:
- Tombol simulasi (🟢🟡🔴) harus **disabled** (abu-abu)
- Tooltip menunjukkan: "Mode simulasi tidak tersedia saat menggunakan data Firebase"

---

## 7. Testing Realtime Update

### A. Test Update Kapasitas

1. Buka Firebase Console → Realtime Database
2. Navigasi ke `/smart_trash/BIN-001/kepenuhan_persen`
3. Double-click nilai `30`
4. Ubah menjadi `75`
5. Tekan Enter

**Expected Result:**
- Dashboard **langsung update** tanpa refresh
- Kapasitas berubah jadi 75%
- Status berubah jadi **WASPADA** (kuning)
- Bar chart terisi 75%

### B. Test Update Gas Metana

1. Navigasi ke `/smart_trash/BIN-001/gas_metana_ppm`
2. Ubah dari `150` menjadi `850`
3. Tekan Enter

**Expected Result:**
- Dashboard update realtime
- Gas Metana: 850 PPM
- Indikator gas berubah jadi **TINGGI**
- Warna berubah sesuai threshold

### C. Test Mode DANGER

Update beberapa field sekaligus untuk kondisi bahaya:

```json
{
  "id_tempat_sampah": "BIN-001",
  "kepenuhan_persen": 96,
  "gas_metana_ppm": 920,
  "status_alarm": true
}
```

**Expected Result:**
- Status: **BAHAYA** (merah 🔴)
- Semua card berubah border merah
- Alert banner merah
- Status alarm: true

### D. Test Kembali ke SAFE

Reset ke kondisi aman:

```json
{
  "id_tempat_sampah": "BIN-001",
  "kepenuhan_persen": 25,
  "gas_metana_ppm": 120,
  "status_alarm": false
}
```

**Expected Result:**
- Status: **AMAN** (hijau 🟢)
- Dashboard kembali hijau
- Tombol reset

---

## 8. Testing Error Scenarios

### A. Test Database Kosong (NO_DATA)

1. Di Firebase Console, **hapus semua field** di `/smart_trash/BIN-001`
2. ATAU hapus node `BIN-001` seluruhnya

**Expected Result:**
- Status: **TIDAK ADA DATA** (🟡)
- Label: "TIDAK ADA DATA • Perangkat belum mengirim data"
- Dashboard fallback ke data SAFE
- Tidak ada error crash

### B. Test Koneksi Terputus (DISCONNECTED)

**Simulasi 1: Invalid Credentials**

1. Edit `.env.local`
2. Ubah `NEXT_PUBLIC_FIREBASE_API_KEY` jadi random string
3. Restart dev server

**Expected Result:**
- Status: **TIDAK TERHUBUNG** (🔴)
- Label: "TIDAK TERHUBUNG • Koneksi terputus"
- Console menampilkan error Firebase

**Simulasi 2: Network Offline**

1. Buka Dev Tools (F12) → Network tab
2. Set throttling ke **Offline**
3. Refresh page

**Expected Result:**
- Status: DISCONNECTED setelah timeout
- Dashboard tetap responsive (tidak freeze)

### C. Test Field `mode` Opsional

Tambahkan field `mode` manual:

```json
{
  "id_tempat_sampah": "BIN-001",
  "kepenuhan_persen": 60,
  "gas_metana_ppm": 400,
  "status_alarm": false,
  "mode": "WARNING"
}
```

**Expected Result:**
- Dashboard menggunakan mode `WARNING` dari database
- Status: **WASPADA** (🟡)
- Warna kuning/amber

**Tanpa field `mode`:**
- Dashboard fallback ke mode `SAFE`
- Tidak ada error

---

## 9. Troubleshooting

### ❌ Error: "Cannot read properties of null"

**Penyebab:** Firebase belum terinisialisasi

**Solusi:**
1. Cek `.env.local` terisi lengkap
2. Restart dev server
3. Verifikasi Database URL format benar

### ❌ Error: "PERMISSION_DENIED"

**Penyebab:** Security Rules menolak akses

**Solusi:**
1. Cek Anonymous Auth sudah aktif
2. Verifikasi Security Rules: `"auth != null"`
3. Lihat tab Authentication → Users, harus ada user anonymous

### ❌ Dashboard Masih Mode SIMULASI

**Penyebab:** Environment variables tidak terbaca

**Solusi:**
1. Pastikan file bernama `.env.local` (bukan `.env.local.txt`)
2. Pastikan variabel diawali `NEXT_PUBLIC_`
3. Restart dev server: Ctrl+C, lalu `npm run dev`
4. Hard refresh browser: Ctrl+Shift+R

### ❌ Data Tidak Update Realtime

**Penyebab:** Listener tidak terpasang

**Solusi:**
1. Buka Console (F12), cari error Firebase
2. Cek path database benar: `/smart_trash/BIN-001`
3. Verifikasi `NEXT_PUBLIC_GREENSCAN_BIN_ID` di `.env.local`

### ❌ Error: "auth/operation-not-allowed"

**Penyebab:** Anonymous Authentication belum diaktifkan

**Solusi:**
1. Firebase Console → Authentication → Sign-in method
2. Enable **Anonymous**
3. Refresh dashboard

### ❌ Console Warning: "Firebase: No Firebase App"

**Penyebab:** Duplikasi inisialisasi atau race condition

**Solusi:**
1. Sudah ditangani di code (cek `getApps().length`)
2. Jika masih muncul, clear browser cache
3. Restart dev server

---

## 🎯 Checklist Testing

Gunakan checklist ini untuk memastikan semua berfungsi:

### Setup Phase
- [ ] Firebase Project dibuat
- [ ] Realtime Database aktif
- [ ] Anonymous Authentication enabled
- [ ] Security Rules dipublish
- [ ] `.env.local` terisi lengkap
- [ ] Dev server restarted

### Connection Phase
- [ ] Dashboard terbuka tanpa error
- [ ] Status: TERHUBUNG (🟢)
- [ ] Console log auth success
- [ ] Data awal ditampilkan

### Realtime Update Phase
- [ ] Update `kepenuhan_persen` → Dashboard update
- [ ] Update `gas_metana_ppm` → Dashboard update
- [ ] Update status SAFE → WARNING → Dashboard berubah
- [ ] Update status WARNING → DANGER → Dashboard berubah
- [ ] Tidak perlu refresh page

### Error Handling Phase
- [ ] Hapus data → Status NO_DATA
- [ ] Invalid credentials → Status DISCONNECTED
- [ ] Network offline → Graceful degradation
- [ ] Field `mode` opsional berfungsi

### UI/UX Phase
- [ ] Tombol simulasi disabled (Firebase mode)
- [ ] Indikator WiFi warna sesuai status
- [ ] Transisi animasi smooth
- [ ] Tidak ada flash/jank saat update

---

## 📊 Contoh Skenario Testing

### Skenario 1: Tong Hampir Penuh

```json
{
  "id_tempat_sampah": "BIN-001",
  "kepenuhan_persen": 85,
  "gas_metana_ppm": 300,
  "status_alarm": false,
  "mode": "WARNING"
}
```

**Expected:**
- Status: WASPADA 🟡
- Kapasitas: 85%
- Gas: 300 PPM
- Warna: Kuning/Amber

### Skenario 2: Gas Tinggi

```json
{
  "id_tempat_sampah": "BIN-001",
  "kepenuhan_persen": 50,
  "gas_metana_ppm": 950,
  "status_alarm": true,
  "mode": "DANGER"
}
```

**Expected:**
- Status: BAHAYA 🔴
- Gas: 950 PPM (Tinggi)
- Alarm: true
- Warna: Merah

### Skenario 3: Kondisi Normal

```json
{
  "id_tempat_sampah": "BIN-001",
  "kepenuhan_persen": 20,
  "gas_metana_ppm": 100,
  "status_alarm": false
}
```

**Expected:**
- Status: AMAN 🟢
- Mode fallback: SAFE
- Semua indikator hijau

---

## 🔐 Security Notes

**Untuk Production:**

1. **Ubah Security Rules** jadi lebih strict
2. **Jangan gunakan Test Mode** di production
3. **Rotasi API Keys** secara berkala
4. **Monitor Firebase Usage** untuk anomali
5. **Setup Firebase App Check** untuk anti-abuse

**Rules Production Example:**

```json
{
  "rules": {
    "smart_trash": {
      "$binId": {
        ".read": "auth != null",
        ".write": "auth.uid == 'DEVICE_UID'"
      }
    }
  }
}
```

---

## 📞 Support

Jika menemui masalah yang tidak tercantum:

1. Cek Firebase Console → Usage tab untuk quota
2. Lihat Firebase Console → Authentication → Users
3. Export database JSON untuk debugging
4. Screenshot error di Console browser

---

**Last Updated:** December 2024  
**Version:** 1.0.0  
**Project:** GreenScan IoT Dashboard
