import { SensorMode } from "@/types/sensor";

interface SimulationPanelProps {
  currentMode: SensorMode;
  onModeChange: (mode: SensorMode) => void;
  disabled?: boolean;
}

export default function SimulationPanel({
  currentMode,
  onModeChange,
  disabled = false,
}: SimulationPanelProps) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-slate-100 p-5">
      <div className="mb-4">
        <span className="rounded bg-slate-200 px-2 py-1 text-[10px] font-bold">
          MODE SIMULASI (DEMO)
        </span>

        <h2 className="mt-2 font-bold">
          Coba Lihat Perubahan Kondisi Tong Sampah
        </h2>

        <p className="text-xs text-slate-500">
          Klik tombol untuk melihat perubahan tampilan berdasarkan tiga mode
          sistem.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => onModeChange("SAFE")}
          disabled={disabled}
          className={`rounded-lg border px-4 py-2 text-sm font-semibold ${
            currentMode === "SAFE"
              ? "border-emerald-600 bg-emerald-600 text-white"
              : "border-slate-300 bg-white hover:bg-emerald-50"
          } ${disabled ? "cursor-not-allowed opacity-50" : ""}`}
        >
          🟢 Kondisi Aman
        </button>

        <button
          onClick={() => onModeChange("WARNING")}
          disabled={disabled}
          className={`rounded-lg border px-4 py-2 text-sm font-semibold ${
            currentMode === "WARNING"
              ? "border-amber-500 bg-amber-500 text-white"
              : "border-slate-300 bg-white hover:bg-amber-50"
          } ${disabled ? "cursor-not-allowed opacity-50" : ""}`}
        >
          🟡 Mulai Penuh / Bau
        </button>

        <button
          onClick={() => onModeChange("DANGER")}
          disabled={disabled}
          className={`rounded-lg border px-4 py-2 text-sm font-semibold ${
            currentMode === "DANGER"
              ? "border-rose-600 bg-rose-600 text-white"
              : "border-slate-300 bg-white hover:bg-rose-50"
          } ${disabled ? "cursor-not-allowed opacity-50" : ""}`}
        >
          🔴 Penuh & Bahaya
        </button>
      </div>

      {disabled && (
        <p className="mt-3 text-xs text-slate-500">
          Mode simulasi tidak tersedia saat menggunakan data Firebase.
        </p>
      )}
    </section>
  );
}
