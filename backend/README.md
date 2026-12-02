# GreenScan Backend

Express.js backend untuk menerima data telemetri dari ESP32 dan menyimpannya ke Firebase Realtime Database.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

3. Configure `.env`:
```env
PORT=3001
NODE_ENV=development

DEVICE_ID=BIN-001
DEVICE_API_KEY=your_secure_token_here

FIREBASE_PROJECT_ID=your-project-id
FIREBASE_DATABASE_URL=https://your-project-default-rtdb.firebaseio.com
GOOGLE_APPLICATION_CREDENTIALS=./secrets/firebase-service-account.json
```

4. Place Firebase service account JSON file:
```
backend/secrets/firebase-service-account.json
```

## Development

```bash
npm run dev
```

## Production

```bash
npm run build
npm start
```

## API Endpoints

### GET /health
Health check endpoint.

**Response:**
```json
{
  "success": true,
  "message": "GreenScan Backend is running"
}
```

### POST /api/v1/telemetry
Receive sensor data from ESP32.

**Headers:**
```
x-device-token: YOUR_DEVICE_API_KEY
```

**Body:**
```json
{
  "id_tempat_sampah": "BIN-001",
  "kepenuhan_persen": 50,
  "gas_metana_ppm": 300,
  "status_alarm": false
}
```

**Response (Success):**
```json
{
  "success": true,
  "message": "Telemetry data received and saved",
  "data": {
    "bin_id": "BIN-001",
    "capacity": 50,
    "gas": 300,
    "alarm": false
  }
}
```
