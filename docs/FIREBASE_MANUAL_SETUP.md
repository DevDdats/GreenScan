# GreenScan - Firebase Manual Configuration Checklist

Daftar langkah manual yang **WAJIB** dilakukan oleh user sebelum dashboard dapat terhubung ke Firebase Realtime Database.

---

## ✅ Checklist Konfigurasi

### 1. ⚙️ Firebase Project Setup

**Status:** ⚠️ **BELUM DILAKUKAN**

**Langkah:**

1. Buka [Firebase Console](https://console.firebase.google.com/)
2. Buat project baru atau pilih existing project
3. Aktifkan Realtime Database:
   - Menu: Build → Realtime Database
   - Klik "Create Database"
   - Pilih region: `asia-southeast1` (recommended untuk Indonesia)
   - Start mode: "Test mode" (untuk development)

**Dokumentasi:** [Getting Started with Firebase](https://firebase.google.com/docs/database/web/start)

---

### 2. 🔐 Anonymous Authentication

**Status:** ⚠️ **BELUM DIAKTIFKAN**

**Mengapa Diperlukan:**
- ESP32 firmware menggunakan anonymous sign-in untuk menulis data
- Frontend juga menggunakan anonymous auth untuk membaca data
- Tanpa ini, Security Rules akan menolak akses (PERMISSION_DENIED)

**Langkah:**

1. Di Firebase Console, buka **Authentication**
2. Klik tab **Sign-in method**
3. Cari provider **Anonymous**
4. Klik dan toggle **Enable**
5. Klik **Save**

**Verifikasi:**
- Setelah dashboard berjalan, buka Authentication → Users
- Harus muncul user anonymous dengan UID

---

### 3. 🔒 Firebase Security Rules

**Status:** ⚠️ **PERLU DIKONFIGURASI**

**Rules untuk Development:**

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

**Langkah:**

1. Di Firebase Console, buka **Realtime Database**
2. Klik tab **Rules**
3. Paste rules di atas
4. Klik **Publish**

**Penjelasan:**
- `"auth != null"` = User harus authenticated (anonymous OK)
- Read & write hanya untuk authenticated users
- ESP32 dan frontend sama-sama bisa akses

**⚠️ WARNING:**
Jangan gunakan `.read: true, .write: true` di production!

---

### 4. 🔑 Environment Variables

**Status:** ⚠️ **BELUM DIISI**

**File:** `frontend/.env.local`

**Template:**

```env
# Firebase Configuration
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_DATABASE_URL=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=

# GreenScan Configuration
NEXT_PUBLIC_GREENSCAN_BIN_ID=BIN-001
```

**Cara Mendapatkan Credentials:**

1. Firebase Console → Project Settings (⚙️)
2. Scroll ke **Your apps**
3. Pilih Web App atau buat baru (ikon `</>`)
4. Copy nilai berikut:
   - **API Key** → `NEXT_PUBLIC_FIREBASE_API_KEY`
   - **Auth Domain** → `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
   - **Database URL** → `NEXT_PUBLIC_FIREBASE_DATABASE_URL`
   - **Project ID** → `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
   - **App ID** → `NEXT_PUBLIC_FIREBASE_APP_ID`

**Langkah:**

```bash
cd C:\Projects\GreenScan\frontend
copy .env.example .env.local
notepad .env.local
```

Isi dengan credentials Anda, lalu **restart dev server**.

**⚠️ PENTING:**
- File `.env.local` sudah ada di `.gitignore`
- **JANGAN** commit credential ke Git
- **JANGAN** share di chat/screenshot

---

### 5. 📊 Initial Database Data

**Status:** ⚠️ **DATABASE KOSONG**

**Struktur Path:**

```
/smart_trash/BIN-001
```

**Data Test:**

```json
{
  "id_tempat_sampah": "BIN-001",
  "kepenuhan_persen": 30,
  "gas_metana_ppm": 150,
  "status_alarm": false
}
```

**Langkah:**

1. Firebase Console → Realtime Database → Data tab
2. Hover pada root URL, klik **+** (Add child)
3. Name: `smart_trash`, klik Add
4. Hover pada `smart_trash`, klik **+**
5. Name: `BIN-001`, klik Add
6. Tambahkan 4 field di atas

**ATAU Import JSON:**

1. Hover pada `smart_trash`, klik menu (⋮)
2. Pilih **Import JSON**
3. Paste JSON di atas
4. Klik Import

---

### 6. 🧪 Testing Connection

**Status:** ⚠️ **BELUM DITEST**

**Langkah:**

1. Jalankan dev server:
   ```bash
   cd C:\Projects\GreenScan\frontend
   npm run dev
   ```

2. Buka `http://localhost:3000`

3. Verifikasi:
   - Status header: **TERHUBUNG** 🟢
   - Data ditampilkan: Kapasitas 30%, Gas 150 PPM
   - Console log (F12): "Firebase Auth: User authenticated"

4. Test realtime update:
   - Edit `kepenuhan_persen` di Firebase Console
   - Dashboard harus update **tanpa refresh**

**Troubleshooting:** Lihat `docs/FIREBASE_TESTING.md`

---

## 🚨 Common Issues

### Issue 1: "Firebase: No Firebase App"

**Penyebab:** Environment variables tidak terbaca

**Solusi:**
1. Pastikan file bernama `.env.local` (bukan `.env.local.txt`)
2. Variabel harus diawali `NEXT_PUBLIC_`
3. Restart dev server sepenuhnya

### Issue 2: "PERMISSION_DENIED"

**Penyebab:** Anonymous Auth belum diaktifkan atau Rules salah

**Solusi:**
1. Aktifkan Anonymous provider di Authentication
2. Publish Security Rules yang benar
3. Restart dashboard

### Issue 3: Dashboard Masih Mode SIMULASI

**Penyebab:** Credentials tidak valid atau Database URL salah

**Solusi:**
1. Verifikasi semua env variables terisi
2. Cek Database URL format:
   - Regional: `https://[PROJECT]-default-rtdb.[REGION].firebasedatabase.app`
   - US: `https://[PROJECT]-default-rtdb.firebaseio.com`
3. Restart dev server

---

## 📋 Final Checklist

Sebelum lanjut development, pastikan:

- [ ] Firebase Project dibuat
- [ ] Realtime Database aktif (region: asia-southeast1)
- [ ] Anonymous Authentication enabled
- [ ] Security Rules dipublish
- [ ] `.env.local` terisi lengkap dengan credentials valid
- [ ] Database memiliki data test di `/smart_trash/BIN-001`
- [ ] Dev server restarted setelah config
- [ ] Dashboard terbuka tanpa error
- [ ] Status: TERHUBUNG (hijau)
- [ ] Data test ditampilkan di dashboard
- [ ] Update di Firebase Console → Dashboard update realtime
- [ ] Console browser tidak ada error PERMISSION_DENIED

---

## 📚 Dokumentasi Terkait

- **Testing Guide:** `docs/FIREBASE_TESTING.md`
- **Setup Guide:** `frontend/FIREBASE_SETUP.md`
- **README:** `frontend/README.md`

---

## ⚠️ Security untuk Production

Sebelum deploy ke production:

1. **Ubah Security Rules** jadi lebih strict
2. **Jangan gunakan Test Mode**
3. **Setup Firebase App Check** untuk anti-abuse
4. **Rotasi API Keys** secara berkala
5. **Monitor Usage** di Firebase Console

---

**Last Updated:** December 2024  
**Status:** Waiting for Manual Configuration  
**Next Step:** Isi `.env.local` dan aktifkan Anonymous Auth
