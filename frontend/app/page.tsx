"use client";

import { useState, useEffect, useMemo } from "react";
import { User } from "firebase/auth";
import {
  SensorData,
  ConnectionStatus,
  DataSource,
} from "@/types/sensor";
import { isFirebaseConfigured, onAuthStateChange, signOut } from "@/lib/firebase/client";
import { subscribeToSensorData } from "@/lib/firebase/greenscan";

import LoginPage from "@/components/LoginPage";
import Header from "@/components/Header";
import StatusOverview from "@/components/StatusOverview";
import CapacityCard from "@/components/CapacityCard";
import GasCard from "@/components/GasCard";
import InformationPanel from "@/components/InformationPanel";
import SimulationPanel from "@/components/SimulationPanel";

// Data simulasi untuk mode demo (3 mode saja, tidak termasuk UNKNOWN)
type SimulationMode = "SAFE" | "WARNING" | "DANGER";
const simulationData: Record<SimulationMode, SensorData> = {
  SAFE: {
    capacityPercent: 30,
    methanePpm: 140,
    distanceCm: null,
    mode: "SAFE",
    updatedAt: new Date().toISOString(),
  },
  WARNING: {
    capacityPercent: 75,
    methanePpm: 480,
    distanceCm: null,
    mode: "WARNING",
    updatedAt: new Date().toISOString(),
  },
  DANGER: {
    capacityPercent: 96,
    methanePpm: 920,
    distanceCm: null,
    mode: "DANGER",
    updatedAt: new Date().toISOString(),
  },
};

// Metadata untuk setiap mode
const modeMetadata = {
  SAFE: {
    title: "KONDISI AMAN",
    status: "AMAN",
    description: "Tong sampah dalam keadaan baik dan siap digunakan.",
    capacityTitle: "Masih Muat Banyak",
    capacityDescription:
      "Kapasitas tong masih cukup untuk menampung sampah.",
    gasStatus: "NORMAL",
    gasTitle: "Kadar Metana Normal",
    gasDescription: "Indikator gas metana masih dalam kondisi normal.",
  },
  WARNING: {
    title: "KONDISI WASPADA",
    status: "WASPADA",
    description: "Tong sampah mulai penuh atau kadar gas metana meningkat.",
    capacityTitle: "Tong Hampir Penuh",
    capacityDescription:
      "Sisa kapasitas semakin sedikit. Petugas perlu bersiap.",
    gasStatus: "MENINGKAT",
    gasTitle: "Gas Metana Meningkat",
    gasDescription:
      "Indikator gas meningkat. Perlu dilakukan pengecekan.",
  },
  DANGER: {
    title: "KONDISI BAHAYA",
    status: "BAHAYA",
    description:
      "Tong sampah penuh atau kadar gas metana mencapai batas bahaya.",
    capacityTitle: "Tong Sudah Penuh",
    capacityDescription: "Segera lakukan pengangkutan sampah.",
    gasStatus: "TINGGI",
    gasTitle: "Gas Metana Tinggi",
    gasDescription:
      "Indikator gas mencapai kondisi bahaya. Segera lakukan pemeriksaan.",
  },
  UNKNOWN: {
    title: "MODE BELUM TERSEDIA",
    status: "NETRAL",
    description:
      "Perangkat belum mengirimkan status mode. Data sensor tetap ditampilkan.",
    capacityTitle: "Data Kapasitas",
    capacityDescription:
      "Ambang kapasitas belum dikonfigurasi. Nilai sensor ditampilkan apa adanya.",
    gasStatus: "DATA MENTAH",
    gasTitle: "Data Gas Metana",
    gasDescription:
      "Ambang gas metana belum dikalibrasi. Nilai sensor ditampilkan apa adanya.",
  },
};

