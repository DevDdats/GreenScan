# GreenScan Frontend

Dashboard monitoring untuk sistem tempat sampah pintar berbasis IoT dengan ESP32.

## 🚀 Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **Database**: Firebase Realtime Database
- **IoT Device**: ESP32 dengan sensor HC-SR04 dan MQ-4

---

## 📁 Struktur Project

```
frontend/
├── app/
│   ├── layout.tsx          # Root layout
│   ├── page.tsx            # Dashboard utama
│   └── globals.css         # Global styles
│
├── components/
│   ├── Header.tsx          # Header dengan status koneksi
│   ├── StatusOverview.tsx  # Banner status keseluruhan
│   ├── CapacityCard.tsx    # Card kapasitas tong sampah
│   ├── GasCard.tsx         # Card sensor gas metana
│   ├── InformationPanel.tsx# Panel informasi
│   └── SimulationPanel.tsx # Panel simulasi (demo mode)
│
├── lib/
│   └── firebase/
│       ├── client.ts       # Konfigurasi Firebase
│       └── greenscan.ts    # Fungsi untuk data sensor
│
├── types/
│   └── sensor.ts           # TypeScript interfaces
│
├── .env.example            # Template environment variables
├── .env.local              # Environment variables (tidak di-commit)
├── FIREBASE_SETUP.md       # Panduan integrasi Firebase
└── package.json
```

---

## 🔧 Installation

### 1. Install Dependencies

```bash
npm install
```

### 2. Setup Environment Variables

```bash
cp .env.example .env.local
```

Edit `.env.local` dan isi dengan credentials Firebase Anda:

```env
NEXT_PUBLIC_FIREBASE_API_KEY=your-api-key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_DATABASE_URL=https://your-project.firebaseio.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your-project-id
NEXT_PUBLIC_FIREBASE_APP_ID=your-app-id
NEXT_PUBLIC_GREENSCAN_BIN_ID=BIN-001
```

**Lihat [FIREBASE_SETUP.md](./FIREBASE_SETUP.md) untuk panduan lengkap.**

### 3. Jalankan Development Server

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000)

---

## 📊 Fitur

### Mode Operasi

1. **DEMO Mode**
   - Simulasi data tanpa Firebase
   - 3 kondisi: SAFE, WARNING, DANGER
   - Untuk testing UI/UX

2. **FIREBASE Mode**
   - Realtime data dari ESP32
   - Auto-update setiap 5 detik
   - Indikator status koneksi

### Dashboard

- **Status Overview**: Banner kondisi tong sampah
- **Kapasitas Tong**: Visualisasi kepenuhan tong (%)
- **Gas Metana**: Monitor konsentrasi CH4 (PPM)
- **Informasi**: Penjelasan sensor dan pengukuran
- **Simulasi**: Testing perubahan kondisi (DEMO mode only)

### Status Koneksi

- 🟢 **TERHUBUNG**: Data realtime dari perangkat
- 🔴 **TIDAK TERHUBUNG**: Koneksi Firebase error
- 🟡 **TIDAK ADA DATA**: Firebase OK, tapi perangkat belum kirim data
- ⚪ **SIMULASI**: Mode demo (tanpa Firebase)

---

## 🧪 Testing

### Lint

```bash
npm run lint
```

### TypeScript Check

```bash
npx tsc --noEmit
```

### Build Production

```bash
npm run build
```

### Preview Production Build

```bash
npm run build
npm start
```

---

## 🌐 Firebase Integration

Dashboard terhubung ke Firebase Realtime Database pada path:

```
/smart_trash/{BIN_ID}
```

### Format Data dari ESP32

```json
{
  "id_tempat_sampah": "BIN-001",
  "kepenuhan_persen": 75,
  "gas_metana_ppm": 480,
  "status_alarm": false,
  "mode": "WARNING"
}
```

### Listener Realtime

Dashboard menggunakan `onValue()` listener untuk auto-update tanpa refresh halaman.

**Dokumentasi lengkap**: [FIREBASE_SETUP.md](./FIREBASE_SETUP.md)

---

## 🔐 Security

- ⚠️ **Jangan commit** file `.env.local`
- ⚠️ **Jangan simpan** service account JSON di frontend
- ✅ **Gunakan** Firebase Security Rules yang proper
- ✅ **Frontend hanya read**, ESP32 pakai Admin SDK untuk write

---

## 📱 Responsive Design

Dashboard responsif untuk:
- Desktop (1024px+)
- Tablet (768px - 1023px)
- Mobile (< 768px)

---

## 🛠️ Development

### Component-Based Architecture

Setiap bagian dashboard dipecah menjadi komponen reusable:

```tsx
// Contoh penggunaan
<CapacityCard
  mode="WARNING"
  capacity={75}
  status="WASPADA"
  title="Tong Hampir Penuh"
  description="Sisa kapasitas semakin sedikit..."
/>
```

### Type Safety

Semua data menggunakan TypeScript interfaces:

```typescript
interface SensorData {
  capacityPercent: number;
  methanePpm: number | null;
  distanceCm: number | null;
  mode: SensorMode;
  updatedAt: string;
}
```

---

## 📚 Learn More

- [Next.js Documentation](https://nextjs.org/docs)
- [Firebase Realtime Database](https://firebase.google.com/docs/database)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [TypeScript](https://www.typescriptlang.org/docs/)

---

## 🤝 Contributing

Hubungi tim development GreenScan untuk kontribusi.

---

## 📄 License

GreenScan © 2024
