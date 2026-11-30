"use client";

import { useState, useEffect, useMemo } from "react";
import {
  SensorMode,
  SensorData,
  ConnectionStatus,
  DataSource,
} from "@/types/sensor";
import { isFirebaseConfigured } from "@/lib/firebase/client";
import { subscribeToSensorData } from "@/lib/firebase/greenscan";

import Header from "@/components/Header";
import StatusOverview from "@/components/StatusOverview";
import CapacityCard from "@/components/CapacityCard";
import GasCard from "@/components/GasCard";
import InformationPanel from "@/components/InformationPanel";
import SimulationPanel from "@/components/SimulationPanel";

// Data simulasi untuk mode demo
const simulationData: Record<SensorMode, SensorData> = {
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
};

export default function Home() {
  // Tentukan data source berdasarkan konfigurasi Firebase
  const firebaseConfigured = useMemo(() => isFirebaseConfigured(), []);
  const initialDataSource: DataSource = firebaseConfigured ? "FIREBASE" : "DEMO";

  const [dataSource] = useState<DataSource>(initialDataSource);
  const [connectionStatus, setConnectionStatus] =
    useState<ConnectionStatus>(initialDataSource === "DEMO" ? "DEMO" : "DISCONNECTED");
  const [firebaseSensorData, setFirebaseSensorData] = useState<SensorData | null>(null);
  const [simulationMode, setSimulationMode] = useState<SensorMode>("SAFE");

  // Setup Firebase connection saat komponen dimount
  useEffect(() => {
    // Cek apakah Firebase sudah dikonfigurasi
    if (!firebaseConfigured) {
      console.log("Firebase not configured, using demo mode");
      return;
    }

    // Jika Firebase dikonfigurasi, subscribe ke data
    console.log("Connecting to Firebase...");

    const unsubscribe = subscribeToSensorData(
      (data) => {
        setFirebaseSensorData(data);
      },
      (status) => {
        setConnectionStatus(status);
      }
    );

    // Cleanup listener saat komponen unmount
    return () => {
      unsubscribe();
    };
  }, [firebaseConfigured]);

  // Tentukan data yang akan ditampilkan
  const sensorData = useMemo(() => {
    if (dataSource === "FIREBASE" && firebaseSensorData) {
      return firebaseSensorData;
    }
    // Fallback ke simulasi
    return simulationData[simulationMode];
  }, [dataSource, firebaseSensorData, simulationMode]);

  // Gunakan data aktual atau fallback ke SAFE
  const currentMode = sensorData.mode;
  const metadata = modeMetadata[currentMode];

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-6 text-slate-900">
      <div className="mx-auto max-w-5xl space-y-5">
        {/* HEADER */}
        <Header connectionStatus={connectionStatus} />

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
          onModeChange={setSimulationMode}
          disabled={dataSource === "FIREBASE"}
        />

        <footer className="pb-3 text-center text-xs text-slate-400">
          GreenScan • Sistem Monitoring Tong Sampah Pintar
        </footer>
      </div>
    </main>
  );
}