export default function Home() {
  // Tentukan data source berdasarkan konfigurasi Firebase
  const firebaseConfigured = useMemo(() => isFirebaseConfigured(), []);
  const initialDataSource: DataSource = firebaseConfigured ? "FIREBASE" : "DEMO";

  // Auth state - initialize based on Firebase config
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(firebaseConfigured);

  // Data state
  const [dataSource] = useState<DataSource>(initialDataSource);
  const [connectionStatus, setConnectionStatus] =
    useState<ConnectionStatus>(initialDataSource === "DEMO" ? "DEMO" : "DISCONNECTED");
  const [firebaseSensorData, setFirebaseSensorData] = useState<SensorData | null>(null);
  const [simulationMode, setSimulationMode] = useState<SimulationMode>("SAFE");

  // Setup auth state listener
  useEffect(() => {
    if (!firebaseConfigured) {
      return;
    }

    console.log("[Page] Setting up auth state listener");

    const unsubscribe = onAuthStateChange((currentUser) => {
      console.log("[Page] Auth state changed:", {
        authenticated: !!currentUser,
        uid: currentUser?.uid,
        email: currentUser?.email,
      });
      setUser(currentUser);
      setAuthLoading(false);
    });

    return () => {
      console.log("[Page] Cleaning up auth state listener");
      unsubscribe();
    };
  }, [firebaseConfigured]);

  // Setup Firebase connection saat komponen dimount dan user sudah login
  useEffect(() => {
    // Cek apakah Firebase sudah dikonfigurasi dan user sudah login
    if (!firebaseConfigured || !user) {
      console.log("[Page] Firebase subscription skipped:", {
        firebaseConfigured,
        userAuthenticated: !!user,
        userUid: user?.uid || "N/A"
      });
      return;
    }

    // Jika Firebase dikonfigurasi dan user sudah login, subscribe ke data
    console.log("[Page] Initializing Firebase subscription for user:", {
      uid: user.uid,
      email: user.email,
      displayName: user.displayName
    });

    const unsubscribe = subscribeToSensorData(
      (data) => {
        console.log("🔥 [Page] Firebase data callback triggered:", data);
        setFirebaseSensorData(data);
      },
      (status) => {
        console.log("📡 [Page] Firebase status callback triggered:", status);
        setConnectionStatus(status);
      }
    );

    // Cleanup listener saat komponen unmount atau user logout
    return () => {
      console.log("[Page] Cleaning up Firebase subscription");
      unsubscribe();
    };
  }, [firebaseConfigured, user]);

  // Handle logout
  const handleLogout = async () => {
    try {
      await signOut();
      setUser(null);
      setFirebaseSensorData(null);
      setConnectionStatus("DISCONNECTED");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  // Tentukan data yang akan ditampilkan
  const sensorData = useMemo(() => {
    if (dataSource === "FIREBASE" && firebaseSensorData) {
      console.log("📱 [Page] Using Firebase data:", firebaseSensorData);
      return firebaseSensorData;
    }
    // Fallback ke simulasi
    console.log("🎮 [Page] Using simulation data:", simulationMode);
    return simulationData[simulationMode];
  }, [dataSource, firebaseSensorData, simulationMode]);

  // Gunakan data aktual dengan fallback yang aman
  const currentMode = sensorData.mode;
  
  // Pastikan metadata tersedia dengan fallback ke UNKNOWN jika tidak ditemukan
  const metadata = modeMetadata[currentMode] || modeMetadata.UNKNOWN;
  
  // Log untuk debugging
  useEffect(() => {
    console.log("🎨 [Page] Current display state:", {
      mode: currentMode,
      capacity: sensorData.capacityPercent,
      gas: sensorData.methanePpm,
      dataSource,
      hasFirebaseData: !!firebaseSensorData,
      metadataTitle: metadata.title
    });
  }, [currentMode, sensorData, dataSource, firebaseSensorData, metadata]);

  // Show loading while checking auth
  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-slate-200 border-t-emerald-600" />
          <p className="text-sm text-slate-600">Memuat...</p>
        </div>
      </div>
    );
  }

  // Show login page if Firebase configured but user not logged in
  if (firebaseConfigured && !user) {
    return <LoginPage onLoginSuccess={() => {}} />;
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900">
      <div className="mx-auto max-w-5xl space-y-5">
        {/* HEADER */}
        <Header 
          connectionStatus={connectionStatus} 
          user={user}
          onLogout={handleLogout}
        />

        {/* STATUS KESELURUHAN */}
        <StatusOverview
          mode={currentMode}
          title={metadata.title}
          description={metadata.description}
        />

        {/* SENSOR CARDS */}
        <section className="grid gap-5 md:grid-cols-2">
          {/* KAPASITAS */}
          <CapacityCard
            mode={currentMode}
            capacity={sensorData.capacityPercent}
            status={metadata.status}
            title={metadata.capacityTitle}
            description={metadata.capacityDescription}
          />

          {/* GAS METANA */}
          <GasCard
            mode={currentMode}
            gasPpm={sensorData.methanePpm}
            gasStatus={metadata.gasStatus}
            title={metadata.gasTitle}
            description={metadata.gasDescription}
          />
        </section>

        {/* INFORMASI */}
        <InformationPanel />

        {/* SIMULASI */}
        <SimulationPanel
          currentMode={simulationMode}
          onModeChange={(mode) => setSimulationMode(mode as SimulationMode)}
          disabled={dataSource === "FIREBASE"}
        />

        <footer className="pb-3 text-center text-xs text-slate-400">
          GreenScan • Sistem Monitoring Tong Sampah Pintar
        </footer>
      </div>
    </main>
  );
}
